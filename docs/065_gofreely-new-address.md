# 065 GoFreely へのリンクを新しいアドレスにする

- 主な要件：1.1
- 依存：018, 036, 037, 038

## 目的

GoFreely のアドレスが `https://gofreely-iida.com` に変わったので、DearLife のリンクを直す。あわせて、DearLife から来たことが GoFreely に伝わるようにする。

## 決まっていること（2026-12-28 まさゆきさん）

- 画面のリンク3か所（`GofreelyPanel.tsx` の2か所、`ErrandsTable.tsx` の1か所）は `https://gofreely-iida.com/?from=dearlife` を開く。この目印があると、GoFreely のトップに「DearLife から来た方へ」と出る
- 印刷に出るアドレス（`GofreelyPanel.tsx` の2か所）は、目印のない `https://gofreely-iida.com/`
- 過去の記録に書いた前のアドレスは、そのまま残す

## 作ったもの

- `src/lib/site.ts` の `GOFREELY_LINK_URL`（リンク用）と `GOFREELY_PRINT_URL`（印刷用）

## Todo

- [×] リンクとテストを直す（Claude）
- [×] 手元の本番ビルドで、リンク3か所と印刷のアドレスを確かめる。押すと GoFreely に「DearLife から来た方へ」と出た（Claude）
- [×] 公開し、本番（独自ドメインと workers.dev の両方）で確かめる（Claude。2026-12-28）
