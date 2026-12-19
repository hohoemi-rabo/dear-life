# 054 独自ドメイン dearlife-iida.com

- 主な要件：9章（公開先・費用）
- 依存：001（Cloudflare の設定）、025（公開）、032（Google マップのキー）、035（お問い合わせ）

## 決めたこと（2026-12-19 まさゆきさん）

- `https://dearlife-iida.com` を使う。025 で決めた「独自ドメインは使わない」を改めた
- 前からの `https://dear-life.rabo-hohoemi.workers.dev` もそのまま使えるようにする。転送はしない
- ドメインは Cloudflare で買った（1年 11.17 ドル）

## 作りの決めごと

- `wrangler.jsonc` の `routes`（`custom_domain: true`）でつなぐ。DNS の記録と証明書は Cloudflare が作るので、手で足さない
- `routes` を書くと workers.dev は既定で止まる。`workers_dev: true` を消さない
- 下見プラン（localStorage）とホーム画面のアプリは、アドレスごとに別になる。前のアドレスの中身は引き継がれない
- `www.` は設定していない

## Todo

- [×] （まさゆきさん）Cloudflare で `dearlife-iida.com` を買う
- [×] `wrangler.jsonc` に新しいアドレスを足し、workers.dev を残す
- [×] README・要件・SPEC・CLAUDE.md のアドレスを直す
- [×] （まさゆきさん）Google マップのキーの「使えるサイト」に `https://dearlife-iida.com/*` を足す（前のアドレスと `localhost:3000` は残す）
- [×] 両方のアドレスで、全画面・お問い合わせの受け口が動くことを確かめる（2026-12-19。全画面が 200、ないページは 404。お問い合わせは空の本文を送り、受け口が新しいアドレスを弾かないことまで。Discord には送っていない）
- [×] （まさゆきさん）Cloudflare で「常に HTTPS を使用」をオンにする（`http://` で開いても `https://` に移らなかったため） → 2026-12-19 オンにし、`https://` の同じページに移ることを確認
- [×] 新しいアドレスで地図が出ることを確かめる（2026-12-19。平面の地図を PC の幅で確認。前のアドレスもエラーなし）
