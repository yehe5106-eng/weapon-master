import { weapons, type WeaponId } from './catalog'
import { drawWeapon, originalImage } from './weapon-art'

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
