import { line, poly, rect } from '../sprite'
import { materials } from './materials'
import type { Cell, MatchHit, Special } from './match3'

type Brush = CanvasRenderingContext2D
export const marks = {row: '横向重锤', column: '纵向重锤', cross: '惊雷', fire: '天火'} as const
export const CELL = 40
export const BOARD = 8 * CELL

export const iconUrls = materials.map(({icon}) => new URL(`../assets/forge-upgrade/icons/${icon}.png`, import.meta.url).href)
const stamps: HTMLImageElement[] = []

export function loadStamps() {
  for (const [i,src] of iconUrls.entries()) {
    const prior=stamps[i]
    if(prior && (!prior.complete || prior.naturalWidth))continue
    const image=new Image()
    image.src=src
    stamps[i]=image
  }
  return Promise.all(stamps.map(image => image.decode()))
}

function anvil(c: Brush) {
  poly(c,'#8b8f96',1,9,29,9,28,12,17,13,9,15,6,14)
  poly(c,'#555c64',9,14,27,11,26,15,19,17,18,21,23,23,24,25,8,27,6,24,11,22,13,18)
  poly(c,'#727780',13,16,19,16,17,21,13,22); line(c,'#bfc0bc',3,9,27,9)
  poly(c,'#444953',8,25,20,22,24,24,23,26,8,28)
  rect(c,'#242a32',22,10,3,1)
}

export function specialMark(c: Brush, special: Special, x:number, y:number) {
  c.save()
  c.translate(x+CELL-11.8,y+CELL-8.8)
  const color=special==='cross'?'#aceaf0':special==='fire'?'#ffb36e':'#eac786'
  c.fillStyle='#443b2cf3'
  c.strokeStyle=color
  c.lineWidth=.45
  c.beginPath(); c.roundRect(0,0,9,6.6,1); c.fill(); c.stroke()
  c.lineWidth=.72
  if(special==='fire'){
    poly(c,color,2.5,4.1,4.5,1,4.7,3.1,6.7,2.5,6,5.1,4,5.6)
  } else {
    if(special!=='column')line(c,color,1.8,3.8,7,3.8,.68)
    if(special!=='row')line(c,color,4.6,1.3,4.6,5.5,.68)
    if(special==='row')line(c,color,7,3.9,7,2.2,.68)
    if(special==='column')line(c,color,4.4,1.4,6.2,1.4,.68)
  }
  c.restore()
}

export function tileForeground(c:Brush,cell:Cell,x:number,y:number,scale=1) {
  c.save()
  c.translate(x+CELL/2,y+CELL/2)
  c.scale(scale,scale)
  if(cell.terrain==='anvil') {
    c.translate(-16,-16); anvil(c)
  } else {
    const image=stamps[cell.material]
    if(image?.complete && image.naturalWidth)c.drawImage(image,-CELL/2,-CELL/2,CELL,CELL)
    if(cell.special)specialMark(c,cell.special,-CELL/2,-CELL/2)
  }
  c.restore()
}

export function terrainFrame(c:Brush,cell:Cell,x:number,y:number) {
  c.save(); c.translate(x,y)
  if (cell.terrain==='rust') {
    for(const [dx,dy] of [[2,2],[38,38]]) {
      c.save();c.translate(dx,dy);if(dx>2)c.rotate(Math.PI)
      poly(c,'#754531',0,0,16,0,13,4,4,4,4,14,0,17);rect(c,'#c18c63',1,1,2,2);c.restore()
    }
  } else if (cell.terrain==='ice') {
    poly(c,'#a8dfe62b',1,8,7,2,38,2,37,30,31,38,2,38)
    line(c,'#8dcbd091',3,6,7,2); line(c,'#99ced3a3',7,2,33,2)
    line(c,'#abdae5',28,37,35,30);line(c,'#a8d5e4a0',35,30,37,12)
    line(c,'#c4edf2b3',7,3,10,9);line(c,'#c4edf2b3',10,9,9,14)
  }
  c.restore()
}

const duration = {3:140, 4:210, 5:320} as const
export const hitDuration = (tier:3|4|5|null) => tier ? duration[tier] : 140
const cx = (i:number) => (i%8+.5)*CELL
const cy = (i:number) => (Math.floor(i/8)+.5)*CELL
const clamp01 = (n:number) => Math.max(0,Math.min(1,n))

export function hitScale(hit: MatchHit, elapsed:number) {
  if(hit.tier===3)return 1-.08*clamp01(elapsed/90)
  if(hit.tier===4)return elapsed<45 ? 1 : 1-.11*Math.sin(Math.PI*clamp01((elapsed-45)/165))
  return elapsed<108 ? 1+.045*elapsed/108 : .98
}

function goldStroke(c:Brush,x:number,y:number,ex:number,ey:number) {
  const shine=c.createLinearGradient(x,y,ex+1e-3,ey+1e-3)
  shine.addColorStop(0,'#ffbf5500'); shine.addColorStop(.75,'#ffcd78'); shine.addColorStop(1,'#fff3bd')
  c.strokeStyle=shine;c.lineWidth=1.35;c.beginPath();c.moveTo(x,y);c.lineTo(ex,ey);c.stroke()
}

export function paintHit(c:Brush,hit:MatchHit,elapsed:number,reduced:boolean) {
  const t=clamp01(elapsed/duration[hit.tier]), x=cx(hit.center), y=cy(hit.center)
  if(t>=1)return
  c.save()
  // Keep local outlines readable with reduced motion, including on multi-group waves.
  c.globalAlpha=reduced ? .85 : .55+.4*Math.sin(Math.PI*t)
  c.strokeStyle=hit.tier===3?'#eab373':hit.tier===4?'#ffcd7e':'#ffdf9e'
  c.lineWidth=reduced ? .55+(hit.tier-3)*.36 : .65
  for(const i of hit.cells){
    c.strokeRect(cx(i)-CELL/2+1,cy(i)-CELL/2+1,CELL-2,CELL-2)
  }
  if(!reduced && hit.tier===3){
    c.globalAlpha=.95*(1-t)
    for(const i of hit.cells){
      for(let p=0;p<4;p++){
        const a=(p*1.67+i)*1.91, r=8+t*15
        const sx=cx(i)+Math.cos(a)*r, sy=cy(i)+Math.sin(a)*r+2*t*t
        line(c,p%2?'#efb572':'#ffe5ac',sx,sy,sx+Math.cos(a)*2,sy+Math.sin(a)*2,.75)
      }
    }
  } else if(!reduced && hit.tier===4 && elapsed>=45) {
    const u=1-Math.pow(1-clamp01((elapsed-45)/145),2)
    for(const end of [Math.min(...hit.cells),Math.max(...hit.cells)]){
      const dx=cx(end)-x,dy=cy(end)-y
      goldStroke(c,x+dx*(1-Math.max(0,u-.32)),y+dy*(1-Math.max(0,u-.32)),x+dx*(1-u),y+dy*(1-u))
    }
  } else if(!reduced && hit.tier===5) {
    if(elapsed<108){
      const u=elapsed/108
      for(let p=0;p<18;p++){
        const a=p*2.4+u*.42,r=(22+(p%5)*4)*(1-u)
        goldStroke(c,x+Math.cos(a)*(r+4),y+Math.sin(a)*(r+4),x+Math.cos(a)*r,y+Math.sin(a)*r)
      }
    }else{
      // Hold the first bright ring for 65 ms at the chord onset.
      const u=clamp01((elapsed-173)/147), r=CELL*(.38+.65*Math.sqrt(u))
      const glow=c.createRadialGradient(x,y,0,x,y,r)
      glow.addColorStop(0,'#fff5cbe0');glow.addColorStop(.38,'#ffcb7796');glow.addColorStop(1,'#e8a64700')
      c.globalAlpha=(1-u)*.91;c.fillStyle=glow;c.fillRect(x-r,y-r,2*r,2*r)
      c.strokeStyle='#fff1b5';c.lineWidth=1.2-.7*u;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke()
      if(hit.direction==='cross'){
        for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]])goldStroke(c,x+dx*r*1.28,y+dy*r*1.28,x,y)
      }else {
        for(const sign of [-1,1]){
          const dx=hit.direction==='row'?sign*r*1.45:0,dy=hit.direction==='column'?sign*r*1.45:0
          goldStroke(c,x+dx,y+dy,x,y)
        }
      }
    }
  }
  if(hit.special && t>.78){c.globalAlpha=1;specialMark(c,hit.special,x-CELL/2,y-CELL/2)}
  c.restore()
}
