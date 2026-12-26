// 歩く時間（053）の出典（data_sources.id）。「通う学校（学区）」のタブの「出典を見る」に、学区の規則と一緒に出す。
// 校区（国土数値情報）→ 家（地理院の建物）→ 道（OpenStreetMap）→ 下地の地図（地理院の淡色地図）の順
import type { DataState, SourceInfo } from "../data/screen-data.ts";

export const SCHOOL_WALK_SOURCE_IDS = ["reinfolib_xkt004", "gsi_vector_tile_buildings", "osm_highways", "gsi_pale_map"] as const;
// 時間の計算に使った出典だけ（地図を出さない地区くらべ。060）
const SCHOOL_WALK_TIME_SOURCE_IDS = SCHOOL_WALK_SOURCE_IDS.filter((id) => id !== "gsi_pale_map");

// 公開済みの出典だけを返す（未公開・まだ入れていない出典は黙って出さない。画面の時間は静的ファイルから出すので、出典の行とは別に読む）
export function schoolWalkSourceStates(sources: readonly SourceInfo[]): DataState<null>[] {
  return publishedSourceStates(sources, SCHOOL_WALK_SOURCE_IDS);
}

export function schoolWalkTimeSourceStates(sources: readonly SourceInfo[]): DataState<null>[] {
  return publishedSourceStates(sources, SCHOOL_WALK_TIME_SOURCE_IDS);
}

function publishedSourceStates(sources: readonly SourceInfo[], ids: readonly string[]): DataState<null>[] {
  return ids.flatMap((id) => {
    const source = sources.find((item) => item.id === id);
    return source ? [{ status: "available" as const, value: null, source }] : [];
  });
}
