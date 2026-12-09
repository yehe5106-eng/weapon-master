import { chapters, isWeaponId, type WeaponId } from './catalog.ts'
import { pullCloudArchives, pushCloudArchives } from './cloud-sync.ts'
import { exportGame, flushCloudSave, forgedCount, importGame, parseGameBackup, saveChange, type Game } from './save.ts'

const ARCHIVE_KEY = 'weapon-master.archives.v1'
const MAX_ARCHIVES = 20
export const MAX_GRANT_COINS = 99999

export type ArchiveEntry = {
  id: string
  label: string
  createdAt: string
  coins: number
  forged: number
  claimedChapters: number
  selected: WeaponId
  data: string
}

function hashToken(input: string, salt: string) {
  let h1 = 0x811c9dc5
  let h2 = 0x01000193
  const text = `${salt}:${input}:${salt.length}`
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0
    h2 = Math.imul(h2 ^ (ch + i * 31), 0x85ebca6b) >>> 0
  }
  return `${h1.toString(16).padStart(8, '0')}-${h2.toString(16).padStart(8, '0')}`
}

const COIN_PASS_DIGEST = 'c4bd6576-ed8fc45b'

export function verifyCoinPassword(input: string) {
  return hashToken(input.trim(), 'wm-forge-coin-gate-v1') === COIN_PASS_DIGEST
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function formatNow(date = new Date()) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

function parseArchiveArray(parsed: unknown): ArchiveEntry[] {
  if (!Array.isArray(parsed)) return []
  const valid: ArchiveEntry[] = []
  for (const item of parsed) {
    if (!isRecord(item)) continue
    const { id, label, createdAt, data } = item
    if (typeof id !== 'string' || !id || typeof label !== 'string' || typeof createdAt !== 'string' || typeof data !== 'string') continue
    try {
      const game = parseGameBackup(data)
      valid.push({
        id,
        label: label.trim() || createdAt,
        createdAt,
        coins: game.coins,
        forged: forgedCount(game),
        claimedChapters: game.claimedChapters,
        selected: isWeaponId(game.selected) ? game.selected : 'qinghe',
        data,
      })
    } catch {
      // Ignore corrupted archive entries.
    }
  }
  return valid.slice(0, MAX_ARCHIVES)
}

export function listArchives(): ArchiveEntry[] {
  try {
    const raw = localStorage.getItem(ARCHIVE_KEY)
    if (!raw) return []
    return parseArchiveArray(JSON.parse(raw))
  } catch {
    return []
  }
}

function writeArchives(entries: ArchiveEntry[]) {
  localStorage.setItem(ARCHIVE_KEY, JSON.stringify(entries.slice(0, MAX_ARCHIVES)))
}

export async function syncArchivesFromCloud(): Promise<boolean> {
  const remote = await pullCloudArchives()
  if (!remote.available) return false
  const cloudEntries = parseArchiveArray(remote.archives)
  const localEntries = listArchives()
  if (cloudEntries.length > 0) {
    writeArchives(cloudEntries)
  } else if (localEntries.length > 0) {
    await pushCloudArchives(localEntries)
  }
  return true
}

export async function archiveCurrentSave(label = '', now = new Date()): Promise<ArchiveEntry> {
  const data = await exportGame()
  const game = parseGameBackup(data)
  const createdAt = formatNow(now)
  const cleanLabel = label.trim().slice(0, 40) || `${createdAt.slice(5, 16)} 归档`
  const entry: ArchiveEntry = {
    id: `arc-${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
    label: cleanLabel,
    createdAt,
    coins: game.coins,
    forged: forgedCount(game),
    claimedChapters: game.claimedChapters,
    selected: game.selected,
    data,
  }
  const next = [entry, ...listArchives()].slice(0, MAX_ARCHIVES)
  writeArchives(next)
  await pushCloudArchives(next)
  return entry
}

export async function restoreArchive(archiveId: string, expectedRevision: number): Promise<{ game: Game; applied: boolean; entry?: ArchiveEntry }> {
  const entry = listArchives().find(item => item.id === archiveId)
  if (!entry) throw new Error('未找到对应的归档记录。')
  const result = await importGame(expectedRevision, entry.data)
  return { ...result, entry }
}

export function deleteArchive(archiveId: string) {
  const existing = listArchives()
  const next = existing.filter(item => item.id !== archiveId)
  if (next.length === existing.length) return false
  writeArchives(next)
  void pushCloudArchives(next)
  return true
}

export function isArchiveStorageEvent(event: StorageEvent) {
  return event.storageArea === localStorage && (event.key === ARCHIVE_KEY || event.key === null)
}

export type GrantCoinsResult =
  | { ok: true; game: Game; added: number }
  | { ok: false; reason: 'invalid_amount' | 'unconfirmed' | 'wrong_password' | 'stale' | 'overflow'; game?: Game }

export async function grantCoins(
  expectedRevision: number,
  amount: number,
  confirmed: boolean,
  password: string,
): Promise<GrantCoinsResult> {
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > MAX_GRANT_COINS) {
    return { ok: false, reason: 'invalid_amount' }
  }
  if (!confirmed) {
    return { ok: false, reason: 'unconfirmed' }
  }
  if (!verifyCoinPassword(password)) {
    return { ok: false, reason: 'wrong_password' }
  }
  let overflowed = false
  const result = await saveChange(expectedRevision, draft => {
    if (draft.coins > Number.MAX_SAFE_INTEGER - amount) {
      overflowed = true
      return false
    }
    draft.coins += amount
    return true
  })
  if (overflowed) return { ok: false, reason: 'overflow', game: result.game }
  if (!result.applied) return { ok: false, reason: 'stale', game: result.game }
  await flushCloudSave()
  return { ok: true, game: result.game, added: amount }
}

export function chapterSummary(claimedChapters: number) {
  if (claimedChapters <= 0) return '待领首章'
  const last = chapters[Math.min(claimedChapters, chapters.length) - 1]
  return `已领 ${claimedChapters} / ${chapters.length} 章（${last.name}）`
}
