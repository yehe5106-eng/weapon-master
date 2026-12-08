// Input buffering and motion use milliseconds.
export const timing = {
  minInterval: 180, bufferWindow: 70,
  fall: 64, contactHold: 24, rebound: 150, settle: 100,
} as const

export class HammerRhythm {
  private lastStart: number | null = null
  private due: number | null = null

  reset() { this.lastStart = null; this.cancelBuffer() }
  cancelBuffer() { this.due = null }

  press(now: number, ready = true): number | null {
    const earliest = this.lastStart === null ? now : this.lastStart + timing.minInterval
    if (now < earliest - timing.bufferWindow) return null
    this.due ??= Math.max(now, earliest)
    return ready ? this.poll(now) : null
  }

  poll(now: number): number | null {
    if (this.due === null || now < this.due) return null
    this.due = null
    this.lastStart = now
    return now
  }
}

// A late display frame on the last impact must not shorten the audible interval.
export function contactDeadline(start: number, lastImpact: number | null) {
  return Math.max(start + timing.fall, lastImpact === null ? 0 : lastImpact + timing.minInterval)
}

export type HammerMotion = { start: number; from: number; contactDue: number; landedAt: number | null }

export function hammerLift(now: number, swing: HammerMotion | null) {
  if (!swing) return 1
  if (swing.landedAt === null) {
    const t = Math.min(1, Math.max(0, (now - swing.start) / (swing.contactDue - swing.start)))
    return swing.from * (1 - t * (.65 + .35 * t))
  }
  const age = now - swing.landedAt - timing.contactHold
  if (age <= 0) return 0
  const rebound = Math.min(1, age / timing.rebound)
  const settle = Math.min(1, Math.max(0, (age - timing.rebound) / timing.settle))
  return 1.18 * rebound * (2 - rebound) - .18 * settle * settle * (3 - 2 * settle)
}
