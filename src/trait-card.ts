import type { WeaponId } from './catalog'
import { weaponTrait } from './forge'

export function traitCard(id: WeaponId) {
  const trait = weaponTrait(id)
  return `<strong><span aria-hidden="true">✦</span> 剑格特性 · ${trait.name}（${trait.kinds.join(' / ')}）</strong><p>${trait.description}</p>`
}
