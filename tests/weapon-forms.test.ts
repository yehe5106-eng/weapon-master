import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import { chapters, weaponForm, weapons } from '../src/catalog.ts'
import { rating } from '../src/forge.ts'

test('首章十剑在 70、130 换形，绝锋与神兵沿用名器原画', () => {
  const boundaries = [
    [69, 'base', '精锋'], [70, 'mingqi', '名器'],
    [89, 'mingqi', '名器'], [90, 'mingqi', '绝锋'],
    [109, 'mingqi', '绝锋'], [110, 'mingqi', '神兵'],
    [129, 'mingqi', '神兵'], [130, 'tianzhu', '天铸'],
  ] as const
  for (const [i, id] of chapters[0].ids.entries()) {
    const weapon = weapons[id]
    assert.ok('art' in weapon)
    for (const [score, expected, rank] of boundaries) {
      assert.equal(weaponForm(id, score), expected)
      assert.equal(rating(score), rank)
    }
    for (const form of ['base', 'mingqi', 'tianzhu'] as const) {
      const url = new URL(weapon.art[form].url)
      const prefix = String(i + 1).padStart(2, '0')
      assert.equal(url.pathname.split('/').at(-1), prefix + '-' + id + (form === 'base' ? '' : '-' + form) + '.png')
      assert.ok(existsSync(url))
    }
    assert.equal(weaponForm(id, 0), 'base')
    assert.equal(weaponForm(id, 155), 'tianzhu')
  }
  for (const chapter of chapters.slice(1)) {
    for (const id of chapter.ids) assert.equal(weaponForm(id, 155), 'base')
  }
})
