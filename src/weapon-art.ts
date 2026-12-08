import { chapters, weapons, type WeaponForm, type WeaponId } from './catalog'
import type { AnvilSource } from './anvil-placement'

const images = new Map<string, HTMLImageElement>()
export function originalImage(id: WeaponId, form: WeaponForm) {
  const url = weapons[id].art[form].url
  let image = images.get(url)
  if (!image) {
    image = new Image()
    image.src = url
    images.set(url, image)
  }
  return image
}

const recentChapters = new Set(chapters.slice(2).flatMap(chapter => chapter.ids))
const profiles: Partial<Record<WeaponId, string>> = {
  chenzhong: 'wumen', hejing: 'xianyue', rishi: 'yangui', hupo: 'bingya', yueya: 'short',
  duanbei: 'zhenyue', fengzhen: 'needle', huichao: 'xianyue', biyi: 'yangui', zileng: 'bingya',
  hongchou: 'xianyue', cuoying: 'yangui', fushan: 'zhenyue', cangye: 'short', shuangshenglian: 'yangui',
}
const frames = new Map<string, {key: number; canvas: HTMLCanvasElement}>()
const anvilSources = new Map<string, AnvilSource>()
// Visible width of 无字 at rest: its guard, its first blade bud, then the full blade.
const restingLightBlade: Record<WeaponForm, number> = { base: .287, mingqi: .37, tianzhu: 1 }

function animationFrame(id: WeaponId, time: number, motion: number) {
  if (id === 'wuzi') return Math.round(Math.min(1, Math.max(0, motion)) * 24)
  if (id === 'hongchou' || id === 'yinghe') return Math.floor(time * 18)
}

export function weaponFrame(id: WeaponId, form: WeaponForm, time: number, motion: number) {
  const image = originalImage(id, form)
  const key = animationFrame(id, time, motion)
  if (key === undefined || !image.naturalWidth) return image
  let frame = frames.get(image.src)
  if (!frame) {
    const canvas = document.createElement('canvas')
    canvas.width = image.naturalWidth
    canvas.height = image.naturalHeight
    frame = {key: -1, canvas}
    frames.set(image.src, frame)
  }
  if (frame.key === key) return frame.canvas
  frame.key = key
  const {width, height} = frame.canvas
  const c = frame.canvas.getContext('2d')!
  c.clearRect(0, 0, width, height)
  c.save()
  if (id === 'hongchou') {
    // Keep the grip and the hammer's contact still while a ripple travels through the silk.
    const fixed = Math.round(width * .57)
    c.drawImage(image, 0, 0, fixed, height, 0, 0, fixed, height)
    const step = Math.ceil(width / 70)
    for (let x = fixed; x < width; x += step) {
      const t = (x - fixed) / (width - fixed)
      const slice = Math.min(step, width - x)
      const dy = Math.round(Math.sin(t * 5 - key / 7) * t * Math.min(5, width * .012))
      c.drawImage(image, x, 0, slice, height, x, dy, slice, height)
    }
  } else {
    c.drawImage(image, 0, 0)
    if (id === 'yinghe') {
      const [cx, cy] = weapons.yinghe.art[form].contact
      for (let i = 0; i < 8; i++) {
        const phase = key / 20 + i * 2.4
        const x = width * (.34 + .078 * i + .014 * Math.sin(phase))
        const y = height * cy - (x - width * cx) * .158 - width * (.014 + .015 * Math.cos(phase * .72))
        const radius = width * (.006 + .002 * Math.cos(phase))
        const glow = c.createRadialGradient(x, y, 0, x, y, radius)
        glow.addColorStop(0, '#fbffbc')
        glow.addColorStop(.25, '#ceffa7')
        glow.addColorStop(1, '#75e6ab00')
        c.fillStyle = glow
        c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
      }
    } else {
      const swing = key / 24
      const idleLength = restingLightBlade[form]
      const extent = width * (idleLength + (1 - idleLength) * swing)
      if (extent < width) {
        const mask = c.createLinearGradient(extent - width * .009, 0, extent + width * .006, 0)
        mask.addColorStop(0, '#fff')
        mask.addColorStop(1, 'transparent')
        c.globalCompositeOperation = 'destination-in'
        c.fillStyle = mask
        c.fillRect(0, 0, width, height)
      }
      if (form === 'tianzhu' && swing > 0) {
        c.globalCompositeOperation = 'source-atop'
        c.fillStyle = 'rgba(255, 230, 165, ' + .36 * swing + ')'
        c.fillRect(.315 * width, 0, width, height)
      }
    }
  }
  c.restore()
  return frame.canvas
}

export function anvilSource(id: WeaponId, form: WeaponForm): AnvilSource {
  const image = originalImage(id, form)
  const cached = anvilSources.get(image.src)
  if (cached) return cached
  const source: AnvilSource = {image, profile: profiles[id] ?? id}
  if (recentChapters.has(id)) {
    source.contact = weapons[id].art[form].contact
    source.nativePair = source.profile === 'yangui'
  }
  if (animationFrame(id, 0, 0) !== undefined) {
    source.animate = (_sway, time, motion) => weaponFrame(id, form, time, motion)
    source.frameKey = (_sway, time, motion) => animationFrame(id, time, motion)!
  }
  anvilSources.set(image.src, source)
  return source
}
