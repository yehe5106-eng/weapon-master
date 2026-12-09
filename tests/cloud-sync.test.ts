import assert from 'node:assert/strict'
import { describe, it, beforeEach, afterEach } from 'node:test'
import { onRequestGet as saveGet, onRequestPut as savePut } from '../functions/api/save.ts'
import { onRequestGet as archivesGet, onRequestPut as archivesPut } from '../functions/api/archives.ts'
import { flushCloudSave, loadGame, saveChange, syncFromCloud } from '../src/save.ts'

function createMemoryStorage(): Storage {
  const map = new Map<string, string>()
  return {
    get length() { return map.size },
    clear() { map.clear() },
    getItem(key: string) { return map.has(key) ? map.get(key)! : null },
    key(index: number) { return Array.from(map.keys())[index] ?? null },
    removeItem(key: string) { map.delete(key) },
    setItem(key: string, value: string) { map.set(key, String(value)) },
  }
}

function createMemoryKV() {
  const store = new Map<string, string>()
  return {
    store,
    async get(key: string) { return store.has(key) ? store.get(key)! : null },
    async put(key: string, value: string) { store.set(key, value) },
  }
}

describe('Cloudflare KV Functions', () => {
  it('reads empty slot, writes save, enforces revision conflict, and allows force overwrite', async () => {
    const kv = createMemoryKV()
    const env = { FORGE_KV: kv }

    const emptyRes = await saveGet({ request: new Request('https://example.pages.dev/api/save'), env })
    assert.equal(emptyRes.status, 200)
    assert.deepEqual(await emptyRes.json(), { exists: false, raw: null })

    const raw1 = JSON.stringify({ version: 8, revision: 2, coins: 35 })
    const put1 = await savePut({
      request: new Request('https://example.pages.dev/api/save', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ raw: raw1 }),
      }),
      env,
    })
    assert.equal(put1.status, 200)

    const read1 = await saveGet({ request: new Request('https://example.pages.dev/api/save'), env })
    const body1 = await read1.json() as { exists: boolean; raw: string }
    assert.equal(body1.exists, true)
    assert.equal(body1.raw, raw1)

    // Lower revision without force -> 409 conflict
    const rawOld = JSON.stringify({ version: 8, revision: 1, coins: 10 })
    const putConflict = await savePut({
      request: new Request('https://example.pages.dev/api/save', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ raw: rawOld }),
      }),
      env,
    })
    assert.equal(putConflict.status, 409)

    // Lower revision with force: true -> succeeds (used for admin restore)
    const putForce = await savePut({
      request: new Request('https://example.pages.dev/api/save', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ raw: rawOld, force: true }),
      }),
      env,
    })
    assert.equal(putForce.status, 200)
  })

  it('stores and retrieves archive list and rejects arrays over 20 items', async () => {
    const kv = createMemoryKV()
    const env = { FORGE_KV: kv }

    const tooMany = Array.from({ length: 21 }, (_, i) => ({ id: `a${i}`, label: `snap ${i}` }))
    const badRes = await archivesPut({
      request: new Request('https://example.pages.dev/api/archives', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ archives: tooMany }),
      }),
      env,
    })
    assert.equal(badRes.status, 400)

    const list = Array.from({ length: 20 }, (_, i) => ({ id: `a${i}`, label: `snap ${i}` }))
    const putRes = await archivesPut({
      request: new Request('https://example.pages.dev/api/archives', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ archives: list }),
      }),
      env,
    })
    assert.equal(putRes.status, 200)

    const getRes = await archivesGet({ request: new Request('https://example.pages.dev/api/archives'), env })
    const body = await getRes.json() as { archives: unknown[] }
    assert.equal(body.archives.length, 20)
  })
})

describe('Client Cloud Sync', () => {
  const origWindow = globalThis.window
  const origFetch = globalThis.fetch
  const origStorage = globalThis.localStorage
  const origNavigator = globalThis.navigator

  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', { value: createMemoryStorage(), configurable: true, writable: true })
    Object.defineProperty(globalThis, 'navigator', {
      value: { locks: { request: async (_name: string, fn: () => unknown) => fn() } },
      configurable: true,
      writable: true,
    })
    Object.defineProperty(globalThis, 'window', {
      value: { location: { protocol: 'https:' } },
      configurable: true,
      writable: true,
    })
  })

  afterEach(() => {
    Object.defineProperty(globalThis, 'window', { value: origWindow, configurable: true, writable: true })
    Object.defineProperty(globalThis, 'fetch', { value: origFetch, configurable: true, writable: true })
    Object.defineProperty(globalThis, 'localStorage', { value: origStorage, configurable: true, writable: true })
    Object.defineProperty(globalThis, 'navigator', { value: origNavigator, configurable: true, writable: true })
  })

  it('seeds empty cloud, syncs mutations, and pulls newer cloud save across devices', async () => {
    const kv = createMemoryKV()
    const env = { FORGE_KV: kv }

    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? `https://example.pages.dev/${input.replace(/^\.\//, '')}` : String(input)
      const req = new Request(url, init)
      if (req.method === 'PUT') return savePut({ request: req, env })
      return saveGet({ request: req, env })
    }) as typeof fetch

    const initial = await loadGame()
    assert.equal(initial.coins, 20)

    // First sync seeds empty cloud
    const seedRes = await syncFromCloud()
    assert.equal(seedRes.available, true)
    assert.equal(seedRes.changed, false)
    assert.ok(kv.store.has('save:main'))

    // Mutate locally and flush to cloud
    const mutated = await saveChange(initial.revision, draft => { draft.coins = 88 })
    assert.equal(mutated.applied, true)
    await flushCloudSave()

    // Simulate a second device (fresh localStorage) pulling from cloud
    Object.defineProperty(globalThis, 'localStorage', { value: createMemoryStorage(), configurable: true, writable: true })
    const pulled = await syncFromCloud()
    assert.equal(pulled.available, true)
    assert.equal(pulled.changed, true)
    assert.equal(pulled.game?.coins, 88)
  })

  it('falls back gracefully when /api/save returns 404', async () => {
    globalThis.fetch = (async () => new Response('Not Found', { status: 404 })) as typeof fetch
    const res = await syncFromCloud()
    assert.equal(res.available, false)
    assert.equal(res.changed, false)
  })
})
