import { drawBlueprint } from './art'
import { weaponDescription, weaponForm, weaponFormLabel, weapons, type WeaponId } from './catalog'
import type { ChronicleEntry } from './chronicles'
import { dailyColors, dailySeed, dailyTitle, dailyTotal, todayKey, type DailyState } from './daily'
import { hammers, rating, tiers, weaponTrait, type HammerId, type LoggedStrike } from './forge'
import { icon, paintIcons } from './icons'
import { originalImage } from './weapon-art'

type Ctx = CanvasRenderingContext2D
type RecordForPoster = { score: number; strikes: LoggedStrike[]; hammer?: HammerId }
type SwordPosterOptions = {
  id: WeaponId; record: RecordForPoster; keeper: WeaponId | null; forgeNumber?: number
  chronicles: readonly ChronicleEntry[]; mode?: 'last' | 'best'
}
const paper = '#14171c', ink = '#f2ede0', muted = '#aaa9a4', gold = '#d9b573', bronze = '#816b4d'
const serif = '"Songti SC", "Noto Serif CJK SC", serif'
const sans = '"PingFang SC", "Microsoft YaHei", sans-serif'
const mono = '"SFMono-Regular", Consolas, monospace'
const margin = 60, width = 1080, inner = width - 2 * margin

function type(c: Ctx, size: number, color = ink, family = sans, weight = 400) {
  c.font = `${weight} ${size}px ${family}`
  c.fillStyle = color
}
function box(c: Ctx, x: number, y: number, w: number, h: number, fill: string, border: string) {
  c.fillStyle = fill
  c.fillRect(x,y,w,h)
  c.strokeStyle = border
  c.lineWidth = 2
  c.strokeRect(x+1,y+1,w-2,h-2)
}
function rule(c: Ctx, x: number, y: number, w: number) {
  c.fillStyle = '#494847'
  c.fillRect(x,y,w,1)
}
function badge(c: Ctx, label: string, x: number, y: number, color: string, fill: string) {
  type(c,21,color)
  const w = Math.ceil(c.measureText(label).width) + 26
  box(c,x,y,w,38,fill,color)
  type(c,21,color)
  c.fillText(label,x+13,y+26)
  return w
}
function paragraph(c: Ctx, text: string, x: number, y: number, w: number, leading: number, maxLines: number) {
  let line = '', lines = 0
  for (const ch of text) {
    if (c.measureText(line + ch).width > w) {
      if (++lines === maxLines) {
        c.fillText(line.slice(0,-1) + '…',x,y)
        return
      }
      c.fillText(line,x,y)
      y += leading
      line = ''
    }
    line += ch
  }
  c.fillText(line,x,y)
}
function page(height: number, title: string, subtitle: string, keeper: WeaponId | null) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const c = canvas.getContext('2d')!
  box(c,0,0,width,height,paper,'#504539')
  c.strokeStyle = bronze
  c.lineWidth = 3
  c.strokeRect(18,18,width-36,height-36)
  c.strokeStyle = '#564c41'
  c.lineWidth = 1
  c.strokeRect(31,31,width-62,height-62)
  box(c,margin,62,65,65,'#efa85e','#f4c07f')
  const symbol = document.createElement('div')
  symbol.innerHTML = icon('hammer')
  symbol.style.color = '#423021'
  paintIcons(symbol)
  c.imageSmoothingEnabled = false
  c.drawImage(symbol.querySelector('canvas')!,margin+10,72,46,46)
  type(c,37,ink,serif,600)
  c.fillText(title,144,94)
  type(c,15,muted,mono)
  c.fillText(subtitle,147,123)
  const label = keeper ? '四十锋主 · 镇坊' + weapons[keeper].name : '山间铁铺 · 百炼成器'
  type(c,21)
  badge(c,label,width-margin-26-c.measureText(label).width,76,gold,'#2e2922')
  return c
}
function footer(c: Ctx, left: string, right: string) {
  const y = c.canvas.height - 65
  rule(c,margin,y-31,inner)
  type(c,20,muted)
  c.fillText(left,margin,y)
  c.textAlign = 'right'
  c.fillText(right,width-margin,y)
  c.textAlign = 'left'
}
function seal(c: Ctx, text: string, x: number, y: number, size: number) {
  box(c,x,y,size,size,'#922f29','#db7666')
  c.strokeStyle='#d98673'
  c.strokeRect(x+6,y+6,size-12,size-12)
  type(c,Math.floor(size*.33),'#fff1df',serif,650)
  c.textAlign='center'
  Array.from(text).forEach((ch,i)=>c.fillText(ch,x+size*(i%2 ? .69 : .31),y+size*(i<2 ? .44 : .81)))
  c.textAlign='left'
}
async function blueprint(c: Ctx, id: WeaponId, score: number, x: number,y: number,w: number,h: number) {
  const form = weaponForm(id,score)
  const image = originalImage(id,form)
  if (image) {
    if (!image.complete || !image.naturalWidth) await image.decode().catch(()=>{})
    if (!image.naturalWidth) throw new Error('兵器原画未能载入，请稍后重试。')
  }
  box(c,x,y,w,h,'#172227','#485756')
  const tier = tiers.find(t=>t.name===rating(score))
  c.save()
  c.translate(x,y)
  c.scale(w,h)
  const light = c.createRadialGradient(.5,.5,0,.5,.5,.5)
  light.addColorStop(0,(tier?.color ?? gold)+'40')
  light.addColorStop(1,'#17222700')
  c.fillStyle=light; c.fillRect(0,0,1,1)
  c.restore()
  c.fillStyle='#78979923'
  const step = w>400 ? 32 : 21
  for(let v=step;v<w;v+=step)c.fillRect(x+v,y+1,1,h-2)
  for(let v=step;v<h;v+=step)c.fillRect(x+1,y+v,w-2,1)
  c.fillStyle=gold
  for (const px of [x+12,x+w-12]) for(const py of [y+12,y+h-12]){
    c.fillRect(px,py,px<x+w/2 ? 15 : -15,2)
    c.fillRect(px,py,2,py<y+h/2 ? 15 : -15)
  }
  const picture = document.createElement('canvas')
  const pad = w>400 ? 35 : 12
  drawBlueprint(picture.getContext('2d')!,w-pad*2,h-pad*2,id,form)
  c.imageSmoothingEnabled=!!image
  c.imageSmoothingQuality='high'
  c.drawImage(picture,x+pad,y+pad,w-pad*2,h-pad*2)
}
function encode(c: Ctx): Promise<Blob> {
  return new Promise((resolve,reject) => c.canvas.toBlob(blob => {
    if (blob) resolve(blob)
    else reject(new Error('图片生成失败，请重试。'))
  },'image/png'))
}
function download(blob: Blob, name: string) {
  const link=document.createElement('a')
  const url=URL.createObjectURL(blob)
  link.href=url; link.download=name; link.hidden=true
  document.body.append(link)
  link.click(); link.remove()
  window.setTimeout(()=>URL.revokeObjectURL(url),60_000)
}
function strikes(c: Ctx, hits: LoggedStrike[]) {
  const gap=8, w=(inner-gap*(hits.length-1))/hits.length
  hits.forEach((s,i)=>{
    const x=margin+i*(gap+w), y=963
    const kind='kind' in s ? s.kind : s.perfect ? '完美锤' : '普通锤'
    const tone='kind' in s ? dailyColors[s.kind] : muted
    box(c,x,y,w,152,'#20252b',tone)
    c.textAlign='center'
    type(c,Math.min(39,Math.floor(w/3)),tone,mono)
    c.fillText('+'+s.gain,x+w/2,y+53)
    type(c,w<110 ? 16 : 23,ink)
    c.fillText(kind,x+w/2,y+91,w-8)
    type(c,16,'#accbb9')
    if ('kind' in s) s.notes?.forEach((note,index) => {
      c.fillText(note,x+w/2,y+118+index*21,w-12)
    })
    c.textAlign='left'
  })
}
async function swordImage(options: SwordPosterOptions) {
  const {id,record,keeper,forgeNumber,chronicles,mode}=options
  const c=page(1520,'武器大师 · 四十锋剑帖','WEAPON MASTER  ·  FORGE FOLIO',keeper)
  const {score}=record, weapon=weapons[id], form=weaponForm(id,score), rank=rating(score)
  await blueprint(c,id,score,margin,161,inner,440)
  type(c,78,ink,serif,600)
  c.fillText(weapon.name,margin,714)
  let x=margin+c.measureText(weapon.name).width+18
  x+=badge(c,weapon.kind,x,666,'#a1c4b4','#263833')+10
  badge(c,(form==='base'?'':(form==='mingqi'?'名器':'天铸')+' · ')+weaponFormLabel(id,form),x,666,gold,'#302b23')
  seal(c,score>=130?'天铸神兵':score>=90?'绝世锋芒':score>=70?'名器佳作':'山间百炼',729,642,92)
  type(c,21,muted)
  c.textAlign='right'; c.fillText('最终武力',width-margin,658)
  type(c,76,gold,mono); c.fillText(String(score),width-margin,735); c.textAlign='left'
  const description=weaponDescription(id,form).split(' · ').at(-1)!
  type(c,26,'#d9d4c9',serif)
  paragraph(c,description,margin,787,inner,38,2)
  const trait=weaponTrait(id), last=record.strikes.at(-1)!
  const before=rating(score-last.gain), promotion=before===rank ? '末锤定阶 · '+rank : '末锤升阶 · '+before+' → '+rank
  type(c,21,'#a6cdb9')
  c.fillText(['◆ 剑格特性 · '+trait.name,record.hammer && '所用锻锤 · '+hammers[record.hammer].name,promotion].filter(Boolean).join('　｜　'),margin,861,inner)
  rule(c,margin,898,inner)
  type(c,28,ink,serif,600); c.fillText(record.strikes.length===6 ? '六锤定器锤录' : '旧制锻造锤录',margin,938)
  const issue=forgeNumber===undefined ? '旧谱留存' : '第 '+forgeNumber+' 铸'
  type(c,21,muted); c.textAlign='right'; c.fillText(issue+(mode==='best'?' · 最佳纪录':' · 最近成品'),width-margin,938);c.textAlign='left'
  strikes(c,record.strikes)
  box(c,margin,1150,inner,230,'#202429','#625448')
  type(c,23,gold,serif,600);c.fillText('飞鸽剑闻 · 剑主轶事',margin+28,1195)
  const story=chronicles.reduce<ChronicleEntry | undefined>((best,entry)=>!best || entry.score>best.score || (entry.score===best.score && entry.forgeNumber>best.forgeNumber) ? entry : best,undefined)
  type(c,26,'#e4ddd1',serif)
  paragraph(c,'「'+(story?.text ?? '此剑成于山间铁铺夜炉，六锤定器，锋芒已入四十锋剑谱。')+'」',margin+26,1247,inner-55,38,3)
  footer(c,'山间铁铺拓印　·　'+issue,todayKey()+'　/　四十锋剑谱')
  return encode(c)
}
export function canCopyPoster() {
  return typeof ClipboardItem !== 'undefined' && typeof navigator.clipboard?.write === 'function' &&
    (!ClipboardItem.supports || ClipboardItem.supports('image/png'))
}
export async function exportSwordPoster(options: SwordPosterOptions, destination: 'download'|'clipboard'='download') {
  if (destination==='clipboard') {
    // Safari requires the clipboard call inside the gesture, before image decoding finishes.
    await navigator.clipboard.write([new ClipboardItem({'image/png':swordImage(options)})])
  } else {
    download(await swordImage(options),`weapon-master-folio-${options.id}-${options.record.score}.png`)
  }
}
export async function exportDailyPoster(daily: DailyState, keeper: WeaponId | null) {
  if (daily.bouts.some(b=>b.sword.strikes.length!==6)) throw new Error('三炉圆满后可拓印战绩。')
  const total=dailyTotal(daily), title=dailyTitle(total)
  const c=page(1360,'今日炉火 · 三炉试炼帖','WEAPON MASTER  ·  DAILY FORGE',keeper)
  box(c,margin,164,inner,166,'#29251f',bronze)
  type(c,21,muted);c.fillText(`${daily.dateKey}　·　${hammers[daily.hammer].name}`,88,207)
  type(c,46,gold,serif,650);c.fillText(title,88,281)
  seal(c,'三炉圆满',525,198,92)
  type(c,21,muted);c.textAlign='right';c.fillText('三炉总武力',991,207)
  type(c,67,gold,mono);c.fillText(String(total),881,287)
  type(c,25,muted,mono);c.fillText('/ 465',990,287);c.textAlign='left'
  for (const [i,bout] of daily.bouts.entries()) {
    const y=360+i*259, sword=bout.sword
    box(c,margin,y,inner,237,'#1d2228','#3c434a')
    await blueprint(c,bout.weaponId,sword.score,margin+16,y+16,338,205)
    const x=448
    type(c,19,muted);c.fillText(['第一炉','第二炉','第三炉'][i]+'　·　'+weapons[bout.weaponId].kind,x,y+49)
    type(c,40,ink,serif,600);c.fillText(weapons[bout.weaponId].name,x,y+104)
    type(c,27,gold);c.textAlign='right';c.fillText(sword.score+' 武力 · '+rating(sword.score),991,y+101);c.textAlign='left'
    sword.strikes.forEach((s,j)=>{
      const tone='kind' in s ? dailyColors[s.kind] : muted
      const px=x+j*59
      c.fillStyle=tone;c.fillRect(px,y+133,46,46)
      if (bout.fireStrike===j+1) {
        c.strokeStyle='#fff';c.lineWidth=4;c.strokeRect(px+1,y+134,44,44)
      }
    })
    type(c,19,'#d3c3ac')
    c.fillText(bout.fireStrike ? '第 '+bout.fireStrike+' 锤'+(bout.fireKind==='surge'?'催火':'淬定') : sword.fireUsed?'炉火锤已撤回':'本炉未施展炉火',x,y+210)
  }
  type(c,22,'#afd3bc');c.fillText('◆ 今日试炼赏金　+'+daily.rewardCoins+' 铸币',margin,1189)
  const colors=Object.entries(dailyColors)
  colors.forEach(([kind,color],i)=>{
    const x=margin+i*157
    c.fillStyle=color;c.fillRect(x,1226,18,18);type(c,19,muted);c.fillText(kind,x+27,1243)
  })
  footer(c,'山间铁铺拓印　·　每日同种试炼','炉种 #'+dailySeed(daily.dateKey))
  download(await encode(c),`weapon-master-daily-${daily.dateKey}-${total}.png`)
}
