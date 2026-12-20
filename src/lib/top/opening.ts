// トップを開いたときの言葉の演出（056）の決めごと。動きの時間は src/components/top/TopOpening.module.css
export const OPENING_ID = "top-opening";

// 見たことはタブを閉じるまでだけ覚える（端末には残さない）
export const OPENING_SEEN_KEY = "dearlife-opening-seen";

// フォントをこの時間まで待つ。間に合わなければ端末のフォントで始め、途中で字形を替えない
export const OPENING_FONT_WAIT_MS = 1500;

// 「、」「。」は付けない（2026-12-20 まさゆきさん）
export const OPENING_WORDS = {
  lead: "いつか飯田に・・・",
  body: ["そう思ったことがある人にも", "はじめて飯田を知る人にも"],
} as const;

// 最初の HTML に入れて、トップが描かれる前に動かすスクリプト。React を待つと、トップが一瞬見えてから演出が始まってしまう。
// - おおいは CSS で最初から隠してあり、ここで data-opening を付けたときだけ出る。JavaScript が動かなければトップがそのまま見える
// - 画面の中でトップに戻ったときは、HTML を読み直さないのでこのスクリプトは動かず、演出も出ない
// - data-opening：wait（フォント待ち）→ play（言葉）→ reveal（おおいが消えていく）→ なし。押すと skip
// - 途中で失敗したら、おおいを外してトップを見せる
export const OPENING_SCRIPT = `(function () {
  var cover = document.getElementById(${JSON.stringify(OPENING_ID)});
  if (!cover) return;
  var skipEvents = ["pointerdown", "keydown", "wheel"];
  function state() { return cover.getAttribute("data-opening"); }
  function stopListening() {
    skipEvents.forEach(function (name) { window.removeEventListener(name, skip); });
  }
  function finish() {
    stopListening();
    cover.removeAttribute("data-opening");
  }
  function skip() {
    stopListening();
    cover.setAttribute("data-opening", "skip");
  }
  function play(fontReady) {
    if (state() !== "wait") return;
    if (!fontReady) cover.setAttribute("data-system-font", "");
    cover.setAttribute("data-opening", "play");
  }
  function start() {
    try {
      sessionStorage.setItem(${JSON.stringify(OPENING_SEEN_KEY)}, "1");
      cover.setAttribute("data-opening", "wait");
      skipEvents.forEach(function (name) { window.addEventListener(name, skip, { passive: true }); });
      cover.addEventListener("animationstart", function (event) {
        if (event.target === cover && state() === "play") {
          stopListening();
          cover.setAttribute("data-opening", "reveal");
        }
      });
      cover.addEventListener("animationend", function (event) {
        if (event.target === cover) finish();
      });
      setTimeout(function () { play(false); }, ${OPENING_FONT_WAIT_MS});
      // 先頭のフォントだけを待つ。next/font が2番目に足す代わりのフォント（端末の Arial）は、Arial がない端末（Android など）で失敗になる
      var family = getComputedStyle(cover).fontFamily.split(",")[0];
      document.fonts.load("700 16px " + family, cover.textContent).then(
        function () { play(true); },
        function () { play(false); }
      );
    } catch (error) {
      finish();
    }
  }
  try {
    if (sessionStorage.getItem(${JSON.stringify(OPENING_SEEN_KEY)})) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (matchMedia("(display-mode: standalone)").matches || navigator.standalone === true) return;
  } catch (error) {
    return;
  }
  if (!document.hidden) return start();
  document.addEventListener("visibilitychange", function onVisible() {
    if (document.hidden) return;
    document.removeEventListener("visibilitychange", onVisible);
    start();
  });
})();`;
