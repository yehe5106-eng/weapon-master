import { weapons } from '../catalog'
import { companionEffect, type Companion } from './companion'
import { createMatch3, playSwap, starsFor, type Cell, type MatchTier } from './match3'
import { BOARD, CELL, hitDuration, hitScale, iconUrls, loadStamps, marks, paintHit, terrainFrame, tileForeground } from './match3-art'
import { materials } from './materials'
import './match3-board.css'

type BoardOptions = {
  stage: number
  dateKey: string
  companion: Companion | null
  onFinish: (score: number, stars: number) => void
  onClear: (tier: MatchTier) => void
}
const terrainNames = {plain:'', rust:'铁锈封锁', ice:'冻铁', anvil:'固定铁砧'}
const arrowDeltas: Record<string,readonly [number,number]> = {
  ArrowUp: [0,-1], ArrowDown: [0,1], ArrowLeft: [-1,0], ArrowRight: [1,0],
}
const star = '★'
const accessibleName = (cell:Cell) => [
  cell.terrain==='anvil'?'':materials[cell.material].name, cell.special && marks[cell.special], terrainNames[cell.terrain],
].filter(Boolean).join(' · ')

export function mountMatchBoard(host: HTMLElement, options: BoardOptions) {
  const game = createMatch3(options.stage, options.dateKey, options.companion)
  const initialMoves = game.moves
  const matchQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  const obstacles = [...new Set(game.board.map(cell=>cell.terrain))]
  const goals = game.goals
  const topGoal = goals[2]

  host.innerHTML = `<div class="melt-game">
    <section class="melt-station" aria-label="熔炼台">
      <div class="melt-readout">
        <div class="melt-furnace"><div class="melt-temperature"><span>炉温</span><strong data-heat></strong><small> / ${topGoal}</small></div>
          <div class="melt-gauge" role="meter" aria-label="炉温" aria-valuemin="0" aria-valuemax="${topGoal}"><i></i>
            ${goals.map((value,i)=>`<span style="left:${value/topGoal*100}%" title="${i+1} 星 · ${value} 炉温"></span>`).join('')}
          </div>
          <div class="melt-thresholds" aria-label="星级炉温目标">${goals.map((value,i)=>`<span style="left:${100*value/topGoal}%" aria-label="${i+1}星需要${value}炉温"><b>${star.repeat(i+1)}</b> ${value}</span>`).join('')}</div>
        </div>
        <div class="melt-moves"><span>剩余步数</span><strong data-moves></strong></div>
      </div>
      <div class="melt-rim"><div class="melt-surface">
        <canvas width="640" height="640" aria-hidden="true"></canvas>
        <div class="melt-input" role="group" aria-label="熔炉棋盘，8 行 8 列。方向键移格，回车或空格依次选中相邻的两块。">
          ${Array.from({length:64},(_,i)=>`<button type="button" tabindex="${i===0?'0':'-1'}" data-cell="${i}"></button>`).join('')}
        </div>
      </div></div>
      <div class="melt-ledger"><span class="melt-rating" aria-label="当前零星"></span><span data-message aria-live="polite" aria-atomic="true"></span></div>
    </section>
    <aside class="melt-notes" aria-label="熔炉手册">
      <section class="melt-materials"><h3>入炉材料</h3><ul>${materials.map((s,i)=>`<li><img data-stamp="${i}" src="${iconUrls[i]}" alt="" width="512" height="512"><span>${s.name}</span></li>`).join('')}</ul></section>
      <section><h3>熔炼手法</h3><p>点击或拖动相邻材料，横竖连成三枚即可熔掉。<br>无匹配的交换会退回原位。</p>
        <dl class="melt-recipes"><div><dt><i class="pattern pattern-four" aria-hidden="true"></i>直线四连</dt><dd><b>重锤</b> · 清行或列</dd></div><div><dt><i class="pattern pattern-cross" aria-hidden="true"></i>L / T 相连</dt><dd><b>惊雷</b> · 十字清除</dd></div><div><dt><i class="pattern pattern-five" aria-hidden="true"></i>直线五连</dt><dd><b>天火</b> · 熔尽同材</dd></div></dl>
        <p class="melt-combo">两枚特殊块相换可合击。</p>
      </section>
      ${obstacles.some(t=>t!=='plain')?`<section><h3>本关炉况</h3><p>${[obstacles.includes('rust')?'铁锈封格，熔掉相邻材料即可解封。':'',obstacles.includes('ice')?'冻铁第一次受热破冰，再次匹配即可熔掉。':'',obstacles.includes('anvil')?'铁砧固定在炉中，隔开下落的材料。':''].join('')}</p></section>`:''}
      ${options.companion?`<section class="melt-companion"><div class="melt-sword-seal" aria-hidden="true"></div><div><h3><small>伴炉剑</small> ${weapons[options.companion.id].name}</h3><p>${options.companion.trait} · ${companionEffect(options.companion)}</p></div></section>`:''}
    </aside>
  </div>`
  const get = <T extends HTMLElement>(q:string) => host.querySelector<T>(q)!
  const surface = get<HTMLCanvasElement>('.melt-surface > canvas')
  const ctx = surface.getContext('2d')!
  const grid = get('.melt-input'), status = get('[data-message]')
  const heatLabel = get('[data-heat]'), movesLabel = get('[data-moves]'), gauge = get('.melt-gauge')
  const fill = get('.melt-gauge i'), rating = get('.melt-rating')
  const buttons = [...grid.querySelectorAll<HTMLButtonElement>('button')]
  const ironPlate = document.createElement('canvas')
  const plate = ironPlate.getContext('2d')!
  function makePlate(width:number) {
    ironPlate.width = ironPlate.height = width
    plate.setTransform(width/BOARD,0,0,width/BOARD,0,0)
    plate.fillStyle='#171c1a';plate.fillRect(0,0,BOARD,BOARD)
    for (let i=0;i<64;i++) {
      const x=i%8*CELL, y=Math.floor(i/8)*CELL
      const grad=plate.createLinearGradient(x,y,x+CELL*.8,y+CELL)
      grad.addColorStop(0,i%3?'#383d3b':'#3c403e');grad.addColorStop(1,'#252a28')
      plate.fillStyle=grad;plate.beginPath();plate.roundRect(x+.55,y+.55,CELL-1.1,CELL-1.1,1.1);plate.fill()
      plate.strokeStyle='#515651';plate.lineWidth=.35;plate.stroke()
      plate.fillStyle='#171b187a';plate.fillRect(x+1,y+CELL-1.75,CELL-2,.65)
    }
  }
  let focused = 0, selected = -1, busy = true, disposed = false, animation = 0, paused = false, wave = 0
  let drag: { pointerId:number; index:number; x:number; y:number } | null = null

  function updateHUD(heat:number) {
    heatLabel.textContent=String(heat); movesLabel.textContent=String(game.moves)
    movesLabel.title=`起始 ${initialMoves} 步`
    const stars=goals.filter(g=>heat>=g).length
    rating.textContent=star.repeat(stars)+'☆'.repeat(3-stars)
    rating.setAttribute('aria-label',`当前 ${stars} 星`)
    gauge.setAttribute('aria-valuenow',String(Math.min(heat,topGoal)))
    gauge.setAttribute('aria-valuetext',`${heat} 炉温，${stars} 星`)
    fill.style.width=Math.min(100,100*heat/topGoal)+'%'
  }
  function updateInputs() {
    for (const [i,b] of buttons.entries()) {
      b.setAttribute('aria-label',`第 ${Math.floor(i/8)+1} 行，第 ${i%8+1} 列，${accessibleName(game.board[i])}`)
      b.setAttribute('aria-pressed',String(i===selected))
    }
    grid.setAttribute('aria-busy',String(busy))
  }
  function focusCell(i:number,focus=true) {
    buttons[focused].tabIndex=-1; focused=i; buttons[i].tabIndex=0
    if (focus) buttons[i].focus({preventScroll:true})
  }

  type Motion = { offset?: (i:number)=>[number,number]; scale?: (i:number)=>number; opacity?: (i:number)=>number; falling?: boolean }
  function draw(board:Cell[], motion:Motion={}) {
    ctx.setTransform(surface.width/BOARD,0,0,surface.height/BOARD,0,0)
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
    ctx.drawImage(ironPlate,0,0,BOARD,BOARD)
    for (let i=0;i<64;i++) {
      const x=i%8*CELL, y=Math.floor(i/8)*CELL
      const [dx,dy]=motion.offset?.(i)??[0,0]
      ctx.save()
      if(motion.falling && dy<0) {
        let first=i
        while(first>=8 && board[first-8].terrain==='plain') first-=8
        const top=Math.floor(first/8)*CELL
        ctx.beginPath();ctx.rect(x,top,CELL,BOARD-top);ctx.clip()
      }
      ctx.globalAlpha=motion.opacity?.(i)??1
      tileForeground(ctx,board[i],x+dx,y+dy,motion.scale?.(i)??1)
      ctx.restore()
    }
    for(let i=0;i<64;i++) if(board[i].terrain!=='plain') terrainFrame(ctx,board[i],i%8*CELL,Math.floor(i/8)*CELL)
  }
  type Animation = {elapsed:number;last:number;duration:number;paint:(t:number)=>void;then:()=>void}
  let active:Animation|undefined
  function renderFrame(now:number) {
    animation=0
    if(!active || disposed || paused)return
    active.elapsed+=Math.max(0,now-active.last)
    active.last=now
    const t=Math.min(1,active.elapsed/active.duration)
    active.paint(t)
    if(t<1)animation=requestAnimationFrame(renderFrame)
    else {
      const next=active.then
      active=undefined
      next()
    }
  }
  function animate(duration:number, paint:(t:number)=>void, then:()=>void) {
    if(disposed)return
    active={elapsed:0,last:performance.now(),duration,paint,then}
    paint(0)
    animation=requestAnimationFrame(renderFrame)
  }
  let currentHeat=0
  function swap(from:number,to:number) {
    if(busy||disposed||paused)return
    const before=game.board.slice()
    selected=-1; busy=true
    const result=playSwap(game,from,to)
    grid.setAttribute('aria-busy','true')
    const dx=(to%8-from%8)*CELL, dy=(Math.floor(to/8)-Math.floor(from/8))*CELL
    const exchange=(amount:number)=>draw(before,{offset:i=>i===from?[dx*amount,dy*amount]:i===to?[-dx*amount,-dy*amount]:[0,0]})
    if(!result.valid) {
      status.textContent='未形成连线，步数保留。'
      animate(matchQuery.matches?40:180,t=>exchange(matchQuery.matches?0:Math.sin(Math.PI*t)*.6),()=>{busy=false;draw(game.board);updateInputs()})
      return
    }
    updateHUD(currentHeat)
    function cascade(n:number) {
      const f=result.frames[n]
      if (!f) {
        busy=false; currentHeat=game.heat
        draw(game.board); updateHUD(currentHeat); updateInputs()
        if(result.shuffled)status.textContent='炉材已重排，可以继续熔炼。'
        if(game.moves===0) {busy=true;options.onFinish(game.heat,starsFor(game))}
        return
      }
      const cleared=new Set(f.cleared)
      const reduced=matchQuery.matches, duration=hitDuration(f.tier)
      const hitByCell = new Map(f.groups.flatMap(group => group.cells.map(i=>[i,group] as const)))
      // The wave starts in the frame that paints the first outline or gathering sparks.
      // Special releases without a matched group still animate, and keep their own clear area.
      surface.dataset.wave=String(++wave)
      surface.dataset.tier=f.tier==null ? '' : String(f.tier)
      if(f.tier)options.onClear(f.tier)
      currentHeat+=f.heat;updateHUD(currentHeat)
      status.textContent=(n?`连锁 ×${n+1}`:'熔炼')+` · 炉温 +${f.heat}`
      animate(duration,t=>{
        const ms=t*duration
        draw(f.board,{
          scale:i=>{
            const hit=hitByCell.get(i)
            return !reduced && hit ? hitScale(hit,ms) : 1
          },
          opacity:i=>{
            if(!cleared.has(i))return 1
            const hit=hitByCell.get(i)
            const local=ms/(hit ? hitDuration(hit.tier) : duration)
            return Math.max(0,Math.min(1,(1-local)/.28))
          },
          offset:i=>{
            const hit=hitByCell.get(i)
            if(reduced || hit?.tier!==4 || ms<45 || ms>185)return [0,0]
            // Translate the struck run by at most two CSS pixels.
            const recoil=2*BOARD/(surface.clientWidth||BOARD)*Math.sin((ms-45)/140*Math.PI*2)*(1-(ms-45)/140)
            return hit.direction==='column'?[recoil,0]:[0,recoil]
          },
        })
        for(const i of f.cleared){
          if(hitByCell.has(i))continue
          const x=i%8*CELL+1,y=Math.floor(i/8)*CELL+1
          ctx.strokeStyle=reduced?'#d8b379':`rgba(245,193,113,${.75*(1-t)})`
          ctx.lineWidth=.7;ctx.strokeRect(x,y,CELL-2,CELL-2)
        }
        for(const hit of f.groups)paintHit(ctx,hit,ms,reduced)
      },()=>animate(reduced?60:200,t=>{
        const remaining=reduced?0:1-t*t
        draw(f.after,{falling:true,offset:i=>[0,-CELL*(f.falls[i]||0)*remaining]})
      },()=>cascade(n+1)))
    }
    animate(matchQuery.matches?30:110,t=>exchange(matchQuery.matches?0:t),()=>cascade(0))
  }
  const neighbor=(a:number,b:number)=>Math.abs(a%8-b%8)+Math.abs(Math.floor(a/8)-Math.floor(b/8))===1
  function select(i:number) {
    if(disposed||busy||paused||i<0||i>=64)return
    const cell=game.board[i]
    if(cell.terrain!=='plain') {
      status.textContent=cell.terrain==='rust'?'铁锈封格，先熔掉邻格材料。':cell.terrain==='ice'?'冻铁已锁定，可配成连线破冰。':'铁砧固定，无法移动。'
      return
    }
    if (selected!==-1 && neighbor(selected,i)) {swap(selected,i);return}
    selected=selected===i?-1:i
    updateInputs()
    status.textContent=selected===-1?'选中一块材料开始交换。':`已选${accessibleName(cell)}，再选相邻材料。`
  }
  function indexAt(x:number,y:number) {
    const r=grid.getBoundingClientRect()
    const col=Math.floor(8*(x-r.left)/r.width),row=Math.floor(8*(y-r.top)/r.height)
    return col>=0&&col<8&&row>=0&&row<8?row*8+col:-1
  }
  grid.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||busy||disposed||paused)return
    const i=indexAt(e.clientX,e.clientY)
    if(i<0)return
    e.preventDefault(); focusCell(i)
    drag={pointerId:e.pointerId,index:i,x:e.clientX,y:e.clientY}
    grid.setPointerCapture(e.pointerId)
  }
  grid.onpointerup=e=>{
    if(!drag||drag.pointerId!==e.pointerId)return
    const {index,x,y}=drag;drag=null
    const dx=e.clientX-x,dy=e.clientY-y
    const threshold=grid.getBoundingClientRect().width/8*.32
    if(Math.max(Math.abs(dx),Math.abs(dy))<threshold){select(index);return}
    const next=index+(Math.abs(dx)>=Math.abs(dy)?Math.sign(dx):Math.sign(dy)*8)
    if(next<0||next>=64||!neighbor(index,next))return
    if(game.board[index].terrain!=='plain'||game.board[next].terrain!=='plain') {
      select(game.board[index].terrain==='plain'?next:index);return
    }
    focusCell(next); swap(index,next)
  }
  grid.onpointercancel=grid.onlostpointercapture=()=>{drag=null}
  grid.onclick=e=>{
    if(e.detail!==0)return // Pointer taps and swipes both finish in pointerup.
    const b=(e.target as HTMLElement).closest<HTMLButtonElement>('button[data-cell]')
    if(b) {focusCell(Number(b.dataset.cell));select(focused)}
  }
  grid.onkeydown=e=>{
    const delta=arrowDeltas[e.key]
    if(!delta)return
    e.preventDefault();e.stopPropagation()
    const col=focused%8+delta[0],row=Math.floor(focused/8)+delta[1]
    if(col>=0&&col<8&&row>=0&&row<8)focusCell(row*8+col)
  }
  function resize() {
    const width=Math.round(surface.getBoundingClientRect().width*(devicePixelRatio||1))
    if(!width || (surface.width===width && ironPlate.width===width))return
    surface.width=surface.height=width
    makePlate(width)
    if(active)active.paint(Math.min(1,active.elapsed/active.duration))
    else draw(game.board)
  }
  const observer=new ResizeObserver(resize)
  observer.observe(surface)
  updateHUD(game.heat);updateInputs();resize()
  void loadStamps().then(()=>{
    if(disposed)return
    busy=false
    draw(game.board);updateInputs()
  }).catch(()=>{
    if(!disposed)status.textContent='材料图像未载入，请重新打开熔炉。'
  })
  focusCell(0,false)
  return {
    setPaused(value:boolean) {
      if(disposed || paused===value)return
      paused=value;drag=null
      cancelAnimationFrame(animation)
      if(!value) {
        focusCell(focused)
        if(active){active.last=performance.now();animation=requestAnimationFrame(renderFrame)}
      }
    },
    dispose() {
      disposed=true;active=undefined;drag=null
      cancelAnimationFrame(animation);observer.disconnect()
      grid.onpointerdown=grid.onpointerup=grid.onpointercancel=grid.onlostpointercapture=null
      grid.onclick=null;grid.onkeydown=null
    },
  }
}
