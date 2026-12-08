import { weaponIds, type WeaponId } from './catalog.ts'
import { armSwordFire, hammers, hit, newSword, rewindSword, strikeCount, weaponTrait, type FireChoice, type HammerId, type HammerKind, type Sword } from './forge.ts'

export type DailyBout = {
  weaponId: WeaponId
  sword: Sword
  attempts: number
  fireStrike: number | null // One-based position in the final six hammer marks.
  fireKind: FireChoice | null
}
export type DailyState = {
  dateKey: string
  hammer: HammerId
  bouts: [DailyBout, DailyBout, DailyBout]
  activeBout: 0 | 1 | 2
  rewardCoins: number
}
type DailyGame = { daily: DailyState | null; coins: number; lastDailyRewardDate: string | null }

export function todayKey(now = new Date()) {
  const year = String(now.getFullYear()).padStart(4, '0')
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
export function isDateKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value + 'T00:00:00Z')
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value + 'T')
}
export function dailySeed(dateKey: string) { return dateKey.replaceAll('-', '') }

// FNV-1a seeds one independent Mulberry32 stream for the menu or for a single attempt.
export function seededRandom(key: string) {
  let state = 0x811c9dc5
  for (let i = 0; i < key.length; i++) state = Math.imul(state ^ key.charCodeAt(i), 0x01000193)
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let v = Math.imul(state ^ state >>> 15, state | 1)
    v ^= v + Math.imul(v ^ v >>> 7, v | 61)
    return ((v ^ v >>> 14) >>> 0) / 0x100000000
  }
}
export function dailySchedule(dateKey: string) {
  const random = seededRandom(dateKey)
  const pick = <T>(items: readonly T[]) => items[Math.floor(random() * items.length)]
  const hammer = pick(['heavy', 'thunder', 'echo', 'iron'] as const)
  let available = weaponIds
  const drawWeapon = () => {
    const id = pick(available)
    const trait = weaponTrait(id).name
    available = available.filter(other => weaponTrait(other).name !== trait)
    return id
  }
  const weapons: [WeaponId, WeaponId, WeaponId] = [drawWeapon(), drawWeapon(), drawWeapon()]
  return { hammer, weapons }
}

export function ensureDaily(game: DailyGame, dateKey = todayKey()) {
  if (game.daily?.dateKey === dateKey) return false
  const {hammer, weapons} = dailySchedule(dateKey)
  const bout = (weaponId: WeaponId): DailyBout => ({ weaponId, sword: newSword(hammer), attempts: 0, fireStrike: null, fireKind: null })
  game.daily = {dateKey, hammer, bouts: [bout(weapons[0]), bout(weapons[1]), bout(weapons[2])], activeBout: 0, rewardCoins: 0}
  return true
}
export function dailyTotal(daily: DailyState) {
  return daily.bouts.reduce((total, bout) => total + bout.sword.score, 0)
}
export function dailyComplete(daily: DailyState) {
  return daily.bouts.every(bout => bout.sword.strikes.length === strikeCount)
}
export function dailyTitle(score: number) {
  return score >= 330 ? '天工开物' : score >= 270 ? '炉火宗师' : score >= 210 ? '名匠出山' : '百炼初成'
}
export function nextDailyBout(game: DailyGame) {
  const daily = game.daily
  if (!daily || daily.activeBout === 2 || daily.bouts[daily.activeBout].sword.strikes.length !== strikeCount) return false
  daily.activeBout = daily.activeBout === 0 ? 1 : 2
  return true
}
export function armDailyFire(game: DailyGame, choice: FireChoice | null) {
  const daily = game.daily
  return !!daily && armSwordFire(daily.bouts[daily.activeBout].sword, choice)
}
export function rewindDailyStrike(game: DailyGame) {
  const daily = game.daily
  if (!daily) return false
  const bout = daily.bouts[daily.activeBout]
  if (!rewindSword(bout.sword)) return false
  if (bout.fireStrike === bout.sword.strikes.length + 1) {
    bout.fireStrike = null
    bout.fireKind = null
  }
  // attempts and fireUsed stay spent even when their hammer mark is removed.
  return true
}
export function strikeDaily(game: DailyGame) {
  const daily = game.daily
  if (!daily) throw new Error('今日炉火尚未开启。')
  const bout = daily.bouts[daily.activeBout]
  const fire = bout.sword.armedFire
  const random = seededRandom(`${daily.dateKey}:bout:${daily.activeBout}:attempt:${bout.attempts}`)
  const strike = hit(bout.sword, random, bout.weaponId)
  bout.attempts++
  if (fire) {
    bout.fireStrike = bout.sword.strikes.length
    bout.fireKind = fire
  }
  if (dailyComplete(daily) && game.lastDailyRewardDate !== daily.dateKey) {
    daily.rewardCoins = dailyTotal(daily) >= 240 ? 8 : 5
    game.coins += daily.rewardCoins
    game.lastDailyRewardDate = daily.dateKey
  }
  return strike
}

export const dailyColors: Record<HammerKind, string> = {
  平锤: '#6e7682', 稳锤: '#83c6a0', 重锤: '#76afde', 爆锤: '#ff9c54', 惊雷锤: '#8cd8ff', 天火锤: '#f6d676',
}
const symbols: Record<HammerKind, string> = { 平锤: '⬜', 稳锤: '🟩', 重锤: '🟦', 爆锤: '🟧', 惊雷锤: '⚡', 天火锤: '☀️' }
export function dailyShareText(daily: DailyState) {
  const total = dailyTotal(daily)
  const rows = daily.bouts.map(bout => bout.sword.strikes.map(strike => 'kind' in strike ? symbols[strike.kind] : '⬜').join(''))
  return [`武器大师 · 今日炉火 ${daily.dateKey}`, `${hammers[daily.hammer].name} · ${total}/465 · ${dailyTitle(total)}`, ...rows].join('\n')
}

function record(value: unknown): value is Record<string, unknown> { return typeof value === 'object' && value !== null }
export function readDaily(value: unknown, readSword: (value: unknown) => Sword | null): DailyState | null {
  if (!record(value) || !isDateKey(value.dateKey) || !Array.isArray(value.bouts) || value.bouts.length !== 3) return null
  const { dateKey, activeBout, rewardCoins } = value
  if (activeBout !== 0 && activeBout !== 1 && activeBout !== 2) return null
  if (rewardCoins !== 0 && rewardCoins !== 5 && rewardCoins !== 8) return null
  const menu = dailySchedule(dateKey)
  if (value.hammer !== menu.hammer) return null
  const bouts: DailyBout[] = []
  for (const [index, input] of value.bouts.entries()) {
    if (!record(input) || input.weaponId !== menu.weapons[index]) return null
    const sword = readSword(input.sword)
    if (!sword || sword.cap !== strikeCount || sword.hammer !== menu.hammer || sword.strikes.some(s => !('kind' in s))) return null
    const count = sword.strikes.length, attempts = count + Number(sword.rewindUsed)
    if (input.attempts !== attempts || (index < activeBout && count !== strikeCount) || (index > activeBout && attempts !== 0)) return null
    const { fireStrike, fireKind } = input
    if (fireStrike === null) {
      if (fireKind !== null || (sword.fireUsed && !sword.rewindUsed)) return null
    } else if (typeof fireStrike !== 'number' || !Number.isInteger(fireStrike) || fireStrike < 1 || fireStrike > count ||
      !sword.fireUsed || (fireKind !== 'surge' && fireKind !== 'quench')) return null
    bouts.push({weaponId: menu.weapons[index], sword, attempts, fireStrike, fireKind})
  }
  const daily: DailyState = { dateKey, activeBout, rewardCoins, hammer: menu.hammer, bouts: [bouts[0], bouts[1], bouts[2]] }
  if (rewardCoins && (!dailyComplete(daily) || rewardCoins !== (dailyTotal(daily) >= 240 ? 8 : 5))) return null
  return daily
}
