// Client-side Cloudflare Pages KV sync with coalesced writes and graceful local fallback.

let cloudAvailable: boolean | null = null
let pendingRaw: string | null = null
let pendingForce = false
let flushTimer: ReturnType<typeof setTimeout> | undefined
let inFlight: Promise<boolean> = Promise.resolve(true)

function canUseCloud() {
  return typeof window !== 'undefined' && typeof fetch === 'function' && window.location.protocol.startsWith('http')
}

async function fetchWithTimeout(input: string, init?: RequestInit, timeoutMs = 4500) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(input, { ...init, signal: controller.signal, cache: 'no-store' })
  } finally {
    clearTimeout(timer)
  }
}

export function isCloudConnected() {
  return cloudAvailable === true
}

export async function pullCloudSave(): Promise<{ available: boolean; raw: string | null }> {
  if (!canUseCloud()) return { available: false, raw: null }
  try {
    const res = await fetchWithTimeout('./api/save')
    if (!res.ok) {
      cloudAvailable = false
      return { available: false, raw: null }
    }
    const contentType = res.headers.get('content-type') ?? ''
    if (!contentType.includes('application/json')) {
      cloudAvailable = false
      return { available: false, raw: null }
    }
    const data = await res.json() as { exists?: boolean; raw?: unknown }
    cloudAvailable = true
    return { available: true, raw: data.exists && typeof data.raw === 'string' ? data.raw : null }
  } catch {
    cloudAvailable = false
    return { available: false, raw: null }
  }
}

async function sendSave(raw: string, force: boolean, keepalive = false): Promise<boolean> {
  if (!canUseCloud() || cloudAvailable === false) return false
  try {
    const res = await fetchWithTimeout('./api/save', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ raw, force }),
      keepalive,
    })
    if (res.status === 409) {
      cloudAvailable = true
      return false
    }
    if (!res.ok) {
      if (res.status === 404 || res.status === 405 || res.status === 503) cloudAvailable = false
      return false
    }
    cloudAvailable = true
    return true
  } catch {
    return false
  }
}

export function queueCloudSave(raw: string, immediate = false, force = false): Promise<boolean> {
  if (!canUseCloud() || cloudAvailable === false) return Promise.resolve(false)
  pendingRaw = raw
  pendingForce = pendingForce || force
  if (flushTimer !== undefined) {
    clearTimeout(flushTimer)
    flushTimer = undefined
  }
  if (immediate) return flushCloudSave()
  flushTimer = setTimeout(() => {
    flushTimer = undefined
    void flushCloudSave()
  }, 750)
  return Promise.resolve(true)
}

export function flushCloudSave(keepalive = false): Promise<boolean> {
  if (flushTimer !== undefined) {
    clearTimeout(flushTimer)
    flushTimer = undefined
  }
  if (pendingRaw === null) return inFlight
  const raw = pendingRaw
  const force = pendingForce
  pendingRaw = null
  pendingForce = false
  inFlight = inFlight.then(() => sendSave(raw, force, keepalive))
  return inFlight
}

export async function pullCloudArchives(): Promise<{ available: boolean; archives: unknown[] }> {
  if (!canUseCloud()) return { available: false, archives: [] }
  try {
    const res = await fetchWithTimeout('./api/archives')
    if (!res.ok) return { available: false, archives: [] }
    const contentType = res.headers.get('content-type') ?? ''
    if (!contentType.includes('application/json')) return { available: false, archives: [] }
    const data = await res.json() as { archives?: unknown }
    return { available: true, archives: Array.isArray(data.archives) ? data.archives : [] }
  } catch {
    return { available: false, archives: [] }
  }
}

export async function pushCloudArchives(archives: unknown[]): Promise<boolean> {
  if (!canUseCloud() || cloudAvailable === false) return false
  try {
    const res = await fetchWithTimeout('./api/archives', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ archives }),
    })
    return res.ok
  } catch {
    return false
  }
}
