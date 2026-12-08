const enterMs = 1300
const leaveMs = 950

type Phase = 'wide' | 'entering' | 'close' | 'leaving'
export function forgeCamera(scene: HTMLElement, onWide: () => void) {
  const canvas = scene.querySelector('canvas')!
  const expand = scene.querySelector('button')!
  let phase: Phase = 'wide'
  let progress = 0, started = 0, from = 0
  let afterPull: (() => void) | undefined

  function paint() {
    const t = progress * progress * (3 - 2 * progress)
    scene.style.setProperty('--badges', String(Math.max(0, 1 - t * 4)))
    scene.style.setProperty('--clean', String(t))
  }
  function setPhase(next: Phase) {
    phase = next
    if (next === 'wide') delete scene.dataset.camera
    else scene.dataset.camera = next
  }
  function reset() {
    if (phase === 'wide') return
    setPhase('wide')
    scene.style.removeProperty('--clean')
    scene.style.removeProperty('--badges')
    delete scene.dataset.preview
    expand.inert = false
    expand.title = '框内全景预览'
    expand.setAttribute('aria-label', expand.title)
    progress = 0
    afterPull = undefined
  }
  function enter(preview = false) {
    if (phase !== 'wide') return
    scene.toggleAttribute('data-preview', preview)
    expand.inert = !preview
    expand.title = '还原视角'
    expand.setAttribute('aria-label', expand.title)
    setPhase('entering')
    from = progress = 0
    started = performance.now()
    paint()
    canvas.focus({ preventScroll: true })
  }
  function leave(then?: () => void) {
    if (phase !== 'entering' && phase !== 'close') return
    from = progress
    started = performance.now()
    afterPull = then
    setPhase('leaving')
  }
  function update(now: number) {
    if (phase === 'wide' || phase === 'close') return
    const elapsed = Math.max(0, now - started)
    progress = phase === 'entering' ? Math.min(1, elapsed / enterMs) : Math.max(0, from - elapsed / leaveMs)
    paint()
    if (phase === 'entering' && progress === 1) setPhase('close')
    else if (phase === 'leaving' && progress === 0) {
      const done = afterPull
      reset()
      onWide()
      done?.()
    }
  }
  return { enter, leave, reset, update, get phase() { return phase } }
}
