// 歩く時間の地図（053）の座標。地理院タイル（Web メルカトル、256px）の画素の座標と経度・緯度を行き来する
import type { LngLat } from "./walk.ts";

export const TILE_SIZE = 256;
// 拡大・縮小はしない（053）。スマホは1段引いて、学校のまわりが1枚に入るようにする
export const MAP_ZOOM_WIDE = 15;
export const MAP_ZOOM_NARROW = 14;
export const NARROW_MAP_WIDTH = 640;

export const PALE_TILE_URL = (z: number, x: number, y: number) => `https://cyberjapandata.gsi.go.jp/xyz/pale/${z}/${x}/${y}.png`;

export type Point = { x: number; y: number };

export function mapZoom(width: number): number {
  return width < NARROW_MAP_WIDTH ? MAP_ZOOM_NARROW : MAP_ZOOM_WIDE;
}

export function project([longitude, latitude]: LngLat, zoom: number): Point {
  const size = TILE_SIZE * 2 ** zoom;
  const sin = Math.sin((latitude * Math.PI) / 180);
  return {
    x: ((longitude + 180) / 360) * size,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size,
  };
}

export function unproject({ x, y }: Point, zoom: number): LngLat {
  const size = TILE_SIZE * 2 ** zoom;
  const longitude = (x / size) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * y) / size;
  const latitude = (180 / Math.PI) * Math.atan(Math.sinh(n));
  return [longitude, latitude];
}

// 画面に見えている範囲のタイルの番号（端の切れたタイルも含める）
export function visibleTiles(center: Point, width: number, height: number, zoom: number): { x: number; y: number }[] {
  const max = 2 ** zoom - 1;
  const minX = Math.max(0, Math.floor((center.x - width / 2) / TILE_SIZE));
  const maxX = Math.min(max, Math.floor((center.x + width / 2) / TILE_SIZE));
  const minY = Math.max(0, Math.floor((center.y - height / 2) / TILE_SIZE));
  const maxY = Math.min(max, Math.floor((center.y + height / 2) / TILE_SIZE));
  const tiles: { x: number; y: number }[] = [];
  for (let y = minY; y <= maxY; y += 1) for (let x = minX; x <= maxX; x += 1) tiles.push({ x, y });
  return tiles;
}

// 地図の真ん中を、校区の範囲（画素）から外へ出しすぎないようにする
export function clampCenter(center: Point, bounds: { minX: number; minY: number; maxX: number; maxY: number }): Point {
  return {
    x: Math.min(Math.max(center.x, bounds.minX), bounds.maxX),
    y: Math.min(Math.max(center.y, bounds.minY), bounds.maxY),
  };
}
