import type { FireChoice, HammerKind } from './forge'
import { assetUrl, swallowClip, swallowSize, vortexAssets } from './minigames/vortex-assets.ts'
import type { VortexItem, VortexMapId } from './minigames/vortex'
import type { MatchTier } from './minigames/match3'

const strikes: Record<HammerKind, [number[], number]> = {
  平锤: [[310, 730, 1140], .10],
  稳锤: [[345, 820, 1280], .13],
  重锤: [[205, 610, 1020], .17],
  爆锤: [[150, 540, 1520, 2210], .23],
  惊雷锤: [[260, 1540, 2870, 3620], .30],
  天火锤: [[490, 980, 1470, 2450], .42],
}
type Cue = HammerKind | FireChoice | 'rewind' | 'coins' | 'mingqi'
const matchSounds = {
  3: new URL('./assets/forge-upgrade/audio/match-3.wav', import.meta.url),
  4: new URL('./assets/forge-upgrade/audio/match-4.wav', import.meta.url),
  5: new URL('./assets/forge-upgrade/audio/match-5.wav', import.meta.url),
}

export function createWorkshopSound() {
  let enabled = true
  let context: AudioContext | undefined
  let master: GainNode | undefined
  let noise: AudioBuffer | undefined
  const clips = new Map<string, AudioBuffer>()
  const loading = new Map<string, Promise<void>>()
  const voices = new Set<AudioBufferSourceNode>()
  const swallowVoices = new Map<AudioBufferSourceNode, number>()
  const growthNotes = new Set<OscillatorNode>()
  const consumed = new WeakSet<VortexItem>()
  let lastLight = -Infinity
  let vortexBus: DynamicsCompressorNode | undefined
  let meltBus: GainNode | undefined

  function prime() {
    if (!enabled) return
    try {
      if (!context || context.state === 'closed') {
        context = new AudioContext()
        master = context.createGain()
        master.connect(context.destination)
        vortexBus = undefined
        meltBus = undefined
        noise = undefined
      }
      if (context.state !== 'running') void context.resume().catch(() => {})
    } catch { /* Audio is optional. */ }
  }

  async function prepareClips(urls: string[]) {
    prime()
    const ctx = context
    if (!enabled || !ctx || !master) return
    await Promise.all(urls.map(url => {
      if (clips.has(url)) return
      const pending = loading.get(url)
      if (pending) return pending
      const controller = new AbortController()
      const timer = window.setTimeout(() => controller.abort(), 2500)
      const load = fetch(url, {signal: controller.signal}).then(async response => {
        if (response.ok) clips.set(url, await ctx.decodeAudioData(await response.arrayBuffer()))
      }).catch(() => { /* A missing sound must not hold up play. */ }).finally(() => {
        window.clearTimeout(timer)
        loading.delete(url)
      })
      loading.set(url, load)
      return load
    }))
  }

  function prepareMatch() {
    return prepareClips(Object.values(matchSounds).map(url => url.href))
  }

  function prepareVortex(map: VortexMapId) {
    return prepareClips(Object.values(vortexAssets(map).swallow).map(clip => assetUrl(clip.file)))
  }

  function stopVortex() {
    for (const source of swallowVoices.keys()) {
      source.stop()
      source.disconnect()
    }
    swallowVoices.clear()
    for (const note of growthNotes) { note.stop(); note.disconnect() }
    growthNotes.clear()
    lastLight = -Infinity
  }

  function playSwallows(map: VortexMapId, items: readonly VortexItem[]) {
    const ctx = context
    if (!enabled || !ctx || ctx.state !== 'running' || !master) return
    try {
      if (!vortexBus) {
        vortexBus = ctx.createDynamicsCompressor()
        vortexBus.threshold.value = -9
        vortexBus.knee.value = 6
        vortexBus.ratio.value = 8
        vortexBus.attack.value = .003
        vortexBus.connect(master)
      }
      // Allocate a voice to the largest impact first when several objects land together.
      for (const item of [...items].sort((a, b) => b.tier - a.tier)) {
        if (consumed.has(item)) continue
        consumed.add(item)
        const size = swallowSize(item)
        const priority = size === 'heavy' ? 3 : size === 'medium' ? 2 : 1
        if (size === 'light' && ctx.currentTime - lastLight < .055) continue
        const buffer = clips.get(assetUrl(swallowClip(map, item).file))
        if (!buffer) continue
        if (swallowVoices.size >= 4) {
          // Same-priority tails can ring out. A heavier hit takes the quietest slot.
          let victim: AudioBufferSourceNode | undefined
          let lowest = priority
          for (const [source, playing] of swallowVoices) {
            if (playing < lowest) { victim = source; lowest = playing }
          }
          if (!victim) continue
          victim.stop()
          swallowVoices.delete(victim)
        }
        const source = ctx.createBufferSource()
        source.buffer = buffer
        source.connect(vortexBus)
        source.onended = () => { swallowVoices.delete(source); source.disconnect() }
        source.start()
        swallowVoices.set(source, priority)
        if (size === 'light') lastLight = ctx.currentTime
      }
    } catch { /* Scoring and animation continue if a device interrupts audio. */ }
  }

  function stopMatch() {
    for (const source of voices) {
      source.stop()
      source.disconnect()
    }
    voices.clear()
  }

  function playMatch(tier: MatchTier) {
    const ctx = context, buffer = clips.get(matchSounds[tier].href)
    if (!enabled || !ctx || ctx.state !== 'running' || !master || !buffer) return
    try {
      if (!meltBus) {
        meltBus = ctx.createGain()
        meltBus.gain.value = .66
        meltBus.connect(master)
      }
      // Allow a short tail under the next strike while bounding closely spaced cascades.
      if (voices.size >= 2) {
        const oldest = voices.values().next().value!
        oldest.stop()
        voices.delete(oldest)
      }
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.connect(meltBus)
      source.onended = () => { voices.delete(source); source.disconnect() }
      source.start()
      voices.add(source)
    } catch { /* Audio interruptions must leave the board playable. */ }
  }

  function play(cue: Cue, notes?: Set<OscillatorNode>) {
    const ctx = context, output = master
    if (!enabled || !ctx || !output || ctx.state !== 'running') return
    try {
      const now = ctx.currentTime
      function envelope(start: number, duration: number, peak: number, attack = .002) {
        const gain = ctx!.createGain()
        gain.gain.setValueAtTime(.0001, start)
        gain.gain.linearRampToValueAtTime(peak, start + attack)
        gain.gain.exponentialRampToValueAtTime(.0001, start + duration)
        gain.connect(output!)
        return gain
      }
      function tone(hz: number, delay: number, duration: number, peak: number, shape: OscillatorType = 'sine', endHz = hz) {
        const osc = ctx!.createOscillator(), start = now + delay
        osc.type = shape
        osc.frequency.setValueAtTime(hz, start)
        if (endHz !== hz) osc.frequency.exponentialRampToValueAtTime(endHz, start + duration)
        osc.connect(envelope(start, duration, peak))
        if (notes) {
          notes.add(osc)
          osc.onended = () => { notes.delete(osc); osc.disconnect() }
        }
        osc.start(start)
        osc.stop(start + duration)
      }
      switch (cue) {
        case 'surge':
        case 'quench': {
          const bellows = cue === 'surge'
          const duration = bellows ? .16 : .18
          if (!noise) {
            noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .18), ctx.sampleRate)
            const samples = noise.getChannelData(0)
            for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
          }
          const air = ctx.createBufferSource(), filter = ctx.createBiquadFilter()
          air.buffer = noise
          filter.type = bellows ? 'lowpass' : 'bandpass'
          filter.Q.value = bellows ? 1.1 : 1.5
          filter.frequency.setValueAtTime(bellows ? 220 : 5900, now)
          filter.frequency.exponentialRampToValueAtTime(bellows ? 1200 : 3400, now + duration)
          air.connect(filter).connect(envelope(now, duration, bellows ? .33 : .14, bellows ? .065 : .012))
          air.start(now)
          air.stop(now + duration)
          if (!bellows) tone(2637, .013, .16, .023)
          break
        }
        case 'rewind':
          tone(1510, 0, .055, .085, 'triangle', 1010)
          tone(1120, .05, .06, .073, 'triangle', 710)
          break
        case 'mingqi':
          tone(587.33, .055, .40, .064, 'triangle')
          tone(1762, .055, .18, .018)
          tone(880, .13, .48, .055)
          tone(2640, .13, .23, .015)
          break
        case 'coins':
          tone(1700, 0, .095, .073)
          tone(4040, 0, .055, .025)
          tone(2070, .061, .16, .065)
          tone(4830, .061, .082, .023)
          break
        default: {
          const [frequencies, decay] = strikes[cue]
          frequencies.forEach((hz, i) => tone(hz, 0, decay + i * .015, .095 / (i + 1), i === 0 ? 'triangle' : 'sine'))
        }
      }
    } catch { /* A suspended or unavailable device must not interrupt a hammer strike. */ }
  }

  function playVortexGrowth() { play('mingqi', growthNotes) }

  function vibrate(kind: HammerKind) {
    if (!enabled || !navigator.vibrate || !navigator.maxTouchPoints) return
    try {
      if (matchMedia('(pointer: coarse)').matches) {
        navigator.vibrate(kind === '惊雷锤' || kind === '天火锤' ? [16, 24, 26] : kind === '重锤' || kind === '爆锤' ? 18 : 10)
      }
    } catch { /* Some embedded browsers block vibration. */ }
  }
  function setEnabled(on: boolean) {
    enabled = on
    if (!on) { stopMatch(); stopVortex() }
    if (master) master.gain.value = Number(on)
  }
  return { prime, play, prepareMatch, playMatch, stopMatch, prepareVortex, playSwallows, playVortexGrowth, stopVortex, vibrate, setEnabled, get context() { return context } }
}
