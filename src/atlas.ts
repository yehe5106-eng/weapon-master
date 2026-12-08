import { chapters, weaponDescription, weaponForm, weaponFormLabel, weapons, weaponIds, type WeaponForm, type WeaponId } from './catalog'
import { canClaim, collectionState, forgedCount, stageOf, type Game } from './save'
import { drawBlueprint } from './art'
import { illustratedBladeAngle, drawWeaponAura, hasWeaponAura } from './tianzhu-aura'
import { createReveal } from './tianzhu-reveal'
import { rating } from './forge'
import { chronicleList } from './chronicles'
import { traitCard } from './trait-card'
import { icon } from './icons'

const numbers = ['一', '二', '三', '四']
const accents = ['#9cc9b3', '#e1b178', '#aebbe5', '#c8a4db']
const forms = ['base', 'mingqi', 'tianzhu'] as const
type Actions = {
  game: () => Game
  leave: () => void
  claim: (chapter: number) => Promise<boolean>
  equip: (id: WeaponId) => Promise<void>
  best: (id: WeaponId) => void
  replaySound: () => { enabled: boolean; audio?: AudioContext }
  keeper: (id: WeaponId) => Promise<boolean>
}

export function createAtlas(host: HTMLElement, actions: Actions) {
  host.innerHTML = `
    <div class="atlas-top"><div><h1>四十锋剑谱</h1><p id="atlas-progress"></p></div><button class="outline-button" id="leave-atlas">返回工坊</button></div>
    <div class="atlas-rail" aria-label="主线进度"><i></i></div>
    <nav class="chapter-tabs" aria-label="选择章节"></nav>
    <section class="atlas-section panel"><div class="atlas-section-head"><div><h2 id="chapter-title"></h2><p id="chapter-goal"></p></div><button id="chapter-claim" class="claim-button"></button></div><div class="folio-grid"></div></section>
    <dialog class="folio-dialog" aria-labelledby="folio-name"><div class="modal-top"><h2 id="folio-name"></h2><button class="close" aria-label="关闭剑谱详情">×</button></div><div class="folio-detail"></div></dialog>
    <dialog class="folio-replay" aria-labelledby="folio-replay-name"><div class="modal-top"><h2 id="folio-replay-name"></h2><button class="close" aria-label="返回剑谱详情">×</button></div>
      <div class="replay-stage"><button class="reveal-screen" type="button" aria-label="返回剑谱详情" hidden><video preload="none" playsinline disablepictureinpicture aria-hidden="true"></video><canvas width="1250" height="668" aria-hidden="true"></canvas></button></div></dialog>`
  const find = <T extends HTMLElement = HTMLElement>(query: string) => host.querySelector<T>(query)!
  const tabs = find('.chapter-tabs'), grid = find('.folio-grid')
  const dialog = find<HTMLDialogElement>('dialog'), detail = find('.folio-detail')
  const replayDialog = find<HTMLDialogElement>('.folio-replay')
  const replay = createReveal(find<HTMLButtonElement>('.reveal-screen'), true)
  const claimButton = find<HTMLButtonElement>('#chapter-claim')
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let chapter = 0, inspecting: WeaponId | null = null, previewStart = -Infinity
  let previewForm: WeaponForm = 'base', lastPreviewAt = 0
  tabs.innerHTML = chapters.map((ch, i) => `<button data-chapter="${i}" style="--accent:${accents[i]}"><small>第${numbers[i]}章</small><strong>${ch.name}</strong><span></span></button>`).join('')
  find('#leave-atlas').onclick = actions.leave
  find('.close').onclick = () => dialog.close()
  function closeReplay() {
    replay.cancel()
    if (replayDialog.open) {
      replayDialog.close()
      detail.querySelector<HTMLButtonElement>('[data-action="replay"]')?.focus({preventScroll:true})
    }
  }
  find('.folio-replay .close').onclick = closeReplay
  replayDialog.addEventListener('cancel', event => { event.preventDefault(); closeReplay() })
  replayDialog.addEventListener('keydown', replay.handleSkipKey)

  function refresh() {
    if (host.hidden) return
    const game = actions.game(), count = forgedCount(game)
    find('#atlas-progress').innerHTML = `<span>已铸成 ${count} / ${weaponIds.length} 款</span>` + (game.keeper ? `<span>四十锋主 · 镇坊剑「${weapons[game.keeper].name}」</span>` : '')
    find('.atlas-rail i').style.width = `${count / weaponIds.length * 100}%`
    for (const [i, button] of [...tabs.querySelectorAll('button')].entries()) {
      const n = chapters[i].ids.filter(id => game.records[id]).length
      button.setAttribute('aria-pressed', String(i === chapter))
      button.querySelector('span')!.textContent = canClaim(game, i) ? '可领取' : i < game.claimedChapters ? `${n} / 10` : '待解锁'
    }
    host.style.setProperty('--accent', accents[chapter])
    const ch = chapters[chapter], ready = canClaim(game, chapter)
    find('#chapter-title').textContent = `第${numbers[chapter]}章 · ${ch.name}`
    let goal: string
    if (count === 40) goal = game.keeper ? '四十款已集齐，可回工坊自由重铸。' : '四十款已集齐。选一件成品为镇坊剑，即可获得「四十锋主」称号。'
    else if (ready) goal = '本章十款剑胚已开放领取。'
    else if (chapter >= game.claimedChapters) goal = `累计首铸 ${chapter * 10} 款后开放领取，当前 ${count} 款。`
    else goal = `本章首铸 ${ch.ids.filter(id => game.records[id]).length} / 10 款` + (chapter < 3 ? ` · 累计首铸 ${(chapter+1)*10} 款开放下一章。` : ' · 集齐后可选镇坊剑。')
    find('#chapter-goal').textContent = goal
    claimButton.hidden = !ready
    claimButton.textContent = '领取本章十款剑胚'
    grid.innerHTML = ch.ids.map(id => {
      const w = weapons[id], state = collectionState(game, chapter, id), entry = game.records[id]
      return `<button class="folio-entry" data-id="${id}" data-state="${state}" aria-label="${w.name}，${state}"><div class="folio-art"><canvas width="260" height="124" aria-hidden="true"></canvas></div><div class="folio-info"><strong>${w.name}</strong><small>${w.kind}</small></div><div class="folio-meta"><span>${state}</span>${game.keeper === id ? '<b>镇坊剑</b>' : entry ? `<b>${entry.best.score} · ${rating(entry.best.score)}</b>` : ''}</div></button>`
    }).join('')
    for (const [i, canvas] of [...grid.querySelectorAll('canvas')].entries()) {
      const id = ch.ids[i]
      drawBlueprint(canvas.getContext('2d')!,canvas.width,canvas.height,id,weaponForm(id,game.records[id]?.best.score ?? 0))
    }
  }

  function inspect(id: WeaponId, preferred?: WeaponForm) {
    const game = actions.game(), weapon = weapons[id], entry = game.records[id]
    inspecting = id; previewStart = -Infinity
    const bestForm = weaponForm(id, entry?.best.score ?? 0)
    const bestIndex = forms.indexOf(bestForm)
    previewForm = preferred && forms.indexOf(preferred) <= bestIndex ? preferred : bestForm
    find('#folio-name').textContent = weapon.name
    detail.innerHTML = `<div class="blueprint folio-preview"><canvas width="500" height="210" aria-label="${weapon.name}外观"></canvas></div>
      ${entry ? `<div class="folio-forms" role="group" aria-label="回看已解锁形态">${forms.map((form, i) => {
        const locked = i > bestIndex
        let label = weaponFormLabel(id, form)
        if (form !== 'base') {
          const rank = form === 'mingqi' ? '名器' : '天铸'
          label = locked ? `${rank} <span>(${form === 'mingqi' ? 70 : 130} 解锁)</span>` : `${rank} · <span>${label}</span>`
        }
        return `<button type="button" data-form="${form}" aria-pressed="${form === previewForm}" ${locked ? 'disabled' : ''}>${label}</button>`
      }).join('')}</div>` : ''}
      ${bestForm === 'tianzhu' ? `<button type="button" class="outline-button" data-action="replay" ${previewForm === 'tianzhu' ? '' : 'hidden'}>${reducedMotion.matches ? '查看天铸定格' : '重观天铸显剑'}</button>` : ''}
      <div class="folio-caption"><b>${weapon.kind}</b><span>${collectionState(game,chapter,id)}</span></div><p class="folio-description">${weaponDescription(id,previewForm)}</p>
      <div class="trait-card">${traitCard(id)}</div>
      ${chronicleList(game.chronicles[id], id)}
      ${id === 'wuzi' ? '<button class="outline-button" data-action="swing">挥动预览</button>' : ''}
      ${entry ? `<button class="record-link" data-action="best">查看最佳成品 <b>${entry.best.score} 武力 · ${rating(entry.best.score)}</b></button>` : ''}
      ${forgedCount(game) === 40 && entry ? `<button data-action="keeper" class="claim-button" ${game.keeper === id ? 'disabled' : ''}>${game.keeper === id ? '已选为镇坊剑' : '选为镇坊剑'}</button>` : ''}
      ${chapter < game.claimedChapters ? `<button class="primary" data-action="equip" ${stageOf(game) === 'forging' && game.selected !== id ? 'disabled' : ''}>${stageOf(game) === 'forging' ? game.selected === id ? '继续打剑' : '收锤后可换剑' : '选中并返回工坊'}</button>` : ''}`
    paintPreview(performance.now())
    if (!dialog.open) dialog.showModal()
  }
  function animatedPreview(id: WeaponId) {
    return previewStart !== -Infinity || (!reducedMotion.matches &&
      (id === 'yinghe' || id === 'hongchou' || (previewForm === 'tianzhu' && hasWeaponAura(id))))
  }
  function paintPreview(now: number) {
    if (!inspecting) return
    const canvas = find<HTMLCanvasElement>('.folio-preview canvas')
    const progress = Math.min(1, (now - previewStart) / 950)
    if (progress === 1) previewStart = -Infinity
    lastPreviewAt = now
    const ctx = canvas.getContext('2d')!
    drawBlueprint(ctx, canvas.width, canvas.height, inspecting, previewForm,
      animatedPreview(inspecting) ? now / 1000 : undefined, progress < 1 ? Math.sin(progress * Math.PI) : 0)
    if (previewForm === 'tianzhu' && hasWeaponAura(inspecting) && !reducedMotion.matches) {
      ctx.save()
      ctx.globalCompositeOperation = 'destination-over'
      ctx.translate(canvas.width / 2, canvas.height / 2)
      ctx.rotate(illustratedBladeAngle)
      const unit = Math.min(canvas.width * .009, canvas.height * .027)
      ctx.scale(unit, unit)
      drawWeaponAura(ctx, inspecting, now / 1000)
      ctx.restore()
    }
  }
  detail.onclick = async event => {
    const id = inspecting
    if (!id) return
    const button = (event.target as HTMLElement).closest('button')
    if (!button || button.disabled) return
    const form = forms.find(form => form === button.dataset.form)
    if (form) {
      previewForm = form
      previewStart = -Infinity
      for (const option of detail.querySelectorAll('button[data-form]')) option.setAttribute('aria-pressed', String(option === button))
      find('.folio-description').textContent = weaponDescription(id, form)
      const replayButton = detail.querySelector<HTMLButtonElement>('[data-action="replay"]')
      if (replayButton) replayButton.hidden = form !== 'tianzhu'
      paintPreview(performance.now())
      return
    }
    switch (button.dataset.action) {
      case 'replay': {
        if (previewForm !== 'tianzhu' || (actions.game().records[id]?.best.score ?? 0) < 130) break
        find('#folio-replay-name').textContent = `${weapons[id].name} · ${weaponFormLabel(id,'tianzhu')}`
        const {enabled, audio} = actions.replaySound()
        replayDialog.showModal()
        void replay.start(id, enabled, audio, () => {}, closeReplay)
        break
      }
      case 'swing': previewStart = performance.now(); break
      case 'best': dialog.close(); actions.best(id); break
      case 'equip': dialog.close(); await actions.equip(id); break
      case 'keeper':
        if (await actions.keeper(id)) { refresh(); inspect(id, previewForm) }
        break
    }
  }
  tabs.onclick = event => {
    const tab = (event.target as HTMLElement).closest('button')
    if (tab) { chapter = Number(tab.dataset.chapter); refresh() }
  }
  grid.onclick = event => {
    const button = (event.target as HTMLElement).closest('button')
    if (button) inspect(button.dataset.id as WeaponId)
  }
  claimButton.onclick = async () => { if (await actions.claim(chapter)) refresh() }
  return {
    open(page: number) { chapter = page; host.hidden = false; refresh(); tabs.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus({preventScroll:true}) },
    close() { closeReplay(); if (dialog.open) dialog.close(); host.hidden = true },
    refresh() { refresh(); if (dialog.open && inspecting) inspect(inspecting, previewForm) },
    animate(now: number) {
      if (replay.active) replay.tick()
      else if (dialog.open && inspecting && now - lastPreviewAt >= 1000 / 30 && animatedPreview(inspecting)) paintPreview(now)
    },
  }
}
