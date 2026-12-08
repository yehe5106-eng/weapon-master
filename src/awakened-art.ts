import type { WeaponForm } from './catalog'
import { poly, rect, type Ctx } from './sprite'
import { seals } from './weapon-seals'

type PaintedId = keyof typeof seals
export type BladePart = 'both' | 'main' | 'companion'
type Point = readonly [number, number]
type Sprite = { image: HTMLCanvasElement; stars: Point[] }

const left = 72, top = 60, width = 220, height = 120, density = 2
const sprites = new Map<string, Sprite>()

// centres of the metal faces (not the empty space between the paired blades)
const pairLayout = {
  rishi: { guards: [[7,-8],[0,8]], marks: [[53,-19],[55,13]], main: [48,-7], companion: [55,2] },
  biyi: { guards: [[-4,-10],[1,10]], marks: [[32,-14],[37,12]], main: [36,-1], companion: [38,1] },
  cuoying: { guards: [[-16,-10],[19,13]], marks: [[35,-16],[49,16]], main: [54,0], companion: [30,0] },
} as const

function makeSprite(id: PaintedId, form: WeaponForm, part: BladePart, contact: Point, paint: (ctx: Ctx) => void): Sprite {
  const image = document.createElement('canvas')
  image.width = width*density
  image.height = height*density
  const c = image.getContext('2d', {willReadFrequently: true})!
  c.setTransform(density,0,0,density,left*density,top*density)
  c.save(); paint(c); c.restore()
  if (form === 'base') return {image, stars: []}
  const pixels = c.getImageData(0,0,image.width,image.height)
  const rgba = pixels.data
  const [enamel, design] = seals[id]
  const royal = form === 'tianzhu'
  const edgeTint=royal ? [255,241,180] : [255,210,121]
  const bevelTint=[188,125,56]
  const enamelRGB = [1,3,5].map(start => parseInt(enamel.slice(start,start+2),16))
  const upper = new Int16Array(image.width).fill(image.height)
  const lower = new Int16Array(image.width).fill(-1)
  let tip = 0
  // The obsidian blade has a translucent purple aura behind its solid edge.
  const metalAlpha = id === 'guixu' ? 245 : 32

  // Gild each contiguous piece of metal. Edges on both sides of an open
  // window get their own bevel; no operation here changes a pixel's alpha.
  for (let x=(left+4)*density; x<image.width; x++) {
    let y=0
    while (y<image.height) {
      const alpha = (row: number) => rgba[4*(row*image.width+x)+3]
      while (y<image.height && alpha(y)<metalAlpha) y++
      const start=y
      while (y<image.height && alpha(y)>=metalAlpha) y++
      if (start===y) continue
      upper[x]=Math.min(upper[x],start); lower[x]=y-1; tip=x
      for (let v=start; v<y; v++) {
        const depth=Math.min(v-start,y-1-v)/density
        const edge=depth < (royal ? 1.4 : 1.05)
        const bevel=depth < (royal ? 3.1 : 1.8)
        const tint=edge ? edgeTint : bevelTint
        const opacity=edge ? (royal ? .95 : .86) : bevel ? .69 : (royal ? .15 : .06)
        const offset=(v*image.width+x)*4
        for (let ch=0; ch<3; ch++) {
          const tone=tint[ch]*.88+enamelRGB[ch]*.12
          rgba[offset+ch]+=(tone-rgba[offset+ch])*opacity
        }
      }
    }
  }
  c.putImageData(pixels,0,0)
  c.globalCompositeOperation='source-atop'
  const pair=id==='rishi' || id==='biyi' || id==='cuoying' ? pairLayout[id] : undefined
  const guards: readonly Point[] = id==='shuangshenglian' ? [[1,-6],[1,6]] :
    pair && part==='both' ? pair.guards : [[1,0]]
  for (const [x,y] of guards) {
    const r=royal ? 5 : 3.7
    poly(c,'#6c472c', x-r-1,y, x,y-r-2, x+r+1,y, x,y+r+2)
    poly(c,'#f9ce76', x-r,y, x,y-r-1, x+r,y, x,y+r+1)
    poly(c,'#447e77', x-r+1,y, x,y-r+1, x+r-1,y, x,y+r-1)
    poly(c,enamel, x-r+1,y, x,y-r+1, x+1,y, x,y+2)
    rect(c,'#fff6ce',x-1,y-2,2,2)
  }
  const stars: Point[]=[]
  if (royal) {
    const marks: readonly Point[] = id==='shuangshenglian' ? [[contact[0],-contact[1]],contact] :
      pair ? (part==='both' ? pair.marks : [pair[part]]) : [contact]
    const path=new Path2D(design)
    for (const [x,y] of marks) {
      c.save()
      c.translate(x,y)
      c.rotate(id==='yueya' ? -.29 : -.04)
      const wide=id==='yueya'||id==='cangye'||pair ? 1.02 : 1.55
      const thin=['huilang','guanchao','suoyun','fengzhen'].includes(id) ? .33 : .66
      c.scale(wide, id==='shuangshenglian' && y<0 ? -thin : thin)
      c.translate(-15,-9)
      c.lineJoin=c.lineCap='round'
      c.lineWidth=3.6; c.strokeStyle='#473a32'; c.stroke(path)
      c.lineWidth=1.9; c.strokeStyle=enamel; c.stroke(path)
      c.restore()
    }
    // Position stars beyond each column's outermost contour so negative
    // spaces (window holes, channels and key rings) remain completely open.
    const positions=part==='both' ? [.18,.43,.69,.89] : [.32,.77]
    positions.forEach((fraction,i) => {
      const x=Math.round(left*density+(tip-left*density)*fraction)
      const above=i%2===0
      let edge=above ? image.height : -1
      for (let u=x-4*density;u<=x+4*density;u++) {
        edge=above ? Math.min(edge,upper[u]) : Math.max(edge,lower[u])
      }
      if (edge>=0 && edge<image.height) stars.push([x/density-left,edge/density-top+(above ? -8 : 8)])
    })
  }
  return {image, stars}
}

export function paintWeaponSprite(c: Ctx, id: PaintedId, form: WeaponForm, part: BladePart, frame: number,
  contact: Point, time: number, paint: (ctx: Ctx) => void) {
  const key=`${id}:${form}:${part}:${frame}`
  let sprite=sprites.get(key)
  if (!sprite) {
    sprite=makeSprite(id,form,part,contact,paint)
    if (sprites.size>=32) sprites.delete(sprites.keys().next().value!)
    sprites.set(key,sprite)
  }
  c.save()
  c.imageSmoothingEnabled=false
  c.drawImage(sprite.image,-left,-top,width,height)
  for (const [i,[x,y]] of sprite.stars.entries()) {
    c.globalAlpha=.7+.3*Math.cos(time*2+i*1.7)
    const reach=i%2 ? 2 : 3
    const enamel=seals[id][0]
    rect(c,enamel,x-reach,y,reach*2+1,1)
    rect(c,enamel,x,y-reach-1,1,reach*2+3)
    rect(c,'#fff4ce',x-1,y-1,2,2)
  }
  c.restore()
}
