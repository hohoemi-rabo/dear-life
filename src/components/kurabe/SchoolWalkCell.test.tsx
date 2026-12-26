import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ScreenData } from "@/lib/data/screen-data";
import { NOTICES } from "@/lib/notices";
import type { SchoolWalkData } from "@/lib/school-walk/walk";
import type { DistrictId } from "@/lib/town-district/resolve";
import { url } from "@/test/fake-navigation";
import { SCHOOL_WALK_JSON, stubSchoolWalkFetch } from "@/test/school-walk-file";
import { availableFixture, screenDataFixture, sourceFixture } from "@/test/screen-data-fixture";

vi.mock("next/navigation", async () => (await import("@/test/fake-navigation")).nextNavigation);

let screenData: ScreenData;
vi.mock("@/lib/data/load-screen-data", () => ({ loadScreenData: () => Promise.resolve(screenData) }));

const ZONES = sourceFixture("iida_school_zone_rule", { name: "通学区域に関する規則 別表", publisher: "飯田市教育委員会" });
const zone = (townName: string, elementary: string) => ({ townName, elementarySchools: [elementary], juniorHighSchools: ["飯田東中学校"], isPartial: false });
const { schools: WALKS } = JSON.parse(SCHOOL_WALK_JSON) as SchoolWalkData;
const DISTRICTS: readonly DistrictId[] = ["kamisato", "kanae", "igara", "chushin"];
const LABEL = "小学校まで歩く時間";
const figures = (name: string) => {
  const walk = WALKS.find((school) => school.name === name) as SchoolWalkData["schools"][number];
  return `半分の家が${walk.medianMinutes}分以内8割の家が${walk.p80Minutes}分以内`;
};
const EXPECTED = [
  figures("上郷小学校"),
  figures("鼎小学校"),
  figures("伊賀良小学校"),
  // 時間の短い順ではなく、「通う小学校（学区）」の行と同じ並び
  `丸山小${figures("丸山小学校")}浜井場小${figures("浜井場小学校")}追手町小${figures("追手町小学校")}`,
];

// ファイルは1回だけ読んで覚えておく作りなので、テストごとに読み込み直す
async function open(query: string) {
  url.set(`/kurabe?${query}`);
  const { KurabeView } = await import("./KurabeView");
  await act(async () => {
    render(<KurabeView />);
  });
}
const row = (table: HTMLElement) => within(table).getByRole("rowheader", { name: new RegExp(`^${LABEL}`) }).closest("tr") as HTMLElement;
const cells = (table: HTMLElement) => within(row(table)).getAllByRole("cell").map((cell) => cell.textContent);
const definitions = () => within(screen.getByRole("region", { name: LABEL })).getAllByRole("definition").map((cell) => cell.textContent);

beforeEach(() => {
  vi.resetModules();
  stubSchoolWalkFetch();
  window.print = vi.fn();
  screenData = {
    ...screenDataFixture({ chushin: { schoolZones: availableFixture([zone("曙町", "丸山小学校"), zone("高羽町", "浜井場小学校"), zone("本町", "追手町小学校")], ZONES) } }),
    sources: ["reinfolib_xkt004", "gsi_vector_tile_buildings", "osm_highways", "gsi_pale_map"].map((id) => sourceFixture(id, { name: `出典 ${id}`, publisher: "出どころ" })),
  };
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("地区くらべの「小学校まで歩く時間」（060）", () => {
  it("タブと一覧の表に、「通う小学校（学区）」のすぐ下の行で4地区を出す。中心市街地は3校を分ける", async () => {
    for (const view of ["school", "all"]) {
      await open(`t=${view}&d=kanae`);
      const table = screen.getByRole("table");
      expect(cells(table)).toEqual(EXPECTED);
      expect(row(table).previousElementSibling).toHaveTextContent("通う小学校（学区）");
      cleanup();
    }
  });

  it("6校の数字が、カルテの詳細の数字と同じ", async () => {
    const { SchoolWalkPanel } = await import("@/components/karte/SchoolWalk");
    const shown: Record<string, readonly string[]> = {};
    for (const district of DISTRICTS) {
      await act(async () => {
        render(<SchoolWalkPanel district={district} districtName={district} />);
      });
      const minutes = [...(document.body.textContent ?? "").matchAll(/(\d+)分以内/g)].map((match) => match[1]);
      shown[district] = minutes.sort();
      cleanup();
    }
    await open("t=school");
    const compared = cells(screen.getByRole("table")).map((text) => [...(text ?? "").matchAll(/(\d+)分以内/g)].map((match) => match[1]).sort());
    expect(compared).toEqual(DISTRICTS.map((district) => shown[district]));
    expect(compared.flat()).toHaveLength(12);
  });

  it("スマホの2地区比較と4地区の一覧にも出す", async () => {
    await open("t=school&d=kanae&v=chushin");
    expect(definitions()).toEqual([EXPECTED[1], EXPECTED[3]]);
    cleanup();
    await open("t=school&d=kanae&v=all");
    expect(definitions()).toEqual(EXPECTED);
  });

  it("詳細と同じ注意書きをスマホでも隠さず、時間の計算に使った出典を足す（地図の出典は出さない）", async () => {
    await open("t=school&d=kanae");
    const panel = screen.getByRole("tabpanel");
    expect(within(panel).getByText(new RegExp(NOTICES.schoolWalk.slice(0, 12)))).not.toHaveClass("hidden");
    const sources = panel.querySelector("details") as HTMLElement;
    for (const id of ["reinfolib_xkt004", "gsi_vector_tile_buildings", "osm_highways"]) expect(sources).toHaveTextContent(`出典 ${id}`);
    expect(sources).not.toHaveTextContent("gsi_pale_map");
  });

  it("ファイルを読めないときは「データ未取得」にし、ほかの行と印刷は使える", async () => {
    vi.stubGlobal("fetch", () => Promise.resolve(new Response("", { status: 404 })));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    await open("t=school&d=kanae");
    expect(cells(screen.getByRole("table"))).toEqual(Array(4).fill("データ未取得"));
    expect(screen.getByRole("table")).toHaveTextContent("丸山小学校・浜井場小学校・追手町小学校");
    fireEvent.click(screen.getByRole("button", { name: "印刷する" }));
    expect(within(screen.getByRole("dialog")).getByRole("button", { name: "印刷する" })).toBeEnabled();
  });

  it("読み終わるまで印刷を待ち、紙にも4地区の時間と注意書きを出す", async () => {
    let respond: (response: Response) => void = () => {};
    vi.stubGlobal("fetch", () => new Promise<Response>((resolve) => (respond = resolve)));
    await open("t=school&d=kanae");
    fireEvent.click(screen.getByRole("button", { name: "印刷する" }));
    const sheet = within(screen.getByRole("dialog"));
    expect(sheet.getByRole("button", { name: "準備しています" })).toBeDisabled();
    await act(async () => respond(new Response(SCHOOL_WALK_JSON)));
    await act(async () => {
      fireEvent.click(sheet.getByRole("button", { name: "印刷する" }));
    });
    expect(window.print).toHaveBeenCalledTimes(1);
    const paper = within(document.querySelector("[data-print-document]") as HTMLElement);
    expect(cells(paper.getByRole("table", { name: "学校・子育てを4地区で並べた表" }))).toEqual(EXPECTED);
    expect(paper.getByText(new RegExp(NOTICES.schoolWalk.slice(0, 12)))).toBeInTheDocument();
  });
});
