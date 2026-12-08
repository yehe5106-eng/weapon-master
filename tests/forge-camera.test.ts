import assert from 'node:assert/strict'
import test from 'node:test'
import { forgeCamera } from '../src/forge-camera.ts'

function sceneFixture(onWide = () => {}) {
  const opacity = new Map<string, string>()
  const scene = {
    dataset: {},
    style: { setProperty: opacity.set.bind(opacity), removeProperty: opacity.delete.bind(opacity) },
    querySelector: (selector: string) => selector === 'canvas' ? { focus() {} } : { setAttribute() {} },
    toggleAttribute() {},
  }
  return { camera: forgeCamera(scene as unknown as HTMLElement, onWide), opacity }
}

test('上砧渐显完整山景，过渡结束后才可挥锤', () => {
  const { camera, opacity } = sceneFixture()
  camera.enter()
  const start = performance.now()
  assert.equal(opacity.get('--clean'), '0')
  camera.update(start + 650)
  assert.equal(camera.phase, 'entering')
  assert.ok(Math.abs(Number(opacity.get('--clean')) - .5) < .01)
  camera.update(start + 1300)
  assert.equal(camera.phase, 'close')
  assert.equal(opacity.get('--clean'), '1')
})

test('收锤后淡回工坊，成品回调只触发一次', () => {
  const events: string[] = []
  const { camera, opacity } = sceneFixture(() => events.push('工坊'))
  camera.enter()
  camera.update(performance.now() + 1300)
  camera.leave(() => events.push('成品'))
  const start = performance.now()
  camera.update(start + 475)
  assert.equal(camera.phase, 'leaving')
  assert.ok(Math.abs(Number(opacity.get('--clean')) - .5) < .01)
  assert.deepEqual(events, [])
  camera.update(start + 950)
  camera.update(start + 1200)
  assert.equal(camera.phase, 'wide')
  assert.equal(opacity.size, 0)
  assert.deepEqual(events, ['工坊', '成品'])
})
