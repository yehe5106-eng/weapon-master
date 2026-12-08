import type { VortexKind } from './vortex.ts'

export const propSheets = ['props/salvage.webp', 'props/equipment.webp', 'props/landmarks.webp'] as const

// Three 3×3 sheets, read left to right. Both resting and swallowed items use the same cell.
export const propSlots = {
  铁钉: 0, 碎铁片: 1, 炭渣: 2,
  断箭头: 3, 铁锭: 4, 锄头: 5,
  水桶: 6, 废剑: 7, 残甲: 8,

  缆桩: 9, 铁砧: 10, 推车: 11,
  木桶: 12, 兵器架: 13, 战鼓: 14,
  铁锚: 15, 风箱: 16, 铁匠炉: 17,

  石磨: 18, 货摊: 19, 军帐: 20,
  门楼: 21, 瞭望台: 22, 工棚: 23,
  货船: 24, 藏宝铁箱: 25, 天火陨铁: 26,
} satisfies Record<VortexKind, number>

export function drawVortexProp(c: CanvasRenderingContext2D, sheets: readonly HTMLImageElement[],
  kind: VortexKind, x: number, y: number, size: number, angle = 0) {
  const slot = propSlots[kind]
  const sheet = sheets[Math.floor(slot / 9)]
  const cell = sheet.naturalWidth / 3
  const sx = slot % 3 * cell
  const sy = Math.floor(slot % 9 / 3) * cell
  if (angle) {
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.drawImage(sheet, sx, sy, cell, cell, -size / 2, -size / 2, size, size)
    c.restore()
  } else {
    c.drawImage(sheet, sx, sy, cell, cell, x - size / 2, y - size / 2, size, size)
  }
}

// A feathered contact shadow stays on the ground when a meteor is airborne.
export function makeContactShadow() {
  const stamp = document.createElement('canvas')
  stamp.width = stamp.height = 64
  const c = stamp.getContext('2d')!
  const shade = c.createRadialGradient(32, 32, 0, 32, 32, 32)
  shade.addColorStop(0, 'rgba(30,22,17,.48)')
  shade.addColorStop(.55, 'rgba(29,22,19,.30)')
  shade.addColorStop(1, 'rgba(29,22,19,0)')
  c.fillStyle = shade
  c.fillRect(0, 0, 64, 64)
  return stamp
}
