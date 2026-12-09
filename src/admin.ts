import './admin.css'
import {
  MAX_GRANT_COINS,
  archiveCurrentSave,
  chapterSummary,
  deleteArchive,
  grantCoins,
  isArchiveStorageEvent,
  listArchives,
  restoreArchive,
  syncArchivesFromCloud,
  type ArchiveEntry,
} from './admin-vault'
import { weaponIds, weapons } from './catalog'
import { icon, paintIcons } from './icons'
import {
  exportGame,
  forgedCount,
  freshGame,
  importGame,
  isCloudConnected,
  isGameStorageEvent,
  loadGame,
  parseGameBackup,
  stageOf,
  syncFromCloud,
  type Game,
} from './save'

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T

function escapeHtml(text: string) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

$('admin-app').innerHTML = `
<header class="admin-header">
  <div class="admin-mast">
    <div class="admin-brand">
      <span class="admin-mark">${icon('hammer')}</span>
      <strong>武器大师</strong>
      <span class="admin-badge">线上管理台</span>
    </div>
    <a class="back-link" href="./">返回工坊</a>
  </div>
</header>
<main class="admin-main">
  <section class="panel" aria-labelledby="live-title">
    <div class="panel-head">
      <div>
        <h2 id="live-title">${icon('sword')}当前存档状态</h2>
        <p class="panel-sub" id="cloud-status">正在检测云端存档连接…</p>
      </div>
      <button type="button" class="outline-btn" id="refresh-live">刷新状态</button>
    </div>
    <dl class="stats-grid" id="live-stats"></dl>
  </section>

  <section class="panel" aria-labelledby="coins-title">
    <div class="panel-head">
      <div>
        <h2 id="coins-title">${icon('spark')}添加铸币</h2>
        <p class="panel-sub">需通过双层验证（第一层确认数量，第二层校验管理密码）后方可入账。</p>
      </div>
    </div>
    <div class="coin-controls">
      <div class="preset-group" role="group" aria-label="快捷铸币数量">
        ${[10, 50, 100, 500].map(n => `<button type="button" class="chip-btn" data-preset="${n}" aria-pressed="${n === 50}">+${n}</button>`).join('')}
      </div>
      <input id="coin-amount" class="text-input num" type="number" min="1" max="${MAX_GRANT_COINS}" step="1" value="50" aria-label="添加铸币数量">
      <button type="button" class="primary-btn" id="open-grant-coins">添加铸币</button>
    </div>
    <p class="notice" id="coin-notice" role="status" hidden></p>
  </section>

  <section class="panel" aria-labelledby="vault-title">
    <div class="panel-head">
      <div>
        <h2 id="vault-title">${icon('book')}存档归档与返回存档</h2>
        <p class="panel-sub">随时把当前进度归档到浏览器归档库（最多 20 份），或一键返回任意历史归档，也支持 JSON 文件导出与恢复。</p>
      </div>
    </div>
    <div class="archive-bar">
      <input id="archive-label" class="text-input" type="text" maxlength="40" placeholder="归档备注（可选，如：第二章开荒前）">
      <button type="button" class="primary-btn" id="create-archive">归档当前存档</button>
      <button type="button" class="outline-btn" id="export-json">导出 JSON</button>
      <button type="button" class="outline-btn" id="choose-json">从 JSON 恢复</button>
      <input id="json-file" type="file" accept=".json,application/json" hidden>
    </div>
    <p class="notice" id="vault-notice" role="status" hidden></p>
    <ul class="archive-list" id="archive-list" aria-label="历史归档列表"></ul>
  </section>
</main>

<dialog id="coin-dialog" aria-labelledby="coin-dialog-title">
  <div class="modal-top">
    <h3 id="coin-dialog-title">添加铸币 · 双层验证</h3>
    <button type="button" class="close-btn" id="close-coin-dialog" aria-label="关闭">×</button>
  </div>
  <div class="modal-body" id="coin-dialog-body"></div>
</dialog>

<dialog id="restore-dialog" aria-labelledby="restore-dialog-title">
  <div class="modal-top">
    <h3 id="restore-dialog-title">确认返回存档</h3>
    <button type="button" class="close-btn" id="close-restore-dialog" aria-label="关闭">×</button>
  </div>
  <div class="modal-body" id="restore-dialog-body"></div>
</dialog>
`

paintIcons()

let game: Game = freshGame()
let busy = false

const coinAmountInput = $<HTMLInputElement>('coin-amount')
const presetButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-preset]'))
const coinNotice = $('coin-notice')
const vaultNotice = $('vault-notice')
const archiveLabelInput = $<HTMLInputElement>('archive-label')
const archiveListEl = $('archive-list')
const jsonFileInput = $<HTMLInputElement>('json-file')
const coinDialog = $<HTMLDialogElement>('coin-dialog')
const coinDialogBody = $('coin-dialog-body')
const restoreDialog = $<HTMLDialogElement>('restore-dialog')
const restoreDialogBody = $('restore-dialog-body')

function showNotice(el: HTMLElement, text: string, isError = false) {
  el.textContent = text
  el.classList.toggle('error', isError)
  el.hidden = !text
}

function stageLabel(saved: Game) {
  switch (stageOf(saved)) {
    case 'waiting': return '待领剑胚'
    case 'claimed': return `${weapons[saved.selected].name} · 待上砧`
    case 'forging': return `${weapons[saved.selected].name} · 锻造中 (${saved.current?.strikes.length ?? 0}/${saved.current?.cap ?? 6})`
    case 'finished': return `${weapons[saved.selected].name} · 已成 (${saved.current?.score ?? 0} 武力)`
  }
}

function renderLiveStats() {
  $('live-stats').innerHTML = `
    <div class="stat-card"><dt>当前铸币</dt><dd class="accent">${game.coins}</dd></div>
    <div class="stat-card"><dt>已铸兵器</dt><dd>${forgedCount(game)} / ${weaponIds.length}</dd></div>
    <div class="stat-card"><dt>章节进度</dt><dd>${chapterSummary(game.claimedChapters)}</dd></div>
    <div class="stat-card"><dt>工坊状态（rev #${game.revision}）</dt><dd>${escapeHtml(stageLabel(game))}</dd></div>
  `
}

function downloadJson(text: string, filename: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.hidden = true
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

function renderArchives() {
  const entries = listArchives()
  if (!entries.length) {
    archiveListEl.innerHTML = '<li class="empty-hint">暂无归档快照。点击上方「归档当前存档」即可留存一份随时可返回的备份。</li>'
    return
  }
  archiveListEl.innerHTML = entries.map(entry => `
    <li class="archive-item" data-id="${escapeHtml(entry.id)}">
      <div class="archive-info">
        <strong>${escapeHtml(entry.label)}</strong>
        <div class="archive-meta">
          <span>${escapeHtml(entry.createdAt)}</span>
          <span>铸币 <b>${entry.coins}</b></span>
          <span>已铸 ${entry.forged}/${weaponIds.length} 款</span>
          <span>当前剑：${escapeHtml(weapons[entry.selected].name)}</span>
        </div>
      </div>
      <div class="archive-actions">
        <button type="button" class="primary-btn" data-act="restore">返回此存档</button>
        <button type="button" class="outline-btn" data-act="download">下载 JSON</button>
        <button type="button" class="danger-btn" data-act="delete">删除</button>
      </div>
    </li>
  `).join('')
}

async function syncLive() {
  try {
    await syncFromCloud()
    await syncArchivesFromCloud()
    game = await loadGame()
    const statusEl = $('cloud-status')
    statusEl.textContent = isCloudConnected()
      ? '云端已连接（Cloudflare KV）· 手机与电脑端存档及归档实时互通。'
      : '本地模式 · 当前仅读写本浏览器存档（部署到 Cloudflare Pages 并绑定 FORGE_KV 后自动开启云同步）。'
    renderLiveStats()
    renderArchives()
  } catch {
    showNotice(vaultNotice, '读取存档失败，请检查网络或浏览器存储权限。', true)
  }
}

// Preset coin buttons
for (const btn of presetButtons) {
  btn.onclick = () => {
    coinAmountInput.value = btn.dataset.preset!
    for (const b of presetButtons) b.setAttribute('aria-pressed', String(b === btn))
  }
}
coinAmountInput.oninput = () => {
  for (const b of presetButtons) b.setAttribute('aria-pressed', String(b.dataset.preset === coinAmountInput.value))
}

// Two-layer verified coin grant flow
let pendingGrantAmount = 0
let firstLayerConfirmed = false

function openCoinLayer1(amount: number) {
  pendingGrantAmount = amount
  firstLayerConfirmed = false
  coinDialogBody.innerHTML = `
    <span class="step-tag">第 1 / 2 层验证 · 操作确认</span>
    <p>确认要为当前存档添加 <strong>+${amount} 铸币</strong> 吗？确认后将进入第 2 层密码验证。</p>
    <div class="compare-box">
      <div><span>当前余额</span><strong>${game.coins} 铸币</strong></div>
      <div><span>本次添加</span><strong>+${amount} 铸币</strong></div>
      <div><span>添加后余额</span><strong>${game.coins + amount} 铸币</strong></div>
    </div>
    <div class="modal-actions">
      <button type="button" class="outline-btn" id="coin-cancel-1">取消</button>
      <button type="button" class="primary-btn" id="coin-confirm-1">确定，进入密码验证</button>
    </div>
  `
  $('coin-cancel-1').onclick = () => coinDialog.close()
  $('coin-confirm-1').onclick = () => {
    firstLayerConfirmed = true
    openCoinLayer2()
  }
  if (!coinDialog.open) coinDialog.showModal()
}

function openCoinLayer2() {
  coinDialogBody.innerHTML = `
    <span class="step-tag">第 2 / 2 层验证 · 密码校验</span>
    <p>已通过第 1 层确认（待添加 <strong>+${pendingGrantAmount} 铸币</strong>）。请输入管理密码完成入账：</p>
    <form id="coin-pass-form" class="password-row">
      <label for="coin-password">管理密码</label>
      <input id="coin-password" class="text-input" type="password" inputmode="numeric" autocomplete="off" placeholder="请输入 6 位管理密码" required>
      <p class="notice error" id="coin-pass-error" role="alert" hidden></p>
      <div class="modal-actions">
        <button type="button" class="outline-btn" id="coin-back-1">返回上一步</button>
        <button type="submit" class="primary-btn" id="coin-submit-2">验证密码并入账</button>
      </div>
    </form>
  `
  const passInput = $<HTMLInputElement>('coin-password')
  const passError = $('coin-pass-error')
  const submitBtn = $<HTMLButtonElement>('coin-submit-2')
  $('coin-back-1').onclick = () => openCoinLayer1(pendingGrantAmount)
  $<HTMLFormElement>('coin-pass-form').onsubmit = async event => {
    event.preventDefault()
    if (busy || !firstLayerConfirmed) return
    busy = true
    submitBtn.disabled = true
    passError.hidden = true
    try {
      const fresh = await loadGame()
      game = fresh
      const res = await grantCoins(game.revision, pendingGrantAmount, firstLayerConfirmed, passInput.value)
      if (!res.ok) {
        if (res.reason === 'wrong_password') {
          passError.textContent = '密码错误，未添加铸币，请重新输入。'
          passError.hidden = false
          passInput.select()
          return
        }
        if (res.reason === 'stale') {
          await syncLive()
          passError.textContent = '检测到存档已更新，请重新核对余额后再试。'
          passError.hidden = false
          return
        }
        passError.textContent = '添加铸币失败，请检查数量是否合法。'
        passError.hidden = false
        return
      }
      game = res.game
      renderLiveStats()
      coinDialog.close()
      showNotice(coinNotice, `已通过双层验证，成功添加 +${res.added} 铸币！当前余额：${game.coins} 铸币。`)
    } finally {
      busy = false
      submitBtn.disabled = false
    }
  }
  passInput.focus()
}

$('open-grant-coins').onclick = async () => {
  showNotice(coinNotice, '')
  const amount = Number(coinAmountInput.value)
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > MAX_GRANT_COINS) {
    showNotice(coinNotice, `请输入 1 到 ${MAX_GRANT_COINS} 之间的整数铸币数量。`, true)
    return
  }
  await syncLive()
  openCoinLayer1(amount)
}

$('close-coin-dialog').onclick = () => coinDialog.close()
coinDialog.onclose = () => { firstLayerConfirmed = false }

// Archive creation & restore
$('create-archive').onclick = async () => {
  if (busy) return
  busy = true
  try {
    const entry = await archiveCurrentSave(archiveLabelInput.value)
    archiveLabelInput.value = ''
    await syncLive()
    showNotice(vaultNotice, `已归档当前存档「${entry.label}」（铸币 ${entry.coins} · 已铸 ${entry.forged}/${weaponIds.length} 款）。`)
  } catch {
    showNotice(vaultNotice, '归档失败，请检查浏览器存储空间与权限。', true)
  } finally {
    busy = false
  }
}

$('export-json').onclick = async () => {
  try {
    const text = await exportGame()
    const stamp = new Date().toISOString().slice(0, 19).replaceAll(':', '-')
    downloadJson(text, `weapon-master-admin-${stamp}.json`)
    showNotice(vaultNotice, '已触发当前存档 JSON 下载。')
  } catch {
    showNotice(vaultNotice, '导出 JSON 失败。', true)
  }
}

function openRestoreConfirm(title: string, targetGame: Game, onConfirm: (autoBackup: boolean) => Promise<void>) {
  restoreDialogBody.innerHTML = `
    <p>即将返回存档 <strong>${escapeHtml(title)}</strong>，当前主游戏的进度将被覆盖：</p>
    <div class="compare-box">
      <div><span>目标存档</span><strong>铸币 ${targetGame.coins} · 已铸 ${forgedCount(targetGame)}/${weaponIds.length}</strong></div>
      <div><span>当前存档</span><strong>铸币 ${game.coins} · 已铸 ${forgedCount(game)}/${weaponIds.length}</strong></div>
    </div>
    <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:var(--dim);cursor:pointer;">
      <input id="auto-backup-before-restore" type="checkbox" checked>
      返回前先自动归档当前进度（防误覆盖）
    </label>
    <div class="modal-actions">
      <button type="button" class="outline-btn" id="restore-cancel">取消</button>
      <button type="button" class="primary-btn" id="restore-confirm">确认返回此存档</button>
    </div>
  `
  $('restore-cancel').onclick = () => restoreDialog.close()
  $('restore-confirm').onclick = async () => {
    if (busy) return
    busy = true
    const btn = $<HTMLButtonElement>('restore-confirm')
    btn.disabled = true
    try {
      const autoBackup = $<HTMLInputElement>('auto-backup-before-restore').checked
      await onConfirm(autoBackup)
      restoreDialog.close()
    } finally {
      busy = false
      btn.disabled = false
    }
  }
  if (!restoreDialog.open) restoreDialog.showModal()
}

$('close-restore-dialog').onclick = () => restoreDialog.close()

archiveListEl.onclick = async event => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-act]')
  const item = button?.closest<HTMLLIElement>('.archive-item')
  if (!button || !item) return
  const id = item.dataset.id!
  const entry = listArchives().find(a => a.id === id)
  if (!entry) {
    renderArchives()
    return
  }
  const act = button.dataset.act
  if (act === 'download') {
    downloadJson(entry.data, `weapon-master-${entry.createdAt.replaceAll(/[: ]/g, '-')}.json`)
    showNotice(vaultNotice, `已下载归档「${entry.label}」的 JSON 文件。`)
    return
  }
  if (act === 'delete') {
    deleteArchive(id)
    renderArchives()
    showNotice(vaultNotice, `已删除归档「${entry.label}」。`)
    return
  }
  if (act === 'restore') {
    await syncLive()
    const target = parseGameBackup(entry.data)
    openRestoreConfirm(entry.label, target, async autoBackup => {
      if (autoBackup) await archiveCurrentSave(`返回前自动留档`)
      const latest = await loadGame()
      const res = await restoreArchive(id, latest.revision)
      if (!res.applied) {
        await syncLive()
        showNotice(vaultNotice, '存档在操作期间发生变化，请重试返回。', true)
        return
      }
      game = res.game
      renderLiveStats()
      renderArchives()
      showNotice(vaultNotice, `已成功返回归档「${entry.label}」（铸币 ${game.coins} · 已铸 ${forgedCount(game)}/${weaponIds.length} 款）。`)
    })
  }
}

$('choose-json').onclick = () => jsonFileInput.click()
jsonFileInput.onchange = async () => {
  const file = jsonFileInput.files?.[0]
  if (!file) return
  try {
    const text = await file.text()
    const target = parseGameBackup(text)
    await syncLive()
    openRestoreConfirm(file.name, target, async autoBackup => {
      if (autoBackup) await archiveCurrentSave('导入 JSON 前自动留档')
      const latest = await loadGame()
      const res = await importGame(latest.revision, text)
      if (!res.applied) {
        await syncLive()
        showNotice(vaultNotice, '存档已变化，请重新选择文件导入。', true)
        return
      }
      game = res.game
      renderLiveStats()
      renderArchives()
      showNotice(vaultNotice, `已从文件「${file.name}」恢复存档（铸币 ${game.coins}）。`)
    })
  } catch {
    showNotice(vaultNotice, '无法识别该文件，请选择《武器大师》导出的 JSON 存档。', true)
  } finally {
    jsonFileInput.value = ''
  }
}

$('refresh-live').onclick = () => {
  showNotice(vaultNotice, '')
  showNotice(coinNotice, '')
  void syncLive()
}

window.addEventListener('storage', event => {
  if (isGameStorageEvent(event) || isArchiveStorageEvent(event)) void syncLive()
})

void syncLive()
