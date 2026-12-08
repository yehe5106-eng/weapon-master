import assert from 'node:assert/strict'
import test from 'node:test'
import { weaponIds } from '../src/catalog.ts'
import { freshGame } from '../src/save.ts'
import { companionFor, matchBonus } from '../src/minigames/companion.ts'

test('伴炉只取已铸剑的历史最高武力，四十锋分别对应六种被动', () => {
  const game = freshGame()
  assert.equal(companionFor(game, null), null)
  assert.equal(companionFor(game, 'qinghe'), null)
  const traits = new Set<string>()
  for (const id of weaponIds) {
    for (const [best, tier] of [[69,0],[70,1],[129,1],[130,2]] as const) {
      game.records[id] = {count:2, last:{score:45,strikes:[]}, best:{score:best,strikes:[]}}
      const sword = companionFor(game, id)!
      assert.equal(sword.id, id)
      assert.equal(sword.tier, tier)
      traits.add(sword.trait)
    }
  }
  assert.deepEqual([...traits].sort(), Object.keys(matchBonus).sort())
})
