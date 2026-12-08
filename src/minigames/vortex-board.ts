import { weapons } from '../catalog'
import { vortexCompanionEffect, type Companion } from './companion'
import { createVortex, stepVortex, vortexMaps, vortexStars, vortexStep, vortexTiers, vortexViewDepth, type VortexItem, type VortexMapId } from './vortex'
import { createVortexPainter } from './vortex-art'
import { worldPoint } from './vortex-ground'
import type { VortexTextures } from './vortex-assets'
import { arenaImageRect } from './vortex-arena'
import './vortex-board.css'

type Options = {
  map: VortexMapId
  dateKey: string
  companion: Companion | null
  onFinish: (score: number, stars: number) => void
  textures: VortexTextures
  onSwallow: (items: readonly VortexItem[]) => void
  onStopSound: () => void
  onGrow: () => void
}
type Point = { x: number; y: number }
const directions: Record<string, Point> = {
  ArrowUp:{x:0,y:-1}, KeyW:{x:0,y:-1}, ArrowDown:{x:0,y:1}, KeyS:{x:0,y:1},
  ArrowLeft:{x:-1,y:0}, KeyA:{x:-1,y:0}, ArrowRight:{x:1,y:0}, KeyD:{x:1,y:0},
}
const numerals = ['一','二','三','四','五']
const clamp = (n:number, lo:number, hi:number) => Math.max(lo,Math.min(n,hi))

export function mountVortexBoard(host: HTMLElement, options: Options) {
  const game = createVortex(options.map,options.dateKey,options.companion)
  const goals = vortexMaps[options.map].goals
  const companion = options.companion
  host.innerHTML = `<div class="vortex-board">
    <div class="vortex-readout">
      <div class="vortex-rank"><i class="vortex-eye" aria-hidden="true"></i><div><small>熔眼阶位</small><strong data-v-rank></strong></div></div>
      <div class="vortex-weight"><small>熔铁重量</small><strong><span data-v-weight>0</span><em>斤</em></strong></div>
      <div class="vortex-clock"><small>剩余时间</small><strong data-v-time></strong></div>
      <button type="button" class="vortex-stop" aria-label="暂停本局" title="暂停本局">Ⅱ</button>
    </div>
    <div class="vortex-scene">
      <canvas class="vortex-field" role="application" tabindex="0" aria-label="地火熔眼场地，鼠标跟随或方向键、WASD 移动，触屏按住拖动摇杆。"></canvas>
      <span class="vortex-condition" hidden></span>
      <span class="vortex-feedback" hidden></span>
      <div class="vortex-stick" hidden aria-hidden="true"><i></i></div>
      <div class="vortex-curtain" hidden><div><strong>熔眼已暂停</strong><button type="button" class="primary" data-v-continue>继续吞噬</button></div></div>
    </div>
    <div class="vortex-goals" aria-label="熔铁重量星级目标">
      ${goals.map((goal,index)=>`<span><i class="vortex-track"><i></i></i><b>${'★'.repeat(index+1)}</b> ${goal} 斤</span>`).join('')}
    </div>
    <p class="vortex-controls"><span class="vortex-desktop-control">鼠标跟随 · 方向键 / WASD</span><span class="vortex-touch-control">按住场地，拖动摇杆移动</span><span>比洞口小的物件会被吸近；吞大件时，把洞口移到它下方。</span></p>
    <div class="vortex-legend"><span><i class="v-pool"></i><strong>寒泉</strong>减速缩小</span><span><i class="v-meteor"></i><strong>陨铁</strong>吸附增强 5 秒</span><span><i class="v-chest"></i><strong>铁箱</strong>三阶可吞</span></div>
    ${companion?`<p class="vortex-companion">伴炉剑 · ${weapons[companion.id].name}　${companion.trait} · ${vortexCompanionEffect(companion)}</p>`:''}
    <span data-v-announce class="sr" role="status"></span>
  </div>`
  const get = <T extends HTMLElement>(q:string) => host.querySelector<T>(q)!
  const canvas = get<HTMLCanvasElement>('.vortex-field')
  const stick = get('.vortex-stick'), knob = get('.vortex-stick i')
  const curtain = get('.vortex-curtain'), resume = get<HTMLButtonElement>('[data-v-continue]')
  const stop = get<HTMLButtonElement>('.vortex-stop'), feedback = get('.vortex-feedback'), condition = get('.vortex-condition')
  const rank = get('[data-v-rank]'), weight = get('[data-v-weight]'), time = get('[data-v-time]')
  const announce = get('[data-v-announce]')
  const stars = [...host.querySelectorAll<HTMLElement>('.vortex-goals span')].map(node => ({ node, fill:node.querySelector<HTMLElement>('.vortex-track i')! }))
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  const painter = createVortexPainter(canvas, options.map, options.textures)
  const camera = { x:game.x, y:game.y, scale:1, width:1, height:1 }
  const keys = new Set<string>()
  const listeners = new AbortController(), eventOptions = {signal:listeners.signal}
  let aim: Point | null = null
  let finger: {id:number; x:number; y:number} | null = null
  let joystick = {x:0,y:0}
  let hiddenByExit = false, paused = false, done = false, disposed = false
  let request = 0, lastTime = 0, accumulator = 0, messageUntil = 0

  function updateCamera(t:number, snap=false) {
    const depth = vortexViewDepth(game.naturalRadius)
    const targetScale = Math.max(camera.width/game.width, camera.height/game.height, Math.min(camera.width,camera.height)/depth)
    const alpha = snap || reducedMotion.matches ? 1 : 1-Math.exp(-t*5)
    camera.scale += (targetScale-camera.scale)*alpha
    const halfW=camera.width/(2*camera.scale), halfH=camera.height/(2*camera.scale)
    const follow=snap?1:1-Math.exp(-t*11)
    camera.x=clamp(camera.x+(game.x-camera.x)*follow,arenaImageRect.x+halfW,arenaImageRect.x+arenaImageRect.width-halfW)
    camera.y=clamp(camera.y+(game.y-camera.y)*follow,arenaImageRect.y+halfH,arenaImageRect.y+arenaImageRect.height-halfH)
  }
  function paint() { painter.paint(game,camera,performance.now(),reducedMotion.matches) }
  function resize() {
    const {width,height}=canvas.getBoundingClientRect()
    if (!width || !height || disposed) return
    camera.width=width; camera.height=height
    const dpr=Math.min(devicePixelRatio||1,2)
    canvas.width=Math.round(width*dpr); canvas.height=Math.round(height*dpr)
    updateCamera(0,true); paint()
  }
  function label(node:HTMLElement,value:string) { if (node.textContent!==value) node.textContent=value }
  function renderHUD() {
    const seconds = Math.max(0, Math.ceil(game.duration-game.elapsed))
    label(rank,numerals[game.tier-1]+'阶 · '+vortexTiers[game.tier-1])
    label(time,Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'))
    time.classList.toggle('vortex-last', seconds<=15)
    if (weight.textContent !== String(game.weight)) {
      label(weight,String(game.weight))
      stars.forEach(({node,fill}, i) => {
        const previous=i===0 ? 0 : goals[i-1]
        fill.style.width=clamp((game.weight-previous)/(goals[i]-previous)*100,0,100)+'%'
        node.classList.toggle('earned',game.weight>=goals[i])
      })
    }
    const effects=[]
    if(game.cold)effects.push('寒泉 · 降温')
    if(game.magnetUntil>game.elapsed)effects.push('吸附增强 '+Math.ceil(game.magnetUntil-game.elapsed)+' 秒')
    condition.hidden=!effects.length
    label(condition,effects.join('　'))
    feedback.hidden=game.elapsed>=messageUntil
  }
  function resetInput() {
    keys.clear();aim=null;finger=null;joystick={x:0,y:0};stick.hidden=true
  }
  function intent() {
    if(keys.size){
      let x=0,y=0
      for(const key of keys){x+=directions[key].x;y+=directions[key].y}
      const len=Math.max(1,Math.hypot(x,y));return {x:x/len,y:y/len}
    }
    if(finger)return joystick
    if(aim){
      const target=worldPoint(camera,aim.x,aim.y)
      const x=target.x-game.x, y=target.y-game.y
      const d=Math.hypot(x,y)
      if(d>1.5)return {x:x/Math.max(12,d),y:y/Math.max(12,d)}
    }
    return {x:0,y:0}
  }
  function tick(now:number) {
    request=0
    if(disposed || done || paused || hiddenByExit || document.hidden)return
    const dt = lastTime ? Math.max(0,(now-lastTime)/1000) : 0
    lastTime=now
    accumulator+=dt
    let promoted=false
    const swallowed:VortexItem[]=[]
    const oldWeight=game.weight
    while(accumulator>=vortexStep && game.elapsed<game.duration){
      accumulator-=vortexStep
      const result=stepVortex(game,intent(),vortexStep)
      swallowed.push(...result.swallowed)
      promoted ||= result.promoted
    }
    if(swallowed.length){
      // Physics has removed these items. One render frame starts both the sound and the shrinking echoes.
      painter.consume(swallowed,performance.now())
      options.onSwallow(swallowed)
      const prefix=swallowed.length===1?swallowed[0].kind:('吞入 '+swallowed.length+' 件')
      label(feedback,prefix+'　+'+(game.weight-oldWeight));messageUntil=game.elapsed+.85
    }
    if(promoted){
      const message='升至'+numerals[game.tier-1]+'阶 · '+vortexTiers[game.tier-1]
      label(feedback,message); messageUntil=game.elapsed+1.75; announce.textContent=message; options.onGrow()
    }
    updateCamera(dt);paint();renderHUD()
    if(game.elapsed>=game.duration && !painter.swallowing){
      done=true; resetInput(); options.onFinish(game.weight,vortexStars(game)); return
    }
    request=requestAnimationFrame(tick)
  }
  function run() {
    if (!request&&!paused&&!hiddenByExit&&!disposed&&!done&&!document.hidden)request=requestAnimationFrame(tick)
  }
  function halt() {
    cancelAnimationFrame(request);request=0;lastTime=0;resetInput()
    options.onStopSound();painter.clearSwallows()
    if (!disposed) paint()
  }
  function manualPause() {
    if(disposed||done||hiddenByExit)return
    paused=true; halt();curtain.hidden=false;stop.disabled=true;canvas.inert=true
    if(!document.hidden)resume.focus({preventScroll:true})
  }
  stop.onclick=manualPause
  resume.onclick=()=>{
    if(hiddenByExit || !paused)return
    paused=false;curtain.hidden=true;stop.disabled=false;canvas.inert=false;canvas.focus({preventScroll:true});run()
  }
  window.addEventListener('blur', manualPause,eventOptions)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)manualPause()},eventOptions)
  canvas.addEventListener('keydown',e=>{
    if(!directions[e.code] || e.altKey || e.ctrlKey || e.metaKey)return
    e.preventDefault(); if(paused||hiddenByExit)return
    aim=null; keys.add(e.code)
  },eventOptions)
  window.addEventListener('keyup',e=>{keys.delete(e.code)},eventOptions)
  canvas.addEventListener('blur',()=>{keys.clear();aim=null},eventOptions)
  function localPoint(e:PointerEvent) {
    const r=canvas.getBoundingClientRect()
    return {x:e.clientX-r.left,y:e.clientY-r.top}
  }
  canvas.addEventListener('pointerdown',e=>{
    if(paused||hiddenByExit||!e.isPrimary)return
    canvas.focus({preventScroll:true})
    const p=localPoint(e)
    if(e.pointerType==='mouse'){aim=p;return}
    e.preventDefault(); canvas.setPointerCapture(e.pointerId)
    aim=null; keys.clear()
    finger={id:e.pointerId,...p};joystick={x:0,y:0}
    stick.style.left=p.x+'px';stick.style.top=p.y+'px';knob.style.transform='translate(0px,0px)';stick.hidden=false
  },eventOptions)
  canvas.addEventListener('pointermove',e=>{
    if(paused||hiddenByExit)return
    const p=localPoint(e)
    if(e.pointerType==='mouse'){aim=p;return}
    if(!finger || e.pointerId!==finger.id)return
    const x=p.x-finger.x,y=p.y-finger.y
    const len=Math.hypot(x,y),reach=29,scale=Math.max(reach,len)
    joystick=len<3?{x:0,y:0}:{x:x/scale,y:y/scale}
    knob.style.transform=`translate(${joystick.x*reach}px,${joystick.y*reach}px)`
  },eventOptions)
  function lift(e:PointerEvent) {
    if(e.pointerId!==finger?.id)return
    finger=null;joystick={x:0,y:0};stick.hidden=true
  }
  canvas.addEventListener('pointerup',lift,eventOptions)
  canvas.addEventListener('pointercancel',lift,eventOptions)
  canvas.addEventListener('lostpointercapture',lift,eventOptions)
  canvas.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')aim=null},eventOptions)
  const observer=new ResizeObserver(resize)
  observer.observe(canvas);resize();renderHUD()
  canvas.focus({preventScroll:true});run()
  return {
    setPaused(value:boolean) {
      hiddenByExit=value
      if(value)halt()
      else {(paused ? resume : canvas).focus({preventScroll:true});run()}
    },
    dispose() {
      disposed=true;halt();listeners.abort();observer.disconnect()
      stop.onclick=resume.onclick=null
    },
  }
}
