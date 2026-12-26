import { useMemo, useSyncExternalStore } from "react";
import { vi } from "vitest";

// next/navigation の代わり。jsdom の本物の URL（window.location）と履歴を使う。使い方：
//   vi.mock("next/navigation", async () => (await import("@/test/fake-navigation")).nextNavigation);
// 本物と同じく、router.push・replace は通信が終わるまで URL も画面も変わらず（hold でまねる）、
// window.history.replaceState はすぐに URL が変わって useSearchParams も追いつき、待っていた移動は取りやめになる（057）
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

let held = false;
let waiting: (() => void) | null = null;

function navigate(apply: () => void) {
  // あとから始めた移動が、待っていた移動に取って代わる
  waiting = null;
  if (held) waiting = apply;
  else apply();
}

const nativeReplaceState = window.history.replaceState.bind(window.history);
window.history.replaceState = (...args) => {
  waiting = null;
  nativeReplaceState(...args);
  notify();
};
window.addEventListener("popstate", notify);

export const url = {
  get query() {
    return window.location.search.slice(1);
  },
  // ページを開き直す（待っている移動も捨てる）
  set(href: string) {
    held = false;
    window.history.replaceState(null, "", href);
  },
  push: vi.fn<(href: string) => void>(),
  // ここから先の router.push・replace を、finish まで終わらせない（遅い通信）
  hold() {
    held = true;
  },
  finish() {
    held = false;
    const apply = waiting;
    waiting = null;
    apply?.();
  },
};

const router = {
  push: (href: string) => {
    url.push(href);
    navigate(() => {
      window.history.pushState(null, "", href);
      notify();
    });
  },
  replace: (href: string) =>
    navigate(() => {
      nativeReplaceState(null, "", href);
      notify();
    }),
};

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const nextNavigation = {
  usePathname: () => useSyncExternalStore(subscribe, () => window.location.pathname),
  useRouter: () => router,
  useSearchParams: () => {
    const query = useSyncExternalStore(subscribe, () => window.location.search);
    return useMemo(() => new URLSearchParams(query), [query]);
  },
};
