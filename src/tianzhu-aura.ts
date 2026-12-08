import type { Brush } from './aura-brush.ts'
import { chapterTwoAuras } from './chapter2-aura.ts'
import { chapterThreeAuras } from './chapter3-aura.ts'
import { chapterFourAuras } from './chapter4-aura.ts'

export const illustratedBladeAngle = -9 * Math.PI / 180
const effects = { ...chapterTwoAuras, ...chapterThreeAuras, ...chapterFourAuras }

export function hasWeaponAura(id: string): id is keyof typeof effects {
  return Object.hasOwn(effects, id)
}

export function drawWeaponAura(c: Brush, id: keyof typeof effects, seconds: number) {
  c.save()
  c.lineWidth = .38
  c.lineCap = 'round'
  c.lineJoin = 'round'
  effects[id](c, seconds)
  c.restore()
}
