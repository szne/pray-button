# pray-button

- 本体は `pray-button.js` の1ファイル。依存もビルドも足さない。人間も LLM も一度に読み切れる大きさに保つ
- 見た目の引数（色・角丸など）は増やさない。見た目は中に書く `<button>` で決めてもらう
- 引数を変えたら README.md、サーバーを変えたら SPEC.md と `test/server.test.mjs` も合わせる
- `pray-button.js` を変えたら新しいタグを切り、README の CDN の例のバージョンと `integrity` を更新する:
  `openssl dgst -sha384 -binary pray-button.js | base64`
- 公開: `cd demo && npx wrangler deploy`（pray.szn.jp と szn.jp/pray が更新される）。szn.jp の記事を増やしたら `demo/wrangler.jsonc` の `KEYS` に足す
- szn.jp に置いてある `pray-button.js` はコピー。更新したら szn.jp 側も差し替える
