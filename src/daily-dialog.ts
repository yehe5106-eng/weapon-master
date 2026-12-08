import { weapons, type WeaponId } from './catalog'
import { dailyColors, dailySeed, dailyShareText, dailyTitle, dailyTotal, type DailyState } from './daily'
import { hammers, rating, weaponTrait } from './forge'
import { icon, paintIcons } from './icons'
import { exportDailyPoster } from './poster'
import './daily-dialog.css'

const ordinals=['一','二','三']

function overview(daily: DailyState) {
  const entered=daily.bouts.some(b=>b.attempts>0)
  const next=daily.bouts.findIndex(b=>b.sword.strikes.length<6)
  const cards=daily.bouts.map(({weaponId,sword,attempts},i)=>{
    const weapon=weapons[weaponId], trait=weaponTrait(weaponId)
    const n=sword.strikes.length, done=n===6
    const status=done ? `已铸成 · ${sword.score} 武力（${rating(sword.score)}）` :
      attempts ? `进行中 · 已打 ${n}/6 锤（${sword.score} 武力）` : '待开炉'
    return `<li class="daily-bout" data-current="${i===next}" data-done="${done}">
      <small>第${ordinals[i]}炉</small><div><strong>${weapon.name} · ${weapon.kind}</strong>
      <p>剑格 · ${trait.name}　${trait.description}</p><span>${status}</span></div>
      ${done?'<b aria-hidden="true">◆ 已成</b>':''}</li>`
  }).join('')
  return `<section class="daily-rules"><strong>今日配发锻锤 · ${hammers[daily.hammer].name}</strong>
    <p>同日同种，三炉共用这把锤。完成三炉得 5 铸币，总武力达到 240 再加 3 铸币。</p>
    <small>炉种 #${dailySeed(daily.dateKey)}　·　试炼免费，可随时暂离续打。</small></section>
    <ol class="daily-bouts">${cards}</ol>
    <button type="button" id="daily-enter" class="primary">${entered ? `进入试炼铁砧 · 续打第${ordinals[next]}炉（${weapons[daily.bouts[next].weaponId].name}）` : '开始今日试炼'}</button>
    <button type="button" class="back-to-forge" data-daily-close>返回工坊</button>`
}

function results(daily: DailyState) {
  const total=dailyTotal(daily)
  return `<section class="daily-score"><div><small>${daily.dateKey} · ${hammers[daily.hammer].name}</small>
    <p>试炼评定　<strong>${dailyTitle(total)}</strong></p></div>
    <div><small>三炉总武力</small><p><b>${total}</b> / 465</p></div></section>
    <p class="daily-reward"><span>◆ ${daily.rewardCoins ? '今日试炼赏金已入工坊账 · 首通 +5'+(daily.rewardCoins===8?'，达到 240 加赏 +3':'') : '本日首通赏金已领取'}</span><b>+${daily.rewardCoins} 铸币</b></p>
    <section class="daily-matrix" aria-label="十八锤战绩"><h3>三炉十八锤锤谱</h3><p>平 / 稳 / 重 / 爆 / 惊雷 / 天火，白框标记施展炉火的锤印。</p>
    ${daily.bouts.map((bout,i)=>{
      const mark=bout.fireStrike ? `第 ${bout.fireStrike} 锤${bout.fireKind==='surge'?'催火':'淬定'}` : bout.sword.fireUsed ? '炉火锤已撤回' : '未用炉火'
      const cells=bout.sword.strikes.map((s,j)=>{
        const kind='kind' in s?s.kind:'平锤', active=bout.fireStrike===j+1
        const hint=`第 ${j+1} 锤 · ${kind}${active?' · '+mark:''}`
        return `<i role="img" aria-label="${hint}" title="${hint}" class="${active?'daily-fired':''}" style="background:${dailyColors[kind]}"></i>`
      }).join('')
      return `<div class="daily-matrix-row"><strong>第${ordinals[i]}炉 · ${weapons[bout.weaponId].name}</strong>
        <div class="daily-blocks">${cells}</div><small>${mark}</small><b>${bout.sword.score} · ${rating(bout.sword.score)}</b></div>`
    }).join('')}</section>
    <div class="daily-share"><button id="daily-poster" type="button" class="primary">拓印今日试炼帖 · 下载战绩长图 PNG</button>
      <button id="daily-copy" type="button" class="outline-button">复制十八锤战绩密文</button>
      <p id="daily-share-status" role="status" aria-live="polite"></p></div>
    <button type="button" class="back-to-forge" data-daily-close>返回工坊 · 明日零点换新炉</button>`
}

export function createDailyDialog(dialog: HTMLDialogElement,onEnter: ()=>void) {
  function render(daily: DailyState,keeper: WeaponId|null) {
    const finished=daily.bouts.every(b=>b.sword.strikes.length===6)
    dialog.innerHTML=`<div class="modal-top"><h2 id="daily-title">${icon('spark')}${finished?'今日炉火战绩 · 三炉圆满':'今日炉火 · '+daily.dateKey}</h2>
      <button type="button" class="close" data-daily-close aria-label="关闭今日炉火">×</button></div>
      <div class="daily-dialog-body">${finished?results(daily):overview(daily)}</div>`
    paintIcons(dialog)
    dialog.querySelectorAll<HTMLButtonElement>('[data-daily-close]').forEach(b=>b.onclick=()=>dialog.close())
    const enter=dialog.querySelector<HTMLButtonElement>('#daily-enter')
    if (enter) enter.onclick=()=>{ dialog.close();onEnter() }
    if (!finished) return
    const status=dialog.querySelector<HTMLElement>('#daily-share-status')!
    const poster=dialog.querySelector<HTMLButtonElement>('#daily-poster')!
    poster.onclick=async()=>{
      poster.disabled=true;status.textContent='正在拓印试炼帖…'
      try { await exportDailyPoster(daily,keeper);status.textContent='已请求下载试炼帖 PNG，请在下载列表中查看。' }
      catch { status.textContent='拓印失败，请稍后重试。' }
      finally { poster.disabled=false }
    }
    const copy=dialog.querySelector<HTMLButtonElement>('#daily-copy')!
    copy.onclick=async()=>{
      const text=dailyShareText(daily)
      try { await navigator.clipboard.writeText(text); status.textContent='十八锤战绩密文已复制。' }
      catch {
        status.textContent='请选中并复制以下战绩密文。'
        const field=document.createElement('textarea')
        field.readOnly=true;field.value=text;field.setAttribute('aria-label','十八锤战绩密文')
        status.append(field);field.focus();field.select()
      }
    }
  }
  return {
    open(daily: DailyState,keeper: WeaponId|null) { render(daily,keeper); if (!dialog.open) dialog.showModal() },
    refresh(daily: DailyState,keeper: WeaponId|null) { if (dialog.open) render(daily,keeper) },
  }
}
