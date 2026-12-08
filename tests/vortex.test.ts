import test from 'node:test'
import assert from 'node:assert/strict'
import artLayout from '../src/assets/ember-maps/arena-layout.json' with {type: 'json'}
import { arenaFloors, arenaImageRect, fitsFloor } from '../src/minigames/vortex-arena.ts'
import type { Companion } from '../src/minigames/companion.ts'
import {
  canSwallow, createVortex, stepVortex, vortexDuration, vortexGrowth, vortexMaps, vortexStars, vortexStep, vortexViewDepth,
  type VortexGame, type VortexItem, type VortexMapId,
} from '../src/minigames/vortex.ts'

const today = '2026-12-09'
const idle = { x: 0, y: 0 }
const maps = Object.keys(vortexMaps) as VortexMapId[]
function sword(trait: Companion['trait'], tier: Companion['tier']): Companion {
  return { id: 'qinghe', trait, tier }
}
function emptyYard(companion: Companion | null = null) {
  const game = createVortex('workshop', today, companion)
  game.items = []
  game.pools = []
  game.reserves = Array.from({ length: 6 }, () => [])
  game.meteorAt = Infinity
  return game
}
function drop(game: VortexGame, changes: Partial<VortexItem> = {}) {
  const item: VortexItem = {
    id: game.items.length, x: game.x, y: game.y, kind: '铁钉', radius: 4, tier: 1, weight: 10, landAt: 0,
    ...changes,
  }
  game.items.push(item)
  return item
}

test('three seeded yards have distinct salvage, safe starting supplies, and staged landmarks', () => {
  for (const map of maps) {
    const first = createVortex(map, today)
    assert.deepEqual(first, createVortex(map, today))
    assert.notDeepEqual(first.pools, createVortex(map, '2026-12-10').pools)
    const landmark = ({ workshop: '铁匠炉', ruins: '战鼓', wharf: '货船' } as const)[map]
    assert.ok(first.reserves.flat().some(item => item.kind === landmark))
    assert.ok(first.items.some(item => canSwallow(first, item) && Math.hypot(item.x - first.x, item.y - first.y) < 90))
    assert.ok(first.pools.every(pool => Math.hypot(pool.x - first.x, pool.y - first.y) > pool.radius))
    assert.ok(first.items.every(item => item.tier <= 2))
    first.weight = 150
    assert.equal(stepVortex(first, idle, .01).promoted, true)
    assert.equal(first.tier, 3)
    assert.ok(first.items.some(item => item.kind === '藏宝铁箱'))
    assert.ok(first.items.some(item => item.tier === 4))
  }
})

test('only smaller landed objects are attracted, and treasure requires the third tier', () => {
  const game = emptyYard()
  const equal = drop(game, { radius: game.radius })
  const chest = drop(game, { kind: '藏宝铁箱', radius: 5 })
  const falling = drop(game, { kind: '天火陨铁', landAt: 1 })
  const small = drop(game)
  assert.deepEqual(stepVortex(game, idle, .01).swallowed, [small])
  assert.equal(canSwallow(game, chest), false)
  assert.equal(canSwallow(game, falling), false)
  assert.equal(game.weight, 10)
  assert.ok(game.items.includes(equal))
  game.weight = 150
  stepVortex(game, idle, .1)
  assert.equal(game.tier, 3)
  assert.ok(!game.items.includes(chest))
  assert.ok(game.items.includes(falling))
})

test('the mouth grows continuously across ranks and eases into a large catch over multiple frames', () => {
  for (const threshold of [32, 150, 450, 1000]) {
    const before = vortexGrowth(threshold - .001, null)
    const after = vortexGrowth(threshold, null)
    assert.equal(after.tier, before.tier + 1)
    assert.ok(after.radius > before.radius && after.radius - before.radius < .001)
  }
  const game = emptyYard()
  const start = game.radius
  drop(game, {weight: 150})
  stepVortex(game, idle, vortexStep)
  assert.equal(game.tier, 3)
  const target = vortexGrowth(game.weight, null).radius
  let previous = start
  for (let frame = 0; frame < 48; frame++) {
    stepVortex(game, idle, vortexStep)
    assert.ok(game.radius > previous && game.radius < target)
    assert.ok(vortexViewDepth(game.naturalRadius) > vortexViewDepth(previous))
    assert.ok(game.radius - previous < (target - start) / 10)
    previous = game.radius
  }
  assert.ok(target - game.radius < 1)
})

test('newly unlocked items at the mouth wait for their entrance before suction and scoring', () => {
  const game = emptyYard()
  const near = drop(game, {x: game.x + 1})
  const far = drop(game, {x: game.x + 210})
  game.items = []
  game.reserves[2] = [near, far]
  game.weight = 32
  stepVortex(game, idle, vortexStep)
  assert.ok(near.appearAt !== undefined && far.appearAt !== undefined && near.appearAt < far.appearAt)
  assert.equal(canSwallow(game, near), false)
  const original = near.x
  assert.deepEqual(stepVortex(game, idle, .45).swallowed, [])
  assert.equal(near.x, original)
  assert.equal(game.weight, 32)
  assert.deepEqual(stepVortex(game, idle, .35).swallowed, [near])
  assert.equal(game.weight, 32 + near.weight)
})

test('cold pools shrink and slow the vortex then release it without spending its score', () => {
  const dry = emptyYard()
  const wet = emptyYard()
  const start = dry.x
  wet.pools.push({ x: wet.x, y: wet.y, radius: 80 })
  const justFitsDry = drop(wet, { radius: 12 })
  stepVortex(dry, { x: 1, y: 0 }, .1)
  stepVortex(wet, { x: 1, y: 0 }, .1)
  assert.equal(wet.cold, true)
  assert.ok(wet.radius < dry.radius && wet.x - start < dry.x - start)
  assert.ok(wet.items.includes(justFitsDry))
  assert.equal(wet.weight, 0)
  stepVortex(wet, { x: 1, y: 0 }, 2)
  assert.equal(wet.cold, false)
  assert.equal(wet.radius, dry.radius)
})

test('meteorites land after a warning and extend suction for five seconds', () => {
  const game = emptyYard()
  game.meteorAt = 5
  stepVortex(game, idle, 5.1)
  const falling = game.items[0]
  assert.equal(falling.kind, '天火陨铁')
  game.x = falling.x
  game.y = falling.y
  assert.equal(canSwallow(game, falling), false)
  const pickup = stepVortex(game, idle, 1)
  assert.deepEqual(pickup.swallowed, [falling])
  assert.ok(game.magnetUntil >= game.elapsed + 4.8)
  const attracted = drop(game, { x: game.x + game.radius * 2 })
  assert.deepEqual(stepVortex(game, idle, .6).swallowed, [attracted])
  stepVortex(game, idle, 5)
  const outside = drop(game, { x: game.x + game.radius * 2 })
  const initialX = outside.x
  assert.equal(stepVortex(game, idle, .6).swallowed.length, 0)
  assert.equal(outside.x, initialX)
})

test('companion tiers change duration, starting radius, final sprint and meteor frequency', () => {
  for (const tier of [0, 1, 2] as const) {
    assert.equal(vortexDuration(sword('中正', tier)), [95, 98, 102][tier])
    const thick = createVortex('ruins', today, sword('厚脊', tier))
    assert.equal(thick.tier, 2)
    assert.equal(thick.radius, tier === 2 ? 22 * 1.1 : 22)
    assert.equal(thick.weight, 0)
    const fleet = emptyYard(sword('藏锋', tier)), regular = emptyYard()
    const start = regular.x
    const right = { x: 1, y: 0 }
    stepVortex(fleet, right, .3)
    stepVortex(regular, right, .3)
    assert.equal(fleet.x, regular.x)
    fleet.elapsed = regular.elapsed = 75
    fleet.x = regular.x = start
    stepVortex(fleet, right, .3)
    stepVortex(regular, right, .3)
    assert.ok(Math.abs((fleet.x - start) / (regular.x - start) - [1.15, 1.25, 1.35][tier]) < .0001)
    const common = emptyYard(), lucky = emptyYard(sword('极境', tier))
    common.meteorAt = lucky.meteorAt = 5
    stepVortex(common, idle, 5.2)
    stepVortex(lucky, idle, 5.2)
    assert.ok(Math.abs((common.meteorAt - 5) / (lucky.meteorAt - 5) - [1.3, 1.5, 1.8][tier]) < .0001)
  }
})

test('连绵 accumulates fractional weight within three seconds and 合璧 rewards only consecutive matches', () => {
  for (const tier of [0, 1, 2] as const) {
    const rolling = emptyYard(sword('连绵', tier))
    for (let i = 0; i < 3; i++) {
      drop(rolling, { weight: 20 })
      stepVortex(rolling, idle, .15)
    }
    const expected = Math.floor(60 + 60 * [.05, .08, .12][tier])
    assert.equal(rolling.weight, expected)
    stepVortex(rolling, idle, 3.2)
    drop(rolling, { weight: 20 })
    stepVortex(rolling, idle, .01)
    assert.equal(rolling.weight, expected + 20)
    const paired = emptyYard(sword('合璧', tier))
    for (const kind of ['铁钉','铁钉','碎铁片','铁钉'] as const) drop(paired, { kind })
    stepVortex(paired, idle, .01)
    assert.equal(paired.weight, 50)
  }
})

test('the timer stops on the last playable instant and score thresholds are inclusive', () => {
  for (const map of maps) {
    const limits = vortexMaps[map].goals
    assert.deepEqual(limits.map(weight => vortexStars({ map, weight })), [1, 2, 3])
    assert.deepEqual(limits.map(weight => vortexStars({ map, weight: weight - 1 })), [0, 1, 2])
  }
  const game = emptyYard()
  game.elapsed = 89.9
  const start = game.x
  stepVortex(game, { x: 1, y: 0 }, 2)
  assert.equal(game.elapsed, 90)
  assert.ok(Math.abs(game.x - start - 8.8) < .00001)
  const end = structuredClone(game)
  assert.deepEqual(stepVortex(game, { x: -1, y: 0 }, .2), { swallowed: [], promoted: false })
  assert.deepEqual(game, end)
  assert.deepEqual([0,32,150,450,1000].map(weight => vortexGrowth(weight, null).tier), [1,2,3,4,5])
})

test('each map can reach a five-tier, three-star finish from a fresh solo start', () => {
  for (const map of maps) {
    const game = createVortex(map, today)
    while (game.elapsed < game.duration) {
      let closest: VortexItem | undefined
      let distance = Infinity
      for (const item of game.items) {
        const gap = Math.hypot(item.x - game.x, item.y - game.y)
        if (canSwallow(game, item) && gap < distance) {
          closest = item
          distance = gap
        }
      }
      const aim = closest ? { x: closest.x - game.x, y: closest.y - game.y } : idle
      stepVortex(game, aim, .12)
    }
    assert.equal(game.tier, 5, map)
    assert.equal(vortexStars(game), 3, map)
  }
})

test('full PNG, player start and the three impassable landmarks use the same world transform', () => {
  assert.equal(arenaImageRect.width / arenaImageRect.height, 1774 / 887)
  const landmarks = {workshop: [.20,.18], ruins: [.69,.15], wharf: [.81,.34]}
  for (const map of maps) {
    const key = vortexMaps[map].artKey
    const floor = arenaFloors[key]
    const game = createVortex(map, today)
    const imagePoint = ([u, v]: number[]) => ({
      x: arenaImageRect.x + arenaImageRect.width * u, y: arenaImageRect.y + arenaImageRect.height * v,
    })
    assert.deepEqual({x: game.x, y: game.y}, imagePoint(artLayout.maps[key].playerStart))
    const landmark = imagePoint(landmarks[map])
    assert.equal(fitsFloor(floor, landmark.x, landmark.y, 0), false)
    // Keep walking into each map's fixed landmark, then steer back off the bank.
    for (let i = 0; i < 120; i++) {
      stepVortex(game, {x: landmark.x - game.x, y: landmark.y - game.y}, .1)
      assert.ok(fitsFloor(floor, game.x, game.y, game.radius))
    }
    const reached = Math.hypot(landmark.x - game.x, landmark.y - game.y)
    assert.ok(reached > game.radius)
    const dx = floor.start.x - game.x, dy = floor.start.y - game.y
    stepVortex(game, {x: dx, y: dy}, .5)
    assert.ok(Math.hypot(floor.start.x - game.x, floor.start.y - game.y) < Math.hypot(dx, dy))
  }
})

test('seeded pools, all five loot tiers, treasure and falling meteorites fit inside each floor', () => {
  for (const map of maps) for (const day of [today, '2027-02-01', '2027-02-02']) {
    const game = createVortex(map, day)
    const floor = arenaFloors[vortexMaps[map].artKey]
    const items = game.reserves.flat()
    assert.deepEqual([1,2,3,4,5].map(tier => items.filter(item => item.tier === tier).length), [86,42,27,14,6])
    assert.equal(items.filter(item => item.kind === '藏宝铁箱').length, 3)
    for (const item of items) assert.ok(fitsFloor(floor, item.x, item.y, item.radius * 1.25), item.kind)
    for (const pool of game.pools) assert.ok(fitsFloor(floor, pool.x, pool.y, pool.radius * 1.18))
    game.weight = 1500
    for (const [x,y] of [[1,0],[-1,-1],[0,1],[-1,0],[1,1]]) {
      for (let i = 0; i < 15; i++) {
        stepVortex(game, {x,y}, .4)
        assert.ok(fitsFloor(floor, game.x, game.y, game.radius))
        for (const item of game.items) assert.ok(fitsFloor(floor, item.x, item.y, item.radius), item.kind)
      }
    }
    assert.ok(game.meteors >= 2)
  }
})
