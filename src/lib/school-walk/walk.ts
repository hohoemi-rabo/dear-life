// 小学校まで歩いて何分？（053）の決めごと。計算のスクリプト（scripts/build-school-walk.mjs）と画面の両方が使う。
// 時間は手元で計算して public/data/school-walk.json に書き、画面はそれを読むだけ（外部の API は呼ばない）
import type { DistrictId } from "../town-district/resolve.ts";

// 子どもの足（1分に60m）。注意書きの文もこの値から作る
export const WALK_METERS_PER_MINUTE = 60;
// 升目の一辺（m）と、時間を出す升目の家の数の下限（2026-12-11 まさゆきさん）
export const CELL_METERS = 100;
export const MIN_HOUSES_PER_CELL = 3;
// 「家」に数える建物の床の広さの下限（㎡）。小屋・倉庫を除くため
export const MIN_HOUSE_AREA_SQUARE_METERS = 45;

// 経度・緯度 1度あたりの長さ（m）。4地区は南北10km ほどなので、飯田市の緯度で平らに近似する
export const REFERENCE_LATITUDE = 35.5;
export const METERS_PER_DEGREE_LATITUDE = 110_950;
export const METERS_PER_DEGREE_LONGITUDE = 111_320 * Math.cos((REFERENCE_LATITUDE * Math.PI) / 180);

// 升目の原点（4地区より南西）。升目の番号は (経度 - 原点) ÷ 升目の幅 の切り捨て
export const GRID_ORIGIN: Readonly<{ longitude: number; latitude: number }> = { longitude: 137.7, latitude: 35.4 };
export const CELL_DEGREES: Readonly<{ longitude: number; latitude: number }> = {
  longitude: CELL_METERS / METERS_PER_DEGREE_LONGITUDE,
  latitude: CELL_METERS / METERS_PER_DEGREE_LATITUDE,
};

export type LngLat = readonly [longitude: number, latitude: number];
export type Ring = readonly LngLat[];
export type PolygonCoordinates = readonly Ring[];
export type MultiPolygonCoordinates = readonly PolygonCoordinates[];

// 升目1つ：[東西の番号, 南北の番号, 時間（分）, 道のり（10m 単位）]
export type WalkCell = readonly [ix: number, iy: number, minutes: number, tensOfMeters: number];

export type SchoolWalk = {
  // 学校の正式な名前（「上郷小学校」）
  name: string;
  district: DistrictId;
  location: LngLat;
  // 計算に入れた家の数
  houses: number;
  // 半分の家・8割の家が何分以内か（切り上げた分）
  medianMinutes: number;
  p80Minutes: number;
  // 校区（国土数値情報の小学校区。008 の school_districts をつないだもの）
  boundary: MultiPolygonCoordinates;
  // 家が3軒以上ある升目だけ
  cells: readonly WalkCell[];
};

export type SchoolWalkData = {
  // 計算した日（YYYY-MM-DD）
  computedOn: string;
  schools: readonly SchoolWalk[];
};

// 通う小学校が町で3校に分かれる地区。読み込み中に、学校ごとに並べる高さをとっておくのに使う（059）
export const SPLIT_SCHOOL_DISTRICT: DistrictId = "chushin";

// 「上郷小学校」→「上郷小」（見出し・札・表で使う短い名前）
export function shortSchoolName(name: string): string {
  return name.replace(/学校$/, "");
}

export function cellIndex([longitude, latitude]: LngLat): readonly [ix: number, iy: number] {
  return [
    Math.floor((longitude - GRID_ORIGIN.longitude) / CELL_DEGREES.longitude),
    Math.floor((latitude - GRID_ORIGIN.latitude) / CELL_DEGREES.latitude),
  ];
}

// 升目の南西の角と北東の角
export function cellBounds(ix: number, iy: number): { west: number; south: number; east: number; north: number } {
  const west = GRID_ORIGIN.longitude + ix * CELL_DEGREES.longitude;
  const south = GRID_ORIGIN.latitude + iy * CELL_DEGREES.latitude;
  return { west, south, east: west + CELL_DEGREES.longitude, north: south + CELL_DEGREES.latitude };
}

// 色の6段階（見本の色の見方の順）。上限の分を含む（10分ちょうどは「〜10分」）
export const WALK_BANDS = [
  { max: 10, label: "〜10分", color: "#4fa77a" },
  { max: 15, label: "10〜15分", color: "#8fcb7e" },
  { max: 20, label: "15〜20分", color: "#c9e29a" },
  { max: 30, label: "20〜30分", color: "#f6e3a6" },
  { max: 45, label: "30〜45分", color: "#ef9c7f" },
  { max: Number.POSITIVE_INFINITY, label: "45分より長い", color: "#c4506a" },
] as const;

export function walkBandIndex(minutes: number): number {
  return WALK_BANDS.findIndex((band) => minutes <= band.max);
}

// 点が輪の中か（偶奇の規則。輪の向きは問わない）
function insideRing(point: LngLat, ring: Ring): boolean {
  const [x, y] = point;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// 面の中か（はじめの輪が外周、ほかは穴）
export function insideMultiPolygon(point: LngLat, polygons: MultiPolygonCoordinates): boolean {
  return polygons.some(([outer, ...holes]) => outer !== undefined && insideRing(point, outer) && !holes.some((hole) => insideRing(point, hole)));
}

// 押した場所の結果
export type WalkLookup =
  | { status: "outside" }
  | { status: "sparse"; school: SchoolWalk }
  | { status: "found"; school: SchoolWalk; minutes: number; meters: number };

// 押した場所 → その場所の校区の学校 → 升目の時間。地区の学校の校区の外なら outside、家が3軒より少ない升目は sparse
export function lookupWalk(point: LngLat, schools: readonly SchoolWalk[]): WalkLookup {
  const school = schools.find((item) => insideMultiPolygon(point, item.boundary));
  if (!school) return { status: "outside" };
  const [ix, iy] = cellIndex(point);
  const cell = school.cells.find(([x, y]) => x === ix && y === iy);
  if (!cell) return { status: "sparse", school };
  return { status: "found", school, minutes: cell[2], meters: cell[3] * 10 };
}

// 道のりを「約1.3km」の形にする（1km 未満も km で、小数1けた）
export function formatWalkKilometers(meters: number): string {
  return `約${(Math.round(meters / 100) / 10).toFixed(1)}km`;
}

// 並べた値の p 分位（0〜1。線形に補間する）
export function quantile(sorted: readonly number[], p: number): number {
  if (sorted.length === 0) throw new Error("値がないので分位を出せません");
  const position = (sorted.length - 1) * p;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower);
}
