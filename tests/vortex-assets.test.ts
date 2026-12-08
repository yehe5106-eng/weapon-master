import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { assetUrl, swallowClip, swallowSize, vortexAssets } from '../src/minigames/vortex-assets.ts'
import { propSheets, propSlots } from '../src/minigames/vortex-props.ts'
import { vortexMaps, type VortexMapId } from '../src/minigames/vortex.ts'

test('all three yards use their own card, full map, and three contact-timed PCM sounds', () => {
  const files = new Set<string>()
  const tiers = [1, 2, 3, 4, 5] as const
  assert.deepEqual(tiers.map(tier => swallowSize({tier})), ['light', 'medium', 'medium', 'heavy', 'heavy'])
  for (const id of Object.keys(vortexMaps) as VortexMapId[]) {
    const assets = vortexAssets(id)
    const {artKey, name} = vortexMaps[id]
    assert.equal(assets.label, name)
    assert.equal(assets.map, `maps/${artKey}.png`)
    assert.equal(assets.card, `cards/${artKey}.webp`)
    for (const tier of [1, 2, 4] as const) {
      const clip = swallowClip(id, {tier})
      assert.equal(clip.file, `audio/${artKey}-${swallowSize({tier})}.wav`)
      files.add(clip.file)
      const wave = readFileSync(new URL(assetUrl(clip.file)))
      const format = wave.indexOf('fmt ') + 8
      assert.equal(wave.readUInt16LE(format), 1)
      assert.equal(wave.readUInt16LE(format + 2), 1)
      assert.equal(wave.readUInt32LE(format + 4), 48000)
      assert.equal(wave.readUInt16LE(format + 14), 16)
      const bytes = wave.readUInt32LE(wave.indexOf('data') + 4)
      assert.equal(Math.round(bytes / 96), clip.durationMs)
      assert.ok(clip.contactMs > 0 && clip.contactMs < clip.durationMs)
    }
  }
  assert.equal(files.size, 9)
})

test('each collectible has its own cell in the three prop sheets', () => {
  assert.deepEqual(Object.values(propSlots).sort((a,b) => a-b),
    Array.from({length: propSheets.length * 9}, (_,i) => i))
  for (const path of propSheets) {
    const image = readFileSync(new URL(assetUrl(path)))
    assert.equal(image.toString('ascii', 0, 4), 'RIFF')
    assert.equal(image.toString('ascii', 8, 12), 'WEBP')
  }
})
