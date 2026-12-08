import { line, poly, rect } from '../sprite'

// Two miniature workshop signs, drawn on a fixed pixel grid like the forge's other icons.
export function paintWorkyard(canvas: HTMLCanvasElement, melting: boolean) {
  const c = canvas.getContext('2d')!
  canvas.width = 216
  canvas.height = 77
  const sky = c.createLinearGradient(0, 0, 0, 77)
  sky.addColorStop(0, melting ? '#29242c' : '#202d33')
  sky.addColorStop(1, melting ? '#704633' : '#435552')
  c.fillStyle = sky
  c.fillRect(0, 0, 216, 77)
  poly(c,'#303038',0,48,21,36,31,42,53,24,72,42,98,22,133,43,153,24,177,41,193,30,216,45,216,77,0,77)
  poly(c,'#252a30',0,50,24,43,39,48,68,34,86,45,112,35,132,47,165,34,186,42,202,38,216,45,216,77,0,77)
  rect(c,'#27282b',0,58,216,19)
  if (melting) {
    // A tilted crucible pours into a row of ingot moulds.
    const heat = c.createRadialGradient(109,48,2,109,48,60)
    heat.addColorStop(0,'#ee9a4e99'); heat.addColorStop(1,'#f1913700')
    c.fillStyle=heat; c.fillRect(49,0,120,77)
    rect(c,'#51453e',16,53,52,6); rect(c,'#322c2b',18,59,7,11)
    rect(c,'#322c2b',59,59,7,11)
    for (const [x,y] of [[24,48],[40,48],[32,43]]) {
      poly(c,'#9caaa4',x,y,x+11,y,x+15,y+3,x+1,y+3)
      rect(c,'#566b70',x+1,y+3,14,4)
    }
    for(const x of [130,152,174]) {
      poly(c,'#141b20',x-8,59,x+5,57,x+12,62,x+10,67,x-6,67)
      poly(c,'#b77746',x-6,60,x+5,59,x+9,62,x-3,64)
    }
    line(c,'#cf6c38',108,28,129,56,4); line(c,'#ffba57',108,28,128,58,3); line(c,'#ffdf87',110,31,127,58)
    poly(c,'#422c27',68,25,85,13,111,22,113,29,105,31,100,49,87,55,76,50)
    poly(c,'#a06546',71,27,85,18,108,23,103,28,85,33)
    poly(c,'#ffab51',77,25,86,20,105,24,102,27,86,30)
    poly(c,'#fcd283',82,24,88,22,103,24,94,25)
    poly(c,'#624e46',73,30,85,35,102,31,96,46,87,50,79,46)
    line(c,'#987158',74,34,98,39,2); line(c,'#37363b',69,37,86,55,3)
    line(c,'#87817c',50,45,80,37,3)
    for (const [x,y] of [[91,10],[97,15],[114,14],[120,32],[122,51],[133,52],[136,56],[106,8]]) rect(c,'#fbbe71',x,y,2,2)
  } else {
    for(const [x,y,s] of [[47,58,7],[156,55,8],[166,63,5],[179,58,4],[68,40,4]]) {
      poly(c,'#707975',x-s,y,x,y-s,x+s,y-2,x+s-2,y+2,x-s+2,y+3)
      line(c,'#959789',x-s+2,y-1,x-1,y-s+1)
    }
    for(let i=0;i<4;i++) {
      c.beginPath(); c.ellipse(106,52,36-i*7,12-i*2.2,0,0,Math.PI*2)
      c.fillStyle=['#51433c','#93664b','#bd8053','#383032'][i]; c.fill()
    }
    for(let i=0;i<34;i++){
      const angle=i*.33, r=4+i*.93, x=105+Math.cos(angle)*r, y=51+Math.sin(angle)*r*.29
      rect(c,i%3?'#bd8252':'#e3ae6a',x,y,3,1)
    }
    line(c,'#555f5b',176,48,188,30,2); rect(c,'#818c81',183,29,12,3)
  }
}
