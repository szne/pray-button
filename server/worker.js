// pray-button のカウンター（Cloudflare Workers + D1）。仕様は ../SPEC.md
const MAX_PER_POST = 100
const MAX_BODY_BYTES = 512

const split = (text) => (text || '').split(/[\s,]+/).filter(Boolean)

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname !== '/pray') return env.ASSETS ? env.ASSETS.fetch(request) : reply(404, { error: 'not found' })

    // 同じドメインと、ORIGINS に書いたサイトだけを通す
    const origin = request.headers.get('origin')
    const allowed = origin === url.origin || split(env.ORIGINS).includes(origin)
    const headers = { vary: 'Origin' }
    if (allowed) headers['access-control-allow-origin'] = origin

    try {
      if (request.method === 'GET') {
        const key = url.searchParams.get('key')
        if (!split(env.KEYS).includes(key)) return reply(404, { error: 'unknown key' }, headers)
        if (await limited(request, env)) return reply(429, { error: 'too many requests' }, headers)

        const row = await env.DB.prepare('SELECT count FROM counts WHERE key = ?').bind(key).first()
        return reply(200, { count: row?.count ?? 0 }, headers)
      }

      if (request.method === 'POST') {
        if (!allowed) return reply(403, { error: 'origin not allowed' }, headers)
        const length = Number(request.headers.get('content-length'))
        if (!(length > 0 && length <= MAX_BODY_BYTES)) return reply(413, { error: 'invalid body size' }, headers)
        if (await limited(request, env)) return reply(429, { error: 'too many requests' }, headers)

        const body = await request.json().catch(() => null)
        const { key, n } = body ?? {}
        if (!Number.isInteger(n) || n < 1 || n > MAX_PER_POST) return reply(400, { error: 'invalid n' }, headers)
        if (!split(env.KEYS).includes(key)) return reply(404, { error: 'unknown key' }, headers)

        const row = await env.DB.prepare(
          'INSERT INTO counts (key, count) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET count = count + excluded.count RETURNING count',
        )
          .bind(key, n)
          .first()
        return reply(200, { count: row.count }, headers)
      }

      return reply(405, { error: 'method not allowed' }, { ...headers, allow: 'GET, POST' })
    } catch (error) {
      console.error(error) // 詳しい内容はログだけに残し、外には出さない
      return reply(500, { error: 'server error' }, headers)
    }
  },
}

// IP アドレスは回数の判定に使うだけで、保存しない
async function limited(request, env) {
  if (!env.LIMITER) return false
  const { success } = await env.LIMITER.limit({ key: request.headers.get('cf-connecting-ip') || 'unknown' })
  return !success
}

function reply(status, body, headers = {}) {
  return Response.json(body, {
    status,
    headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers },
  })
}
