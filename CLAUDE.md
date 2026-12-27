# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## プロジェクト概要

DearLife（飯田移住カルテ）は、飯田市への移住を考える家族向けの登録不要Webサービス。対象は上郷・鼎・伊賀良・中心市街地の4地区のみ。仕様の一次情報は `REQUIREMENTS.md`（要件定義書 v2.0）で、実装判断に迷ったらまずここを確認する。デザインの見本は `docs/design/`（一覧は `docs/design/README.md`）にあり、画面は見本どおりに作るのが絶対条件（見本に出ているものは省かない。2026-10-29 まさゆきさん）。絵の元の画像は `assets/illust/`（一覧は同じ場所の `README.md`）。

現状は Cloudflare の設定（001）、アプリの土台（002：テーマ・共通レイアウト・共通部品・テスト）、Supabase のテーブル（003、確認済み）、町名→地区の対応表と住所→地区の関数（004）、定期取得 Worker の基盤（005：毎日 03:00 JST の Cron・`ingest_runs` への記録・Discord への通知。本番で動作確認済み）、不動産取引価格の取り込み（006：XIT001 を毎日確認し、新しい四半期が出たら年ごとに取り直す。1,313件を取り込み済み。本番の Cron で動作確認済み）、バスの取り込み（010：GTFS-JP の3フィードから4地区のバス停82か所と、冬・車0台のおでかけ9件を保存。取り込みは手元の `npm run bus:sql`、Worker の `bus_feeds` は毎日新しい版を確かめるだけ。本番の Cron で動作確認済み）、電車の取り込み（026：JR飯田線の4地区の駅7か所と発車時刻268行、駅のある3地区の冬・車0台の電車のおでかけ。場面にはバスと電車の両方を出す。駅は SENA の CC BY 2.1 JP、時刻は飯田市の PDF をまさゆきさんが書き写したもので、2026-11-11 にまさゆきさんの判断で確認用に公開した（市の許可は実装を見せてから取る。許可が出なければ非公開に戻す）。取り込みは手元の `npm run train:sql`）、相場の集計（007、2026-10-26 完了：`refresh_market_stats` で4地区×3種類を `market_stats` に保存。対象期間は最新の四半期から20四半期前までの21四半期。5.1 と全項目一致を確認済み。Worker は取り込みのあと毎日呼ぶ）、学区・学校・保育施設の取り込み（008、2026-10-24 完了。009 の一部も含む。2026-10-24 に市全体に広げた。画面は4地区だけを出す。学校は市「教育機関一覧」、保育施設・放課後児童クラブは市「子育て施設」を画面に出し、取り込みは手元の `npm run education:sql`・`childcare:sql`。学区は国の XKT004・XKT005 を Worker の `schools` が入れ、XKT006・XKT007 は公開せず市のデータの抜けの確認に使う。`schools` は毎年6月1日を過ぎたら1日1段階ずつ取り直す）、避難場所・公共施設の取り込み（009、2026-10-26 完了。市全体を入れ、画面は4地区だけを出す）、地区別人口（011：e-Stat の令和2年国勢調査 小地域集計を町丁・字等ごとに取り、4地区に合計して `population` に保存。取り込みは手元の `npm run population:sql`。2026-10-26 完了）、支援制度と地区の行事（012、2026-10-26 完了：Table Editor の入力手順を `docs/012_manual-data-events-support.md` にまとめ、支援制度13件と、市「飯田市の公民館活動（令和7年度）」から選んだ行事28件を公開済み）、ドット絵（013）、条件の型・URLパラメータ・カルテの並びと場面の分岐の関数（014：`src/lib/conditions/`）、画面側のデータ読み込み層（015：RPC `screen_data()` で4地区分を1回で読む。`src/lib/data/`・`src/components/data/ScreenDataBoundary.tsx`）、01 えらぶ画面（016：`/erabu`。質問は 地区 → 家族 → 家 → 車 → 大切なこと、今の質問は URL の `q`。進行と返事の出し分けは `src/lib/erabu/`、画面は `src/components/erabu/`）、場面のテンプレートエンジンとひな形（017：`src/lib/scenes/`。ひな形の正は `drafts.ts` で `npm run scenes:sql` が書き出す。2026-10-27 に公開）、02 くらしを見る画面（018：`/kurashi`。季節は URL の `s`。絵の組み方は `src/lib/kurashi/`、画面は `src/components/kurashi/`。GoFreely へのリンクは `GofreelyPanel`（`https://gofreely-iida.com/?from=dearlife` を開く。目印だけで条件は渡さない。印刷は目印なし。065））、03 カルテ画面（019：`/karte`。画面は `src/components/karte/`、計算は `src/lib/karte/`。条件の表示と地区の切り替えはくらしと共通の `src/components/conditions/`）、04 地区くらべ画面（020：`/kurabe`。項目の並びは `src/components/kurabe/rows.tsx`、出典のまとめとリンクは `src/lib/kurabe/`）、05 地図画面（021：`/chizu`。RPC `map_data()` で施設の位置と小学校区を読む。2026-11-07 に 032 で Google マップ（平面と写真の建物の立体）に替えた。読み込みは `src/lib/map/google-maps-loader.ts`、地図の部品は `src/components/chizu/` の `MapCanvas`・`FlatGoogleMap`・`TiltedGoogleMap`。キーと Map ID は `NEXT_PUBLIC_GOOGLE_MAPS_*`（画面に出る値。Google Cloud で使えるサイトと API を制限し、1日の上限を設定済み。地図が暗くなって「このページでは Google マップが正しく読み込まれませんでした」が出て、ブラウザのコンソールに `BillingNotEnabledMapError` が出たら、Google Cloud の請求先アカウントのお支払い方法を確かめてもらう。2026-12-11 にカードの期限切れで起き、まさゆきさんがカードを更新して直った）。設定は `src/lib/map/`）、データについて（022：`/about-data`。出典ごとのクレジットは `data_sources.credit_text`、どの出典にも属さない文言は `src/lib/credits.ts`。除外した取引の件数は `market_summary`。電車の時刻と国の学校・保育施設を除いて出典を公開した。電車の時刻は 2026-11-11 に確認用に公開）、PWA（024：manifest は `src/app/manifest.ts`、アイコンは `npm run illust` がロゴの家から `public/icons/` に書く。`sw.js` は `npm run build` の postbuild で作るので、開発サーバーでは動かない。新しい版が届いたら画面の上にドット風の「更新する」を出す（030：`src/lib/pwa/update.ts`・`UpdatePrompt`））、画面の見た目をデザインイメージに合わせる作り直し（027：フォントは M PLUS Rounded 1c と、家・土地の値段だけ Mochiy Pop One。どちらも `preload: false`（先読みすると見出しまで20秒かかった）。アイコン・飾りはドット絵（`src/lib/pixel/art/icons.ts`、表示は `PixelIcon`）。ロゴは 2026-11-17 に生成AIの絵（`SiteLogo`）。面積の単位は `SQUARE_METER`（「㎡」はフォントの字形が空で出ない）。スマホの下の固定の帯は `BottomActionBar`）、トップページ（033：`src/app/page.tsx`・`src/components/top/`）、トップを開いたときの言葉の演出（056：`src/components/top/TopOpening.tsx`。出す・出さないの決まりは `src/lib/top/opening.ts` の、最初の HTML に入れるスクリプト。タブごとに最初の1回だけで、ホーム画面のアプリと「動きを減らす」では出さない。2026-12-20 に公開し、まさゆきさんが実機で確認して完了）、家賃の参考値と地区の借家の世帯数（034：住宅・土地統計調査の飯田市全体の民営借家の家賃の平均と、国勢調査の4地区の借家の世帯数。「借りる」のえらぶ・くらし・カルテと地区くらべに出す。取り込みは手元の `npm run rent:sql`、計算と表示は `src/lib/housing/`・`src/components/data/RentFigures.tsx`）、わが家の下見プラン（036：カルテの詳細とくらしのピンの「＋ 下見プランに入れる」で選び、カルテ一覧の下の欄で見返す。入れた項目の ID だけを地区ごとに localStorage に残す。`src/lib/karte/shitami-memo.ts`・`useShitamiMemo.ts`・`src/components/karte/ShitamiMemo.tsx`。2026-11-10 に作って公開し、まさゆきさんが実機で確認）、用事の場所（037：カルテの交通の「用事の場所」（038 でタブ名を「行ける場所」にし、見本どおりの表（買い物 → 病院 → 市役所、「学校など、ほかの行き先を見る」で 学校・駅）にした。表は `src/components/karte/ErrandsTable.tsx`）を地区ごとの行き先にした。市役所・病院・小学校・中学校・店へのバスの本数は `data/bus_errands.csv` → `npm run bus:sql`、診療所の数は国の「医療情報ネット」から `npm run clinics:sql`、駅はその駅を出る電車の本数、高校は名前だけ。組み立ては `src/lib/karte/errands.ts`。2026-11-11 に作って公開し、まさゆきさんが実機で確認して完了）、学区のタブ（039：市の通学区域の規則の別表から町名ごとに通う学校を `school_zones` に入れ、カルテの子育て・学校の「通う学校（学区）」・地区くらべ・くらしの春の文に出す。取り込みは手元の `npm run school-zones:sql`、まとめ方は `src/lib/karte/school-zones.ts`、画面は `src/components/karte/SchoolZones.tsx`。2026-11-12 に公開。2026-11-13 に地区の学校・保育園など・放課後クラブのタブも同じ形（`src/components/karte/ChildcareFacilities.tsx`）にし、まさゆきさんが実機で確認して完了）までできた段階。作業は `docs/` のチケットに沿って進める（下の「チケットとTodoの管理」）。

006 と 010 は 2026-10-24 03:00 JST の本番の Cron で動作を確かめて完了した。026 は、まさゆきさんが実装を見せて飯田市に時刻の利用の許可を取るのを待つだけ（時刻は 2026-11-11 から確認用に公開している。2026-11-22 に市へ相談する文章を用意した。許可が出たら、ライセンスとクレジットを直す。時刻は市の PDF のデータを使い続ける。許可が出なかったら時刻を非公開に戻し、駅の場所＋全国鉄道運行本数データの本数＋JR東海の時刻表へのリンクに切りかえる（026 のメモ））。007 は 2026-10-26 に本番の Cron（`refresh_market_stats` が毎日呼ばれ、`market_stats` が 5.1 と一致したまま）を確かめて完了した。008 は 2026-10-24 にまさゆきさんの確認を受けて完了した（市全体の取り込みと、市全体のタイルにした Worker の公開も済み。Cron の schools が外部 API 0回・0行で成功することも 2026-10-26 に確認）。009 の避難場所（市「指定緊急避難場所一覧」、市全体の338か所）と公共施設（市「公共施設一覧」から暮らしに関係する種類だけ、市全体の198か所）は 2026-10-26 に取り込んだ（`npm run evacuation:sql`・`public-facilities:sql`。載せる種類と手順は `docs/009_ingest-city-opendata.md`）。009 は 2026-10-26 にまさゆきさんの確認を受けて完了した。011 は 2026-10-26 に取り込んだ（4地区の人口と年齢構成、対象時点 2020-10-01。合算のしかたと年1回の更新手順は `docs/011_population.md`）。国勢調査の伊賀良に入っている三尋石（大瀬木の中の地名）は伊賀良に含める（まさゆきさんが決定）。011 は 2026-10-26 にまさゆきさんの確認を受けて完了した。012 は 2026-10-26 にまさゆきさんの確認を受けて完了した。公民館活動の PDF は文字が化けているので、Windows の MS 明朝のグリフ番号から文字に戻して読んだ（やり方と年1回の見直し先は 012 のメモ）。013（ドット絵）は 2026-10-26 に完了した（`npm run pixel` で32枚を書き出す。季節の背景4・家族8・施設4・行事4（`district_events.art` の4種類のまま、まさゆきさんが決定）・乗り物3・大雨1・地区の目印4×ふだん/冬。絵柄と目印はまさゆきさんが決定。2026-11-05 に、くらしの絵が4地区4季節そろったので、ドット絵の場面と使わなくなった絵を消した。残したのはアイコン・ロゴ・飾りの草・行事の種類ごとの絵の32枚。2026-11-17 に季節のタブの春・夏・秋の印を生成AIの絵に替えて29枚）。014（条件モデル・URLパラメータ・反映ルール）は 2026-10-26 に `src/lib/conditions/` に作った（並びの決めごとは 014 の「作ったもの」。同日まさゆきさんが了承して完了）。015（画面側のデータ読み込み層）は 2026-10-26 に作った（Supabase は fetch で GET の RPC を1つ呼ぶだけ。型・該当なし／データ未取得の区別・キャッシュの決めごとは 015 の「作ったもの」）。016 は 2026-10-26 に作り、同日まさゆきさんが質問の順番（地区が最初）・言い回し・家の絵3枚を了承して完了した。017 は 2026-10-26 にエンジンとひな形6つを作った（値がないときの扱い・施設の選び方・018 への引き継ぎは 017 の「決めたこと」「作ったもの」）。残りはまさゆきさんのひな形の確認と公開フラグだけ。018 は 2026-10-27 に画面を作り、ひな形を公開した（GoFreely へは値を渡さず、トップを開くだけ（2026-11-11 に決め、2026-11-18 に確かめた）。レイアウト・文字の大きさ・フォント・想定の文の見せ方は、まさゆきさんがあとで調整する。今はシステムを優先）。019 は 2026-10-27 に `/karte` を作った（カードの中身・公共施設のカードの位置は 019 の「決めたこと」。地区くらべ・地図へのボタンは「準備中」で、020・021 で差しかえる）。公共施設のカードの位置と、大切にしたいことの選択肢に入れないことは、同日まさゆきさんが「とりあえずOK」。本番でくらしのどの季節からもカルテの該当の項目へ移れることを 2026-11-18 に確かめて完了した。020 は 2026-10-27 に `/kurabe` を作り、同日まさゆきさんが「とりあえずOK」で完了した（スマホは項目ごとに4地区を縦に並べ、数字1つの行は 2×2。細かい見た目はあとでまさゆきさんが直す）。021 は 2026-10-27 に `/chizu` を作った（決めたことは 021 の「決めたこと」）。残りはスマホの実機での重さの確認（いいだWebまっぷへのリンクは、まさゆきさんの判断で今は入れない。建物の 3D は PLATEAU に飯田市がなく、Google の 3D タイルが候補だが、2026-10-29 にまさゆきさんが後回しに決定。検討の中身は 021 の「建物の 3D の検討」）。022 は 2026-10-27 に作り、出典を公開した（約款の照合・国土数値情報の出典表記・公開した範囲は 022 の「確かめたこと」「決めたこと」）。文言と公開範囲は 2026-11-18 にまさゆきさんが確かめて完了した。024（PWA）は 2026-10-27 に作った（023 より先にやることを同日まさゆきさんが決定）。データの圏外対応は Service Worker ではなく画面の側（`src/lib/data/offline-data.ts`）で行い、Service Worker は `src/lib/pwa/service-worker.js` を元に `npm run build` のあと `scripts/build-sw.mjs` が `out/sw.js` を書く（決めたことは 024 の「決めたこと」）。アイコンと、iPhone・Android の実機での追加・圏外表示は同日まさゆきさんが確かめて OK、完了した。レイアウトの調整は 027 として 2026-10-28 に行い、くらし・えらぶ・カルテをまさゆきさんが確認して完了した（決めたことと測った値は 027）。**今は 028（ドット絵を主役にした作り直し）**。上郷のえらぶ 01〜05 と、くらしの4季節（春・夏・秋・冬。風景の絵にピンを立て、押すとシートを出す。`src/lib/kurashi/pins.ts`・`pin-sheets.ts`）は 2026-11-01 までにまさゆきさんの確認を受けた。中心市街地のえらぶ 01〜05・くらしの4季節・行事の絵・カルテの見出しは 2026-11-03 までに同じ形で組み込み、公開した。鼎も 2026-11-04 までに同じ形で組み込んだ（えらぶ・くらしの4季節・行事の絵・カルテの見出し。冬はバスと電車のピンを分けた）。鼎は 2026-11-04 に本番へ公開した。次は伊賀良（2026-11-04 まさゆきさん決定）。えらぶ 01〜05 とくらしの4季節は 2026-11-05 までに公開した（伊賀良だけ高速バスのピンがあり、全季節に出す）。行事の絵10枚も 2026-11-05 に公開した（行事は夏3件・秋4件になるので、ピンには上限なしで出す）。カルテの見出しも 2026-11-05 に組み込んだ。元の画像は `assets/illust/` の `common/`・地区ごとのフォルダに置く。カルテは図鑑の形（一覧 `/karte` から項目ごとの詳細 `/karte/<項目>` へ）に作り直した（2026-11-01。見本は `docs/design/karte-*.png`。住まい以外の6つの詳細も同日に同じ見せ方へ作り直し、古いドット絵を生成AIの絵に差しかえた。同日まさゆきさんが「とりあえずOK」）。4地区の絵がそろったので、次は地区くらべ → 地図の順（2026-11-01 まさゆきさん決定）。地区くらべは 029（項目ごとのタブ。見本は `docs/design/kurabe-pc.png`・`kurabe-mobile.png`。タブは URL の `t`、スマホの比較相手は `v`、項目の並びは `src/components/kurabe/rows.tsx`）で作り直して完了した（2026-11-06。iPhone でも確認済み）。2026-11-06 に、えらぶの5問を PC では「左に絵（画面の高さに収まる大きさ）・右に幅320pxの列（見出し・横長の選択肢・線・もどる/次へ・返事）」にした（ノートで選ぶときに絵が見えるように。`ErabuFlow` の `SIDE_LAYOUT_QUESTIONS`・`PREVIEW_FIT_HEIGHT`。スマホは縦並びのまま）。同日、車の質問を必須にして「まだ決めない」をなくし（要件 F-01 も改訂）、バス停の地図へのリンクはスマホも文字だけにした（決めたことは 028 の 2026-11-06 の引き継ぎ）。2026-11-06 に、地図の前に 030（新しい版のお知らせと「更新する」ボタン）と 031（電車の本数。全国鉄道運行本数データの駅ごとの平日の本数を出典 `railway_honsu` で公開し、カルテの電車と地区くらべの交通に出す。時刻が公開されたら時刻から数えた本数に切りかわる。取り込みは手元の `npm run train-counts:sql`）を作った。2026-11-07 に上郷のえらぶ 05 の絵をリニアの絵に差しかえ、えらぶの絵のリニアに「まだ工事中」の断り書きを付けた（`PICTURE_NOTES`）。2026-11-07 に地図を Google マップ（平面と、写真から作った建物の立体）に替えた（032。まさゆきさん決定。立体では Google の店などの印と名前を消している）。同日本番に公開し、まさゆきさんが実機で確かめて 032 は完了（立体はスマホだと重いので、スマホでは PC をすすめる一文を出す）。地図に「いいだWebまっぷ」へのリンクも入れ、021 も完了。同日、iPad の幅の崩れ3か所を直し、スマホ・iPad の下の画面の切り替え（`ScreenTabBar`）をカルテ・地区くらべ・地図にも広げ、カルテの最初に選んだ条件から問いを出す「わが家の確認ポイント」（はじめの名前は「わが家の確認メモ」）（`src/lib/karte/check-memo.ts`・`CheckMemo`）を足した（どれも公開済み。詳しくは 028 の最新の引き継ぎ）。2026-11-07〜08 にトップページ（`/`）を見本（`docs/design/top-pc.png`・`top-mobile.png`）どおりに作り直した（033。部品は `src/components/top/`、絵は `top-hero.png`・`top-icons.png`。地区のカードは `/erabu?d=<地区>` でえらぶを始める。トップのヘッダーは進みぐあいを出さず「ⓘ データ」。PC・スマホ・Android の実機をまさゆきさんが確かめて完了）。034（家賃の参考値と地区の借家の世帯数）は 2026-11-08 にまさゆきさんの確認を受けて公開し、完了した。035（お問い合わせ。`/contact` から本文だけを画面の Worker の `/api/contact`（`workers/site/`）が受け、Discord に送る。決めごとは `src/lib/contact/rules.ts`）は 2026-11-08 に作って公開し、本番から Discord に届くのをまさゆきさんが確かめて完了した（画面の Worker の Secret `DISCORD_WEBHOOK_URL` は定期取得と同じ値）。023（印刷・PDF。見出しの右上の「印刷する」で印刷するものをチェックで選ぶ。共通の部品は `src/components/print/`、中身は `KartePrint`・`KurabePrint`）は 2026-11-09 に作って公開した（PC の Chrome と iPhone をまさゆきさんが確認して OK。iPhone のホーム画面のアプリでは印刷できないので、URL をコピーして Safari で開く案内を出す。Android のアプリも OK。地区くらべも窓で選ぶ形に決まり、023 は完了）。次は 025（公開前チェックと本番公開）。2026-11-05 にカルテの仕上げをした（わが家の設定の欄と項目のアイコン・見出しの本は生成AIの絵に。部品は `SettingsIcon`・`KarteCardIcon`。下の帯は地区ごとの背景の上を家族が歩く `NextStepScene`。地区を切りかえると中央にパネルを約1.5秒出し、消えたらカードを一度だけ強調する `DistrictSwitchNotice`・`useDistrictSwitch`。パネルはカルテだけで、くらしには入れていない）。023 は 2026-11-09 に完了した。040（カルテの詳細の UI を全部見直す。見本 `docs/design/karte-detail-*.png`）は 2026-11-13 に7つとも作り直して完了した（住まいと一緒に、サイト全体の相場の書き方を「中央値」「取引〇件・参考値」にした。地区の札のピンは生成AIの赤いピン `DistrictPinIcon`、出典の欄は7つとも最初は閉じる。カルテ一覧の子育て・学校のタイルの印も生成AIの絵 `karte-entry-*` にした。どれも本番でまさゆきさんが確認済み）。041（地区くらべに「いまの街と」を足す。仕様書 `docs/proposals/kurabe-weather-disaster.md`、見本 `docs/design/kurabe-city-pc.png`）は、2026-11-14 にまさゆきさんが 025 より先にやると決めて作った（都市の取引は Worker の `city_transactions`、画面は `src/components/kurabe/CityCompareView.tsx`、値は `data/compare/stats.csv` → `npm run compare:sql`）。都市の取引は 2026-11-18 の朝に6都市とも取り終え、同日まさゆきさんが本番で確かめて完了した。043（一人のときだけ「わが家」にぽてりが並ぶ裏技。`src/lib/mascot/single.ts`・`MascotCompanion`）も 2026-11-18 に作って公開し、完了した。2026-11-15 に 042（マスコット。立体の絵柄で、まさゆきさんが用意した地区ごとの動きを、くらし・カルテ・地区くらべに小さく出し、押すとエプロンの色を替えられる）を始め、同日に上郷のくらしへ組み込み、まさゆきさんの確認（似たキャラクターがないかも含む）を受けて公開した。2026-11-17 までに4地区の動きとカルテ・地区くらべへの組み込みを終え、名前を「ぽてり」（`MASCOT_NAME`）に決めて完了した。041 と 042 が終わったあと、025（公開前チェックと本番公開）を 2026-11-20 に終えた（秘密情報・Supabase の権限・`npm audit`（Next.js 15.5.29 と、中の PostCSS を `overrides` で 8.5 系に）・言い回し・約款の照合・全画面の出典と注意書き・アクセシビリティ・表示速度を確かめて直した。結果は 025 のチケット。公開アドレスは 2026-12-19 に独自ドメインにした（054。下の「技術スタック」）。まさゆきさんが実機で確かめて完了）。知人に使ってもらうテストは 047（025 の完了条件からは外した）。048（カルテのタブを表示の切りかえにした。大切にしたいことを選んだら「わが家の大切なこと」（選んだカード全部）で開き、ほかに「すべて」と項目7つのタブ。タブは URL の `tab`、決めごとは `src/lib/karte/tabs.ts`。上の一文は大切にしたいことの行だけ）は 2026-11-20 に公開し、まさゆきさんが実機で確かめて完了した。052（飯田の風景を見る。えらぶ 01 から開く窓で、4地区のドット絵と写真を境目を動かして見比べる。窓の状態は URL の `g`・`gs`、決めごとは `src/lib/gallery/`、画面は `src/components/gallery/`、画像は `assets/illust/gallery/` → `npm run illust` → `public/illust/gallery/`。鼎・伊賀良は 2026-12-06 に足し、4地区がそろった）は 2026-11-24 に公開し、まさゆきさんが実機で確かめて完了した。053（小学校まで歩いて何分？。カルテの子育て・学校の「通う学校（学区）」のタブに、数字2つと、押すとその場所の時間が出る地図。時間は国土地理院の建物と OpenStreetMap の道から手元の `npm run school-walk` で計算して `public/data/school-walk.json` に置く（升目100m、家が3軒より少ない升目は出さない）。決めごとは `src/lib/school-walk/`、画面は `src/components/karte/SchoolWalk.tsx`・`WalkTimeMap.tsx`）は 2026-12-11 に作って公開し、同日まさゆきさんが確かめて完了した（数字は計算した値をそのまま出す。スマホの地図に拡大のボタンは足さない）。画面の作りの決めごと（場面は `renderScene` で作る。画面は `ScreenDataBoundary` で囲んで `useScreenData()` で読む。016 で作った共通の部品：出典の表示 `DataSourceNote`、「該当なし／データ未取得」の `DataStateMessage`、ドット絵1枚の `PixelImage`、金額・四半期の書き方 `formatManYen`・`formatQuarterRange`、テスト用の `src/test/screen-data-fixture.ts`。022 で出典を公開した。電車の時刻は 2026-11-11 から確認用に公開。市の許可が出なければ非公開に戻し、そのあいだは「データ未取得」になる）。チケットの番号順に進める（2026-10-26 にまさゆきさんが決定。コンテストには間に合う見込み）。飯田市のオープンデータを新しく使うときは、着手前にどのデータを何に使うかを伝えて了承をもらう。市の CSV は更新のたびに URL が変わるので、手元のスクリプトで取り込む（`scripts/lib/city-open-data.mjs`・`src/lib/city/open-data.ts` を使う。出典は市の「PDL1.0に関する重要情報」の記載例どおり）。取得処理は `workers/ingest/src/jobs/` に `Job` を足す（作り方は `docs/005_ingest-worker-base.md` の「作ったもの」）。

2026-10-21 に決めた大きな方針（詳しくは要件 1章・1.1・6.3・8.1）：

- **見せ方の軸は「絵はドット絵風、数字は本物」のギャップ**（2026-11-18 に「絵はドット絵」から言い方を変えた。場面の絵はまさゆきさんの生成AIのドット絵風の絵、アイコンだけコードのドット絵。要件 8.1）。絵の側（ドット絵風の絵・季節の色）と実データの側（ふつうのフォント・大きな数字・件数・出典・確認日、基本色のみ）を見た目で分ける。くらしの場面の実データは、絵の上のピンを押して開くシートに出す
- **公共交通オープンデータチャレンジ2026（締切 2027-01-11 23:59 JST）に応募する予定**。まさゆきさんの別アプリ GoFreely（電車・バス・乗合タクシーの乗り継ぎ検索）と2作品で出す。DearLife は「車がなくても暮らせる」魅力を見せ、GoFreely へつなぐ。必須データは GTFS データリポジトリの南信州のバス
- そのため交通（010 バス、026 電車）を前倒しし、冬・車0台の場面で時刻表の本物の便と本数を出す
- GoFreely の仕様書はこのリポジトリに入れない。必要になったら（チケット 018）まさゆきさんに最新版を頼む

## コマンド

```bash
npm run dev     # 開発サーバー（Turbopack）http://localhost:3000
npm run build   # 本番ビルド（Turbopack）。終わったら postbuild が out/sw.js（Service Worker、024）を書く
npm run lint    # ESLint（next/core-web-vitals + next/typescript）
npm test               # テスト（Vitest + Testing Library、jsdom）。npm run test:watch で監視実行
npm run typecheck      # 画面と定期取得 Worker の型チェック
npm run preview        # 静的書き出し → wrangler dev で本番と同じ配信を確認
npm run deploy         # 静的書き出し → 画面の Worker（dear-life）を公開（ふだんは main への push で Workers Builds が自動で公開する）
npm run ingest:dev     # 定期取得 Worker をローカル起動（/__scheduled で Cron を手動発火）
npm run ingest:deploy  # 定期取得 Worker（dear-life-ingest）を公開
npm run town-map:sql   # data/iida_district_map.csv から対応表のマイグレーションを作る（004）
npm run bus:sql        # GTFS データリポジトリからバスを取り、バス停とおでかけの便のマイグレーションを作る（010）
npm run train:sql      # SENA の駅と data/jr_iida_line_*.csv から、4地区の駅と発車時刻のマイグレーションを作る（026）
npm run train-counts:sql # 全国鉄道運行本数データから、飯田線の駅ごとの1日の本数のマイグレーションを作る（031）
npm run childcare:sql  # 飯田市オープンデータ「子育て施設」から、市全体の子育て施設のマイグレーションを作る（009）
npm run education:sql  # 飯田市オープンデータ「教育機関一覧」から、市全体の学校のマイグレーションを作る（009・008）
npm run evacuation:sql # 飯田市オープンデータ「指定緊急避難場所一覧」から、市全体の避難場所のマイグレーションを作る（009）
npm run public-facilities:sql # 飯田市オープンデータ「公共施設一覧」から、暮らしに関係する公共施設のマイグレーションを作る（009）
npm run pixel          # ドット絵を描いて public/pixel/ に PNG を書き出す。確認用の拡大画像は .pixel-preview/（013）
npm run mascot         # assets/mascot/ のマスコットの GIF から、背景を消してコマを横に並べた WebP を public/mascot/ に書き、大きさを src/lib/mascot/sprites.ts に書く（042）
npm run illust         # assets/illust/ の生成AIの絵から、画面用の WebP を public/illust/ に書き、人物を切り分けて大きさを src/lib/illust/sprites.ts に書く。ホーム画面のアイコン（public/icons/、024）とファビコン（src/app/favicon.ico）もロゴの家から書く（028）
npm run scenes:sql     # src/lib/scenes/drafts.ts から場面のひな形のマイグレーションを作る（決まりごとのチェックを通してから。017）
npm run population:sql # e-Stat「国勢調査 小地域集計」の年齢別人口から、4地区の人口と年齢構成のマイグレーションを作る（011）
npm run rent:sql       # e-Stat の国勢調査（借家の世帯数）と住宅・土地統計調査（飯田市の家賃の平均）から、マイグレーションを作る（034。.env.local の ESTAT_APP_ID を使う）
npm run clinics:sql    # 厚生労働省「医療情報ネット」のオープンデータから、4地区の診療所の数のマイグレーションを作る（037。除くものは data/clinic_exclusions.csv）
npm run school-zones:sql # 飯田市の通学区域の規則の別表から、町名ごとに通う小学校・中学校のマイグレーションを作る（039。年1回、4月より前に見直す）
npm run compare:sql    # data/compare/*.csv（比べる都市・取引のコード・まさゆきさんが手で入れた気象・水害・人口の値）から、いまの街とのマイグレーションを作る（041）
npm run school-walk    # 国土地理院の建物と OpenStreetMap の道から、6つの小学校区の家ごとの歩く時間を計算し、public/data/school-walk.json を書く（053。取ったタイルと道は data/local/school-walk/ に残す）
```

テストは `src/**/*.test.{ts,tsx}` に置く（設定は `vitest.config.mts`）。

## 技術スタック

- Next.js 15（App Router）、React 19、TypeScript（strict）、`src/` 配下。パスエイリアス `@/*` → `src/*`
- Tailwind CSS は **v3.4 系に固定**（意図的に v4 から下げている。v4 の書き方を使わない）
- 公開先は **Cloudflare（Next.js の静的書き出し）**。Vercel は無料プランで商用利用できないため不採用（要件 9.1）。`next.config.ts` は `output: "export"`・`images.unoptimized: true`。`out/` をルートの `wrangler.jsonc`（Worker 名 `dear-life`）が Workers の静的アセットとして配信する
- 公開アドレスは `https://dearlife-iida.com`（正式。文書や応募書類にはこちらを書く）と、前からの `https://dear-life.rabo-hohoemi.workers.dev`（残す。転送しない）の2つ（054、2026-12-19 完了）。`wrangler.jsonc` の `routes`（`custom_domain`）でつなぐ。`workers_dev: true` を消すと前のアドレスが止まる。DNS の記録と証明書は Cloudflare が作るので手で足さない。アドレスを増やすときは、Google マップのキーの「使えるサイト」にも足す（足さないと地図が `RefererNotAllowedMapError` で出ない）。下見プラン（localStorage）とホーム画面のアプリは、アドレスごとに別になる
- 定期取得の Worker は `workers/ingest/`（Worker 名 `dear-life-ingest`、Cron 1個・毎日 03:00 JST）。2026-10-24 から Workers Paid（1回の実行で外部への呼び出し10,000回・CPU 30秒まで。コードでは呼び出しを400回までにしている）。ルートの `tsconfig.json` からは除外し、`workers/ingest/tsconfig.json` で型チェックする
- データは **Supabase に決定**（プロジェクト `dear-life`、ref `ywugkkofnqkpnzkmucyv`、Tokyo。Supabase MCP が使える）。画面には URL と publishable key だけを `.env.local`（雛形は `.env.example`）で渡す。外部APIの取得は Cloudflare Workers Cron の定期取得だけで行う

## アーキテクチャ（予定）

画面の流れ：`01 えらぶ → 02 くらしを見る → 03 カルテ → 04 地区くらべ / 05 地図`、ほかに「データについて」ページ。

- **条件はURLパラメータで持つ**（F-02）。ページを開くとき配信元に URL と一緒に届くが、サーバーには保存しない。アクセス解析は Cloudflare Web Analytics（独自ドメインの Cloudflare の設定で入る。コードにはない。058）
- **画面から外部API（不動産情報ライブラリ等）を直接呼ばない**。定期取得Worker → Supabase に保存 → 画面は Supabase から読む
- 中央値などの集計は Supabase の SQL 関数で行う（Workers 無料プランの CPU 10ms 制限のためにこうした。2026-10-24 から Workers Paid（アカウント単位で月5ドル）になったが、作りはそのまま）
- くらしの場面は **テンプレート方式**：季節×条件ごとのひな形にデータを差し込む。文は「データ／地区の情報／想定」の3種類で、見た目を区別する（要件 6章）。AI生成・ランダム選択はしない
- アイコンなどのドット絵はコードで生成して PNG に書き出し、静的ファイルとして配信。`image-rendering: pixelated` で整数倍表示。共通16色程度（要件 8.1）。場面の絵は生成AIの絵（`assets/illust/`、028）
- PWA対応（ホーム画面追加・オフライン表示）。プッシュ通知はしない（要件 8.2）

## チケットとTodoの管理

- 作業は `docs/` 配下の連番チケット（`docs/000_index.md` が一覧）で管理する。着手前に該当チケットと `REQUIREMENTS.md` の関連章を読む
- 各チケットの Todo は未完了を `- [ ]`、終わったら `- [×]` に書きかえる。作業を終えたら、同じコミットでチケットの Todo も更新する
- 作業中に増えた作業・決めたことは、該当チケットの Todo やメモに書き足す。新しいチケットが必要なら次の連番で作り、`000_index.md` に追加する
- 「（まさゆきさん）」と付いた Todo はまさゆきさんの作業・判断。Claude は勝手に完了にしない
- **そのチケットで決めることは、そのチケットのうちに決めてもらう。次のチケットや次のセッションに持ち越さない**（持ち越すと、どの画面の話か分からなくなる。2026-11-12 まさゆきさん）。気づいた点はその場で見せて決めてもらい、決まってからチケットを完了にする
- まさゆきさんの作業（Secret の登録、ファイルの用意、確認・判断など）は、チケットを進めて**実際に必要になった時点で**声をかけてお願いする。先回りしてまとめて頼まない。例：`REINFOLIB_API_KEY` の登録は 006 で API を呼ぶ直前、`SUPABASE_SERVICE_ROLE_KEY` は 005 で Worker から書き込む直前
- **飯田市のオープンデータを使う作業に入るときは、着手前に必ずまさゆきさんに声をかける**（どのデータを・何に使うかを伝える）。勝手にダウンロードや取り込みを始めない。対象はチケット 008（教育機関一覧・子育て施設での補完）、009（避難場所・公共施設など）、010（市のページから案内されている GTFS）

## Next.js 15 App Router のベストプラクティス

公式ドキュメント（v15.1）をもとに、このプロジェクトの構成（静的書き出し）に関係するものだけをまとめる。

### 静的書き出し（`output: "export"`）の制約

ビルド時に計算できないものは使えない。次のものは使わない。

- Server Actions、Cookies、`next.config` の rewrites / redirects / headers、Middleware、ISR、Draft Mode、Intercepting Routes
- `request` を読む Route Handler（`GET` だけで、ビルド時に静的ファイルになるものは使える）
- 動的ルートで `generateStaticParams()` がないもの、または `dynamicParams: true`。地区ページなどを動的ルートにするときは、4地区分を `generateStaticParams()` で必ず列挙する
- `next/image` の標準の画像最適化。`images.unoptimized: true` にするか、独自の loader を使う。ドット絵は最適化すると崩れるので、どちらにしても元の PNG をそのまま出す

### Server Components と Client Components

- 既定は Server Component。`"use client"` は、状態・イベント・ブラウザAPIが必要な末端の部品だけに付け、境界をできるだけ下に置く
- 秘密情報や Worker 側の処理を含むモジュールには `import "server-only"` を書き、Client Component から読み込めないようにする
- Client Component に渡す props はシリアライズできる値に限る

### params / searchParams（v15 で非同期になった）

- `params` と `searchParams` は Promise。Server Component では `await params`、Client Component では React の `use(params)` で取り出す。型も `Promise<{ ... }>` で書く
- **静的書き出しでは、ページの `searchParams` はビルド時に値がない**。選んだ条件（URLパラメータ、F-02）は Client Component で `useSearchParams()` を使って読む
- 同じ画面のまま URL パラメータだけを変えるとき（条件・季節・タブなど）は、`router.replace` ではなく `src/lib/navigation/search-params.ts` を使う。`router.replace` は通信が終わるまで URL が変わらず、続けて押すと前の変更を消す（057）
- `useSearchParams()` を使う Client Component は、必ず `<Suspense>` で囲む。囲まないと、いちばん近い Suspense 境界までがクライアント側の描画になる（境界がないとビルドエラーになる）。fallback には画面の骨組みを出す

### そのほか

- 読み込み中は `loading.tsx`、エラーは `error.tsx`（Client Component にする必要がある）でルートごとに扱う
- `<title>` などは `metadata` / `generateMetadata` で設定する。`<head>` を直接書かない
- フォントは `next/font` で読み込む（`layout.tsx` で Noto Sans JP を読み込み、Tailwind の `font-sans` に当てている）

## 実装上の決まりごと

- 点数化・ランキング・「おすすめ地区」判定は一切しない
- 相場は画面でも「中央値」と書く。どの値にも件数を「取引〇件・参考値」（`TradeCount`）で付け、「過去の取引の参考値」の注意書きを必ず付ける。件数で変わる札（件数じゅうぶん など）は出さない（要件 5章。2026-11-13 まさゆきさん、040）
- すべての情報に出典・対象時点・確認日を表示する。「該当なし」と「データ未取得」は区別する
- 未収集の行事は「この季節の行事は準備中です」と出し、作り話で埋めない
- 色・角丸・タップ領域は `tailwind.config.ts` のテーマ、共通部品は `src/components/ui/`・`src/components/layout/` を使う（002 のメモ）。季節の色はドット絵の側だけで使い、実データの側は基本色だけにする
- 本文・数字・ボタンはドット風フォントにしない。タップ領域は 44px 以上。スマホ（幅375px前後）基準
- 国土交通省・飯田市の名称やマークをサイト名・ロゴに使わない

## Supabase

マイグレーションは `supabase/migrations/` に置き、Supabase MCP の `apply_migration` で当てる（手順は `docs/003_supabase-schema.md`。当てる前に `npm test` で権限のテストを通す）。003 で Supabase の既定の権限付与を外したので、新しいテーブル・関数は GRANT を書かないと画面（anon）からも Worker（service_role）からも使えない。

テーブルを作るマイグレーションには、RLS有効化・GRANT・ポリシーを必ず一緒に書く（2026-10-30以降、public スキーマの新テーブルに自動で権限が付かないため）。`anon` は `select` のみ、`service_role` は `select, insert, update, delete`、`authenticated` には何も与えない（要件 9.4）。

APIキー（`REINFOLIB_API_KEY`、`SUPABASE_SERVICE_ROLE_KEY`）は Cloudflare の Secret にのみ置く。service_role key は画面側に絶対に入れない。
