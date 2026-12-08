// The wave travels from the mouth out across the yard. A small per-piece delay
// separates neighbours without consuming any of the map's seeded randomness.
export function arrivalDelay(distance: number, id: number) {
  return Math.min(distance / 900, .45) + ((id * 7) % 11) * .009
}

export function arrivalProgress(item: { appearAt?: number }, elapsed: number) {
  const start = item.appearAt
  const duration = .55
  if (start === undefined || elapsed >= start + duration) return 1
  if (elapsed <= start) return 0
  const t = (elapsed - start) / duration
  return t * t * (3 - 2 * t)
}
