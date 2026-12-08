import assert from 'node:assert/strict'
import test from 'node:test'
import { chapters, weapons, type WeaponId } from '../src/catalog.ts'
import { chronicleList } from '../src/chronicles.ts'
import { newSword, hit } from '../src/forge.ts'
import { canFulfillCommission, claimBailout, fulfillCommission, needsBailout, refreshCommissions, smeltCurrentSword, smeltYield } from '../src/commissions.ts'
import { armFire, claimChapter, freshGame, parseGameBackup, selectWeapon, stageOf, startForge, strikeGame, type Game } from '../src/save.ts'

function workshop() {
  const game = freshGame()
  assert.ok(claimChapter(game, 0))
  return game
}

function forge(game: Game, id: WeaponId, draw: number) {
  assert.ok(startForge(game, id))
  for (let i = 0; i < 6; i++) strikeGame(game, () => draw)
}

function checkBoard(game: Game) {
  const [supply, named, special] = game.commissions
  assert.equal(game.commissions.length, 3)
  assert.equal(new Set(game.commissions.map(post => post.id)).size, 3)
  assert.ok(supply.slot === 0 && named.slot === 1 && special.slot === 2)
  const owned = chapters.slice(0, game.claimedChapters).flatMap(chapter => chapter.ids)
  assert.ok(supply.kinds.length >= 1 && supply.kinds.length <= 2)
  assert.equal(new Set(supply.kinds).size, supply.kinds.length)
  assert.ok(supply.kinds.every(kind => owned.some(id => weapons[id].kind === kind)))
  assert.equal(supply.reward, ({ 30: 2, 50: 3 })[supply.minScore])
  assert.ok(owned.includes(named.weaponId))
  assert.ok(!supply.kinds.includes(weapons[named.weaponId].kind))
  assert.equal(named.reward, ({ 50: 3, 70: 5 })[named.minScore])
  assert.equal(special.reward, ({ hammer_high: 6, hammer_burst: 5, score_juefeng: 7 })[special.condition])
}

test('零币 v4 的十款旧剑补发 98 币，最近成品可处置，再读原样保留', () => {
  const game = workshop()
  chapters[0].ids.forEach((id, index) => {
    const sword = newSword()
    for (let i = 0; i < sword.cap; i++) hit(sword, () => index < 6 ? .999 : .8)
    const last = { strikes: sword.strikes, score: sword.score }
    game.records[id] = { count: 1, best: last, last }
    game.selected = id
    game.current = sword
  })
  const { commissions, embers, currentSettled, lastMilestoneBounty, ...old } = game
  const backup = { ...old, version: 4, revision: 72, coins: 0 }
  const migrated = parseGameBackup(JSON.stringify(backup))
  assert.equal(migrated.version, 7)
  assert.equal(migrated.coins, 98)
  assert.equal(migrated.embers, 0)
  assert.equal(migrated.revision, 72)
  assert.equal(migrated.claimedChapters, 1)
  assert.equal(migrated.selected, old.selected)
  assert.deepEqual(migrated.records, old.records)
  assert.deepEqual(migrated.current, old.current)
  assert.equal(migrated.currentSettled, false)
  assert.equal(migrated.lastMilestoneBounty, null)
  checkBoard(migrated)
  assert.deepEqual(parseGameBackup(JSON.stringify(migrated)), migrated)
  assert.ok(smeltCurrentSword(migrated))
  assert.deepEqual(migrated.records, old.records)
})

test('每种款式仅首次跨越里程碑时入账，可在同一炉叠加', () => {
  const game = workshop()
  const rounds = [
    { draw: 0, coins: 2, labels: ['首铸开谱'] },
    { draw: .8, coins: 3, labels: ['首晋名器'] },
    { draw: .999, coins: 8, labels: ['首登天铸'] },
    { draw: .999, coins: 0, labels: [] },
  ]
  for (const { draw, coins, labels } of rounds) {
    assert.ok(startForge(game, 'qinghe'))
    assert.equal(game.lastMilestoneBounty, null)
    const before = game.coins
    for (let i = 0; i < 6; i++) strikeGame(game, () => draw)
    assert.equal(game.coins - before, coins)
    assert.deepEqual(game.lastMilestoneBounty, coins ? { coins, labels } : null)
  }
  forge(game, 'bailu', .999)
  assert.deepEqual(game.lastMilestoneBounty, { coins: 13, labels: ['首铸开谱', '首晋名器', '首登天铸'] })
})

test('重张三帖扣一币，指名交割仅刷新命中槽位，一把成品只能处置一次', () => {
  const game = workshop()
  checkBoard(game)
  const oldIds = game.commissions.map(post => post.id)
  assert.ok(refreshCommissions(game))
  assert.equal(game.coins, 19)
  checkBoard(game)
  assert.ok(game.commissions.every(post => !oldIds.includes(post.id)))
  const before = structuredClone(game.commissions)
  const named = before[1]
  assert.ok(named.slot === 1)
  assert.equal(fulfillCommission(game, named.id), false)
  assert.ok(startForge(game, named.weaponId))
  assert.equal(refreshCommissions(game), false)
  for (let i = 0; i < 6; i++) strikeGame(game, () => .999)
  const balance = game.coins
  const records = structuredClone(game.records)
  assert.ok(canFulfillCommission(game, named))
  assert.ok(fulfillCommission(game, named.id))
  assert.equal(game.coins, balance + named.reward)
  assert.equal(game.currentSettled, true)
  assert.notEqual(game.commissions[1].id, named.id)
  assert.deepEqual([game.commissions[0], game.commissions[2]], [before[0], before[2]])
  checkBoard(game)
  assert.equal(fulfillCommission(game, named.id), false)
  assert.equal(smeltCurrentSword(game), false)
  assert.deepEqual(game.records, records)
  assert.deepEqual(parseGameBackup(JSON.stringify(game)), game)
})

test('军械常备看剑型与分数，奇侠帖区分惊雷、双爆锤和绝锋', () => {
  const game = workshop()
  const supply = game.commissions[0], special = game.commissions[2]
  assert.ok(supply.slot === 0 && special.slot === 2)
  supply.kinds = ['弧刃']
  supply.reward = 3
  supply.minScore = 50
  const id = 'xianyue'
  forge(game, id, .6)
  assert.ok(canFulfillCommission(game, supply))
  game.coins = 0
  assert.equal(canFulfillCommission(game, { ...special, condition: 'score_juefeng', reward: 7 }), false)
  assert.equal(needsBailout(game), false) // 54 武力回炉换不到币，但应帖可领赏
  assert.ok(fulfillCommission(game, supply.id))
  const cases = [
    { draws: [.95, 0, 0, 0, 0, 0], high: true, burst: false, score: false },
    { draws: [.90, .90, 0, 0, 0, 0], high: false, burst: true, score: false },
    { draws: Array(6).fill(.80), high: false, burst: false, score: true },
  ]
  for (const {draws, high, burst, score} of cases) {
    assert.ok(startForge(game, id))
    for (const draw of draws) strikeGame(game, () => draw)
    assert.equal(canFulfillCommission(game, { ...special, condition: 'hammer_high', reward: 6 }), high)
    assert.equal(canFulfillCommission(game, { ...special, condition: 'hammer_burst', reward: 5 }), burst)
    assert.equal(canFulfillCommission(game, { ...special, condition: 'score_juefeng', reward: 7 }), score)
  }
})

test('回炉按品阶折算，自动回炉和手动回炉共用余烬，换剑和重铸保留剑谱', () => {
  for (const [score, expectedEmbers, expectedCoins] of [[11,1,0],[49,1,0],[50,2,0],[69,2,0],[70,0,1],[89,0,1],[90,0,2],[109,0,2],[110,0,3],[155,0,3]]) {
    const result = smeltYield(score, 0)
    assert.equal(result.coins, expectedCoins)
    assert.equal(result.remainingEmbers, expectedEmbers)
  }
  const game = workshop()
  forge(game, 'qinghe', 0)
  const before = structuredClone(game.records)
  const balance = game.coins
  assert.ok(smeltCurrentSword(game))
  assert.equal(game.coins, balance)
  assert.equal(game.embers, 1)
  assert.deepEqual(game.records, before)
  forge(game, 'qinghe', .5) // 六记稳锤，各抽中 8 加中正 3
  game.coins = 0
  assert.ok(startForge(game, 'qinghe'))
  assert.equal(game.coins, 0)
  assert.equal(game.embers, 0)
  assert.equal(game.currentSettled, false)
  assert.equal(game.lastMilestoneBounty, null)
  assert.equal(game.records.qinghe!.best.score, 66)
  for (let i = 0; i < 6; i++) strikeGame(game, () => 0)
  const previous = structuredClone(game.records)
  assert.ok(selectWeapon(game, 'bailu'))
  assert.equal(game.selected, 'bailu')
  assert.equal(game.current, null)
  assert.equal(game.currentSettled, false)
  assert.equal(game.embers, 1)
  assert.deepEqual(game.records, previous)
})

test('零币且没有能立刻变现的成品才给补贴，领取之后可开炉', () => {
  const game = workshop()
  const named = game.commissions[1]
  assert.ok(named.slot === 1)
  forge(game, 'xianyue', 0)
  game.coins = 0
  assert.equal(refreshCommissions(game), false)
  assert.ok(needsBailout(game)) // 低分剑即便回炉也换不到一币
  game.embers = 2
  assert.equal(needsBailout(game), false)
  assert.equal(claimBailout(game), false)
  game.embers = 0
  assert.ok(smeltCurrentSword(game))
  assert.ok(claimBailout(game))
  assert.equal(game.coins, 3)
  assert.equal(claimBailout(game), false)
  assert.ok(startForge(game, named.weaponId))
  assert.equal(game.coins, 2)
  game.coins = 0
  assert.equal(stageOf(game), 'forging')
  assert.equal(claimBailout(game), false)
  for (let i = 0; i < 6; i++) strikeGame(game, () => .999)
  game.coins = 0
  assert.equal(needsBailout(game), false)
  assert.ok(fulfillCommission(game, named.id))
  assert.equal(game.coins, named.reward)
})

test('双爆帖识别实得跨档的厚脊重锤与 155 封顶的爆锤', () => {
  const game = workshop()
  const special = game.commissions[2]
  assert.ok(special.slot === 2)
  const post = { ...special, condition: 'hammer_burst', reward: 5 } as const
  game.commissions[2] = post
  for (const heavyCount of [1, 2]) {
    assert.ok(startForge(game, 'wumen'))
    for (let i = 0; i < 6; i++) {
      const strike = strikeGame(game, () => i < heavyCount ? .80 : 0)
      if (i < heavyCount) {
        assert.equal(strike.kind, '重锤')
        assert.equal(strike.rolled, 17)
        assert.equal(strike.gain, 20)
      }
    }
    assert.equal(canFulfillCommission(game, post), heavyCount === 2)
  }
  assert.ok(startForge(game, 'suixing'))
  function heavyHit() {
    const draws = [.65, .999]
    return strikeGame(game, () => draws.shift()!)
  }
  assert.equal(heavyHit().gain, 18)
  assert.ok(armFire(game, 'surge'))
  assert.equal(strikeGame(game, () => .999).gain, 67)
  for (let i = 0; i < 3; i++) heavyHit()
  const last = strikeGame(game, () => .85)
  assert.equal(last.kind, '爆锤')
  assert.equal(last.gain, 16)
  assert.equal(last.total, 155)
  assert.equal(game.current!.strikes.filter(strike => strike.gain >= 19).length, 1)
  assert.ok(fulfillCommission(game, post.id))
})


test('交割回信按实锤写入，保留首个最高纪录和最新两封，开新炉或换剑清空回执', () => {
  const game = workshop()
  const [supply, named] = game.commissions
  assert.ok(supply.slot === 0 && named.slot === 1)
  supply.kinds = ['弧刃']
  for (const [index, draw] of [.6, .999, .8, .6, .8, .999].entries()) {
    game.commissions[1] = { ...named, id: '1-' + (index + 1), weaponId: 'qinghe', minScore: 50, reward: 3 }
    forge(game, 'qinghe', draw)
    assert.equal(game.lastChronicle, null)
    assert.ok(fulfillCommission(game, game.commissions[1].id))
    const receipt = game.lastChronicle!
    assert.equal(receipt.forgeNumber, index + 1)
    assert.equal(receipt.score, game.current!.score)
    assert.equal(receipt.weaponId, 'qinghe')
    assert.equal(receipt.client, named.client)
    assert.ok(receipt.text.includes(named.client) && receipt.text.includes('青禾'))
    if (draw === .999) assert.match(receipt.text, /天火/)
    assert.equal(fulfillCommission(game, game.commissions[1].id), false)
  }
  const entries = game.chronicles.qinghe!
  assert.deepEqual(entries.map(entry => entry.forgeNumber), [6, 5, 2])
  assert.ok(selectWeapon(game, 'bailu'))
  assert.equal(game.lastChronicle, null)
  assert.deepEqual(parseGameBackup(JSON.stringify(game)).chronicles.qinghe, entries)
  const html = chronicleList([{ ...entries[0], client: '<门客>', text: '<铭录> & 附言' }], 'qinghe')
  assert.match(html, /飞鸽剑闻 · 青禾/)
  assert.match(html, /&lt;门客&gt;/)
  assert.match(html, /&lt;铭录&gt; &amp; 附言/)
})
