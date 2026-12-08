export type Ctx = CanvasRenderingContext2D

export function rect(c: Ctx, color: string, x: number, y: number, w: number, h: number) {
  c.fillStyle = color
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
}
export function poly(c: Ctx, color: string, ...points: number[]) {
  c.fillStyle = color
  c.beginPath()
  c.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
  c.closePath()
  c.fill()
}
export function line(c: Ctx, color: string, x: number, y: number, x2: number, y2: number, size = 1) {
  // Integer steps keep diagonal edges consistent with the pixel grid.
  const steps = Math.ceil(Math.max(Math.abs(x2 - x), Math.abs(y2 - y)))
  for (let i = 0; i <= steps; i++) {
    const t = steps ? i / steps : 0
    rect(c, color, x + t * (x2 - x), y + t * (y2 - y), size, size)
  }
}
export function grip(c: Ctx, length: number, wrap: string, band: string, rim: string) {
  const end = -length
  poly(c, '#27343a', end-2,-3, end+1,-5, -4,-4, 1,-3, 1,4, end+1,5, end-2,3)
  rect(c, wrap, end,-3,length,7)
  for (let x=end+5;x<-2;x+=5) {
    line(c, band, x,-3,x-3,2,2)
    line(c, rim, x,-3,x-1,-2)
  }
  rect(c, rim, end,-3,2,6)
}

