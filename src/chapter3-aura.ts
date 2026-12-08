import { dot, leaf, ring, tau, type Brush } from './aura-brush.ts'

function loneGoose(c: Brush, t: number) {
  const p = (t * .13) % 1
  c.translate(-44 + 85 * p, -9 + 3 * Math.cos(p * tau))
  c.globalAlpha = Math.sin(p * Math.PI)
  const wing = 5 + 3 * Math.sin(4 * t)
  c.fillStyle = '#deecf3'
  c.beginPath()
  c.moveTo(6, 0); c.lineTo(1, -.5)
  c.quadraticCurveTo(-3, -wing, -10, -wing * .84)
  c.lineTo(-4, -1.5); c.lineTo(-8, 1.3); c.lineTo(-3, 1)
  c.quadraticCurveTo(-5, 4, -6, wing); c.quadraticCurveTo(-1, 4, 1.3, 1)
  c.closePath(); c.fill()
  c.strokeStyle = '#96afbc'; c.beginPath()
  c.moveTo(-7, 2); c.quadraticCurveTo(-15, 1, -22, 4)
  c.moveTo(-12, 3.6); c.quadraticCurveTo(-17, 4.8, -20, 4.6); c.stroke()
}

function brokenStele(c: Brush, t: number) {
  for (let i = 0; i < 5; i++) {
    const p = (t * .16 + i * .21) % 1
    c.save(); c.translate(-27 + i * 15, (i % 2 ? 9 : -5) - 6 * p)
    c.rotate((i % 2 ? -1 : 1) * (.18 + p * .32))
    c.globalAlpha = Math.sin(p * Math.PI) * .9
    c.beginPath(); c.moveTo(-1.8, -3.7); c.lineTo(1, -5)
    c.lineTo(2.4, -2.7); c.lineTo(2.2, 3.6); c.lineTo(.4, 2.2); c.lineTo(-1.7, 4)
    c.closePath(); c.fillStyle = '#72877d'; c.fill(); c.strokeStyle = '#e9cc84'; c.stroke()
    c.beginPath(); c.moveTo(-.9,-1.4); c.lineTo(.9,-1.4); c.lineTo(.9,-2.6)
    c.moveTo(-.5,-.9); c.lineTo(-.5,1.6); c.lineTo(.7,.85); c.stroke(); c.restore()
  }
}

function needleSwarm(c: Brush, t: number) {
  for (let i = 0; i < 5; i++) {
    const p = (t * .32 + i * .2) % 1
    const x = -42 + 82 * p, y = (i % 2 ? -8 : 8) + Math.sin(p * 10 + i) * 2.7
    c.globalAlpha = Math.sin(p * Math.PI)
    c.fillStyle = '#ffcd65'; leaf(c,x - 2,y,0,4.8,1.5)
    c.fillStyle = '#fff1b0'; leaf(c,x,y,-.8,3.5,1.3)
    c.strokeStyle = '#d7ad59'; c.beginPath(); c.moveTo(x - 7,y + .7); c.lineTo(x - 2.7,y); c.stroke()
    if (i % 2 === 0) {
      c.beginPath()
      for (let k = 0; k < 6; k++) {
        const a = k * tau / 6, px = x - 11 + 2.1 * Math.cos(a), py = y + 2.1 * Math.sin(a)
        if (k) c.lineTo(px, py); else c.moveTo(px, py)
      }
      c.closePath(); c.stroke()
    }
  }
}

function returningTide(c: Brush, t: number) {
  for (let i = 0; i < 3; i++) {
    const p = (t * .23 + i / 3) % 1
    c.save(); c.translate(-39 + 70 * p, 8 + Math.sin(p * tau) * 2)
    c.globalAlpha = .85 * Math.sin(p * Math.PI)
    c.beginPath(); c.moveTo(-10, 1)
    c.bezierCurveTo(-3, 1, -3, -6.5, 3, -7); c.quadraticCurveTo(7, -7.5, 8, -4.4)
    c.bezierCurveTo(4, -7.1, 1, -3.8, 3, -1.4); c.quadraticCurveTo(6, 1.4, 11, 1)
    c.quadraticCurveTo(2.6, 4.5, -10, 1); c.fillStyle = '#4eacb0'; c.fill()
    c.strokeStyle = '#c8f7e7'; c.stroke()
    c.fillStyle = '#e3ffed'; dot(c, 7.2, -7, .62); dot(c,9,-5.9,.38); c.restore()
  }
}

function twinWings(c: Brush, t: number) {
  const beat = .5 + .5 * Math.sin(t * 2.5)
  for (const side of [-1,1]) {
    c.save()
    c.translate(2 + side * Math.sin(t * 1.25) * 7, side * (4.6 + beat * 1.6))
    c.scale(1, side); c.rotate(.12 + .15 * beat)
    c.fillStyle = side === 1 ? '#e9a59d' : '#99e4e5'
    c.globalAlpha = .9
    for (let i = 0; i < 5; i++) {
      leaf(c, 4 - i * 1.1, i * .35, Math.PI - .36 - i * .12 - beat * .16, 19 - i * 1.7, 1.6)
    }
    c.restore()
  }
}

function starKey(c: Brush, t: number) {
  c.translate(-10,0); c.rotate(t * .30)
  c.strokeStyle = '#b7cdf0'; c.globalAlpha = .77
  ring(c,0,0,12.4,12.4,-2.9,-.3); ring(c,0,0,12.4,12.4,.25,2.8)
  c.beginPath()
  for (let i = 0; i < 16; i++) {
    const a = tau * i / 16
    c.moveTo(Math.cos(a)*12.8,Math.sin(a)*12.8)
    c.lineTo(Math.cos(a)*(i%4?13.6:15),Math.sin(a)*(i%4?13.6:15))
  }
  c.stroke()
  const stars = [[-9,-3],[-5,-6],[-1,-5],[1,-1],[5,2],[3,6],[-1,4]]
  c.beginPath()
  stars.forEach(([x,y],i) => { if(i)c.lineTo(x,y); else c.moveTo(x,y) })
  c.stroke(); c.fillStyle = '#ffdea3'
  for(const [x,y] of stars) dot(c,x,y,.77)
}

function violetPrism(c: Brush, t: number) {
  for (let i = 0; i < 4; i++) {
    const p = (t * .23 + i / 4) % 1, side = i%2 ? 1 : -1
    const x = -40 + 70 * p
    c.save(); c.translate(x,side * 7); c.scale(1, side)
    c.globalAlpha = .87 * Math.sin(p * Math.PI)
    c.beginPath(); c.moveTo(-5,0); c.lineTo(1,-2); c.lineTo(3,-.3); c.lineTo(9,-3.6)
    c.strokeStyle = '#d9b0ff'; c.lineWidth = .6; c.stroke()
    c.beginPath(); c.moveTo(1,-2); c.lineTo(2,-4); c.lineTo(5,-5.4)
    c.moveTo(3,-.3); c.lineTo(7,.45); c.lineTo(9,-.4); c.lineWidth = .3; c.stroke()
    c.fillStyle = '#fbdfff'; dot(c,9,-3.6,.6); c.restore()
  }
}

function returningAbyss(c: Brush, t: number) {
  const x = 2 + Math.sin(t*.56)*6
  c.fillStyle = '#12263c'; c.globalAlpha = .81; dot(c,x,1,4)
  for(let arm=0;arm<3;arm++) {
    c.beginPath()
    for(let i=0;i<=34;i++){
      const p=i/34, a=p*4.9 - t*.72 + arm*tau/3, r=2+p*14
      const px=x+Math.cos(a)*r*1.7, py=1+Math.sin(a)*r*.85
      if(i)c.lineTo(px,py); else c.moveTo(px,py)
    }
    c.strokeStyle = ['#7cd4d8','#8bafc4','#d1e7e0'][arm]
    c.lineWidth=.47; c.stroke()
  }
}

function redSilk(c: Brush, t: number) {
  for (const side of [-1,1]) {
    c.beginPath()
    function edge(i:number) {return side * (6 + 4.9 * Math.sin(i/6-t*1.65)) + 1.6*Math.sin(i/3.2+t)}
    for(let i=0;i<=40;i++) {
      const x=-38+i*2, y=edge(i)
      if(i)c.lineTo(x,y); else c.moveTo(x,y)
    }
    for(let i=40;i>=0;i--) c.lineTo(-38+i*2,edge(i)+side*2.1*Math.sin(i*Math.PI/40))
    c.closePath(); c.globalAlpha= .74; c.fillStyle=side===1?'#e66f78':'#ad4564'; c.fill()
    c.globalAlpha=.8; c.strokeStyle=side===1?'#ffd2a0':'#f4afa5'; c.lineWidth=.22; c.stroke()
  }
}

function offsetShadows(c: Brush,t: number) {
  const phase = Math.sin(t*2.1)
  for(const side of [-1,1]){
    c.save(); c.translate(side*phase*7,side*(7+Math.cos(t*2.1)*2))
    c.rotate(side*(.08+.07*phase))
    c.beginPath(); c.moveTo(-27,0); c.lineTo(-18,-1.1); c.lineTo(12,-1.4)
    c.quadraticCurveTo(23,-2,35,-3.6); c.quadraticCurveTo(23,1.6,11,2)
    c.lineTo(-18,1); c.closePath(); c.fillStyle = side===1?'#a393ca':'#b9d8ee'; c.globalAlpha=.47; c.fill()
    c.strokeStyle=side===1?'#d9b3ff':'#d3edf4'; c.globalAlpha=.74; c.stroke(); c.restore()
  }
}

export const chapterThreeAuras = {
  guhong: loneGoose, duanbei: brokenStele, fengzhen: needleSwarm, huichao: returningTide,
  biyi: twinWings, xingyao: starKey, zileng: violetPrism, guixu: returningAbyss,
  hongchou: redSilk, cuoying: offsetShadows,
}
