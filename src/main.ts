import './style.css'
import { createReveal } from './tianzhu-reveal'
import { forgeCamera } from './forge-camera'
import { drawBlueprint, drawForge, forgeAnchor, type ForgeImpact } from './art'
import { HammerRhythm, contactDeadline, hammerLift, timing, type HammerMotion } from './rhythm'
import { crossesTianzhu, rating, strikeCount, tiers, type HammerKind, type LoggedStrike, type Strike } from './forge'
import { createAtlas } from './atlas'
import { chapters, weaponDescription, weaponForm, weaponIds, weapons, type WeaponForm, type WeaponId } from './catalog'
import { originalImage } from './weapon-art'
import { canClaim, claimChapter, designateKeeper, exportGame, forgedCount, freshGame, importGame, isGameStorageEvent, loadGame, parseGameBackup, saveChange, stageOf, startForge, strikeGame, type Game } from './save'
import { icon, paintIcons } from './icons'

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const tierMarkup = tiers.map(t => `<li style="--tier:${t.color}" data-rank="${t.name}"><div><b>${t.name}</b><small>${t.min}–${t.max}</small></div></li>`).join('')
$('app').innerHTML = `
<header><div class="mast"><div class="brand"><span class="mark">${icon('hammer')}</span><strong>武器大师</strong><span class="brand-en">WEAPON MASTER</span></div><div class="utilities"><button id="open-save" type="button" aria-haspopup="dialog">存档</button><button id="sound" aria-pressed="true"></button></div></div></header>
<main id="workshop" aria-label="锻造工坊">
  <section class="rack panel" aria-labelledby="rack-title"><div class="rack-heading"><div class="rack-label"><h2 id="rack-title">${icon('sword')}剑架</h2><span id="coin-balance"></span></div><div class="rack-tools"><p id="rack-status"></p><select id="rack-chapter" aria-label="剑架章节">${chapters.map((ch,i)=>`<option value="${i}">${ch.name}</option>`).join('')}</select></div></div>
    <div class="rack-grid">${weaponIds.map(id => `<button class="rack-item" data-weapon="${id}" aria-label="${weapons[id].name}"><canvas id="rack-${id}" width="208" height="102" aria-hidden="true"></canvas><span>${weapons[id].name}</span></button>`).join('')}</div>
  </section>
  <button class="milestone" id="milestone" hidden></button>
  <div class="workbench">
    <section class="station panel" aria-label="锻造台">
      <div class="scene-slot" id="scene-slot"><div class="scene" id="scene">
        <div class="forge-art">
          ${['background', 'mingqi', 'tianzhu'].map((name, i) => `<div class="forge-photo ${i ? 'rank-backdrop' : ''}" ${i ? `data-rank="${i === 1 ? '名器 绝锋 神兵' : '天铸'}"` : ''}>
            <img src="${new URL(`./assets/forge-${name}.png`, import.meta.url).href}" alt="" width="1710" height="920" draggable="false">
            <img class="clean-plate" src="${new URL(`./assets/forge-clear-${name}.webp`, import.meta.url).href}" alt="" width="1710" height="920" draggable="false">
          </div>`).join('')}
          <canvas id="forge" tabindex="-1" aria-keyshortcuts="Space Escape" aria-label="山间铁铺中的青禾、铁砧与锻锤"></canvas><div id="impact" aria-hidden="true"></div>
        </div>
        <span class="place">${icon('pin')}山间铁铺</span><button id="expand" class="expand" aria-label="框内全景预览" title="框内全景预览">${icon('expand')}</button>
        <button type="button" id="tianzhu-reveal" aria-label="天铸显剑，轻点跳过" hidden><video preload="auto" playsinline disablepictureinpicture aria-hidden="true"></video><canvas width="1250" height="668" aria-hidden="true"></canvas></button>
      </div></div>
      <div class="controls"><div class="stamp-heading"><h2>${icon('hammer')}<span id="forge-mode">六锤定器</span></h2><small id="stamp-count"></small></div>
      <ol class="hammer-stamps" id="stamps" aria-label="按落锤顺序排列的锤印"></ol>
      <button class="primary" id="action"></button></div>
    </section>
    <aside class="dossier panel">
      <div class="panel-heading"><h2>${icon('sword')}兵器档案</h2>
        <button id="open-atlas" class="atlas-link" title="打开四十锋剑谱">${icon('book')}剑谱 <small id="total-progress"></small></button>
        <span id="keeper-title" hidden></span>
      </div>
      <div class="dossier-inner"><div class="blueprint"><i></i><i></i><i></i><i></i><canvas id="blueprint" width="400" height="200" aria-label="青禾剑全貌"></canvas></div>
      <div class="sword-name"><h3 id="weapon-name"></h3><span id="weapon-kind"></span></div><p class="description" id="weapon-detail"></p>
      <dl><div><dt>累计武力</dt><dd class="power" id="power">0</dd></div><div><dt>当前评级</dt><dd id="rank">未评级</dd></div><div><dt>已打锤数</dt><dd id="count">0 <small>锤</small></dd></div></dl>
      <div class="collection" id="collection" hidden><div class="collection-title"><h2>${icon('book')}铸造档案</h2><small id="times"></small></div><button id="best"></button><button id="recent"></button></div>
      <section class="journal"><h2>${icon('list')}逐锤记录</h2><div id="history"></div></section></div>
    </aside>
  </div>
  <section class="ranks panel"><div class="rank-header"><h2>评级图谱</h2><span>按累计武力定阶</span></div><ol>${tierMarkup}</ol></section>
</main>
<main id="atlas" hidden aria-label="四十锋剑谱"></main>
<p id="save-error" role="alert" hidden></p>
<div role="status" aria-live="polite" class="sr" id="announce"></div>
<dialog id="result" aria-labelledby="result-title"><div class="modal-top"><h2 id="result-title">${icon('spark')}铸造完成</h2><button class="close" aria-label="关闭成品卡">×</button></div><div id="card"></div></dialog>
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
type Swing = HammerMotion & { before: Game; strike?: Strike; final: boolean; resultNotBefore?: number }
let swing: Swing | null = null
const impacts: ForgeImpact[] = []
const rhythm = new HammerRhythm()
let soundOn = true
let audio: AudioContext | undefined
const mainCanvas = $<HTMLCanvasElement>('forge')
const ctx = mainCanvas.getContext('2d')!
let forgeSize = mainCanvas.getBoundingClientRect()
new ResizeObserver(([entry]) => { forgeSize = entry.contentRect }).observe(mainCanvas)
const action = $<HTMLButtonElement>('action')
const newForgeLabel = '上砧 · 1 铸币'
const result = $<HTMLDialogElement>('result')
const saveDialog = $<HTMLDialogElement>('save-dialog')
const openSave = $<HTMLButtonElement>('open-save')
const scene = $('scene')
const reveal = createReveal($<HTMLButtonElement>('tianzhu-reveal'))
const camera = forgeCamera(scene, () => {
  refresh()
  action.focus({ preventScroll: true })
})
function announce(message: string) { $('announce').textContent = message }
function primeAudio() {
  if (!soundOn) return
  try { audio ??= new AudioContext(); if (audio.state === 'suspended') void audio.resume().catch(() => {}) } catch { /* Audio is optional. */ }
}
const tones: Record<HammerKind, { notes: number[]; decay: number }> = {
  平锤: { notes: [310, 730, 1140], decay: .10 },
  稳锤: { notes: [345, 820, 1280], decay: .13 },
  重锤: { notes: [205, 610, 1020], decay: .17 },
  爆锤: { notes: [150, 540, 1520, 2210], decay: .23 },
  惊雷锤: { notes: [260, 1540, 2870, 3620], decay: .30 },
  天火锤: { notes: [490, 980, 1470, 2450], decay: .42 },
}
function clang(kind: HammerKind) {
  if (!audio || !soundOn || audio.state === 'closed') return
  const at = audio.currentTime, tone = tones[kind]
  tone.notes.forEach((hz, i) => {
    const osc = audio!.createOscillator(), env = audio!.createGain()
    osc.type = i === 0 ? 'triangle' : 'sine'; osc.frequency.setValueAtTime(hz, at)
    const end = at + tone.decay + i * .015
    env.gain.setValueAtTime(.095 / (i + 1), at); env.gain.exponentialRampToValueAtTime(.0001, end)
    osc.connect(env).connect(audio!.destination); osc.start(at); osc.stop(end)
  })
}
function refreshSound() {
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
function capNote(s: LoggedStrike) {
  return 'rolled' in s && s.rolled !== s.gain ? `抽中 +${s.rolled}` : ''
}
function logRow(s: LoggedStrike, i: number) {
  const note = capNote(s)
  return `<div class="log-row" data-kind="${strikeName(s)}"><span class="index">${String(i + 1).padStart(2, '0')}</span><span class="hit-name">${strikeName(s)}${note ? `<em>${note}</em>` : ''}</span><b>${note ? '实计 ' : ''}+${s.gain}</b><small>${s.total} 武力</small></div>`
}
function paintStamps(sword: Game['current']) {
  const count = sword?.cap ?? strikeCount, hits = sword?.strikes ?? []
  const legacy = hits.length === count && hits.every(s => !('kind' in s))
  $('forge-mode').textContent = legacy ? '旧制锤录' : '六锤定器'
  $('stamp-count').textContent = `${hits.length} / ${count} 锤`
  $('stamps').innerHTML = Array.from({ length: count }, (_, i) => {
    const hit = hits[i]
    if (!hit) return `<li aria-label="第${i+1}锤待落">${icon('hammer')}<small>第${i+1}锤</small></li>`
    const name = strikeName(hit)
    const summary = `第${i+1}锤 · ${name} · ${capNote(hit)} 实计 +${hit.gain}`
    return `<li class="stamped" data-kind="${name}" aria-label="${summary}" title="${summary}"><b>+${hit.gain}</b><small>${name.replace('旧制','')}</small></li>`
  }).join('')
  paintIcons($('stamps'))
}
const atlasHost = $('atlas')
let rackPage = 0
const rackSelect = $<HTMLSelectElement>('rack-chapter')
const atlas = createAtlas(atlasHost, {
  game: () => game, leave: leaveAtlas, claim: claimBatch, equip: equipWeapon,
  best: id => showResult('best', id),
  keeper: async id => {
    const ok = await change(draft => designateKeeper(draft, id))
    if (ok) { refresh(); announce(`镇坊剑为${weapons[id].name}，称号四十锋主`) }
    return ok
  },
})
function chapterOf(id: WeaponId) { return chapters.findIndex(ch => ch.ids.includes(id)) }
function openAtlas() {
  if (swing || busy || camera.phase === 'leaving') return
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
      draft.selected = chapters[index].ids[0]; draft.current = null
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
  if (swing || camera.phase === 'leaving' || chapterOf(id) >= game.claimedChapters) return
  if (game.selected !== id) {
    if (stageOf(game) === 'forging') return
    if (!await change(draft => { draft.selected = id; draft.current = null })) return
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
const rankElements = document.querySelectorAll<HTMLElement>('[data-rank]')
const backdropReady = new Map<HTMLElement, Promise<boolean>>()
for (const layer of document.querySelectorAll<HTMLElement>('.rank-backdrop')) {
  backdropReady.set(layer, layer.querySelector('img')!.decode().then(() => {
    layer.classList.add('decoded')
    return true
  }, () => false))
}
let forgeForm: WeaponForm = 'base'
function refreshScore(id: WeaponId, sword: Game['current']) {
  const score = sword?.score ?? 0, strikes = sword?.strikes ?? [], rank = rating(score)
  forgeForm = weaponForm(id, score)
  blueprint('blueprint', id, forgeForm)
  blueprint('rack-' + id, id, forgeForm)
  $('weapon-detail').textContent = weaponDescription(id, forgeForm)
  $('rack-' + id).parentElement!.title = weaponDescription(id, forgeForm)
  paintStamps(sword)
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
  const stage = stageOf(shown)
  const settling = !!swing || camera.phase === 'leaving'
  const id = shown.selected, weapon = weapons[id], entry = shown.records[id]
  $('weapon-name').textContent = weapon.name
  $('weapon-kind').textContent = weapon.kind
  $('blueprint').setAttribute('aria-label', weapon.name + '全貌')
  mainCanvas.setAttribute('aria-label', '铁砧上的' + weapon.name + '与锻锤')
  originalImage(id, 'mingqi')
  originalImage(id, 'tianzhu')
  $('open-atlas').toggleAttribute('disabled', settling)
  openSave.disabled = settling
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
    if (key !== id && !button.hidden) {
      const form = weaponForm(key, shown.records[key]?.best.score ?? 0)
      blueprint('rack-' + key, key, form)
      button.title = weaponDescription(key, form)
    }
  }
  refreshScore(id, shown.current)
  $('collection').hidden = !entry
  if (entry) {
    $('times').textContent = `已铸 ${entry.count} 次`
    $('best').innerHTML = `<span>最佳纪录</span><b>${entry.best.score} 武力 · ${rating(entry.best.score)}</b>`
    $('recent').innerHTML = `<span>最近成品</span><b>${entry.last.score} 武力 · ${rating(entry.last.score)}</b>`
    $<HTMLButtonElement>('best').disabled = $<HTMLButtonElement>('recent').disabled = settling
  }
  const labels = { waiting: '领取十款剑胚', claimed: newForgeLabel, forging: camera.phase === 'wide' ? '继续打剑' : '暂离锻造', finished: '查看本次成品' }
  const image = { waiting: 'box', claimed: 'anvil', forging: 'hammer', finished: 'sword' }
  action.innerHTML = `${icon(image[stage])}${swing && stage === 'finished' ? '收锤中' : labels[stage]}`
  action.disabled = camera.phase === 'leaving' || (!!swing && stage === 'finished')
  paintIcons(action); atlas.refresh()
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
  const title = kind === 'best' ? '最佳纪录' : '本次成品'
  $('result-title').innerHTML = `${icon(kind === 'best' ? 'book' : 'spark')}${title}`
  $('card').innerHTML = `<div class="result-art blueprint"><canvas id="finished-art" width="500" height="190" aria-label="成品${weapon.name}"></canvas></div><div class="result-body"><div class="result-name"><div><p>成品 · ${weapon.kind}</p><h3>${weapon.name} <span style="color:${tiers.find(t => t.name === rank)?.color}">${rank}</span></h3></div><div><p>最终武力</p><strong>${item.score}</strong></div></div><p class="promotion">${before !== rank ? `末锤升阶　${before} → <b>${rank}</b>` : `末锤定阶　<b>${rank}</b>`}<span>本锤 +${last.gain}</span></p><h4>逐锤记录 <small>${records.length} 锤</small></h4><div class="result-log">${records.map(logRow).join('')}</div><p class="best-line">此款最高 <b>${entry.best.score} 武力 · ${rating(entry.best.score)}</b></p>
  ${stageOf(game) === 'forging' ? '' : `<button class="primary" id="again">${icon('hammer')}${newForgeLabel}</button>`}
  ${!inAtlas && milestone(game) ? `<button class="milestone" id="result-next">${milestone(game)}</button>` : ''}
  <button class="back-to-forge" id="back">${inAtlas ? '返回剑谱' : stageOf(game) === 'forging' ? '继续打剑' : '返回剑架'}</button></div>`
  if ($('result-next')) $('result-next').onclick = openAtlas
  blueprint('finished-art', id, weaponForm(id, item.score)); paintIcons(result); result.showModal()
  if ($('again')) $('again').onclick = () => void startNewForge(id)
  $('back').onclick = () => {
    result.close()
    if (!inAtlas) {
      if (stageOf(game) === 'forging') beginForge()
      else rack.find(button => button.dataset.weapon === game.selected)?.focus()
    }
  }
}
function resetFeedback() {
  reveal.cancel()
  rhythm.reset(); swing = null; impacts.length = 0
  $('impact').replaceChildren()
}
function saveError(text: string) {
  $('save-error').textContent = text; $('save-error').hidden = !text
}
function showSavedGame(saved: Game) {
  game = saved
  camera.reset()
  if (result.open) result.close()
  saveError('')
  rackPage = chapterOf(game.selected); resetFeedback(); refresh()
  if (saveDialog.open) $('save-current-progress').textContent = progressSummary(game)
  if (!saveDialog.open && atlasHost.hidden && stageOf(game) === 'finished') showResult('last')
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
function beginForge() {
  resetFeedback(); camera.reset(); camera.enter(); refresh()
  if ((game.current?.score ?? 0) < 130) reveal.prepare(game.selected)
  announce(weapons[game.selected].name + '已上砧，山景正在显现')
}
async function startNewForge(id: WeaponId) {
  if (busy || swing || stageOf(game) === 'forging') return
  const started = await change(draft => startForge(draft, id))
  if (!started && (game.coins !== 0 || stageOf(game) === 'forging')) return
  if (result.open) result.close()
  if (!atlasHost.hidden) leaveAtlas()
  if (started) {
    rackPage = chapterOf(id)
    beginForge()
  } else {
    camera.reset(); refresh()
    saveError('铸币不足')
    action.focus({ preventScroll: true })
  }
}
async function takeAction() {
  if (!atlasHost.hidden || result.open || swing || busy) return
  primeAudio()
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
  if (reveal.active || camera.phase !== 'close' || !atlasHost.hidden || result.open || swing?.final || stageOf(game) !== 'forging' || (busy && !swing)) return
  const now = performance.now()
  primeAudio()
  const beat = rhythm.press(now, canFollow(now))
  if (beat !== null) void startHammer(beat)
}
async function startHammer(start: number) {
  const sword = game.current!
  const stroke: Swing = {
    start, from: hammerLift(start, swing), landedAt: null,
    contactDue: contactDeadline(start, impacts.at(-1)?.at ?? null),
    before: game, final: sword.strikes.length + 1 === sword.cap,
  }
  swing = stroke
  openSave.disabled = true
  $<HTMLButtonElement>('open-atlas').disabled = true
  $<HTMLButtonElement>('best').disabled = $<HTMLButtonElement>('recent').disabled = true
  // Keep the accepted hit across refresh, and reveal its single saved roll at contact.
  let rolled: Strike | undefined
  const saved = await change(draft => { rolled = strikeGame(draft) })
  if (swing !== stroke) return
  if (!saved || !rolled) { resetFeedback(); refresh(); return }
  if (crossesTianzhu(rolled)) {
    rhythm.reset()
    impacts.length = 0
    $('impact').replaceChildren()
    action.disabled = true
    const strike = rolled
    void reveal.start(game.selected, soundOn, audio, () => {
      stroke.landedAt = performance.now()
      refreshScore(game.selected, game.current)
      announce(`${weapons[game.selected].name}天铸显剑，累计武力 ${strike.total}`)
    }, () => {
      swing = null
      if (stroke.final) camera.leave(() => showResult('last'))
      else mainCanvas.focus({preventScroll: true})
      refresh()
    })
    return
  }
  const image = originalImage(game.selected, weaponForm(game.selected, rolled.total))
  if (image && !image.complete) await image.decode().catch(() => {})
  if (swing === stroke) {
    forgeAnchor(game.selected, weaponForm(game.selected, rolled.total))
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
  const enteringBackdrop = refreshScore(game.selected, game.current)
  if (stroke.final && enteringBackdrop) {
    // Give the new scene a moment before the card covers it, even on a cold image load.
    stroke.resultNotBefore = Infinity
    backdropReady.get(enteringBackdrop)!.then(ready => {
      stroke.resultNotBefore = performance.now() + (ready ? 950 : 720)
    })
  }
  const note = capNote(strike)
  $('impact').innerHTML = `<div class="strike-pop" data-kind="${strike.kind}"><small>${strike.kind}${note ? ' · ' + note : ''}</small><b>${note ? '实计 ' : ''}+${strike.gain}</b><span>${strike.total} 武力 · ${rating(strike.total)}</span></div>`
  announce(`${strike.kind}，抽中 ${strike.rolled}，实计 ${strike.gain}，累计武力 ${strike.total}，${rating(strike.total)}`)
  stroke.landedAt = performance.now()
  impacts.push({ at: stroke.landedAt, strike, anchor: forgeAnchor(game.selected, forgeForm) })
  clang(strike.kind)
}
function frame() {
  const now = performance.now()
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
      if (finished) camera.leave(() => showResult('last'))
      refresh()
    }
  }
  if (camera.phase === 'close' && stageOf(game) === 'forging' && !result.open && !busy && canFollow(now)) {
    const queued = rhythm.poll(now)
    if (queued !== null) void startHammer(queued)
  }
  const pixelRatio = window.devicePixelRatio
  const width = Math.round(forgeSize.width * pixelRatio)
  const height = Math.round(forgeSize.height * pixelRatio)
  if (width > 0 && height > 0) {
    if (mainCanvas.width !== width) mainCanvas.width = width
    if (mainCanvas.height !== height) mainCanvas.height = height
    const lift = swing && !swing.strike ? swing.from : hammerLift(now, swing)
    const motion = swing ? Math.min(1, Math.max(0, 1 - lift / 1.18)) : 0
    drawForge(ctx, now, lift, impacts, motion, game.selected, forgeForm)
  }
  requestAnimationFrame(frame)
}

for (const button of rack) {
  const id = button.dataset.weapon as WeaponId
  button.onclick = () => equipWeapon(id)
}
rackSelect.onchange = () => { rackPage = Number(rackSelect.value); refresh() }
$('open-atlas').onclick = $('milestone').onclick = openAtlas
$('best').onclick = () => showResult('best')
$('recent').onclick = () => showResult('last')
action.onclick = event => {
  if (event.detail > 1 || camera.phase === 'leaving') return
  if (camera.phase !== 'wide' && stageOf(game) === 'forging') { pauseForge(); return }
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
scene.onpointerup = () => { edgeStart = null; primeAudio() }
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
document.addEventListener('keydown', e => {
  if (reveal.active) {
    if (e.code === 'Space' || e.code === 'Escape') e.preventDefault()
    return
  }
  if (camera.phase === 'wide' || result.open || !atlasHost.hidden) return
  if (e.code === 'Escape') { e.preventDefault(); pauseForge(); return }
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
document.addEventListener('visibilitychange', () => { if (document.hidden) rhythm.cancelBuffer() })
$('sound').onclick = () => { soundOn = !soundOn; primeAudio(); refreshSound() }
result.querySelector<HTMLButtonElement>('.close')!.onclick = () => result.close()
window.addEventListener('storage', event => { if (isGameStorageEvent(event)) restore() })
const expand = $('expand')
expand.onclick = () => {
  if (camera.phase !== 'wide') pauseForge()
  else if (stageOf(game) === 'forging') beginForge()
  else camera.enter(true)
}
const initialBackup = document.getElementById('initial-game-backup')?.textContent ?? undefined
refreshSound(); restore(initialBackup); paintIcons(); requestAnimationFrame(frame)
