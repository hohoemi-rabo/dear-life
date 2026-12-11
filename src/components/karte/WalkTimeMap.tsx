"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { PALE_TILE_URL, TILE_SIZE, clampCenter, mapZoom, project, unproject, visibleTiles, type Point } from "@/lib/school-walk/map";
import { WALK_BANDS, cellBounds, shortSchoolName, walkBandIndex, type LngLat, type SchoolWalk } from "@/lib/school-walk/walk";

// 歩く時間の地図（053）。下地は地理院タイルの淡色地図、その上に升目ごとの時間の色・校区の破線・学校の札を重ねる。
// 拡大・縮小はせず、指やマウスでずらすだけ。押した場所に赤いピンを立てる。最初は学校（中心市街地は3校の真ん中）を真ん中に出す

const CELL_OPACITY = 0.55;
// これより動いたら「ずらした」とみなし、ピンを立てない（px）
const DRAG_THRESHOLD = 6;
const KEY_PAN = 64;
const FALLBACK_SIZE = { width: 1000, height: 440 };

type Drag = { pointerId: number; startX: number; startY: number; start: Point; moved: boolean };

export function WalkTimeMap({
  schools,
  point,
  onPoint,
  interactive,
}: {
  schools: readonly SchoolWalk[];
  point: LngLat | null;
  onPoint: (point: LngLat) => void;
  interactive: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const zoom = mapZoom(size?.width ?? 1024);
  const layout = useMemo(() => buildLayout(schools, zoom), [schools, zoom]);
  const [center, setCenter] = useState<Point>(layout.home);
  // 幅が変わって段が変わったら、学校を真ん中に戻す
  useEffect(() => setCenter(layout.home), [layout]);
  const drag = useRef<Drag | null>(null);

  const moveTo = (next: Point) => setCenter(clampCenter(next, layout.bounds));
  const pointAt = (clientX: number, clientY: number): LngLat | null => {
    const element = containerRef.current;
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    return unproject({ x: center.x + clientX - rect.left - rect.width / 2, y: center.y + clientY - rect.top - rect.height / 2 }, zoom);
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!interactive || (event.pointerType === "mouse" && event.button !== 0)) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, start: center, moved: false };
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    const dx = event.clientX - current.startX;
    const dy = event.clientY - current.startY;
    if (!current.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    current.moved = true;
    moveTo({ x: current.start.x - dx, y: current.start.y - dy });
  };
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    drag.current = null;
    if (!current || current.pointerId !== event.pointerId || current.moved) return;
    const tapped = pointAt(event.clientX, event.clientY);
    if (tapped) onPoint(tapped);
  };
  // キーボードでは、矢印でずらし、Enter で地図の真ん中を押したことにする
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const pan: Record<string, Point> = { ArrowLeft: { x: -KEY_PAN, y: 0 }, ArrowRight: { x: KEY_PAN, y: 0 }, ArrowUp: { x: 0, y: -KEY_PAN }, ArrowDown: { x: 0, y: KEY_PAN } };
    if (event.key in pan) {
      event.preventDefault();
      moveTo({ x: center.x + pan[event.key].x, y: center.y + pan[event.key].y });
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onPoint(unproject(center, zoom));
    }
  };

  const { origin } = layout;
  // 重ねる層は枠の真ん中を基準に置く（印刷の中身は隠れたまま作るので、枠の大きさを測れなくても真ん中に出るように）
  const shiftX = -(center.x - origin.x);
  const shiftY = -(center.y - origin.y);
  // 測れないとき（印刷）は、紙の幅より広めの範囲のタイルを並べておく（はみ出た分は枠で切れる）
  const tileArea = size && size.width > 0 ? size : FALLBACK_SIZE;
  const tiles = visibleTiles(center, tileArea.width, tileArea.height, zoom);
  const pin = point ? project(point, zoom) : null;

  return (
    <div
      ref={containerRef}
      role={interactive ? "application" : "img"}
      aria-label={
        interactive
          ? "小学校まで歩く時間の地図。矢印キーでずらし、Enter キーで地図の真ん中の時間を出します"
          : "小学校まで歩く時間の地図"
      }
      tabIndex={interactive ? 0 : undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (drag.current = null)}
      onKeyDown={interactive ? onKeyDown : undefined}
      className={`relative h-[340px] select-none overflow-hidden rounded-card border border-line bg-kinari-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:h-[440px] print:h-[360px] ${
        interactive ? "cursor-grab touch-none active:cursor-grabbing" : ""
      }`}
    >
      <div aria-hidden="true" className="absolute left-1/2 top-1/2" style={{ transform: `translate(${shiftX}px, ${shiftY}px)` }}>
        {tiles.map(({ x, y }) => (
          // eslint-disable-next-line @next/next/no-img-element -- 地理院タイルをそのまま並べる
          <img
            key={`${x}/${y}`}
            src={PALE_TILE_URL(zoom, x, y)}
            alt=""
            draggable={false}
            className="absolute max-w-none"
            style={{ left: x * TILE_SIZE - origin.x, top: y * TILE_SIZE - origin.y, width: TILE_SIZE, height: TILE_SIZE }}
          />
        ))}
        <svg className="absolute overflow-visible" style={{ left: 0, top: 0 }} width={1} height={1}>
          {layout.cells.map((cell) => (
            <rect key={cell.key} x={cell.x} y={cell.y} width={cell.width} height={cell.height} fill={cell.color} fillOpacity={CELL_OPACITY} />
          ))}
          {layout.boundaries.map((path) => (
            <path key={path.key} d={path.d} fill="none" stroke="#3B372F" strokeWidth={2} strokeDasharray="6 4" strokeLinejoin="round" />
          ))}
        </svg>
        {layout.labels.map((label) => (
          <span
            key={label.name}
            className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-primary px-2.5 py-0.5 text-xs font-bold text-white shadow-card"
            style={{ left: label.x, top: label.y }}
          >
            ◎ {label.name}
          </span>
        ))}
        {pin && <MapPin x={pin.x - origin.x} y={pin.y - origin.y} />}
      </div>
      <p className="pointer-events-none absolute bottom-0 right-0 rounded-tl bg-surface/80 px-1.5 py-0.5 text-[10px] leading-tight text-ink-muted">
        地理院タイル（淡色地図）｜© OpenStreetMap contributors
      </p>
    </div>
  );
}

// 赤いピン。先が押した場所に来るように、下の真ん中を合わせる
function MapPin({ x, y }: { x: number; y: number }) {
  return (
    <svg viewBox="0 0 24 34" width={28} height={40} className="absolute drop-shadow" style={{ left: x - 14, top: y - 40 }}>
      <path d="M12 33C12 33 2 19.5 2 12a10 10 0 0 1 20 0c0 7.5-10 21-10 21Z" fill="#D63B2F" stroke="#FFFFFF" strokeWidth={1.5} />
      <circle cx={12} cy={12} r={4} fill="#FFFFFF" />
    </svg>
  );
}

type Layout = {
  origin: Point;
  home: Point;
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
  cells: { key: string; x: number; y: number; width: number; height: number; color: string }[];
  boundaries: { key: string; d: string }[];
  labels: { name: string; x: number; y: number }[];
};

// 段（拡大の度合い）ごとに、升目・校区・札の位置を画素で出しておく。原点は最初の真ん中（数を小さく保つため）
function buildLayout(schools: readonly SchoolWalk[], zoom: number): Layout {
  const locations = schools.map((school) => project(school.location, zoom));
  const home = {
    x: Math.round(locations.reduce((sum, p) => sum + p.x, 0) / locations.length),
    y: Math.round(locations.reduce((sum, p) => sum + p.y, 0) / locations.length),
  };
  const origin = home;
  const relative = (lngLat: LngLat): Point => {
    const p = project(lngLat, zoom);
    return { x: p.x - origin.x, y: p.y - origin.y };
  };
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const boundaries = schools.map((school) => {
    const d = school.boundary
      .flatMap((polygon) =>
        polygon.map((ring) => {
          const points = ring.map((lngLat) => {
            const p = project(lngLat, zoom);
            minX = Math.min(minX, p.x);
            minY = Math.min(minY, p.y);
            maxX = Math.max(maxX, p.x);
            maxY = Math.max(maxY, p.y);
            return `${(p.x - origin.x).toFixed(1)},${(p.y - origin.y).toFixed(1)}`;
          });
          return `M${points.join("L")}Z`;
        }),
      )
      .join("");
    return { key: school.name, d };
  });
  const cells = schools.flatMap((school) =>
    school.cells.map(([ix, iy, minutes]) => {
      const { west, south, east, north } = cellBounds(ix, iy);
      const northWest = relative([west, north]);
      const southEast = relative([east, south]);
      return {
        key: `${school.name}:${ix},${iy}`,
        x: northWest.x,
        y: northWest.y,
        // 隣の升目との間に細い隙間が出ないように少しだけ広げる
        width: southEast.x - northWest.x + 0.5,
        height: southEast.y - northWest.y + 0.5,
        color: WALK_BANDS[walkBandIndex(minutes)].color,
      };
    }),
  );
  const labels = schools.map((school, index) => ({
    name: shortSchoolName(school.name),
    x: locations[index].x - origin.x,
    y: locations[index].y - origin.y,
  }));
  return { origin, home, bounds: { minX, minY, maxX, maxY }, cells, boundaries, labels };
}
