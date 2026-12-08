import { isWeaponId, weapons, type WeaponId } from './catalog.ts'
import { maxPower, rating, type Sword } from './forge.ts'
import type { Commission } from './commissions.ts'
import type { Game } from './save.ts'

export type ChronicleEntry = { forgeNumber: number; score: number; client: string; text: string }
export type Chronicles = Partial<Record<WeaponId, ChronicleEntry[]>>
export const commissionClients: readonly (readonly string[])[] = [
  ['朔方边城戍卫', '临安巡城武侯', '漕帮护船刀客'],
  ['听雨楼执剑弟子', '终南山访剑客', '白鹿书院山长'],
  ['云游剑冢奇客', '北邙试剑老人', '东海观潮剑宗'],
]

// These phrases and their indices are part of the v7 folio format.
const letters = [
  ['更鼓三下，[客]系妥「[剑]」，提灯送最后一班脚夫过桥。', '[客]携[类]「[剑]」巡至津口，薄霜未消，归舟已尽数靠岸。',
   '烽台夜雪，[客]借「[剑]」一线寒光传讯，三关相继点灯。', '[客]携「[剑]」出关，照见雾里失途的商队，一路护到城门。'],
  ['[客]把「[剑]」横在书案上，以剑脊镇住一卷被风翻乱的旧谱。', '春雨初歇，[客]携[类]「[剑]」赴约，用鞘尖在湿沙上写下铸者名。',
   '[客]得「[剑]」后开楼会友，众人传看至暮，竟忘了山门落锁。', '[客]为「[剑]」拓下锋影，连夜缀入残谱，空了十年的那一页终于有了名字。'],
  ['[客]与「[剑]」同宿古渡，待月出江心，方才肯把剑收入行囊。', '[客]背着[类]「[剑]」访遍石径，在旧亭留下一张写给铁铺的路引。',
   '潮生石门，[客]让「[剑]」映过满江碎月，观者只记得那夜水面再无风声。', '[客]携「[剑]」登绝顶试音，一弹剑脊，隔谷老友循声而来。'],
]
const signatures = [
  '六枚锤印犹在，见字如晤。', '剑格尚留天火锤印，照得封蜡透红。', '惊雷锤留下的一声长鸣，归鞘时仍听得见。',
  '鼓风催火的赤纹，在灯下格外分明。', '寒泉淬定的青痕，到手仍似带露。', '合璧两印相对，恰似鸿雁成双。',
  '藏锋破阵的末锤只余一道细纹，入水方显。', '厚脊锤纹沉着，拓纸上亦觉有分量。', '连绵的锋纹一线高过一线。',
  '极境印泛着微光，月下可辨。', '中正锤印端端落在刃心。', '爆锤印如落梅，照亮一角鞘口。',
]
const clientNames = commissionClients.flat()

function signature(sword: Sword) {
  const hits = sword.strikes.filter(hit => 'kind' in hit)
  if (hits.some(hit => hit.kind === '天火锤')) return 1
  if (hits.some(hit => hit.kind === '惊雷锤')) return 2
  const notes = hits.flatMap(hit => hit.notes ?? [])
  const index = ['催火', '淬定', '合璧', '藏锋破阵', '厚脊', '连绵', '极境', '中正'].findIndex(
    label => notes.some(note => note.startsWith(label) || (label === '催火' && note === '过热-4')),
  )
  if (index >= 0) return 3 + index
  return hits.some(hit => hit.kind === '爆锤') ? 11 : 0
}

function writeEntry(id: WeaponId, forgeNumber: number, score: number, clientIndex: number, mark: number): ChronicleEntry {
  const client = clientNames[clientIndex]
  const variant = (forgeNumber % 2 + clientIndex % 2) % 2 + (score >= 70 ? 2 : 0)
  const story = letters[Math.floor(clientIndex / 3)][variant]
  const text = story.replace('[剑]', weapons[id].name).replace('[类]', weapons[id].kind).replace('[客]', client) + signatures[mark]
  return { forgeNumber, score, client, text }
}

export function recordChronicle(game: Game, post: Commission, sword: Sword) {
  const id = game.selected
  const entry = writeEntry(id, game.records[id]?.count ?? 1, sword.score, clientNames.indexOf(post.client), signature(sword))
  const entries = [entry, ...(game.chronicles[id] ?? [])]
  if (entries.length > 3) {
    const best = entries.reduce((newer, older) => older.score >= newer.score ? older : newer)
    const keep = new Set([best, ...entries.filter(item => item !== best).slice(0, 2)])
    game.chronicles[id] = entries.filter(item => keep.has(item))
  } else game.chronicles[id] = entries
  game.lastChronicle = { ...entry, weaponId: id }
}

// Generated letters take four integers on disk. Imported original prose stays verbatim.
export function packChronicles(chronicles: Chronicles) {
  return Object.fromEntries(Object.entries(chronicles).map(([key, entries]) => [key, entries.map(entry => {
    const clientIndex = clientNames.indexOf(entry.client)
    const mark = signatures.findIndex(phrase => entry.text.endsWith(phrase))
    if (clientIndex >= 0 && mark >= 0 && writeEntry(key as WeaponId, entry.forgeNumber, entry.score, clientIndex, mark).text === entry.text) {
      return [entry.forgeNumber, entry.score, clientIndex, mark]
    }
    return entry
  })]))
}

function validNumbers(forge: unknown, score: unknown) {
  return typeof forge === 'number' && Number.isSafeInteger(forge) && forge > 0 &&
    typeof score === 'number' && Number.isInteger(score) && score >= 0 && score <= maxPower
}

export function readChronicleEntry(value: unknown, id: WeaponId): ChronicleEntry | null {
  if (Array.isArray(value)) {
    const [forge, score, client, mark] = value
    if (value.length !== 4 || !validNumbers(forge, score) || !Number.isInteger(client) || !clientNames[client] ||
      !Number.isInteger(mark) || !signatures[mark]) return null
    return writeEntry(id, forge, score, client, mark)
  }
  if (!value || typeof value !== 'object') return null
  const {forgeNumber, score, client, text} = value as ChronicleEntry
  if (!validNumbers(forgeNumber, score) || typeof client !== 'string' || !client || typeof text !== 'string' || !text) return null
  return {forgeNumber, score, client, text}
}

export function readChronicles(value: unknown): Chronicles | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const result: Chronicles = {}
  for (const [id, list] of Object.entries(value)) {
    if (!isWeaponId(id) || !Array.isArray(list) || list.length > 3) return null
    const entries = list.map(item => readChronicleEntry(item, id))
    if (!entries.every(entry => entry !== null)) return null
    result[id] = entries
  }
  return result
}

export function escapeChronicleText(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}
export function chronicleList(entries?: readonly ChronicleEntry[], id?: WeaponId) {
  if (!entries?.length) return ''
  return `<details class="chronicle-list" open><summary><span>飞鸽剑闻${id ? ' · ' + weapons[id].name : ''}</span><small>已录 ${entries.length} 则</small></summary><ol>${entries.map(entry =>
    `<li><div class="chronicle-meta"><strong>第 ${entry.forgeNumber} 铸 · ${entry.score} 武力（${rating(entry.score)}）</strong><span>赠予${escapeChronicleText(entry.client)}</span></div><p>${escapeChronicleText(entry.text)}</p></li>`).join('')}</ol></details>`
}
