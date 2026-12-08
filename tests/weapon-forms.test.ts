import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import { chapters, weaponDescription, weaponForm, weaponFormLabel, weaponIds, weapons } from '../src/catalog.ts'
import { rating } from '../src/forge.ts'

test('工坊和首章十剑三阶原画均使用 WebP，旧 PNG 已清理', () => {
  const assets = new URL('../src/assets/', import.meta.url)
  const urls = ['forge-background', 'forge-mingqi', 'forge-tianzhu', 'forge-hammer'].map(name => new URL(name + '.webp', assets))
  for (const [i, id] of chapters[0].ids.entries()) {
    const weapon = weapons[id]
    assert.ok('art' in weapon)
    for (const form of ['base', 'mingqi', 'tianzhu'] as const) {
      const url = new URL(weapon.art[form].url)
      const expected = String(i + 1).padStart(2, '0') + '-' + id + (form === 'base' ? '' : '-' + form) + '.webp'
      assert.equal(url.href, new URL('weapons/' + expected, assets).href)
      urls.push(url)
    }
  }
  assert.equal(urls.length, 34)
  for (const url of urls) {
    assert.ok(existsSync(url), url.href)
    assert.ok(!existsSync(new URL(url.href.replace(/\.webp$/, '.png'))), url.href)
  }
})

test('四十款兵器统一在 70、130 分换形，绝锋与神兵沿用名器外观', () => {
  const boundaries = [
    [0, 'base', '未评级'], [69, 'base', '精锋'], [70, 'mingqi', '名器'],
    [89, 'mingqi', '名器'], [90, 'mingqi', '绝锋'], [109, 'mingqi', '绝锋'],
    [110, 'mingqi', '神兵'], [129, 'mingqi', '神兵'], [130, 'tianzhu', '天铸'], [155, 'tianzhu', '天铸'],
  ] as const
  assert.equal(weaponIds.length, 40)
  for (const [score, expected, rank] of boundaries) {
    assert.equal(rating(score), rank)
    for (const id of weaponIds) assert.equal(weaponForm(id, score), expected, id)
  }
})

test('每款兵器有可独立回看的三阶形态名称与铭文', () => {
  const forms = ['base', 'mingqi', 'tianzhu'] as const
  for (const id of weaponIds) {
    const labels = forms.map(form => weaponFormLabel(id, form))
    const descriptions = forms.map(form => weaponDescription(id, form))
    assert.equal(labels[0], '初成素胚')
    assert.equal(descriptions[0], weapons[id].detail)
    assert.equal(new Set(labels).size, 3, id)
    assert.equal(new Set(descriptions).size, 3, id)
    for (const i of [1, 2]) {
      assert.ok(labels[i].length > 0)
      const prefix = labels[i] + ' · '
      assert.ok(descriptions[i].startsWith(prefix) && descriptions[i].length > prefix.length, id)
    }
  }
})
