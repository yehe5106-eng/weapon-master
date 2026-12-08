import { seededRandom } from '../daily.ts'
import { matchBonus, type Companion } from './companion.ts'

import { materials, type Material } from './materials.ts'
export type { Material } from './materials.ts'
export type Special = 'row' | 'column' | 'cross' | 'fire'
export type Terrain = 'plain' | 'rust' | 'ice' | 'anvil'
export type Cell = { material: Material; special: Special | null; terrain: Terrain }
export type Match3 = {
  board: Cell[]; stage: number; moves: number; heat: number; goals: readonly number[]
  companion: Companion | null; seed: string
}
export type MatchTier = 3 | 4 | 5
export type MatchHit = { cells: number[]; tier: MatchTier; direction: 'row' | 'column' | 'cross'; center: number; special: Special | null }
export type MeltFrame = {
  board: Cell[]; cleared: number[]; after: Cell[]; falls: number[]; heat: number
  groups: MatchHit[]; tier: MatchTier | null
}
type Move = [number, number]
type Group = { cells: Set<number>; longest: number; horizontal: boolean; crossing?: number }

export const stageNames = ['铁铺日常', '添炭试炉', '铁砂初融', '锈锁炉沿', '除锈开槽', '寒铁入炉', '碎冰取钢',
  '砧下寻金', '双砧分流', '冷锈交织', '四柱熔堂', '回廊走火', '百炼成金']

// Each obstacle is a fixed square of the forge. Index 0 is the top left.
const layouts: { rust?: number[]; ice?: number[]; anvil?: number[] }[] = [
  {}, {}, {}, { rust: [26, 29, 34, 37] },
  { rust: [17, 22, 26, 29, 34, 37, 41, 46] },
  { ice: [18, 21, 42, 45] }, { ice: [18, 19, 20, 21, 42, 43, 44, 45] },
  { anvil: [27, 36], rust: [19, 28, 35, 44] },
  { anvil: [18, 21, 42, 45], ice: [26, 29, 34, 37] },
  { rust: [17, 22, 26, 37, 41, 46], ice: [18, 21, 29, 34, 42, 45] },
  { anvil: [18, 21, 42, 45], rust: [27, 28, 35, 36], ice: [10, 13, 50, 53] },
  { anvil: [19, 20, 43, 44], rust: [18, 21, 42, 45], ice: [26, 29, 34, 37] },
  { anvil: [18, 21, 42, 45], ice: [11, 12, 26, 29, 34, 37, 51, 52], rust: [19, 20, 27, 28, 35, 36, 43, 44] },
]
// Crowded rooms have fewer playable lines. Calibrated with neutral, 20-move runs.
const heatTargets = [
  [600, 1050, 1500], [600, 960, 1330], [600, 990, 1380], [600, 1030, 1410],
  [600, 980, 1350], [600, 1040, 1440], [600, 980, 1360], [600, 960, 1330],
  [600, 900, 1160], [600, 930, 1290], [600, 850, 1140], [600, 900, 1170], [600, 1040, 1450],
] as const
const size = 8
const count = size * size
const materialIds = materials.map(m => m.id)
const column = (i: number) => i % size
const row = (i: number) => Math.floor(i / size)
const adjacent = (a: number, b: number) => Math.abs(column(a) - column(b)) + Math.abs(row(a) - row(b)) === 1
const swap = (board: Cell[], a: number, b: number) => { [board[a], board[b]] = [board[b], board[a]] }
function bonus(companion: Companion | null, trait: Companion['trait']) {
  return companion?.trait === trait ? matchBonus[trait][companion.tier] : 0
}
function newMaterial(random: () => number, rare: number, allowed = materialIds): Material {
  const weight = (m: Material) => m === 4 || m === 5 ? 1 + rare : 1
  let draw = random() * allowed.reduce<number>((sum, m) => sum + weight(m), 0)
  for (const m of allowed) { draw -= weight(m); if (draw < 0) return m }
  return allowed[allowed.length - 1]
}

function materialAt(board: Cell[], i: number) {
  return board[i]?.terrain === 'anvil' ? undefined : board[i]?.material
}

function colorBoard(board: Cell[], random: () => number) {
  for (let i = 0; i < count; i++) {
    const allowed = materialIds.filter(m =>
      !(column(i) >= 2 && materialAt(board, i-1) === m && materialAt(board, i-2) === m) &&
      !(row(i) >= 2 && materialAt(board, i-size) === m && materialAt(board, i-size*2) === m))
    board[i] = { ...board[i], material: newMaterial(random, 0, allowed) }
  }
}

function giftSpecial(board: Cell[], special: Special, amount: number, random: () => number) {
  const slots = board.flatMap((cell, i) => cell.terrain === 'plain' && !cell.special ? [i] : [])
  for (let n = 0; n < amount && slots.length; n++) {
    const [i] = slots.splice(Math.floor(random() * slots.length), 1)
    board[i] = { ...board[i], special }
  }
}

export function createMatch3(stage: number, dateKey: string, companion: Companion | null = null): Match3 {
  if (!Number.isInteger(stage) || !layouts[stage]) throw new RangeError('未知熔金关卡')
  const seed = stage ? 'match3:stage:' + stage : 'match3:daily:' + dateKey
  const random = seededRandom(seed)
  const board: Cell[] = Array.from({ length: count }, () => ({ material: 0, special: null, terrain: 'plain' }))
  for (const terrain of ['rust', 'ice', 'anvil'] as const) {
    for (const i of layouts[stage][terrain] ?? []) board[i].terrain = terrain
  }
  colorBoard(board, random)
  giftSpecial(board, 'row', bonus(companion, '厚脊'), random)
  if (!hasMove(board)) shuffle(board, random)
  const goals = heatTargets[stage]
  return { board, stage, companion, seed, heat: 0, goals, moves: 20 + bonus(companion, '中正') }
}

export function starsFor(game: Pick<Match3, 'heat' | 'goals'>): 0 | 1 | 2 | 3 {
  return game.heat >= game.goals[2] ? 3 : game.heat >= game.goals[1] ? 2 : game.heat >= game.goals[0] ? 1 : 0
}

// Runs intersecting at a material form one L/T group; adjacent parallel runs are distinct.
export function findMatches(board: Cell[]) {
  const groups: Group[] = []
  function addRun(start: number, step: number, n: number) {
    const run = new Set(Array.from({ length: n }, (_, k) => start + k * step))
    const group: Group = { cells: new Set(run), longest: n, horizontal: step === 1 }
    for (let i = groups.length - 1; i >= 0; i--) {
      const previous = groups[i]
      const joint = [...run].find(index => previous.cells.has(index))
      if (joint === undefined) continue
      group.crossing = previous.crossing ?? joint
      for (const index of previous.cells) group.cells.add(index)
      if (previous.longest > group.longest) {
        group.longest = previous.longest; group.horizontal = previous.horizontal
      }
      groups.splice(i, 1)
    }
    groups.push(group)
  }
  for (const step of [1, size]) for (let lane = 0; lane < size; lane++) {
    const start = step === 1 ? lane * size : lane
    for (let x = 0; x < size;) {
      const i = start + x * step, material = materialAt(board, i)
      let end = x + 1
      while (material !== undefined && end < size && materialAt(board, start + end * step) === material) end++
      if (end - x >= 3) addRun(i, step, end - x)
      x = end
    }
  }
  return groups
}

function matchedAt(board: Cell[], i: number) {
  const x = column(i), y = row(i), m = board[i].material
  for (const [dx, dy] of [[1, 0], [0, 1]]) {
    let length = 1
    for (const sign of [-1, 1]) {
      let xx = x + sign * dx, yy = y + sign * dy
      while (xx >= 0 && xx < size && yy >= 0 && yy < size && materialAt(board, yy*size+xx) === m) {
        length++; xx += sign * dx; yy += sign * dy
      }
    }
    if (length >= 3) return true
  }
  return false
}
function validSwap(board: Cell[], a: number, b: number) {
  if (!Number.isInteger(a) || !Number.isInteger(b) || board[a]?.terrain !== 'plain' ||
      board[b]?.terrain !== 'plain' || !adjacent(a, b)) return false
  const left = board[a], right = board[b]
  if (left.special === 'fire' || right.special === 'fire' || (left.special && right.special)) return true
  if (left.material === right.material) return false
  swap(board, a, b)
  const matched = matchedAt(board, a) || matchedAt(board, b)
  swap(board, a, b)
  return matched
}
const neighbors: Move[] = []
for (let i = 0; i < count; i++) {
  if (column(i) < size-1) neighbors.push([i, i+1])
  if (row(i) < size-1) neighbors.push([i, i+size])
}
const hasMove = (board: Cell[]) => neighbors.some(([a,b]) => validSwap(board, a, b))
export function legalSwaps(board: Cell[]) { return neighbors.filter(([a,b]) => validSwap(board,a,b)) }

function blast(board: Cell[], i: number, special: Special, target = board[i].material) {
  return board.flatMap((c, index) => {
    if (c.terrain === 'anvil') return []
    const sameRow = row(index) === row(i), sameCol = column(index) === column(i)
    const hit = special === 'fire' ? c.material === target : special === 'cross' ? sameRow || sameCol :
      special === 'row' ? sameRow : sameCol
    return hit ? [index] : []
  })
}

// Set iteration includes newly hit specials, so each one fires exactly once in this wave.
function strikeArea(board: Cell[], groups: Group[], moved?: Move) {
  const hits = new Set<number>(), fired = new Set<number>(), births = new Map<number, Special>()
  const feedback: MatchHit[] = []
  for (const { cells, longest, crossing, horizontal } of groups) {
    cells.forEach(i => hits.add(i))
    const special = longest >= 5 ? 'fire' : crossing !== undefined ? 'cross' : longest === 4 ? (horizontal ? 'row' : 'column') : null
    const spots = [...(moved ? [moved[1], moved[0]] : []), crossing, ...cells]
    const birth = special && spots.find(i => i !== undefined && cells.has(i) && !board[i].special && board[i].terrain === 'plain')
    if (special && birth != null) births.set(birth, special)
    const indices = [...cells].sort((a,b) => a - b)
    feedback.push({
      cells: indices, tier: cells.size >= 5 ? 5 : cells.size === 4 ? 4 : 3,
      direction: crossing !== undefined ? 'cross' : horizontal ? 'row' : 'column',
      center: birth ?? crossing ?? indices[Math.floor(indices.length / 2)], special: birth != null ? special : null,
    })
  }
  if (moved) {
    const [a, b] = moved, left = board[a], right = board[b]
    if (left.special === 'fire' || right.special === 'fire') {
      const other = left.special === 'fire' ? right : left
      hits.add(a); hits.add(b); fired.add(a); fired.add(b)
      for (let i = 0; i < count; i++) {
        if (board[i].terrain === 'anvil' || (other.special !== 'fire' && board[i].material !== other.material)) continue
        hits.add(i)
        if (other.special && other.special !== 'fire') blast(board,i,other.special).forEach(p => hits.add(p))
      }
    } else if (left.special && right.special) {
      hits.add(a); hits.add(b); fired.add(a); fired.add(b)
      const radius = left.special === 'cross' || right.special === 'cross' ? 1 : 0
      for (let i = 0; i < count; i++) {
        if (board[i].terrain !== 'anvil' && (Math.abs(row(i)-row(b)) <= radius || Math.abs(column(i)-column(b)) <= radius)) hits.add(i)
      }
    }
  }
  for (const i of hits) {
    const special = board[i].special
    if (special && !fired.has(i)) blast(board, i, special).forEach(p => hits.add(p))
  }
  return { hits, births, feedback }
}

function drop(board: Cell[], empty: Set<number>, random: () => number, rare: number) {
  const falls = Array<number>(count).fill(0)
  for (let x = 0; x < size; x++) {
    let bottom = size - 1
    for (let y = size - 1; y >= -1; y--) {
      const i = y * size + x
      if (y >= 0 && board[i].terrain === 'plain') {
        if (!empty.has(i)) {
          const dest = bottom * size + x
          board[dest] = board[i]; falls[dest] = bottom - y; bottom--
        }
      } else {
        const distance = bottom - y
        for (; bottom > y; bottom--) {
          const dest = bottom * size + x
          board[dest] = { material:newMaterial(random, rare), terrain:'plain', special:null }
          falls[dest] = distance
        }
        bottom = y - 1
      }
    }
  }
  return falls
}

// Each furnace layout leaves room in the first two rows for a three-in-a-line
// exchange. On a dead board two movable specials can never be adjacent.
function plantMove(board: Cell[]) {
  for (const [left, right] of neighbors) {
    for (const [from, to] of [[left, right], [right, left]]) {
      if (board[from].terrain !== 'plain' || board[from].special || board[to].terrain !== 'plain') continue
      for (let start = to - 2; start <= to; start++) {
        if (start < 0 || row(start) !== row(to) || row(start + 2) !== row(to)) continue
        const line = [start, start + 1, start + 2]
        if (line.includes(from)) continue
        const targets = [...line.filter(i => i !== to), from]
        if (targets.some(i => board[i].terrain !== 'plain' || board[i].special)) continue
        // The three pieces touch fewer than twelve distinct neighbours. A fresh
        // colour guarantees a move without starting a match during the shuffle.
        const around = new Set<Material | undefined>()
        for (const i of targets) for (const j of [i-1, i+1, i-size, i+size]) {
          if (!targets.includes(j) && adjacent(i, j)) around.add(materialAt(board, j))
        }
        const material = materialIds.find(m => !around.has(m))!
        for (const i of targets) board[i] = { ...board[i], material }
        return
      }
    }
  }
  throw new Error('当前熔炉布局无法布置可交换的三连。')
}

export function shuffle(board: Cell[], random: () => number) {
  const slots = board.flatMap((c,i) => c.terrain === 'plain' ? [i] : [])
  const stable = board.slice()
  for (let tryNo = 0; tryNo < 40; tryNo++) {
    for (let i = slots.length - 1; i > 0; i--) swap(board, slots[i], slots[Math.floor(random()*(i+1))])
    if (!findMatches(board).length && hasMove(board)) return
  }
  // Restore the stable layout before recolouring just three ordinary pieces.
  for (const i of slots) board[i] = stable[i]
  plantMove(board)
}

export function resolveSwap(game: Match3, from: number, to: number) {
  const frames: MeltFrame[] = []
  if (!game.moves || !validSwap(game.board, from, to)) return { game, valid:false, frames, shuffled:false }
  let board = game.board.slice()
  swap(board, from, to)
  const random = seededRandom(game.seed + ':move:' + game.moves)
  const next = { ...game, moves:game.moves - 1 }
  const rare = bonus(game.companion, '极境'), chain = bonus(game.companion, '连绵')
  let matchedGroups = 0
  for (let wave = 0;; wave++) {
    const matches = findMatches(board)
    if (!matches.length && wave > 0) break
    matchedGroups += matches.length
    const { hits, births, feedback } = strikeArea(board, matches, wave === 0 ? [from,to] : undefined)
    const before = board
    board = before.slice()
    const empty = new Set<number>()
    for (const i of hits) {
      const cell = before[i], special = births.get(i)
      if (special) board[i] = { ...cell, special }
      else if (cell.terrain === 'ice') board[i] = { ...cell, terrain:'plain' }
      else {
        empty.add(i)
        if (cell.terrain === 'rust') board[i] = { ...cell, terrain:'plain' }
      }
    }
    for (const i of empty) for (const j of [i-1, i+1, i-size, i+size]) {
      if (board[j]?.terrain === 'rust' && adjacent(i,j)) board[j] = { ...board[j], terrain:'plain' }
    }
    const heat = Math.round(hits.size * 10 * (1 + wave * (.20 + chain)))
    next.heat += heat
    const falls = drop(board, empty, random, rare)
    const tier = feedback.reduce<MatchTier | null>((best, hit) => !best || hit.tier > best ? hit.tier : best, null)
    frames.push({ board:before, cleared:[...hits], after:board, falls, heat, groups:feedback, tier })
  }
  board = board.slice()
  const duet = bonus(game.companion, '合璧')
  if (matchedGroups >= 2 && duet && random() < duet) giftSpecial(board, 'cross', 1, random)
  if (next.moves === 3 && starsFor(next) < 2) giftSpecial(board, 'fire', bonus(game.companion, '藏锋'), random)
  const shuffled = next.moves > 0 && !hasMove(board)
  if (shuffled) shuffle(board, random)
  next.board = board
  return { game:next, valid:true, frames, shuffled }
}

export function playSwap(game: Match3, from: number, to: number) {
  const result = resolveSwap(game, from, to)
  if (result.valid) Object.assign(game, result.game)
  return result
}
