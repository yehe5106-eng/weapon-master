import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { chapters, weaponDescription, weaponForm, weaponFormLabel, weaponIds, weapons } from '../src/catalog.ts'
import { drawWeaponAura, hasWeaponAura } from '../src/tianzhu-aura.ts'
import { rating } from '../src/forge.ts'

test('工坊与四十剑的 120 张三阶原画均为独立 WebP', () => {
  const assets = new URL('../src/assets/', import.meta.url)
  const urls = ['forge-background', 'forge-mingqi', 'forge-tianzhu', 'forge-hammer'].map(name => new URL(name + '.webp', assets))
  for (const [i, id] of chapters.flatMap(chapter => chapter.ids).entries()) {
    const weapon = weapons[id]
    for (const form of ['base', 'mingqi', 'tianzhu'] as const) {
      const url = new URL(weapon.art[form].url)
      const expected = String(i + 1).padStart(2, '0') + '-' + id + (form === 'base' ? '' : '-' + form) + '.webp'
      assert.equal(url.href, new URL('weapons/' + expected, assets).href)
      urls.push(url)
    }
  }
  assert.equal(urls.length, 124)
  const fingerprints = new Set<string>()
  for (const url of urls) {
    assert.ok(existsSync(url), url.href)
    const bytes = readFileSync(url)
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', url.href)
    const hash = createHash('sha256').update(bytes).digest('hex')
    assert.ok(!fingerprints.has(hash), url.href)
    fingerprints.add(hash)
    assert.ok(!existsSync(new URL(url.href.replace(/\.webp$/, '.png'))), url.href)
  }
})

test('后三章三十剑的天铸动效随时间变化，且各有独立画面', () => {
  const ids = weaponIds.filter(hasWeaponAura)
  assert.deepEqual(ids, chapters.slice(1).flatMap(ch => ch.ids))
  const frames = new Set<string>()
  function trace(id: typeof ids[number], seconds: number) {
    const path: unknown[] = []
    const ctx = new Proxy({}, {
      get: (_, op) => (...coords: number[]) => {
        assert.ok(coords.every(Number.isFinite), id)
        path.push([op, ...coords])
      },
    }) as CanvasRenderingContext2D
    drawWeaponAura(ctx, id, seconds)
    return JSON.stringify(path)
  }
  for (const id of ids) {
    const first = trace(id, 1.1)
    assert.notEqual(first, trace(id, 1.8), id)
    assert.ok(!frames.has(first), id)
    frames.add(first)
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
