import test from 'node:test'
import assert from 'node:assert/strict'
import { createVortex, stepVortex, type VortexItem } from '../src/minigames/vortex.ts'

function intakeYard() {
  const game = createVortex('workshop', '2026-12-09')
  game.items = []
  game.pools = []
  game.meteorAt = Infinity
  function place(dx: number, dy: number, radius: number) {
    const item: VortexItem = {
      kind: '碎铁片', tier: 1, radius, weight: 2, id: game.items.length,
      x: game.x + dx, y: game.y + dy, landAt: 0,
    }
    game.items.push(item)
    return item
  }
  return {game, place}
}

const still = {x: 0, y: 0}

test('the visible elliptical rim draws in nearby edges and pulls faster towards its centre', () => {
  const {game, place} = intakeYard()
  const near = place(13, 0, 4), fringe = place(21, 0, 4)
  const beyondShortAxis = place(0, 21, 4), beyondLongAxis = place(25, 0, 4)
  assert.deepEqual(stepVortex(game, still, 1/60).swallowed, [])
  const fringeTravel = game.x + 21 - fringe.x
  assert.ok(fringeTravel > 0)
  assert.ok(game.x + 13 - near.x > fringeTravel * 2)
  assert.equal(beyondShortAxis.y, game.y + 21)
  assert.equal(beyondLongAxis.x, game.x + 25)
  assert.equal(game.weight, 0)
  game.magnetUntil = game.elapsed + 5
  stepVortex(game, still, 1/60)
  assert.ok(beyondLongAxis.x < game.x + 25)
  assert.ok(game.items.includes(beyondLongAxis))
})

test('a small piece can slip over the lip while a larger one must be drawn further in', () => {
  const {game, place} = intakeYard()
  const small = place(11, 0, 4), bulky = place(11, 0, 12)
  assert.deepEqual(stepVortex(game, still, 1/60).swallowed, [small])
  assert.ok(bulky.x < game.x + 11)
  assert.deepEqual(stepVortex(game, still, .4).swallowed, [bulky])
  assert.deepEqual(stepVortex(game, still, .4).swallowed, [])
  assert.equal(game.weight, small.weight + bulky.weight)
})
