import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { GalleryState } from "@/lib/gallery/gallery";
import { PHOTO_SPOTS } from "@/lib/illust/photo-spots";
import { SceneryGallery } from "./SceneryGallery";

const spot = (id: string) => PHOTO_SPOTS.find((item) => item.id === id)!;

function renderGallery(state: GalleryState) {
  const handlers = {
    onTab: vi.fn(),
    onOpenSpot: vi.fn(),
    onBackToList: vi.fn(),
    onMove: vi.fn(),
    onClose: vi.fn(),
  };
  render(<SceneryGallery state={state} {...handlers} />);
  return { dialog: screen.getByRole("dialog"), ...handlers };
}

describe("SceneryGallery：写真一覧（052）", () => {
  it("「すべて」では4地区の写真カードを出す", () => {
    const { dialog } = renderGallery({ tab: "all", spot: null });
    expect(within(dialog).getByRole("heading", { name: "飯田の風景を見る" })).toBeInTheDocument();
    const section = (name: string) => within(dialog).getByRole("region", { name });
    expect(within(section("上郷")).getAllByRole("button").map((button) => button.textContent)).toEqual(["飯沼神社", "リニアの高架"]);
    expect(within(section("鼎")).getAllByRole("button").map((button) => button.textContent)).toEqual(["アップルロード"]);
    expect(within(section("伊賀良")).getAllByRole("button").map((button) => button.textContent)).toEqual(["飯田インター", "歩道橋からの風景"]);
    expect(within(section("中心市街地")).getAllByRole("button").map((button) => button.textContent)).toEqual(["飯田駅", "大宮神社", "ロータリー"]);
  });

  it("地区のタブでは、その地区だけを出す", () => {
    const { dialog } = renderGallery({ tab: "chushin", spot: null });
    expect(within(dialog).getByRole("button", { name: "中心市街地", pressed: true })).toBeInTheDocument();
    expect(within(dialog).queryByRole("region", { name: "上郷" })).toBeNull();
    expect(within(dialog).getByRole("region", { name: "中心市街地" })).toBeInTheDocument();
  });

  it("タブを押すと絞り込みを変え、カードを押すとその場所を見比べる", () => {
    const { dialog, onTab, onOpenSpot } = renderGallery({ tab: "all", spot: null });
    fireEvent.click(within(dialog).getByRole("button", { name: "伊賀良" }));
    expect(onTab).toHaveBeenCalledWith("igara");
    fireEvent.click(within(dialog).getByRole("button", { name: "大宮神社" }));
    expect(onOpenSpot).toHaveBeenCalledWith(spot("chushin-shrine"));
  });

  it("× で閉じる。ふわっと消える動き（0.22秒）が終わってから閉じる", () => {
    vi.useFakeTimers();
    const { dialog, onClose } = renderGallery({ tab: "all", spot: null });
    fireEvent.click(within(dialog).getByRole("button", { name: "閉じる" }));
    act(() => vi.advanceTimersByTime(200));
    expect(onClose).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(30));
    expect(onClose).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it("「動きを減らす」の設定では、待たずにすぐ閉じる", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("reduce") }));
    const { dialog, onClose } = renderGallery({ tab: "all", spot: null });
    fireEvent.click(within(dialog).getByRole("button", { name: "閉じる" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });
});

describe("SceneryGallery：見比べる（052）", () => {
  it("地区名・場所の名前・撮った人を出し、はじめは「見比べる」で境目は真ん中", () => {
    const { dialog } = renderGallery({ tab: "all", spot: spot("kamisato-ishidan") });
    expect(within(dialog).getByRole("heading", { name: "上郷の飯沼神社" })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "見比べる", pressed: true })).toBeInTheDocument();
    expect(within(dialog).getByRole("group", { name: "上郷の飯沼神社：左がドット絵、右が実際の写真" })).toBeInTheDocument();
    expect(within(dialog).getByRole("slider", { name: "ドット絵と写真の境目" })).toHaveAttribute("aria-valuenow", "50");
    expect(within(dialog).getByText("写真：開発者が撮影（2026年11月・12月）")).toBeInTheDocument();
    expect(within(dialog).getByText(/境目を左右に動かす/)).toBeInTheDocument();
  });

  it("境目はキーボードでも動かせる", () => {
    const { dialog } = renderGallery({ tab: "all", spot: spot("kamisato-ishidan") });
    const slider = within(dialog).getByRole("slider");
    fireEvent.keyDown(slider, { key: "ArrowRight" });
    expect(slider).toHaveAttribute("aria-valuenow", "55");
    fireEvent.keyDown(slider, { key: "PageDown" });
    expect(slider).toHaveAttribute("aria-valuenow", "45");
    fireEvent.keyDown(slider, { key: "Home" });
    expect(slider).toHaveAttribute("aria-valuenow", "0");
    fireEvent.keyDown(slider, { key: "ArrowLeft" });
    expect(slider).toHaveAttribute("aria-valuenow", "0");
    fireEvent.keyDown(slider, { key: "End" });
    expect(slider).toHaveAttribute("aria-valuetext", "ドット絵 100%、写真 0%");
  });

  it("「実際の写真」「ドット絵」に切りかえると、境目を出さずに1枚だけ見せる", () => {
    const { dialog } = renderGallery({ tab: "all", spot: spot("chushin-station") });
    fireEvent.click(within(dialog).getByRole("button", { name: "実際の写真" }));
    expect(within(dialog).getByRole("group", { name: "中心市街地の飯田駅の実際の写真" })).toBeInTheDocument();
    expect(within(dialog).queryByRole("slider")).toBeNull();
    expect(within(dialog).queryByText(/境目を左右に動かす/)).toBeNull();
    fireEvent.click(within(dialog).getByRole("button", { name: "ドット絵" }));
    expect(within(dialog).getByRole("group", { name: "中心市街地の飯田駅のドット絵" })).toBeInTheDocument();
  });

  it("場所を移っても、選んだ見せ方（実際の写真など）はそのまま", () => {
    const state = { tab: "all" as const, spot: spot("chushin-station") };
    const handlers = { onTab: vi.fn(), onOpenSpot: vi.fn(), onBackToList: vi.fn(), onMove: vi.fn(), onClose: vi.fn() };
    const { rerender } = render(<SceneryGallery state={state} {...handlers} />);
    fireEvent.click(screen.getByRole("button", { name: "実際の写真" }));
    rerender(<SceneryGallery state={{ ...state, spot: spot("chushin-shrine") }} {...handlers} />);
    expect(screen.getByRole("button", { name: "実際の写真", pressed: true })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "中心市街地の大宮神社の実際の写真" })).toBeInTheDocument();
  });

  it("前の場所・次の場所は、選んでいるタブの中で回る", () => {
    const { dialog, onMove } = renderGallery({ tab: "kamisato", spot: spot("kamisato-linear") });
    fireEvent.click(within(dialog).getByRole("button", { name: "次の場所（上郷の飯沼神社）" }));
    expect(onMove).toHaveBeenLastCalledWith(spot("kamisato-ishidan"));
    fireEvent.click(within(dialog).getByRole("button", { name: "前の場所（上郷の飯沼神社）" }));
    expect(onMove).toHaveBeenLastCalledWith(spot("kamisato-ishidan"));
  });

  it("「すべて」では地区をまたいで回る", () => {
    const { dialog, onMove } = renderGallery({ tab: "all", spot: spot("kamisato-linear") });
    fireEvent.click(within(dialog).getByRole("button", { name: "次の場所（鼎のアップルロード）" }));
    expect(onMove).toHaveBeenCalledWith(spot("kanae-street"));
  });

  it("「← 写真一覧へ」で一覧に戻る", () => {
    const { dialog, onBackToList } = renderGallery({ tab: "all", spot: spot("chushin-roundabout") });
    fireEvent.click(within(dialog).getByRole("button", { name: "写真一覧へ" }));
    expect(onBackToList).toHaveBeenCalled();
  });
});
