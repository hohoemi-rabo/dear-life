"use client";

import { useSearchParams } from "next/navigation";
import type { Season } from "../conditions/scene.ts";
import { latestSearchParams, replaceSearchParams } from "../navigation/search-params.ts";
import { parseSeason, SEASON_PARAM, SEASON_SLUGS } from "./season.ts";

function setSeason(next: Season): void {
  const params = latestSearchParams();
  params.set(SEASON_PARAM, SEASON_SLUGS[next]);
  replaceSearchParams(params);
}

// 今の季節を URL の s で読み書きする（F-11）。useSearchParams を使うので <Suspense> の中で使う。
// 季節を変えても履歴は増やさない（ブラウザの「戻る」で、季節ではなく前の画面に戻る）
export function useSeason(): { season: Season; setSeason: (season: Season) => void } {
  const season = parseSeason(useSearchParams().get(SEASON_PARAM));
  return { season, setSeason };
}
