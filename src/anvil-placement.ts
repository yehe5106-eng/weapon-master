// Placement in the coordinate system of the 1710 × 920 forge background.
type Point = { x: number; y: number }
type Scene = Point & { width: number; height: number }
type Image = HTMLCanvasElement | HTMLImageElement
type Pixels = { w: number; h: number; rgba: Uint8ClampedArray }
type Profile = { guard: number; strike: number; blade: number; edge?: number }
export type AnvilSource = {
  image: Image
  companion?: HTMLCanvasElement
  profile: string
  // Coordinates in the painter's full-resolution sprite. PNG profiles use visible fractions.
  guardX?: number
  frameKey?: (sway: number,time: number,motion: number)=>number
  contact?: Point
  animate?: (sway: number, time: number, motion: number) => HTMLCanvasElement
}
const W = 1710, H = 920
const face = [[592,540],[1016,503],[1100,526],[655,566]]
const lengthSlope = -.086
const quality = 1.35
// Orthographic depth foreshortening of the whole anvil plane.
const faceDepth = .60
const defaults: Profile = { guard: .27, strike: .55, blade: 451 }
const profiles: Record<string, Profile> = {
  qinghe: {guard:.28, strike:.58, blade:453},
  bailu: {guard:.25, strike:.56, blade:450},
  zhenyue: {guard:.23, strike:.54, blade:451, edge:3},
  wumen: {guard:.27, strike:.54, blade:451, edge:3},
  queling: {guard:.27, strike:.56, blade:454},
  xianyue: {guard:.27, strike:.55, blade:445},
  yangui: {guard:.26, strike:.54, blade:420},
  tongqian: {guard:.28, strike:.57, blade:450},
  bingya: {guard:.27, strike:.57, blade:452},
  suixing: {guard:.28, strike:.47, blade:455},
  short: {guard:.27, strike:.55, blade:348},
  needle: {guard:.25, strike:.58, blade:460},
}
function canvas(w: number,h: number) {
  const c = document.createElement('canvas')
  c.width = Math.ceil(w)
  c.height = Math.ceil(h)
  return c
}
function pixels(image: Image): Pixels | null {
  if (image instanceof HTMLImageElement) {
    if (!image.complete || !image.naturalWidth) return null
    const ratio = Math.min(1, 1200 / image.naturalWidth)
    const work = canvas(image.naturalWidth * ratio,image.naturalHeight * ratio)
    const ctx = work.getContext('2d', {willReadFrequently:true})!
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(image,0,0,work.width,work.height)
    image = work
  }
  const {width:w,height:h} = image
  return {w,h,rgba:image.getContext('2d')!.getImageData(0,0,w,h).data}
}
// Swallow pairs are two physical objects in a single transparent PNG. Find their actual
// connected shapes, retaining the tassels and the antialiased edges of each silhouette.
function separatePair(pix: Pixels) {
  const {w,h,rgba}=pix,n=w*h;
  const label=new Int32Array(n),work=new Int32Array(n),parts=[];
  let id=0;
  for (let p=0;p<n;p++) {
    if (label[p] || rgba[4*p+3]<55) continue;
    const tag=++id;let lo=0,hi=1,sumY=0;work[0]=p;label[p]=tag;
    while (lo<hi) {
      const k=work[lo++],x=k%w,y=Math.floor(k/w);sumY+=y;
      if (x>0) add(k-1); if(x+1<w) add(k+1);
      if (y>0) add(k-w); if(y+1<h) add(k+w);
      function add(q: number){if(!label[q] && rgba[q*4+3]>=55){label[q]=tag;work[hi++]=q;}}
    }
    if(hi>n*.009)parts.push({tag,size:hi,cy:sumY/hi});
  }
  if(parts.length<2)return [null];
  const ordered=parts.sort((a,b)=>b.size-a.size).slice(0,2).sort((a,b)=>a.cy-b.cy);
  const regions=ordered.map(part=> {
    const selected=new Uint8Array(n);
    // Include a narrow fringe: otherwise a 55/255 alpha cutoff creates rough edges.
    for(let k=0;k<n;k++)if(label[k]===part.tag) selected[k]=1;
    for(let pass=0;pass<3;pass++){
      const value=pass+1;
      for(let k=w+1;k<n-w-1;k++) {
        if(!selected[k] && rgba[4*k+3]>4 &&
           (selected[k-1]===value||selected[k+1]===value||selected[k-w]===value||selected[k+w]===value))selected[k]=value+1;
      }
    }
    return selected;
  });
  return regions;
}
function geometry(pix: Pixels,mask: Uint8Array | null) {
  const {w,h,rgba}=pix;
  let x0=w,y0=h,x1=-1,y1=-1;
  for(let p=0;p<w*h;p++){
    if((mask&&!mask[p]) || rgba[p*4+3]<60)continue;
    const x=p%w,y=Math.floor(p/w);if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
  }
  if(x1<=x0||y1<=y0)return null;
  // Locate the opaque middle of a column, rather than the bounding-box midpoint.
  // This skips holes/gaps and never places an impact in a transparent part.
  function solidAt(fraction: number){
    const start=Math.round(x0+(x1-x0)*fraction);
    for(let delta=0;delta<=Math.ceil((x1-x0)*.10);delta++){
      for(const x of delta?[start+delta,start-delta]:[start]){
        if(x<x0||x>x1)continue;
        let bestStart=-1,bestLen=0,run=0;
        for(let y=y0;y<=y1+1;y++){
          const k=y*w+x,visible=y<=y1&&(!mask||mask[k])&&rgba[4*k+3]>105;
          if(visible){run++;continue;}
          if(run>bestLen){bestLen=run;bestStart=y-run;}run=0;
        }
        if(bestLen>1)return {x,y:bestStart+(bestLen-1)*.5};
      }
    }
    return null;
  }
  return {x0,x1,y0,y1,solidAt};
}
// Rotate the source onto its longitudinal axis before tilting the entire sword
// onto the face. A single plane keeps straight edges straight across the guard.
function makeTransform(geo: NonNullable<ReturnType<typeof geometry>>, profile: Profile,
    index: number, count: number, nativeGuard?: number, companionScale=.83) {
  const guardX = nativeGuard ?? geo.x0 + (geo.x1 - geo.x0) * profile.guard
  const root = geo.solidAt(.38), far = geo.solidAt(.85), seat = geo.solidAt(profile.strike)
  if (!root || !far || !seat) return
  const sourceAngle = nativeGuard === undefined ? Math.atan2(far.y - root.y, far.x - root.x) : 0
  const front = count === 2 && index === 1
  const guardOnAnvil = count === 2 ? (front ? 640 : 585) : 605
  const length = profile.blade * (front ? companionScale : 1)
  const alongScale = length / Math.max(1, geo.x1 - guardX)
  const scale = alongScale * Math.cos(sourceAngle)
  const x = guardOnAnvil + (seat.x - guardX) * alongScale
  const y = 555 + lengthSlope * (x - 624) + (count === 2 ? (front ? 5.4 : -5.9) : 0)
  const degrees = 180 / Math.PI
  return new DOMMatrix().translate(x,y).rotate(Math.atan(lengthSlope) * degrees)
    .scale(scale,scale * faceDepth).rotate(-sourceAngle * degrees).translate(-seat.x,-seat.y)
}

function maskedBlade(pix: Pixels, mask: Uint8Array) {
  const image = canvas(pix.w,pix.h)
  const c = image.getContext('2d')!
  const data = c.createImageData(pix.w,pix.h)
  data.data.set(pix.rgba)
  for (let i=0;i<mask.length;i++) {
    if (!mask[i]) data.data[i*4+3] = 0
  }
  c.putImageData(data,0,0)
  return image
}

function projectLayer(image: Image, {w,h}: Pixels, pose: DOMMatrix, clip: Scene) {
  const layer = canvas(clip.width*quality,clip.height*quality)
  const c = layer.getContext('2d')!
  function update(frame: Image) {
    c.resetTransform()
    c.clearRect(0,0,layer.width,layer.height)
    c.scale(layer.width/clip.width,layer.height/clip.height)
    c.translate(-clip.x,-clip.y)
    c.transform(pose.a,pose.b,pose.c,pose.d,pose.e,pose.f)
    c.imageSmoothingQuality = 'high'
    c.drawImage(frame,0,0,w,h)
  }
  update(image)
  return {layer,update}
}

function tint(target: HTMLCanvasElement, image: HTMLCanvasElement, color: string | CanvasGradient) {
  const c=target.getContext('2d')!
  c.globalCompositeOperation='copy'
  c.drawImage(image,0,0)
  c.globalCompositeOperation='source-in'
  c.fillStyle=color
  c.fillRect(0,0,target.width,target.height)
  c.globalCompositeOperation='source-over'
}
function supported(point: Point) {
  return face.every(([ax,ay],i)=>{
    const [bx,by]=face[(i+1)%face.length]
    return (bx-ax)*(point.y-ay)-(by-ay)*(point.x-ax)>0
  })
}
function prepare(source: AnvilSource) {
  const base=pixels(source.animate ? source.animate(0,0,1) : source.image)
  if (!base) return
  const profile=profiles[source.profile] || defaults
  const parts=source.companion
    ? [{image:source.image,pix:base,mask:null},{image:source.companion,pix:pixels(source.companion)!,mask:null}]
    : (source.profile==='yangui' ? separatePair(base) : [null]).map(mask=>({image:source.image,pix:base,mask}))
  const projected: {image: Image; pix: Pixels; pose: DOMMatrix}[]=[]
  let hit: Point | undefined, backLength=0
  for (const [i,{image,pix,mask}] of parts.entries()) {
    const geo=geometry(pix,mask)
    if (!geo) continue
    const bladeLength=geo.x1-(source.guardX ?? geo.x0)
    if (i===0) backLength=bladeLength
    const relativeLength=source.companion ? bladeLength/backLength : .83
    const pose=makeTransform(geo,profile,i,parts.length,source.guardX,relativeLength)
    if (!pose) continue
    projected.push({image:mask ? maskedBlade(pix,mask) : image,pix,pose})
    const contact=source.contact
    const candidates=[profile.strike,.55,.48,.65,.72,.81].map(geo.solidAt)
    if (contact) {
      const offset=Math.round(contact.y)*pix.w+Math.round(contact.x)
      if ((!mask || mask[offset]) && pix.rgba[offset*4+3]>105) candidates.unshift(contact)
    }
    for (const point of candidates) {
      if (!point || hit) continue
      const candidate=pose.transformPoint(point)
      if (supported(candidate)) hit=candidate
    }
  }
  if (!hit) return
  // Measure the complete source rectangle, including the animation envelope and
  // hanging ornaments. Clipping to the face applies only to the contact shadow.
  const corners = projected.flatMap(({pix,pose}) =>
    [[0,0],[pix.w,0],[0,pix.h],[pix.w,pix.h]].map(([x,y])=>pose.transformPoint({x,y})))
  const xs = corners.map(p=>p.x), ys = corners.map(p=>p.y)
  const padding = 8
  const x = Math.floor(Math.min(...xs))-padding, y = Math.floor(Math.min(...ys))-padding
  const clip = {x,y,width:Math.ceil(Math.max(...xs))+padding-x,height:Math.ceil(Math.max(...ys))+padding-y}
  const layers = projected.map(({image,pix,pose}) => projectLayer(image,pix,pose,clip))
  const {width,height}=layers[0].layer
  const texture=canvas(width,height), stencil=canvas(width,height)
  const c=texture.getContext('2d')!
  const facePath=new Path2D()
  face.forEach(([x,y],i)=>i ? facePath.lineTo(x,y) : facePath.moveTo(x,y))
  facePath.closePath()
  c.scale(width/clip.width,height/clip.height); c.translate(-clip.x,-clip.y)
  let glint: HTMLCanvasElement | undefined
  function composite() {
    c.clearRect(clip.x,clip.y,clip.width,clip.height)
    c.save(); c.clip(facePath)
    for (const {layer} of layers) {
      tint(stencil,layer,'#171619')
      c.globalAlpha=.23; c.filter='blur(2.2px)'
      c.drawImage(stencil,clip.x+1.8,clip.y+3.2,clip.width,clip.height)
      c.globalAlpha=.57; c.filter='blur(0.9px)'
      c.drawImage(stencil,clip.x+.4,clip.y+1.7,clip.width,clip.height)
    }
    c.restore()
    for (const {layer} of layers) {
      tint(stencil,layer,'#393738')
      c.drawImage(stencil,clip.x,clip.y+(profile.edge ?? 1.7),clip.width,clip.height)
      c.drawImage(layer,clip.x,clip.y,clip.width,clip.height)
    }
    glint=undefined
  }
  function highlight() {
    if (!glint) {
      glint=canvas(width,height)
      const g=glint.getContext('2d')!
      const shine=g.createLinearGradient((540-clip.x)*width/clip.width,0,(1050-clip.x)*width/clip.width,0)
      shine.addColorStop(0,'transparent'); shine.addColorStop(.27,'#ffd16b')
      shine.addColorStop(.62,'#fffef7'); shine.addColorStop(1,'#fff0b0')
      for (const {layer} of layers) { tint(stencil,layer,shine); g.drawImage(stencil,0,0) }
    }
    return glint
  }
  composite()
  let lastFrame: number | undefined
  function animate(time: number,motion: number,sway: number) {
    if (!source.animate || !source.frameKey) return
    const frame=source.frameKey(sway,time,motion)
    if (frame===lastFrame) return
    lastFrame=frame
    const next=source.animate(sway,time,motion)
    for (const layer of layers) layer.update(next)
    composite()
  }
  return {texture,clip,hit,highlight,animate}
}
// Keep only the selected and recently displayed textures.
const cache=new Map<Image,NonNullable<ReturnType<typeof prepare>>>()
export function placement(source: AnvilSource) {
  let entry=cache.get(source.image)
  if (entry) cache.delete(source.image)
  else entry=prepare(source)
  if (!entry) return
  cache.set(source.image,entry)
  if (cache.size>6) cache.delete(cache.keys().next().value!)
  return entry
}
export function drawPlacement(c: CanvasRenderingContext2D, entry: NonNullable<ReturnType<typeof placement>>,
    scene: Scene, time: number, motion: number, sway: number, shine: number) {
  entry.animate(time,motion,sway)
  const {clip}=entry
  const rect=[scene.x+clip.x/W*scene.width,scene.y+clip.y/H*scene.height,
              clip.width/W*scene.width,clip.height/H*scene.height] as const
  c.save()
  c.imageSmoothingEnabled=true; c.imageSmoothingQuality='high'
  c.drawImage(entry.texture,...rect)
  if (shine>0) { c.globalAlpha=shine; c.drawImage(entry.highlight(),...rect) }
  c.restore()
  return {x:scene.x+entry.hit.x/W*scene.width,y:scene.y+entry.hit.y/H*scene.height}
}
