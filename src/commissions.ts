import { chapters, isWeaponId, weapons, type WeaponId } from './catalog.ts'
import { commissionClients as clients, recordChronicle } from './chronicles.ts'
import { stageOf, type Game } from './save.ts'

type WeaponKind = typeof weapons[WeaponId]['kind']
const specialRewards = { hammer_high: 6, hammer_burst: 5, score_juefeng: 7 }
type Special = keyof typeof specialRewards
export type Commission = { id: string; client: string; reward: number } & (
  { slot: 0; kinds: WeaponKind[]; minScore: 30 | 50 } |
  { slot: 1; weaponId: WeaponId; minScore: 50 | 70 } |
  { slot: 2; condition: Special }
)

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)]
}

function newCommission(game: Game, slot: 0 | 1 | 2, others: Commission[]): Commission {
  const previous = game.commissions[slot]
  const serial = previous ? Number(previous.id.slice(2)) + 1 : 1
  const base = { id: `${slot}-${serial}`, client: pick(clients[slot]) }
  const owned = chapters.slice(0, game.claimedChapters).flatMap(chapter => chapter.ids)
  if (slot === 0) {
    const named = others.find(post => post.slot === 1)
    const kinds = [...new Set(owned.map(id => weapons[id].kind))].filter(kind => !named || kind !== weapons[named.weaponId].kind)
    const first = pick(kinds.filter(kind => previous?.slot !== 0 || !previous.kinds.includes(kind)))
    const targets = Math.random() < 0.5 ? [first] : [first, pick(kinds.filter(kind => kind !== first))]
    const minScore = pick([30, 50] as const)
    return { ...base, slot, kinds: targets, minScore, reward: minScore === 30 ? 2 : 3 }
  }
  if (slot === 1) {
    const regular = others.find(post => post.slot === 0)
    const candidates = owned.filter(id => !regular?.kinds.includes(weapons[id].kind))
    const othersThanPrevious = candidates.filter(id => previous?.slot !== 1 || id !== previous.weaponId)
    const preferred = othersThanPrevious.filter(id => (game.records[id]?.best.score ?? 0) < 130)
    const minScore = pick([50, 70] as const)
    return { ...base, slot, weaponId: pick(preferred.length ? preferred : othersThanPrevious), minScore, reward: minScore === 50 ? 3 : 5 }
  }
  const choices = Object.keys(specialRewards) as Special[]
  const condition = pick(choices.filter(key => previous?.slot !== 2 || previous.condition !== key))
  return { ...base, slot, condition, reward: specialRewards[condition] }
}

export function createCommissions(game: Game) {
  const posts: Commission[] = []
  for (const slot of [0, 1, 2] as const) posts.push(newCommission(game, slot, posts))
  return posts
}

export function readCommissions(value: unknown, owned: Set<WeaponId>): Commission[] | null {
  if (!Array.isArray(value) || value.length !== (owned.size ? 3 : 0)) return null
  const kinds = new Set([...owned].map(id => weapons[id].kind))
  const posts: Commission[] = []
  for (const [slot, post] of value.entries()) {
    if (!post || post.slot !== slot || !clients[slot].includes(post.client) ||
      typeof post.id !== 'string' || !/^[012]-[1-9]\d{0,14}$/.test(post.id) || Number(post.id[0]) !== slot) return null
    const { id, client, reward, minScore } = post
    if (slot === 0) {
      if (!Array.isArray(post.kinds) || post.kinds.length < 1 || post.kinds.length > 2 ||
        new Set(post.kinds).size !== post.kinds.length || !post.kinds.every((kind: WeaponKind) => kinds.has(kind)) ||
        (minScore !== 30 && minScore !== 50) || reward !== (minScore === 30 ? 2 : 3)) return null
      posts.push({ id, client, slot, reward, minScore, kinds: post.kinds })
    } else if (slot === 1) {
      const regular = posts[0]
      const weaponId: unknown = post.weaponId
      if (!isWeaponId(weaponId) || !owned.has(weaponId) || (minScore !== 50 && minScore !== 70) ||
        reward !== (minScore === 50 ? 3 : 5) || (regular.slot === 0 && regular.kinds.includes(weapons[weaponId].kind))) return null
      posts.push({ id, client, slot, reward, minScore, weaponId })
    } else {
      const condition: Special = post.condition
      if (typeof condition !== 'string' || !Object.hasOwn(specialRewards, condition) || reward !== specialRewards[condition]) return null
      posts.push({ id, client, slot: 2, reward, condition })
    }
  }
  return posts
}

export function canFulfillCommission(game: Game, post: Commission) {
  const sword = game.current
  if (!sword || game.currentSettled || stageOf(game) !== 'finished') return false
  if (post.slot === 0) return sword.score >= post.minScore && post.kinds.includes(weapons[game.selected].kind)
  if (post.slot === 1) return sword.score >= post.minScore && post.weaponId === game.selected
  if (post.condition === 'score_juefeng') return sword.score >= 90
  if (post.condition === 'hammer_high') return sword.strikes.some(strike => 'kind' in strike && (strike.kind === '惊雷锤' || strike.kind === '天火锤'))
  return sword.strikes.filter(strike =>
    strike.gain >= 19 || ('kind' in strike && ['爆锤', '惊雷锤', '天火锤'].includes(strike.kind)),
  ).length >= 2
}

export function fulfillCommission(game: Game, commissionId: string) {
  const post = game.commissions.find(post => post.id === commissionId)
  if (!post || !canFulfillCommission(game, post)) return false
  game.commissions[post.slot] = newCommission(game, post.slot, game.commissions)
  recordChronicle(game, post, game.current!)
  game.coins += post.reward
  game.currentSettled = true
  return true
}

export function refreshCommissions(game: Game) {
  if (!game.claimedChapters || game.coins < 1 || stageOf(game) === 'forging') return false
  game.commissions = createCommissions(game)
  game.coins--
  return true
}

export function smeltYield(score: number, currentEmbers: number) {
  const embers = score >= 70 ? 0 : score >= 50 ? 2 : 1
  const directCoins = score >= 110 ? 3 : score >= 90 ? 2 : score >= 70 ? 1 : 0
  const total = currentEmbers + embers
  return { embers, coins: directCoins + Math.floor(total / 3), remainingEmbers: total % 3 }
}

export function smeltCurrentSword(game: Game) {
  if (!game.current || stageOf(game) !== 'finished' || game.currentSettled) return false
  const payout = smeltYield(game.current.score, game.embers)
  game.coins += payout.coins
  game.embers = payout.remainingEmbers
  game.currentSettled = true
  return true
}

export function needsBailout(game: Game) {
  if (!game.claimedChapters || game.coins !== 0 || stageOf(game) === 'forging') return false
  if (!game.current || game.currentSettled) return true
  return smeltYield(game.current.score, game.embers).coins === 0 && !game.commissions.some(post => canFulfillCommission(game, post))
}

export function claimBailout(game: Game) {
  if (!needsBailout(game)) return false
  game.coins += 3
  return true
}
