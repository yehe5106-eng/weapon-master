import assert from 'node:assert/strict'
import test from 'node:test'
import { crossesTianzhu, hit, newSword, rating } from '../src/forge.ts'

// Check the closest representable draw below each threshold, not just a midpoint.
function justBelow(value: number) {
  const bits = new DataView(new ArrayBuffer(8))
  bits.setFloat64(0, value)
  bits.setBigUint64(0, bits.getBigUint64(0) - 1n)
  return bits.getFloat64(0)
}

const cases = [
  ['平锤', 0, .45, 2, 5], ['稳锤', .45, .70, 6, 10],
  ['重锤', .70, .85, 11, 18], ['爆锤', .85, .95, 19, 30],
  ['惊雷锤', .95, .99, 31, 45], ['天火锤', .99, 1, 46, 60],
] as const

test('六档概率边界和档内每个整数的等宽分格', () => {
  for (const [kind, left, right, min, max] of cases) {
    for (const roll of [left, justBelow(right)]) {
      for (let n = min; n <= max; n++) {
        const within = (n - min + .5) / (max - min + 1)
        for (const value of [within, ...(n === min ? [0] : []), ...(n === max ? [justBelow(1)] : [])]) {
          const draws = [roll, value]
          assert.deepEqual(hit(newSword(), () => draws.shift()!), { kind, rolled: n, gain: n, total: n })
          assert.equal(draws.length, 0)
        }
      }
    }
  }
})

test('结果可重复，每个有效输入只抽一次档位和一次整数，满六锤后不再抽签', () => {
  const sword = newSword()
  let draws = 0
  const roll = () => { draws++; return 0 }
  for (let i = 1; i <= 6; i++) assert.deepEqual(hit(sword,roll), {kind:'平锤',rolled:2,gain:2,total:i*2})
  assert.equal(sword.score, 12)
  assert.throws(() => hit(sword,roll), /已完成/)
  assert.equal(draws,12)
})
test('封顶保留原始抽中值，早到 155 后仍有完整六次抽签和记录', () => {
  const sword = newSword()
  for (let i = 0; i < 6; i++) hit(sword, () => .9999)
  assert.deepEqual(sword.strikes.map(s => s.gain), [60,60,35,0,0,0])
  assert.deepEqual(sword.strikes.map(s => s.total), [60,120,155,155,155,155])
  assert.ok(sword.strikes.every(s => 'rolled' in s && s.kind === '天火锤' && s.rolled === 60))
  assert.equal(sword.score, sword.strikes.reduce((sum,s) => sum + s.gain,0))
})

test('七阶所有整数分值及未评级区间', () => {
  const expected = [
    [0, 10, '未评级'], [11, 29, '凡铁'], [30, 49, '良刃'], [50, 69, '精锋'],
    [70, 89, '名器'], [90, 109, '绝锋'], [110, 129, '神兵'], [130, 155, '天铸'],
  ] as const
  for (const [low, high, rank] of expected) {
    for (let score = low; score <= high; score++) assert.equal(rating(score), rank, String(score))
  }
})

test('固定六锤从 56 精锋升至 75 名器', () => {
  const sword = newSword()
  const gains = [8, 17, 6, 14, 11, 19]
  for (const n of gains) {
    const [, start,, min,max] = cases.find(([, , , min,max]) => n >= min && n <= max)!
    const draws = [start, (n - min + .5) / (max - min + 1)]
    hit(sword, () => draws.shift()!)
  }
  assert.deepEqual(sword.strikes.map(s => s.gain), gains)
  assert.deepEqual(sword.strikes.map(s => s.total), [8, 25, 31, 45, 56, 75])
  assert.equal(rating(sword.strikes[4].total), '精锋')
  assert.equal(sword.score, 75)
  assert.equal(rating(sword.score), '名器')
})

test('每轮仅首次跨入天铸时显剑，满分后的零增益不重播', () => {
  for (const [before, rolled, expected] of [
    [127, 2, false], [128, 2, true], [129, 60, true], [130, 2, false], [155, 60, false],
  ] as const) {
    const gain = Math.min(155-before, rolled)
    assert.equal(crossesTianzhu({kind: rolled === 2 ? '平锤' : '天火锤', total: before+gain, gain, rolled}), expected)
  }
})
