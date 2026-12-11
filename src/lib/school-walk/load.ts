// 歩く時間（053）のファイルを読む。ファイルは npm run school-walk が書いた public/data/school-walk.json で、
// 画面の部品と一緒に Service Worker が端末に残すので、圏外でも押せる（024）
import type { SchoolWalk, SchoolWalkData } from "./walk.ts";

export const SCHOOL_WALK_URL = "/data/school-walk.json";

const DISTRICTS = new Set(["kamisato", "kanae", "igara", "chushin"]);

// 形が違えば読めなかったことにする（古いファイル・壊れたファイルで、間違った時間を出さないため）
export function parseSchoolWalkData(raw: unknown): SchoolWalkData {
  const data = raw as Partial<SchoolWalkData> | null;
  if (!data || typeof data.computedOn !== "string" || !Array.isArray(data.schools)) throw new Error("歩く時間のファイルの形が違います");
  for (const school of data.schools as Partial<SchoolWalk>[]) {
    const ok =
      typeof school.name === "string" &&
      typeof school.district === "string" &&
      DISTRICTS.has(school.district) &&
      Array.isArray(school.location) &&
      Number.isFinite(school.medianMinutes) &&
      Number.isFinite(school.p80Minutes) &&
      Array.isArray(school.boundary) &&
      Array.isArray(school.cells);
    if (!ok) throw new Error(`歩く時間のファイルの学校の形が違います：${String(school.name)}`);
  }
  return data as SchoolWalkData;
}

let pending: Promise<SchoolWalkData> | null = null;

// 1回だけ読む。失敗したら次に開いたときに読み直す
export function loadSchoolWalkData(): Promise<SchoolWalkData> {
  pending ??= fetch(SCHOOL_WALK_URL)
    .then((response) => {
      if (!response.ok) throw new Error(`歩く時間のファイルを読めませんでした（HTTP ${response.status}）`);
      return response.json();
    })
    .then(parseSchoolWalkData)
    .catch((error: unknown) => {
      pending = null;
      throw error;
    });
  return pending;
}
