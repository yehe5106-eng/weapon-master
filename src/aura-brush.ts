// Coordinates follow the sword: pommel at -50, tip at +50, one unit = 1% of its length.
export type Brush = CanvasRenderingContext2D
export const tau = Math.PI * 2

export function leaf(c: Brush, x: number, y: number, angle: number, length: number, breadth: number) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.beginPath()
  c.moveTo(0, 0)
  c.quadraticCurveTo(length * .4, -breadth, length, 0)
  c.quadraticCurveTo(length * .5, breadth * .7, 0, 0)
  c.fill()
  c.restore()
}

export function ring(c: Brush, x: number, y: number, rx: number, ry: number, start = 0, end = tau) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, start, end)
  c.stroke()
}

export function dot(c: Brush, x: number, y: number, radius: number) {
  c.beginPath()
  c.arc(x, y, radius, 0, tau)
  c.fill()
}
