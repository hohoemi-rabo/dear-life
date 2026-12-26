import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { COMPARE_SECTIONS } from "@/components/kurabe/rows";
import type { KarteCard } from "@/lib/conditions/labels";
import { ScreenDataError } from "@/lib/data/fetch-screen-data";
import type { DistrictData, ScreenData } from "@/lib/data/screen-data";
import type { SchoolWalkData } from "@/lib/school-walk/walk";
import { SPLIT_SCHOOL_DISTRICT } from "@/lib/school-walk/walk";
import type { DistrictId } from "@/lib/town-district/resolve";
import { url } from "@/test/fake-navigation";
import { karteScreenData } from "@/test/karte-fixture";
import { availableFixture, marketFixture, sourceFixture } from "@/test/screen-data-fixture";
import { SCHOOL_WALK_JSON, stubSchoolWalkFetch } from "@/test/school-walk-file";

vi.mock("next/navigation", async () => (await import("@/test/fake-navigation")).nextNavigation);

let loading: Promise<ScreenData>;
const clearCache = vi.fn();
vi.mock("@/lib/data/load-screen-data", () => ({ loadScreenData: () => loading, clearScreenDataCache: () => clearCache() }));

const SOURCE = sourceFixture("x");
const facilities = (count: number) =>
  availableFixture(
    Array.from({ length: count }, (_, i) => ({ name: `施設${i}`, subkind: null, address: null, hazards: [] })),
    SOURCE,
  );
const IGARA: Partial<DistrictData> = {
  market: { land: marketFixture(20000, 80), house_built_within_20y: marketFixture(25000000, 11), house_built_over_20y: marketFixture(6800000, 35) },
  busStops: facilities(16),
  evacuationSites: facilities(17),
  population: availableFixture({ asOf: "2020-10-01", total: 13285, age0to14: 1800, age15to64: 7485, age65plus: 4000 }, SOURCE),
};

function withDistricts(): ScreenData {
  const data = karteScreenData();
  const { districts } = data;
  return { ...data, districts: { ...districts, igara: { ...districts.igara, ...IGARA } } };
}
let data: ScreenData;

// 歩く時間は1回だけ読んで覚えておく作りなので、テストごとに読み込み直す
async function openList(query: string) {
  url.set(`/karte?${query}`);
  const { KarteView } = await import("./KarteView");
  await act(async () => {
    render(<KarteView />);
  });
}
async function openDetail(card: KarteCard, query: string) {
  cleanup();
  url.set(`/karte/x?${query}`);
  const { KarteDetailView } = await import("./KarteDetailView");
  await act(async () => {
    render(<KarteDetailView card={card} />);
  });
}

const memo = () => screen.getByRole("region", { name: "わが家の確認ポイント" });
const card = (id: string) => document.getElementById(`karte-${id}`) as HTMLElement;

function compareCell(id: string, district: DistrictId): string {
  const row = COMPARE_SECTIONS.flatMap((section) => section.rows).find((item) => item.id === id);
  if (!row) throw new Error(`地区くらべに ${id} の行がない`);
  const { container, unmount } = render(<div>{row.cell(data.districts[district], "large")}</div>);
  const text = container.textContent ?? "";
  unmount();
  return text;
}

beforeEach(() => {
  vi.resetModules();
  localStorage.clear();
  clearCache.mockReset();
  data = withDistricts();
  loading = Promise.resolve(data);
  stubSchoolWalkFetch();
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("カルテの最初の画面の数字（059）", () => {
  it("確認ポイントに、歩く時間・バスで行ける施設・中央値と件数を出し、問いとボタンは残す", async () => {
    await openList("d=kanae&a=2&k=2&h=new&c=0");
    const items = within(memo()).getAllByRole("listitem").map((item) => item.textContent);
    const find = (text: string) => items.find((item) => item?.includes(text));
    expect(find("子どもが通う学校や保育施設は、どこにある？")).toContain("鼎小まで歩いて、半分の家が23分以内目安学校・保育施設を見る");
    expect(find("どんな移動手段がある？")).toContain("バスで乗り換えなしで行ける施設3か所主な行き先のうち駅・バス停を地図で見る");
    expect(find("価格の目安と")).toContain("築20年以内の中古戸建ての中央値3,350万円取引12件・参考値住まいの詳細を見る");
  });

  it("下のカードの数字は、確認ポイントと同じ。防災・人口はカードにだけ出る", async () => {
    await openList("d=kanae&a=2&k=2&h=new&c=0");
    expect(card("childcare")).toHaveTextContent("鼎小まで歩いて、半分の家が23分以内目安");
    expect(card("transport")).toHaveTextContent("バスで乗り換えなしで行ける施設3か所");
    expect(card("housing")).toHaveTextContent("3,350万円");
    expect(card("disaster")).toHaveTextContent("地区の指定緊急避難場所1か所");
    expect(card("population")).toHaveTextContent("人口12,000人");
    expect(memo()).not.toHaveTextContent("指定緊急避難場所");
  });

  it("地区・住まい・車を変えると、数字も変わる", async () => {
    await openList("d=kanae&a=2&k=1&h=new&c=0");
    const choose = async (name: string, value: string) => {
      const select = within(screen.getByRole("complementary", { name: "わが家の設定" })).getByRole("combobox", { name });
      await act(async () => {
        fireEvent.change(select, { target: { value } });
      });
    };
    await choose("地区", "igara");
    expect(memo()).toHaveTextContent("伊賀良小まで歩いて、半分の家が26分以内");
    expect(memo()).toHaveTextContent("2,500万円取引11件・参考値");
    expect(card("population")).toHaveTextContent("13,285人");
    await choose("住まい", "old");
    expect(memo()).toHaveTextContent("築21年以上の中古戸建ての中央値680万円取引35件・参考値");
    await choose("住まい", "rent");
    expect(memo()).toHaveTextContent("飯田市の家賃の平均（1か月）約5.0万円参考値");
    await choose("車", "1");
    expect(card("transport")).toHaveTextContent("地区のバス停16か所");
    expect(card("transport")).not.toHaveTextContent("バスで乗り換えなしで行ける施設");
  });

  it("中心市街地は3校を1つにまとめず、学校ごとに出す", async () => {
    await openList("d=chushin&a=2&k=1&h=new&c=1");
    for (const place of [memo(), card("childcare")]) {
      expect(place).toHaveTextContent("小学校まで歩いて、半分の家が（目安）浜井場小11分以内追手町小15分以内丸山小20分以内");
    }
    const walk = JSON.parse(SCHOOL_WALK_JSON) as SchoolWalkData;
    const split = new Set(walk.schools.filter((school, i, all) => all.findIndex((other) => other.district === school.district) !== i).map((school) => school.district));
    expect([...split]).toEqual([SPLIT_SCHOOL_DISTRICT]);
  });

  it("詳細・地区くらべの数字と同じ", async () => {
    const query = "d=kanae&a=2&k=1&h=new&c=0";
    await openDetail("transport", query);
    expect(document.body).toHaveTextContent("鼎から乗り換えなしで行ける施設3か所");
    await openDetail("childcare", query);
    expect(document.body).toHaveTextContent("半分の家が23分以内");
    await openDetail("housing", query);
    expect(document.body).toHaveTextContent("3,350万円取引12件・参考値");
    await openDetail("population", query);
    expect(document.body).toHaveTextContent("12,000人");
    cleanup();
    expect(compareCell("house-within-20y", "kanae")).toContain("3,350万円");

    await openList("d=igara&a=2&k=1&h=new&c=1");
    const shown = { transport: card("transport").textContent, disaster: card("disaster").textContent, population: card("population").textContent };
    cleanup();
    expect(shown.transport).toContain(compareCell("bus-stops", "igara"));
    expect(shown.disaster).toContain(compareCell("evacuation-sites", "igara"));
    expect(shown.population).toContain(compareCell("total", "igara"));
  });

  it("「該当なし」と「データ未取得」を分けて出す", async () => {
    await openList("d=kanae&a=2&k=0&h=old&c=1");
    expect(memo()).toHaveTextContent("築21年以上の中古戸建ての中央値該当なし");
    cleanup();
    await openList("d=kamisato&a=2&k=0&h=new&c=0");
    expect(memo()).toHaveTextContent("バスで乗り換えなしで行ける施設データ未取得");
    expect(card("disaster")).toHaveTextContent("地区の指定緊急避難場所データ未取得");
    expect(card("population")).toHaveTextContent("人口データ未取得");
  });

  it("歩く時間を読めなくても、ほかの数字は出す", async () => {
    vi.stubGlobal("fetch", () => Promise.resolve(new Response("", { status: 404 })));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    await openList("d=kanae&a=2&k=1&h=new&c=0");
    expect(memo()).toHaveTextContent("小学校まで歩いて、半分の家がデータ未取得");
    expect(memo()).toHaveTextContent("3,350万円");
    expect(card("disaster")).toHaveTextContent("1か所");
  });

  it("データが届く前から、問い・ボタン・数字の名前を出す", async () => {
    loading = new Promise(() => {});
    await openList("d=kanae&a=2&k=0&h=new&c=0");
    expect(within(memo()).getByRole("link", { name: "住まいの詳細を見る" })).toBeInTheDocument();
    expect(memo()).toHaveTextContent("築20年以内の中古戸建ての中央値");
    expect(memo()).toHaveTextContent("バスで乗り換えなしで行ける施設");
    expect(memo()).not.toHaveTextContent("万円");
  });

  it("画面のデータを読めなかったら確認ポイントには短い文だけを出し、「もう一度読み込む」を1回押すと全部の数字が出る", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { ScreenDataError: FreshError } = (await import("@/lib/data/fetch-screen-data")) as { ScreenDataError: typeof ScreenDataError };
    loading = Promise.reject(new FreshError("timeout", "読めない"));
    loading.catch(() => {});
    clearCache.mockImplementation(() => {
      loading = Promise.resolve(data);
    });
    await openList("d=kanae&a=2&k=0&h=new&c=0");
    expect(memo()).toHaveTextContent("データを読み込めませんでした");
    expect(within(memo()).queryByRole("button", { name: "もう一度読み込む" })).toBeNull();
    await act(async () => {
      fireEvent.click(screen.getAllByRole("button", { name: "もう一度読み込む" })[0]);
    });
    expect(memo()).toHaveTextContent("3,350万円");
    expect(card("disaster")).toHaveTextContent("1か所");
    expect(screen.queryByText("データを読み込めませんでした")).toBeNull();
    expect(clearCache).toHaveBeenCalledTimes(1);
  });

  it("印刷の「カルテのまとめ」にも同じ数字を出す", async () => {
    window.print = vi.fn();
    await openList("d=kanae&a=2&k=1&h=new&c=0");
    fireEvent.click(screen.getByRole("button", { name: "印刷する" }));
    const { loadKartePrintDocument } = await import("./KartePrint");
    await act(async () => {
      await loadKartePrintDocument();
    });
    const paper = document.querySelector("[data-print-document]") as HTMLElement;
    const summary = within(paper).getByLabelText("カルテのまとめ");
    expect(summary).toHaveTextContent("鼎小まで歩いて、半分の家が23分以内");
    expect(summary).toHaveTextContent("バスで乗り換えなしで行ける施設3か所");
    expect(summary).toHaveTextContent("人口12,000人");
  });
});
