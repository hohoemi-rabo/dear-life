import { fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OPENING_FONT_WAIT_MS, OPENING_ID, OPENING_SCRIPT } from "@/lib/top/opening";
import { TopOpening } from "./TopOpening";

let media: string[];
let hidden: boolean;
let loadFont: (font: string) => Promise<unknown>;

beforeEach(() => {
  vi.useFakeTimers();
  sessionStorage.clear();
  localStorage.clear();
  media = [];
  hidden = false;
  loadFont = () => Promise.resolve([]);
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: media.some((name) => query.includes(name)) }));
  Object.defineProperty(document, "hidden", { configurable: true, get: () => hidden });
  Object.defineProperty(document, "fonts", { configurable: true, value: { load: (font: string) => loadFont(font) } });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(document, "hidden");
  Reflect.deleteProperty(document, "fonts");
});

// 最初の HTML を読んだときと同じく、おおいのあとでスクリプトを動かす
async function openTop() {
  render(<TopOpening />);
  new Function(OPENING_SCRIPT)();
  await vi.advanceTimersByTimeAsync(0);
  return document.getElementById(OPENING_ID)!;
}

// jsdom は CSS の動きを再生しないので、ブラウザが送る合図をまねる
const coverStarts = (cover: HTMLElement) => fireEvent.animationStart(cover);
const coverEnds = (cover: HTMLElement) => fireEvent.animationEnd(cover);

describe("トップを開いたときの言葉", () => {
  it("開いたときに出て、終わるとおおいが外れる", async () => {
    const cover = await openTop();
    expect(cover).toHaveTextContent("いつか飯田に・・・そう思ったことがある人にもはじめて飯田を知る人にも");
    expect(cover).toHaveAttribute("data-opening", "play");
    coverStarts(cover);
    expect(cover).toHaveAttribute("data-opening", "reveal");
    coverEnds(cover);
    expect(cover).not.toHaveAttribute("data-opening");
  });

  it("言葉の動きが終わっただけでは、おおいを外さない", async () => {
    const cover = await openTop();
    fireEvent.animationEnd(cover.querySelector("span")!);
    expect(cover).toHaveAttribute("data-opening", "play");
  });

  it("同じタブでは2回目を出さず、端末には何も残さない", async () => {
    coverEnds(await openTop());
    document.body.innerHTML = "";
    expect(await openTop()).not.toHaveAttribute("data-opening");
    expect(localStorage).toHaveLength(0);
  });

  it("スクリプトが動かないとき（画面の中で移ってきたときも）は出さない", () => {
    render(<TopOpening />);
    expect(document.getElementById(OPENING_ID)).not.toHaveAttribute("data-opening");
  });

  it.each([
    ["押す", () => fireEvent.pointerDown(window)],
    ["キーを押す", () => fireEvent.keyDown(window, { key: "Enter" })],
    ["スクロールする", () => fireEvent.wheel(window)],
  ])("%sと飛ばせる", async (_name, act) => {
    const cover = await openTop();
    act();
    expect(cover).toHaveAttribute("data-opening", "skip");
    coverEnds(cover);
    expect(cover).not.toHaveAttribute("data-opening");
  });

  it("トップが見え始めたあとに押しても、おおいを出し直さない", async () => {
    const cover = await openTop();
    coverStarts(cover);
    fireEvent.pointerDown(window);
    expect(cover).toHaveAttribute("data-opening", "reveal");
  });

  it.each([["prefers-reduced-motion"], ["display-mode: standalone"]])("%s のときは出さない", async (name) => {
    media = [name];
    expect(await openTop()).not.toHaveAttribute("data-opening");
  });

  it("フォントが間に合わなければ、端末のフォントで始める", async () => {
    loadFont = () => new Promise(() => {});
    const cover = await openTop();
    expect(cover).toHaveAttribute("data-opening", "wait");
    await vi.advanceTimersByTimeAsync(OPENING_FONT_WAIT_MS);
    expect(cover).toHaveAttribute("data-opening", "play");
    expect(cover).toHaveAttribute("data-system-font");
  });

  it("サイトのフォントだけを待つ（代わりのフォントがない端末で失敗にしない）", async () => {
    const fonts: string[] = [];
    loadFont = (font) => {
      fonts.push(font);
      return Promise.resolve([]);
    };
    const computed = vi.spyOn(window, "getComputedStyle").mockReturnValue({ fontFamily: '"M PLUS Rounded 1c", "M PLUS Rounded 1c Fallback", sans-serif' } as CSSStyleDeclaration);
    const cover = await openTop();
    computed.mockRestore();
    expect(fonts).toEqual(['700 16px "M PLUS Rounded 1c"']);
    expect(cover).not.toHaveAttribute("data-system-font");
  });

  it("フォントを待つあいだに飛ばしたら、あとから始めない", async () => {
    loadFont = () => new Promise(() => {});
    const cover = await openTop();
    fireEvent.pointerDown(window);
    await vi.advanceTimersByTimeAsync(OPENING_FONT_WAIT_MS);
    expect(cover).toHaveAttribute("data-opening", "skip");
  });

  it("裏のタブで開いたときは、見えてから始める", async () => {
    hidden = true;
    const cover = await openTop();
    expect(cover).not.toHaveAttribute("data-opening");
    hidden = false;
    fireEvent(document, new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(0);
    expect(cover).toHaveAttribute("data-opening", "play");
  });

  it("途中で失敗したら、おおいを外してトップを見せる", async () => {
    loadFont = () => {
      throw new Error("フォントを読めない");
    };
    expect(await openTop()).not.toHaveAttribute("data-opening");
  });
});
