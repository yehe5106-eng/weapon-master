import assert from 'node:assert/strict'
import test from 'node:test'
import { archiveCurrentSave, deleteArchive, grantCoins, listArchives, restoreArchive, verifyCoinPassword } from '../src/admin-vault.ts'
import { claimChapter, loadGame, saveChange, startForge } from '../src/save.ts'

function testStorage() {
  const locks = { request: (_key: string, operation: () => unknown) => Promise.resolve().then(operation) }
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { locks } })

  const memory = new Map<string, string>()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => memory.set(key, value),
      removeItem: (key: string) => memory.delete(key),
    },
  })
  return memory
}

test('双层验证添加铸币：未确认或密码错误均拒绝，确认且密码 192837 时原子入账', async () => {
  testStorage()
  const initial = await loadGame()
  assert.equal(initial.coins, 20)
  assert.equal(verifyCoinPassword('192837'), true)
  assert.equal(verifyCoinPassword('192838'), false)
  assert.equal(verifyCoinPassword(''), false)

  const unconfirmed = await grantCoins(initial.revision, 50, false, '192837')
  assert.deepEqual(unconfirmed, { ok: false, reason: 'unconfirmed' })

  const wrongPass = await grantCoins(initial.revision, 50, true, '123456')
  assert.deepEqual(wrongPass, { ok: false, reason: 'wrong_password' })

  const invalidAmount = await grantCoins(initial.revision, 0, true, '192837')
  assert.deepEqual(invalidAmount, { ok: false, reason: 'invalid_amount' })
  assert.equal((await loadGame()).coins, 20)

  const ok = await grantCoins(initial.revision, 100, true, '192837')
  assert.equal(ok.ok, true)
  if (ok.ok) {
    assert.equal(ok.added, 100)
    assert.equal(ok.game.coins, 120)
    assert.equal(ok.game.revision, initial.revision + 1)
  }
  assert.equal((await loadGame()).coins, 120)
})

test('归档库支持快照归档、返回历史存档与删除归档', async () => {
  testStorage()
  let game = await loadGame()
  await saveChange(game.revision, draft => claimChapter(draft, 0))
  const snapshot = await archiveCurrentSave('初章留档')
  assert.equal(snapshot.coins, 20)
  assert.equal(listArchives().length, 1)

  game = await loadGame()
  await saveChange(game.revision, draft => startForge(draft, 'qinghe'))
  assert.equal((await loadGame()).coins, 19)

  const beforeRestore = await loadGame()
  const restored = await restoreArchive(snapshot.id, beforeRestore.revision)
  assert.equal(restored.applied, true)
  assert.equal(restored.game.coins, 20)
  assert.equal(restored.game.current, null)
  assert.equal((await loadGame()).coins, 20)

  assert.equal(deleteArchive(snapshot.id), true)
  assert.equal(listArchives().length, 0)
})
