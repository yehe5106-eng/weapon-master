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

export type HammerKind = typeof hammerBands[number]['name']
export type Strike = { kind: HammerKind; rolled: number; gain: number; total: number }
export type LoggedStrike = Strike | { perfect: boolean; gain: number; total: number }
export type Sword = { cap: number; score: number; strikes: LoggedStrike[] }

export function crossesTianzhu(strike: Strike) {
  return strike.total >= tianzhuPower && strike.total - strike.gain < tianzhuPower
}

export function newSword(): Sword {
  return { cap: strikeCount, score: 0, strikes: [] }
}

export function hit(sword: Sword, random = Math.random): Strike {
  if (sword.strikes.length >= sword.cap) throw new Error('锻造已完成')
  const draw = random()
  let threshold = 0
  const band = hammerBands.find(band => {
    threshold += band.weight
    return draw < threshold / 100
  })!
  const rolled = band.min + Math.floor(random() * (band.max - band.min + 1))
  const gain = Math.min(rolled, maxPower - sword.score)
  const strike = { kind: band.name, rolled, gain, total: sword.score + gain }
  sword.score = strike.total
  sword.strikes.push(strike)
  return strike
}
