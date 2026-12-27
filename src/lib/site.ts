export const SITE_NAME = "DearLife";
export const SITE_NAME_JA = "飯田移住カルテ";
export const SITE_CATCHPHRASE = "家族に合わせて、飯田の暮らしを見える化";

// ブラウザの枠とホーム画面から開いたときの色（024）。tailwind.config.ts の kinari と同じ
export const THEME_COLOR = "#F7F3EA";

// 地区の一覧そのものは 004 の地区マスタが正。ここは画面の表記だけを持つ
export const TARGET_DISTRICTS_LABEL = "上郷・鼎・伊賀良・中心市街地";

// トップ（033）。ロゴのほかに、ヘッダー（PC）・「≡」メニュー・フッターからも戻れるようにする（2026-11-19 まさゆきさん）
export const TOP_PATH = "/";
export const ABOUT_DATA_PATH = "/about-data";
export const CONTACT_PATH = "/contact";
export const ERABU_PATH = "/erabu";
export const KURASHI_PATH = "/kurashi";
export const KARTE_PATH = "/karte";
export const KURABE_PATH = "/kurabe";
export const MAP_PATH = "/chizu";

// 乗り継ぎを含めて実際の便を調べる別アプリ（まさゆきさん作。要件 1.1）
// 画面のリンクは目印（from=dearlife）を付ける。GoFreely のトップに「DearLife から来た方へ」と出る（065）。
// 印刷では人が読んで打ち込むので、目印のない短いアドレスを出す
export const GOFREELY_PRINT_URL = "https://gofreely-iida.com/";
export const GOFREELY_LINK_URL = `${GOFREELY_PRINT_URL}?from=dearlife`;

export type Step = {
  label: string;
  path: string;
};

// 基本の流れ「01 えらぶ → 02 くらしを見る → 03 カルテ」（要件 3章）
export const STEPS: readonly Step[] = [
  { label: "えらぶ", path: ERABU_PATH },
  { label: "くらしを見る", path: KURASHI_PATH },
  { label: "カルテ", path: KARTE_PATH },
];
