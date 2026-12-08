import { chapters, weaponIds, isWeaponId, type WeaponId } from './catalog.ts'
import { hammerBands, hit, maxPower, newSword, strikeCount, type LoggedStrike, type Sword } from './forge.ts'

const KEY = 'weapon-master.forge.v1'
const welcomeCoins = 20
type Finished = Pick<Sword, 'score' | 'strikes'>
type RecordEntry = { count: number; last: Finished; best: Finished }
export type Game = {
  version: 4; revision: number; claimedChapters: number; keeper: WeaponId | null; selected: WeaponId; current: Sword | null
  coins: number; welcomeCoinsGranted: true
  records: Partial<Record<WeaponId, RecordEntry>>
}
export function freshGame(): Game {
  return { version: 4, revision: 0, coins: welcomeCoins, welcomeCoinsGranted: true, claimedChapters: 0, keeper: null, selected: 'qinghe', current: null, records: {} }
}
export function forgedCount(game: Game) {
  return Object.keys(game.records).length
}
export function canClaim(game: Game, chapter: number) {
  return chapter >= 0 && chapter < chapters.length && chapter === game.claimedChapters && forgedCount(game) >= chapter * 10
}
export function claimChapter(game: Game, chapter: number) {
  if (!canClaim(game, chapter)) return false
  game.claimedChapters++
  return true
}
export function designateKeeper(game: Game, id: WeaponId) {
  if (forgedCount(game) !== weaponIds.length || !game.records[id] || game.keeper === id) return false
  game.keeper = id
  return true
}
export function collectionState(game: Game, chapter: number, id: WeaponId) {
  if (game.records[id]) return '已铸成'
  if (chapter < game.claimedChapters) return '已领取待铸'
  return canClaim(game, chapter) ? '可领取' : '待解锁'
}
export function stageOf(game: Game) {
  if (game.claimedChapters === 0) return 'waiting'
  if (!game.current) return 'claimed'
  return game.current.strikes.length === game.current.cap ? 'finished' : 'forging'
}

export function startForge(game: Game, id: WeaponId) {
  if (game.coins < 1 || stageOf(game) === 'forging') return false
  if (!chapters.slice(0, game.claimedChapters).some(chapter => chapter.ids.includes(id))) return false
  game.selected = id
  game.current = newSword()
  game.coins--
  return true
}

// The final strike, last result, best result and count go into one snapshot.
export function strikeGame(game: Game, random = Math.random) {
  const sword = game.current
  if (!sword || stageOf(game) !== 'forging') throw new Error('当前没有可锻打的剑胚。')
  const strike = hit(sword, random)
  if (sword.strikes.length === sword.cap) archiveSword(game, sword)
  return strike
}

function archiveSword(game: Game, sword: Sword) {
  const last = { score: sword.score, strikes: sword.strikes }
  const previous = game.records[game.selected]
  if (previous?.count === Number.MAX_SAFE_INTEGER) throw new Error('铸造次数无法递增。')
  game.records[game.selected] = {
    count: (previous?.count ?? 0) + 1, last,
    best: previous && previous.best.score >= last.score ? previous.best : last,
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonnegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function readLog(value: unknown, finished: boolean, legacy: boolean): Finished | null {
  if (!isRecord(value) || !Array.isArray(value.strikes) || value.strikes.length > 10 || (finished && value.strikes.length < 2)) return null
  const strikes: LoggedStrike[] = []
  let score = 0
  let hasNewStrikes = false
  const oldGains = new Set<number>()
  for (const strike of value.strikes) {
    if (!isRecord(strike)) return null
    const { gain, total } = strike
    if (typeof gain !== 'number' || total !== score + gain || total > maxPower) return null
    if (Object.hasOwn(strike, 'kind')) {
      const band = hammerBands.find(band => band.name === strike.kind)
      const { rolled } = strike
      if (legacy || !band || !isNonnegativeInteger(rolled) || rolled < band.min || rolled > band.max) return null
      if (gain !== Math.min(rolled, maxPower - score)) return null
      strikes.push({ kind: band.name, rolled, gain, total })
      hasNewStrikes = true
    } else {
      const { perfect } = strike
      if (hasNewStrikes || typeof perfect !== 'boolean' || !Number.isInteger(gain) || gain < 5 || gain > 20 || oldGains.has(gain)) return null
      oldGains.add(gain)
      // Discard unknown fields such as rolled, which the UI renders for new strikes.
      strikes.push({ perfect, gain, total })
    }
    score = total
  }
  if (hasNewStrikes && (strikes.length > strikeCount || (finished && strikes.length !== strikeCount))) return null
  return value.score === score ? { score, strikes } : null
}

function decodeGame(raw: string) {
  const invalid = new Error('无法识别本地存档。')
  const value: unknown = JSON.parse(raw)
  if (!isRecord(value)) throw invalid
  const { version, revision, selected } = value
  if (version !== 1 && version !== 2 && version !== 3 && version !== 4) throw invalid
  if (version === 1 && typeof value.claimed !== 'boolean') throw invalid
  const claimedChapters = version === 1 ? Number(value.claimed) : value.claimedChapters
  const keeper = version === 1 ? null : value.keeper
  const coins = version === 4 ? value.coins : welcomeCoins
  if (!isNonnegativeInteger(revision) || !isNonnegativeInteger(claimedChapters) || claimedChapters > chapters.length || !isWeaponId(selected) || !isRecord(value.records)) throw invalid
  if (keeper !== null && !isWeaponId(keeper)) throw invalid
  if (!isNonnegativeInteger(coins) || (version === 4 && value.welcomeCoinsGranted !== true)) throw invalid
  const legacy = version === 1 || version === 2
  const owned = new Set(chapters.slice(0, claimedChapters).flatMap(chapter => chapter.ids))
  if (claimedChapters > 0 && !owned.has(selected)) throw invalid
  const records: Game['records'] = {}
  for (const [id, entry] of Object.entries(value.records)) {
    if (!isWeaponId(id) || !owned.has(id) || !isRecord(entry) || !isNonnegativeInteger(entry.count) || entry.count < 1) throw invalid
    const last = readLog(entry.last, true, legacy), best = readLog(entry.best, true, legacy)
    if (!last || !best || best.score < last.score) throw invalid
    records[id] = { count: entry.count, last, best }
  }
  // Every earlier chapter must have been completed before the next batch was claimed.
  if (chapters.slice(0, Math.max(0, claimedChapters - 1)).some(chapter => chapter.ids.some(id => !records[id]))) throw invalid
  const game: Game = { version: 4, revision, claimedChapters, keeper, selected, current: null, coins, welcomeCoinsGranted: true, records }
  if (keeper !== null && (!records[keeper] || forgedCount(game) !== weaponIds.length)) throw invalid
  if (value.current === null) return { game, migrated: version !== 4 }
  if (!claimedChapters || !isRecord(value.current)) throw invalid
  const log = readLog(value.current, false, legacy)
  const { cap } = value.current
  if (!log || !isNonnegativeInteger(cap) || cap < 2 || cap > 10 || log.strikes.length > cap) throw invalid
  const sword: Sword = { cap, score: log.score, strikes: log.strikes }
  game.current = sword
  if (stageOf(game) === 'finished' && records[selected]?.last.score !== sword.score) throw invalid
  if (legacy) {
    const { pool } = value.current
    if (!Array.isArray(pool) || pool.length + sword.strikes.length !== 16) throw invalid
    const values = [...pool, ...sword.strikes.map(strike => strike.gain)]
    if (new Set(values).size !== 16 || !values.every(n => Number.isInteger(n) && n >= 5 && n <= 20)) throw invalid
    if (sword.strikes.length < sword.cap) {
      // Keep every earned hit, including old unfinished runs already past six.
      sword.cap = Math.max(strikeCount, sword.strikes.length)
      if (sword.strikes.length === sword.cap) archiveSword(game, sword)
    }
  } else if (sword.cap !== strikeCount && (sword.strikes.length !== sword.cap || sword.strikes.some(s => 'kind' in s))) throw invalid
  return { game, migrated: version !== 4 }
}

// Called under the same lock as deductions, including first visit and migration.
function readGame(persist = true, initialBackup?: string): Game {
  const raw = localStorage.getItem(KEY)
  if (raw === null) {
    const game = initialBackup === undefined ? freshGame() : parseGameBackup(initialBackup)
    game.revision = 0
    if (persist) localStorage.setItem(KEY, JSON.stringify(game))
    return game
  }
  const { game, migrated } = decodeGame(raw)
  if (persist && migrated) localStorage.setItem(KEY, JSON.stringify(game))
  return game
}
function withSaveLock<T>(operation: () => T): Promise<T> {
  if (navigator.locks) return navigator.locks.request(KEY, operation)
  // An exclusive IndexedDB transaction also serializes tabs on origins without Web Locks.
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(KEY, 1)
    open.onupgradeneeded = () => open.result.createObjectStore('lock')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      const tx = db.transaction('lock', 'readwrite')
      tx.oncomplete = () => db.close()
      tx.onabort = () => { db.close(); reject(tx.error) }
      tx.objectStore('lock').get(KEY).onsuccess = () => {
        try { resolve(operation()) } catch (error) { reject(error) }
      }
    }
  })
}
export function loadGame(initialBackup?: string) {
  return withSaveLock(() => readGame(true, initialBackup))
}
export function parseGameBackup(backup: string): Game {
  try { return decodeGame(backup).game }
  catch { throw new Error('无法识别存档备份。') }
}
export function exportGame() {
  return withSaveLock(() => JSON.stringify(readGame(false)))
}
export async function importGame(revision: number, backup: string) {
  const imported = parseGameBackup(backup)
  return withSaveLock(() => {
    const game = readGame(false)
    if (game.revision !== revision) return { game, applied: false }
    return commitGame(imported, revision)
  })
}
export function isGameStorageEvent(event: StorageEvent) {
  return event.storageArea === localStorage && (event.key === KEY || event.key === null)
}
function commitGame(game: Game, revision: number) {
  if (revision === Number.MAX_SAFE_INTEGER) throw new Error('存档版本无法递增。')
  game.revision = revision + 1
  localStorage.setItem(KEY, JSON.stringify(game))
  return { game, applied: true }
}
export async function saveChange(revision: number, change: (draft: Game) => boolean | void) {
  return withSaveLock(() => {
    const game = readGame()
    if (game.revision !== revision) return { game, applied: false }
    if (change(game) === false) return { game, applied: false }
    return commitGame(game, revision)
  })
}
