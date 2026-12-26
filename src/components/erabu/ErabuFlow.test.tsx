import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ScreenData } from "@/lib/data/screen-data";
import { url } from "@/test/fake-navigation";
import { availableFixture, marketFixture, rentFixture, screenDataFixture, sourceFixture, tenureFixture } from "@/test/screen-data-fixture";
import { ErabuFlow } from "./ErabuFlow";

vi.mock("next/navigation", async () => (await import("@/test/fake-navigation")).nextNavigation);

let screenData: ScreenData;
vi.mock("@/lib/data/load-screen-data", () => ({ loadScreenData: () => Promise.resolve(screenData) }));
// 車0台のバス停の地図のシート。中身は BusStopMapSheet.test.tsx で確かめるので、ここでは読み込み中のままにする
vi.mock("@/lib/map/load-map-data", () => ({ loadMapData: () => new Promise(() => {}), clearMapDataCache: () => {} }));

const EDUCATION = sourceFixture("iida_education", { checkedOn: "2026-10-24", fetchedOn: null });
const CHILDCARE = sourceFixture("iida_childcare", { checkedOn: "2026-10-24", fetchedOn: null });
const BUS = sourceFixture("gtfs_minamishinshu_bus");

const PUBLISHED: ScreenData = {
  ...screenDataFixture({
    kamisato: {
      housingTenure: tenureFixture(5550, 1697),
      areaDescription: "上郷飯沼・上郷黒田・上郷別府",
      market: {
        land: marketFixture(28000, 202),
        house_built_within_20y: marketFixture(39_000_000, 12),
        house_built_over_20y: marketFixture(8_600_000, 39),
      },
      schools: availableFixture([{ name: "上郷小学校", subkind: "小学校", address: null }], EDUCATION),
      childcare: availableFixture(
        [
          { name: "A園", subkind: "認定こども園（保育所型）", address: null },
          { name: "B園", subkind: "認可私立保育所", address: null },
        ],
        CHILDCARE,
      ),
      busStops: availableFixture(
        [
          { name: "上郷公民館前", subkind: null, address: null },
          { name: "別府", subkind: null, address: null },
          { name: "黒田", subkind: null, address: null },
        ],
        BUS,
      ),
    },
  }),
  rent: rentFixture(),
};

async function open(query = "") {
  url.set(`/erabu?${query}`);
  await act(async () => {
    render(<ErabuFlow />);
  });
}

async function tap(name: string | RegExp) {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });
}

const params = () => new URLSearchParams(url.query);
const reply = () => screen.getByRole("region", { name: "選んだ条件のデータ" });

beforeEach(() => {
  screenData = PUBLISHED;
  url.push.mockReset();
});

describe("ErabuFlow：質問の進行", () => {
  it("最初は地区の質問で、選ぶまでは次へ進めない", async () => {
    await open();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("どの地区で暮らす？");
    expect(screen.getByRole("button", { name: /ここで暮らしてみる/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: "家族" })).toBeDisabled();
    expect(screen.queryByText(/を舞台に、暮らしをつくります。/)).not.toBeInTheDocument();
  });

  it("地区を選ぶと URL に入り、次へで家族の質問に進む。もどるで地区に戻っても選んだ地区は残る", async () => {
    await open();
    await tap("上郷");
    expect(params().get("d")).toBe("kamisato");
    expect(screen.getByRole("button", { name: "上郷" })).toHaveAttribute("aria-pressed", "true");
    expectStage("上郷を舞台に、暮らしをつくります。");

    await tap(/ここで暮らしてみる/);
    expect(params().get("q")).toBe("family");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("何人で暮らす？");
    expect(screen.getByRole("listitem", { current: "step" })).toHaveTextContent("家族");
    expect(screen.getByRole("button", { name: "地区（答えた）" })).toBeEnabled();

    await tap(/もどる/);
    expect(params().get("q")).toBe("district");
    expect(screen.getByRole("button", { name: "上郷" })).toHaveAttribute("aria-pressed", "true");
  });

  // 選んだ地区の札だけを立てる（050。2026-11-23 まさゆきさん）。札は押せない飾りで、地区は下の選択肢で選ぶ
  it("飯田市全体の絵には、選ぶまで札を出さず、選んだ地区の札だけを立てる", async () => {
    await open();
    const map = () => screen.getByRole("group", { name: "わが家のプレビュー：飯田市の4地区" });
    expect(within(map()).queryByTestId("district-map-label")).toBeNull();
    await tap("鼎");
    expect(within(map()).getAllByTestId("district-map-label").map((label) => label.textContent)).toEqual(["鼎"]);
    await tap("伊賀良");
    expect(within(map()).getAllByTestId("district-map-label").map((label) => label.textContent)).toEqual(["伊賀良"]);
  });

  it("飯田市全体の絵に、絵が写真に変わる動画の目印を出す（050）", async () => {
    await open();
    const map = screen.getByRole("group", { name: "わが家のプレビュー：飯田市の4地区" });
    expect(within(map).getByRole("button", { name: "上郷の飯沼神社：絵が本物の写真に変わる動画を見る" })).toBeInTheDocument();
  });

  describe("飯田の風景を見る（052）", () => {
    // 窓は少し沈みながら消えてから閉じる（0.22秒）
    const waitForGalleryClose = () => act(() => new Promise((resolve) => setTimeout(resolve, 250)));
    const galleryButtons = () => screen.getAllByRole("button", { name: "飯田の風景を見る" });

    it("PC の札・スマホのボタンから写真一覧を開き、条件を残したまま URL に入れる", async () => {
      await open("d=kanae");
      // PC は絵の右上の札、スマホは見出しの下のボタン（どちらかを CSS で隠す）
      expect(galleryButtons()).toHaveLength(2);
      await act(async () => {
        fireEvent.click(galleryButtons()[1]);
      });
      expect(url.push).toHaveBeenLastCalledWith("/erabu?d=kanae&g=all");
      expect(params().get("d")).toBe("kanae");
      expect(screen.getByRole("dialog", { name: "飯田の風景を見る" })).toBeInTheDocument();
    });

    it("一覧から場所を開いて、× で閉じると足した分だけ履歴を戻る", async () => {
      const go = vi.spyOn(window.history, "go").mockImplementation(() => {});
      await open();
      await act(async () => {
        fireEvent.click(galleryButtons()[0]);
      });
      await tap("ロータリー");
      expect(params().get("gs")).toBe("chushin-roundabout");
      expect(screen.getByRole("heading", { name: "中心市街地のロータリー" })).toBeInTheDocument();
      await tap("閉じる");
      await waitForGalleryClose();
      expect(go).toHaveBeenCalledWith(-2);
      go.mockRestore();
    });

    it("URL を開いた直後（足した履歴がない）の × は、窓のパラメータを消して閉じる", async () => {
      await open("d=igara&g=all");
      await tap("閉じる");
      await waitForGalleryClose();
      expect(url.query).toBe("d=igara");
      expect(screen.queryByRole("dialog")).toBeNull();
    });

    it("「〈場所〉をじっくり見る →」は動画を見るまで出さず、最後に見た場所の見比べる窓を開く", async () => {
      vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(() => Promise.resolve());
      vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
      await open();
      expect(screen.queryByRole("button", { name: /をじっくり見る/ })).toBeNull();
      await tap("上郷の飯沼神社：絵が本物の写真に変わる動画を見る");
      await tap("中心市街地の大宮神社：絵が本物の写真に変わる動画を見る");
      expect(screen.getByRole("button", { name: "大宮神社をじっくり見る" })).toBeInTheDocument();
      await tap("大宮神社をじっくり見る");
      expect(url.push).toHaveBeenLastCalledWith("/erabu?g=all&gs=chushin-shrine");
      expect(screen.getByRole("heading", { name: "中心市街地の大宮神社" })).toBeInTheDocument();
      vi.restoreAllMocks();
    });

    it("地区の質問でなければ、URL に窓のパラメータがあっても開かない", async () => {
      await open("d=kamisato&q=family&g=all");
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(screen.queryByRole("button", { name: "飯田の風景を見る" })).toBeNull();
    });
  });

  it("地区がないまま後ろの質問の URL を開いたら、地区の質問を出す", async () => {
    await open("q=car");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("どの地区で暮らす？");
  });

  it("家族は大人1〜2人・子ども0〜8人をタップで増減し、プレビューの家族も変わる", async () => {
    await open("d=kamisato&q=family");
    expect(screen.getByRole("group", { name: "わが家のプレビュー：上郷で暮らす、大人2人・子ども1人の家族" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "大人を1人増やす" })).toBeDisabled();
    for (let i = 0; i < 7; i++) await tap("子どもを1人増やす");
    expect(params().get("k")).toBe("8");
    expect(screen.getByRole("button", { name: "子どもを1人増やす" })).toBeDisabled();
    await tap("大人を1人減らす");
    expect(params().get("a")).toBe("1");
    expect(screen.getByRole("button", { name: "大人を1人減らす" })).toBeDisabled();
    expect(screen.getByRole("group", { name: "わが家のプレビュー：上郷で暮らす、お母さん・子ども8人の家族" })).toBeInTheDocument();
  });

  it("子ども5人目からは絵の人を増やさず、「＋N人」の札で数える", async () => {
    await open("d=kamisato&k=4&q=family");
    expect(screen.queryByTestId("extra-children")).not.toBeInTheDocument();
    await tap("子どもを1人増やす");
    expect(screen.getByTestId("extra-children")).toHaveTextContent("＋1人");
    await tap("子どもを1人増やす");
    expect(screen.getByTestId("extra-children")).toHaveTextContent("＋2人");
    await tap("子どもを1人減らす");
    await tap("子どもを1人減らす");
    expect(screen.queryByTestId("extra-children")).not.toBeInTheDocument();
  });

  it("大人1人のときだけ、お母さん・お父さんを選べる（ひとり親の家族）", async () => {
    await open("d=kamisato&q=family");
    expect(screen.queryByRole("button", { name: "お父さん" })).not.toBeInTheDocument();
    await tap("大人を1人減らす");
    expect(screen.getByRole("button", { name: "お母さん" })).toHaveAttribute("aria-pressed", "true");
    expect(params().get("o")).toBe("mother");
    await tap("お父さん");
    expect(params().get("o")).toBe("father");
    expect(screen.getByRole("button", { name: "お父さん" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("group", { name: "わが家のプレビュー：上郷で暮らす、お父さん・子ども1人の家族" })).toBeInTheDocument();
    await tap("大人を1人増やす");
    expect(screen.queryByRole("button", { name: "お父さん" })).not.toBeInTheDocument();
    expect(params().has("o")).toBe(false);
  });

  it("一人暮らし（大人1人・子ども0人）のときは、女性・男性と呼ぶ", async () => {
    await open("d=kamisato&q=family");
    await tap("大人を1人減らす");
    await tap("子どもを1人減らす");
    expect(screen.getByRole("button", { name: "女性" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("button", { name: "お母さん" })).not.toBeInTheDocument();
    await tap("男性");
    expect(params().get("o")).toBe("father");
    expect(screen.getByRole("group", { name: "わが家のプレビュー：上郷で暮らす、男性・子ども0人の家族" })).toBeInTheDocument();
    await tap("子どもを1人増やす");
    expect(screen.getByRole("button", { name: "お父さん" })).toHaveAttribute("aria-pressed", "true");
  });

  it("車は 0台 を選んだ状態で開き、そのまま進むと c=0 が URL に入る。「まだ決めない」はない（063）", async () => {
    await open("d=kamisato&q=car");
    expect(screen.getByRole("button", { name: /^0台/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("button", { name: "まだ決めない" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /バス停と駅を地図で見る/ })).toBeInTheDocument();
    await tap(/大切にしたいことへ/);
    expect(params().get("c")).toBe("0");
    expect(params().get("q")).toBe("priorities");
  });

  it("車：1台を押してすぐ進んでも、0台に戻さない（063・057）", async () => {
    await open("d=kamisato&q=car");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /^1台/ }));
      fireEvent.click(screen.getByRole("button", { name: /大切にしたいことへ/ }));
    });
    expect(params().get("c")).toBe("1");
    expect(params().get("q")).toBe("priorities");
  });

  it("車：選ばずにもどるときは、車を URL に入れない（063）", async () => {
    await open("d=kamisato&q=car");
    await tap(/もどる/);
    expect(params().get("q")).toBe("housing");
    expect(params().get("c")).toBeNull();
  });

  it("車を選んでいないのに大切なことを開くと、車の質問に戻す", async () => {
    await open("d=kamisato&a=1&k=0&q=priorities");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("車は、何台で暮らす？");
  });

  it("大切にしたいことは複数選べ、最後に条件つきで くらしを見る へ進む", async () => {
    await open("d=kamisato&a=2&k=1&h=old&c=0&q=priorities");
    await tap("防災");
    await tap("住まい");
    const link = screen.getByRole("link", { name: /わが家の一年を見にいく/ });
    expect(link).toHaveAttribute("href", "/kurashi?d=kamisato&a=2&k=1&h=old&c=0&p=housing%2Cdisaster");
    expect(link.getAttribute("href")).not.toContain("q=");
    // 「選ばずに進む」は、スマホは操作の帯の丸いボタン、PC は右の列の文字だけのリンク（CSS で片方だけ見せる）。行き先は同じ
    const skips = screen.getAllByRole("link", { name: "選ばずに進む" });
    expect(skips).toHaveLength(2);
    for (const skip of skips) expect(skip).toHaveAttribute("href", "/kurashi?d=kamisato&a=2&k=1&h=old&c=0");
  });

  it("大切なこと：選んだものはプレビューの印として読み上げ、選んだ条件の帯に地区・家族・車を出す（028 見本の 05）", async () => {
    await open("d=kamisato&a=2&k=1&h=new&c=1&q=priorities");
    await tap("子育て・学校");
    await tap("住まい");
    expect(
      screen.getByRole("group", {
        name: "わが家のプレビュー：上郷の「買う・新しめ」の家で暮らす、大人2人・子ども1人の家族（車1台）。印：住まい・子育て・学校",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("選んだ情報を、カルテで先に表示します")).toBeInTheDocument();
    const chosen = screen.getByRole("list", { name: "選んだ条件" });
    expect(within(chosen).getAllByRole("listitem").map((item) => item.textContent)).toEqual(["上郷", "大人2人・子ども1人", "車1台"]);
    await tap("住まい");
    expect(screen.getByRole("button", { name: "住まい" })).toHaveAttribute("aria-pressed", "false");
  });

  it("上郷の 02〜05 の絵は、描いたリニアがまだ工事中だと絵の下に断る（2026-11-07）。リニアを描いていない地区の絵には出さない", async () => {
    const note = "※リニアはまだ工事中です。開業は2034年以降の見込みです。";
    // 1つのテストで画面を開き直すので、前に開いた画面を片付けてから開く
    for (const [query, shown] of [
      ["d=kamisato&a=2&k=1&h=new&c=1&q=priorities", true],
      ["d=kamisato&a=2&k=1&h=new&c=1&q=car", true],
      ["d=kanae&a=2&k=1&h=new&c=1&q=car", false],
    ] as const) {
      cleanup();
      await open(query);
      expect(screen.queryAllByText(note), query).toHaveLength(shown ? 1 : 0);
    }
  });

  it("01 は飯田市全体の絵にリニアの断り書きを1つだけ出す（上郷の選択肢の絵のリニアもこれで伝える）", async () => {
    await open("d=kamisato");
    expect(screen.getAllByText("※リニアはまだ工事中です。開業は2034年以降の見込みです。")).toHaveLength(1);
  });

});

describe("ErabuFlow：選ぶたびの返事（要件 4章）", () => {
  it("住む地区：返事のカードは出さない（028 の見本どおり。相場は家の質問で出す）", async () => {
    await open("d=kamisato");
    expect(screen.queryByRole("region", { name: "選んだ条件のデータ" })).not.toBeInTheDocument();
  });

  it("子ども1人以上：保育園・幼稚園等と小学校の数。出典は「出典 ›」を開いて見る。子ども0人にすると返事を消す", async () => {
    await open("d=kamisato&k=1&q=family");
    expect(reply()).toHaveTextContent("上郷の子育て・学校");
    expect(reply()).toHaveTextContent("保育園・幼稚園等 2か所");
    expect(reply()).toHaveTextContent("小学校 1校");
    const details = within(reply()).getByText("出典 ›").closest("details")!;
    expect(details).not.toHaveAttribute("open");
    expect(within(details).getByText(/iida_childcare の名前/)).toBeInTheDocument();
    expect(within(details).getByText(/iida_education の名前/)).toBeInTheDocument();
    expect(within(details).getAllByText("確認日")).toHaveLength(2);
    await tap("子どもを1人減らす");
    expect(screen.queryByRole("region", { name: "選んだ条件のデータ" })).not.toBeInTheDocument();
  });

  it("家：返事は「住まいの参考相場を確認」のカードだけで、押すと下のシートに相場を出す（028）", async () => {
    await open("d=kamisato&h=new&q=housing");
    expect(screen.queryByText("3,900万円")).not.toBeInTheDocument();
    await tap(/住まいの参考相場を確認/);
    const sheet = screen.getByRole("dialog", { name: "上郷の中古戸建て（築20年以内）" });
    expect(within(sheet).getByText("3,900万円")).toBeInTheDocument();
    // 件数はどの値も「取引〇件・参考値」（件数で変わる札は出さない。040）
    expect(sheet).toHaveTextContent("取引の中央値");
    expect(sheet).toHaveTextContent(/取引\d+件・参考値/);
    expect(sheet).not.toHaveTextContent(/件数少なめ|件数じゅうぶん/);
    expect(within(sheet).getByText(/過去の取引の参考値です/)).toBeInTheDocument();
    // 出典はシートに出さない（カルテとデータについてで見る。2026-10-29 まさゆきさん）
    expect(within(sheet).queryByText(/^出典：/)).not.toBeInTheDocument();

    vi.useFakeTimers();
    try {
      await act(async () => {
        fireEvent.click(within(sheet).getByRole("button", { name: "閉じる" }));
        vi.advanceTimersByTime(200);
      });
    } finally {
      vi.useRealTimers();
    }
    expect(sheet).not.toHaveAttribute("open");
  });

  it("家：買う・古め・借りる に選び直すとシートの中身も変わる。借りるはデータ未取得", async () => {
    await open("d=kamisato&h=new&q=housing");
    await tap(/買う・古め/);
    await tap(/住まいの参考相場を確認/);
    const sheet = screen.getByRole("dialog", { name: "上郷の中古戸建て（築21年以上）" });
    expect(within(sheet).getByText("860万円")).toBeInTheDocument();
    expect(sheet).toHaveTextContent(/取引\d+件・参考値/);
  });

  it("家：借りるときは、シートで飯田市の家賃の平均と地区の借家の世帯数を、市全体の値だという断り書きと一緒に出す（034）", async () => {
    await open("d=kamisato&h=rent&q=housing");
    await tap(/住まいの参考相場を確認/);
    const sheet = screen.getByRole("dialog", { name: "借りるときの家賃" });
    expect(within(sheet).getByText("約5.0万円")).toBeInTheDocument();
    expect(within(sheet).getByText("約5.2万円")).toBeInTheDocument();
    expect(within(sheet).getByText("1,697世帯")).toBeInTheDocument();
    expect(sheet).toHaveTextContent("住宅に住む5,550世帯の約31%");
    expect(sheet).toHaveTextContent("地区ごとの値ではありません");
  });

  it("家：借りるとき、家賃が取り込まれていなければデータ未取得と出す", async () => {
    screenData = screenDataFixture();
    await open("d=kamisato&h=rent&q=housing");
    await tap(/住まいの参考相場を確認/);
    const sheet = screen.getByRole("dialog", { name: "借りるときの家賃" });
    expect(within(sheet).getAllByText("データ未取得")).toHaveLength(2);
    expect(sheet).not.toHaveTextContent(/万円/);
  });

  it("家の質問から、プレビューに選んだ家が建つ", async () => {
    await open("d=kamisato&a=2&k=1&h=old&q=housing");
    expect(screen.getByRole("group", { name: "わが家のプレビュー：上郷の「買う・古め」の家で暮らす、大人2人・子ども1人の家族" })).toBeInTheDocument();
    await tap(/借りる/);
    expect(screen.getByRole("group", { name: "わが家のプレビュー：上郷の「借りる」の家で暮らす、大人2人・子ども1人の家族" })).toBeInTheDocument();
  });

  it("車：選んだ台数の帯と、プレビューの車。必須なので、もう一度押しても外さない。返事のカードは出さない（028 見本）", async () => {
    await open("d=kamisato&a=2&k=1&h=new&q=car");
    expectStage("車なしの暮らしを想像します");
    await tap(/^1台/);
    expect(params().get("c")).toBe("1");
    expectStage("家族で1台の暮らしを想像します");
    expect(
      screen.getByRole("group", { name: "わが家のプレビュー：上郷の「買う・新しめ」の家で暮らす、大人2人・子ども1人の家族（車1台）" }),
    ).toBeInTheDocument();
    await tap(/^0台/);
    expectStage("車なしの暮らしを想像します");
    expect(screen.queryByRole("region", { name: "選んだ条件のデータ" })).not.toBeInTheDocument();
    await tap(/^0台/);
    expect(params().get("c")).toBe("0");
    expectStage("車なしの暮らしを想像します");
  });

  it("車：0台を選んだときだけ、バス停の地図をその場のシートで開ける（地図の画面へは移らない）", async () => {
    await open("d=kamisato&a=2&k=1&h=new&c=2&q=car");
    expect(screen.queryByRole("button", { name: "バス停と駅を地図で見る" })).toBeNull();
    await tap(/^1台/);
    expect(screen.queryByRole("button", { name: "バス停と駅を地図で見る" })).toBeNull();
    await tap(/^0台/);
    expect(screen.queryByRole("link", { name: "バス停と駅を地図で見る" })).toBeNull();
    await tap("バス停と駅を地図で見る");
    expect(screen.getByRole("dialog", { name: "上郷のバス停と駅" })).toBeInTheDocument();
    expect(params().get("q")).toBe("car");
  });

  it("出典が未公開ならデータ未取得と出し、作った数字で埋めない", async () => {
    screenData = screenDataFixture();
    await open("d=kanae&k=1&q=family");
    expect(within(reply()).getAllByText("データ未取得")).toHaveLength(2);
    expect(reply()).not.toHaveTextContent(/\d+(か所|校)/);
  });
});

// 選んだもののひと言（地区・車の台数）は、スマホでは選択肢の下、PC では絵の左下に出す（CSS で片方だけ見せるので、DOM には両方ある）
function expectStage(text: string) {
  expect(screen.getAllByText(text)).toHaveLength(2);
  expect(within(screen.getByRole("group", { name: /^わが家のプレビュー/ })).getByText(text)).toBeInTheDocument();
}

// 057：遅い通信（router.push・replace が終わらないあいだ）でも、続けて押したものが消えない
describe("ErabuFlow：続けて押す", () => {
  const ALL_PRIORITIES = ["子育て・学校", "住まい", "交通", "防災", "人口"];
  const pressed = () => ALL_PRIORITIES.filter((name) => screen.getByRole("button", { name }).getAttribute("aria-pressed") === "true");

  it("大切なこと5つを続けて押すと5つ選ばれ、もう一度押すと5つ外れる", async () => {
    await open("q=priorities&d=kanae&a=2&k=1&h=new&c=1");
    url.hold();
    for (const name of ALL_PRIORITIES) await tap(name);
    expect(pressed()).toEqual(ALL_PRIORITIES);
    for (const name of ALL_PRIORITIES) await tap(name);
    expect(pressed()).toEqual([]);
    expect(params().has("p")).toBe(false);
  });

  it("画面が描き直される前に押しても、前に押したものが残る", async () => {
    await open("q=priorities&d=kanae&a=2&k=1&h=new&c=1");
    url.hold();
    await act(async () => {
      for (const name of ALL_PRIORITIES) fireEvent.click(screen.getByRole("button", { name }));
    });
    expect(pressed()).toEqual(ALL_PRIORITIES);
  });

  it("子どもの＋を続けて2回押すと2人増え、上限は超えない", async () => {
    await open("q=family&d=kanae&a=2&k=1&h=new");
    url.hold();
    const plus = screen.getByRole("button", { name: "子どもを1人増やす" });
    await act(async () => {
      fireEvent.click(plus);
      fireEvent.click(plus);
    });
    expect(params().get("k")).toBe("3");
    await act(async () => {
      for (let i = 0; i < 10; i += 1) fireEvent.click(plus);
    });
    expect(params().get("k")).toBe("8");
  });

  it("選んですぐ次へを押しても、選んだものを持って進む", async () => {
    await open("q=housing&d=kanae&a=2&k=1&h=new");
    url.hold();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /^借りる/ }));
      fireEvent.click(screen.getByRole("button", { name: /次へ/ }));
    });
    await act(async () => url.finish());
    expect(params().get("q")).toBe("car");
    expect(params().get("h")).toBe("rent");
  });

  it("ブラウザの「戻る」では、前の質問と、そこで最後に選んでいたものに戻る", async () => {
    await open("q=housing&d=kanae&a=2&k=1&h=new");
    await tap(/^借りる/);
    await tap(/次へ/);
    await tap("0台");
    await act(async () => {
      const moved = new Promise((resolve) => window.addEventListener("popstate", resolve, { once: true }));
      window.history.back();
      await moved;
    });
    expect(params().get("q")).toBe("housing");
    expect(screen.getByRole("button", { name: /^借りる/ })).toHaveAttribute("aria-pressed", "true");
    expect(params().has("c")).toBe(false);
  });
});
