import { leaf, ring, tau, type Brush } from './aura-brush.ts'

function bamboo(c: Brush, t: number) {
  for (let i = 0; i < 8; i++) {
    const p = (t * .20 + i / 8) % 1
    c.fillStyle = i % 2 ? '#b7eb9e' : '#58ba9c'
    c.globalAlpha = .85 * Math.sin(Math.PI * p)
    leaf(c, -44 + 84 * p, Math.sin(t * 1.4 + i * 2) * 3 + (i % 2 ? -8 : 6),
      -.43 + Math.sin(t * 2 + i) * .4, 3.2 + (i % 3), 1.3)
  }
}

function bronzeBell(c: Brush, t: number) {
  c.strokeStyle = '#fbd28e'
  for (let i = 0; i < 4; i++) {
    const p = (t * .38 + i / 4) % 1
    c.globalAlpha = .85 * (1 - p)
    c.lineWidth = .24 + .30 * (1 - p)
    ring(c, -23 + p * 62, 0, 2 + p * 4, 4 + p * 11)
  }
}

function lanternFish(c: Brush, t: number) {
  for (let i = 0; i < 3; i++) {
    const a = t * .83 + i * tau / 3
    const x = 2 + Math.cos(a) * 33, y = Math.sin(a) * 9
    c.save()
    c.translate(x, y)
    c.rotate(Math.atan2(9 * Math.cos(a), -33 * Math.sin(a)))
    c.globalAlpha = .62 + .22 * Math.sin(a)
    c.fillStyle = i === 1 ? '#ffe4a5' : '#ffb267'
    leaf(c, -2, 0, 0, 5.2, 2.15)
    const flick = .75 * Math.sin(t * 6 + i)
    c.beginPath()
    c.moveTo(-1.5, 0); c.lineTo(-4.5, flick - 1.5); c.lineTo(-4, flick + 1.45)
    c.closePath(); c.fill()
    c.restore()
  }
}

function crane(c: Brush, t: number) {
  for (let i = 0; i < 4; i++) {
    const p = (t * .16 + i / 4) % 1
    c.save()
    c.translate(41 - p * 79, (i % 2 ? 8 : -8) + Math.sin(t + i) * 2.8)
    c.rotate(-.45 + Math.sin(p * tau + i) * .48)
    c.globalAlpha = .82 * Math.sin(Math.PI * p)
    c.strokeStyle = '#e2f4ff'
    c.lineWidth = .4
    c.beginPath()
    c.moveTo(-3.5, .4); c.quadraticCurveTo(.4, .3, 4.3, -1)
    for (let b = 0; b < 4; b++) {
      const x = b * 1.4 - 2.8, y = .3 - b * .22
      c.moveTo(x, y); c.quadraticCurveTo(x + .9, y - 1, x + 2, y - 1.9 + b * .22)
      c.moveTo(x, y); c.quadraticCurveTo(x + 1.2, y + 1.5, x + 2.4, y + 1.05 - b * .2)
    }
    c.stroke()
    c.restore()
  }
}

function eclipse(c: Brush, t: number) {
  const a = t * .56
  const x = -9 + Math.sin(a) * 5
  c.strokeStyle = '#f4b65c'; c.lineWidth = .38; c.globalAlpha = .7
  ring(c, x, 0, 11, 11)
  c.strokeStyle = '#fff0b6'; c.lineWidth = .85
  ring(c, x, 0, 11.5, 11.5, a, a + 2.35)
  c.beginPath()
  for (let i = 0; i < 14; i++) {
    const angle = i * tau / 14 + a * .21, ray = 12.3 + (1 + Math.sin(i + 2 * a)) * 1.55
    c.moveTo(x + Math.cos(angle) * 11.7, Math.sin(angle) * 11.7)
    c.lineTo(x + Math.cos(angle) * ray, Math.sin(angle) * ray)
  }
  c.lineWidth = .33; c.stroke()
}

function corridor(c: Brush, t: number) {
  c.strokeStyle = '#d4bd87'
  for (let i = 0; i < 4; i++) {
    const p = (t * .22 + i / 4) % 1
    const x = p * 66 - 30, h = 9 - p * 4, w = h * .46
    c.globalAlpha = Math.sin(p * Math.PI) * .85
    c.beginPath()
    c.moveTo(x - w, h); c.lineTo(x - w, -h * .69); c.lineTo(x - w * 1.5, -h * .69)
    c.lineTo(x - w * 1.1, -h * .9); c.lineTo(x, -h * 1.15); c.lineTo(x + w * 1.1, -h * .9)
    c.lineTo(x + w * 1.5, -h * .69); c.lineTo(x + w, -h * .69); c.lineTo(x + w, h)
    c.stroke()
  }
}

function amber(c: Brush, t: number) {
  // Each inclusion catches light on a different pair of crystal faces.
  for (let i = 0; i < 6; i++) {
    const a = t * .76 + i * 2.4
    const x = -24 + 11 * i + 1.8 * Math.cos(a), y = (i % 2 ? -7 : 8) + 1.9 * Math.sin(a)
    c.save()
    c.translate(x, y)
    c.rotate(a * .46)
    const w = (2.1 + .9 * Math.sin(a)) * .9, h = 2.5 + i % 2
    c.beginPath()
    c.moveTo(-w, 0); c.lineTo(0, -h); c.lineTo(w, 0); c.lineTo(.25, h); c.closePath()
    c.fillStyle = '#f4af47'; c.globalAlpha = .38; c.fill()
    c.strokeStyle = '#ffdb94'; c.globalAlpha = .78; c.stroke()
    c.beginPath(); c.moveTo(0, -h); c.lineTo(.6, 0); c.lineTo(.25, h); c.stroke()
    c.restore()
  }
}

function candleDragon(c: Brush, t: number) {
  for (let i = 0; i < 7; i++) {
    const p = (t * .34 + i / 7) % 1
    const x = -26 + p * 68, y = Math.sin(p * 8 - t * 1.6) * (4 + p * 4)
    c.fillStyle = i % 2 ? '#ff9654' : '#ffdb91'
    c.globalAlpha = .86 * Math.sin(p * Math.PI)
    c.beginPath()
    c.moveTo(x - 3.8, y + .6)
    c.bezierCurveTo(x - 1, y - 1, x - 1.2, y - 3.1, x + 3.8, y - 4.2)
    c.quadraticCurveTo(x + 1.2, y - 2.4, x + .6, y - .7)
    c.quadraticCurveTo(x, y + 1.4, x - 3.8, y + .6)
    c.fill()
  }
}

function autumnWater(c: Brush, t: number) {
  for (let i = 0; i < 3; i++) {
    const p = (t * .27 + i / 3) % 1
    const x = -43 + 70 * p, y = i % 2 ? -7 : 8
    c.globalAlpha = .8 * Math.sin(Math.PI * p)
    c.strokeStyle = i % 2 ? '#b7ecf4' : '#81c9d9'
    c.lineWidth = .4
    c.beginPath()
    c.moveTo(x, y)
    c.bezierCurveTo(x + 5, y + 3, x + 9, y - 3.6, x + 15, y - .7)
    c.bezierCurveTo(x + 17, y + .3, x + 19, y + .6, x + 21, y)
    c.stroke()
    ring(c, x + 12, y + 2.3, 2 + p * 3, .45 + p * .9)
  }
}

function moon(c: Brush, t: number) {
  for (let i = 0; i < 3; i++) {
    const a = t * .59 + i * tau / 3
    c.save()
    c.translate(1 + Math.cos(a) * 25, Math.sin(a) * 11)
    c.rotate(a + .32)
    c.beginPath()
    c.arc(0, 0, 3.5, -.99, 1.67)
    c.quadraticCurveTo(2.9, .5, 3.5 * Math.cos(-.99), 3.5 * Math.sin(-.99))
    c.fillStyle = '#ddd7ff'; c.globalAlpha = .89; c.fill()
    c.restore()
  }
}

export const chapterTwoAuras = { mozhu: bamboo, chenzhong: bronzeBell, yudeng: lanternFish, hejing: crane, rishi: eclipse,
  huilang: corridor, hupo: amber, zhulong: candleDragon, qiushui: autumnWater, yueya: moon }
