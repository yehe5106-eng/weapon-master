import assert from 'node:assert/strict'
import test from 'node:test'
import { weaponIds, type WeaponId } from '../src/catalog.ts'
import { crossesTianzhu, hammerBands, hit, newSword, rating, weaponTrait, type FireChoice, type HammerId, type Sword } from '../src/forge.ts'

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

function strikeAt(sword: Sword, draw: number, id?: WeaponId, within = 0) {
  const draws = [draw, within]
  return hit(sword, () => draws.shift()!, id)
}

test('全部四十款兵器恰好覆盖六种剑格', () => {
  const counts: Record<string, number> = {}
  for (const id of weaponIds) {
    const trait = weaponTrait(id)
    counts[trait.name] = (counts[trait.name] ?? 0) + 1
  }
  assert.deepEqual(counts, { 中正: 13, 厚脊: 5, 连绵: 4, 合璧: 5, 藏锋: 4, 极境: 9 })
})

test('锻锤与剑格叠加权重，催火只保留指定的高档增量，淬定按实际权重抽签', () => {
  function check(hammer: HammerId, id: WeaponId | undefined, fire: FireChoice | null, weights: number[]) {
    const total = weights.reduce((sum, weight) => sum + weight, 0)
    let before = 0
    weights.forEach((weight, index) => {
      if (!weight) return
      for (const draw of [before / total, justBelow((before + weight) / total)]) {
        const sword = newSword(hammer)
        if (fire) {
          strikeAt(sword, 0, id)
          sword.armedFire = fire
        }
        assert.equal(strikeAt(sword, draw, id).kind, hammerBands[index].name, [hammer, id, fire, draw].join('/'))
      }
      before += weight
    })
  }
  check('echo', undefined, null, [45,25,15,10,4,1])
  check('heavy', undefined, null, [40,25,20,10,4,1])
  check('thunder', undefined, null, [45,21,15,10,7,2])
  check('heavy', 'wumen', null, [30,25,26,14,4,1])
  check('thunder', 'bingya', null, [45,11,15,15,10,4])
  check('heavy', 'wumen', 'surge', [0,30,36,28,12,4])
  check('thunder', 'bingya', 'surge', [0,30,30,29,18,7])
  check('thunder', 'bingya', 'quench', [0,11,15,15,10,4])

  for (const [within, expected] of [[0,4], [justBelow(.5),4], [.5,5], [justBelow(1),5]]) {
    assert.equal(strikeAt(newSword('heavy'), 0, undefined, within).rolled, expected)
  }
})

test('中正、厚脊与极境只加对应锤档，触顶保留原始抽中值与加成', () => {
  const straight = newSword()
  assert.equal(strikeAt(straight, 0, 'qinghe').gain, 5)
  assert.deepEqual(strikeAt(straight, .45, 'qinghe').notes, ['中正+3'])
  assert.equal(strikeAt(straight, .7, 'qinghe').bonus, undefined)
  const heavy = newSword()
  assert.equal(strikeAt(heavy, .6, 'wumen').gain, 14)
  assert.deepEqual(strikeAt(heavy, .81, 'wumen').notes, ['厚脊+3'])
  const extreme = newSword()
  assert.equal(strikeAt(extreme, .90, 'bingya').gain, 35)
  assert.deepEqual(strikeAt(extreme, .99, 'bingya', justBelow(1)).notes, ['极境+4'])
  extreme.armedFire = 'surge'
  assert.deepEqual(strikeAt(extreme, .99, 'bingya', justBelow(1)), {
    kind:'天火锤', rolled:60, bonus:7, notes:['催火+3','极境+4'], gain:56, total:155,
  })
})

test('连绵比较原始抽中值，合璧分别按各锤档凑对', () => {
  const flowing = newSword()
  strikeAt(flowing, 0, 'xianyue')
  flowing.armedFire = 'surge'
  assert.deepEqual(strikeAt(flowing, 0, 'xianyue'), {
    kind:'稳锤', rolled:6, bonus:0, notes:['过热-4','连绵+4'], gain:6, total:8,
  })
  assert.equal(strikeAt(flowing, .45, 'xianyue').bonus, undefined)
  assert.equal(strikeAt(flowing, .45, 'xianyue', .4).bonus, 4)
  assert.equal(strikeAt(flowing, .45, 'xianyue', .8).bonus, 4)
  const pair = newSword()
  assert.deepEqual([0, .5, 0, 0, .5, 0].map(draw => strikeAt(pair, draw, 'yangui').bonus ?? 0), [0,0,7,0,7,7])
})

test('藏锋的 40 分界、末锤候选与炉火筛选同时生效', () => {
  for (const [within, before, low, high] of [[.4,40,2,5], [.2,35,4,5]] as const) {
    for (const fire of [null, 'surge', 'quench'] as const) {
      for (const [draw,index] of [[0,low], [justBelow(1),high]]) {
        const sword = newSword()
        for (let i = 0; i < 5; i++) strikeAt(sword, .5, 'queling', within)
        assert.equal(sword.score, before)
        sword.armedFire = fire
        const last = strikeAt(sword, draw, 'queling')
        assert.equal(last.kind, hammerBands[index].name)
        assert.ok(last.notes?.includes(before < 40 ? '藏锋破阵' : '藏锋'))
      }
    }
  }
})

test('催火三种反馈、淬定保底与炉火消耗', () => {
  for (const [draw, label, bonus] of [[0,'过热-4',-4],[.3,'催火',0],[.6,'催火+3',3]] as const) {
    const sword = newSword()
    strikeAt(sword, 0)
    sword.armedFire = 'surge'
    const strike = strikeAt(sword, draw)
    assert.equal(strike.bonus, bonus)
    assert.deepEqual(strike.notes, [label])
    assert.equal(strike.gain, strike.rolled + bonus)
    assert.equal(sword.armedFire, null)
    assert.ok(sword.fireUsed)
    assert.equal(strikeAt(sword, 0).kind, '平锤')
  }
  for (const [draw,expected] of [[0,'重锤'], [.8,'爆锤'], [.99,'天火锤']] as const) {
    const sword = newSword()
    strikeAt(sword, .99)
    sword.armedFire = 'quench'
    const strike = strikeAt(sword, draw)
    assert.equal(strike.kind, expected)
    assert.equal(strike.bonus, 3)
    assert.deepEqual(strike.notes, ['淬定+3'])
  }
  const legacy = newSword()
  legacy.strikes.push({perfect:true, gain:9, total:9})
  legacy.score = 9
  legacy.armedFire = 'quench'
  assert.equal(strikeAt(legacy, 0).kind, '稳锤')
})
