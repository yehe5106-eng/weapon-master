import layout from '../assets/ember-maps/arena-layout.json' with {type: 'json'}

export type ArenaArtKey = keyof typeof layout.maps
type Point = { x: number; y: number }
export const worldWidth = 1000, worldHeight = 760
const [sourceWidth, sourceHeight] = layout.coordinateSystem.sourceSize
const artWidth = worldHeight * sourceWidth / sourceHeight
// The full image covers the original play world, with scenic bleed on either side.
export const arenaImageRect = { x: (worldWidth - artWidth) / 2, y: 0, width: artWidth, height: worldHeight }

function fromImage([u, v]: number[]): Point {
  return { x: arenaImageRect.x + u * arenaImageRect.width, y: arenaImageRect.y + v * arenaImageRect.height }
}

function makeFloor(key: ArenaArtKey) {
  const definition = layout.maps[key]
  const corners = definition.playFloorPolygon.map(fromImage)
  // The supplied polygon winds clockwise in screen coordinates.
  const edges = corners.map((a, i) => {
    const b = corners[(i + 1) % corners.length]
    const dx = b.x - a.x, dy = b.y - a.y
    return {a, b, dx, dy, lengthSquared: dx * dx + dy * dy}
  })
  return {start: fromImage(definition.playerStart), edges}
}
export const arenaFloors = { forge: makeFloor('forge'), ruins: makeFloor('ruins'), wharf: makeFloor('wharf') }
type Floor = typeof arenaFloors.forge

// A disk fits when its centre is inside and its radius clears every polygon edge.
export function fitsFloor(floor: Floor, x: number, y: number, radius: number): boolean {
  if (Math.min(x, y, worldWidth - x, worldHeight - y) < radius) return false
  let inside = false
  for (const {a, b, dx, dy, lengthSquared} of floor.edges) {
    const ax = x - a.x, ay = y - a.y
    if ((a.y > y) !== (b.y > y) && ax < dx * ay / dy) inside = !inside
    const t = Math.max(0, Math.min(1, (ax * dx + ay * dy) / lengthSquared))
    if ((ax - t * dx) ** 2 + (ay - t * dy) ** 2 < radius * radius) return false
  }
  return inside
}

export function constrainToFloor(floor: Floor, x: number, y: number, radius: number, previous: Point): Point {
  x = Math.max(radius, Math.min(worldWidth - radius, x))
  y = Math.max(radius, Math.min(worldHeight - radius, y))
  if (fitsFloor(floor, x, y, radius)) return {x, y}
  // Full-size growth or moving into a wall: push inward along its normal. The
  // tangential part of a diagonal movement is retained when skimming a bank.
  for (let i = 0; i < 8; i++) {
    let minDistance = Infinity, nx = 0, ny = 0, inside = false
    for (const {a, b, dx, dy, lengthSquared} of floor.edges) {
      const ax = x - a.x, ay = y - a.y
      if ((a.y > y) !== (b.y > y) && ax < dx * ay / dy) inside = !inside
      const t = Math.max(0, Math.min(1, (ax * dx + ay * dy) / lengthSquared))
      const vx = ax - t * dx, vy = ay - t * dy, distance = Math.hypot(vx, vy)
      if (distance >= minDistance) continue
      minDistance = distance
      nx = distance > 1e-7 ? vx / distance : -dy / Math.sqrt(lengthSquared)
      ny = distance > 1e-7 ? vy / distance : dx / Math.sqrt(lengthSquared)
    }
    const correction = inside || minDistance <= 1e-7 ? radius - minDistance + .001 : -(radius + minDistance + .001)
    x = Math.max(radius, Math.min(worldWidth - radius, x + correction * nx))
    y = Math.max(radius, Math.min(worldHeight - radius, y + correction * ny))
    if (fitsFloor(floor, x, y, radius)) return {x, y}
  }
  if (fitsFloor(floor, previous.x, previous.y, radius)) return previous
  // A rank jump can outgrow a narrow corner. Retreat only as far as needed
  // towards the broad starting yard, which fits even the largest companion.
  for (let i = 1; i <= 48; i++) {
    const t = i / 48
    const px = previous.x + (floor.start.x - previous.x) * t
    const py = previous.y + (floor.start.y - previous.y) * t
    if (fitsFloor(floor, px, py, radius)) return {x: px, y: py}
  }
  return floor.start
}
