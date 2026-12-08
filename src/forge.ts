import { weapons, type WeaponId } from './catalog.ts'

const tianzhuPower = 130
export const tiers = [
  { name: '凡铁', min: 11, max: 29, color: '#adb5c0' },
  { name: '良刃', min: 30, max: 49, color: '#83c6a0' },
  { name: '精锋', min: 50, max: 69, color: '#76afde' },
  { name: '名器', min: 70, max: 89, color: '#b29ad6' },
  { name: '绝锋', min: 90, max: 109, color: '#de9165' },
  { name: '神兵', min: 110, max: 129, color: '#e38b92' },
  { name: '天铸', min: tianzhuPower, max: 155, color: '#ebbe66' },
]

export function rating(score: number) {
  return tiers.find(tier => score >= tier.min && score <= tier.max)?.name ?? '未评级'
}

export const strikeCount = 6
export const maxPower = 155
export const hammerBands = [
  { name: '平锤', weight: 45, min: 2, max: 5 },
  { name: '稳锤', weight: 25, min: 6, max: 10 },
  { name: '重锤', weight: 15, min: 11, max: 18 },
  { name: '爆锤', weight: 10, min: 19, max: 30 },
  { name: '惊雷锤', weight: 4, min: 31, max: 45 },
  { name: '天火锤', weight: 1, min: 46, max: 60 },
] as const

export const hammers = {
  iron: { name: '凡铁锤', price: 0, description: '六档均衡本锤' },
  heavy: { name: '玄铁重锤', price: 18, description: '平锤保底 +4 · 重锤率升' },
  thunder: { name: '紫电引雷锤', price: 28, description: '惊雷 7% / 天火 2% 高爆' },
  echo: { name: '回风百炼锤', price: 36, description: '每炉第 1–5 锤可撤回重敲 1 次' },
} as const
export type HammerId = keyof typeof hammers
export const hammerIds = Object.keys(hammers) as HammerId[]
export function isHammerId(value: unknown): value is HammerId {
  return typeof value === 'string' && Object.hasOwn(hammers, value)
}

const traits = [
  { name: '中正', kinds: ['直剑'], description: '落出平锤或稳锤时，额外 +3 武力。' },
  { name: '厚脊', kinds: ['重剑', '阔剑'], description: '平锤权重转入重锤与爆锤。落出重锤或爆锤时，额外 +3 武力。' },
  { name: '连绵', kinds: ['弧刃', '软刃'], description: '从第 2 锤起，本锤抽中值高于上一锤时，额外 +4 武力。' },
  { name: '合璧', kinds: ['双剑', '双刃'], description: '本炉每凑成一对同档锤印，额外 +7 武力。' },
  { name: '藏锋', kinds: ['短刃', '短剑', '刺剑'], description: '前五锤不足 40 武力，末锤必出惊雷或天火。达到 40 武力，末锤至少为重锤。' },
  { name: '极境', kinds: ['晶刃', '光刃', '悬刃', '镂空剑', '异形剑'], description: '稳锤权重转入爆锤、惊雷与天火。落出惊雷或天火时，额外 +4 武力。' },
] as const

export function weaponTrait(id: WeaponId) {
  return traits.find(trait => trait.kinds.some(kind => kind === weapons[id].kind))!
}
type TraitName = typeof traits[number]['name']
export type HammerKind = typeof hammerBands[number]['name']
export type FireChoice = 'surge' | 'quench'
export type Strike = { kind: HammerKind; rolled: number; bonus?: number; notes?: string[]; gain: number; total: number }
export type LoggedStrike = Strike | { perfect: boolean; gain: number; total: number }
export type Sword = {
  cap: number; score: number; strikes: LoggedStrike[]
  hammer: HammerId; fireUsed: boolean; armedFire: FireChoice | null; rewindUsed: boolean; rewoundMingqi?: true
}

export function crossesTianzhu(strike: Strike) {
  return strike.total >= tianzhuPower && strike.total - strike.gain < tianzhuPower
}

export function newSword(hammer: HammerId = 'iron'): Sword {
  return { cap: strikeCount, score: 0, strikes: [], hammer, fireUsed: false, armedFire: null, rewindUsed: false }
}

export function armSwordFire(sword: Sword, choice: FireChoice | null) {
  if (!sword.strikes.length || sword.strikes.length >= sword.cap || sword.fireUsed) return false
  const next = sword.armedFire === choice ? null : choice
  if (next === sword.armedFire) return false
  sword.armedFire = next
  return true
}

export function rewindSword(sword: Sword) {
  if (sword.hammer !== 'echo' || sword.rewindUsed || !sword.strikes.length || sword.strikes.length >= sword.cap) return false
  const removed = sword.strikes.pop()!
  if (removed.total >= 70 && removed.total - removed.gain < 70) sword.rewoundMingqi = true
  sword.score = sword.strikes.at(-1)?.total ?? 0
  sword.rewindUsed = true
  sword.armedFire = null
  return true
}

// All six weights follow hammerBands from 平锤 through 天火锤.
const hammerShift: Partial<Record<HammerId, number[]>> = {
  heavy: [-5, 0, 5, 0, 0, 0],
  thunder: [0, -4, 0, 0, 3, 1],
}
const traitShift: Partial<Record<TraitName, number[]>> = {
  厚脊: [-10, 0, 6, 4, 0, 0],
  极境: [0, -10, 0, 5, 3, 2],
}
const surgeWeights = [0, 30, 30, 24, 12, 4]
const noteValues = {
  '过热-4': -4, '催火': 0, '催火+3': 3, '淬定+3': 3, '中正+2': 2, '中正+3': 3, '厚脊+3': 3,
  '连绵+4': 4, '合璧+7': 7, '藏锋破阵': 0, '藏锋': 0, '极境+4': 4,
}
export const strikeNotes = Object.keys(noteValues)
type StrikeNote = keyof typeof noteValues

function drawBand(sword: Sword, trait: TraitName | undefined, minimum: number, draw: number) {
  const traitWeights = trait ? traitShift[trait] : undefined
  const weights = hammerBands.map((band, index) => {
    if (index < minimum) return 0
    const hammerDelta = hammerShift[sword.hammer]?.[index] ?? 0
    const traitDelta = traitWeights?.[index] ?? 0
    if (sword.armedFire === 'surge') {
      const thunderBoost = sword.hammer === 'thunder' ? Math.max(0, hammerDelta) : 0
      return surgeWeights[index] + thunderBoost + Math.max(0, traitDelta)
    }
    return band.weight + hammerDelta + traitDelta
  })
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0)
  let threshold = 0
  return weights.findIndex(weight => {
    threshold += weight
    return draw < threshold / totalWeight
  })
}

export function hit(sword: Sword, random = Math.random, id?: WeaponId): Strike {
  if (sword.strikes.length >= sword.cap) throw new Error('锻造已完成')
  const trait = id && weaponTrait(id).name
  const fire = sword.armedFire
  const previous = sword.strikes.at(-1)
  const concealed = trait === '藏锋' && sword.strikes.length === strikeCount - 1
  const minimum = concealed ? (sword.score < 40 ? 4 : 2) : Number(!!fire)
  let index = drawBand(sword, trait, minimum, random())
  if (fire === 'quench' && previous) {
    const previousIndex = 'kind' in previous ? hammerBands.findIndex(band => band.name === previous.kind) : 1
    index = Math.max(index, Math.min(previousIndex, 2))
  }
  const band = hammerBands[index]
  const min = sword.hammer === 'heavy' && band.name === '平锤' ? 4 : band.min
  const rolled = min + Math.floor(random() * (band.max - min + 1))
  const notes: StrikeNote[] = []
  if (fire === 'surge') notes.push(index === 1 ? '过热-4' : index === 2 ? '催火' : '催火+3')
  if (fire === 'quench') notes.push('淬定+3')
  switch (trait) {
    case '中正': if (index <= 1) notes.push('中正+3'); break
    case '厚脊': if (index === 2 || index === 3) notes.push('厚脊+3'); break
    case '连绵':
      if (previous && rolled > ('rolled' in previous ? previous.rolled : previous.gain)) notes.push('连绵+4')
      break
    case '合璧': {
      const earlier = sword.strikes.filter(strike => 'kind' in strike && strike.kind === band.name)
      if (earlier.length % 2 === 1) notes.push('合璧+7')
      break
    }
    case '藏锋': if (concealed) notes.push(sword.score < 40 ? '藏锋破阵' : '藏锋'); break
    case '极境': if (index >= 4) notes.push('极境+4'); break
  }
  const bonus = notes.reduce((sum, note) => sum + noteValues[note], 0)
  const raw = Math.max(1, rolled + bonus)
  const gain = Math.min(raw, maxPower - sword.score)
  const strike: Strike = { kind: band.name, rolled, gain, total: sword.score + gain }
  if (notes.length) Object.assign(strike, { bonus, notes })
  if (fire) { sword.fireUsed = true; sword.armedFire = null }
  sword.score = strike.total
  sword.strikes.push(strike)
  return strike
}
