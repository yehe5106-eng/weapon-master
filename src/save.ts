import { chapters, weaponIds, isWeaponId, type WeaponId } from './catalog.ts'
import { armSwordFire, rewindSword, hammerBands, hammers, hit, isHammerId, maxPower, newSword, strikeCount, strikeNotes, type FireChoice, type HammerId, type LoggedStrike, type Sword } from './forge.ts'
import { createCommissions, readCommissions, smeltCurrentSword, smeltYield, type Commission } from './commissions.ts'
import { packChronicles, readChronicles, readChronicleEntry, type ChronicleEntry, type Chronicles } from './chronicles.ts'
import { isDateKey, readDaily, type DailyState } from './daily.ts'
import { dailyCoinLimit, dailyRunLimit, freshMinigames, stageCount, type Minigames } from './minigames/wages.ts'
import { flushCloudSave, isCloudConnected, pullCloudSave, queueCloudSave } from './cloud-sync.ts'

export { flushCloudSave, isCloudConnected }

const KEY = 'weapon-master.forge.v1'
const welcomeCoins = 20
export type Finished = Pick<Sword, 'score' | 'strikes'> & { hammer?: HammerId; forgeNumber?: number }
type RecordEntry = { count: number; last: Finished; best: Finished }
type MilestoneBounty = { coins: number; labels: string[] }
const milestones = [
  { score: 0, coins: 2, label: '首铸开谱' },
  { score: 70, coins: 3, label: '首晋名器' },
  { score: 130, coins: 8, label: '首登天铸' },
]
export type Game = {
  version: 8; revision: number; claimedChapters: number; keeper: WeaponId | null; selected: WeaponId; current: Sword | null
  unlockedHammers: HammerId[]; equippedHammer: HammerId
  coins: number; welcomeCoinsGranted: true; embers: number; currentSettled: boolean
  lastMilestoneBounty: MilestoneBounty | null; commissions: Commission[]
  chronicles: Chronicles; lastChronicle: (ChronicleEntry & { weaponId: WeaponId }) | null
  daily: DailyState | null; lastDailyRewardDate: string | null
  minigames: Minigames
  records: Partial<Record<WeaponId, RecordEntry>>
}
export function freshGame(): Game {
  return {
    version: 8, revision: 0, coins: welcomeCoins, welcomeCoinsGranted: true, claimedChapters: 0,
    keeper: null, selected: 'qinghe', current: null, records: {}, embers: 0, currentSettled: false,
    chronicles: {}, lastChronicle: null, daily: null, lastDailyRewardDate: null,
    minigames: freshMinigames(),
    lastMilestoneBounty: null, commissions: [], unlockedHammers: ['iron'], equippedHammer: 'iron',
  }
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
  if (game.claimedChapters === 1) game.commissions = createCommissions(game)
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

export function equipHammer(game: Game, id: HammerId) {
  if (stageOf(game) === 'forging' || game.equippedHammer === id) return false
  if (!game.unlockedHammers.includes(id)) {
    const price = hammers[id].price
    if (game.coins < price) return false
    game.coins -= price
    game.unlockedHammers.push(id)
  }
  game.equippedHammer = id
  return true
}

export function armFire(game: Game, choice: FireChoice | null) {
  return stageOf(game) === 'forging' && !!game.current && armSwordFire(game.current, choice)
}

export function rewindStrike(game: Game) {
  return stageOf(game) === 'forging' && !!game.current && rewindSword(game.current)
}

function canEquip(game: Game, id: WeaponId) {
  return stageOf(game) !== 'forging' && chapters.slice(0, game.claimedChapters).some(chapter => chapter.ids.includes(id))
}
function changeSword(game: Game, id: WeaponId, current: Sword | null) {
  smeltCurrentSword(game)
  game.selected = id
  game.current = current
  game.currentSettled = false
  game.lastMilestoneBounty = null
  game.lastChronicle = null
}
export function selectWeapon(game: Game, id: WeaponId) {
  if (game.selected === id || !canEquip(game, id)) return false
  changeSword(game, id, null)
  return true
}
export function startForge(game: Game, id: WeaponId) {
  if (!canEquip(game, id)) return false
  if (game.coins < 1 && (!game.current || game.currentSettled || smeltYield(game.current.score, game.embers).coins < 1)) return false
  changeSword(game, id, newSword(game.equippedHammer))
  game.coins--
  return true
}

// The final strike, last result, best result and count go into one snapshot.
export function strikeGame(game: Game, random = Math.random) {
  const sword = game.current
  if (!sword || stageOf(game) !== 'forging') throw new Error('当前没有可锻打的剑胚。')
  const strike = hit(sword, random, game.selected)
  if (sword.strikes.length === sword.cap) archiveSword(game, sword, sword.hammer)
  return strike
}

function milestoneBounty(score: number, previousBest = -1): MilestoneBounty | null {
  const earned = milestones.filter(item => previousBest < item.score && score >= item.score)
  return earned.length ? { coins: earned.reduce((sum, item) => sum + item.coins, 0), labels: earned.map(item => item.label) } : null
}

function archiveSword(game: Game, sword: Sword, hammer: HammerId | undefined) {
  const previous = game.records[game.selected]
  if (previous?.count === Number.MAX_SAFE_INTEGER) throw new Error('铸造次数无法递增。')
  const forgeNumber = (previous?.count ?? 0) + 1
  const last: Finished = { score: sword.score, strikes: sword.strikes, ...(hammer && { hammer }), forgeNumber }
  game.lastMilestoneBounty = milestoneBounty(sword.score, previous?.best.score)
  game.coins += game.lastMilestoneBounty?.coins ?? 0
  game.records[game.selected] = {
    count: forgeNumber, last,
    best: previous && previous.best.score >= last.score ? previous.best : last,
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonnegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function isStageList(value: unknown): value is number[] {
  return Array.isArray(value) && value.length <= stageCount && new Set(value).size === value.length &&
    value.every(stage => isNonnegativeInteger(stage) && stage >= 1 && stage <= stageCount)
}

function readMinigames(value: unknown): Minigames | null {
  if (!isRecord(value)) return null
  const {dateKey, rewardedRuns, rewardedCoins, best, clearedStages, threeStarStages} = value
  if (!isDateKey(dateKey) || !isNonnegativeInteger(rewardedRuns) || rewardedRuns > dailyRunLimit ||
    !isNonnegativeInteger(rewardedCoins) || rewardedCoins > dailyCoinLimit ||
    rewardedCoins < rewardedRuns || rewardedCoins > 3 * rewardedRuns ||
    !isRecord(best) || !isNonnegativeInteger(best.match3) || !isNonnegativeInteger(best.vortex) ||
    !isStageList(clearedStages) || !isStageList(threeStarStages) || threeStarStages.some(stage => !clearedStages.includes(stage))) return null
  return {dateKey, rewardedRuns, rewardedCoins, best: {match3: best.match3, vortex: best.vortex}, clearedStages, threeStarStages}
}

function readLog(value: unknown, finished: boolean, version: number): Finished | null {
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
      if (version < 3 || !band || !isNonnegativeInteger(rolled) || rolled < band.min || rolled > band.max) return null
      const bonus = version >= 6 ? strike.bonus : undefined
      const notes = version >= 6 ? strike.notes : undefined
      if (bonus !== undefined && (typeof bonus !== 'number' || !Number.isInteger(bonus) || bonus < -4 || bonus > 15)) return null
      if (notes !== undefined && (!Array.isArray(notes) || !notes.every(note => strikeNotes.includes(note)))) return null
      if (gain !== Math.min(Math.max(1, rolled + (bonus ?? 0)), maxPower - score)) return null
      strikes.push({ kind: band.name, rolled, gain, total, ...(bonus !== undefined && {bonus}), ...(notes !== undefined && {notes}) })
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
  if (value.score !== score) return null
  const result: Finished = { score, strikes }
  if (finished && version >= 7) {
    if (value.hammer !== undefined) {
      if (!isHammerId(value.hammer)) return null
      result.hammer = value.hammer
    }
    if (value.forgeNumber !== undefined) {
      if (!isNonnegativeInteger(value.forgeNumber) || value.forgeNumber < 1) return null
      result.forgeNumber = value.forgeNumber
    }
  }
  return result
}

function readSword(value: unknown, version: number): Sword | null {
  if (!isRecord(value)) return null
  const log = readLog(value, false, version)
  const { cap } = value
  if (!log || !isNonnegativeInteger(cap) || cap < 2 || cap > 10 || log.strikes.length > cap) return null
  const sword = { ...newSword(), cap, score: log.score, strikes: log.strikes }
  if (version >= 6) {
    const { hammer, fireUsed, armedFire, rewindUsed } = value
    if (!isHammerId(hammer) || typeof fireUsed !== 'boolean' || typeof rewindUsed !== 'boolean' ||
      (rewindUsed && hammer !== 'echo') || (armedFire !== null && armedFire !== 'surge' && armedFire !== 'quench')) return null
    if (armedFire !== null && (fireUsed || !log.strikes.length || log.strikes.length === cap)) return null
    Object.assign(sword, { hammer, fireUsed, armedFire, rewindUsed })
    if (rewindUsed && value.rewoundMingqi === true) sword.rewoundMingqi = true
  }
  return sword
}

function decodeGame(raw: string) {
  const invalid = new Error('无法识别本地存档。')
  const value: unknown = JSON.parse(raw)
  if (!isRecord(value)) throw invalid
  const { version, revision, selected } = value
  if (!isNonnegativeInteger(version) || version < 1 || version > 8) throw invalid
  if (version === 1 && typeof value.claimed !== 'boolean') throw invalid
  const claimedChapters = version === 1 ? Number(value.claimed) : value.claimedChapters
  const keeper = version === 1 ? null : value.keeper
  const coins = version >= 4 ? value.coins : welcomeCoins
  if (!isNonnegativeInteger(revision) || !isNonnegativeInteger(claimedChapters) || claimedChapters > chapters.length || !isWeaponId(selected) || !isRecord(value.records)) throw invalid
  if (keeper !== null && !isWeaponId(keeper)) throw invalid
  if (!isNonnegativeInteger(coins) || (version >= 4 && value.welcomeCoinsGranted !== true)) throw invalid
  const legacy = version === 1 || version === 2
  const owned = new Set(chapters.slice(0, claimedChapters).flatMap(chapter => chapter.ids))
  if (claimedChapters > 0 && !owned.has(selected)) throw invalid
  const records: Game['records'] = {}
  for (const [id, entry] of Object.entries(value.records)) {
    if (!isWeaponId(id) || !owned.has(id) || !isRecord(entry) || !isNonnegativeInteger(entry.count) || entry.count < 1) throw invalid
    const last = readLog(entry.last, true, version), best = readLog(entry.best, true, version)
    if (!last || !best || best.score < last.score) throw invalid
    records[id] = { count: entry.count, last, best }
  }
  // Every earlier chapter must have been completed before the next batch was claimed.
  if (chapters.slice(0, Math.max(0, claimedChapters - 1)).some(chapter => chapter.ids.some(id => !records[id]))) throw invalid
  const game: Game = { ...freshGame(), revision, claimedChapters, keeper, selected, coins, records }
  if (version >= 6) {
    const { unlockedHammers, equippedHammer } = value
    if (!Array.isArray(unlockedHammers) || !unlockedHammers.every(isHammerId) || !unlockedHammers.includes('iron') ||
      new Set(unlockedHammers).size !== unlockedHammers.length || !isHammerId(equippedHammer) || !unlockedHammers.includes(equippedHammer)) throw invalid
    game.unlockedHammers = unlockedHammers
    game.equippedHammer = equippedHammer
  }
  if (keeper !== null && (!records[keeper] || forgedCount(game) !== weaponIds.length)) throw invalid
  if (version < 5) {
    for (const record of Object.values(records)) game.coins += milestoneBounty(record.best.score)!.coins
    if (claimedChapters) game.commissions = createCommissions(game)
  } else {
    const { embers, currentSettled, lastMilestoneBounty } = value
    const commissions = readCommissions(value.commissions, owned)
    if (!commissions || !isNonnegativeInteger(embers) || embers > 2 || typeof currentSettled !== 'boolean') throw invalid
    game.commissions = commissions
    game.embers = embers
    if (value.current !== null) game.currentSettled = currentSettled
    if (lastMilestoneBounty !== null) {
      if (!isRecord(lastMilestoneBounty) || !Array.isArray(lastMilestoneBounty.labels)) throw invalid
      const labels = lastMilestoneBounty.labels
      const earned = milestones.filter(item => labels.includes(item.label))
      if (!earned.length || earned.length !== labels.length || lastMilestoneBounty.coins !== earned.reduce((sum, item) => sum + item.coins, 0)) throw invalid
      if (value.current !== null) game.lastMilestoneBounty = { coins: lastMilestoneBounty.coins, labels: earned.map(item => item.label) }
    }
  }
  if (value.current !== null) {
    if (!claimedChapters || !isRecord(value.current)) throw invalid
    const sword = readSword(value.current, version)
    if (!sword || !game.unlockedHammers.includes(sword.hammer)) throw invalid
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
        if (sword.strikes.length === sword.cap) archiveSword(game, sword, undefined)
      }
    } else if (sword.cap !== strikeCount && (sword.strikes.length !== sword.cap || sword.strikes.some(s => 'kind' in s))) throw invalid
  }
  if (version >= 7) {
    const chronicles = readChronicles(value.chronicles)
    if (!chronicles || Object.keys(chronicles).some(id => !isWeaponId(id) || !records[id])) throw invalid
    game.chronicles = chronicles
    if (value.lastChronicle !== null) {
      const receipt = value.lastChronicle
      if (!isRecord(receipt) || receipt.weaponId !== selected || stageOf(game) !== 'finished' || !game.currentSettled) throw invalid
      const entry = readChronicleEntry(receipt, selected)
      if (!entry) throw invalid
      game.lastChronicle = { ...entry, weaponId: selected }
    }
    if (value.daily !== null) {
      game.daily = readDaily(value.daily, sword => readSword(sword, version))
      if (!game.daily) throw invalid
    }
    if (value.lastDailyRewardDate !== null && !isDateKey(value.lastDailyRewardDate)) throw invalid
    game.lastDailyRewardDate = value.lastDailyRewardDate
  }
  if (version >= 8) {
    const minigames = readMinigames(value.minigames)
    if (!minigames) throw invalid
    game.minigames = minigames
  }
  return { game, migrated: version !== 8 }
}

function serializeGame(game: Game) {
  return JSON.stringify({ ...game, chronicles: packChronicles(game.chronicles) })
}

// Called under the same lock as deductions, including first visit and migration.
function readGame(persist = true, initialBackup?: string): Game {
  const raw = localStorage.getItem(KEY)
  if (raw === null) {
    const game = initialBackup === undefined ? freshGame() : parseGameBackup(initialBackup)
    game.revision = 0
    if (persist) localStorage.setItem(KEY, serializeGame(game))
    return game
  }
  const { game, migrated } = decodeGame(raw)
  if (persist && migrated) localStorage.setItem(KEY, serializeGame(game))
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
  return withSaveLock(() => serializeGame(readGame(false)))
}
export async function importGame(revision: number, backup: string) {
  const imported = parseGameBackup(backup)
  const result = await withSaveLock(() => {
    const game = readGame(false)
    if (game.revision !== revision) return { game, applied: false }
    return commitGame(imported, revision, { immediate: true, force: true })
  })
  if (result.applied) await flushCloudSave()
  return result
}
export function isGameStorageEvent(event: StorageEvent) {
  return event.storageArea === localStorage && (event.key === KEY || event.key === null)
}
function commitGame(game: Game, revision: number, options?: { immediate?: boolean; force?: boolean }) {
  if (revision === Number.MAX_SAFE_INTEGER) throw new Error('存档版本无法递增。')
  game.revision = revision + 1
  const serialized = serializeGame(game)
  localStorage.setItem(KEY, serialized)
  void queueCloudSave(serialized, options?.immediate ?? false, options?.force ?? false)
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
export async function syncFromCloud(): Promise<{ available: boolean; changed: boolean; game: Game | null }> {
  await flushCloudSave()
  const remote = await pullCloudSave()
  if (!remote.available) return { available: false, changed: false, game: null }
  let cloudGame: Game | null = null
  if (remote.raw !== null) {
    try { cloudGame = parseGameBackup(remote.raw) } catch { cloudGame = null }
  }
  const decision = await withSaveLock(() => {
    const localRaw = localStorage.getItem(KEY)
    if (cloudGame) {
      const cloudSerialized = serializeGame(cloudGame)
      if (localRaw === null) {
        localStorage.setItem(KEY, cloudSerialized)
        return { action: 'pulled' as const, game: cloudGame, serialized: cloudSerialized }
      }
      const localGame = decodeGame(localRaw).game
      const localSerialized = serializeGame(localGame)
      if (cloudGame.revision > localGame.revision || (cloudGame.revision === localGame.revision && cloudSerialized !== localSerialized)) {
        localStorage.setItem(KEY, cloudSerialized)
        return { action: 'pulled' as const, game: cloudGame, serialized: cloudSerialized }
      }
      if (localGame.revision > cloudGame.revision) {
        return { action: 'push' as const, game: localGame, serialized: localSerialized }
      }
      return { action: 'same' as const, game: localGame, serialized: localSerialized }
    }
    const localGame = readGame(true)
    return { action: 'push' as const, game: localGame, serialized: serializeGame(localGame) }
  })
  if (decision.action === 'push') {
    await queueCloudSave(decision.serialized, true, true)
  }
  return { available: true, changed: decision.action === 'pulled', game: decision.game }
}
