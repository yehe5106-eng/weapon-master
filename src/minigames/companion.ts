import type { WeaponId } from '../catalog.ts'
import { weaponTrait } from '../forge.ts'
import type { Game } from '../save.ts'

export type Companion = { id: WeaponId; trait: ReturnType<typeof weaponTrait>['name']; tier: 0 | 1 | 2 }

export const matchBonus = {
  中正: [2, 3, 4], 厚脊: [1, 1, 2], 连绵: [.10, .15, .20],
  合璧: [.30, .50, .70], 藏锋: [1, 1, 2], 极境: [.20, .35, .50],
} as const

export function companionFor(game: Game, id: WeaponId | null): Companion | null {
  if (!id) return null
  const record = game.records[id]
  if (!record) return null
  const score = record.best.score
  return { id, trait: weaponTrait(id).name, tier: score >= 130 ? 2 : score >= 70 ? 1 : 0 }
}

export function companionEffect({trait, tier}: Companion) {
  const value = matchBonus[trait][tier]
  switch (trait) {
    case '中正': return `开局多 ${value} 步。`
    case '厚脊': return `开局自带 ${value} 个重锤块。`
    case '连绵': return `每多一层连锁，炉温额外增加 ${Math.round(value * 100)}%。`
    case '合璧': return `同一步熔掉两组时，有 ${Math.round(value * 100)}% 几率生成惊雷。`
    case '藏锋': return `剩余 3 步仍未达二星时，生成 ${value} 个天火。`
    case '极境': return `雷晶石与金沙囊的出现权重提高 ${Math.round(value * 100)}%。`
  }
}

export const vortexBonus = {
  中正: [5, 8, 12], 厚脊: [1, 1, 1.1], 连绵: [.05, .08, .12],
  合璧: [1, 1, 1], 藏锋: [.15, .25, .35], 极境: [.30, .50, .80],
} as const

export function vortexCompanionEffect({trait, tier}: Companion) {
  const value = vortexBonus[trait][tier]
  switch (trait) {
    case '中正': return `本局延长 ${value} 秒。`
    case '厚脊': return tier === 2 ? '从二阶炉口起步，初始体型额外增大 10%。' : '从二阶炉口起步。'
    case '连绵': return `3 秒内接连吞物，重量加成每次累加 ${Math.round(value * 100)}%。`
    case '合璧': return '连续吞下同类物件时，额外计入一件的重量。'
    case '藏锋': return `最后 15 秒，移动速度提高 ${Math.round(value * 100)}%。`
    case '极境': return `天火陨铁的落下频率提高 ${Math.round(value * 100)}%。`
  }
}
