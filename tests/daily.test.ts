import test from 'node:test'
import assert from 'node:assert/strict'
import { weapons } from '../src/catalog.ts'
import { weaponTrait } from '../src/forge.ts'
import { claimChapter, freshGame, parseGameBackup, startForge, strikeGame } from '../src/save.ts'
import {
  armDailyFire, dailyComplete, dailySchedule, dailyShareText, dailyTitle, dailyTotal, ensureDaily,
  nextDailyBout, rewindDailyStrike, strikeDaily, todayKey,
} from '../src/daily.ts'

function start(date: string) {
  const game = freshGame()
  assert.ok(ensureDaily(game, date))
  return game
}

test('每日菜单依本地自然日切换，三种剑格与十八锤随机序列可复现', () => {
  assert.equal(todayKey(new Date(2026,11,8,23,59)), '2026-12-08')
  assert.equal(todayKey(new Date(2026,11,9,0,0)), '2026-12-09')
  const date = '2026-12-08'
  const first = start(date), second = start(date)
  const menu = dailySchedule(date)
  assert.deepEqual(menu, dailySchedule(date))
  assert.equal(new Set(menu.weapons.map(id => weaponTrait(id).name)).size, 3)
  assert.notDeepEqual(menu, dailySchedule('2026-12-09'))
  for (let bout = 0; bout < 3; bout++) {
    for (let i = 0; i < 6; i++) {
      if (i === 3) {
        assert.ok(armDailyFire(first, 'quench'))
        assert.ok(armDailyFire(second, 'quench'))
      }
      assert.deepEqual(strikeDaily(first), strikeDaily(second))
    }
    assert.deepEqual(first.daily!.bouts[bout], second.daily!.bouts[bout])
    assert.equal(first.daily!.bouts[bout].fireStrike, 4)
    assert.equal(first.daily!.bouts[bout].fireKind, 'quench')
    assert.equal(nextDailyBout(first), bout < 2)
    assert.equal(nextDailyBout(second), bout < 2)
  }
  assert.ok(dailyComplete(first.daily!))
  const share = dailyShareText(first.daily!)
  assert.ok(menu.weapons.every(id => !share.includes(weapons[id].name)))
  const rows = share.split('\n').slice(2)
  assert.equal(rows.length, 3)
  rows.forEach(row => assert.match(row, /^(⬜|🟩|🟦|🟧|⚡|☀️){6}$/u))
  assert.equal(ensureDaily(first, date), false)
  assert.ok(ensureDaily(first, '2026-12-09'))
  assert.equal(first.daily!.activeBout, 0)
  assert.equal(dailyTotal(first.daily!), 0)
  assert.equal(first.lastDailyRewardDate, date)
})

test('试炼回风重敲消耗新的 attempt，撤掉已用炉火的锤印，读档续打保持同一随机流', () => {
  const game = start('2026-12-08')
  const daily = game.daily!, bout = daily.bouts[0]
  assert.equal(daily.hammer, 'echo')
  strikeDaily(game)
  assert.ok(armDailyFire(game, 'surge'))
  strikeDaily(game)
  assert.equal(bout.fireStrike, 2)
  assert.ok(rewindDailyStrike(game))
  assert.equal(bout.sword.strikes.length, 1)
  assert.equal(bout.attempts, 2)
  assert.equal(bout.fireStrike, null)
  assert.equal(bout.fireKind, null)
  assert.equal(armDailyFire(game, 'surge'), false)

  const restored = parseGameBackup(JSON.stringify(game))
  assert.deepEqual(restored.daily, daily)
  const replay = start(daily.dateKey)
  strikeDaily(replay)
  const refundedAttempt = strikeDaily(replay)
  const replacement = strikeDaily(game)
  assert.notDeepEqual(replacement, refundedAttempt)
  assert.deepEqual(strikeDaily(restored), replacement)
  assert.equal(restored.daily!.bouts[0].attempts, 3)
  assert.equal(rewindDailyStrike(restored), false)
  assert.equal(nextDailyBout(restored), false)

  const invalid = structuredClone(restored)
  invalid.daily!.bouts[0].attempts--
  assert.throws(() => parseGameBackup(JSON.stringify(invalid)))
})

test('三炉独立于进行中的主线，末锤按总分一次入账 5 或 8 币', () => {
  for (const [date, reward] of [['2026-12-03',5], ['2026-12-01',8]] as const) {
    const game = freshGame()
    claimChapter(game, 0)
    startForge(game, 'qinghe')
    strikeGame(game, () => .05)
    const before = structuredClone(game)
    ensureDaily(game, date)
    for (let n = 0; n < 3; n++) {
      for (let i = 0; i < 6; i++) {
        assert.equal(game.coins, before.coins)
        if (n === 2 && i === 5) {
          const paid = structuredClone(game)
          paid.lastDailyRewardDate = date
          strikeDaily(paid)
          assert.equal(paid.coins, before.coins)
          assert.equal(paid.daily!.rewardCoins, 0)
        }
        strikeDaily(game)
      }
      if (n < 2) assert.ok(nextDailyBout(game))
    }
    assert.equal(game.coins, before.coins + reward)
    assert.equal(game.daily!.rewardCoins, reward)
    assert.equal(dailyTotal(game.daily!) >= 240, reward === 8)
    assert.equal(game.lastDailyRewardDate, date)
    assert.deepEqual(game.current, before.current)
    assert.equal(game.selected, before.selected)
    assert.deepEqual(game.records, before.records)
    assert.deepEqual(game.commissions, before.commissions)
    assert.deepEqual(game.unlockedHammers, before.unlockedHammers)
    assert.deepEqual(game.lastMilestoneBounty, before.lastMilestoneBounty)
    const saved = parseGameBackup(JSON.stringify(game))
    assert.throws(() => strikeDaily(saved), /锻造已完成/)
    assert.equal(saved.coins, before.coins + reward)
    assert.equal(ensureDaily(saved, date), false)
  }
  assert.deepEqual([209,210,269,270,329,330,465].map(dailyTitle),
    ['百炼初成','名匠出山','名匠出山','炉火宗师','炉火宗师','天工开物','天工开物'])
})
