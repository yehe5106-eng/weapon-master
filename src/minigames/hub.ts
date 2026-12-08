import { weaponIds, weapons, type WeaponId } from '../catalog'
import type { Game } from '../save'
import { todayKey } from '../daily'
import { icon, paintIcons } from '../icons'
import { companionFor, companionEffect, vortexCompanionEffect } from './companion'
import { mountMatchBoard } from './match3-board'
import { mountVortexBoard } from './vortex-board'
import { vortexDuration, vortexMaps, type VortexMapId, type VortexItem } from './vortex'
import { stageNames, type MatchTier } from './match3'
import { dailyCoinLimit, dailyRunLimit, stageCount, wageStatus, type WorkyardMode } from './wages'
import { assetUrl, loadVortexTextures, vortexAssets, type VortexTextures } from './vortex-assets'
import { paintWorkyard } from './workyard-art'
import './hub.css'

type Actions = {
  game: () => Game
  settle: (mode: WorkyardMode, stage: number, score: number, stars: number) => Promise<{coins: number; bonus: number} | null>
  prime: () => void
  prepareMatch: () => Promise<void>
  clear: (tier: MatchTier) => void
  stopMatch: () => void
  prepareVortex: (map: VortexMapId) => Promise<void>
  swallow: (map: VortexMapId, items: readonly VortexItem[]) => void
  stopVortex: () => void
  grow: () => void
  leave: () => void
}
const ranks = ['基础', '名器', '天铸'] as const
const stageLabel = (stage: number) => stage ? `第 ${stage} 关 · ${stageNames[stage]}` : '铁铺日常'

export function createWorkyard(dialog: HTMLDialogElement, actions: Actions) {
  dialog.innerHTML = `<div class="modal-top"><h2 id="workyard-title">${icon('anvil')}<span></span></h2><button type="button" class="close" aria-label="关闭炉外杂役">×</button></div>
    <div class="workyard-body"></div>
    <div class="workyard-exit" hidden><p>离开本局？本局步数和炉温将清空，今日炉薪次数保留。</p><div><button type="button" class="outline-button" data-job="quit">离开本局</button><button type="button" class="primary" data-job="resume">继续熔炼</button></div></div>`
  const body = dialog.querySelector<HTMLElement>('.workyard-body')!
  const heading = dialog.querySelector<HTMLElement>('h2 span')!
  const exit = dialog.querySelector<HTMLElement>('.workyard-exit')!
  const closeButton = dialog.querySelector<HTMLButtonElement>('.close')!
  let view: 'menu' | 'setup' | 'playing' | 'saving' | 'result' = 'menu'
  let stage = 0
  let mode: WorkyardMode = 'match3'
  let map: VortexMapId = 'workshop'
  const gameTitle = () => mode === 'match3' ? '百炼熔金' : '地火熔眼'
  const arenaName = () => mode === 'match3' ? stageLabel(stage) : vortexMaps[map].name
  const settlementTitle = () => mode === 'match3' ? '熔炼结算' : '熔眼结算'
  let chosen: WeaponId | null = null
  let board: {dispose(): void; setPaused?(paused: boolean): void} | undefined
  let receipt: {score: number; stars: number; coins: number; bonus: number} | undefined
  let pending: {score: number; stars: number} | undefined
  let writing = false
  let midnight: number | undefined

  function shell(next: typeof view, title: string, html: string) {
    view = next
    dialog.dataset.view = next
    dialog.dataset.mode = mode
    heading.textContent = title
    exit.hidden = true
    body.inert = false
    closeButton.disabled = next === 'saving' && writing
    body.innerHTML = html
    dialog.scrollTop = 0
  }
  function wages() {
    const state = wageStatus(actions.game().minigames)
    return `<div class="yard-wages" aria-label="今日炉薪">
      <div>${icon('box')}<strong>今日炉薪</strong></div><span>余 <b>${state.remainingRuns}</b> / ${dailyRunLimit} 次</span><span>已领 <b>${dailyCoinLimit - state.remainingCoins}</b> / ${dailyCoinLimit} 铸币</span></div>`
  }
  function menu() {
    shell('menu','炉外杂役',`${wages()}<div class="yard-jobs">
      <button type="button" class="yard-card melt-card" data-job="setup"><canvas aria-hidden="true"></canvas><span class="job-copy"><strong>百炼熔金</strong><span>调换炉料，连锁生温。</span><b>进入熔炉　→</b></span></button>
      <button type="button" class="yard-card vortex-card" data-job="vortex"><canvas aria-hidden="true"></canvas><span class="job-copy"><strong>地火熔眼</strong><span>游走吞铁，从一簇火星长为洪炉。</span><b>进入外场　→</b></span></button></div>`)
    body.querySelectorAll<HTMLCanvasElement>('.yard-card canvas').forEach((c,i) => paintWorkyard(c, i === 0))
    paintIcons(dialog)
  }
  function setup(focus?: string) {
    const game = actions.game()
    const owned = weaponIds.filter(id => game.records[id])
    if (chosen && !game.records[chosen]) chosen = null
    const companion = companionFor(game, chosen)
    const {clearedStages, threeStarStages, best} = game.minigames
    const {remainingRuns, remainingCoins} = wageStatus(game.minigames)
    const paid = remainingRuns > 0 && remainingCoins > 0
    if (stage > 1 && !clearedStages.includes(stage - 1)) stage = 1
    const melt = mode === 'match3'
    const picker = melt ? `<fieldset><legend>选炉</legend><div class="yard-tabs">
          <button type="button" data-job="daily" aria-pressed="${!stage}">铁铺日常</button>
          <button type="button" data-job="stages" aria-pressed="${!!stage}">熔金十二关</button></div>
          ${stage ? `<div class="stage-grid">${Array.from({length:stageCount}, (_,i) => {
            const n = i+1, locked = n > 1 && !clearedStages.includes(n-1)
            return `<button type="button" data-stage="${n}" ${locked?'disabled':''} aria-pressed="${n===stage}" aria-label="第 ${n} 关 ${stageNames[n]}${locked?'，需先通过上一关':''}"><b>${String(n).padStart(2,'0')}</b><small>${threeStarStages.includes(n)?'★★★':clearedStages.includes(n)?'已过':locked?'未开':'可挑战'}</small></button>`
          }).join('')}</div><p>${stageLabel(stage)} · ${paid ? '一星开启下一关' : '练习只记最高炉温'}</p>` : `<p>${todayKey()} · ${paid ? '每日同盘，可重复挑战' : '练习只记最高炉温'}</p>`}
        </fieldset>` : `
        <fieldset><legend>选择外场</legend><div class="yard-maps">${Object.entries(vortexMaps).map(([id, field]) =>
          `<button type="button" data-map="${id}" aria-pressed="${map===id}"><img src="${assetUrl(vortexAssets(id as VortexMapId).card)}" alt="" width="640" height="258" draggable="false"><strong>${field.name}</strong></button>`).join('')}</div>
          <p>${vortexMaps[map].description}</p><p>限时 ${vortexDuration(companion)} 秒 · 一至三星需 ${vortexMaps[map].goals.join(' / ')} 斤</p></fieldset>`
    shell('setup',gameTitle(),`${wages()}
      <div class="yard-config">${picker}
        <fieldset class="yard-companion"><legend>伴炉剑</legend>
          <label><span class="sr">选择一柄已铸成的伴炉剑</span><select id="yard-companion"><option value="">独自入炉</option>${owned.map(id => `<option value="${id}" ${id===chosen?'selected':''}>${weapons[id].name} · ${ranks[companionFor(game,id)!.tier]}</option>`).join('')}</select></label>
          <p>${companion ? `<b>${companion.trait}</b>　${melt ? companionEffect(companion) : vortexCompanionEffect(companion)}` : owned.length ? '可携已铸成的剑，按历史最高品阶获得被动加成。' : '首铸任意一柄剑后，即可携剑入炉。'}</p>
        </fieldset>
      </div><p class="yard-payout-rule">一至三星分别领 1、2、3 铸币。${melt && stage ? '首获三星的 2 币赏金计入本局上限。' : '今日炉薪领完后，练习仍可刷新最高纪录。'}</p><div class="yard-start"><span>${melt ? '最高炉温' : '最高熔铁重量'} <b>${best[mode]}</b>${melt ? '' : ' 斤'}</span><button type="button" class="primary" data-job="start">${paid ? (melt ? '开炉熔金' : '唤起熔眼') : '免费练习'}</button></div>`)
    paintIcons(dialog)
    if (focus) body.querySelector<HTMLElement>(focus)?.focus({preventScroll:true})
  }
  function play(textures?: VortexTextures) {
    const playingMap = map
    board?.dispose()
    pending = receipt = undefined
    actions.prime()
    shell('playing',arenaName(),'')
    const options = {
      dateKey: todayKey(), companion: companionFor(actions.game(),chosen),
      onFinish(score: number, stars: number) {
        if (view !== 'playing') return
        pending = {score, stars}
        void finish()
      },
    }
    board = textures
      ? mountVortexBoard(body, {...options, map: playingMap, textures, onSwallow: items => actions.swallow(playingMap, items), onStopSound: actions.stopVortex, onGrow: actions.grow})
      : mountMatchBoard(body, {...options, stage, onClear: actions.clear})
    body.querySelector<HTMLElement>('[data-cell="0"], canvas[tabindex="0"]')?.focus({preventScroll:true})
  }
  async function start(button: HTMLButtonElement) {
    button.disabled = true
    button.setAttribute('aria-busy','true')
    let textures: VortexTextures | undefined
    if (mode === 'vortex') {
      const label = button.textContent
      button.textContent = '准备外场…'
      button.parentElement?.querySelector('[role="alert"]')?.remove()
      try {
        const [ready] = await Promise.all([loadVortexTextures(map), actions.prepareVortex(map)])
        textures = ready
      } catch {
        if (button.isConnected && dialog.open) {
          const warning = document.createElement('span')
          warning.setAttribute('role','alert')
          warning.textContent = '外场图像未能载入，请重试。'
          button.before(warning)
          button.textContent = label
          button.disabled = false
          button.removeAttribute('aria-busy')
        }
        return
      }
    } else {
      actions.stopMatch()
      await actions.prepareMatch()
    }
    // Closing the dialog or changing the selection replaces the original start button.
    if (dialog.open && button.isConnected) play(textures)
  }
  function warmVortex() {
    void loadVortexTextures(map).catch(() => {})
    void actions.prepareVortex(map)
  }
  async function finish() {
    if (!pending || writing) return
    const completed = pending
    board?.dispose(); board = undefined
    writing = true
    shell('saving',settlementTitle(),'<p class="yard-save" role="status">正在记入炉薪簿…</p>')
    let result: Awaited<ReturnType<Actions['settle']>> = null
    try { result = await actions.settle(mode,stage,completed.score,completed.stars) }
    finally { writing = false; closeButton.disabled = false }
    if (!result) {
      shell('saving',settlementTitle(),'<p class="yard-save" role="alert">本局尚未入账，请重试保存。</p><button type="button" class="primary" data-job="retry">重新结算</button>')
      return
    }
    receipt = {...completed, ...result}
    pending = undefined
    showResult()
  }
  function showResult() {
    if (!receipt) return
    const r = receipt
    const stars = '★'.repeat(r.stars)+'☆'.repeat(3-r.stars)
    shell('result',settlementTitle(),`<div class="yard-result"><span class="yard-stars" aria-label="${r.stars} 星">${stars}</span>
      <h3>${arenaName()}</h3><p>${mode === 'match3' ? '最终炉温' : '熔铁重量'} <strong>${r.score}</strong>${mode === 'vortex' ? ' 斤' : ''}</p></div>
      <div class="yard-pay"><b>${r.coins ? '本局炉薪已入账' : r.stars ? '练习结算' : mode === 'match3' ? '炉温未达一星' : '重量未达一星'}</b><strong>+${r.coins} 铸币</strong></div>
      ${r.bonus ? `<p class="yard-note">本次入账含首获三星赏金 ${r.bonus} 铸币。</p>` : ''}
      ${wages()}<div class="yard-result-actions"><button type="button" class="primary" data-job="again">再来一局</button><button type="button" class="outline-button" data-job="setup">${mode === 'match3' ? '换关或换剑' : '换场或换剑'}</button><button type="button" class="light" data-job="leave">返回工坊</button></div>`)
    paintIcons(dialog)
    body.querySelector<HTMLButtonElement>('[data-job="again"]')?.focus({preventScroll:true})
  }
  function requestClose() {
    if (view === 'saving' && writing) return
    if (view === 'playing' || (view === 'saving' && pending)) {
      board?.setPaused?.(true)
      if (mode === 'match3') actions.stopMatch()
      exit.hidden = false
      body.inert = true
      exit.querySelector('p')!.textContent = pending ? '本局尚未入账，离开将放弃本次结算。' : mode === 'match3' ? '离开本局？本局步数和炉温将清空，今日炉薪次数保留。' : '离开外场？本局熔铁重量将清空，今日炉薪次数保留。'
      exit.querySelector<HTMLButtonElement>('[data-job="resume"]')!.textContent = pending ? '返回结算' : mode === 'match3' ? '继续熔炼' : '返回外场'
      exit.querySelector<HTMLButtonElement>('[data-job="resume"]')!.focus()
    } else dialog.close()
  }
  function sync() {
    if (!dialog.open) return
    if (view === 'menu') menu()
    else if (view === 'setup') setup()
    else if (view === 'result') showResult()
  }
  function watchDay() {
    clearTimeout(midnight)
    const tomorrow = new Date()
    tomorrow.setHours(24,0,0,0)
    midnight = window.setTimeout(() => { sync(); if (dialog.open) watchDay() },tomorrow.getTime()-Date.now()+40)
  }
  closeButton.onclick = requestClose
  dialog.addEventListener('cancel', event => {
    event.preventDefault()
    if (!exit.hidden) exit.querySelector<HTMLButtonElement>('[data-job="resume"]')!.click()
    else requestClose()
  })
  dialog.addEventListener('close', () => {
    clearTimeout(midnight)
    actions.stopMatch()
    board?.dispose(); board = undefined
    pending = receipt = undefined
    body.replaceChildren(); actions.leave()
  })
  dialog.addEventListener('change', event => {
    const control = event.target
    if (control instanceof HTMLSelectElement && control.id === 'yard-companion') {
      chosen = weaponIds.find(id => id === control.value) ?? null
      setup('#yard-companion')
    }
  })
  dialog.addEventListener('click', event => {
    const b = (event.target as HTMLElement).closest<HTMLButtonElement>('button')
    if (!b || b.disabled) return
    if (b.dataset.stage) { stage = Number(b.dataset.stage); setup(`[data-stage="${stage}"]`); return }
    if (b.dataset.map && b.dataset.map in vortexMaps) {
      map = b.dataset.map as VortexMapId
      warmVortex()
      setup(`[data-map="${map}"]`)
      return
    }
    switch (b.dataset.job) {
      case 'vortex': mode = 'vortex'; warmVortex(); setup(`[data-map="${map}"]`); break
      case 'setup':
        if (view === 'menu') mode = 'match3'
        if (mode === 'match3') void actions.prepareMatch()
        setup(mode === 'vortex' ? `[data-map="${map}"]` : stage ? '[data-job="stages"]' : '[data-job="daily"]')
        break
      case 'daily': stage = 0; setup('[data-job="daily"]'); break
      case 'stages': stage = Math.min(stageCount,actions.game().minigames.clearedStages.length+1); setup('[data-job="stages"]'); break
      case 'start': case 'again': void start(b); break
      case 'retry': void finish(); break
      case 'quit': case 'leave': dialog.close(); break
      case 'resume':
        body.inert = false
        exit.hidden = true
        if (board?.setPaused) board.setPaused(false)
        else (body.querySelector<HTMLElement>('[tabindex="0"], [data-job="retry"]') ?? closeButton).focus({preventScroll:true})
        break
    }
  })
  return {
    open() {
      if (dialog.open) return
      const game = actions.game()
      chosen = game.records[game.selected] ? game.selected : weaponIds.find(id => game.records[id]) ?? null
      menu(); dialog.showModal(); watchDay()
      body.querySelector<HTMLButtonElement>('[data-job="setup"]')!.focus({preventScroll:true})
    },
    sync,
  }
}
