import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cellIndex, type MultiPolygonCoordinates, type SchoolWalk, type SchoolWalkData } from "@/lib/school-walk/walk";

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

// 地図の真ん中（学校の位置）の升目に時間を入れておく。キーボードの Enter は地図の真ん中を押したことになる
function walkSchool(name: string, district: SchoolWalk["district"], location: [number, number], minutes: [number, number], cellMinutes?: number): SchoolWalk {
  const [ix, iy] = cellIndex(location);
  return {
    name,
    district,
    location,
    houses: 1000,
    medianMinutes: minutes[0],
    p80Minutes: minutes[1],
    boundary: square(location[0] - 0.01, location[1] - 0.01, location[0] + 0.01, location[1] + 0.01),
    cells: cellMinutes === undefined ? [] : [[ix, iy, cellMinutes, 52]],
  };
}

const DATA: SchoolWalkData = {
  computedOn: "2026-12-11",
  schools: [
    walkSchool("上郷小学校", "kamisato", [137.8425, 35.519], [22, 31], 9),
    walkSchool("丸山小学校", "chushin", [137.81, 35.52], [20, 28]),
    walkSchool("浜井場小学校", "chushin", [137.84, 35.53], [11, 13]),
    walkSchool("追手町小学校", "chushin", [137.83, 35.5], [15, 20]),
  ],
};

async function renderPanel(district: SchoolWalk["district"], districtName: string, { printing = false } = {}) {
  // ファイルは1回だけ読んで覚えておく作りなので、テストごとに読み込み直す
  vi.resetModules();
  const { SchoolWalkPanel } = await import("./SchoolWalk");
  // 読み込み直した部品と同じ印刷の文脈を使う
  const { PrintModeProvider } = await import("@/components/print/PrintMode");
  await act(async () => {
    render(
      <PrintModeProvider value={printing}>
        <SchoolWalkPanel district={district} districtName={districtName} />
      </PrintModeProvider>,
    );
  });
}

describe("SchoolWalkPanel（小学校まで歩いて何分？053）", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(private callback: ResizeObserverCallback) {}
        observe() {
          this.callback([{ contentRect: { width: 980, height: 440 } } as ResizeObserverEntry], this as unknown as ResizeObserver);
        }
        disconnect() {}
      },
    );
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(DATA), { status: 200 })));
  });
  afterEach(() => vi.unstubAllGlobals());

  it("1校の地区は数字2つを出し、地図の真ん中を押すと時間と道のりが出る", async () => {
    await renderPanel("kamisato", "上郷");
    expect(screen.getByRole("heading", { name: "上郷小まで、歩いて何分？" })).toBeInTheDocument();
    expect(screen.getByText("半分の家が").closest("div")).toHaveTextContent("22分以内");
    expect(screen.getByText("8割の家が").closest("div")).toHaveTextContent("31分以内");
    expect(screen.getByText("地図を押すと、ここに時間が出ます")).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("application"), { key: "Enter" });
    expect(screen.getByText("押した場所から上郷小まで")).toBeInTheDocument();
    expect(screen.getByText("（道のりで約0.5km）")).toBeInTheDocument();
  });

  it("中心市街地は3校の表を、半分の家の時間が短い順に出す。升目の時間がない場所は「家が少ない」", async () => {
    await renderPanel("chushin", "中心市街地");
    expect(screen.getByRole("heading", { name: "小学校まで、歩いて何分？" })).toBeInTheDocument();
    expect(screen.getByText("中心市街地は、住む町で通う小学校が3つに分かれます。")).toBeInTheDocument();
    expect(screen.getAllByRole("rowheader").map((cell) => cell.textContent)).toEqual(["浜井場小", "追手町小", "丸山小"]);
    // 3校の真ん中は、どの校区にも入らない
    fireEvent.keyDown(screen.getByRole("application"), { key: "Enter" });
    expect(screen.getByText("押した場所は、この地区の小学校の校区の外です")).toBeInTheDocument();
  });

  it("校区の中で家が少ない升目を押すと、目安を出さない", async () => {
    const sparse = { ...DATA, schools: [walkSchool("鼎小学校", "kanae", [137.82, 35.5], [23, 32])] };
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(sparse), { status: 200 })));
    await renderPanel("kanae", "鼎");
    fireEvent.keyDown(screen.getByRole("application"), { key: "Enter" });
    expect(screen.getByText("このあたりは家が少なく、目安を出していません")).toBeInTheDocument();
  });

  it("紙では押せないので、数字と地図の絵だけを出す", async () => {
    await renderPanel("kamisato", "上郷", { printing: true });
    expect(screen.getByText("半分の家が")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "小学校まで歩く時間の地図" })).toBeInTheDocument();
    expect(screen.queryByText("候補の家のあたりを、地図で押してください")).not.toBeInTheDocument();
    expect(screen.queryByText("地図を押すと、ここに時間が出ます")).not.toBeInTheDocument();
  });

  it("ファイルを読めなければデータ未取得と出す", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 404 })));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    await renderPanel("kamisato", "上郷");
    expect(screen.getByText("データ未取得")).toBeInTheDocument();
  });
});
