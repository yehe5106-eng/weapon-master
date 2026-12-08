import { dot, leaf, ring, tau, type Brush } from './aura-brush.ts'

function mountainLoad(c: Brush, t: number) {
  const ridge = [[-41,6],[-32,3],[-26,-1],[-21,1],[-12,-6],[-7,-4],[3,-12],[10,-7],[14,-8],[22,-1],[27,-3],[38,5]]
  for (let layer=0; layer<2; layer++) {
    c.save(); c.translate(Math.sin(t*.55+layer)*3, (layer?8:0)+Math.cos(t*.65+layer)*1.1)
    c.beginPath()
    ridge.forEach(([x,y],i)=>{if(i)c.lineTo(x,y);else c.moveTo(x,y)})
    c.strokeStyle=layer?'#d0b884':'#98b8a1'; c.globalAlpha=.86; c.stroke()
    c.lineTo(38,8); c.lineTo(-41,8); c.closePath()
    c.fillStyle=layer?'#6a796c':'#627d83'; c.globalAlpha=.29; c.fill()
    c.restore()
  }
}

function lastLeaf(c: Brush, t: number) {
  const a=t*.93, x=4+19*Math.sin(a), y=-10.9+3.5*Math.cos(a)
  c.translate(x,y); c.rotate(-.6+.33*Math.sin(a))
  c.fillStyle='#bf9c57'; c.globalAlpha=.8; leaf(c,-7,0,0,14,4.4)
  c.strokeStyle='#fae3a9'; c.lineWidth=.35
  c.beginPath(); c.moveTo(-8,0); c.quadraticCurveTo(-1,1,7,0)
  for(let i=0;i<4;i++) {
    const u=-4+i*2, length=Math.sin((i+1)*Math.PI/5)*2.9
    c.moveTo(u, .3); c.lineTo(u+2, -length)
    c.moveTo(u, .3); c.lineTo(u+2.2, length*.7)
  }
  c.stroke(); c.fillStyle='#fff5d7'; dot(c, 5*Math.sin(a*1.4),.2,.7)
}

function eveningCloud(c: Brush, t: number) {
  for(let i=0;i<3;i++) {
    const x=Math.sin(t*.52+i)*9, y=(i-1)*6.8
    c.beginPath(); c.moveTo(-36+x,y+1.1)
    c.bezierCurveTo(-25+x,y+1,-17+x,y-2,-11+x,y-1.3)
    c.quadraticCurveTo(-5+x,y-5.4,4+x,y-2.3); c.quadraticCurveTo(14+x,y-3.2,19+x,y-.75)
    c.lineTo(33+x,y-.3); c.quadraticCurveTo(8+x,y+.55,-36+x,y+1.1)
    c.fillStyle=['#d18091','#ef926f','#fbc984'][i]; c.globalAlpha=.77; c.fill()
  }
  const birdX=18+Math.sin(t*.71)*10, birdY=-11+Math.cos(t*.71)*1.7
  c.strokeStyle='#ffe3c1'; c.globalAlpha=.86; c.lineWidth=.75
  c.beginPath(); c.moveTo(birdX-4,birdY-1.6); c.quadraticCurveTo(birdX-1,birdY-1.9,birdX,birdY+.9)
  c.quadraticCurveTo(birdX+1.3,birdY-1.6,birdX+4,birdY-1.1); c.stroke()
}

function twinLotus(c: Brush, t: number) {
  for(const side of [-1,1]) {
    c.save(); c.translate(side*15, side*9.6+Math.sin(t*1.1)*.7)
    c.rotate(side*.08)
    const bloom=.57+.43*Math.sin(t*1.5+side*.35)
    for(let i=-2;i<=2;i++) {
      const angle=-Math.PI/2+i*(.24+.34*bloom)
      c.fillStyle=i===0?'#ffdead':Math.abs(i)===1?'#edac9f':'#ce8990'; c.globalAlpha=.9
      leaf(c,0,0,angle,6.6-Math.abs(i)*.55,1.6)
    }
    c.fillStyle='#efd495'; dot(c,0,-.6,1); c.restore()
  }
}

function cloudLock(c: Brush, t: number) {
  for(let i=0;i<5;i++) {
    const x=-31+i*15+Math.sin(t*.88+i*.6)*2.8, y=(i%2?6.5:-6.5)
    c.save(); c.translate(x,y); c.rotate((i%2?-.24:.24)+Math.sin(t*1.1+i)*.11)
    c.strokeStyle=i%2?'#d5ccea':'#a8d8df'; c.globalAlpha=.85; c.lineWidth=.55
    c.beginPath(); c.moveTo(-5,1.2); c.quadraticCurveTo(-8,.3,-6.2,-2)
    c.quadraticCurveTo(-5,-4,-2.7,-2.9); c.bezierCurveTo(-1.5,-7,4,-6,3.6,-2.2)
    c.bezierCurveTo(8,-3.4,8,1.9,4,2); c.lineTo(-3,2); c.quadraticCurveTo(-5.5,2,-5,0)
    c.quadraticCurveTo(-4.7,-1.1,-3.6,-.8); c.stroke()
    ring(c,5.9,0,3.5,1.45,-.64,Math.PI*1.27); c.restore()
  }
}

function tidePearl(c: Brush, t: number) {
  const y=-9.2+1.6*Math.sin(t*1.7), x=11+4.5*Math.sin(t*.63)
  c.fillStyle='#7ec7ce'; c.globalAlpha=.18; dot(c,x,y,4.9)
  c.fillStyle='#b5e5e7'; c.globalAlpha=.93; dot(c,x,y,2.65)
  c.fillStyle='#f9ffe7'; dot(c,x-.66,y-.85,.87)
  for(let i=0;i<3;i++) {
    const p=(t*.32+i/3)%1
    c.strokeStyle=i%2?'#a5e3dc':'#70c1d1'; c.globalAlpha=(1-p)*.91; c.lineWidth=.47
    ring(c,x,7+Math.sin(t*.88)*1.4,6+25*p,1.5+6*p,0,Math.PI)
  }
}

function fireflyRiver(c: Brush, t: number) {
  for(let i=0;i<18;i++) {
    const p=(t*.13+i/18)%1, wiggle=t*.91+i*2.4
    const x=-45+90*p, y=Math.sin(p*8.5+t*.72)*8.4+Math.cos(wiggle)*2.15
    const pulse=(.5+.5*Math.sin(wiggle*1.64))*Math.sin(p*Math.PI)
    c.fillStyle=i%3?'#b7f4c3':'#e3f3a9'; c.globalAlpha=.17*pulse; dot(c,x,y,1.55)
    c.globalAlpha=.96*pulse; dot(c,x,y,.55+i%3*.12)
  }
}

function mirrorLake(c: Brush, t: number) {
  const horizon=2.3+Math.sin(t*.74)*.8
  const peaks=[[-35,0],[-29,-1],[-24,-4],[-20,-3],[-15,-7],[-12,-5],[-8,-9],[-2,-3],[4,-2],[7,-4],[14,-.5],[24,0]]
  for(const side of [-1,1]) {
    c.strokeStyle=side===1?'#b8ddeb':'#6aafc4'; c.globalAlpha=side===1?.9:.62; c.lineWidth=.48
    c.beginPath()
    peaks.forEach(([x,y],i)=>{
      const shimmer=side===1?0:Math.sin(t*2+i*.85)*.7
      if(i)c.lineTo(x+shimmer,horizon+side*y); else c.moveTo(x,horizon)
    })
    c.stroke()
  }
  c.strokeStyle='#d0eff5'; c.globalAlpha=.8
  c.beginPath(); c.moveTo(-43,horizon); c.lineTo(39,horizon); c.stroke()
  const p=(t*.29)%1
  c.globalAlpha=(1-p)*.9; ring(c,18,horizon+5,2+10*p,.45+1.4*p)
}

function thirdWatchSnow(c: Brush, t: number) {
  for(let i=0;i<3;i++) {
    c.save(); c.translate(-23+i*23+Math.sin(t*.74+i)*2.4,(i%2?-9:9)+Math.cos(t*.82+i)*2.5)
    c.rotate(t*(i%2?-.28:.34)+i)
    c.strokeStyle='#def6ff'; c.globalAlpha=.9; c.lineWidth=.42; c.beginPath()
    for(let arm=0;arm<6;arm++) {
      const a=arm*tau/6, dx=Math.cos(a), dy=Math.sin(a)
      c.moveTo(0,0); c.lineTo(4.2*dx,4.2*dy)
      for(const side of [-1,1]) {
        c.moveTo(2.15*dx,2.15*dy)
        c.lineTo(3.25*dx-side*1.05*dy,3.25*dy+side*1.05*dx)
      }
    }
    c.stroke(); c.restore()
  }
}

function wordlessVoid(c: Brush, t: number) {
  // Two incomplete brush lines leave the centre hollow; a gold nib follows the ink.
  for(const side of [-1,1]) {
    const p=(t*.21+(side===1?.5:0))%1
    c.save(); c.scale(1,side); c.globalAlpha=.43+.42*Math.sin(p*Math.PI)
    c.beginPath(); c.moveTo(-23,5)
    c.bezierCurveTo(-11,3.8,9,7,35,1.5); c.quadraticCurveTo(25,7.5,5,8.2)
    c.bezierCurveTo(-7,8.7,-9,5.7,-23,5)
    c.fillStyle='#161623'; c.fill()
    c.strokeStyle='#d1aa72'; c.lineWidth=.4; c.stroke()
    const x=-27+p*65, y=4.6+3.4*Math.sin(p*Math.PI)
    c.fillStyle='#fde2a8'; leaf(c,x-4,y,-.09,7,.74); c.restore()
  }
}

export const chapterFourAuras = {
  fushan: mountainLoad, cangye: lastLeaf, luoxia: eveningCloud, shuangshenglian: twinLotus,
  suoyun: cloudLock, guanchao: tidePearl, yinghe: fireflyRiver, jinghu: mirrorLake,
  sangengxue: thirdWatchSnow, wuzi: wordlessVoid,
}
