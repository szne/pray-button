# pray-button 🙏

サイトに貼るだけで、押すと画面の下から絵文字が湧くボタン。何回でも押せます。

**デモ → https://pray.szn.jp**

- JS ファイル1つ。依存なし、ビルドなし
- サーバーなしでも動く。数えたいときだけ、小さなカウンターを自分で置く
- 見た目は自由。自分の `<button>` をそのまま使えるので、Tailwind のクラスも効く
- Cookie なし、計測なし

An embeddable button that makes emojis rise from the bottom of the screen. No dependencies, no build step, optional self-hosted counter.

## 使い方

[`pray-button.js`](pray-button.js) を自分のサイトに置いて読み込みます。

```html
<script src="/pray-button.js" defer></script>
<pray-button></pray-button>
```

CDN から読む場合は、必ずバージョンと `integrity` を付けてください。中身が書き換わっていたら、ブラウザが読み込みを止めます。

```html
<script defer crossorigin="anonymous"
  src="https://cdn.jsdelivr.net/gh/szne/pray-button@v1.1.0/pray-button.js"
  integrity="sha384-k486vueYMW0CWqYIrBLaNb2FLF4V3SRlJnLP4wjYT7RSwPAJ/MhSfXqTSz1OhVlG"></script>
```

## 引数

```html
<pray-button emoji="❤️" label="いいね" burst="🎉🙏🙌👍" effect="fountain"></pray-button>
```

| 引数 | 省略時 | |
|---|---|---|
| `emoji` | 🙏 | ボタンの絵文字 |
| `label` | なし | 絵文字の隣の文字 |
| `burst` | `emoji` と同じ | 湧く絵文字。複数書くとランダムに混ざり、重ねて書くと出やすくなる（`🙏🙏🙏🎉`） |
| `effect` | `float` | 湧き方。`float`（ふわふわ）/ `fountain`（下から噴水）/ `fountain-sides`（左右から噴水）/ `bubble`（泡）/ `giant`（巨大） |
| `amount` | 8 | 1回に湧く数（1〜50） |
| `api` | なし | カウンターの URL。省略すると数えない |
| `key` | ページのパス | 何の数か |
| `flush` | 5 | 何秒ぶんをまとめて送るか（1〜60） |
| `count` | | `pressed` にすると、押すまで数を取りに行かない（見るだけの人の通信がなくなる） |

OS で「視差効果を減らす」を設定している人には、絵文字を1つ表示するだけにします。

## 見た目を自分で決める

中に `<button>` を書くと、それをそのまま使います（`emoji` と `label` はボタンには使われません）。数は `data-pray-count` を付けた要素に入ります。

```html
<pray-button class="group" burst="🎉🙏" api="/pray">
  <button class="inline-flex items-center gap-2 rounded-full border px-4 py-2 touch-manipulation active:scale-95 group-data-[pressed]:bg-pink-50">
    ❤️ いいね <span data-pray-count class="tabular-nums"></span>
  </button>
</pray-button>
```

`<pray-button>` には、一度でも押すと `data-pressed`、数を取得している間は `data-loading` が付きます。押すたびに `pray` イベント（`event.detail.presses` は、その人がこのページで押した回数）も出ます。

## たくさん押してくれた人に、支援のお願いなどを出す

`data-pray-after="回数"` の要素は、その人がそれだけ押すと現れます。複数あれば、届いた中で一番大きいものだけを出します。

```html
<pray-button>
  <button>🙏</button>
  <p data-pray-after="10" hidden>ありがとうございます！</p>
  <p data-pray-after="50" hidden>
    <a href="https://example.com/support">そんなに押してくれるなら…☕</a>
    <button data-pray-close aria-label="閉じる">×</button>
  </p>
</pray-button>
```

`data-pray-close` で閉じると、そのブラウザでは30日間出しません（`localStorage` に閉じた日時だけを保存します）。

## 数える

自分のサイトの `/pray` にカウンターを置き、`api="/pray"` と書きます。同じドメインに置けば、タグを別のサイトにコピーされても、そのサイトの `/pray` を見に行くだけです。

### Cloudflare Workers で動かす

自分のドメインが Cloudflare にある場合の手順です。

1. [`server/wrangler.jsonc`](server/wrangler.jsonc) の `example.com` を自分のドメインに、`KEYS` を使う key に書き換える
2. `server/` で次を実行する。`d1 create` で出た ID は `database_id` に書く

   ```sh
   npx wrangler d1 create pray
   npx wrangler d1 execute pray --remote --file schema.sql
   npx wrangler deploy
   ```

### それ以外で動かす

API は2つだけです。[SPEC.md](SPEC.md) を LLM に渡して、好きな言語で書かせてください。できたらテストで確認できます。

```sh
API=http://localhost:8787/pray KEY=test node --test test/server.test.mjs
```

### 知っておいてほしいこと

- 何回でも押せて登録もないので、**数は厳密ではありません**。スクリプトで水増しできます
- 付属のサーバーは、1つの IP から1分に60回までに制限しています。大量アクセスで Worker の無料枠や料金を使われるのが心配なら、Cloudflare の WAF で `/pray` にレート制限を足すと、Worker に届く前に止められます
- 付属のサーバーは IP アドレスを保存しません

## 開発

```sh
cd demo
npx wrangler d1 execute pray --local --file ../server/schema.sql
npx wrangler dev
```

`server/` は自分で立てる人向けの見本、`demo/` は pray.szn.jp の設定です。どちらも同じ `server/worker.js` を使います。

## ライセンス

[MIT](LICENSE)
