import { describe, expect, it } from "vitest";
import { parseSchoolWalkData } from "./load";
import { clampCenter, mapZoom, project, unproject, visibleTiles } from "./map";
import { schoolWalkSourceStates } from "./sources";
import {
  CELL_DEGREES,
  GRID_ORIGIN,
  WALK_BANDS,
  cellBounds,
  cellIndex,
  formatWalkKilometers,
  insideMultiPolygon,
  lookupWalk,
  quantile,
  shortSchoolName,
  walkBandIndex,
  type LngLat,
  type MultiPolygonCoordinates,
  type SchoolWalk,
} from "./walk";

// 経度・緯度の四角（外周だけ）
function square(west: number, south: number, east: number, north: number): MultiPolygonCoordinates {
  return [
    [
      [
        [west, south],
        [east, south],
        [east, north],
        [west, north],
        [west, south],
      ],
    ],
  ];
}

// 升目 (ix, iy) の真ん中
function cellCenter(ix: number, iy: number): LngLat {
  return [GRID_ORIGIN.longitude + (ix + 0.5) * CELL_DEGREES.longitude, GRID_ORIGIN.latitude + (iy + 0.5) * CELL_DEGREES.latitude];
}

function school(overrides: Partial<SchoolWalk>): SchoolWalk {
  return {
    name: "上郷小学校",
    district: "kamisato",
    location: [137.84, 35.52],
    houses: 100,
    medianMinutes: 22,
    p80Minutes: 31,
    boundary: square(137.8, 35.5, 137.9, 35.55),
    cells: [],
    ...overrides,
  };
}

describe("升目", () => {
  it("押した場所の升目の番号と、升目の角が対応する", () => {
    const [ix, iy] = cellIndex([137.84, 35.52]);
    const { west, south, east, north } = cellBounds(ix, iy);
    expect(west).toBeLessThanOrEqual(137.84);
    expect(east).toBeGreaterThan(137.84);
    expect(south).toBeLessThanOrEqual(35.52);
    expect(north).toBeGreaterThan(35.52);
  });
});

describe("押した場所の時間（lookupWalk）", () => {
  const [ix, iy] = cellIndex([137.84, 35.52]);
  const kamisato = school({ cells: [[ix, iy, 14, 84]] });

  it("家が3軒以上ある升目は、その升目の時間と道のりを返す", () => {
    expect(lookupWalk(cellCenter(ix, iy), [kamisato])).toEqual({ status: "found", school: kamisato, minutes: 14, meters: 840 });
  });

  it("校区の中でも、升目の時間がない（家が少ない）ところは sparse", () => {
    expect(lookupWalk(cellCenter(ix + 1, iy), [kamisato])).toEqual({ status: "sparse", school: kamisato });
  });

  it("どの学校の校区にも入らないところは outside", () => {
    expect(lookupWalk([137.7, 35.45], [kamisato])).toEqual({ status: "outside" });
  });

  it("中心市街地では、押した場所の校区の学校に切りかわる", () => {
    const west = school({ name: "丸山小学校", district: "chushin", boundary: square(137.8, 35.5, 137.82, 35.55), cells: [[0, 0, 0, 0]] });
    const east = school({ name: "浜井場小学校", district: "chushin", boundary: square(137.82, 35.5, 137.84, 35.55) });
    expect(lookupWalk([137.81, 35.52], [west, east])).toMatchObject({ status: "sparse", school: { name: "丸山小学校" } });
    expect(lookupWalk([137.83, 35.52], [west, east])).toMatchObject({ status: "sparse", school: { name: "浜井場小学校" } });
  });

  it("校区の穴（ほかの学校の校区が中にある）は外として扱う", () => {
    const withHole: MultiPolygonCoordinates = [
      [
        square(137.8, 35.5, 137.9, 35.6)[0][0],
        [
          [137.84, 35.54],
          [137.86, 35.54],
          [137.86, 35.56],
          [137.84, 35.56],
          [137.84, 35.54],
        ],
      ],
    ];
    expect(insideMultiPolygon([137.81, 35.51], withHole)).toBe(true);
    expect(insideMultiPolygon([137.85, 35.55], withHole)).toBe(false);
  });
});

describe("色の6段階", () => {
  it("上限の分を含む（10分ちょうどは〜10分、46分は45分より長い）", () => {
    expect(WALK_BANDS.map((band) => band.label)).toEqual(["〜10分", "10〜15分", "15〜20分", "20〜30分", "30〜45分", "45分より長い"]);
    expect([0, 10, 11, 15, 20, 21, 30, 45, 46, 120].map(walkBandIndex)).toEqual([0, 0, 1, 1, 2, 3, 3, 4, 5, 5]);
  });
});

describe("書き方", () => {
  it("学校の短い名前と道のり", () => {
    expect(shortSchoolName("追手町小学校")).toBe("追手町小");
    expect(formatWalkKilometers(840)).toBe("約0.8km");
    expect(formatWalkKilometers(1349)).toBe("約1.3km");
    expect(formatWalkKilometers(2000)).toBe("約2.0km");
  });

  it("分位は線形に補間する", () => {
    expect(quantile([1, 2, 3, 4], 0.5)).toBe(2.5);
    expect(quantile([10, 20, 30, 40, 50], 0.8)).toBe(42);
    expect(() => quantile([], 0.5)).toThrow();
  });
});

describe("地図の座標", () => {
  it("経度・緯度と画素を行き来できる", () => {
    const [longitude, latitude] = unproject(project([137.8425, 35.519], 15), 15);
    expect(longitude).toBeCloseTo(137.8425, 6);
    expect(latitude).toBeCloseTo(35.519, 6);
  });

  it("スマホの幅は1段引いた地図にする", () => {
    expect(mapZoom(343)).toBe(14);
    expect(mapZoom(980)).toBe(15);
  });

  it("見えている範囲のタイルを並べる", () => {
    expect(visibleTiles({ x: 512, y: 512 }, 256, 256, 15)).toEqual([
      { x: 1, y: 1 },
      { x: 2, y: 1 },
      { x: 1, y: 2 },
      { x: 2, y: 2 },
    ]);
  });

  it("地図の真ん中を校区の範囲の外へ出さない", () => {
    expect(clampCenter({ x: -5, y: 50 }, { minX: 0, minY: 0, maxX: 100, maxY: 40 })).toEqual({ x: 0, y: 40 });
  });
});

describe("ファイルの読み込み", () => {
  it("形が合うファイルだけを読む", () => {
    const data = { computedOn: "2026-12-11", schools: [school({})] };
    expect(parseSchoolWalkData(data)).toEqual(data);
    expect(() => parseSchoolWalkData({ computedOn: "2026-12-11" })).toThrow();
    expect(() => parseSchoolWalkData({ computedOn: "2026-12-11", schools: [{ ...school({}), district: "matsuo" }] })).toThrow();
  });
});

describe("出典", () => {
  it("公開済みの出典だけを、校区 → 家 → 道 → 下地の順に出す", () => {
    const source = (id: string) => ({ id, name: id, publisher: "", url: null, license: null, credit: null, periodLabel: null, checkedOn: null, fetchedOn: null });
    const states = schoolWalkSourceStates([source("gsi_pale_map"), source("osm_highways"), source("reinfolib_xkt004")]);
    expect(states.map((state) => state.status === "available" && state.source.id)).toEqual(["reinfolib_xkt004", "osm_highways", "gsi_pale_map"]);
  });
});
