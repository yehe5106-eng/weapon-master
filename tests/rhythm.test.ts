import assert from 'node:assert/strict'
import test from 'node:test'
import { HammerRhythm, contactDeadline, hammerLift, timing } from '../src/rhythm.ts'
import { newSword, hit } from '../src/forge.ts'

test('同一组十二个随机数，快敲、慢敲和停顿得到完全相同的六锤', () => {
  const play = (presses: number[]) => {
    const rhythm = new HammerRhythm(), sword = newSword()
    const draws = [.995,.999, .5,.999, .75,.999, .9,.999, .97,.999, .1,.999]
    for (let now = 0; now <= presses.at(-1)! + timing.minInterval; now++) {
      const start = presses.includes(now) ? rhythm.press(now) : rhythm.poll(now)
      if (start !== null) hit(sword, () => draws.shift()!)
    }
    assert.equal(draws.length, 0)
    return sword
  }
  const fast = play([0,140,320,500,680,860])
  assert.deepEqual(fast.strikes.map(s => s.gain), [60,10,18,30,37,0])
  assert.deepEqual(play([0,730,1460,2190,2920,3650]), fast)
  assert.deepEqual(play([0,310,620,1900,2210,2520]), fast)
})

test('前 110 毫秒忽略，冷却最后 70 毫秒只预存一锤', () => {
  const rhythm = new HammerRhythm()
  rhythm.press(0)
  assert.equal(rhythm.press(109.99), null)
  assert.equal(rhythm.poll(800), null)
  for (const offset of [110, 145, 179.99]) {
    rhythm.reset(); rhythm.press(0)
    assert.equal(rhythm.press(offset), null)
    assert.equal(rhythm.press(179.99), null)
    assert.equal(rhythm.poll(179.99), null)
    assert.equal(rhythm.poll(180), 180)
    assert.equal(rhythm.poll(900), null)
  }
})

test('多次输入不重放，新开局丢弃预存', () => {
  const rhythm = new HammerRhythm()
  rhythm.press(0); rhythm.press(160)
  assert.equal(rhythm.press(280), 280)
  rhythm.press(400); rhythm.reset()
  assert.equal(rhythm.poll(600), null)
  assert.equal(rhythm.press(600), 600)
  rhythm.press(735); rhythm.cancelBuffer()
  assert.equal(rhythm.poll(800), null)
  assert.equal(rhythm.press(900), 900)
})

test('上一锤等待写盘时仍只保留一次按下', () => {
  const rhythm = new HammerRhythm()
  rhythm.press(0)
  assert.equal(rhythm.press(300, false), null)
  assert.equal(rhythm.press(325, false), null)
  assert.equal(rhythm.poll(520), 520)
  assert.equal(rhythm.poll(900), null)
})

test('首锤直接下落，在回弹中再次按下从当前高度接续', () => {
  const stroke = { start: 0, from: 1, contactDue: contactDeadline(0, null), landedAt: null }
  assert.ok(hammerLift(1, stroke) < 1)
  assert.equal(hammerLift(timing.fall, stroke), 0)
  const landed = { ...stroke, landedAt: timing.fall }
  assert.equal(hammerLift(timing.fall + timing.contactHold, landed), 0)
  const from = hammerLift(timing.minInterval, landed)
  assert.ok(from > 0 && from < 1.18)
  const next = { start: timing.minInterval, from, contactDue: contactDeadline(timing.minInterval, landed.landedAt), landedAt: null }
  assert.equal(hammerLift(next.start, next), from)
  assert.ok(hammerLift(next.start + 1, next) < from)
})

test('前一锤迟一帧接触时，预存锤可立即下落，实际击中至少相隔 180 毫秒', () => {
  const lastContact = timing.fall + 16
  const start = timing.minInterval
  const contactDue = contactDeadline(start, lastContact)
  const swing = { start, contactDue, from: .9, landedAt: null }
  assert.equal(contactDue, lastContact + timing.minInterval)
  assert.ok(hammerLift(start + 1, swing) < .9)
  assert.ok(hammerLift(start + timing.fall, swing) > 0)
  assert.equal(hammerLift(contactDue, swing), 0)
})
