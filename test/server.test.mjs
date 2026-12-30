// SPEC.md どおりに動くかの確認。どの言語で書いたサーバーにも使える。
//   node --test test/server.test.mjs
//   API=http://localhost:8787/pray KEY=test ORIGIN=http://localhost:8787 （省略時の値）
// KEY の数が実際に増えるので、本番ではテスト用の key を使うこと。
import assert from 'node:assert/strict'
import { test } from 'node:test'

const API = process.env.API || 'http://localhost:8787/pray'
const KEY = process.env.KEY || 'test'
const ORIGIN = process.env.ORIGIN || new URL(API).origin

const get = (key, headers = {}) => fetch(`${API}?${new URLSearchParams({ key, _: Math.random() })}`, { headers })
const post = (body, headers = { origin: ORIGIN }) =>
  fetch(API, { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), headers })
const count = async (response) => {
  assert.equal(response.status, 200)
  const body = await response.json()
  assert.deepEqual(Object.keys(body), ['count'])
  assert.ok(Number.isSafeInteger(body.count) && body.count >= 0)
  return body.count
}

test('足した分だけ増え、返事に新しい数が入る', async () => {
  const before = await count(await get(KEY))
  assert.equal(await count(await post({ key: KEY, n: 3 })), before + 3)
  assert.equal(await count(await get(KEY)), before + 3)
})

test('同時に送っても取りこぼさない', async () => {
  const before = await count(await get(KEY))
  await Promise.all(Array.from({ length: 10 }, () => post({ key: KEY, n: 2 }).then(count)))
  assert.equal(await count(await get(KEY)), before + 20)
})

test('おかしな n は 400 で、数は変わらない', async () => {
  const before = await count(await get(KEY))
  for (const n of [0, -1, 1.5, 101, '5', null, undefined, [1], true]) {
    assert.equal((await post({ key: KEY, n })).status, 400, `n = ${JSON.stringify(n)}`)
  }
  for (const body of ['not json', 'null', '[]']) assert.equal((await post(body)).status, 400, body)
  assert.equal(await count(await get(KEY)), before)
})

test('登録していない key は 404', async () => {
  for (const key of ['no-such-key', "' OR 1=1 --", '__proto__', '']) {
    assert.equal((await get(key)).status, 404, key)
    assert.equal((await post({ key, n: 1 })).status, 404, key)
  }
  assert.equal((await post({ key: [KEY], n: 1 })).status, 404)
})

test('許可していないサイトからは足せず、読めない', async () => {
  assert.equal((await post({ key: KEY, n: 1 }, { origin: 'https://evil.example' })).status, 403)
  assert.equal((await post({ key: KEY, n: 1 }, {})).status, 403)
  assert.equal((await get(KEY, { origin: 'https://evil.example' })).headers.get('access-control-allow-origin'), null)
  assert.equal((await get(KEY, { origin: ORIGIN })).headers.get('access-control-allow-origin'), ORIGIN)
})

test('大きすぎる本文は 413、ほかのメソッドは 405', async () => {
  assert.equal((await post({ key: KEY, n: 1, x: 'a'.repeat(2000) })).status, 413)
  for (const method of ['PUT', 'DELETE']) assert.equal((await fetch(API, { method })).status, 405)
})
