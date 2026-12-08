import { weapons, type WeaponId } from './catalog'
import { drawWeapon, originalImage } from './weapon-art'

type PaintedId = { [K in WeaponId]: 'art' extends keyof typeof weapons[K] ? never : K }[WeaponId]

// The later chapters are painted in native sword coordinates. Each reveal has its
// own engraved seal and enamel, fitted inside the blade without filling cutouts.
const seals: Record<PaintedId, [string,string]> = {
  mozhu:['#d3d68b','M1 15Q17 13 30 2 M9 13Q7 4 16 3Q15 9 9 13 M19 9Q25 11 29 7'],
  chenzhong:['#ffd889','M4 14Q9 12 9 6Q15 0 21 6Q21 12 27 14Z M12 16Q16 21 20 16'],
  yudeng:['#ffd29c','M1 10Q12 -1 23 9L30 3V16L23 10Q11 20 1 10Z M8 8L9 8'],
  hejing:['#f8dcc0','M2 14Q16 14 17 7Q17 0 23 3L29 5L22 6Q24 17 7 16 M6 13L1 7'],
  rishi:['#ffd27d','M3 10A8 8 0 1 0 19 9A6 6 0 0 1 9 3 M22 3L27 1 M23 10H31 M22 15L29 18'],
  huilang:['#c9ede1','M1 15V3H26V13H7V7H21V10H12'],
  hupo:['#ffe594','M2 17Q6 2 28 2Q23 15 2 17Z M3 16L23 5 M10 13L11 7 M15 10L22 11'],
  zhulong:['#ffbe87','M1 10Q9 0 17 7T31 5 M2 12Q12 19 19 12T29 11 M17 9L20 7L22 9L20 12Z'],
  qiushui:['#b4f8ef','M0 6Q8 1 15 6T31 6 M1 11Q8 6 15 11T30 11 M4 16Q10 12 18 15'],
  yueya:['#ffe5b9','M27 2Q6 8 8 15Q15 20 24 13Q4 24 2 12Q5 3 27 2Z'],
  guhong:['#ffddbc','M0 12Q7 1 15 10Q19 2 31 3Q21 7 16 15Q9 7 0 12Z'],
  duanbei:['#edd99b','M5 2H25L22 7L26 8V16H5Z M9 6H17 M11 10H20 M9 13H15'],
  fengzhen:['#ffe68c','M0 10L11 5L19 8L30 4L19 12L12 11L4 15Z'],
  huichao:['#c6eeee','M1 14Q8 1 17 5Q23 11 15 11Q20 17 30 8 M3 17Q14 12 22 15'],
  biyi:['#f6c4b0','M15 16Q2 14 1 3Q13 4 15 16Z M17 16Q20 3 31 1Q31 11 17 16Z'],
  xingyao:['#ffe5a0','M2 7L6 3L11 7L6 12Z M11 7H29V12H25V9H21V14H17'],
  zileng:['#ebc7ff','M2 10L12 3L29 7L18 16Z M12 3L15 10L29 7 M15 10L18 16'],
  guixu:['#bca8ef','M2 10Q9 0 19 4T27 14Q18 20 11 12Q9 6 18 8Q22 10 18 13'],
  hongchou:['#ffbf9c','M0 15Q7 -1 17 6T31 3 M2 17Q10 3 17 9T29 8'],
  cuoying:['#d3cbff','M1 13L17 4L23 4L8 13Z M12 16L25 9L31 9L20 16Z'],
  fushan:['#ffd29c','M0 16L10 5L15 10L21 2L31 16 M8 16L13 11L18 16'],
  cangye:['#cff4aa','M1 15Q9 1 30 3Q21 16 1 15Z M2 15L26 5 M12 11L13 6'],
  luoxia:['#ffe0ad','M1 13Q8 13 10 9Q10 3 15 5Q20 1 22 7Q29 7 29 11H17 M4 16H22'],
  shuangshenglian:['#ffcfdb','M15 16Q3 15 1 6Q10 7 15 16Q11 9 16 1Q22 8 17 16Q22 6 31 5Q28 15 15 16Z'],
  suoyun:['#cdefbd','M0 13Q8 5 13 10T23 11Q29 10 27 5Q24 1 20 4 M4 16Q12 12 17 15'],
  guanchao:['#c3eeff','M0 14Q12 -1 22 6Q16 4 16 10Q21 16 31 9 M2 17Q12 11 19 15'],
  yinghe:['#e1ffaf','M2 13L7 8L12 11L18 4L24 7L30 2 M7 5V11 M15 4H21 M24 5V9'],
  jinghu:['#e6f7ff','M2 8L9 3L14 6L19 2L29 8Z M3 11H27 M7 14H22 M12 17H18'],
  sangengxue:['#eff9ff','M7 2L24 16 M7 16L24 2 M2 9H29 M7 6L10 9L7 12 M23 6L20 9L23 12'],
  wuzi:['#eee5ff','M1 10Q9 8 14 2L12 8L30 6Q20 10 15 16L18 10Z'],
}
// Level the centreline of the grip in the photographed skins before modelling.
// The paired swallows turn together around the axis between their two hilts.
const gripAngles: Partial<Record<WeaponId, number>> = {
  qinghe: 5.5, bailu: 6, zhenyue: 5, wumen: 7, queling: 4, yangui: 7,
  tongqian: 0, bingya: 5, suixing: 4.5,
}
const normalSteps = 1024
const diffuseLight = new Float32Array(normalSteps)
const reflectedLight = new Float32Array(normalSteps)
for (let i = 0; i < normalSteps; i++) {
  const direction = i * 2 * Math.PI / normalSteps
  const y = Math.sin(direction), z = Math.cos(direction)
  diffuseLight[i] = .65 + .40 * Math.max(0, -y * .44 + z * .89)
  reflectedLight[i] = .20 * Math.max(0, -y * .23 + z * .973) ** 22
}
function surface(width:number,height:number) {
  const c=document.createElement('canvas')
  c.width=width; c.height=height
  return c
}
function bounds(c: HTMLCanvasElement) {
  const {width,height}=c, data=c.getContext('2d')!.getImageData(0,0,width,height).data
  let x0=width,y0=height,x1=0,y1=0
  for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
    if(data[(y*width+x)*4+3]<32) continue
    x0=Math.min(x0,x); x1=Math.max(x1,x); y0=Math.min(y0,y); y1=Math.max(y1,y)
  }
  return {x:x0,y:y0,w:x1-x0+1,h:y1-y0+1}
}
async function skin(id: WeaponId) {
  const image=originalImage(id,'tianzhu')
  const art=surface(900,500), c=art.getContext('2d',{willReadFrequently:true})!
  if(image) {
    await image.decode()
    const scale=Math.min((art.width-80)/image.naturalWidth,(art.height-100)/image.naturalHeight)
    const w=image.naturalWidth*scale, h=image.naturalHeight*scale
    c.translate(art.width/2,art.height/2)
    c.rotate((gripAngles[id] ?? 0)*Math.PI/180)
    c.drawImage(image,-w/2,-h/2,w,h)
  } else {
    c.save(); c.translate(280,240); c.scale(4,4)
    drawWeapon(c,id,'tianzhu',0,1,1)
    c.restore()
    const [enamel,design]=seals[id as PaintedId]
    const seal=new Path2D(design)
    c.save(); c.globalCompositeOperation='source-atop'
    c.translate(280+4*31,240-4*5); c.scale(4.3,2.5)
    c.strokeStyle='#473a32'; c.lineWidth=1.6; c.stroke(seal)
    c.translate(0,-.5); c.strokeStyle=enamel; c.lineWidth=.8; c.stroke(seal)
    c.restore()
  }
  const b=bounds(art), width=600, height=Math.max(1,Math.round(width*b.h/b.w))
  const texture=surface(width,height)
  texture.getContext('2d')!.drawImage(art,b.x,b.y,b.w,b.h,0,0,width,height)
  return {texture,guard:image ? .265 : (280-b.x)/b.w}
}

// A closed cross-section at every longitudinal station. Each opaque run has its
// own two faces, bevel and spine, so apertures and detached blades stay open.
export async function revealModel(id: WeaponId) {
  const {texture,guard}=await skin(id)
  const width=texture.width, height=texture.height
  const rgba=texture.getContext('2d')!.getImageData(0,0,width,height).data
  const kind=weapons[id].kind
  const heavy=kind==='重剑'||kind==='阔剑', crystal=kind==='晶刃'
  const edgeDepth=heavy?5:crystal?3.4:2.1
  const facets:number[]=[], rows=new Uint32Array(width+1)
  // Each facet stores its endpoints in (transverse, depth), an outward normal
  // and its sampled surface colour. Edge walls remain visible at quarter turns.
  function facet(y0:number,z0:number,y1:number,z1:number,p:number,finish:number) {
    const dy=y1-y0,dz=z1-z0, len=Math.hypot(dy,dz)
    if(!len)return
    const normal=Math.round(Math.atan2(-dz,dy)*normalSteps/(2*Math.PI))
    facets.push(y0,z0,y1,z1,normal,rgba[p]*finish,rgba[p+1]*finish,rgba[p+2]*finish,rgba[p+3])
  }
  let axisSum=0, axisN=0
  for(let x=0;x<width;x++) {
    rows[x]=facets.length
    let y=0
    while(y<height) {
      const offset=(v:number)=>(v*width+x)*4
      while(y<height && rgba[offset(y)+3]<36)y++
      const first=y
      while(y<height && rgba[offset(y)+3]>=36)y++
      if(first===y)continue
      const last=y, diameter=last-first, center=(first+last)/2
      const along=x/width, grip=along<guard-.055, crossguard=!grip && along<guard+.075
      if(along>.11&&along<.24){axisSum+=center*diameter;axisN+=diameter}
      const half=diameter/2
      const wall=Math.min(half*.42,grip?1:crossguard?4:edgeDepth)
      const radius=grip?Math.min(half,13):crossguard?Math.min(half*.77,16):Math.min(half*.64,heavy?12:crystal?10:7)
      function depth(v:number) {
        const u=(v-center)/half
        const shape=grip||crossguard?Math.sqrt(Math.max(0,1-u*u)):Math.max(0,1-Math.abs(u+.13))
        return wall+radius*shape
      }
      let depth0=depth(first)
      for(let v=first;v<last;v++) {
        const depth1=depth(v+1), p=offset(v)
        facet(v,depth0,v+1,depth1,p,1)
        facet(v+1,-depth1,v,-depth0,p,.94)
        depth0=depth1
      }
      facet(first,-depth(first),first,depth(first),offset(first),.86)
      facet(last,depth(last),last,-depth(last),offset(last-1),.82)
    }
  }
  rows[width]=facets.length
  const mesh=Float32Array.from(facets)
  const axis=axisN?axisSum/axisN:height/2
  const radius=Math.ceil(Math.max(axis,height-axis)+26)
  const frame=surface(width,2*radius+2), cx=frame.getContext('2d')!
  const pixels=cx.createImageData(frame.width,frame.height), dest=pixels.data
  const buffer=new Float32Array(frame.height)
  let lastAngle=NaN
  function render(angle:number) {
    if(angle===lastAngle)return frame
    lastAngle=angle
    const co=Math.cos(angle),si=Math.sin(angle)
    const rotation=Math.round(angle*normalSteps/(2*Math.PI))
    dest.fill(0)
    for(let x=0;x<width;x++) {
      buffer.fill(-Infinity)
      for(let i=rows[x];i<rows[x+1];i+=9) {
        const a=mesh[i]-axis, za=mesh[i+1], b=mesh[i+2]-axis, zb=mesh[i+3]
        const start=radius+a*co+za*si,end=radius+b*co+zb*si
        if(end<=start)continue // backface of this closed section
        const lo=Math.ceil(start-.5),hi=Math.ceil(end-.5)
        if(lo===hi)continue
        const z0=za*co-a*si,slope=((zb*co-b*si)-z0)/(end-start)
        const normal=(mesh[i+4]+rotation)&(normalSteps-1)
        const light=diffuseLight[normal], glint=reflectedLight[normal]
        const r=mesh[i+5]*light+glint*160, g=mesh[i+6]*light+glint*133, bcol=mesh[i+7]*light+glint*94
        for(let v=lo;v<hi;v++) {
          const depth=z0+(v+.5-start)*slope
          if(depth<buffer[v])continue
          buffer[v]=depth
          const p=(v*width+x)*4
          dest[p]=r;dest[p+1]=g;dest[p+2]=bcol;dest[p+3]=mesh[i+8]
        }
      }
    }
    cx.putImageData(pixels,0,0)
    return frame
  }
  // Fit around the optical centre, while keeping the spin axis through the grip.
  const offset=height/2-axis
  const middle=Math.round(width*.53)
  let hitX=middle, hitY=height/2, best=0
  for (let distance=0; !best && distance<width/3; distance++) {
    for (const x of [middle-distance,middle+distance]) {
      let run=0
      for (let y=0; y<=height; y++) {
        if (y<height && rgba[(y*width+x)*4+3]>104) { run++; continue }
        if (run>best) { hitX=x; hitY=y-run/2; best=run }
        run=0
      }
      if (best) break
    }
  }
  // The upper face at the contact station is above the centre of its section.
  const half=best/2
  const hitDepth=Math.min(half*.42,edgeDepth) + Math.min(half*.64,heavy?12:crystal?10:7)*.87
  return {render,width,radius,offset,hitX,hitY:hitY-axis,hitDepth}
}
export type RevealModel = Awaited<ReturnType<typeof revealModel>>
