// 同じ画面のまま URL パラメータだけを書きかえる（057）。
// router.replace は通信が終わるまで URL も画面も変わらないので、続けて押すと、古い URL をもとに書いて前の変更を消してしまう。
// window.history.replaceState なら URL がすぐ変わり、Next.js の useSearchParams も通信なしで追いつく。
// 書きかえるもとは、描画したときの searchParams ではなく、必ず latestSearchParams で読む。押したときに呼ぶ（描画中には呼ばない）

export function latestSearchParams(): URLSearchParams {
  return new URLSearchParams(window.location.search);
}

// 履歴は増やさず、画面の位置も動かさない
export function replaceSearchParams(params: URLSearchParams): void {
  const query = params.toString();
  const { pathname } = window.location;
  window.history.replaceState(null, "", query ? `${pathname}?${query}` : pathname);
}
