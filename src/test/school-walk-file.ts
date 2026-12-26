// 歩く時間のファイル（053）を、画面のテストで本物の public/data/school-walk.json から読ませる
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { vi } from "vitest";

export const SCHOOL_WALK_JSON = readFileSync(join(process.cwd(), "public/data/school-walk.json"), "utf8");

// 読めると詳細の地図も描かれるので、jsdom にない ResizeObserver も用意する（大きさは知らせないので、地図の絵は読まない）
export function stubSchoolWalkFetch(): void {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("fetch", (input: RequestInfo | URL) =>
    String(input) === "/data/school-walk.json"
      ? Promise.resolve(new Response(SCHOOL_WALK_JSON))
      : Promise.reject(new Error(`テストで用意していない通信です：${String(input)}`)),
  );
}
