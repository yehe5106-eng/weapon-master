import type { FireChoice, HammerKind } from './forge'

const strikes: Record<HammerKind, [number[], number]> = {
  平锤: [[310, 730, 1140], .10],
  稳锤: [[345, 820, 1280], .13],
  重锤: [[205, 610, 1020], .17],
  爆锤: [[150, 540, 1520, 2210], .23],
  惊雷锤: [[260, 1540, 2870, 3620], .30],
  天火锤: [[490, 980, 1470, 2450], .42],
}
type Cue = HammerKind | FireChoice | 'rewind' | 'coins' | 'mingqi'

export function createWorkshopSound() {
  let enabled = true
  let context: AudioContext | undefined
  let master: GainNode | undefined
  let noise: AudioBuffer | undefined

  function prime() {
    if (!enabled) return
    try {
      if (!context || context.state === 'closed') {
        context = new AudioContext()
        master = context.createGain()
        master.connect(context.destination)
        noise = undefined
      }
      if (context.state !== 'running') void context.resume().catch(() => {})
    } catch { /* Audio is optional. */ }
  }

  function play(cue: Cue) {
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
    if (master) master.gain.value = Number(on)
  }
  return { prime, play, vibrate, setEnabled, get context() { return context } }
}
