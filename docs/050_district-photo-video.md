# 050 地区の絵が写真に変わる動画（Google の AI・Flow）

- 主な要件：1.1（コンテストへの応募）、F-01（えらぶ）
- 依存：016、028、049

## 目的

Google AI Challenge のデモ動画（049）で「Google の AI を活用しているシーン」を見せるため、Google Flow（Omni）で作った動画をサイトに足す。えらぶの最初の質問（住む地区）の飯田市全体の絵で4地区の場所を押すと、そこのドット絵風の絵が本物の写真に変わっていく動画を見られる。

## 決まっていること（2026-11-23 まさゆきさん）

- **動画は前もって作る**。まさゆきさんが Google Flow（Omni）で作り、サイトはその mp4 を流すだけ。見る人の待ち時間・費用はなし。画面から AI は呼ばない
- **最後に映る写真は、まさゆきさんが撮った写真**（4地区それぞれ）。Google マップ・ストリートビューの画像は規約で使えないので使わない
- **はじめの絵は、飯田市全体の絵（`assets/illust/common/erabu-iida-overview.png`）のその地区のあたりを切り出したもの**。Flow の最初の1枚にこれ、最後の1枚に写真を渡して、間をつないでもらう
- **見せ方は窓**。全体の絵で地区の札を押すと、画面の真ん中に窓を出して動画を流す（音なし）。窓の下に「この地区にする」と「閉じる」
- 049 の動画の「AI を活用しているシーン」は、Flow（または Gemini）で動画を作っているところの画面録画と、サイトで流れるところの録画

## 試し（上郷の神社の石段。2026-11-23 まさゆきさん）

- 全体の絵の右下、神社の石段のふもとの鳥居（だいたい 横69%・縦72%）を押せる場所にする。名前は画面に出さない
- 絵の上に押せる場所の目印を出す（そのために4地区の札を外した）
- 押すと、その場所のドット絵（まさゆきさんの `1.png`。地上から石段を見上げた絵）がふわっと出て、それが本物の写真（`2.jpg`。同じ向きの写真）に変わっていく動画が流れる
- 動画はまさゆきさんが Google Flow で、最初の1枚＝ドット絵・最後の1枚＝写真を渡して作る。作業は画面録画しておく（049 の応募に使う）
- 動画は8秒（Flow）。Flow に渡す2枚は、まさゆきさんの絵と写真の上を同じ割合で切って横長 16:9 にそろえたもの（下の石段を残す。写真の位置情報は消した）
- 動画が終わったら、ひと呼吸おいてから自動で閉じる。途中でも押せば閉じる
- 動画は Flow の Omni で作った（Veo ではない）。窓の断り書きは「絵と本物の写真を、Google の AI（Omni）でつないだ映像です。」だけにする（「途中の景色は実在しません」は要らない。AI で作ったと分かればよい。2026-11-23 まさゆきさん）。スマホでは再生の目印を小さくした（PC はそのまま）
- 1本目（`01_kamisato_ishidan_1.mp4`、1280×720・8秒・H.264、約8.6MB）を 2026-11-23 に受け取り、`public/video/kamisato-ishidan.mp4` に置いた。最初の1枚は Flow に渡したドット絵（`1-16x9.png`）を 1280×720 の WebP にした `kamisato-ishidan-poster.webp`。音は入っているが、画面では消して流す（縮めたり音を抜いたりする ffmpeg は、この環境では入れられなかった）
- 作ったもの：場所と動きの長さ `src/lib/illust/photo-spots.ts`、目印 `src/components/illust/PhotoSpotLayer.tsx`（赤い丸に白い再生の三角、白く光ってゆっくりゆれる）、窓 `PhotoSpotPlayer.tsx`（<dialog>。押した目印から絵が 0.65 秒で広がり、0.9 秒で動画を始め、終わって 1.8 秒おいて 0.3 秒で消える。どこを押しても・Esc でも閉じる。読み込めないときは絵のまま断りを出し、自動では閉じない）。Service Worker は動画を扱わず（範囲指定の読み込みのため）、最初の1枚は使ったときに残す
- 2026-11-23 まさゆきさんが s1.png に場所を付けた（赤〇＝足せる場所、紫〇＝準備中）。動画は上郷だけ。上郷の2か所目はリニアの高架（絵は free-materials.com のフリー素材の写真をもとにしたリニアのドット絵（使ってよいとまさゆきさん確認）、写真はまさゆきさんが撮った駅の工事現場。`public/video/kamisato-linear.mp4`）。中心市街地（駅・右の神社・ロータリー）、鼎（通り沿いの店）、伊賀良（料金所とバス乗り場）は、押すと目印のそばに「準備中です」の吹き出しを約2秒出して消す（目印は同じ再生の三角）
- 2026-11-23 中心市街地のロータリーも動画にした（絵はまさゆきさんのドット絵、写真はまさゆきさんが撮ったロータリー。`public/video/chushin-roundabout.mp4`）。中心市街地の駅・神社はまだ準備中
- 2026-11-23 中心市街地の右の神社も動画にした（神社の門と紅葉。`public/video/chushin-shrine.mp4`）。中心市街地は駅だけが準備中
- 2026-11-23 中心市街地の駅も動画にした（駅舎。`public/video/chushin-station.mp4`）。中心市街地の3か所がすべて動画になり、準備中は鼎と伊賀良だけ
- 2026-11-23 動画の追加はいったん終わり（鼎・伊賀良の動画はまだ用意できない。目印は準備中のまま）。地区の札を付け直した：選んだ地区の札だけを立て、選んでいない地区の札は出さない（まさゆきさん）。札は押せない飾りにし、地区は下の選択肢で選ぶ。位置は新しい絵にまさゆきさんが付けた紫の〇の真ん中（伊賀良だけ前の位置・縦書きのまま）。`DistrictMapLayer`・`src/lib/illust/districts.ts`
- ドット絵と写真をじっくり見るギャラリーは、あとで足す（動画ではなく絵と写真）
- 元の写真には iPhone の位置情報（GPS）が入っているので、写真そのものはリポジトリ（公開）に入れない。入れるのは Flow の動画と、位置情報を消した画像だけ

## 決めること（このチケットのうちに）

- [ ] 4地区の切り出す範囲（Claude が札の位置のまわりを横長 16:9 で切り出して見せ、まさゆきさんが決める。全体の絵は 1536×1024 なので、切り出すと 600〜800px 幅くらいになる。粗ければ拡大のしかたも決める）
- [ ] 写真を撮る場所と向き（切り出した絵と同じような見下ろしの向きが、Flow がきれいにつなぎやすい）（まさゆきさん）
- [×] 窓の中の断り書きの文（2026-11-23：「絵と本物の写真を、Google の AI（Omni）でつないだ映像です。」）
- [ ] 札を付け直す位置と見た目（049 で外した `DistrictMapLayer`。札を押すと窓が開き、窓の「この地区にする」で地区を選ぶ。下の選択肢から選ぶのは今までどおり）
- [ ] 動画の大きさ（Workers の静的ファイルは1つ 25MiB まで。スマホ向けに小さい版も作るか）と、圏外（PWA）で動画を保存しておくか
- [ ] 出典の欄・「データについて」に、動画が Flow（Omni）で作ったものと写真の撮影者を書くか

## Todo

- [×] 試しの1か所（上郷の神社の石段）：目印と、押すと絵がふわっと出て写真に変わる動画を流す窓を作る（Claude）（2026-11-23）
- [×] 窓の見た目（細い白い枠）・断り書き・スマホの目印の大きさをまさゆきさんに確かめてもらう（まさゆきさん）（2026-11-23 OK）
- [×] 試しの1か所を公開する（2026-11-23）
- [×] 本物のスマホで動画が流れて、終わって閉じるのを確かめる（まさゆきさん。手元の確認用のブラウザは H.264 を流せない）（2026-11-23 スマホ OK）
- [×] ほかの場所を増やすか、4地区の札を付け直すかを決める（まさゆきさん）（2026-11-23：札は付け直さず、目印を7か所に。上郷2か所は動画、中心市街地3か所・鼎・伊賀良は準備中）
- [ ] ふやす場所の絵と写真を用意し、Flow（Omni）で動画を作る（作るところを画面録画しておく。049 で使う）（まさゆきさん）
- [ ] 動画を縮めるか（1本 約8.6MB。ffmpeg を入れれば音を抜いて縮められる）
- [ ] 出典の欄・「データについて」に、動画を Flow で作ったことを書くか（まさゆきさん）

## 鼎の動画（2026-12-06 受け取り。次のセッションで組み込む）

まさゆきさんが鼎の写真とドット絵を用意し、Flow（Omni）で動画を作った。組み込みはセッションを変えて行う（2026-12-06 まさゆきさん）。

### 材料

| もの | 場所 | 中身 |
|---|---|---|
| 写真（元） | リポジトリ直下 `s1.jpg` | 4080×3072（4:3）。歩道橋から国道153号（りんごの里の農産物直売所・ケーズデンキのあたり）と山並みを見下ろす。EXIF あり・位置情報（GPS）なし。**コミットしない** |
| ドット絵（元） | リポジトリ直下 `s2.png` | 1445×1088（4:3）。写真と同じ構図。ダウンロードの元の名前は `山並みを望む街道の16ビット風景.png`。**コミットしない** |
| Flow に渡した2枚 | `C:\Users\mubun\Downloads\kanae-street-pixel-16x9.png`（1445×813）・`kanae-street-photo-16x9.png`（4080×2295） | 2枚とも上の空を同じ割合（元の高さの 230/1088）で落として 16:9 にした（下の道路と植え込みは残す）。写真は書き出しで EXIF を落とした |
| 動画 | リポジトリ直下 `kanae.mp4` | 1280×720・8.04秒・H.264、音あり（画面では消す）、約5.9MB。最初＝ドット絵、最後＝写真 |

Flow に渡したプロンプト（英語）：

```
A fixed, locked-off camera view from a pedestrian bridge looking down a wide suburban road toward a mountain range on a clear day. The scene starts as 16-bit pixel art and gradually transforms into a real photograph of the same place. The pixels soften and dissolve smoothly from the far mountains toward the road in the foreground, as textures, light and shadows become realistic. Keep the composition, the buildings, the signs, the road markings and the parked cars exactly in place. Cars on the road drive slowly and naturally. No camera movement, no zoom, no new objects, no people appearing, no text changes. Calm, gentle transition, ending on the real photograph.
```

### 次のセッションでやること

- [×] （まさゆきさん）画面に出す場所の名前を決める（今の仮の呼び名は「通り沿いの店」。カード・見出し・「〈場所〉をじっくり見る →」に出る）
- [×] （まさゆきさん）目印の位置（今は 横26.8%・縦61.3%）がこの場所で合っているか確かめる
- [×] 動画を `public/video/kanae-street.mp4` に移し、最初の1枚 `public/video/kanae-street-poster.webp`（ドット絵の 16:9 を 1280×720 の WebP に）を作る
- [×] ギャラリーの元の2枚を `assets/illust/gallery/kanae-street-pixel.png`・`kanae-street-photo.png`（Flow に渡した 16:9 の2枚）に置き、`npm run illust` で WebP を書く
- [×] `src/lib/illust/photo-spots.ts` の `kanae-street` に `media("kanae-street")`・`gallery("kanae-street", "png")` と決まった名前を入れる（テストの「準備中」の場所は伊賀良だけになる。052 のテストの「鼎は準備中です」も直す）
- [×] 写真に人や読めるナンバーが写っていないか見る（左の軽自動車のナンバー・歩道の人）。公開リポジトリに入るので、push の前に確かめる
- [×] PC と 375px で撮って見せ、まさゆきさんの確認のあと公開する。終わったらリポジトリ直下の `s1.jpg`・`s2.png`・`kanae.mp4` を消す（どれもコミットしない）
- [×] `docs/SPEC.md` の 5.2・14.1、`CLAUDE.md` の 052 の「鼎・伊賀良は準備中」を直す

### 組み込み（2026-12-06）

- 動画 `public/video/kanae-street.mp4`（受け取ったまま 5.9MB）と最初の1枚 `kanae-street-poster.webp`（Flow に渡したドット絵を 1280×720 に）を置いた
- ギャラリーの元：ドット絵は Flow に渡した 1445×813 のまま。写真は 4080×2295 の元だと黒い車のナンバーの数字が読めるので、ギャラリーの大きさ（1440×810）に縮めた JPEG で入れた（位置情報・撮影情報なし）。1440 では数字は読めない。黄色の軽自動車の運転席の人・駐車場の2人・左の店先の人は小さく、顔は分からない
- 場所の名前は「アップルロード」（写真の看板にあるこの通りの愛称）。写真を撮った月がちがうので、ギャラリーの撮影者の欄を「写真：開発者が撮影（2026年11月・12月）」にした。名前・目印の位置（横26.8%・縦61.3%）・撮影者の書き方は 2026-12-06 まさゆきさんが OK
- 動画のコマは、この環境では ffmpeg を使えず確かめられなかった（最後は写真の 1280×720 なので、ナンバーは読めない大きさ）
- 2026-12-06 午後、車が動くのに違和感があるとして作り直しを試した（伊賀良と同じ「ピントがずれて合う」プロンプト）。届いた動画は、光る波線とキラキラが出るもの（640×360）、写真 → ドット絵の逆向きで車が入ってくるもの、今の動画と同じファイルで、どれも使わなかった。まさゆきさんの判断で、鼎は今の動画（車が走る版）のままにした

## 伊賀良の動画（2026-12-06 受け取り）

まさゆきさんが伊賀良の飯田インターの写真とドット絵を用意した。Flow（Omni）で動画を作るところから。

### 材料

| もの | 場所 | 中身 |
|---|---|---|
| 写真（元） | リポジトリ直下 `s1.jpg` | 4080×3072（4:3）。飯田IC の料金所と、手前の維持作業車の駐車場を見下ろす。EXIF あり・位置情報（GPS）なし。**コミットしない** |
| ドット絵（元） | リポジトリ直下 `s2.png` | 1445×1088（4:3）。写真と同じ構図。元の名前は `飯田料金所の冬景色.png`。**コミットしない** |
| Flow に渡す2枚 | `C:\Users\mubun\Downloads\igara-ic-pixel-16x9.png`（1445×813）・`igara-ic-photo-16x9.png`（4080×2295） | 鼎と同じく、2枚とも上の空を同じ割合（元の高さの 275/1088）で落として 16:9 にした（下の駐車場は全部残す）。EXIF は書き出しで落とした |

- 写真に人は写っていない。車のナンバーは元の大きさでも読めない。作業車の横の会社名は、元の大きさなら読めるが 1440 幅では読めない。料金所の看板の会社のマークは、写真にも絵にも小さく写っている（景色の一部で、サイトの名前やロゴには使わない）

Flow に渡すプロンプト（英語。鼎のものを、この景色に合わせて書きかえた）：

```
A fixed, locked-off camera view from a high vantage point looking across a parking lot of yellow road maintenance vehicles toward an expressway toll gate and a mountain range on a clear winter day. The scene starts as 16-bit pixel art and gradually transforms into a real photograph of the same place. The pixels soften and dissolve smoothly from the far mountains toward the parking lot in the foreground, as textures, light and shadows become realistic. Keep the composition, the toll gate, the buildings, the signs, the parked vehicles and the parking lines exactly in place. A few cars on the road drive slowly and naturally. No camera movement, no zoom, no new objects, no people appearing, no text changes. Calm, gentle transition, ending on the real photograph.
```

- 1本目（`igara.mp4`、2026-12-06）は、左の道の赤い車と黒い車が止まり、実際にはない白い車が勝手に増えた（まさゆきさん）。鼎のプロンプトから引き継いだ「A few cars on the road drive slowly and naturally.」で、どの車を動かすかを指していなかったのが原因とみて作り直す。赤と黒の車は動かしたい（まさゆきさん）ので、動くのはその2台だけ、ほかの車は止まったまま・車は増えない、と書いたプロンプトにする：

```
A fixed, locked-off camera view from a high vantage point looking across a parking lot of yellow road maintenance vehicles toward an expressway toll gate and a mountain range on a clear winter day. The scene starts as 16-bit pixel art and gradually transforms into a real photograph of the same place. The pixels soften and dissolve smoothly from the far mountains toward the parking lot in the foreground, as textures, light and shadows become realistic. Only two vehicles move: the black car and the red car on the road on the left drive slowly and naturally along that road. Every other vehicle stays parked exactly where it is. No other vehicle appears, and no vehicle disappears. Keep the composition, the toll gate, the buildings, the signs, the parked vehicles and the parking lines exactly in place. No camera movement, no zoom, no new objects, no new cars, no people appearing, no text changes. Calm, gentle transition, ending on the real photograph.
```

- 2本目は「動くのは赤と黒の2台だけ」と書いたら、2台とも止まった。最初と最後の1枚で2台が同じ位置にいるので、動かすと元の位置へ戻す必要があり、Flow は止めるか別の車を足すかになったとみている（アップルロードは奥へ伸びる広い道なので、車が流れても不自然に見えなかったと推測）。3つ目の案として「2台が少しだけ前へ進む・ほかの車は足さない」プロンプトを出した
- 2026-12-06 まさゆきさんがリポジトリ直下に `IidaInterchange.mp4`（約6.0MB）を置き、「これでいい」と決めた（どのプロンプトで作ったかは聞いていない。動画の中身は ffmpeg が使えず Claude は見ていない）。**組み込みは次のセッションで行う**（2026-12-06 まさゆきさん）

### やること

- [×] （まさゆきさん）Flow（Omni）で、最初の1枚＝`igara-ic-pixel-16x9.png`・最後の1枚＝`igara-ic-photo-16x9.png` で動画を作り、リポジトリ直下に置く（作るところを画面録画しておく。049 で使う）
- [×] （まさゆきさん）画面に出す場所の名前を決める（今の仮の呼び名は「インターとバス乗り場」。写真にバス乗り場は写っていない）
- [×] （まさゆきさん）目印の位置（今は 横13.2%・縦57.7%）がこの場所で合っているか確かめる
- [×] 動画（リポジトリ直下の `IidaInterchange.mp4`）を `public/video/igara-ic.mp4` に移し、最初の1枚 `igara-ic-poster.webp`、ギャラリーの元 `assets/illust/gallery/igara-ic-pixel.png`・`igara-ic-photo.jpg`（1440×810）を置き、`npm run illust`
- [×] `photo-spots.ts` の `igara-ic` に `media`・`gallery` と名前を入れる。準備中の場所がなくなるので、準備中の吹き出しのテスト（`PhotoSpotLayer.test.tsx`）と、一覧の「準備中です」のテスト（`SceneryGallery.test.tsx`・`gallery.test.ts`）をどうするか決める（準備中のしくみは残すか消すか）
- [×] PC と 375px で撮って見せ、まさゆきさんの確認のあと公開する。終わったらリポジトリ直下の `s1.jpg`・`s2.png`・`IidaInterchange.mp4` を消す（どれもコミットしない）
- [×] `docs/SPEC.md` の 5.2・14.1、`CLAUDE.md` の 052 の「伊賀良は準備中」を直す

### 組み込み（2026-12-06）

- Flow に渡した 16:9 の2枚は手元（WSL から見える場所）になかったので、`s2.png`・`s1.jpg` から同じ切り方（上を 275/1088 落とす）で作り直した。ドット絵は 1445×813 のまま `igara-ic-pixel.png`、写真は 4080×2295 を 1440×810 の JPEG にして `igara-ic-photo.jpg`（位置情報・撮影情報なし）。最初の1枚 `igara-ic-poster.webp` はドット絵を 1280×720 に
- 動画は受け取ったまま（`public/video/igara-ic.mp4`、約6.0MB）。この環境では流して確かめられない（手元の確認用ブラウザは H.264 を流せない）
- 場所の名前は仮に「飯田インター」（写真に写っているのは料金所と作業車の駐車場で、バス乗り場は写っていないため）。目印の位置は前のまま（横13.2%・縦57.7%。絵の左の高速道路のインターのあたり）
- 準備中の場所がなくなったので、準備中のしくみ（目印の「準備中です」の吹き出し・その動き・ギャラリーの一覧の「準備中です」）を消し、場所はかならず動画と見比べる画像を持つ形にした（使わないコードを残さない。見る人の画面は変わらない）。あとで場所を足すときは、動画と画像がそろってから足す
- 撮った画面：`~/dear-life-screenshots/2026-12-06-igara-ic/`（PC と 375px の、えらぶ 01・動画の窓・写真一覧・見比べる）
- 2026-12-06 まさゆきさんが、名前「飯田インター」・目印の位置・準備中のしくみを消すことの3つとも OK。公開し、リポジトリ直下の `s1.jpg`・`s2.png`・`IidaInterchange.mp4` を消した。本番の本物のスマホで動画が流れることも、同日まさゆきさんが確かめて OK
- 2026-12-06 10:23 まさゆきさんが作り直した動画をリポジトリ直下に `IidaInterchange.mp4`（約6.0MB）として置き、これに差しかえた（`public/video/igara-ic.mp4`。最初の1枚・ギャラリーの画像はそのまま）。置いた動画は消した
- 作り直した動画は、変わるのが約1.5秒で画面全体が一度に変わり、分かりづらかった（この環境に ffmpeg を作業用フォルダに入れてコマを見られるようにした）。境目が横に動く案（`iida.mp4`）は白い縦線のワイプになり作り物っぽかったのでやめ、「ドット絵 → 強いぼかし → ピントが合って写真」にした。2026-12-06 10:48 の `IidaInterchange.mp4`（約5.4MB）に差しかえた（まさゆきさん「これでいきます」）。0〜2.5秒ドット絵、3〜4.5秒でぼけ、5秒ごろにピントが合って写真。車は動かない（まさゆきさん：車を動かすと違和感がある）。Flow に渡したプロンプト：

```
A fixed, locked-off camera view from a high vantage point looking across a parking lot of yellow road maintenance vehicles toward an expressway toll gate and a mountain range on a clear winter day. The video has four calm parts, like a camera lens going out of focus and coming back into focus. First, the 16-bit pixel art stays completely still and sharp for about two seconds. Then, over about two seconds, the whole image smoothly goes strongly out of focus, a heavy, soft blur where the pixels completely disappear and only soft shapes and colors remain. Then, over about two and a half seconds, the image slowly comes back into sharp focus, and as it sharpens it is now a real photograph of the same place with realistic textures, light and shadows. Finally, the sharp real photograph stays completely still for about one and a half seconds. The blur is the same over the whole image at once. No wipe, no dividing line, no flashes, no sparkles, no glow, no particles, no light effects, no color shift. Every vehicle stays completely still in exactly the same position during the whole video, including while the image is blurred: no vehicle moves, shifts, wobbles, appears or disappears. Keep the composition, the toll gate, the buildings, the signs, the parked vehicles and the parking lines exactly in place. No camera movement, no zoom, no new objects, no people appearing, no text changes. Calm, quiet and elegant, ending on the sharp real photograph.
```


## 伊賀良の2か所目：歩道橋（2026-12-06 受け取り。次のセッションで組み込む）

まさゆきさんが伊賀良の2か所目の写真とドット絵を用意し、Flow（Omni）で動画を作った。組み込みはセッションを変えて行う（2026-12-06 まさゆきさん）。動画の変わり方は場所ごとにちがってよい（「全部一緒じゃつまらない」2026-12-06 まさゆきさん）。

### 材料

| もの | 場所 | 中身 |
|---|---|---|
| 写真（元） | リポジトリ直下 `s1.jpg` | 4080×3072（4:3）。飯田IC 近くの歩道橋の上から、緑の通路の先の街と山、右のガソリンスタンドを見る。位置情報（GPS）なし。ガソリンスタンドに人が1人小さく写る。**コミットしない** |
| ドット絵（元） | リポジトリ直下 `s2.png` | 1445×1088（4:3）。写真と同じ構図（山だけ少し大きい）。**コミットしない** |
| 場所の印 | リポジトリ直下 `s3.png` | えらぶ 01 の全体の絵に、まさゆきさんが赤い〇を付けたもの。〇の真ん中は **横17.8%・縦41.8%**。**コミットしない** |
| Flow に渡した2枚 | `C:\Users\mubun\Downloads\igara-bridge-pixel-16x9.png`（1445×813）・`igara-bridge-photo-16x9.jpg`（4080×2295） | ほかの場所と同じく、2枚とも上の空を元の高さの 275/1088 だけ落として 16:9 にした。撮影の情報は書き出しで落とした |
| 動画 | リポジトリ直下 `igara-bridge.mp4`（Flow の名前から変えた） | 1280×720・8.04秒・H.264。最初＝ドット絵、最後＝写真（コマで確かめた）。2秒ごろまでドット絵、4.5〜6秒ごろに画面の真ん中から丸く写真が広がり、そのあと写真。円の縁がうっすら見える。白いワゴンなど車は止まったまま |

Flow に渡したプロンプト（真ん中から広がる。まさゆきさんの希望）：

```
A fixed, locked-off camera view standing on a pedestrian bridge with a green walkway and long metal handrails, looking straight along the bridge toward a town and green mountains, with a gas station on the right, on a clear day. The video has three calm parts. First, the 16-bit pixel art stays completely still for about two seconds. Then, over about four and a half seconds, the pixel art turns into a real photograph of the same place, starting from a small area at the center of the frame, where the far end of the walkway meets the town, and spreading outward smoothly and evenly in a soft, growing circle in all directions, until it reaches the corners and edges of the frame: the town and the bridge first, then the gas station, the mountains, the sky, and finally the walkway and handrails in the foreground. The edge of the circle is very soft and blurred, with no visible line. Finally, the real photograph stays completely still for about one and a half seconds. No light streaks, no glowing ring, no glowing lines, no flashes, no sparkles, no particles, no light effects. Every vehicle stays completely still in exactly the same position during the whole video: no vehicle moves, shifts, wobbles, appears or disappears. Any people stay completely still. The traffic light does not change. Keep the composition, the bridge, the handrails, the street lamp, the buildings, the gas station and the signs exactly in place. No camera movement, no zoom, no new objects, no new people, no text changes. Calm, gentle and quiet, ending on the real photograph.
```

### 次のセッションでやること

- [×] （まさゆきさん）画面に出す場所の名前を決める（ファイル名の仮の呼び名は `igara-bridge`＝歩道橋）（2026-12-06：「歩道橋からの風景」）
- [×] （まさゆきさん）目印の位置（横17.8%・縦41.8%）を、撮った画面で確かめる（隣の「飯田インター」の目印 横13.2%・縦57.7% と重ならないか）
- [×] 動画を `public/video/igara-bridge.mp4` に移し、最初の1枚 `igara-bridge-poster.webp`（ドット絵の 16:9 を 1280×720 の WebP に）を作る
- [×] ギャラリーの元を `assets/illust/gallery/igara-bridge-pixel.png`（1445×813）・`igara-bridge-photo.jpg`（写真を 1440×810 の JPEG に。人やナンバーが読めない大きさ）に置き、`npm run illust`
- [×] `src/lib/illust/photo-spots.ts` に `igara-bridge` を足す（伊賀良は「飯田インター」と2か所。並びとテスト（`PhotoSpotLayer.test.tsx`・`SceneryGallery.test.tsx`・`gallery.test.ts`）の場所の一覧・前後の場所も直す）

### 組み込み（2026-12-06）

- Flow に渡した 16:9 の2枚は手元になかったので、`s2.png`・`s1.jpg` から同じ切り方（上を 275/1088。写真は 777px）で作り直した。ドット絵は 1445×813 のまま、写真は 1440×810 の JPEG（位置情報・撮影情報なし）。最初の1枚はドット絵を 1280×720 の WebP に。動画は受け取ったまま（約5.5MB）
- 1440×810 の写真では、ガソリンスタンドの給油機の前の人は小さく顔は分からない。車のナンバーは読めない
- 場所の名前は「歩道橋からの風景」（飯田IC の前の歩道橋から見える伊賀良の風景。2026-12-06 まさゆきさん）。並びは伊賀良の「飯田インター」のあと。目印は s3.png の〇の真ん中（横17.8%・縦41.8%）。PC では飯田インターの目印と離れ、375px でも重ならない（撮った画面で確認）
- 撮った画面：`~/dear-life-screenshots/2026-12-06-igara-bridge/`（PC と 375px の、えらぶ 01・動画の窓・写真一覧・見比べる。手元の確認用ブラウザは H.264 を流せないので、動画の窓は最初の1枚と「読み込めませんでした」の断りになる）
- [×] PC と 375px で撮って見せ、まさゆきさんの確認のあと公開する。終わったらリポジトリ直下の `s1.jpg`・`s2.png`・`s3.png`・`igara-bridge.mp4` を消す（どれもコミットしない）
- [×] `docs/SPEC.md` の 5.2（印の数・動画の本数）・`CLAUDE.md` を直す（CLAUDE.md は書きかえる所がなかった）
- 2026-12-06 まさゆきさんが名前・目印の位置・見た目を OK。公開し、リポジトリ直下の `s1.jpg`・`s2.png`・`s3.png` を消した。本番の本物のスマホで動画が流れることも、同日まさゆきさんが確かめて OK
