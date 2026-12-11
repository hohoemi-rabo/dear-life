// 小学校まで歩いて何分？（チケット 053）の時間を計算して、public/data/school-walk.json に書く。
// 使い方：npm run school-walk（.env.local の Supabase の URL と publishable key で、008 で入れた小学校区と学校の位置を読む）
//
// - 校区：school_districts（不動産情報ライブラリ XKT004。中身は国土数値情報の小学校区）を RPC map_data() で読み、切れ端をつなぐ
// - 家：国土地理院ベクトルタイル（experimental_bvmap）z16 の建物。壁のない建物（ftCode 3111・3112）を除き、
//   45㎡以上で、重心が校区の中にあるもの
// - 道：OpenStreetMap の highway（Overpass API）。高速道路・計画中・工事中・ホーム・バス停は除く
// - 計算：学校を最寄りの道の点に寄せ、そこから Dijkstra を1回。家ごとの時間は
//   （家から最寄りの道の点まで ＋ 道のり ＋ 学校側の寄せ距離）÷ 60m/分
// 取ったタイルと道は data/local/school-walk/ に残し（コミットしない）、2回目からはそれを使う。取り直すときはそのフォルダを消す
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { setDefaultAutoSelectFamilyAttemptTimeout } from "node:net";
import { dirname, join } from "node:path";
import { VectorTile } from "@mapbox/vector-tile";
import { PbfReader } from "pbf";
import polygonClipping from "polygon-clipping";
import {
  GRID_ORIGIN,
  METERS_PER_DEGREE_LATITUDE,
  METERS_PER_DEGREE_LONGITUDE,
  MIN_HOUSE_AREA_SQUARE_METERS,
  MIN_HOUSES_PER_CELL,
  WALK_METERS_PER_MINUTE,
  cellIndex,
  insideMultiPolygon,
  quantile,
} from "../src/lib/school-walk/walk.ts";
import { todayInJapan } from "./lib/city-open-data.mjs";

// Overpass API は IPv6 の住所も返す。IPv6 が通じない手元では、Node の既定（250ms）だと IPv4 に切りかえる前に時間切れになる
setDefaultAutoSelectFamilyAttemptTimeout(3000);

const root = join(import.meta.dirname, "..");
const cacheDir = join(root, "data/local/school-walk");
const outFile = join(root, "public/data/school-walk.json");
const envFile = join(root, ".env.local");
if (existsSync(envFile)) process.loadEnvFile(envFile);
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!supabaseUrl || !supabaseKey) throw new Error(".env.local に NEXT_PUBLIC_SUPABASE_URL と NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY がない");

const TILE_ZOOM = 16;
const TILE_URL = (x, y) => `https://cyberjapandata.gsi.go.jp/xyz/experimental_bvmap/${TILE_ZOOM}/${x}/${y}.pbf`;
const OVERPASS_URL = "https://overpass-api.de/api/interpreter";
const USER_AGENT = "dear-life-school-walk/1.0 (local build script)";
const WALLLESS_BUILDING_CODES = new Set([3111, 3112]);
const EXCLUDED_HIGHWAYS = new Set(["motorway", "motorway_link", "proposed", "construction", "platform", "bus_stop"]);
// 道の点の間隔（m）。長い直線の道でも、家から近い点に寄せられるように細かく区切る
const ROAD_POINT_SPACING_METERS = 20;
// 道を取る範囲を校区より広げる（m）。校区の外を回る道も使えるように
const ROAD_MARGIN_METERS = 1500;
// これより遠い道にしか寄せられない建物は「道につながらなかった」にする（m）
const MAX_SNAP_METERS = 500;
const SNAP_BUCKET_METERS = 50;
const TIMEOUT_MS = 180_000;

// ---------- 取得（手元に残す） ----------

async function fetchCached(path, url, init = {}) {
  if (existsSync(path)) return readFileSync(path);
  for (let attempt = 1; ; attempt += 1) {
    let response;
    try {
      response = await fetch(url, { ...init, headers: { "User-Agent": USER_AGENT, ...init.headers }, signal: AbortSignal.timeout(TIMEOUT_MS) });
    } catch (error) {
      if (attempt >= 3) throw new Error(`${url} に届かなかった（${attempt}回試した）：${error.message}`);
      await sleep(2000 * 2 ** attempt);
      continue;
    }
    if (response.ok) {
      const bytes = Buffer.from(await response.arrayBuffer());
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, bytes);
      return bytes;
    }
    // 地理院の建物のタイルは、建物のない場所では 404 を返す
    if (response.status === 404) return null;
    if (!(response.status === 429 || response.status >= 500) || attempt >= 3) throw new Error(`${url} が ${response.status} を返した（${attempt}回試した）`);
    await sleep(5000 * 2 ** attempt);
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function loadSchools() {
  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/map_data`, {
    headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` },
    signal: AbortSignal.timeout(60_000),
  });
  if (!response.ok) throw new Error(`map_data() が ${response.status} を返した`);
  const data = await response.json();
  const locations = new Map();
  for (const district of data.districts) {
    for (const item of district.facilities.schools.items) locations.set(item.name, [item.longitude, item.latitude]);
  }
  const schools = [];
  for (const district of data.districts) {
    for (const item of district.elementary_school_districts.items) {
      const location = locations.get(item.school_name);
      if (!location) throw new Error(`${item.school_name} の位置が学校の一覧にない`);
      const [first, ...rest] = item.geometry.coordinates;
      const boundary = polygonClipping.union(first, ...rest).map((polygon) => polygon.map((ring) => ring.map(([x, y]) => [round(x, 5), round(y, 5)])));
      schools.push({ name: item.school_name, district: district.id, location, boundary });
    }
  }
  return schools;
}

async function loadRoads(bbox) {
  const [west, south, east, north] = bbox;
  const query = `[out:json][timeout:170];way["highway"](${south},${west},${north},${east});out geom;`;
  const key = [west, south, east, north].map((value) => value.toFixed(4)).join("_");
  const bytes = await fetchCached(join(cacheDir, `osm-highways-${key}.json`), OVERPASS_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ data: query }).toString(),
  });
  return JSON.parse(bytes.toString("utf8")).elements.filter((way) => way.type === "way" && !EXCLUDED_HIGHWAYS.has(way.tags?.highway));
}

// ---------- 座標 ----------

function round(value, digits) {
  const scale = 10 ** digits;
  return Math.round(value * scale) / scale;
}

function toMeters(longitude, latitude) {
  return [(longitude - GRID_ORIGIN.longitude) * METERS_PER_DEGREE_LONGITUDE, (latitude - GRID_ORIGIN.latitude) * METERS_PER_DEGREE_LATITUDE];
}

function tileRange(bbox) {
  const [west, south, east, north] = bbox;
  const n = 2 ** TILE_ZOOM;
  const tileX = (longitude) => Math.floor(((longitude + 180) / 360) * n);
  const tileY = (latitude) => {
    const r = (latitude * Math.PI) / 180;
    return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n);
  };
  return { minX: tileX(west), maxX: tileX(east), minY: tileY(north), maxY: tileY(south) };
}

function boundingBox(polygons, marginMeters = 0) {
  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;
  for (const polygon of polygons)
    for (const [x, y] of polygon[0]) {
      west = Math.min(west, x);
      east = Math.max(east, x);
      south = Math.min(south, y);
      north = Math.max(north, y);
    }
  const dx = marginMeters / METERS_PER_DEGREE_LONGITUDE;
  const dy = marginMeters / METERS_PER_DEGREE_LATITUDE;
  return [west - dx, south - dy, east + dx, north + dy];
}

// 建物1つの広さ（㎡）と重心。穴の広さは引く
function footprint(polygons) {
  let area = 0;
  let cx = 0;
  let cy = 0;
  for (const polygon of polygons) {
    polygon.forEach((ring, index) => {
      const points = ring.map(([x, y]) => toMeters(x, y));
      let ringArea = 0;
      let rx = 0;
      let ry = 0;
      for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
        const cross = points[j][0] * points[i][1] - points[i][0] * points[j][1];
        ringArea += cross;
        rx += (points[j][0] + points[i][0]) * cross;
        ry += (points[j][1] + points[i][1]) * cross;
      }
      const sign = index === 0 ? 1 : -1;
      const absolute = Math.abs(ringArea / 2);
      if (absolute === 0) return;
      area += sign * absolute;
      cx += sign * (rx / (6 * (ringArea / 2))) * absolute;
      cy += sign * (ry / (6 * (ringArea / 2))) * absolute;
    });
  }
  if (area <= 0) return null;
  const x = cx / area;
  const y = cy / area;
  return { area, center: [GRID_ORIGIN.longitude + x / METERS_PER_DEGREE_LONGITUDE, GRID_ORIGIN.latitude + y / METERS_PER_DEGREE_LATITUDE] };
}

// ---------- 家 ----------

// 建物の層には、面のほかに外周の線（LineString・MultiLineString）で入っている建物もある（およそ半分）。
// 線は、つないで閉じた輪になるものだけを面にする（タイルの外で切れて閉じないものは、隣のタイルで数える）
function buildingPolygons(geometry) {
  if (geometry.type === "Polygon") return [geometry.coordinates];
  if (geometry.type === "MultiPolygon") return geometry.coordinates;
  const lines = geometry.type === "LineString" ? [geometry.coordinates] : geometry.type === "MultiLineString" ? geometry.coordinates : [];
  return stitchRings(lines).map((ring) => [ring]);
}

function samePoint(a, b) {
  return a[0] === b[0] && a[1] === b[1];
}

function stitchRings(lines) {
  const pending = lines.map((line) => [...line]);
  const rings = [];
  while (pending.length > 0) {
    let current = pending.shift();
    for (let joined = true; joined && !samePoint(current[0], current.at(-1)); ) {
      joined = false;
      const index = pending.findIndex((line) => samePoint(line[0], current.at(-1)));
      if (index >= 0) {
        current = [...current, ...pending.splice(index, 1)[0].slice(1)];
        joined = true;
      }
    }
    if (current.length >= 4 && samePoint(current[0], current.at(-1))) rings.push(current);
  }
  return rings;
}

function sameTile([longitude, latitude], x, y) {
  const { minX, minY } = tileRange([longitude, latitude, longitude, latitude]);
  return minX === x && minY === y;
}

async function loadHouses(schools) {
  const houses = [];
  for (const school of schools) {
    const { minX, maxX, minY, maxY } = tileRange(boundingBox(school.boundary));
    let fetched = 0;
    for (let x = minX; x <= maxX; x += 1) {
      for (let y = minY; y <= maxY; y += 1) {
        const path = join(cacheDir, "bvmap", String(TILE_ZOOM), String(x), `${y}.pbf`);
        const cached = existsSync(path);
        const bytes = await fetchCached(path, TILE_URL(x, y));
        if (!cached) {
          fetched += 1;
          await sleep(100);
        }
        if (!bytes) continue;
        const layer = new VectorTile(new PbfReader(new Uint8Array(bytes))).layers.building;
        if (!layer) continue;
        for (let i = 0; i < layer.length; i += 1) {
          const feature = layer.feature(i);
          if (WALLLESS_BUILDING_CODES.has(Number(feature.properties.ftCode))) continue;
          const shape = footprint(buildingPolygons(feature.toGeoJSON(x, y, TILE_ZOOM).geometry));
          if (!shape || shape.area < MIN_HOUSE_AREA_SQUARE_METERS) continue;
          // タイルは境目の外も少し含むので、境目の近くの建物は隣のタイルにも入っている。重心があるタイルでだけ数える
          if (!sameTile(shape.center, x, y)) continue;
          if (!insideMultiPolygon(shape.center, school.boundary)) continue;
          houses.push({ school: school.name, center: shape.center });
        }
      }
    }
    console.log(`${school.name}：タイル ${(maxX - minX + 1) * (maxY - minY + 1)} 枚（新しく取った ${fetched} 枚）`);
  }
  return houses;
}

// ---------- 道 ----------

function buildGraph(ways) {
  const xs = [];
  const ys = [];
  const adjacency = [];
  const osmIndex = new Map();
  const addPoint = (x, y) => {
    xs.push(x);
    ys.push(y);
    adjacency.push([]);
    return xs.length - 1;
  };
  const connect = (a, b) => {
    const length = Math.hypot(xs[a] - xs[b], ys[a] - ys[b]);
    adjacency[a].push(b, length);
    adjacency[b].push(a, length);
  };
  for (const way of ways) {
    if (!way.geometry || way.geometry.length < 2) continue;
    let previous = null;
    way.geometry.forEach((point, index) => {
      if (!point) return;
      const [x, y] = toMeters(point.lon, point.lat);
      const id = way.nodes[index];
      let current = osmIndex.get(id);
      if (current === undefined) {
        current = addPoint(x, y);
        osmIndex.set(id, current);
      }
      if (previous !== null) {
        const length = Math.hypot(xs[current] - xs[previous], ys[current] - ys[previous]);
        const pieces = Math.ceil(length / ROAD_POINT_SPACING_METERS);
        let from = previous;
        for (let k = 1; k < pieces; k += 1) {
          const t = k / pieces;
          const middle = addPoint(xs[previous] + (xs[current] - xs[previous]) * t, ys[previous] + (ys[current] - ys[previous]) * t);
          connect(from, middle);
          from = middle;
        }
        connect(from, current);
      }
      previous = current;
    });
  }
  const buckets = new Map();
  for (let i = 0; i < xs.length; i += 1) {
    const key = `${Math.floor(xs[i] / SNAP_BUCKET_METERS)},${Math.floor(ys[i] / SNAP_BUCKET_METERS)}`;
    const bucket = buckets.get(key);
    if (bucket) bucket.push(i);
    else buckets.set(key, [i]);
  }
  return { xs, ys, adjacency, buckets };
}

// 最寄りの道の点（MAX_SNAP_METERS より遠ければ null）
function nearestPoint(graph, x, y) {
  const bx = Math.floor(x / SNAP_BUCKET_METERS);
  const by = Math.floor(y / SNAP_BUCKET_METERS);
  let best = null;
  let bestDistance = Infinity;
  const maxRing = Math.ceil(MAX_SNAP_METERS / SNAP_BUCKET_METERS);
  for (let ring = 0; ring <= maxRing; ring += 1) {
    // この輪より内側で見つかっていれば、外の輪の点はもっと遠い
    if (best !== null && bestDistance <= (ring - 1) * SNAP_BUCKET_METERS) break;
    for (let dx = -ring; dx <= ring; dx += 1) {
      for (let dy = -ring; dy <= ring; dy += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
        for (const i of graph.buckets.get(`${bx + dx},${by + dy}`) ?? []) {
          const distance = Math.hypot(graph.xs[i] - x, graph.ys[i] - y);
          if (distance < bestDistance) {
            best = i;
            bestDistance = distance;
          }
        }
      }
    }
  }
  return best === null || bestDistance > MAX_SNAP_METERS ? null : { index: best, distance: bestDistance };
}

function dijkstra(graph, source) {
  const distances = new Float64Array(graph.xs.length).fill(Infinity);
  distances[source] = 0;
  const heap = [[0, source]];
  const push = (item) => {
    heap.push(item);
    let i = heap.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (heap[parent][0] <= heap[i][0]) break;
      [heap[parent], heap[i]] = [heap[i], heap[parent]];
      i = parent;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length > 0) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const left = 2 * i + 1;
        const right = left + 1;
        let smallest = i;
        if (left < heap.length && heap[left][0] < heap[smallest][0]) smallest = left;
        if (right < heap.length && heap[right][0] < heap[smallest][0]) smallest = right;
        if (smallest === i) break;
        [heap[smallest], heap[i]] = [heap[i], heap[smallest]];
        i = smallest;
      }
    }
    return top;
  };
  while (heap.length > 0) {
    const [distance, node] = pop();
    if (distance > distances[node]) continue;
    const edges = graph.adjacency[node];
    for (let k = 0; k < edges.length; k += 2) {
      const next = edges[k];
      const candidate = distance + edges[k + 1];
      if (candidate < distances[next]) {
        distances[next] = candidate;
        push([candidate, next]);
      }
    }
  }
  return distances;
}

// ---------- 計算 ----------

console.log("小学校区と学校の位置を読みます（map_data）");
const schools = await loadSchools();
const roadBox = boundingBox(
  schools.flatMap((school) => school.boundary),
  ROAD_MARGIN_METERS,
);
console.log("OpenStreetMap の道を読みます");
const ways = await loadRoads(roadBox);
const graph = buildGraph(ways);
console.log(`道：${ways.length} 本・点 ${graph.xs.length} 個`);
console.log("国土地理院の建物を読みます");
const houses = await loadHouses(schools);

const results = [];
const report = [];
for (const school of schools) {
  const start = nearestPoint(graph, ...toMeters(...school.location));
  if (!start) throw new Error(`${school.name} の近くに道がない`);
  const distances = dijkstra(graph, start.index);
  const times = [];
  const meters = [];
  const cells = new Map();
  let unconnected = 0;
  let farFromRoad = 0;
  const own = houses.filter((house) => house.school === school.name);
  for (const house of own) {
    const snap = nearestPoint(graph, ...toMeters(...house.center));
    if (!snap || !Number.isFinite(distances[snap.index])) {
      unconnected += 1;
      continue;
    }
    if (snap.distance > 40) farFromRoad += 1;
    const distance = snap.distance + distances[snap.index] + start.distance;
    times.push(distance / WALK_METERS_PER_MINUTE);
    meters.push(distance);
    const key = cellIndex(house.center).join(",");
    const cell = cells.get(key) ?? { times: [], meters: [] };
    cell.times.push(distance / WALK_METERS_PER_MINUTE);
    cell.meters.push(distance);
    cells.set(key, cell);
  }
  const sortedTimes = [...times].sort((a, b) => a - b);
  const sortedMeters = [...meters].sort((a, b) => a - b);
  const median = quantile(sortedTimes, 0.5);
  const p80 = quantile(sortedTimes, 0.8);
  const walkCells = [...cells.entries()]
    .filter(([, cell]) => cell.times.length >= MIN_HOUSES_PER_CELL)
    .map(([key, cell]) => {
      const [ix, iy] = key.split(",").map(Number);
      const cellTimes = cell.times.sort((a, b) => a - b);
      const cellMeters = cell.meters.sort((a, b) => a - b);
      return [ix, iy, Math.round(quantile(cellTimes, 0.5)), Math.round(quantile(cellMeters, 0.5) / 10)];
    })
    .sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  results.push({
    name: school.name,
    district: school.district,
    location: school.location,
    houses: times.length,
    medianMinutes: Math.ceil(median),
    p80Minutes: Math.ceil(p80),
    boundary: school.boundary,
    cells: walkCells,
  });
  report.push({
    校区: school.name,
    建物数: times.length,
    中央値: median.toFixed(1),
    "8割": p80.toFixed(1),
    道のり中央値: `${(quantile(sortedMeters, 0.5) / 1000).toFixed(2)}km`,
    道につながらない: unconnected,
    "道から40m超": `${((farFromRoad / Math.max(times.length, 1)) * 100).toFixed(0)}%`,
    "60分超": times.filter((t) => t > 60).length,
    升目: walkCells.length,
    家が少ない升目: cells.size - walkCells.length,
  });
}
console.table(report);

mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, `${JSON.stringify({ computedOn: todayInJapan(), schools: results })}\n`);
console.log(`public/data/school-walk.json を書きました（${(readFileSync(outFile).length / 1024).toFixed(0)} KB）`);
