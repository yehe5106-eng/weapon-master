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

function slotKey(url: URL) {
  const raw = url.searchParams.get('slot') || 'main'
  const safe = /^[a-zA-Z0-9_-]{1,32}$/.test(raw) ? raw : 'main'
  return `save:${safe}`
}

function readRevision(raw: string | null): number | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as { revision?: unknown }
    return typeof parsed.revision === 'number' && Number.isSafeInteger(parsed.revision) ? parsed.revision : null
  } catch {
    return null
  }
}

export async function onRequestGet(context: PagesContext) {
  const kv = context.env.FORGE_KV
  if (!kv) return json({ error: 'FORGE_KV binding missing' }, 503)
  const key = slotKey(new URL(context.request.url))
  const raw = await kv.get(key)
  if (raw === null) return json({ exists: false, raw: null })
  return json({ exists: true, raw })
}

export async function onRequestPut(context: PagesContext) {
  const kv = context.env.FORGE_KV
  if (!kv) return json({ error: 'FORGE_KV binding missing' }, 503)
  const key = slotKey(new URL(context.request.url))
  let body: { raw?: unknown; force?: unknown }
  try {
    body = await context.request.json()
  } catch {
    return json({ error: 'Invalid JSON body' }, 400)
  }
  if (typeof body.raw !== 'string' || body.raw.length === 0 || body.raw.length > 512_000) {
    return json({ error: 'Invalid save payload' }, 400)
  }
  const incomingRev = readRevision(body.raw)
  if (incomingRev === null) {
    return json({ error: 'Save payload missing revision' }, 400)
  }
  const force = body.force === true
  if (!force) {
    const current = await kv.get(key)
    const currentRev = readRevision(current)
    if (currentRev !== null && currentRev > incomingRev) {
      return json({ conflict: true, raw: current }, 409)
    }
  }
  await kv.put(key, body.raw)
  return json({ ok: true, revision: incomingRev })
}
