# 062 「旭ヶ丘」と「GoFreely」に表記をそろえる

- 主な要件：1.1, 7.2, 7.3
- 依存：036, 038, 039

## 目的

同じものの名前が、画面によって違う書き方になっているのをそろえる（[修正指示書](proposals/dearlife-fix-instructions.md)の 07）。

## 決まっていること（2026-12-26 まさゆきさん）

- 中学校は「**旭ヶ丘**中学校」、サービスは「**GoFreely**」

## 確かめたこと（2026-12-26）

- 市の資料で分かれている：教育機関一覧は「旭ヶ丘」、通学区域の規則は「旭ケ丘」。規則から作った `school_zones` を使う、カルテの学区と地区くらべが「旭ケ丘」になる
- 名前で突き合わせる処理は `src/lib/karte/school-zones.ts` の `schoolKey` が「ヶ」と「ケ」をそろえて比べている
- 「gofreely」は `GofreelyPanel`・`src/lib/karte/shitami-memo.ts` などの文に残っている。URL（`gofreely.rabo-hohoemi.workers.dev`）と、コードの名前は変えない

## Todo

- [ ] 元のデータは変えず、画面に出すときに「旭ヶ丘」にする（Claude）
- [ ] 画面の「gofreely」を「GoFreely」にする（Claude）
- [ ] 本番の公開中のデータ（場面のひな形・下見プラン・出典）にも残っていないか確かめる（Claude）
- [ ] 地図の点と一覧・印刷・読み上げも確かめる。突き合わせのテストを通す（Claude）
- [ ] 画面を確かめる（まさゆきさん）
