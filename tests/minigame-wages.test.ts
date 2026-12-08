import assert from 'node:assert/strict'
import test from 'node:test'
import { settleMatch, settleVortex, wageStatus } from '../src/minigames/wages.ts'
import { freshGame, parseGameBackup } from '../src/save.ts'

const day = '2026-12-09'
const nextDay = '2026-12-10'

test('两款杂役共用日薪上限，各存最高纪录；跨日恢复领赏，熔眼不改变熔金关卡', () => {
  const game = freshGame()
  for (let i = 0; i < 3; i++) {
    settleMatch(game, 1, 500, 3, day)
    settleVortex(game, 600, 3, day)
  }
  assert.equal(settleVortex(game, 0, 0, day).remainingRuns, 1)
  assert.equal(settleVortex(game, 640, 3, day).coins, 2)
  assert.equal(settleMatch(game, 2, 520, 3, day).coins, 0)
  assert.equal(settleVortex(game, 800, 3, day).coins, 0)
  const loaded = parseGameBackup(JSON.stringify(game))
  assert.equal(loaded.coins, 40)
  assert.deepEqual(loaded.minigames.best, {match3: 520, vortex: 800})
  assert.deepEqual(loaded.minigames.clearedStages, [1])
  assert.deepEqual(loaded.minigames.threeStarStages, [1])
  assert.deepEqual(settleVortex(loaded, 220, 1, nextDay),
    {coins: 1, bonus: 0, firstThreeStar: false, remainingRuns: 6, remainingCoins: 19})
  assert.equal(loaded.minigames.best.vortex, 800)
})

test('六次三星领18币，第七次截到2币；练习只更新最高分，次日可继续领首三星', () => {
  const game = freshGame()
  for (let i = 0; i < 6; i++) {
    assert.equal(settleMatch(game, 0, 500, 3, day).coins, 3)
  }
  const seventh = settleMatch(game, 1, 600, 3, day)
  assert.deepEqual(seventh, {coins: 2, bonus: 2, firstThreeStar: true, remainingRuns: 0, remainingCoins: 0})
  assert.equal(game.coins, 40)
  const practice = settleMatch(game, 2, 800, 3, day)
  assert.equal(practice.coins, 0)
  assert.equal(practice.bonus, 0)
  assert.equal(game.minigames.rewardedRuns, 7)
  assert.equal(practice.firstThreeStar, false)
  assert.deepEqual(game.minigames.threeStarStages, [1])
  assert.deepEqual(game.minigames.clearedStages, [1])
  assert.deepEqual(game.minigames.best, {match3: 800, vortex: 0})
  assert.deepEqual(parseGameBackup(JSON.stringify(game)), game)
  assert.deepEqual(wageStatus(game.minigames, nextDay), {remainingRuns: 7, remainingCoins: 20})
  assert.deepEqual(settleMatch(game, 2, 500, 3, nextDay),
    {coins: 3, bonus: 2, firstThreeStar: true, remainingRuns: 6, remainingCoins: 17})
  assert.deepEqual(game.minigames.threeStarStages, [1, 2])
  assert.deepEqual(game.minigames.clearedStages, [1, 2])
  assert.equal(game.coins, 43)
  assert.equal(game.minigames.best.match3, 800)
})

test('零星免耗次数；固定关首次三星的2币计入本局所得，七局低星后也是练习', () => {
  const game = freshGame()
  assert.deepEqual(settleMatch(game, 1, 10, 0, day),
    {coins: 0, bonus: 0, firstThreeStar: false, remainingRuns: 7, remainingCoins: 20})
  assert.deepEqual(game.minigames.clearedStages, [])
  assert.equal(settleMatch(game, 1, 60, 1, day).coins, 1)
  assert.deepEqual(game.minigames.clearedStages, [1])
  const first = settleMatch(game, 1, 90, 3, day)
  assert.equal(first.coins, 3)
  assert.equal(first.bonus, 2)
  for (let i = 0; i < 5; i++) settleMatch(game, 0, 60, 1, day)
  assert.deepEqual(wageStatus(game.minigames, day), {remainingRuns: 0, remainingCoins: 11})
  assert.equal(settleMatch(game, 0, 120, 2, day).coins, 0)
  assert.equal(game.coins, 29)
  assert.equal(game.minigames.best.match3, 120)
})
