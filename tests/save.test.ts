import assert from 'node:assert/strict'
import test from 'node:test'
import { ensureDaily, strikeDaily } from '../src/daily.ts'
import { fulfillCommission } from '../src/commissions.ts'
import { newSword } from '../src/forge.ts'
import { freshMinigames, settleMatch } from '../src/minigames/wages.ts'
import { chapters, weaponIds } from '../src/catalog.ts'
import { armFire, equipHammer, rewindStrike, canClaim, claimChapter, collectionState, designateKeeper, exportGame, forgedCount, freshGame, importGame, loadGame, parseGameBackup, saveChange, stageOf, startForge, strikeGame } from '../src/save.ts'

function claimedGame() {
  const game = freshGame()
  assert.ok(claimChapter(game, 0))
  return game
}

function testStorage() {
  const locks = { request: (_key: string, operation: () => unknown) => Promise.resolve().then(operation) }
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { locks } })

  const memory = new Map<string, string>()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => memory.set(key, value),
    },
  })
  return memory
}

test('领取、续打、末锤刷新和低分重铸', async () => {
  testStorage()
  assert.deepEqual(await loadGame(), freshGame())
  await saveChange(0, game => claimChapter(game, 0))
  await saveChange(1, game => startForge(game, 'yangui'))
  await saveChange(2, game => { strikeGame(game, () => .999) })
  const recovered = await loadGame()
  assert.equal(recovered.coins, 19)
  assert.equal(recovered.selected, 'yangui')
  assert.equal(recovered.current!.cap, 6)
  assert.equal(recovered.current!.score, 60)
  assert.equal(stageOf(recovered), 'forging')

  const stale = await saveChange(2, game => { strikeGame(game) })
  assert.equal(stale.applied, false)
  assert.deepEqual(stale.game, recovered)
  for (let rev=3; rev<8; rev++) await saveChange(rev, game => { strikeGame(game, () => .999) })
  const first = await loadGame()
  assert.equal(stageOf(first), 'finished')
  assert.equal(first.coins, 32)
  assert.equal(first.records.yangui!.count, 1)
  assert.deepEqual(first.records.yangui!.best.strikes.map(s => s.gain), [60,67,28,0,0,0])
  await assert.rejects(saveChange(8, game => { strikeGame(game) }))
  assert.deepEqual(await loadGame(), first)
  await saveChange(8, game => startForge(game, game.selected))
  for (let rev=9; rev<15; rev++) await saveChange(rev, game => { strikeGame(game, () => 0) })
  const second = (await loadGame()).records.yangui!
  assert.equal((await loadGame()).coins, 34)
  assert.equal(second.count, 2)
  assert.equal(second.last.score, 33)
  assert.deepEqual(second.best, first.records.yangui!.best)
})

test('四章各十款，40 个 ID 唯一且与兵器总表一致', () => {
  assert.deepEqual(chapters.map(chapter => chapter.ids.length), [10, 10, 10, 10])
  const ids = chapters.flatMap(chapter => chapter.ids)
  assert.equal(new Set(ids).size, 40)
  assert.deepEqual([...ids].sort(), [...weaponIds].sort())
})

test('按首铸领取四章：拒绝跨章、重复领取及提前选镇坊剑，刷新不改变进度', async () => {
  testStorage()
  let game = await loadGame()
  for (const [i, chapter] of chapters.entries()) {
    const id = chapter.ids[0]
    assert.equal(game.claimedChapters, i)
    assert.equal(collectionState(game, i, id), '可领取')
    assert.equal(claimChapter(game, i + 1), false)
    const claimed = await saveChange(game.revision, g => claimChapter(g, i))
    assert.equal(claimed.applied, true)
    game = await loadGame()
    assert.equal(game.claimedChapters, i + 1)
    assert.equal(collectionState(game, i, id), '已领取待铸')
    const duplicate = await saveChange(game.revision, g => claimChapter(g, i))
    assert.equal(duplicate.applied, false)
    assert.deepEqual(await loadGame(), game)
    for (const [j, weapon] of chapter.ids.entries()) {
      if (i < 3) {
        assert.equal(collectionState(game, i + 1, chapters[i + 1].ids[0]), '待解锁')
        assert.equal(canClaim(game, i + 1), false)
      }
      assert.equal(designateKeeper(game, weapon), false)
      await saveChange(game.revision, g => {
        g.selected = weapon; g.current = newSword()
        for (let i=0; i<6; i++) strikeGame(g, () => 0)
      })
      game = await loadGame()
      assert.equal(forgedCount(game), i * 10 + j + 1)
      assert.equal(collectionState(game, i, weapon), '已铸成')
    }
    await saveChange(game.revision, g => {
      g.current = newSword()
      for (let i=0; i<6; i++) strikeGame(g, () => 0.9)
    })
    game = await loadGame()
    assert.equal(forgedCount(game), (i + 1) * 10)
    assert.equal(game.claimedChapters, i + 1)
    assert.equal(game.records[game.selected]!.count, 2)
  }
  await saveChange(game.revision, g => designateKeeper(g, 'wuzi'))
  assert.equal((await loadGame()).keeper, 'wuzi')
  await saveChange((await loadGame()).revision, g => {
    g.selected = 'bailu'; g.current = newSword()
    for (let i=0; i<6; i++) strikeGame(g, () => 0)
  })
  assert.equal(forgedCount(await loadGame()), 40)
  assert.equal((await loadGame()).keeper, 'wuzi')
})

const key = 'weapon-master.forge.v1'
test('v7 存档保留旧剑和进行中的试炼，炉薪与余额按同一修订写入且可导入恢复', async () => {
  const memory = testStorage()
  const game = claimedGame()
  startForge(game, 'qinghe')
  for (let n = 0; n < 6; n++) strikeGame(game, () => .999)
  ensureDaily(game, '2026-12-08')
  strikeDaily(game)
  const {minigames, ...old} = game
  memory.set(key, JSON.stringify({...old, version: 7, revision: 5}))
  const migrated = await loadGame()
  assert.deepEqual(migrated, {...old, version: 8, revision: 5, minigames: freshMinigames()})
  assert.deepEqual(JSON.parse(memory.get(key)!), migrated)

  const settle = () => saveChange(5, draft => { settleMatch(draft, 1, 500, 3) })
  const commits = await Promise.all([settle(), settle()])
  assert.equal(commits.filter(commit => commit.applied).length, 1)
  const saved = await loadGame()
  assert.equal(saved.coins, old.coins + 3)
  assert.equal(saved.minigames.rewardedRuns, 1)
  assert.equal(saved.minigames.rewardedCoins, 3)
  assert.deepEqual(saved.minigames.threeStarStages, [1])
  assert.deepEqual(parseGameBackup(await exportGame()), saved)
  assert.throws(() => parseGameBackup(JSON.stringify({...saved, minigames: {...saved.minigames, rewardedRuns: 8}})), /存档/)
})

test('首次读取即落盘，空余额与旧局在升级后均可恢复', async () => {
  const memory = testStorage()
  const first = await loadGame()
  assert.equal(first.coins, 20)
  assert.deepEqual(JSON.parse(memory.get(key)!), first)
  const { coins, welcomeCoinsGranted, embers, currentSettled, lastMilestoneBounty, commissions, ...old } = first
  const sword = newSword()
  const record = { score: 39, strikes: oldSword([19, 20], 2).strikes }
  const records = { qinghe: { last: record, best: record, count: 3 } }
  memory.set(key, JSON.stringify({ ...old, version: 3, revision: 9, claimedChapters: 1, current: sword, records }))
  const migrated = await loadGame()
  assert.equal(migrated.welcomeCoinsGranted, true)
  assert.equal(migrated.version, 8)
  assert.equal(migrated.coins, 22)
  assert.equal(migrated.commissions.length, 3)
  assert.deepEqual(migrated.records, records)
  assert.deepEqual(migrated.current, sword)
  assert.deepEqual(JSON.parse(memory.get(key)!), migrated)
  memory.set(key, JSON.stringify({ ...migrated, coins: 0 }))
  assert.equal((await loadGame()).coins, 0)
  assert.equal((await loadGame()).coins, 0)
})
test('最后一币只开一局，拒绝重复上砧或跨剑覆盖，六锤免费', async () => {
  const memory = testStorage()
  memory.set(key, JSON.stringify({ ...claimedGame(), coins: 1 }))
  const start = (revision: number) => saveChange(revision, g => startForge(g, 'qinghe'))
  const requests = await Promise.all([start(0), start(0)])
  assert.equal(requests.filter(r => r.applied).length, 1)
  assert.equal((await loadGame()).coins, 0)
  assert.equal((await start(1)).applied, false)
  for (let rev = 1; rev <= 6; rev++) await saveChange(rev, g => { strikeGame(g, () => 0) })
  const finished = await loadGame()
  assert.equal(stageOf(finished), 'finished')
  assert.equal(finished.records.qinghe!.last.strikes.length, 6)
  assert.equal(finished.coins, 2)
  assert.ok((await start(finished.revision)).applied)
  assert.equal((await loadGame()).coins, 1)
  const paid = claimedGame()
  assert.ok(startForge(paid, 'qinghe'))
  assert.equal(startForge(paid, 'bailu'), false)
  assert.equal(paid.selected, 'qinghe')
  assert.equal(paid.coins, 19)
})
test('开局落盘失败保留余额和选剑状态', async () => {
  const memory = testStorage()
  const saved = claimedGame()
  memory.set(key, JSON.stringify(saved))
  localStorage.setItem = () => { throw new Error('写入失败') }
  await assert.rejects(saveChange(0, g => startForge(g, 'qinghe')), /写入失败/)
  assert.deepEqual(await loadGame(), saved)
})

function oldSword(gains: number[], cap: number) {
  let score = 0
  const strikes = gains.map(gain => ({gain, total: score += gain, perfect: true}))
  return { cap, strikes, score, pool: Array.from({length:16},(_,i)=>5+i).filter(v=>!gains.includes(v)) }
}
test('旧剑架、成品和未打满六锤的在制剑可续用，第六锤保存混合记录', async () => {
  const memory = testStorage()
  const item = oldSword([19,20],2)
  const archive = {score:item.score, strikes:item.strikes}
  const old = {version:1,revision:31,claimed:true,selected:'tongqian',current:oldSword([8],2),
    records:{yangui:{count:8,last:archive,best:archive}}}
  memory.set(key,JSON.stringify(old))
  const migrated = await loadGame()
  assert.equal(migrated.version,8)
  assert.equal(migrated.coins,22)
  assert.equal(migrated.commissions.length,3)
  assert.equal(migrated.selected,old.selected)
  assert.equal(migrated.revision,old.revision)
  assert.equal(migrated.claimedChapters,1)
  assert.equal(migrated.current!.cap,6)
  assert.deepEqual(migrated.current!.strikes,old.current.strikes)
  assert.deepEqual(migrated.records,old.records)
  for(let rev=31;rev<36;rev++) await saveChange(rev,g=>{strikeGame(g,()=>0)})
  const finished=await loadGame()
  assert.equal(finished.current!.score,33)
  assert.equal(finished.records.tongqian!.count,1)
  assert.deepEqual(finished.records.tongqian!.last.strikes,finished.current!.strikes)
  assert.deepEqual(finished.records.yangui,old.records.yangui)
  assert.equal(JSON.parse(memory.get(key)!).version,8)
  memory.set(key,JSON.stringify({...old,claimed:false,current:null,records:{}}))
  assert.equal(stageOf(await loadGame()),'waiting')
})
test('已超过六锤的旧在制剑仅收录一次，原已完成的短局保持原分和锤数', async () => {
  const memory=testStorage()
  const current=oldSword([5,6,7,8,9,10,11],10)
  const old={...freshGame(),version:2,claimedChapters:1,current}
  memory.set(key,JSON.stringify(old))
  for(let i=0;i<2;i++){
    const game=await loadGame()
    assert.equal(stageOf(game),'finished')
    assert.equal(game.records.qinghe!.count,1)
    assert.equal(game.records.qinghe!.last.score,current.score)
    assert.equal(game.version,8)
    assert.equal(game.coins,22)
    assert.equal(game.currentSettled,false)
    assert.equal(game.commissions.length,3)
    assert.deepEqual(game.records.qinghe!.last.strikes,current.strikes)
  }
  await saveChange(0,g=>{g.current=newSword()})
  assert.equal((await loadGame()).records.qinghe!.count,1)
  const short=oldSword([20,19],2), item={score:39,strikes:short.strikes}
  memory.set(key,JSON.stringify({...old,current:short,records:{qinghe:{best:item,last:item,count:4}}}))
  const game=await loadGame()
  assert.equal(stageOf(game),'finished')
  assert.equal(game.current!.cap,2)
  assert.equal(game.records.qinghe!.count,4)
})
test('拒绝档位、实计分或累计分不一致的存档', async () => {
  const memory=testStorage()
  for (const invalid of [{kind:'平锤',rolled:60,gain:60,total:60},{kind:'天火锤',rolled:60,gain:0,total:0},{kind:'天火锤',rolled:60,gain:60,total:59}]) {
    memory.set(key,JSON.stringify({...claimedGame(),current:{...newSword(),score:invalid.total,strikes:[invalid]}}))
    await assert.rejects(loadGame(),/存档/)
  }
})

test('导出和导入保留铸币、成品和未完成的锻造，并沿用目标存档修订号', async () => {
  const sourceStorage = testStorage()
  const source = freshGame()
  claimChapter(source, 0)
  startForge(source, 'yangui')
  for (let i = 0; i < 6; i++) strikeGame(source, () => 0.999)
  startForge(source, 'bailu')
  strikeGame(source, () => 0)
  source.coins = 0
  source.revision = 41
  sourceStorage.set(key, JSON.stringify(source))
  const backup = await exportGame()
  assert.deepEqual(parseGameBackup(backup), source)
  assert.equal(sourceStorage.get(key), JSON.stringify(source))

  testStorage()
  await saveChange(0, game => claimChapter(game, 0))
  const imported = await importGame(1, backup)
  assert.deepEqual(imported, { game: { ...source, revision: 2 }, applied: true })
  assert.deepEqual(await loadGame(), imported.game)
  const resumed = await saveChange(2, game => { strikeGame(game, () => 0) })
  assert.equal(resumed.applied, true)
  assert.equal(resumed.game.current!.strikes.length, 2)
})

test('私人版备份只在首次读取时初始化，以本机修订号继续锻造', async () => {
  const memory = testStorage()
  const source = freshGame()
  claimChapter(source, 0)
  startForge(source, 'bailu')
  strikeGame(source, () => 0)
  source.revision = 22
  const backup = JSON.stringify(source)
  const initial = { ...source, revision: 0 }
  const [first, second] = await Promise.all([loadGame(backup), loadGame(JSON.stringify(freshGame()))])
  assert.deepEqual(first, initial)
  assert.deepEqual(second, initial)
  assert.deepEqual(JSON.parse(memory.get(key)!), initial)

  const resumed = await saveChange(0, game => { strikeGame(game, () => 0) })
  assert.equal(resumed.applied, true)
  assert.equal(resumed.game.current!.strikes.length, 2)
  assert.deepEqual(await loadGame(backup), resumed.game)
})

test('未启用私人版备份时照常新建存档，已存在的初始存档也不会被覆盖', async () => {
  const memory = testStorage()
  await assert.rejects(loadGame('invalid backup'), /存档备份/)
  assert.equal(memory.has(key), false)
  const existing = await loadGame()
  const backup = JSON.stringify({ ...claimedGame(), coins: 3 })
  assert.deepEqual(await loadGame(backup), existing)
  assert.equal(memory.get(key), JSON.stringify(existing))
})

test('旧版备份升级并移除锤击、成品和存档中的未知字段', async () => {
  const memory = testStorage()
  const sword = oldSword([8], 2)
  const displayPayload = '<img src=x onerror=alert(1)>'
  const strikes = [{ ...sword.strikes[0], rolled: displayPayload }]
  const item = { score: 11, strikes: oldSword([5, 6], 2).strikes.map(strike => ({ ...strike, rolled: displayPayload })), label: displayPayload }
  const backup = JSON.stringify({
    version: 1, revision: 35, claimed: true, selected: 'tongqian', label: displayPayload,
    current: { ...sword, strikes }, records: { yangui: { count: 1, last: item, best: item, label: displayPayload } },
  })
  const preview = parseGameBackup(backup)
  assert.equal(memory.has(key), false)
  assert.equal(preview.version, 8)
  assert.equal(preview.coins, 22)
  assert.deepEqual(preview.current, { ...newSword(), score: 8, strikes: sword.strikes })
  assert.deepEqual(preview.records.yangui!.last, { score: 11, strikes: oldSword([5, 6], 2).strikes })
  const imported = await importGame(0, backup)
  // Each independent v1 import draws its first three commissions.
  const { commissions: importedPosts, ...progress } = imported.game
  const { commissions: previewPosts, ...expectedProgress } = preview
  assert.deepEqual(progress, { ...expectedProgress, revision: 1 })
  assert.equal(previewPosts.length, 3)
  assert.equal(importedPosts.length, 3)
  assert.equal((await exportGame()).includes(displayPayload), false)
})

test('无效或并发覆盖的备份不会改写存档，写入失败可重试', async () => {
  const memory = testStorage()
  const saved = { ...claimedGame(), revision: 12 }
  const savedText = JSON.stringify(saved)
  memory.set(key, savedText)

  const foreignKey = Object.fromEntries([['__proto__', { count: 1 }]])
  const historicSword = oldSword([20, 19], 2)
  const historicItem = { score: historicSword.score, strikes: historicSword.strikes }
  for (const invalid of [
    'broken json',
    JSON.stringify({ ...saved, version: 9 }),
    JSON.stringify({ ...saved, records: foreignKey }),
    JSON.stringify({ ...saved, selected: 'constructor' }),
    JSON.stringify({ ...saved, current: { cap: 6, score: 5, strikes: [{ kind: '<img>', rolled: 5, gain: 5, total: 5 }] } }),
    JSON.stringify({ ...saved, version: 2, current: oldSword([5, 6, 7, 8, 9, 10, 11], 8),
      records: { qinghe: { count: Number.MAX_SAFE_INTEGER, last: historicItem, best: historicItem } } }),
  ]) {
    await assert.rejects(importGame(12, invalid), /存档备份/)
    assert.equal(memory.get(key), savedText)
  }

  const backup = JSON.stringify(freshGame())
  const setItem = localStorage.setItem
  localStorage.setItem = () => { throw new Error('写入失败') }
  await assert.rejects(importGame(12, backup), /写入失败/)
  assert.equal(memory.get(key), savedText)
  localStorage.setItem = setItem

  const [first, second] = await Promise.all([importGame(12, backup), importGame(12, savedText)])
  assert.equal(first.applied, true)
  assert.deepEqual(second, { game: first.game, applied: false })
  assert.deepEqual(await loadGame(), { ...freshGame(), revision: 13 })
})

test('v5 迁移保留铸币、求剑帖、余烬和历史锤录，只初始化本炉策略', async () => {
  const memory = testStorage()
  const { unlockedHammers, equippedHammer, ...previous } = claimedGame()
  const strikes = Array.from({ length: 6 }, (_, i) => ({ kind: '平锤', rolled: 4, gain: 4, total: 4 * (i + 1) }))
  const item = { strikes, score: 24 }
  const old = { ...previous, version: 5, revision: 16, coins: 7, embers: 2, currentSettled: true,
    current: { cap: 6, ...item }, records: { qinghe: { last: item, best: item, count: 1 } },
    lastMilestoneBounty: { coins: 2, labels: ['首铸开谱'] } }
  memory.set(key, JSON.stringify(old))
  const saved = await loadGame()
  assert.deepEqual(saved, {
    ...old, version: 8, equippedHammer: 'iron', unlockedHammers: ['iron'],
    current: { ...newSword(), ...old.current },
  })
  assert.deepEqual(JSON.parse(memory.get(key)!), saved)
  assert.deepEqual(await loadGame(), saved)
})

test('锻锤按市价永久解锁，已解锁免费切换，开炉以后固定本炉锤', () => {
  const game = claimedGame()
  assert.equal(equipHammer(game, 'echo'), false)
  game.coins = 82
  for (const [id, balance] of [['heavy', 64], ['thunder', 36], ['echo', 0]] as const) {
    assert.ok(equipHammer(game, id))
    assert.equal(game.coins, balance)
    assert.equal(game.equippedHammer, id)
    assert.equal(equipHammer(game, id), false)
  }
  assert.deepEqual(game.unlockedHammers, ['iron', 'heavy', 'thunder', 'echo'])
  assert.ok(equipHammer(game, 'heavy'))
  assert.equal(game.coins, 0)
  game.coins = 1
  assert.ok(startForge(game, 'qinghe'))
  assert.equal(equipHammer(game, 'iron'), false)
  assert.equal(game.current!.hammer, 'heavy')
  for (let i = 0; i < 6; i++) strikeGame(game, () => 0)
  assert.ok(equipHammer(game, 'iron'))
  assert.equal(game.current!.hammer, 'heavy')
  assert.deepEqual(parseGameBackup(JSON.stringify(game)), game)
})

test('炉火可预选、切换和取消；回风每炉只撤一锤，已用炉火不返还', () => {
  const game = claimedGame()
  game.coins = 50
  assert.ok(equipHammer(game, 'echo'))
  assert.ok(startForge(game, 'qinghe'))
  const sword = game.current!
  assert.equal(armFire(game, 'surge'), false)
  assert.equal(rewindStrike(game), false)
  const first = strikeGame(game, () => .8)
  assert.ok(armFire(game, 'surge'))
  assert.ok(armFire(game, 'surge'))
  assert.equal(sword.armedFire, null)
  assert.ok(armFire(game, 'surge'))
  assert.ok(armFire(game, null))
  assert.ok(armFire(game, 'surge'))
  assert.ok(armFire(game, 'quench'))
  assert.equal(parseGameBackup(JSON.stringify(game)).current!.armedFire, 'quench')
  const second = strikeGame(game, () => 0)
  assert.equal(second.kind, '重锤')
  assert.equal(second.bonus, 3)
  assert.equal(sword.armedFire, null)
  assert.ok(sword.fireUsed)
  assert.ok(rewindStrike(game))
  assert.deepEqual(sword.strikes, [first])
  assert.equal(sword.score, first.total)
  assert.equal(rewindStrike(game), false)
  assert.equal(armFire(game, 'surge'), false)
  assert.deepEqual(parseGameBackup(JSON.stringify(game)), game)
  for (let i = 1; i < 6; i++) strikeGame(game, () => 0)

  assert.ok(startForge(game, 'qinghe'))
  strikeGame(game, () => 0)
  assert.ok(armFire(game, 'quench'))
  assert.ok(rewindStrike(game))
  assert.equal(game.current!.score, 0)
  assert.equal(game.current!.armedFire, null)
  assert.equal(game.current!.fireUsed, false)

  for (let i = 0; i < 6; i++) strikeGame(game, () => 0)
  assert.ok(startForge(game, 'qinghe'))
  for (let i = 0; i < 5; i++) strikeGame(game, () => 0)
  assert.ok(rewindStrike(game))
  assert.equal(game.current!.strikes.length, 4)
  strikeGame(game, () => 0)
  strikeGame(game, () => 0)
  assert.ok(startForge(game, 'qinghe'))
  for (let i = 0; i < 6; i++) strikeGame(game, () => 0)
  assert.equal(game.current!.rewindUsed, false)
  assert.equal(rewindStrike(game), false)
  assert.equal(armFire(game, 'surge'), false)
})

test('v6、v7 的旧中正+2锤录按原分读入，同一炉的下一锤使用中正+3', () => {
  const game = claimedGame()
  startForge(game, 'qinghe')
  const oldStrike = { kind: '平锤', rolled: 2, bonus: 2, notes: ['中正+2'], gain: 4, total: 4 }
  const current = { ...game.current, score: 4, strikes: [oldStrike] }
  for (const version of [6, 7]) {
    const resumed = parseGameBackup(JSON.stringify({ ...game, version, current }))
    assert.deepEqual(resumed.current!.strikes, [oldStrike])
    const next = strikeGame(resumed, () => 0)
    assert.deepEqual(next.notes, ['中正+3'])
    assert.equal(next.total, 9)
    assert.deepEqual(parseGameBackup(JSON.stringify(resumed)), resumed)
  }
})

test('带加成、过热与封顶的锤录可导出、导入并恢复', async () => {
  const memory = testStorage()
  const game = claimedGame()
  startForge(game, 'qinghe')
  strikeGame(game, () => 0)
  armFire(game, 'surge')
  const cooled = strikeGame(game, () => 0)
  assert.equal(cooled.bonus, -1)
  assert.ok(cooled.notes?.includes('过热-4'))
  assert.ok(cooled.notes?.includes('中正+3'))
  for (let i = 2; i < 6; i++) strikeGame(game, () => .999)
  assert.equal(game.current!.score, 155)
  memory.set(key, JSON.stringify(game))
  const backup = await exportGame()
  testStorage()
  const imported = await importGame(0, backup)
  assert.ok(imported.applied)
  assert.deepEqual(await loadGame(), { ...game, revision: 1 })
  for (const change of [{notes: ['未知锤录']}, {bonus: -3}, {bonus: 16}]) {
    const invalid = JSON.parse(backup)
    Object.assign(invalid.current.strikes[1], change)
    assert.throws(() => parseGameBackup(JSON.stringify(invalid)), /存档/)
  }
})


test('v6 保留锻锤、铸币和进行中的炉火，旧最佳纪录保留原始锤录', async () => {
  const memory = testStorage()
  const game = claimedGame()
  equipHammer(game, 'heavy')
  startForge(game, 'bailu')
  for (let i = 0; i < 6; i++) strikeGame(game, () => .999)
  startForge(game, 'bailu')
  strikeGame(game, () => 0)
  armFire(game, 'quench')
  const { chronicles, daily, lastDailyRewardDate, lastChronicle, ...progress } = game
  const { score, strikes } = game.records.bailu!.best
  const oldRecord = { score, strikes }
  const old = { ...progress, version: 6, records: { bailu: { count: 4, best: oldRecord, last: oldRecord } } }
  memory.set(key, JSON.stringify(old))
  const migrated = await loadGame()
  assert.deepEqual(migrated, { ...old, version: 8, chronicles: {}, daily: null, lastDailyRewardDate: null, lastChronicle: null })
  assert.deepEqual(await loadGame(), migrated)
  for (let i = 1; i < 6; i++) strikeGame(migrated, () => 0)
  const record = migrated.records.bailu!
  assert.equal(record.last.hammer, 'heavy')
  assert.equal(record.last.forgeNumber, 5)
  assert.deepEqual(record.best, oldRecord)
  assert.deepEqual(parseGameBackup(JSON.stringify(migrated)), migrated)
})

test('全部四十款各有三封飞鸽回信，落盘增量小于 4 KB，试炼与自定义原文可完整导入导出', async t => {
  const memory = testStorage()
  const game = freshGame()
  for (const [chapterIndex, chapter] of chapters.entries()) {
    assert.ok(claimChapter(game, chapterIndex))
    for (const id of chapter.ids) {
      for (let round = 0; round < 3; round++) {
        assert.ok(startForge(game, id))
        for (let i = 0; i < 6; i++) strikeGame(game, () => .999)
        assert.ok(fulfillCommission(game, game.commissions[2].id))
      }
      assert.equal(game.chronicles[id]!.length, 3)
      assert.equal(game.records[id]!.best.forgeNumber, 1)
      assert.equal(game.records[id]!.last.forgeNumber, 3)
    }
  }
  ensureDaily(game, '2026-12-08')
  strikeDaily(game)
  await importGame(0, JSON.stringify(game))
  const backup = await exportGame()
  assert.equal(backup, memory.get(key))
  const raw = JSON.parse(backup)
  const baseline = JSON.stringify({ ...raw, chronicles: {}, lastChronicle: null })
  const bytes = Buffer.byteLength(backup) - Buffer.byteLength(baseline)
  assert.ok(bytes < 4096, '飞鸽剑闻增量 ' + bytes + ' 字节')
  t.diagnostic('四十款各三封回信与本炉回执的 UTF-8 增量 ' + bytes + ' 字节')
  testStorage()
  const imported = await importGame(0, backup)
  assert.deepEqual(await loadGame(), { ...game, revision: 1 })
  const custom = imported.game.chronicles.qinghe![0]
  custom.text = '旧剑主人留下的手书：「桂花依旧」。'
  await importGame(1, JSON.stringify(imported.game))
  assert.deepEqual(parseGameBackup(await exportGame()).chronicles.qinghe![0], custom)
})
