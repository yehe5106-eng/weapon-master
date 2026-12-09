import { createWorkyard } from './minigames/hub'
import { settleMatch, settleVortex } from './minigames/wages'
import { createWorkshopSound } from './workshop-sound'
import './style.css'
import { createReveal } from './tianzhu-reveal'
import { forgeCamera } from './forge-camera'
import { drawBlueprint, drawForge, forgeAnchor, idleForgeFrame, type ForgeImpact } from './art'
import { HammerRhythm, contactDeadline, hammerLift, timing, type HammerMotion } from './rhythm'
import { crossesTianzhu, hammerIds, hammers, rating, strikeCount, tiers, type FireChoice, type HammerId, type LoggedStrike, type Strike } from './forge'
import { armDailyFire, dailyComplete, dailySeed, ensureDaily, nextDailyBout, rewindDailyStrike, strikeDaily, todayKey } from './daily'
import { createDailyDialog } from './daily-dialog'
import { chronicleList, escapeChronicleText } from './chronicles'
import { canCopyPoster, exportSwordPoster } from './poster'
import { traitCard } from './trait-card'
import { createAtlas } from './atlas'
import { canFulfillCommission, claimBailout, fulfillCommission, needsBailout, refreshCommissions, smeltCurrentSword, smeltYield, type Commission } from './commissions'
import { chapters, weaponDescription, weaponForm, weaponIds, weapons, type WeaponForm, type WeaponId } from './catalog'
import { originalImage } from './weapon-art'
import { armFire, canClaim, claimChapter, designateKeeper, equipHammer, exportGame, flushCloudSave, forgedCount, freshGame, importGame, isGameStorageEvent, loadGame, parseGameBackup, rewindStrike, saveChange, selectWeapon, stageOf, startForge, strikeGame, syncFromCloud, type Game } from './save'
import { icon, paintIcons } from './icons'

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const tierMarkup = tiers.map(t => `<li style="--tier:${t.color}" data-rank="${t.name}"><div><b>${t.name}</b><small>${t.min}–${t.max}</small></div></li>`).join('')
$('app').innerHTML = `
<header><div class="mast"><div class="brand"><span class="mark">${icon('hammer')}</span><strong>武器大师</strong><span class="brand-en">WEAPON MASTER</span></div><div class="utilities"><button id="open-daily" type="button" aria-haspopup="dialog">${icon('spark')}<span>今日炉火</span></button><button id="open-workyard" type="button" aria-haspopup="dialog">${icon('anvil')}<span>炉外杂役</span></button><button id="open-save" type="button" aria-haspopup="dialog">存档</button><button id="sound" aria-pressed="true"></button></div></div></header>
<main id="workshop" aria-label="锻造工坊">
  <section class="rack panel" aria-labelledby="rack-title"><div class="rack-heading"><div class="rack-label"><h2 id="rack-title">${icon('sword')}剑架</h2><span id="coin-balance"></span><span id="ember-balance" title="低阶成品回炉可积攒余烬，满 3 点自动凝成 1 铸币"></span></div><div class="rack-tools"><p id="rack-status"></p><select id="rack-chapter" aria-label="剑架章节">${chapters.map((ch,i)=>`<option value="${i}">${ch.name}</option>`).join('')}</select></div></div>
    <div class="rack-grid">${weaponIds.map(id => `<button class="rack-item" data-weapon="${id}" aria-label="${weapons[id].name}"><canvas id="rack-${id}" width="208" height="102" aria-hidden="true"></canvas><span>${weapons[id].name}</span></button>`).join('')}</div>
    <div class="hammer-armory" role="group" aria-labelledby="armory-title"><h2 id="armory-title">${icon('hammer')}铁铺锻锤</h2>
      <div class="hammer-options">${hammerIds.map(id => `<button type="button" data-hammer="${id}"><strong>${hammers[id].name}</strong><span class="hammer-status"></span><small>${hammers[id].description}</small></button>`).join('')}</div>
    </div>
  </section>
  <button class="milestone" id="milestone" hidden></button>
  <section id="daily-banner" hidden aria-labelledby="daily-banner-title">
    <div><h2 id="daily-banner-title">${icon('spark')}今日炉火试炼中<span id="daily-seed"></span></h2><p id="daily-hammer"></p></div>
    <ol id="daily-progress" aria-label="三炉试炼进度"></ol><button id="leave-daily" class="outline-button">暂离返回工坊</button>
  </section>
  <div class="workbench">
    <section class="station panel" aria-label="锻造台">
      <div class="scene-slot" id="scene-slot"><div class="scene" id="scene">
        <div class="forge-art">
          ${['background', 'mingqi', 'tianzhu'].map((name, i) => `<div class="forge-photo ${i ? 'rank-backdrop' : ''}" ${i ? `data-rank="${i === 1 ? '名器 绝锋 神兵' : '天铸'}"` : ''}>
            <img src="${new URL(`./assets/forge-${name}.webp`, import.meta.url).href}" alt="" width="1710" height="920" draggable="false">
            <img class="clean-plate" src="${new URL(`./assets/forge-clear-${name}.webp`, import.meta.url).href}" alt="" width="1710" height="920" draggable="false">
          </div>`).join('')}
          <canvas id="forge" tabindex="-1" aria-keyshortcuts="Space Escape 1 2 R" aria-label="山间铁铺中的青禾、铁砧与锻锤"></canvas><div id="impact" aria-hidden="true"></div>
        </div>
        <span class="place">${icon('pin')}山间铁铺</span><button id="expand" class="expand" aria-label="框内全景预览" title="框内全景预览">${icon('expand')}</button>
        <button type="button" id="tianzhu-reveal" class="reveal-screen" aria-label="天铸显剑，轻点跳过" hidden><video preload="auto" playsinline disablepictureinpicture aria-hidden="true"></video><canvas width="1250" height="668" aria-hidden="true"></canvas></button>
      </div></div>
      <div class="controls"><div class="stamp-heading"><h2>${icon('hammer')}<span id="forge-mode">六锤定器</span></h2><span id="hammer-badge"></span><small id="stamp-count"></small></div>
      <ol class="hammer-stamps" id="stamps" aria-label="按落锤顺序排列的锤印"></ol>
      <section id="forge-tactics" aria-labelledby="tactics-title" hidden>
        <div class="tactics-heading"><h2 id="tactics-title">${icon('spark')}炉火择机</h2><span id="fire-status"></span></div>
        <div class="tactic-options">
          <button type="button" data-fire="surge" aria-keyshortcuts="1"><strong>[1] 鼓风催火</strong><small>剔除平锤，提高爆锤以上几率<br>爆锤以上 +3，稳锤过热 −4</small></button>
          <button type="button" data-fire="quench" aria-keyshortcuts="2"><strong>[2] 寒泉淬定</strong><small>剔除平锤，依前锤抬高保底<br>最高保底重锤，稳固 +3</small></button>
          <button type="button" id="rewind-strike" aria-keyshortcuts="R" hidden><strong>[R] 回风重敲 <span id="rewind-count"></span></strong><small id="rewind-detail"></small></button>
        </div>
      </section>
      <button class="primary" id="action"></button></div>
    </section>
    <aside class="dossier panel">
      <div class="panel-heading"><h2>${icon('sword')}兵器档案</h2>
        <button id="open-atlas" class="atlas-link" title="打开四十锋剑谱">${icon('book')}剑谱 <small id="total-progress"></small></button>
        <span id="keeper-title" hidden></span>
      </div>
      <div class="dossier-inner"><div class="blueprint"><i></i><i></i><i></i><i></i><canvas id="blueprint" width="400" height="200" aria-label="青禾剑全貌"></canvas></div>
      <div class="sword-name"><h3 id="weapon-name"></h3><span id="weapon-kind"></span></div><p class="description" id="weapon-detail"></p>
      <div class="trait-card" id="weapon-trait"></div>
      <dl><div><dt>累计武力</dt><dd class="power" id="power">0</dd></div><div><dt>当前评级</dt><dd id="rank">未评级</dd></div><div><dt>已打锤数</dt><dd id="count">0 <small>锤</small></dd></div></dl>
      <div class="collection" id="collection" hidden><div class="collection-title"><h2>${icon('book')}铸造档案</h2><small id="times"></small></div><button id="best"></button><button id="recent"></button></div>
      <section class="journal"><h2>${icon('list')}逐锤记录</h2><div id="history"></div></section><section id="chronicles" hidden></section></div>
    </aside>
  </div>
  <section class="commissions panel" id="commissions" aria-labelledby="commissions-title" hidden>
    <div class="commissions-heading"><h2 id="commissions-title">${icon('book')}江湖求剑帖</h2><p>按帖铸剑，或以本次成品应帖。交割可获铸币，剑谱最高纪录永久保留。</p>
      <button class="outline-button" id="refresh-commissions">重张求剑帖 · 1 铸币</button></div>
    <div class="commission-grid" id="commission-list"></div>
  </section>
  <section class="ranks panel"><div class="rank-header"><h2>评级图谱</h2><span>按累计武力定阶</span></div><ol>${tierMarkup}</ol></section>
</main>
<main id="atlas" hidden aria-label="四十锋剑谱"></main>
<p id="save-error" role="alert" hidden></p>
<div role="status" aria-live="polite" class="sr" id="announce"></div>
<dialog id="result" aria-labelledby="result-title"><div class="modal-top"><h2 id="result-title">${icon('spark')}铸造完成</h2><button class="close" aria-label="关闭成品卡">×</button></div><div id="card"></div></dialog>
<dialog id="workyard" aria-labelledby="workyard-title"></dialog>
<dialog id="daily-dialog" aria-labelledby="daily-title"></dialog>
<dialog id="save-dialog" aria-labelledby="save-title"><div class="modal-top"><h2 id="save-title">存档管理</h2><button class="close" id="close-save" type="button" aria-label="关闭存档管理" autofocus>×</button></div>
  <div class="save-body"><p>导出 JSON 备份，再到新网址或另一台设备上导入。</p>
    <p class="save-current"><strong>当前网址的存档</strong><span id="save-current-progress"></span></p>
    <div class="save-actions"><button class="outline-button" id="export-save" type="button">导出存档</button><button class="outline-button" id="choose-save" type="button">选择存档文件</button></div>
    <input id="save-file" type="file" accept=".json,application/json" hidden>
    <p id="save-status" role="status"></p>
    <section id="save-preview" aria-labelledby="save-preview-title" hidden><h3 id="save-preview-title">导入预览</h3><p id="backup-file"></p>
      <dl><div><dt>备份进度</dt><dd id="backup-progress"></dd></div><div><dt>本机进度</dt><dd id="local-progress"></dd></div></dl>
      <p>导入会替换本机的全部游戏进度。需要保留时请先导出本机存档。</p>
      <button class="primary" id="import-save" type="button">确认覆盖本机存档</button>
    </section>
  </div></dialog>`

let game = freshGame()
let busy = false
let dailyMode = false

function bench(saved = game) {
  const daily = dailyMode ? saved.daily : null
  const bout = daily?.bouts[daily.activeBout]
  const selected = bout?.weaponId ?? saved.selected
  const current = bout?.sword ?? saved.current
  return {
    selected, current, equippedHammer: daily?.hammer ?? saved.equippedHammer,
    formScore: current?.score ?? saved.records[selected]?.best.score ?? 0,
    stage: bout ? (bout.sword.strikes.length === bout.sword.cap ? 'finished' : 'forging') : stageOf(saved),
  } as const
}
type Swing = HammerMotion & { before: Game; strike?: Strike; final: boolean; resultNotBefore?: number }
let swing: Swing | null = null
const impacts: ForgeImpact[] = []
const rhythm = new HammerRhythm()
const soundKey = 'weapon-master.sound.v1'
let soundOn = true
try { soundOn = localStorage.getItem(soundKey) !== 'false' } catch { /* Sound defaults to on without storage. */ }
const sound = createWorkshopSound()
const mainCanvas = $<HTMLCanvasElement>('forge')
const ctx = mainCanvas.getContext('2d')!
let forgeSize = mainCanvas.getBoundingClientRect()
new ResizeObserver(([entry]) => { forgeSize = entry.contentRect }).observe(mainCanvas)
const action = $<HTMLButtonElement>('action')
const newForgeLabel = '上砧 · 1 铸币'
const bailoutLabel = '山客赠炭 · 领取炉火补贴 (+3 铸币)'
let settlementNote = ''
const result = $<HTMLDialogElement>('result')
const dailyDialog = $<HTMLDialogElement>('daily-dialog')
const workyardDialog = $<HTMLDialogElement>('workyard')
const workyard = createWorkyard(workyardDialog, {
  game: () => game,
  prime: sound.prime,
  prepareMatch: sound.prepareMatch,
  clear: tier => { sound.playMatch(tier); sound.vibrate(tier === 3 ? '平锤' : tier === 4 ? '重锤' : '天火锤') },
  stopMatch: sound.stopMatch,
  prepareVortex: sound.prepareVortex,
  swallow: (map, items) => { sound.playSwallows(map, items); sound.vibrate('平锤') },
  stopVortex: sound.stopVortex,
  grow: () => { sound.playVortexGrowth(); sound.vibrate('重锤') },
  settle: async (mode, stage, score, stars) => {
    let receipt: ReturnType<typeof settleMatch> | undefined
    const saved = await change(draft => { receipt = mode === 'vortex' ? settleVortex(draft, score, stars) : settleMatch(draft, stage, score, stars) })
    if (!saved || !receipt) return null
    refresh()
    if (receipt.coins) sound.play('coins')
    return receipt
  },
  leave: () => $('open-workyard').focus({preventScroll:true}),
})
const dailyOverview = createDailyDialog(dailyDialog, () => void enterTrial())
const saveDialog = $<HTMLDialogElement>('save-dialog')
const openSave = $<HTMLButtonElement>('open-save')
const scene = $('scene')
const reveal = createReveal($<HTMLButtonElement>('tianzhu-reveal'))
const camera = forgeCamera(scene, () => {
  refresh()
  action.focus({ preventScroll: true })
})
function announce(message: string) { $('announce').textContent = message }
function refreshSound() {
  sound.setEnabled(soundOn)
  reveal.setSound(soundOn)
  $('sound').innerHTML = `${icon(soundOn ? 'sound' : 'mute')}<span>${soundOn ? '声音开启' : '声音关闭'}</span>`
  $('sound').setAttribute('aria-label', soundOn ? '关闭声音' : '开启声音'); $('sound').setAttribute('aria-pressed', String(soundOn)); paintIcons($('sound'))
}
function blueprint(id: string, weapon: WeaponId, form: WeaponForm) {
  const canvas = $<HTMLCanvasElement>(id)
  if (canvas.dataset.artId !== weapon || canvas.dataset.form !== form) {
    drawBlueprint(canvas.getContext('2d')!, canvas.width, canvas.height, weapon, form)
  }
}
function strikeName(s: LoggedStrike) {
  return 'kind' in s ? s.kind : s.perfect ? '旧制完美锤' : '旧制普通锤'
}
function strikeNotes(s: LoggedStrike) {
  if (!('rolled' in s)) return []
  const notes = [...(s.notes ?? [])]
  if (!notes.length && s.bonus) notes.push(`加成${s.bonus > 0 ? '+' : ''}${s.bonus}`)
  if (s.gain < Math.max(1, s.rolled + (s.bonus ?? 0))) notes.push('封顶')
  return notes
}
function logRow(s: LoggedStrike, i: number) {
  const notes = strikeNotes(s)
  const detail = notes.length && 'rolled' in s ? [`抽中+${s.rolled}`, ...notes].join(' · ') : ''
  return `<div class="log-row" data-kind="${strikeName(s)}"><span class="index">${String(i + 1).padStart(2, '0')}</span><span class="hit-name">${strikeName(s)}${detail ? `<em>${detail}</em>` : ''}</span><b>+${s.gain}</b><small>${s.total} 武力</small></div>`
}
function paintStamps(sword: Game['current']) {
  const count = sword?.cap ?? strikeCount, hits = sword?.strikes ?? []
  const legacy = hits.length === count && hits.every(s => !('kind' in s))
  $('forge-mode').textContent = legacy ? '旧制锤录' : '六锤定器'
  $('stamp-count').textContent = `${hits.length} / ${count} 锤`
  $('stamps').innerHTML = Array.from({ length: count }, (_, i) => {
    const hit = hits[i]
    if (i === hits.length && sword?.armedFire) {
      const surge = sword.armedFire === 'surge'
      return `<li data-armed="${sword.armedFire}"><strong>${surge ? '待催火' : '待淬定'}</strong><small>第${i+1}锤 · ${surge ? '鼓风' : '寒泉'}</small></li>`
    }
    if (!hit) return `<li aria-label="第${i+1}锤待落">${icon('hammer')}<small>第${i+1}锤</small></li>`
    const name = strikeName(hit)
    const notes = strikeNotes(hit)
    const summary = [`第${i+1}锤`, name, ...notes, `实计 +${hit.gain}`].join(' · ')
    const caption = [name.replace('旧制',''), ...notes.map(note => note.replace(/[+-]\d+$/, ''))]
      .map((tag, index) => `<span class="strike-tag">${index ? '·' : ''}${tag}</span>`).join('<wbr>')
    return `<li class="stamped" data-kind="${name}" aria-label="${summary}" title="${summary}"><b>+${hit.gain}</b><small>${caption}</small></li>`
  }).join('')
  paintIcons($('stamps'))
}
const atlasHost = $('atlas')
let rackPage = 0
const rackSelect = $<HTMLSelectElement>('rack-chapter')
const atlas = createAtlas(atlasHost, {
  game: () => game, leave: leaveAtlas, claim: claimBatch, equip: equipWeapon,
  best: id => showResult('best', id),
  replaySound: () => { sound.prime(); return {enabled:soundOn, audio:sound.context} },
  keeper: async id => {
    const ok = await change(draft => designateKeeper(draft, id))
    if (ok) { refresh(); announce(`镇坊剑为${weapons[id].name}，称号四十锋主`) }
    return ok
  },
})
function chapterOf(id: WeaponId) { return chapters.findIndex(ch => ch.ids.includes(id)) }
function openAtlas() {
  if (dailyMode || swing || busy || camera.phase === 'leaving') return
  if (result.open) result.close()
  rhythm.cancelBuffer(); camera.reset()
  $('workshop').hidden = true
  atlas.open(Math.min(Math.floor(forgedCount(game) / 10), chapters.length - 1))
  window.scrollTo(0,0)
}
function leaveAtlas() {
  atlas.close(); $('workshop').hidden = false; refresh()
  $('open-atlas').focus({preventScroll:true}); window.scrollTo(0,0)
}
async function claimBatch(index: number) {
  const ok = await change(draft => {
    if (!claimChapter(draft,index)) return false
    if (stageOf(draft) !== 'forging') {
      selectWeapon(draft, chapters[index].ids[0])
    }
    return true
  })
  if (ok) {
    rackPage = chapterOf(game.selected); resetFeedback(); refresh()
    announce(`已领取「${chapters[index].name}」十款剑胚`)
  }
  return ok
}
async function equipWeapon(id: WeaponId) {
  if (dailyMode || swing || camera.phase === 'leaving' || chapterOf(id) >= game.claimedChapters) return
  if (game.selected !== id) {
    if (stageOf(game) === 'forging') return
    if (!await change(draft => selectWeapon(draft, id))) return
    resetFeedback()
  }
  rackPage = chapterOf(id)
  if (!atlasHost.hidden) {
    leaveAtlas()
    if (stageOf(game) === 'forging') { beginForge(); return }
  }
  refresh(); announce('已选' + weapons[id].name)
}
function milestone(game: Game) {
  if (game.claimedChapters > 0 && canClaim(game,game.claimedChapters)) return `前往剑谱领取「${chapters[game.claimedChapters].name}」十款剑胚`
  if (forgedCount(game) === 40 && !game.keeper) return '集齐四十款 · 挑选镇坊剑'
  return ''
}
const rack = Array.from(document.querySelectorAll<HTMLButtonElement>('.rack-item'))
const hammerButtons = document.querySelectorAll<HTMLButtonElement>('.hammer-options button')
const fireButtons = document.querySelectorAll<HTMLButtonElement>('#forge-tactics [data-fire]')
const rewindButton = $<HTMLButtonElement>('rewind-strike')
function refreshArmory(shown: Game, locked: boolean) {
  for (const button of hammerButtons) {
    const id = button.dataset.hammer as HammerId
    const owned = shown.unlockedHammers.includes(id), equipped = shown.equippedHammer === id
    button.dataset.owned = String(owned)
    button.setAttribute('aria-pressed', String(equipped))
    button.disabled = locked || equipped || (!owned && shown.coins < hammers[id].price)
    button.querySelector('.hammer-status')!.textContent = equipped ? '装备中' : owned ? (locked ? '已解锁' : '已解锁 · 点击装备') : `${hammers[id].price} 铸币解锁`
  }
}
function refreshTactics(shown: ReturnType<typeof bench>) {
  const sword = shown.current
  $('forge-tactics').hidden = shown.stage !== 'forging'
  if (!sword || $('forge-tactics').hidden) return
  const hits = sword.strikes.length
  const locked = !hits || !!swing || camera.phase === 'leaving'
  $('fire-status').textContent = sword.fireUsed ? '本炉炉火已施展' : hits ? '每炉限用 1 次，落锤前可切换或取消' : '首锤落定后可择机'
  for (const button of fireButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.fire === sword.armedFire))
    button.disabled = locked || sword.fireUsed
  }
  rewindButton.hidden = sword.hammer !== 'echo'
  rewindButton.disabled = locked || sword.rewindUsed
  $('rewind-count').textContent = sword.rewindUsed ? '(0/1)' : '(1/1)'
  $('rewind-detail').textContent = sword.rewindUsed ? '本炉已重敲' : hits ? `撤销第 ${hits} 锤重打（末锤定器不可撤）` : '首锤落定后可重敲'
}
const rankElements = document.querySelectorAll<HTMLElement>('[data-rank]')
const backdropReady = new Map<HTMLElement, Promise<boolean>>()
for (const layer of document.querySelectorAll<HTMLElement>('.rank-backdrop')) {
  backdropReady.set(layer, layer.querySelector('img')!.decode().then(() => {
    layer.classList.add('decoded')
    return true
  }, () => false))
}
let forgeForm: WeaponForm = 'base'
let lastChronicleList = ''
function refreshScore(shown: ReturnType<typeof bench>) {
  const id = shown.selected, sword = shown.current
  const score = sword?.score ?? 0, strikes = sword?.strikes ?? [], rank = rating(score)
  forgeForm = weaponForm(id, shown.formScore)
  blueprint('blueprint', id, forgeForm)
  $('weapon-detail').textContent = weaponDescription(id, forgeForm)
  $('weapon-trait').innerHTML = traitCard(id)
  const activeHammer = shown.stage === 'forging' && sword ? sword.hammer : shown.equippedHammer
  $('hammer-badge').textContent = `当前：${hammers[activeHammer].name}`
  paintStamps(sword)
  refreshTactics(shown)
  $('power').textContent = String(score); $('rank').textContent = rank
  $('rank').style.color = tiers.find(t => t.name === rank)?.color ?? ''
  $('count').innerHTML = `${strikes.length} <small>锤</small>`
  $('history').innerHTML = strikes.length ? strikes.map(logRow).reverse().join('') : '<p class="empty"><span></span>尚无锤击记录</p>'
  let enteringBackdrop: HTMLElement | undefined
  for (const element of rankElements) {
    const selected = element.dataset.rank!.split(' ').includes(rank)
    if (selected && backdropReady.has(element) && !element.classList.contains('current')) enteringBackdrop = element
    element.classList.toggle('current', selected)
  }
  return enteringBackdrop
}
function refresh() {
  const shown = swing && swing.landedAt === null ? swing.before : game
  const view = bench(shown), stage = view.stage
  const settling = !!swing || camera.phase === 'leaving'
  const id = view.selected, weapon = weapons[id], entry = shown.records[id]
  $('weapon-name').textContent = weapon.name
  $('weapon-kind').textContent = weapon.kind
  $('blueprint').setAttribute('aria-label', weapon.name + '全貌')
  mainCanvas.setAttribute('aria-label', '铁砧上的' + weapon.name + '与锻锤')
  $('open-atlas').toggleAttribute('disabled', settling)
  $<HTMLButtonElement>('open-workyard').disabled = settling
  openSave.disabled = settling
  const daily = shown.daily
  const trialComplete = daily && daily.dateKey === todayKey() && dailyComplete(daily)
  $('open-daily').querySelector('span')!.textContent = trialComplete ? '今日炉火 · 已成' : '今日炉火'
  $<HTMLButtonElement>('open-daily').disabled = settling
  $('workshop').toggleAttribute('data-daily', dailyMode)
  $('daily-banner').hidden = !dailyMode
  refreshScore(view)
  if (dailyMode && daily) {
    $('daily-seed').textContent = `${daily.dateKey}（炉种 #${dailySeed(daily.dateKey)}）`
    $('daily-hammer').textContent = `配发${hammers[daily.hammer].name} · 三炉免费试炼，首通赏金计入工坊。`
    $('daily-progress').innerHTML = daily.bouts.map((b, i) => {
      const complete = b.sword.strikes.length === b.sword.cap
      const label = complete ? b.sword.score + ' 武力' : i === daily.activeBout ? '锻造中' : '待铸'
      return `<li ${i === daily.activeBout ? 'aria-current="step"' : ''} data-complete="${complete}">${i+1} ${weapons[b.weaponId].name}<small>${label}</small></li>`
    }).join('')
    $<HTMLButtonElement>('leave-daily').disabled = settling
    action.classList.remove('bailout')
    const label = stage === 'finished' ? (daily.activeBout === 2 ? '查看试炼战绩' : `进入第 ${daily.activeBout + 2} 炉`) :
      camera.phase === 'wide' ? '进入试炼铁砧 · 继续挥锤' : `暂离锻造（点击铁砧或按空格挥出第 ${view.current!.strikes.length + 1} 锤）`
    action.textContent = settling && stage === 'finished' ? '收锤中' : label
    action.disabled = camera.phase === 'leaving' || (!!swing && stage === 'finished')
    return
  }
  $('total-progress').textContent = `${forgedCount(shown)}/${weaponIds.length}`
  $('keeper-title').hidden = !shown.keeper
  $('keeper-title').textContent = shown.keeper ? `四十锋主 · ${weapons[shown.keeper].name}` : ''
  const next = milestone(shown)
  $('milestone').hidden = !next || settling
  $('milestone').textContent = next
  for (const option of rackSelect.options) {
    option.hidden = option.disabled = Number(option.value) >= Math.max(1, shown.claimedChapters)
  }
  rackSelect.value = String(rackPage)
  $('coin-balance').textContent = `铸币 ${shown.coins}`
  $('ember-balance').textContent = `炉火余烬 ${shown.embers}/3`
  refreshArmory(shown, stage === 'forging' || settling)
  rackSelect.disabled = shown.claimedChapters < 2 || stage === 'forging' || settling
  $('rack-status').textContent = !shown.claimedChapters ? '十款剑胚待领取' :
    stage === 'forging' || swing ? `${weapon.name}锻造中 · 收锤后可换剑` :
    `已领取 ${shown.claimedChapters * 10} 款 · 已铸成 ${forgedCount(shown)} 款`
  for (const button of rack) {
    const key = button.dataset.weapon as WeaponId
    button.hidden = !chapters[rackPage].ids.includes(key)
    button.setAttribute('aria-pressed', String(id === key && shown.claimedChapters > 0))
    button.disabled = chapterOf(key) >= shown.claimedChapters || stage === 'forging' || settling
    button.classList.toggle('forged', !!shown.records[key])
    if (!button.hidden) {
      const form = weaponForm(key, shown.records[key]?.best.score ?? 0)
      blueprint('rack-' + key, key, form)
      button.title = weaponDescription(key, form)
    }
  }
  const stories = shown.chronicles[id]
  const shelf = $('chronicles')
  const list = chronicleList(stories, id)
  if (lastChronicleList !== list) {
    shelf.innerHTML = list
    lastChronicleList = list
  }
  shelf.hidden = !stories?.length
  $('collection').hidden = !entry
  if (entry) {
    $('times').textContent = `已铸 ${entry.count} 次`
    $('best').innerHTML = `<span>最佳纪录</span><b>${entry.best.score} 武力 · ${rating(entry.best.score)}</b>`
    $('recent').innerHTML = `<span>最近成品</span><b>${entry.last.score} 武力 · ${rating(entry.last.score)}</b>`
    $<HTMLButtonElement>('best').disabled = $<HTMLButtonElement>('recent').disabled = settling
  }
  const labels = { waiting: '领取十款剑胚', claimed: newForgeLabel, forging: camera.phase === 'wide' ? '继续打剑' : `暂离锻造（点击铁砧或按空格挥出第 ${(shown.current?.strikes.length ?? 0) + 1} 锤）`, finished: '查看本次成品' }
  const image = { waiting: 'box', claimed: 'anvil', forging: 'hammer', finished: 'sword' }
  const bailout = showBailout(shown)
  action.classList.toggle('bailout', bailout)
  action.innerHTML = bailout ? bailoutLabel : `${icon(image[stage])}${swing && stage === 'finished' ? '收锤中' : labels[stage]}`
  action.disabled = camera.phase === 'leaving' || (!!swing && stage === 'finished')
  renderCommissions(shown, settling)
  paintIcons(action); atlas.refresh()
}
function showBailout(shown: Game) {
  return (!shown.current || shown.currentSettled) && needsBailout(shown)
}
function commissionDetails(commission: Commission) {
  if (commission.slot !== 2) {
    const title = commission.slot === 0 ? `求任意【${commission.kinds.join(' / ')}】` : `指名求铸【${weapons[commission.weaponId].name}】一柄`
    return { title, condition: `武力 ≥ ${commission.minScore}（${rating(commission.minScore)}及以上）` }
  }
  switch (commission.condition) {
    case 'hammer_high': return { title: '求得惊雷或天火之剑', condition: '六锤中至少一记惊雷锤或天火锤' }
    case 'hammer_burst': return { title: '求双爆锤印之剑', condition: '至少两锤实得 ≥19 武力或达到爆锤档及以上' }
    case 'score_juefeng': return { title: '求绝锋及以上之剑', condition: '任意剑款，最终武力 ≥ 90' }
  }
}
function commissionTarget(shown: Game, commission: Commission) {
  if (commission.slot === 1) return commission.weaponId
  if (commission.slot === 0) {
    if (commission.kinds.includes(weapons[shown.selected].kind)) return shown.selected
    return chapters.slice(0, shown.claimedChapters).flatMap(chapter => chapter.ids)
      .find(id => commission.kinds.includes(weapons[id].kind))
  }
}
const commissionTags = ['军械常备 · 易成', '名门指名', '奇侠悬赏']
function renderCommissions(shown: Game, settling: boolean) {
  $('commissions').hidden = shown.claimedChapters === 0
  if (!shown.claimedChapters) return
  const locked = settling || stageOf(shown) === 'forging'
  $<HTMLButtonElement>('refresh-commissions').disabled = locked || shown.coins < 1
  const list = $('commission-list')
  list.innerHTML = shown.commissions.map(commission => {
    const matches = canFulfillCommission(shown, commission)
    const target = commissionTarget(shown, commission)
    const canEquip = !locked && !!target && target !== shown.selected
    const label = matches ? `以当前${weapons[shown.selected].name}(${shown.current!.score})应帖 · 领 +${commission.reward} 铸币`
      : target && canEquip ? `选剑应帖 · 切换至${weapons[target].name}`
      : !locked && target === shown.selected ? '已选此剑 · 待上砧铸造' : '待铸成合帖之器'
    const {title, condition} = commissionDetails(commission)
    return `<article class="commission-card ${matches ? 'matched' : ''}" data-slot="${commission.slot}">
      <div class="commission-meta"><span>${commission.client}</span><small>${commissionTags[commission.slot]}</small><b>+${commission.reward} 铸币</b></div>
      <h3>${title}</h3><p>${condition}</p>
      <button class="${matches ? 'primary' : 'outline-button'}" ${locked || (!matches && !canEquip) ? 'disabled' : ''}>${label}</button></article>`
  }).join('')
  list.querySelectorAll('button').forEach((button, index) => {
    const commission = shown.commissions[index]
    button.onclick = async () => {
      if (canFulfillCommission(shown, commission)) {
        await settleSword(commission)
      } else {
        const id = commissionTarget(shown, commission)
        if (!id) return
        await equipWeapon(id)
        if (game.selected === id) { action.focus({preventScroll: true}); action.scrollIntoView({block: 'center'}) }
      }
    }
  })
}
$('refresh-commissions').onclick = async () => {
  if (await change(refreshCommissions)) {
    refresh()
    announce('已重张三张求剑帖，消耗 1 铸币')
  }
}
async function collectBailout() {
  sound.prime()
  if (!await change(claimBailout)) return
  sound.play('coins')
  refresh()
  if (result.open) { showResult('last'); $('again')?.focus({preventScroll: true}) }
  announce(`已领取炉火补贴，铸币 ${game.coins}`)
}
async function settleSword(commission?: Commission) {
  if (commission) sound.prime()
  if (!await change(draft => commission ? fulfillCommission(draft, commission.id) : smeltCurrentSword(draft))) return
  if (commission) sound.play('coins')
  settlementNote = commission ? `已应帖交割 (+${commission.reward} 铸币)` : '已回炉化铁'
  refresh()
  if (result.open || commission) { showResult('last'); $('again')?.focus({preventScroll: true}) }
  if (game.lastChronicle) {
    announce(`${settlementNote}，收到一封「飞鸽剑闻」并记入《兵器档案》：${game.lastChronicle.text}`)
    return
  }
  announce(`本次成品${settlementNote}，铸币 ${game.coins}，余烬 ${game.embers}/3`)
}
function settlementMarkup() {
  const letter = game.lastChronicle
  if (game.currentSettled && letter?.weaponId === game.selected) {
    return `<div class="chronicle-receipt"><strong>◆ ${settlementNote || '已应帖交割'} · 收到一封「飞鸽剑闻」并记入《兵器档案》</strong><p>「${escapeChronicleText(letter.text)}」</p><small>铸币余额 ${game.coins}</small></div>`
  }
  if (game.currentSettled) return `<p class="settlement-receipt">✓ 本次成品${settlementNote || '已结算'}<strong>铸币 ${game.coins}</strong></p>`
  const score = game.current!.score
  const payout = smeltYield(score, game.embers)
  const matches = game.commissions.filter(commission => canFulfillCommission(game, commission))
  const smeltLabel = payout.embers === 0 ? `直接回炉销铁（${rating(score)}折算） · +${payout.coins} 铸币`
    : `回炉化铁 · +${payout.embers} 余烬（${payout.coins ? `当前 ${game.embers}/3 → 凝成 +${payout.coins} 铸币！` : `累计 ${payout.remainingEmbers}/3`}）`
  return `<section class="settlement" aria-labelledby="settlement-title"><h4 id="settlement-title">本次成品去向 <small>（择一结算，剑谱最高纪录永久保留）</small></h4>
    ${matches.map(c => `<button class="primary" data-settle-slot="${c.slot}">应帖交割：${c.client}【${c.slot === 2 ? commissionDetails(c).title : `${weapons[game.selected].name} · ${rating(c.minScore)}`}】 · +${c.reward} 铸币</button>`).join('')}
    <button class="${matches.length ? 'outline-button' : 'primary'}" id="smelt">${smeltLabel}</button></section>`
}
function showResult(kind: 'last' | 'best', id = game.selected) {
  const inAtlas = !atlasHost.hidden
  const entry = game.records[id]
  if (!entry || swing || camera.phase === 'leaving') return
  if (camera.phase !== 'wide') {
    camera.reset(); rhythm.cancelBuffer(); refresh()
  }
  const weapon = weapons[id], item = entry[kind], rank = rating(item.score)
  const records = item.strikes, last = records[records.length - 1], before = rating(item.score - last.gain)
  const currentResult = kind === 'last' && id === game.selected && stageOf(game) === 'finished'
  const title = kind === 'best' ? '最佳纪录' : currentResult ? '铸造完成' : '最近成品'
  const bounty = currentResult ? game.lastMilestoneBounty : null
  const bailout = currentResult && showBailout(game)
  const canReforge = game.coins > 0 || (currentResult && !game.currentSettled && smeltYield(item.score, game.embers).coins > 0)
  $('result-title').innerHTML = `${icon(kind === 'best' ? 'book' : 'spark')}${title}`
  $('card').innerHTML = `<div class="result-art blueprint"><i></i><i></i><i></i><i></i><canvas id="finished-art" width="500" height="190" aria-label="成品${weapon.name}"></canvas></div><div class="result-body"><div class="result-name"><div><p>成品 · ${weapon.kind}</p><h3>${weapon.name} <span style="color:${tiers.find(t => t.name === rank)?.color}">${rank}</span></h3></div><div><p>最终武力</p><strong>${item.score}</strong></div></div><p class="promotion">${before !== rank ? `末锤升阶　${before} → <b>${rank}</b>` : `末锤定阶　<b>${rank}</b>`}<span>本锤 +${last.gain}</span></p>
  ${bounty ? `<div class="bounty-banner">${icon('spark')}<span>剑谱赏金已入账：${bounty.labels.join(' / ')}</span><strong>+${bounty.coins} 铸币</strong></div>` : ''}
  <h4>逐锤记录 <small>${records.length} 锤</small></h4><div class="result-log">${records.map(logRow).join('')}</div>${currentResult ? settlementMarkup() : `<p class="best-line">此款最高 <b>${entry.best.score} 武力 · ${rating(entry.best.score)}</b></p>`}
  <div class="poster-tools"><button class="outline-button" data-poster="download">拓印剑帖 · 下载高清长图 PNG</button>
    ${canCopyPoster() ? '<button class="outline-button" data-poster="clipboard">复制剑帖图片</button>' : ''}</div><p class="poster-status" role="status"></p>
  ${currentResult ? `<button class="primary${bailout ? ' bailout' : ''}" id="again" ${canReforge || bailout ? '' : 'disabled'}>${bailout ? bailoutLabel : '上砧再铸 · 1 铸币'}</button>` : ''}
  ${currentResult && !inAtlas && milestone(game) ? `<button class="milestone" id="result-next">${milestone(game)}</button>` : ''}
  <button class="back-to-forge" id="back">${inAtlas ? '返回剑谱' : stageOf(game) === 'forging' ? '继续打剑' : '返回剑架'}</button></div>`
  const status = result.querySelector<HTMLElement>('.poster-status')!
  const posterButtons = result.querySelectorAll<HTMLButtonElement>('[data-poster]')
  for (const button of posterButtons) button.onclick = async () => {
    const copying = button.dataset.poster === 'clipboard'
    for (const control of posterButtons) control.disabled = true
    status.textContent = '正在拓印剑帖…'
    try {
      await exportSwordPoster({
        id, record: item, keeper: game.keeper, mode: kind, chronicles: game.chronicles[id] ?? [],
        forgeNumber: item.forgeNumber ?? (kind === 'last' || entry.count === 1 ? entry.count : undefined),
      }, copying ? 'clipboard' : 'download')
      status.textContent = copying ? '剑帖图片已复制，可直接粘贴分享。' : '剑帖已拓印，请在浏览器下载列表查看 PNG。'
    } catch {
      status.textContent = copying ? '图片复制失败，可点击下载保存剑帖。' : '剑帖未能导出，请重试。'
    } finally { for (const control of posterButtons) control.disabled = false }
  }
  if ($('result-next')) $('result-next').onclick = openAtlas
  if (!result.open) result.showModal()
  blueprint('finished-art', id, weaponForm(id, item.score)); paintIcons(result)
  result.querySelectorAll<HTMLButtonElement>('[data-settle-slot]').forEach(button => {
    const commission = game.commissions.find(c => c.slot === Number(button.dataset.settleSlot))!
    button.onclick = () => void settleSword(commission)
  })
  if ($('smelt')) $('smelt').onclick = () => void settleSword()
  if ($('again')) $('again').onclick = () => bailout ? void collectBailout() : void startNewForge(id)
  $('back').onclick = () => {
    result.close()
    if (!inAtlas) {
      if (stageOf(game) === 'forging') beginForge()
      else rack.find(button => button.dataset.weapon === game.selected)?.focus()
    }
  }
}
function resetFeedback() {
  settlementNote = ''
  reveal.cancel()
  rhythm.reset(); swing = null; impacts.length = 0
  $('impact').replaceChildren()
}
let errorTimeout: number | undefined
function saveError(text: string) {
  window.clearTimeout(errorTimeout)
  $('save-error').textContent = text; $('save-error').hidden = !text
  if (text) errorTimeout = window.setTimeout(() => saveError(''), 4000)
}
$('save-error').onclick = () => saveError('')
function showSavedGame(saved: Game) {
  const wasInTrial = dailyMode
  game = saved
  if (!game.daily || game.daily.dateKey !== todayKey() || dailyComplete(game.daily)) dailyMode = false
  camera.reset()
  if (result.open) result.close()
  saveError('')
  rackPage = chapterOf(game.selected); resetFeedback(); refresh()
  if (saveDialog.open) $('save-current-progress').textContent = progressSummary(game)
  if (dailyDialog.open) {
    if (game.daily?.dateKey === todayKey()) dailyOverview.refresh(game.daily, game.keeper)
    else dailyDialog.close()
  }
  if (workyardDialog.open) { workyard.sync(); return }
  if (wasInTrial && game.daily?.dateKey === todayKey() && dailyComplete(game.daily) && !saveDialog.open) {
    dailyOverview.open(game.daily, game.keeper)
  } else if (!dailyMode && !dailyDialog.open && !saveDialog.open && atlasHost.hidden && stageOf(game) === 'finished') {
    showResult('last')
  }
}
const saveFile = $<HTMLInputElement>('save-file')
const saveStatus = $('save-status')
const savePreview = $('save-preview')
const exportSave = $<HTMLButtonElement>('export-save')
const chooseSave = $<HTMLButtonElement>('choose-save')
const importSave = $<HTMLButtonElement>('import-save')
const closeSave = $<HTMLButtonElement>('close-save')
let pendingBackup: { text: string; revision: number } | undefined
let importing = false

function discardBackup() {
  pendingBackup = undefined
  saveFile.value = ''
  savePreview.hidden = true
}
function progressSummary(saved: Game) {
  const progress = `已铸成 ${forgedCount(saved)}/${weaponIds.length} 款 · 铸币 ${saved.coins}`
  const sword = saved.current
  if (sword && stageOf(saved) === 'forging') {
    return `${progress} · ${weapons[saved.selected].name} ${sword.strikes.length}/${sword.cap} 锤`
  }
  return progress
}
openSave.onclick = () => {
  if (busy || swing || camera.phase === 'leaving' || result.open || saveDialog.open) return
  rhythm.cancelBuffer()
  if (camera.phase !== 'wide') { camera.reset(); refresh() }
  discardBackup()
  saveStatus.textContent = ''
  $('save-current-progress').textContent = progressSummary(game)
  saveDialog.showModal()
}
closeSave.onclick = () => saveDialog.close()
saveDialog.oncancel = event => { if (importing) event.preventDefault() }
saveDialog.onclose = () => { if (!saveDialog.open) discardBackup() }
chooseSave.onclick = () => saveFile.click()
exportSave.onclick = async () => {
  exportSave.disabled = true
  try {
    const text = await exportGame()
    if (!saveDialog.open) return
    const url = URL.createObjectURL(new Blob([text], { type: 'application/octet-stream' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `weapon-master-${new Date().toISOString().slice(0, 19).replaceAll(':', '-')}.json`
    link.hidden = true
    saveDialog.append(link)
    link.click()
    link.remove()
    // iOS Safari may start reading the blob after the download click returns.
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
    saveStatus.textContent = '已请求下载存档，请在浏览器的下载列表中查看。'
  } catch {
    if (saveDialog.open) saveStatus.textContent = '无法导出存档，请检查浏览器的网站存储权限。'
  } finally { exportSave.disabled = false }
}
saveFile.onchange = async () => {
  const file = saveFile.files?.[0]
  if (!file) return
  pendingBackup = undefined
  savePreview.hidden = true
  saveStatus.textContent = '正在读取备份文件…'
  try {
    const text = await file.text()
    const backup = parseGameBackup(text)
    const local = await loadGame()
    if (!saveDialog.open || saveFile.files?.[0] !== file) return
    pendingBackup = { text, revision: local.revision }
    $('backup-file').textContent = file.name
    $('backup-progress').textContent = progressSummary(backup)
    $('local-progress').textContent = progressSummary(local)
    savePreview.hidden = false
    saveStatus.textContent = '已读取备份，请核对下方的导入预览。'
  } catch {
    if (saveDialog.open && saveFile.files?.[0] === file) saveStatus.textContent = '无法读取存档，请选择《武器大师》导出的 JSON 文件。'
  } finally { if (saveFile.files?.[0] === file) saveFile.value = '' }
}
importSave.onclick = async () => {
  const backup = pendingBackup
  if (!backup || importing || busy) return
  importing = busy = true
  closeSave.disabled = chooseSave.disabled = importSave.disabled = true
  saveStatus.textContent = '正在导入存档…'
  try {
    const saved = await importGame(backup.revision, backup.text)
    discardBackup()
    showSavedGame(saved.game)
    saveStatus.textContent = saved.applied ? '存档已导入，工坊进度已更新。' : '本机进度已变化，请重新选择文件并核对后导入。'
    closeSave.disabled = false
    closeSave.focus()
  } catch {
    saveStatus.textContent = '导入失败，原有存档已保留。请检查浏览器的存储权限和空间。'
  } finally {
    closeSave.disabled = chooseSave.disabled = importSave.disabled = false
    importing = busy = false
  }
}
async function restore(initialBackup?: string) {
  try { showSavedGame(await loadGame(initialBackup)) }
  catch { saveError('本地存档读取失败。请检查浏览器的网站存储权限。') }
}
async function change(update: (draft: Game) => boolean | void): Promise<boolean> {
  if (busy) return false
  busy = true
  try {
    const saved = await saveChange(game.revision, update)
    if (!saved.applied) {
      if (saved.game.revision !== game.revision) showSavedGame(saved.game)
      return false
    }
    game = saved.game; saveError(''); return true
  } catch {
    saveError('本次操作未保存。请检查浏览器存储权限和空间后重试。')
    return false
  } finally { busy = false }
}
async function openDaily() {
  if (busy || swing || reveal.active || camera.phase === 'leaving' || result.open || saveDialog.open) return
  const date = todayKey()
  rhythm.cancelBuffer()
  camera.reset()
  if (game.daily?.dateKey !== date) {
    dailyMode = false
    refresh()
    if (!await change(draft => ensureDaily(draft, date))) return
  }
  refresh()
  dailyOverview.open(game.daily!, game.keeper)
}
function leaveTrial() {
  if (busy || swing || reveal.active || camera.phase === 'leaving') return
  dailyMode = false
  resetFeedback(); camera.reset(); refresh()
  $('open-daily').focus({preventScroll: true})
  announce('已暂离今日试炼，三炉进度已保存。')
}
async function enterTrial() {
  if (busy || swing || !game.daily) return
  if (game.daily.dateKey !== todayKey()) { await openDaily(); return }
  if (dailyComplete(game.daily)) { await openDaily(); return }
  const bout = game.daily.bouts[game.daily.activeBout]
  if (bout.sword.strikes.length === bout.sword.cap && !await change(nextDailyBout)) return
  if (!atlasHost.hidden) leaveAtlas()
  dailyMode = true
  sound.prime(); beginForge()
  $('daily-banner').scrollIntoView({block: 'start'})
}
function finishOnBench() {
  if (!dailyMode || !game.daily) { showResult('last'); return }
  if (dailyComplete(game.daily)) {
    dailyMode = false
    resetFeedback(); refresh()
    dailyOverview.open(game.daily, game.keeper)
    announce(`今日三炉圆满，试炼赏金 ${game.daily.rewardCoins} 铸币。`)
    return
  }
  refresh(); action.focus({preventScroll: true})
  announce(`第 ${game.daily.activeBout + 1} 炉已成，可进入下一炉。`)
}
$('open-daily').onclick = () => void openDaily()
$('leave-daily').onclick = leaveTrial
$('open-workyard').onclick = () => {
  if (busy || swing || reveal.active || camera.phase === 'leaving') return
  if (!atlasHost.hidden) leaveAtlas()
  if (dailyMode) leaveTrial()
  rhythm.cancelBuffer(); camera.reset(); refresh()
  workyard.open()
}

function warmNextForm() {
  const {current, selected} = bench()
  const score = current?.score ?? 0
  if (score < 70) originalImage(selected, 'mingqi')
  else if (score < 130) {
    originalImage(selected, 'tianzhu')
    reveal.prepare(selected)
  }
}
function beginForge() {
  resetFeedback(); camera.reset(); camera.enter(); refresh()
  mainCanvas.focus({preventScroll: true})
  warmNextForm()
  announce(weapons[bench().selected].name + '已上砧，山景正在显现')
}
async function startNewForge(id: WeaponId) {
  if (busy || swing || stageOf(game) === 'forging') return
  if (!await change(draft => startForge(draft, id))) return
  if (result.open) result.close()
  if (!atlasHost.hidden) leaveAtlas()
  rackPage = chapterOf(id)
  beginForge()
}
async function takeAction() {
  if (!atlasHost.hidden || result.open || dailyDialog.open || swing || busy) return
  sound.prime()
  if (dailyMode) { await enterTrial(); return }
  if (showBailout(game)) { await collectBailout(); return }
  switch (stageOf(game)) {
    case 'waiting':
      await claimBatch(0)
      break
    case 'claimed':
      await startNewForge(game.selected)
      break
    case 'forging': beginForge(); break
    case 'finished': showResult('last')
  }
}

function canFollow(now: number) {
  // If rendering or a save stalls, still show the previous impact and some rebound.
  return !swing || (swing.landedAt !== null && now - swing.landedAt >= timing.contactHold + timing.fall / 2)
}
function pressHammer() {
  if (reveal.active || camera.phase !== 'close' || !atlasHost.hidden || result.open || dailyDialog.open || swing?.final || bench().stage !== 'forging' || (busy && !swing)) return
  const now = performance.now()
  sound.prime()
  const beat = rhythm.press(now, canFollow(now))
  if (beat !== null) void startHammer(beat)
}
async function startHammer(start: number) {
  if (dailyMode && game.daily?.dateKey !== todayKey()) { await openDaily(); return }
  const {current: sword, selected} = bench()
  if (!sword) return
  const stroke: Swing = {
    start, from: hammerLift(start, swing), landedAt: null,
    contactDue: contactDeadline(start, impacts.at(-1)?.at ?? null),
    before: game, final: sword.strikes.length + 1 === sword.cap,
  }
  swing = stroke
  refreshTactics(bench())
  $<HTMLButtonElement>('open-daily').disabled = true
  $<HTMLButtonElement>('leave-daily').disabled = true
  openSave.disabled = true
  $<HTMLButtonElement>('open-atlas').disabled = true
  $<HTMLButtonElement>('best').disabled = $<HTMLButtonElement>('recent').disabled = true
  // Keep the accepted hit across refresh, and reveal its single saved roll at contact.
  let rolled: Strike | undefined
  const saved = await change(draft => { rolled = dailyMode ? strikeDaily(draft) : strikeGame(draft) })
  if (swing !== stroke) return
  if (!saved || !rolled) { resetFeedback(); refresh(); return }
  if (crossesTianzhu(rolled)) {
    rhythm.reset()
    impacts.length = 0
    $('impact').replaceChildren()
    action.disabled = true
    const strike = rolled
    void reveal.start(selected, soundOn, sound.context, () => {
      sound.vibrate(strike.kind)
      stroke.landedAt = performance.now()
      refreshScore(bench())
      announce(`${weapons[selected].name}天铸显剑，累计武力 ${strike.total}`)
    }, () => {
      swing = null
      if (stroke.final) camera.leave(finishOnBench)
      else mainCanvas.focus({preventScroll: true})
      refresh()
    })
    return
  }
  const image = originalImage(selected, weaponForm(selected, rolled.total))
  if (image && !image.complete) await image.decode().catch(() => {})
  if (swing === stroke) {
    forgeAnchor(selected, weaponForm(selected, rolled.total))
    stroke.strike = rolled
  }
}
function revealImpact(stroke: Swing, strike: Strike) {
  if (stroke.final) {
    rhythm.reset()
    action.disabled = true
    action.textContent = '收锤中'
    stroke.resultNotBefore = performance.now() + 720
  }
  const view = bench(), selected = view.selected
  const enteringBackdrop = refreshScore(view)
  const enteredMingqi = strike.total >= 70 && strike.total < 130 && strike.total - strike.gain < 70
  if (!stroke.final && enteredMingqi) warmNextForm()
  if (stroke.final && enteringBackdrop) {
    // Give the new scene a moment before the card covers it, even on a cold image load.
    stroke.resultNotBefore = Infinity
    backdropReady.get(enteringBackdrop)!.then(ready => {
      stroke.resultNotBefore = performance.now() + (ready ? 950 : 720)
    })
  }
  const tags = [strike.kind, ...strikeNotes(strike)]
  const label = tags.map((tag, index) => `<i class="strike-tag">${index ? '· ' : ''}${tag}</i>`).join(' ')
  $('impact').innerHTML = `<div class="strike-pop" data-kind="${strike.kind}"><small>${label}</small><b>+${strike.gain}</b><span>${strike.total} 武力 · ${rating(strike.total)}</span></div>`
  announce(`${tags.join(' · ')}，抽中 ${strike.rolled}，实计 ${strike.gain}，累计武力 ${strike.total}，${rating(strike.total)}`)
  stroke.landedAt = performance.now()
  impacts.push({ at: stroke.landedAt, strike, hammer: view.current!.hammer, anchor: forgeAnchor(selected, forgeForm) })
  sound.vibrate(strike.kind)
  sound.play(strike.kind)
  if (enteredMingqi && !view.current!.rewoundMingqi) sound.play('mingqi')
}
let lastIdleFrame = ''
function frame() {
  const now = performance.now()
  if (workyardDialog.open) { requestAnimationFrame(frame); return }
  if (!atlasHost.hidden) { atlas.animate(now); requestAnimationFrame(frame); return }
  camera.update(now)
  if (reveal.active) {
    reveal.tick()
    requestAnimationFrame(frame)
    return
  }
  if (swing) {
    if (swing.landedAt === null && swing.strike && now >= swing.contactDue) revealImpact(swing, swing.strike)
    if (swing.landedAt !== null && now - swing.landedAt >= timing.contactHold + timing.rebound + timing.settle && now >= (swing.resultNotBefore ?? 0)) {
      const finished = swing.final
      swing = null
      if (finished) camera.leave(finishOnBench)
      refresh()
    }
  }
  const daily = dailyMode ? game.daily : null
  const selected = daily ? daily.bouts[daily.activeBout].weaponId : game.selected
  if (camera.phase === 'close' && bench().stage === 'forging' && !result.open && !dailyDialog.open && !busy && canFollow(now)) {
    const queued = rhythm.poll(now)
    if (queued !== null) void startHammer(queued)
  }
  const pixelRatio = window.devicePixelRatio
  const width = Math.round(forgeSize.width * pixelRatio)
  const height = Math.round(forgeSize.height * pixelRatio)
  if (width > 0 && height > 0) {
    if (mainCanvas.width !== width) mainCanvas.width = width
    if (mainCanvas.height !== height) mainCanvas.height = height
    const idle = camera.phase === 'wide' && !swing ? idleForgeFrame(selected, forgeForm, now, impacts) : null
    const key = idle === null ? '' : `${width}:${height}:${selected}:${forgeForm}:${idle}`
    if (!key || key !== lastIdleFrame) {
      const lift = swing && !swing.strike ? swing.from : hammerLift(now, swing)
      const motion = swing ? Math.min(1, Math.max(0, 1 - lift / 1.18)) : 0
      const ready = drawForge(ctx, now, lift, impacts, motion, selected, forgeForm)
      lastIdleFrame = ready ? key : ''
    }
  }
  requestAnimationFrame(frame)
}

for (const button of rack) {
  const id = button.dataset.weapon as WeaponId
  button.onclick = () => equipWeapon(id)
}
for (const button of hammerButtons) {
  const id = button.dataset.hammer as HammerId
  button.onclick = async () => {
    if (swing || busy || camera.phase === 'leaving') return
    const purchasing = !game.unlockedHammers.includes(id)
    if (purchasing) sound.prime()
    if (await change(draft => equipHammer(draft, id))) {
      if (purchasing) sound.play('coins')
      refresh()
      announce(`已装备${hammers[id].name}，铸币 ${game.coins}`)
    }
  }
}
async function useTactic(tactic: FireChoice | 'rewind') {
  if (swing || busy || reveal.active || result.open || saveDialog.open || dailyDialog.open || !atlasHost.hidden ||
    camera.phase === 'leaving' || bench().stage !== 'forging') return
  rhythm.cancelBuffer()
  sound.prime()
  if (!await change(draft => {
    if (dailyMode) return tactic === 'rewind' ? rewindDailyStrike(draft) : armDailyFire(draft, tactic)
    return tactic === 'rewind' ? rewindStrike(draft) : armFire(draft, tactic)
  })) return
  if (tactic === 'rewind') resetFeedback()
  refresh()
  mainCanvas.focus({preventScroll: true})
  const status = bench().current!.armedFire
  if (tactic === 'rewind') sound.play('rewind')
  else if (status) sound.play(status)
  announce(tactic === 'rewind' ? '上一锤已撤回，可重新挥锤' : status === null ? '已取消炉火择机' :
    status === 'surge' ? '下一锤将鼓风催火' : '下一锤将寒泉淬定')
}
for (const button of fireButtons) button.onclick = () => void useTactic(button.dataset.fire as FireChoice)
rewindButton.onclick = () => void useTactic('rewind')
rackSelect.onchange = () => { rackPage = Number(rackSelect.value); refresh() }
$('open-atlas').onclick = $('milestone').onclick = openAtlas
$('best').onclick = () => showResult('best')
$('recent').onclick = () => showResult('last')
action.onclick = event => {
  if (event.detail > 1 || camera.phase === 'leaving') return
  if (camera.phase !== 'wide' && bench().stage === 'forging') { pauseForge(); return }
  if (scene.hasAttribute('data-preview')) camera.reset()
  void takeAction()
}
const hammerKeys = new Set<string>()
function pauseForge() {
  if (reveal.active || busy || swing?.final) return
  rhythm.cancelBuffer()
  camera.leave()
  refresh()
}

// The upper edge is reserved for the exit gesture and never queues a hammer.
let edgeStart: { pointer: number; y: number } | null = null
scene.onpointerdown = e => {
  if (camera.phase === 'wide' || e.target !== mainCanvas || !e.isPrimary || e.button !== 0) return
  e.preventDefault()
  mainCanvas.focus({ preventScroll: true })
  const edge = scene.getBoundingClientRect().top
  if (e.clientY <= edge + 42) {
    edgeStart = { pointer: e.pointerId, y: e.clientY }
    scene.setPointerCapture(e.pointerId)
  } else pressHammer()
}
scene.onpointermove = e => {
  if (edgeStart?.pointer === e.pointerId && e.clientY - edgeStart.y >= 65) {
    edgeStart = null
    pauseForge()
  }
}
scene.onpointerup = () => { edgeStart = null; sound.prime() }
scene.onpointercancel = () => { edgeStart = null }

// Older iOS Safari can still zoom on a double tap with touch-action: manipulation.
if ('ongesturestart' in window) {
  type Tap = { touch: Touch; at: number }
  let down: Tap | undefined, lastTap: Tap | undefined
  const distance = (a: Touch, b: Touch) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
  const app = $('app')
  app.addEventListener('touchstart', event => {
    down = event.touches.length === 1 ? { touch: event.touches[0], at: event.timeStamp } : undefined
    if (!down) lastTap = undefined
  }, { passive: true })
  app.addEventListener('touchend', event => {
    const start = down
    const touch = event.changedTouches[0], at = event.timeStamp
    down = undefined
    if (!start || !touch || event.touches.length || at - start.at > 350 || distance(start.touch, touch) > 12) {
      lastTap = undefined
      return
    }
    if (lastTap && at - lastTap.at < 350 && distance(lastTap.touch, touch) < 24) event.preventDefault()
    lastTap = { touch, at }
  }, { passive: false })
  app.addEventListener('touchcancel', () => { down = lastTap = undefined })
}
const tacticKeys: Partial<Record<string, FireChoice | 'rewind'>> = {
  Digit1: 'surge', Numpad1: 'surge', Digit2: 'quench', Numpad2: 'quench', KeyR: 'rewind',
}
document.addEventListener('keydown', e => {
  if (workyardDialog.open) return
  if (reveal.active) {
    reveal.handleSkipKey(e)
    return
  }
  if (camera.phase === 'wide' || result.open || saveDialog.open || dailyDialog.open || !atlasHost.hidden) return
  if (e.code === 'Escape') { e.preventDefault(); pauseForge(); return }
  if (camera.phase === 'close' && !e.altKey && !e.ctrlKey && !e.metaKey) {
    const tactic = tacticKeys[e.code]
    if (tactic) {
      e.preventDefault()
      if (!e.repeat) void useTactic(tactic)
      return
    }
  }
  if (e.target !== mainCanvas && e.target !== document.body) return
  if (e.code !== 'Space' || e.altKey || e.ctrlKey || e.metaKey) return
  e.preventDefault()
  if (e.repeat || hammerKeys.has(e.code)) return
  hammerKeys.add(e.code)
  pressHammer()
})
document.addEventListener('keyup', e => {
  if (hammerKeys.delete(e.code)) e.preventDefault()
})
window.addEventListener('blur', () => { hammerKeys.clear(); rhythm.cancelBuffer() })
async function pullLatestFromCloud() {
  try {
    const synced = await syncFromCloud()
    if (synced.changed && synced.game && !swing && !busy) showSavedGame(synced.game)
  } catch { /* Keep local save active if cloud sync is temporarily unavailable. */ }
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    rhythm.cancelBuffer()
    void flushCloudSave(true)
  } else if (!swing && !busy) {
    void pullLatestFromCloud()
  }
})
window.addEventListener('pagehide', () => { void flushCloudSave(true) })
$('sound').onclick = () => {
  soundOn = !soundOn
  try { localStorage.setItem(soundKey, String(soundOn)) } catch { /* Keep the preference for this session. */ }
  refreshSound(); sound.prime()
}
result.querySelector<HTMLButtonElement>('.close')!.onclick = () => result.close()
window.addEventListener('storage', event => { if (isGameStorageEvent(event)) restore() })
const expand = $('expand')
expand.onclick = () => {
  if (camera.phase !== 'wide') pauseForge()
  else if (bench().stage === 'forging') beginForge()
  else camera.enter(true)
}
const initialBackup = document.getElementById('initial-game-backup')?.textContent ?? undefined
refreshSound(); void restore(initialBackup).then(() => pullLatestFromCloud()); paintIcons(); requestAnimationFrame(frame)
