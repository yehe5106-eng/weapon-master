import type { WeaponId } from './catalog'
import { drawHammer } from './art'
import { drawWeaponAura, hasWeaponAura } from './tianzhu-aura'
import { revealModel, type RevealModel } from './reveal-model'

const film = new URL('./assets/reveal/xianyue.mp4', import.meta.url).href
const stage = new URL('./assets/reveal/stage.mp4', import.meta.url).href
const contactTime = 5.5 / 30

function clamp(t: number) { return Math.max(0, Math.min(1, t)) }
function ease(t: number) {
  const v = clamp(t)
  return v * v * (3 - 2 * v)
}

// All coordinates are in the reference film's 1250 × 668 frame.
function paintSword(ctx: CanvasRenderingContext2D, id: WeaponId, model: RevealModel, t: number) {
  const rise = ease((t - .47) / .88)
  const phase = clamp((t - 1.55) / 3.66)
  const restTilt = Math.acos(.42)
  const yaw = restTilt * (1 - rise) + Math.PI * 2 * (phase - .012 * Math.sin(phase * Math.PI * 2))
  const turn = -.085 + (-Math.PI / 2 + .085) * rise
  const scale = (486 + 65 * rise) / model.width
  const dx = -model.width / 2, dy = -model.offset * Math.cos(restTilt * (1 - rise))
  ctx.clearRect(0, 0, 1250, 668)
  ctx.save()
  ctx.translate(580 + 45 * rise, 380 - 50 * rise)
  ctx.rotate(turn)
  ctx.scale(scale, scale)
  if (t > contactTime && hasWeaponAura(id)) {
    ctx.save()
    ctx.translate(0, dy)
    const unit = model.width / 100
    ctx.scale(unit, unit * ease((t - contactTime) / .7))
    drawWeaponAura(ctx, id, t - contactTime)
    ctx.restore()
  }
  ctx.drawImage(model.render(yaw), dx, dy - model.radius)
  if (t < .50) {
    const rim = ctx.getTransform().transformPoint({x: model.hitX + dx, y: model.hitY * Math.cos(yaw) + model.hitDepth * Math.sin(yaw) + dy})
    ctx.resetTransform()
    ctx.translate(rim.x, rim.y)
    ctx.scale(2.34, 2.34)
    ctx.globalAlpha = 1 - ease((t - .34) / .16)
    drawHammer(ctx, t < contactTime ? 1 - ease(t/contactTime) : ease((t-contactTime)/.18))
  }
  ctx.restore()
}

export function createReveal(button: HTMLButtonElement, archiveReplay = false) {
  const video = button.querySelector('video')!
  const canvas = button.querySelector('canvas')!
  const ctx = canvas.getContext('2d')!
  let prepared: WeaponId | undefined
  let pending: Promise<RevealModel | null> = Promise.resolve(null)
  let model: RevealModel | null = null
  let current: {id: WeaponId; contact: () => void; finish: () => void; landed: boolean; startedAt: number} | null = null
  let lastFrame = -1
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let stillFrame = false
  let soundEnabled = true
  const decodedSounds = new Map<string, Promise<AudioBuffer>>()
  let fallback: {audio: AudioContext; track: AudioBuffer; gain: GainNode} | undefined
  let voice: AudioBufferSourceNode | undefined
  function stopVoice() {
    if (voice) { voice.stop(); voice.disconnect(); voice = undefined }
  }
  function syncVoice() {
    stopVoice()
    if (!fallback || !current || video.paused || video.currentTime >= fallback.track.duration) return
    voice = fallback.audio.createBufferSource()
    voice.buffer = fallback.track
    voice.connect(fallback.gain)
    voice.start(0, video.currentTime)
  }
  video.onplaying = syncVoice
  video.onwaiting = stopVoice
  function prepare(id: WeaponId) {
    if (prepared === id) return
    prepared = id
    model = null
    const src = id === 'xianyue' ? film : stage
    if (video.src !== src) { video.preload = 'auto'; video.src = src; video.load() }
    pending = id === 'xianyue' ? Promise.resolve(null) : revealModel(id)
    // A decode error can occur before the player takes the triggering swing.
    void pending.catch(() => {})
  }
  function cancel() {
    current = null
    button.hidden = true
    video.pause()
    if (video.readyState > 0 && video.currentTime > 0) video.currentTime = 0
    stopVoice()
    fallback?.gain.disconnect()
    fallback = undefined
  }
  function end() {
    const run = current
    if (!run) return
    cancel()
    if (!run.landed) run.contact()
    run.finish()
  }
  function tick() {
    const run = current
    if (!run || button.hidden || stillFrame) return
    const time = video.currentTime
    const frame = Math.floor(time * 30)
    if (model && frame !== lastFrame) {
      paintSword(ctx, run.id, model, frame/30)
      lastFrame = frame
    }
    if (!run.landed && time >= contactTime) {
      run.landed = true
      run.contact()
    }
  }
  async function start(id: WeaponId, sound: boolean, audio: AudioContext | undefined, contact: () => void, finish: () => void) {
    soundEnabled = sound
    const run = {id, contact, finish, landed: false, startedAt: performance.now()}
    current = run
    stillFrame = reducedMotion.matches
    if (stillFrame && !archiveReplay) { end(); return }
    try {
      prepare(id)
      const ready = await pending
      if (run !== current) return
      model = ready
      canvas.hidden = !model
      video.muted = !soundEnabled || stillFrame
      const time = stillFrame ? 5.15 : 0
      video.currentTime = time
      if (model) paintSword(ctx, run.id, model, time)
      lastFrame = 0
      button.hidden = false
      button.focus({preventScroll: true})
      if (stillFrame) return
      try { await video.play() }
      catch (err) {
        if (run !== current) return
        if (!(err instanceof DOMException) || err.name !== 'NotAllowedError') throw err
        // Inline video may require muted autoplay even after a trusted hammer
        // gesture. The forge's already unlocked mixer can play the same soundtrack.
        if (audio && sound) {
          const src = video.currentSrc || video.src
          let decoded = decodedSounds.get(src)
          if (!decoded) {
            decoded = fetch(src).then(r => r.arrayBuffer()).then(b => audio.decodeAudioData(b))
            decodedSounds.set(src, decoded)
          }
          const track = await decoded.catch(() => { decodedSounds.delete(src); return null })
          if (run !== current) return
          if (track) {
            const gain = audio.createGain()
            gain.gain.value = Number(soundEnabled)
            gain.connect(audio.destination)
            fallback = {audio, track, gain}
          }
        }
        video.muted = true
        await video.play()
      }
    } catch { if (run === current) end() }
  }
  video.onended = end
  video.onerror = end
  button.onclick = e => { e.stopPropagation(); end() }
  function setSound(on: boolean) {
    soundEnabled = on
    if (fallback) fallback.gain.gain.value = Number(on)
    else video.muted = !on
  }
  function handleSkipKey(event: KeyboardEvent) {
    if (!current || (event.code !== 'Space' && event.code !== 'Escape')) return
    event.preventDefault()
    if (event.code === 'Escape' || performance.now() - current.startedAt >= 400) end()
  }
  return {prepare, start, tick, cancel, skip: end, setSound, handleSkipKey,
    get active() { return !!current },
  }
}
