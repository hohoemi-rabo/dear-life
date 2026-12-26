import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { url } from "@/test/fake-navigation";
import { useConditions } from "./useConditions";

vi.mock("next/navigation", async () => (await import("@/test/fake-navigation")).nextNavigation);

describe("useConditions", () => {
  it("URL パラメータから条件を読む", () => {
    url.set("/kurashi?d=kanae&k=0&c=0");
    const { result } = renderHook(() => useConditions());
    expect(result.current.conditions).toMatchObject({ district: "kanae", adults: 2, children: 0, car: 0 });
  });

  it("書きかえは履歴を増やさず URL を置きかえ、条件以外のパラメータは残す", () => {
    url.set("/kurashi?s=winter&d=kanae&a=2&k=1&h=new");
    const { result } = renderHook(() => useConditions());
    const entries = window.history.length;
    act(() => result.current.setConditions({ housing: "old", car: 0 }));
    expect(window.location.pathname).toBe("/kurashi");
    expect(url.query).toBe("s=winter&d=kanae&a=2&k=1&h=old&c=0");
    expect(window.history.length).toBe(entries);
  });

  // 057：描き直しの前に続けて呼ばれても、前の変更を消さない
  it("続けて書きかえても、前の変更が残る", () => {
    url.set("/kurashi?d=kanae&a=2&k=1&h=new");
    const { result } = renderHook(() => useConditions());
    act(() => {
      result.current.setConditions({ housing: "rent" });
      result.current.setConditions({ car: 0 });
      result.current.setConditions((latest) => ({ children: latest.children + 1 }));
      result.current.setConditions((latest) => ({ children: latest.children + 1 }));
    });
    expect(result.current.conditions).toMatchObject({ district: "kanae", housing: "rent", car: 0, children: 3 });
  });
});
