import { weapons, type WeaponForm, type WeaponId } from './catalog'
import { chapter2Art, chapter2Points, sunBlade, eclipseBlade } from './art-chapter2'
import { chapter3Art, chapter3Points, wingBlade, echoBlade } from './art-chapter3'
import { chapter4Art, chapter4Points } from './art-chapter4'
import type { Ctx } from './sprite'
import type { AnvilSource } from './anvil-placement'

const painters = { ...chapter2Art, ...chapter3Art, ...chapter4Art }
const points = { ...chapter2Points, ...chapter3Points, ...chapter4Points }
type PaintedId = keyof typeof painters
function isPainted(id: WeaponId): id is PaintedId {
  return Object.hasOwn(painters, id)
}

const images = new Map<string, HTMLImageElement>()
export function originalImage(id: WeaponId, form: WeaponForm) {
  if (isPainted(id)) return
  const url = weapons[id].art[form].url
  let image = images.get(url)
  if (!image) {
    image = new Image()
    image.src = url
    images.set(url, image)
  }
  return image
}

const originalContact = [45, 0] as const
const kindProfiles: Record<string, string> = {
  '阔剑':'zhenyue', '重剑':'wumen', '弧刃':'xianyue', '软刃':'xianyue', '双剑':'yangui',
  '晶刃':'bingya', '短刃':'short', '短剑':'short', '刺剑':'needle',
}
const animationKeys: Partial<Record<PaintedId, (sway: number,time: number,motion: number)=>number>> = {
  wuzi: (_s,_t,m)=>m,
  yinghe: (_s,t)=>Math.floor(t*18),
  hongchou: (_s,t)=>Math.round(Math.sin(t*2)*2),
  zhulong: (_s,t,m)=>Number(m>0 && Math.cos(t*2)>.55),
  yudeng: (s,t,m)=>s*2+Number(m>0 && Math.sin(t*3)>.3),
}
// The two painted objects can overlap in a front view. Rasterise each painter
// separately on the anvil so the second hilt and its native length survive.
const pairedPainters: Partial<Record<PaintedId, [(c: Ctx)=>void, (c: Ctx)=>void]>> = {
  rishi: [sunBlade,eclipseBlade],
  biyi: [c=>wingBlade(c,true),c=>{ c.scale(1,-1); wingBlade(c,false) }],
  cuoying: [c=>echoBlade(c,false),c=>echoBlade(c,true)],
}
let lastPainted: {id: PaintedId; source: AnvilSource} | undefined

export function anvilSource(id: WeaponId, form: WeaponForm): AnvilSource {
  if (!isPainted(id)) return {image: originalImage(id, form)!, profile: id}
  if (lastPainted?.id === id) return lastPainted.source
  // Draw the actual chapter painter in its own coordinates, including anything that
  // hangs below the grip. The fully revealed frame fixes the geometry of light blades.
  const scale=4, left=72, top=60
  function raster(painter: (c: Ctx,sway: number,time: number,motion: number)=>void) {
    const surface=document.createElement('canvas')
    surface.width=220*scale; surface.height=120*scale
    const ctx=surface.getContext('2d',{willReadFrequently:true})!
    ctx.setTransform(scale,0,0,scale,left*scale,top*scale)
    return (sway: number,time: number,motion: number) => {
      ctx.clearRect(-left,-top,220,120)
      ctx.save(); painter(ctx,sway,time,motion); ctx.restore()
      return surface
    }
  }
  const pair=pairedPainters[id]
  const paint=raster(pair?.[0] ?? painters[id])
  const [x,y]=points[id]
  const source: AnvilSource={
    image:paint(0,0,1), companion:pair && raster(pair[1])(0,0,1),
    profile:pair ? 'yangui' : kindProfiles[weapons[id].kind] ?? 'straight',
    guardX:left*scale,
    contact:pair ? undefined : {x:(left+x)*scale,y:(top+y)*scale},
    animate:animationKeys[id] ? paint : undefined,
    frameKey:animationKeys[id],
  }
  lastPainted={id,source}
  return source
}

export function drawWeapon(c: Ctx, id: WeaponId, form: WeaponForm = 'base', sway = 0, time = 0, motion = 0) {
  if (isPainted(id)) {
    painters[id](c, sway, time, motion)
    return
  }
  const image = originalImage(id, form)!
  if (!image.complete || !image.naturalWidth) return
  const { forgeWidth, contact, rotation } = weapons[id].art[form]
  const height = forgeWidth * image.naturalHeight / image.naturalWidth
  c.save()
  c.translate(...originalContact)
  c.rotate(rotation)
  c.imageSmoothingEnabled = true
  c.imageSmoothingQuality = 'high'
  c.drawImage(image, -forgeWidth * contact[0], -height * contact[1], forgeWidth, height)
  c.restore()
}
