import assert from 'node:assert/strict'
import test from 'node:test'
import { arrivalDelay, arrivalProgress } from '../src/minigames/vortex-arrival.ts'

test('a promotion reveals nearby salvage first, with a deterministic stagger across the yard', () => {
  assert.ok(arrivalDelay(15, 3) < arrivalDelay(200, 3))
  assert.notEqual(arrivalDelay(160, 3), arrivalDelay(160, 4))
  assert.ok(arrivalDelay(1000, 3) <= .55)
})

test('starting pieces are fully visible, and promoted pieces ease through a half-second fade', () => {
  const item = { appearAt: 4 }
  assert.equal(arrivalProgress({}, 0), 1)
  assert.equal(arrivalProgress(item, 3.9), 0)
  assert.equal(arrivalProgress(item, 4), 0)
  assert.ok(arrivalProgress(item, 4.055) < .1)
  assert.ok(Math.abs(arrivalProgress(item, 4.275) - .5) < 1e-9)
  assert.ok(arrivalProgress(item, 4.495) > .9)
  assert.equal(arrivalProgress(item, 4.55), 1)
})
