import { poly, type Ctx } from '../sprite'
import { fitsVortex, vortexMouthAspect, type VortexGame, type VortexItem, type VortexMapId } from './vortex'
import { arrivalProgress } from './vortex-arrival'
import { worldViewport, type VortexCamera } from './vortex-ground'
import { arenaImageRect } from './vortex-arena'
import { swallowClip, type VortexTextures } from './vortex-assets'
import { drawVortexProp, makeContactShadow } from './vortex-props'

type Falling = {item: VortexItem; startMs: number; contactMs: number}
const tau = Math.PI*2

function oval(c:Ctx,color:string,x:number,y:number,rx:number,ry:number) {
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fill()
}
function arc(c:Ctx,color:string,width:number,r:number,a:number,b:number) {
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(0,0,r,a,b);c.stroke()
}

function spring(c:Ctx,p:VortexGame['pools'][number],time:number) {
  c.save();c.translate(p.x,p.y);c.scale(p.radius,p.radius)
  const basin=(r:number,color:string|CanvasGradient,dy:number)=>{
    c.fillStyle=color;c.beginPath()
    for(let i=0;i<=48;i++){
      const a=i*tau/48,reach=r*(.97+.045*Math.sin(a*3+.4)+.035*Math.sin(a*5+1))
      const x=Math.cos(a)*reach,y=dy+Math.sin(a)*reach
      if(!i)c.moveTo(x,y);else c.lineTo(x,y)
    }
    c.closePath();c.fill()
  }
  basin(1.06,'#3f4945',.045); basin(1.02,'#8daca2',0)
  const water=c.createRadialGradient(-.22,.08,.05,.03,.01,1.02)
  water.addColorStop(0,'#294954');water.addColorStop(.53,'#345e64')
  water.addColorStop(.84,'#4b7a78');water.addColorStop(1,'#79a69b')
  basin(.975,water,0)
  for(let i=0;i<14;i++){
    const a=i*2.39+1,r=.71+.14*Math.sin(i)
    oval(c,i%2?'#486d68':'#6a8a7c',Math.cos(a)*r,Math.sin(a)*r,.021+i%3*.008,.015)
  }
  for(let i=0;i<3;i++){
    const phase=(time*.24+i/3)%1
    c.globalAlpha=.2+.6*Math.sin(phase*Math.PI)
    arc(c,'#a8e3d6',.018,.15+.69*phase,-2.85+i,-.8+i)
  }
  c.globalAlpha=1
  for(const [x,y,s] of [[-.78,-.64,.14],[-.57,-.86,.09],[.72,.66,.11],[.85,.45,.055],[-.34,.91,.055],[.22,-.93,.075]]) {
    poly(c,'#86a8a5',x-s,y,x-s*.4,y-s*.6,x+s*.5,y-s*.65,x+s,y,x+s*.4,y+s*.25)
    poly(c,'#b3c8b8',x-s*.7,y-.02,x-s*.4,y-s*.6,x+s*.5,y-s*.65,x+s*.1,y-.025)
  }
  c.restore()
}

function eye(c:Ctx,g:VortexGame,time:number) {
  c.save();c.translate(g.x,g.y);c.scale(g.radius,g.radius*vortexMouthAspect)
  const magnet=g.magnetUntil>g.elapsed, cold=g.cold
  const halo=c.createRadialGradient(0,0,.65,0,0,1.68)
  halo.addColorStop(0,cold?'#79d4ca60':'#ff982a90');halo.addColorStop(.48,cold?'#75bdc330':'#ed5c242f');halo.addColorStop(1,'#f3672400')
  c.fillStyle=halo;c.fillRect(-1.7,-1.7,3.4,3.4)
  if(magnet){
    for(let i=0;i<3;i++){
      const a=time*1.65+i*tau/3
      arc(c,'#ffe39aa6',.028,1.46,a,a+.82)
      oval(c,'#ffdf99',Math.cos(a+.82)*1.46,Math.sin(a+.82)*1.46,.045,.045)
    }
  }
  oval(c,'#241c23',0,.055,1.08,1.04)
  oval(c,cold?'#567d84':'#763c33',0,0,1.035,1)
  const lava=c.createRadialGradient(-.17,-.27,.16,.02,.05,1.02)
  lava.addColorStop(0,'#070d14');lava.addColorStop(.45,'#100f17');lava.addColorStop(.74,cold?'#324757':'#48232c')
  lava.addColorStop(.92,cold?'#658c98':'#ab462f');lava.addColorStop(1,cold?'#add3d1':'#f19b49')
  c.fillStyle=lava;c.beginPath();c.arc(0,0,1,0,tau);c.fill()
  // The ribbons taper as they spiral down the throat. Their broken rim travels more slowly than the core.
  for(let arm=0;arm<3;arm++){
    const a=time*1.45+arm*tau/3
    const point=(i:number,outer:boolean)=>{
      const f=i/26,r=1-.71*f-(outer?0:.015+.17*Math.pow(1-f,1.7))
      const theta=a+f*2.95
      return [Math.cos(theta)*r,Math.sin(theta)*r]
    }
    const ribbon=c.createRadialGradient(0,0,.26,0,0,1)
    ribbon.addColorStop(0,cold?'#314550':'#44222b')
    ribbon.addColorStop(.65,cold?'#79b0af':['#e98241','#c45c33','#a04d33'][arm])
    ribbon.addColorStop(1,cold?'#bbddda':['#ffd684','#ffb15b','#ed9350'][arm])
    c.fillStyle=ribbon
    c.beginPath()
    for(let i=0;i<=26;i++){const [x,y]=point(i,true);if(!i)c.moveTo(x,y);else c.lineTo(x,y)}
    for(let i=26;i>=0;i--){const [x,y]=point(i,false);c.lineTo(x,y)}
    c.closePath();c.fill()
    arc(c,cold?'#cef0df':'#ffe39c',.037,1,a-.59,a-.15)
    arc(c,cold?'#9fcfd1':'#e77b3d',.043,.86,a+.5,a+.86)
  }
  oval(c,'#0b0c12',0,-.01,.32,.26)
  for(let i=0;i<7;i++) {
    const phase=(i*.218+time*.55)%1, a=i*2.4+time*.65,r=1.02+phase*.30
    const x=Math.cos(a)*r,y=Math.sin(a)*r-phase*.26,size=.015+.023*(1-phase)
    oval(c,cold?'#c6e8de':i%3?'#ffc26f':'#fff0b0',x,y,size,size*(1+phase))
  }
  c.restore()
}

function meteorLight(c:Ctx,item:VortexItem,time:number,flight:number) {
  c.save();c.translate(item.x,item.y);c.scale(item.radius,item.radius)
  const pulse=.5+.5*Math.sin(time*5)
  if(flight>0) {
    arc(c,'#ffc378aa',.12,1.45+.16*pulse,0,tau)
    for(let i=0;i<4;i++) {
      const a=i*tau/4
      c.save();c.rotate(a);c.fillStyle='#ffd698';c.fillRect(1,0,.69,.1);c.restore()
    }
  }else{
    const halo=c.createRadialGradient(0,0,.3,0,0,2)
    halo.addColorStop(0,'#ff9b4766');halo.addColorStop(1,'#ff7a3000');c.fillStyle=halo;c.fillRect(-2,-2,4,4)
    for(let i=0;i<3;i++){const a=time+i*tau/3; arc(c,'#f9bc65',.08,1.15+pulse*.18,a,a+.51)}
  }
  c.restore()
}

export function createVortexPainter(canvas:HTMLCanvasElement,map:VortexMapId,{background, props}:VortexTextures) {
  const c=canvas.getContext('2d')!
  const shadow = makeContactShadow()
  const visibleItems: VortexItem[] = []
  const falling:Falling[]=[]
  function paint(g:VortexGame,cam:VortexCamera,nowMs:number,reducedMotion:boolean) {
    if(!cam.width||!cam.height)return
    const motion=reducedMotion?0:g.elapsed
    const view = worldViewport(cam)
    const sx = canvas.width / view.width, sy = canvas.height / view.height
    c.setTransform(sx, 0, 0, sy, -view.x * sx, -view.y * sy)
    c.imageSmoothingEnabled = true
    const visible=(x:number,y:number,r:number)=>Math.abs(x-cam.x)<=view.width/2+r&&Math.abs(y-cam.y)<=view.height/2+r
    c.drawImage(background,arenaImageRect.x,arenaImageRect.y,arenaImageRect.width,arenaImageRect.height)
    for(const pool of g.pools)if(visible(pool.x,pool.y,pool.radius*1.15))spring(c,pool,motion)
    visibleItems.length = 0
    for (const item of g.items) {
      const reach = item.radius * 1.5 + Math.max(0, item.landAt - g.elapsed) * 72
      if (visible(item.x, item.y, reach)) visibleItems.push(item)
    }
    // Sort the visible copies so a cart in front can cover a stall behind it.
    visibleItems.sort((a,b) => (a.y + a.radius * .55) - (b.y + b.radius * .55))
    for (const item of visibleItems) {
      const arrival = arrivalProgress(item, g.elapsed)
      if (!arrival) continue
      const r = item.radius * (reducedMotion ? 1 : .96 + .04 * arrival)
      const size = r * 2.58
      const flight=Math.max(0,item.landAt-g.elapsed)
      const shadowY = item.y + (item.tier === 1 ? .08 : .4) * r
      c.globalAlpha = arrival
      c.drawImage(shadow, item.x - .84*r, shadowY - .26*r, 2.06*r, .85*r)
      if(item.kind==='天火陨铁'){
        meteorLight(c,item,motion,flight)
        const x=item.x+flight*32,y=item.y-flight*50
        if(flight>0&&!reducedMotion) {
          poly(c,'#fe9b4e88',x-5,y-1,x+13,y-25,x+4,y+2)
          poly(c,'#ffcf7788',x-2,y-3,x+7,y-17,x+2,y)
        }
        drawVortexProp(c,props,item.kind,x,y,size)
      } else {
        const fits = fitsVortex(g, item)
        c.globalAlpha = arrival * (fits ? 1 : .92)
        drawVortexProp(c,props,item.kind,item.x,item.y,size)
        if(item.kind==='藏宝铁箱'&&fits){
          const a=motion*1.5+item.id
          oval(c,'#ffe3a0',item.x+Math.cos(a)*r*.83,item.y+Math.sin(a)*r*.48,1.4,1.4)
        }
      }
    }
    c.globalAlpha = 1
    eye(c,g,motion)
    for(let i=falling.length-1;i>=0;i--){
      const {item,startMs,contactMs}=falling[i]
      const f=Math.max(0,(nowMs-startMs)/contactMs)
      if(f>=1){falling.splice(i,1);continue}
      const dx=item.x-g.x,dy=item.y-g.y, distance=Math.hypot(dx,dy)*(1-f)
      const a=Math.atan2(dy,dx)+(reducedMotion?0:f*2.7)
      const x=g.x+Math.cos(a)*distance,y=g.y+Math.sin(a)*distance
      c.globalAlpha=1-f*.68
      drawVortexProp(c,props,item.kind,x,y,item.radius*2.58*(1-f),reducedMotion?0:f*3.2)
      if(!reducedMotion) {
        for(let j=0;j<3;j++){
          const t=a+j*2.15,spread=g.radius*(.12+.43*f),r=g.radius*(1-f)*.055
          oval(c,j%2?'#ffd58e':'#e0814b',x+Math.cos(t)*spread,y+Math.sin(t)*spread-f*g.radius*.28,r,r)
        }
      }
      c.globalAlpha=1
    }
  }
  return {
    paint,
    consume(items: readonly VortexItem[], startMs: number) {
      for (const item of items) falling.push({item,startMs,contactMs:swallowClip(map,item).contactMs})
    },
    clearSwallows() { falling.length = 0 },
    get swallowing() { return falling.length > 0 },
  }
}
