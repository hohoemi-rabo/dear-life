// えらぶ 01 の飯田市全体の絵（erabu-iida-overview）で押せる場所と、そこで流す「絵が本物の写真に変わる動画」（050）。
// 動画はまさゆきさんが Google Flow（Omni）で、最初の1枚＝その場所のドット絵・最後の1枚＝まさゆきさんが撮った写真を渡して作った。
// 場所はまさゆきさんが s1.png に付けた〇の真ん中を測った。位置は絵の幅・高さに対する割合（％）。
// どの場所も、ギャラリー（052）でドット絵と写真を見比べられる。場所の名前はギャラリーと「〈場所〉をじっくり見る」に出す（2026-11-24 まさゆきさん）
import type { DistrictId } from "../town-district/resolve.ts";

export type PhotoSpot = {
  id: string;
  district: DistrictId;
  // 場所の名前。目印の読み上げと、ギャラリーのカード・見出しに使う（052）
  place: string;
  x: number;
  y: number;
  // 動画（1280×720・8秒）と、最初の1枚（Flow に渡したドット絵。動画が始まるまで出す）
  media: PhotoSpotMedia;
  // ギャラリーで見比べるドット絵と写真の元の画像（assets/illust/gallery/ のファイル名。052）
  gallery: GallerySources;
};

export type PhotoSpotMedia = { video: string; poster: string };

// Flow に渡した 16:9 の2枚。npm run illust が同じ大きさ（GALLERY_SIZE）にそろえて WebP にする
export type GallerySources = { pixel: string; photo: string };

const media = (id: string): PhotoSpotMedia => ({ video: `/video/${id}.mp4`, poster: `/video/${id}-poster.webp` });
const gallery = (id: string, photoExtension: "jpg" | "png"): GallerySources => ({
  pixel: `${id}-pixel.png`,
  photo: `${id}-photo.${photoExtension}`,
});

export const PHOTO_SPOTS: readonly PhotoSpot[] = [
  // 上郷の飯沼神社の石段のふもとの鳥居（試しの1か所目）。絵はまさゆきさんの石段のドット絵、写真はまさゆきさんが撮った石段
  { id: "kamisato-ishidan", district: "kamisato", place: "飯沼神社", x: 68.7, y: 72.3, media: media("kamisato-ishidan"), gallery: gallery("kamisato-ishidan", "jpg") },
  // 上郷のリニアの高架。絵は free-materials.com のフリー素材の写真をもとにしたリニアのドット絵、写真はまさゆきさんが撮った駅の工事現場。
  // 絵と写真は別の景色で重ならないが、ほかの場所と同じく見比べる（2026-11-24 まさゆきさん）
  { id: "kamisato-linear", district: "kamisato", place: "リニアの高架", x: 71.8, y: 85.0, media: media("kamisato-linear"), gallery: gallery("kamisato-linear", "jpg") },
  // 中心市街地の飯田駅・大宮神社・ロータリー（絵はまさゆきさんのドット絵、写真はまさゆきさんが撮った駅舎・神社の門・ロータリー）
  { id: "chushin-station", district: "chushin", place: "飯田駅", x: 57.8, y: 32.2, media: media("chushin-station"), gallery: gallery("chushin-station", "png") },
  { id: "chushin-shrine", district: "chushin", place: "大宮神社", x: 70.1, y: 33.2, media: media("chushin-shrine"), gallery: gallery("chushin-shrine", "png") },
  { id: "chushin-roundabout", district: "chushin", place: "ロータリー", x: 63.9, y: 42.7, media: media("chushin-roundabout"), gallery: gallery("chushin-roundabout", "jpg") },
  // 鼎の国道153号（アップルロード）。歩道橋から通りと山並みを見下ろす。絵はまさゆきさんのドット絵、写真はまさゆきさんが撮った通り（2026-12-05）。
  // 写真は公開リポジトリに入るので、ギャラリーの大きさ（1440×810）にして入れた（車のナンバーが読めないように）
  { id: "kanae-street", district: "kanae", place: "アップルロード", x: 26.8, y: 61.3, media: media("kanae-street"), gallery: gallery("kanae-street", "jpg") },
  // 伊賀良の飯田IC の料金所。高いところから、手前の高速道路の作業車の駐車場ごと見下ろす。絵はまさゆきさんのドット絵、写真はまさゆきさんが撮った料金所（2026-12-06。名前と位置はまさゆきさんが OK）。
  // 写真は鼎と同じく、ギャラリーの大きさ（1440×810）にして入れた（作業車の会社名が読めないように）
  { id: "igara-ic", district: "igara", place: "飯田インター", x: 13.2, y: 57.7, media: media("igara-ic"), gallery: gallery("igara-ic", "jpg") },
  // 伊賀良の、飯田IC の前の歩道橋からの風景。橋の上から、緑の通路の先の街と山、右のガソリンスタンドを見る。絵はまさゆきさんのドット絵、写真はまさゆきさんが撮った歩道橋（2026-12-06）。
  // 動画は真ん中から丸く写真が広がる（場所ごとに変わり方を変える。2026-12-06 まさゆきさん）。写真はほかと同じく 1440×810 にして入れた
  { id: "igara-bridge", district: "igara", place: "歩道橋からの風景", x: 17.8, y: 41.8, media: media("igara-bridge"), gallery: gallery("igara-bridge", "jpg") },
];

// ギャラリーの画像（052）。public/illust/gallery/ に、ドット絵と写真を同じ大きさ（16:9）の WebP で置く。
// 画像はデータベースに入れず、サイトのファイルとして出す（2026-11-24 まさゆきさん）
export const GALLERY_DIR = "illust/gallery";
export const GALLERY_SIZE = { width: 1440, height: 810 } as const;
// 書き出す横幅。480 は一覧のカード、960・1440 は見比べる窓（スマホは真ん中を縦長に切り出すので、画面幅より広い版を使う）
export const GALLERY_WIDTHS = [480, 960, 1440] as const;
// 写真を撮った人と月（2026-11-24 まさゆきさん。鼎・伊賀良の1枚ずつは 2026年12月）。生成AIで描いたことは書かない
export const GALLERY_PHOTO_CREDIT = "写真：開発者が撮影（2026年11月・12月）";

export type GalleryImageKind = keyof GallerySources;

export function galleryImageSrc(spotId: string, kind: GalleryImageKind, width: number): string {
  return `/${GALLERY_DIR}/${spotId}-${kind}-${width}.webp`;
}

export function galleryImageSrcSet(spotId: string, kind: GalleryImageKind): string {
  return GALLERY_WIDTHS.map((width) => `${galleryImageSrc(spotId, kind, width)} ${width}w`).join(", ");
}

// 窓の動きの長さ。ふわっと出てから動画を流し、終わったらひと呼吸おいて閉じる（2026-11-23 まさゆきさん）
export const PHOTO_SPOT_TIMING = {
  // ドット絵がふわっと出る長さ（tailwind の animate-photo-spot-in とそろえる）と、出てから動画を始めるまで
  introMs: 900,
  // 動画が終わってから閉じ始めるまで（写真をひと目見られるように）
  holdMs: 1800,
  // 閉じる動き（tailwind の animate-photo-spot-out とそろえる）
  closeMs: 300,
} as const;
