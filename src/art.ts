import type { HammerId, HammerKind, Strike } from './forge'
import type { WeaponForm, WeaponId } from './catalog'
import { line } from './sprite'
import { drawWeapon, originalImage, anvilSource } from './weapon-art'

import { drawPlacement, placement } from './anvil-placement'

type Ctx = CanvasRenderingContext2D

function canvas(w: number, h: number) {
  const surface = document.createElement('canvas')
  surface.width = w
  surface.height = h
  return surface
}
function randomSource(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
function light(c: Ctx, x: number, y: number, r: number, center: string) {
  const glow = c.createRadialGradient(x, y, 0, x, y, r)
  glow.addColorStop(0, center)
  glow.addColorStop(1, 'rgba(0,0,0,0)')
  c.fillStyle = glow
  c.fillRect(x - r, y - r, r * 2, r * 2)
}
const hammerImage = new Image()
hammerImage.src = new URL('./assets/forge-hammer.webp', import.meta.url).href

// Landmarks in the original 1536 × 1024 PNG. Its lower steel rim slopes up by 29°.
const grip = { x: 1280, y: 219 }
const rim = { x: 508, y: 908 }
const hammerScale = .0535
const rimTilt = 29 * Math.PI / 180
const faceAngle = -.086
const downAngle = rimTilt + faceAngle
const upAngle = rimTilt - .54

function gripAt(rimX: number, rimY: number, angle: number) {
  const dx = (grip.x - rim.x) * hammerScale
  const dy = (grip.y - rim.y) * hammerScale
  return {
    x: rimX + dx * Math.cos(angle) - dy * Math.sin(angle),
    y: rimY + dx * Math.sin(angle) + dy * Math.cos(angle),
  }
}
const downGrip = gripAt(0, 0, downAngle)
const upGrip = gripAt(4, -32, upAngle)

export function drawHammer(c: Ctx, lift: number) {
  if (!hammerImage.complete || !hammerImage.naturalWidth) return
  c.save()
  c.translate(downGrip.x + (upGrip.x - downGrip.x) * lift, downGrip.y + (upGrip.y - downGrip.y) * lift)
  c.rotate(downAngle + (upAngle - downAngle) * lift)
  c.scale(hammerScale, hammerScale)
  c.imageSmoothingEnabled = true
  c.imageSmoothingQuality = 'high'
  c.drawImage(hammerImage, -grip.x, -grip.y)
  c.restore()
}

export type ForgeImpact = { at: number; strike: Strike; hammer: HammerId; anchor?: { x: number; y: number } }
const hammerGlow: Partial<Record<HammerId, string>> = { heavy: '#f1bd8a', thunder: '#a4c8ff', echo: '#a5dfd8' }
const sparks: Record<HammerKind, { duration: number; count: number; reach: number; core: string; edge: string }> = {
  平锤: { duration: 180, count: 16, reach: 27, core: '#ffd493', edge: '#ce824d' },
  稳锤: { duration: 210, count: 22, reach: 32, core: '#ffdda5', edge: '#da9454' },
  重锤: { duration: 245, count: 28, reach: 38, core: '#ffe3ad', edge: '#ed9b46' },
  爆锤: { duration: 360, count: 43, reach: 57, core: '#ffb140', edge: '#ff681d' },
  惊雷锤: { duration: 450, count: 38, reach: 58, core: '#eeffff', edge: '#76bdff' },
  天火锤: { duration: 590, count: 42, reach: 62, core: '#fffbe9', edge: '#ffd358' },
}
function impact(c: Ctx, t: number, kind: HammerKind, hammer: HammerId) {
  const effect = sparks[kind]
  const rand = randomSource(223)
  const tail = Math.max(0, t - .055)
  const travel = 1 - (1 - t) ** 3
  const trailStart = 1 - (1 - tail) ** 3
  if (t < .22) light(c, 0, 0, effect.reach * .7 * (1 - t/.22), effect.edge + 'ba')
  for (let i = 0; i < effect.count; i++) {
    const angle = rand()*Math.PI*1.14 - .07*Math.PI
    const velocity = 14 + rand()*effect.reach
    const lifetime = .4 + rand()*.6
    if (t > lifetime) continue
    const dx = Math.cos(angle)*velocity, dy = Math.sin(angle)*velocity
    const color = i%3 ? effect.core : hammerGlow[hammer] ?? effect.edge
    const x = dx*travel, y = -dy*travel + 16*t*t
    line(c,color,dx*trailStart,-dy*trailStart+16*tail*tail,x,y,i%8?1:2)
    if (kind === '惊雷锤' && i%9 === 0 && t < .48) {
      line(c,effect.edge,x*.36,y*.36,x*.65-3,y*.67)
      line(c,effect.core,x*.65-3,y*.67,x,y)
    }
  }
}

export function forgeAnchor(id: WeaponId, form: WeaponForm) {
  return placement(anvilSource(id,form))?.hit
}
function idleSway(time: number) { return Math.sin(time * 1.9) * .7 }
export function idleForgeFrame(id: WeaponId, form: WeaponForm, now: number, impacts: ForgeImpact[]) {
  if (impacts.some(hit => now - hit.at < sparks[hit.strike.kind].duration)) return null
  const time = now / 1000
  return anvilSource(id, form).frameKey?.(Math.round(idleSway(time)), time, 0) ?? 0
}
export function drawForge(c: Ctx, now: number, lift: number, impacts: ForgeImpact[], motion: number, id: WeaponId, form: WeaponForm) {
  const { width, height } = c.canvas
  c.clearRect(0,0,width,height)
  const entry=placement(anvilSource(id,form))
  if (!entry) return false
  // The background and foreground occupy the same .forge-art rectangle. Its camera
  // transform is applied by the scene, including the crop on portrait screens.
  const time=now/1000
  const last=impacts.at(-1)
  const age=last ? Math.max(0,now-last.at)/sparks[last.strike.kind].duration : 0
  const recoil = age < 1 ? Math.sin(age*21)*Math.exp(-age*11) : 0
  const sway = Math.round(idleSway(time) + recoil)
  let shine=0
  for (const hit of impacts) {
    if (hit.strike.kind==='天火锤') shine=Math.max(shine,1-Math.max(0,now-hit.at)/sparks.天火锤.duration)
  }
  const contact=drawPlacement(c,entry,{x:0,y:0,width,height},time,motion,sway,shine)
  c.save()
  c.translate(contact.x,contact.y)
  c.scale(width*3.2/1710,height*3.2/920)
  drawHammer(c,lift)
  c.restore()
  for (const hit of impacts) {
    const t=Math.max(0,now-hit.at)/sparks[hit.strike.kind].duration
    if (t>=1) continue
    const anchor=hit.anchor ?? entry.hit
    c.save()
    c.translate(anchor.x*width/1710,anchor.y*height/920)
    c.scale(width*3.2/1710,height*3.2/920)
    impact(c,t,hit.strike.kind,hit.hammer)
    c.restore()
  }
  return hammerImage.complete
}

type Blueprint = { image: HTMLCanvasElement; originX: number; originY: number }
const blueprints = new Map<string, Blueprint>()
function blueprintFor(id:WeaponId, form:WeaponForm) {
  const key = id + ':' + form
  const cached = blueprints.get(key)
  if (cached) return cached
  const sprite = canvas(260,170)
  const c = sprite.getContext('2d')!
  c.translate(100,90)
  c.rotate(-.32)
  // Reserve the full blade's space so 无字 can bloom without moving its grip.
  drawWeapon(c,id,form,0,0,id === 'wuzi' ? 1 : 0)
  // Keep objects optically centered as silhouettes change (curves, tassels,
  // pairs). Measure once instead of maintaining a second set of sprite bounds.
  const pixels = c.getImageData(0,0,sprite.width,sprite.height).data
  let left=sprite.width, top=sprite.height, right=0, bottom=0
  for(let y=0;y<sprite.height;y++) {
    for(let x=0;x<sprite.width;x++) {
      if(pixels[(y*sprite.width+x)*4+3]===0) continue
      left=Math.min(left,x)
      right=Math.max(right,x)
      top=Math.min(top,y)
      bottom=Math.max(bottom,y)
    }
  }
  const w=right-left+1, h=bottom-top+1
  const image=canvas(Math.max(w+12,140),Math.max(h+8,55))
  const offsetX = Math.floor((image.width-w)/2)-left, offsetY = Math.floor((image.height-h)/2)-top
  const bp = { image, originX: 100 + offsetX, originY: 90 + offsetY }
  if (id === 'wuzi') paintBlueprint(image, bp, id, form, 0, 0)
  else image.getContext('2d')!.drawImage(sprite,offsetX,offsetY)
  blueprints.set(key,bp)
  return bp
}

function paintBlueprint(surface: HTMLCanvasElement, bp: Blueprint, id: WeaponId, form: WeaponForm, time: number, motion: number) {
  const c = surface.getContext('2d')!
  c.clearRect(0,0,surface.width,surface.height)
  c.save()
  c.translate(bp.originX,bp.originY)
  c.rotate(-.32)
  drawWeapon(c,id,form,0,time,motion)
  c.restore()
}
let animatedSprite: HTMLCanvasElement | undefined
export function drawBlueprint(ctx:Ctx,width:number,height:number,id:WeaponId,form:WeaponForm,time?:number,motion=0):void{
  const original = originalImage(id, form)
  const surface = ctx.canvas
  surface.dataset.baseWidth ??= String(width)
  surface.dataset.baseHeight ??= String(height)
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  width = Math.round(Number(surface.dataset.baseWidth) * dpr)
  height = Math.round(Number(surface.dataset.baseHeight) * dpr)
  if (surface.width !== width) surface.width = width
  if (surface.height !== height) surface.height = height
  const changed = surface.dataset.artId !== id || surface.dataset.form !== form
  surface.dataset.artId = id
  surface.dataset.form = form
  surface.classList.toggle('original-art', !!original)
  ctx.clearRect(0,0,width,height)
  let image: HTMLImageElement | HTMLCanvasElement
  if (original) {
    if (!original.complete) {
      if (changed) original.addEventListener('load', () => {
        if (surface.isConnected && surface.dataset.artId === id && surface.dataset.form === form) drawBlueprint(ctx,width,height,id,form)
      }, { once: true })
      return
    }
    if (!original.naturalWidth) return
    image = original
  } else {
    const bp = blueprintFor(id,form)
    image = bp.image
    if (time !== undefined && (form === 'tianzhu' || id === 'yinghe' || id === 'wuzi')) {
      animatedSprite ??= canvas(image.width,image.height)
      if (animatedSprite.width !== image.width) animatedSprite.width = image.width
      if (animatedSprite.height !== image.height) animatedSprite.height = image.height
      paintBlueprint(animatedSprite, bp, id, form, time, motion)
      image = animatedSprite
    }
  }
  const scale=Math.min(width/image.width,height/image.height)
  ctx.save()
  ctx.imageSmoothingEnabled=!!original
  if (original) ctx.imageSmoothingQuality='high'
  ctx.drawImage(image,(width-image.width*scale)/2,(height-image.height*scale)/2,image.width*scale,image.height*scale)
  ctx.restore()
}
