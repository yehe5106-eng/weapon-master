interface KVNamespaceLike {
  get(key: string): Promise<string | null>
  put(key: string, value: string): Promise<void>
}

interface PagesContext {
  request: Request
  env: { FORGE_KV?: KVNamespaceLike }
}

const headers = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0',
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers })
}

function archivesKey(url: URL) {
  const raw = url.searchParams.get('slot') || 'main'
  const safe = /^[a-zA-Z0-9_-]{1,32}$/.test(raw) ? raw : 'main'
  return `archives:${safe}`
}

export async function onRequestGet(context: PagesContext) {
  const kv = context.env.FORGE_KV
  if (!kv) return json({ error: 'FORGE_KV binding missing' }, 503)
  const key = archivesKey(new URL(context.request.url))
  const raw = await kv.get(key)
  if (!raw) return json({ archives: [] })
  try {
    const parsed = JSON.parse(raw)
    return json({ archives: Array.isArray(parsed) ? parsed : [] })
  } catch {
    return json({ archives: [] })
  }
}

export async function onRequestPut(context: PagesContext) {
  const kv = context.env.FORGE_KV
  if (!kv) return json({ error: 'FORGE_KV binding missing' }, 503)
  const key = archivesKey(new URL(context.request.url))
  let body: { archives?: unknown }
  try {
    body = await context.request.json()
  } catch {
    return json({ error: 'Invalid JSON body' }, 400)
  }
  if (!Array.isArray(body.archives) || body.archives.length > 20) {
    return json({ error: 'Invalid archives array' }, 400)
  }
  const serialized = JSON.stringify(body.archives)
  if (serialized.length > 1_500_000) {
    return json({ error: 'Archives payload too large' }, 413)
  }
  await kv.put(key, serialized)
  return json({ ok: true, count: body.archives.length })
}
