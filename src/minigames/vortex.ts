import { seededRandom } from '../daily.ts'
import { arrivalDelay, arrivalProgress } from './vortex-arrival.ts'
import { arenaFloors, constrainToFloor, fitsFloor, worldWidth as width, worldHeight as height } from './vortex-arena.ts'
import { vortexBonus, type Companion } from './companion.ts'

export const vortexMaps = {
  workshop: { artKey: 'forge', name: '山间铁铺外场', description: '围着料堆收铁钉与炭渣，走过炉前，再收整座工棚。', goals: [320, 1250, 2200] },
  ruins: { artKey: 'ruins', name: '古战场遗迹', description: '循残甲断兵穿过营地，吞下战鼓、军帐与瞭望台。', goals: [320, 1250, 2180] },
  wharf: { artKey: 'wharf', name: '江畔码头', description: '沿栈道收取缆桩和铁锚，洪炉足以吞下货船。', goals: [320, 1250, 2240] },
} as const
export type VortexMapId = keyof typeof vortexMaps
export const vortexTiers = ['火星', '炉口', '熔池', '地火', '洪炉'] as const
export const vortexMouthAspect = .90
export type VortexTier = 1 | 2 | 3 | 4 | 5
export const vortexStep = 1 / 60

// world radius / weight in jin
const salvage = {
  铁钉: [4, 1], 碎铁片: [6, 2], 炭渣: [5, 2], 断箭头: [7, 3],
  铁锭: [17, 8], 锄头: [17, 7], 水桶: [18, 8], 废剑: [19, 9], 残甲: [18, 8], 缆桩: [18, 9],
  铁砧: [27, 20], 推车: [30, 24], 木桶: [25, 16], 兵器架: [30, 23], 战鼓: [28, 21], 铁锚: [29, 24],
  风箱: [39, 42], 铁匠炉: [42, 58], 石磨: [40, 46], 货摊: [42, 48], 军帐: [41, 51],
  门楼: [55, 92], 瞭望台: [57, 106], 工棚: [59, 118], 货船: [61, 136],
  藏宝铁箱: [25, 62], 天火陨铁: [8, 12],
} as const
export type VortexKind = keyof typeof salvage
type Point = { x: number; y: number }
type Pool = Point & { radius: number }
export type VortexItem = Pool & { id: number; kind: VortexKind; tier: VortexTier; weight: number; landAt: number; appearAt?: number }
export type VortexGame = Point & {
  map: VortexMapId; seed: string; width: number; height: number; companion: Companion | null
  weight: number; tier: VortexTier; radius: number; naturalRadius: number; chill: number
  elapsed: number; duration: number; cold: boolean
  items: VortexItem[]; reserves: VortexItem[][]; pools: Pool[]; magnetUntil: number
  lastKind: VortexKind | null; lastCatch: number; chain: number; fractions: number
  meteorAt: number; meteors: number
}
const thresholds = [0, 32, 150, 450, 1000]
const radii = [14, 22, 33, 47, 65]
const assortments: Record<VortexMapId, VortexKind[][]> = {
  workshop: [['铁钉', '炭渣', '碎铁片', '断箭头'], ['铁锭', '锄头', '水桶', '废剑'], ['铁砧', '推车', '木桶', '兵器架'],
  ['风箱', '铁匠炉', '石磨', '货摊'], ['工棚', '门楼', '瞭望台']],
  ruins: [['断箭头', '碎铁片', '铁钉', '断箭头'], ['残甲', '废剑', '铁锭'], ['兵器架', '战鼓', '推车'],
  ['军帐', '风箱', '石磨'], ['瞭望台', '门楼', '工棚']],
  wharf: [['铁钉', '碎铁片', '炭渣'], ['水桶', '缆桩', '铁锭'], ['铁锚', '推车', '木桶'], ['货摊', '风箱', '石磨'], ['货船', '工棚', '门楼']],
}
const springSites: Record<VortexMapId, number[][]> = {
  workshop: [[290, 305], [680, 420], [465, 575]],
  ruins: [[310, 355], [595, 230], [655, 510]],
  wharf: [[295, 310], [645, 365], [420, 590]],
}
const camps: Record<VortexMapId, number[][]> = {
  workshop: [[200, 200], [475, 175], [775, 185], [805, 440], [635, 600], [300, 570], [215, 390], [550, 360]],
  ruins: [[180, 290], [280, 160], [470, 280], [650, 185], [790, 360], [690, 565], [430, 595], [275, 470]],
  wharf: [[190, 230], [445, 180], [720, 230], [790, 445], [625, 510], [405, 550], [190, 470], [460, 330]],
}
function atTrait(c: Companion | null, trait: Companion['trait']) { return c?.trait === trait ? vortexBonus[trait][c.tier] : 0 }

function layout(map: VortexMapId, seed: string) {
  const random = seededRandom(seed)
  const placed: VortexItem[] = []
  const reserves: VortexItem[][] = Array.from({ length: 6 }, () => [])
  const sites = camps[map]
  const floor = arenaFloors[vortexMaps[map].artKey]
  const start = floor.start
  const pools: Pool[] = springSites[map].map(([x, y]) => {
    const radius = 30 + random() * 12
    const point = constrainToFloor(floor, x + (random() - .5) * 58, y + (random() - .5) * 54, radius * 1.18, start)
    return { ...point, radius }
  })

  function place(kind: VortexKind, tier: VortexTier, unlock: number, nearSpawn = false) {
    const [radius, weight] = salvage[kind]
    let best = -Infinity, site: Point | undefined
    // The decorative silhouette has a little overhang. Reserve space both for
    // it and for the mouth of the tier that will eventually eat this piece.
    const footprint = Math.max(radius * 1.25, radii[tier - 1])
    function consider(x: number, y: number) {
      if (!fitsFloor(floor, x, y, footprint)) return false
      if (!nearSpawn && Math.hypot(x - start.x, y - start.y) < radius + 75) return false
      if (pools.some(p => Math.hypot(x - p.x, y - p.y) < radius + p.radius + 2)) return false
      let gap = Infinity
      for (const other of placed) gap = Math.min(gap, Math.hypot(other.x - x, other.y - y) - radius - other.radius)
      if (gap > best) { best = gap; site = {x, y} }
      return gap >= 2
    }
    for (let trial = 0; trial < 140; trial++) {
      if (nearSpawn) {
        const angle = random() * Math.PI * 2, distance = 26 + random() * 65
        if (consider(start.x + Math.cos(angle) * distance, start.y + Math.sin(angle) * distance)) break
      } else {
        const camp = sites[Math.floor(random() * sites.length)]
        const x = trial < 50 ? camp[0] + (random() - .5) * 280 : random() * width
        const y = trial < 50 ? camp[1] + (random() - .5) * 215 : random() * height
        if (consider(x, y)) break
      }
    }
    // Never accept an out-of-bounds final roll. For crowded piles an exhaustive
    // fallback chooses a valid spot with the most clearance and keeps all loot.
    if (!site || best < 0) {
      outer: for (let y = footprint; y <= height - footprint; y += 18) {
        for (let x = footprint; x <= width - footprint; x += 18) {
          if (nearSpawn && Math.hypot(x - start.x, y - start.y) > 95) continue
          if (consider(x, y)) break outer
        }
      }
    }
    if (!site) throw new Error('外场没有可用的生成点')
    const item = { ...site, radius, weight, kind, tier, id: placed.length, landAt: 0 }
    placed.push(item)
    reserves[unlock].push(item)
  }
  // Place landmarks first to leave room for their complete footprints.
  const counts = [86, 42, 24, 14, 6]
  for (const tier of [5, 4, 3, 2, 1] as const) {
    const kinds = assortments[map][tier - 1], offset = Math.floor(random() * kinds.length)
    for (let i = 0; i < counts[tier - 1]; i++) {
      const kind = kinds[(i + offset) % kinds.length]
      // Half of the next tier is visible before the player grows large enough to eat it.
      const unlock = Math.max(1, tier - (i % 2))
      place(kind, tier, unlock, tier === 1 && i < 12)
    }
    if (tier === 3) {
      for (let i = 0; i < 3; i++) place('藏宝铁箱', 3, 2)
    }
  }
  return { reserves, pools }
}

export function vortexGrowth(weight: number, companion: Companion | null) {
  // A thick-spined sword brings the starting size of tier two, without awarding any weight.
  const thick = atTrait(companion, '厚脊')
  const growth = weight + (thick ? thresholds[1] : 0)
  let i = 0
  while (i < 4 && growth >= thresholds[i + 1]) i++
  const nextThreshold = thresholds[i + 1] ?? thresholds[i] + 1800
  const nextRadius = radii[i + 1] ?? radii[i] + 10
  const progress = Math.min(1, (growth - thresholds[i]) / (nextThreshold - thresholds[i]))
  const radius = (radii[i] + progress * (nextRadius - radii[i])) * (thick || 1)
  return { tier: (i + 1) as VortexTier, radius }
}
export function vortexDuration(companion: Companion | null) { return 90 + atTrait(companion, '中正') }

// Keep the original close-up and wide views, tracking growth without zooming when a spring cools the mouth.
export function vortexViewDepth(naturalRadius: number) {
  const progress = Math.max(0, Math.min(1, (naturalRadius - radii[0]) / (radii[4] - radii[0])))
  return 185 + (470 - 185) * progress
}

export function createVortex(map: VortexMapId, dateKey: string, companion: Companion | null = null): VortexGame {
  const seed = 'vortex:' + map + ':' + dateKey
  const { reserves, pools } = layout(map, seed)
  const { tier, radius } = vortexGrowth(0, companion)
  return {
    map, seed, width, height, companion, ...arenaFloors[vortexMaps[map].artKey].start, tier, radius, naturalRadius: radius, chill: 0, elapsed: 0, duration: vortexDuration(companion),
    weight: 0, items: reserves.slice(1, tier + 1).flat(), reserves, pools, magnetUntil: 0, cold: false, lastKind: null, lastCatch: -10,
    chain: 0, fractions: 0, meteorAt: 5, meteors: 0
  }
}
export function fitsVortex(game: VortexGame, item: VortexItem) {
  return item.radius < game.radius && item.landAt <= game.elapsed && (item.kind !== '藏宝铁箱' || game.tier >= 3)
}
export function canSwallow(game: VortexGame, item: VortexItem) {
  return fitsVortex(game, item) && arrivalProgress(item, game.elapsed) === 1
}
export function vortexStars(game: Pick<VortexGame, 'weight' | 'map'>): 0 | 1 | 2 | 3 {
  const [one, two, three] = vortexMaps[game.map].goals
  return game.weight >= three ? 3 : game.weight >= two ? 2 : game.weight >= one ? 1 : 0
}
function meteor(game: VortexGame) {
  const random = seededRandom(game.seed + ':meteor:' + game.meteors)
  const [radius, weight] = salvage.天火陨铁
  const floor = arenaFloors[vortexMaps[game.map].artKey]
  let site: Point = game
  for (let i = 0; i < 32; i++) {
    const angle = random() * Math.PI * 2, distance = 52 + 75 * random()
    const x = game.x + Math.cos(angle) * distance, y = game.y + Math.sin(angle) * distance
    if (fitsFloor(floor, x, y, radius * 1.25)) { site = {x, y}; break }
  }
  game.items.push({
    id: 1000 + game.meteors, kind: '天火陨铁', tier: 1, x: site.x, y: site.y, radius, weight, landAt: game.elapsed + 1
  })
  game.meteors++
  game.meteorAt += (9 + 4 * random()) / (1 + atTrait(game.companion, '极境'))
}
function collect(game: VortexGame, item: VortexItem) {
  game.chain = game.elapsed - game.lastCatch <= 3 ? game.chain + 1 : 0
  let gain = item.weight
  if (item.kind === game.lastKind) gain += item.weight * atTrait(game.companion, '合璧')
  gain += item.weight * game.chain * atTrait(game.companion, '连绵')
  const accrued = gain + game.fractions
  const earned = Math.floor(accrued + 1e-8)
  game.weight += earned
  game.fractions = Math.max(0, accrued - earned)
  game.lastCatch = game.elapsed
  game.lastKind = item.kind
  if (item.kind === '天火陨铁') game.magnetUntil = game.elapsed + 5
}

export function stepVortex(game: VortexGame, input: Point, deltaSeconds: number) {
  const swallowed: VortexItem[] = []
  const floor = arenaFloors[vortexMaps[game.map].artKey]
  const oldTier = game.tier
  let time = Math.min(deltaSeconds, game.duration - game.elapsed)
  const length = Math.max(1, Math.hypot(input.x, input.y))
  while (time > 1e-9) {
    const dt = Math.min(time, vortexStep)
    time -= dt
    game.elapsed += dt
    if (game.duration - game.elapsed < 1e-8) game.elapsed = game.duration
    game.cold = game.pools.some(p => Math.hypot(game.x - p.x, game.y - p.y) < p.radius)
    const growth = vortexGrowth(game.weight, game.companion)
    // A heavy catch can cross several weight bands in one tick. Open the physical mouth over time.
    const gap = growth.radius - game.naturalRadius
    game.naturalRadius += Math.abs(gap) < .005 ? gap : gap * -Math.expm1(-dt / .22)
    game.chill = game.cold ? 1 : Math.max(0, game.chill - dt / .32)
    game.radius = game.naturalRadius * (1 - .30 * game.chill)
    const endBoost = game.duration - game.elapsed <= 15 ? atTrait(game.companion, '藏锋') : 0
    const speed = (85 + 3 * game.tier) * (game.cold ? .56 : 1) * (1 + endBoost)
    const nextPosition = constrainToFloor(floor, game.x + input.x / length * speed * dt, game.y + input.y / length * speed * dt, game.radius, game)
    game.x = nextPosition.x; game.y = nextPosition.y
    if (game.elapsed >= game.meteorAt) meteor(game)
    const suctionRadius = game.radius * (game.magnetUntil > game.elapsed ? 2.75 : 1.32)
    // Compact in place so the hot path does not allocate a new world array every frame.
    let kept = 0
    for (const item of game.items) {
      if (canSwallow(game, item)) {
        const dx = game.x - item.x, dy = game.y - item.y
        const mouthY = dy / vortexMouthAspect
        const distanceSquared = dx * dx + mouthY * mouthY
        // The item's near edge catches the current. Bulkier pieces must settle deeper inside the rim.
        const reach = suctionRadius + item.radius
        if (distanceSquared < reach * reach) {
          const distance = Math.sqrt(distanceSquared)
          const capture = game.radius - item.radius * .60
          if (distance <= capture) {
            collect(game, item)
            swallowed.push(item)
            continue
          }
          const depth = (reach - distance) / (reach - capture)
          const pullSpeed = (100 + game.radius * 2.1) * (.16 + .84 * depth * depth * (3 - 2 * depth))
          const pull = Math.min(1, dt * pullSpeed / distance)
          const position = constrainToFloor(floor, item.x + dx * pull, item.y + dy * pull, item.radius, item)
          item.x = position.x; item.y = position.y
        }
      }
      game.items[kept++] = item
    }
    game.items.length = kept
    const next = vortexGrowth(game.weight, game.companion)
    for (let rank = game.tier + 1; rank <= next.tier; rank++) {
      for (const item of game.reserves[rank]) {
        const distance = Math.hypot(item.x - game.x, item.y - game.y)
        item.appearAt = game.elapsed + arrivalDelay(distance, item.id)
        game.items.push(item)
      }
    }
    game.tier = next.tier
  }
  return { swallowed, promoted: game.tier > oldTier }
}
