import { grip, line, poly, rect, type Ctx } from './sprite'

function guhong(c: Ctx) {
  grip(c, 33, '#76584a', '#4c4140', '#d5ad7d')
  poly(c, '#af947c', -43,0,-37,-6,-31,-3,-31,4,-37,6)
  poly(c, '#ddd8c3', 1,-6,16,-8,91,-5,121,-1,99,4,14,7,1,5)
  poly(c, '#84989b', 1,1,119,-1,98,4,14,7,1,5)
  line(c, '#fcf1cf', 8,0,111,-1)
  // Engraved feather fans swept towards the hilt on either side of the blade.
  for (const side of [-1, 1]) {
    c.save()
    c.scale(1, side)
    poly(c, '#62584f', 7,1,4,-9,-5,-17,-20,-24,-32,-31,-27,-21,-18,-15,-24,-17,-17,-10,-7,-6,-11,-6,-7,-1,0,4)
    poly(c, '#bcaa8f', 5,-1,0,-9,-9,-15,-26,-25,-22,-19,-13,-12,-18,-14,-12,-8,-5,-5)
    line(c, '#f0dec1', -27,-25,-8,-15)
    line(c, '#d4c6ae', -20,-17,-6,-9)
    line(c, '#8b8271', -14,-12,0,-5)
    c.restore()
  }
  poly(c, '#b28c60', -5,0,1,-6,8,-1,2,6)
  poly(c, '#d8dfd6', -1,0,2,-3,5,0,2,3)
}

function duanbei(c: Ctx) {
  grip(c, 35, '#554a44', '#2d3030', '#a59c84')
  rect(c, '#827563', -43,-5,9,11)
  // A slab with a truly missing corner, and scars cut across the fractured end.
  poly(c, '#555e5a', -1,-15,8,-19,96,-19,94,-11,85,-8,91,-4,83,2,98,3,103,9,100,17,7,19,-1,14)
  poly(c, '#ada995', 3,-13,10,-16,91,-16,87,-12,78,-8,83,-5,77,2,72,5,13,9,4,7)
  poly(c, '#81897c', 3,7,74,4,79,0,84,5,97,6,100,10,97,14,11,16)
  line(c, '#d5cab0', 12,-15,85,-15)
  line(c, '#d0c9a9', 13,15,96,13)
  line(c, '#595f58', 74,-15,68,-7)
  line(c, '#595f58', 68,-7,71,-3)
  line(c, '#66685e', 71,-3,65,1)
  // Three seal-style characters incised into the flat stone face.
  rect(c, '#686a5b', 13,-9,12,3)
  rect(c, '#686a5b', 18,-12,3,10)
  c.strokeStyle='#686a5b'; c.lineWidth=2
  c.strokeRect(15,-2,9,7); c.strokeRect(33,-9,12,12)
  line(c,'#676956',33,-3,44,-3,2)
  rect(c,'#676956',38,-9,2,13)
  line(c,'#676956',52,-8,63,-8,2)
  line(c,'#676956',58,-10,58,3,2)
  line(c,'#676956',52,1,62,-5,2)
  poly(c,'#5c5b50',-6,-18,2,-18,5,-12,6,12,1,20,-7,19,-4,11,-4,-11)
  line(c,'#baac8a',-4,-16,0,-16,2)
}

function fengzhen(c: Ctx) {
  grip(c,32,'#332f2f','#a6883e','#efc064')
  poly(c,'#b88b43',-41,0,-35,-5,-31,-2,-31,3,-36,5)
  poly(c,'#413837',1,-4,19,-6,86,-3,131,-1,94,3,18,6,1,4)
  poly(c,'#e5b95b',4,-4,22,-5,88,-2,130,-1,30,1,5,2)
  for(const x of [23,36,49,62]) {
    poly(c,'#372e28',x,-4,x+7,-4,x+2,2,x-5,2)
  }
  line(c,'#e6c47b',14,4,105,0)
  poly(c,'#9b7540',-5,-12,5,-9,10,-4,7,0,11,5,3,11,-5,12,-2,4,-3,-3)
  poly(c,'#f0ce72',-4,-10,3,-8,7,-4,2,-5)
  poly(c,'#dfae54',-2,2,2,-3,6,0,2,4)
}

function huichao(c: Ctx) {
  grip(c,30,'#40676d','#2b4b55','#a9c1b1')
  rect(c,'#9dafa0',-36,-4,6,8)
  // One uninterrupted cutting edge swells into a breaking, hooked wave crest.
  poly(c,'#3b6c7c',0,-6,25,-5,54,-6,73,-10,83,-21,96,-28,111,-28,121,-22,125,-15,117,-18,108,-18,103,-14,107,-10,116,-9,128,-14,116,-3,103,4,82,9,48,12,15,10,0,6)
  poly(c,'#75b9bd',1,-5,29,-3,54,-4,74,-8,85,-20,98,-26,109,-27,118,-22,109,-22,100,-18,97,-13,101,-7,109,-6,118,-9,103,0,80,5,40,6,2,4)
  poly(c,'#d4ebde',3,5,40,6,78,4,99,-1,111,-5,124,-12,115,-3,101,3,80,8,48,10,16,9)
  line(c,'#e9f6e6',85,-19,97,-26,2)
  line(c,'#e0f5e7',98,-26,109,-26,2)
  line(c,'#aad5cc',17,0,53,0)
  line(c,'#b4d7ca',54,0,74,-4)
  poly(c,'#547c79',-7,-12,-2,-12,5,-7,7,-3,5,5,0,10,-7,13,-10,9,-5,8,-2,3,-3,-3)
  rect(c,'#d4cda2',0,-5,4,12)
}

export function wingBlade(c:Ctx, blue:boolean) {
  grip(c,23,blue?'#4b5b78':'#81514a','#383840',blue?'#accada':'#e3bca3')
  poly(c,blue?'#667b98':'#94716c',-32,-1,-27,-6,-21,-3,-21,3,-28,6)
  poly(c,blue?'#667f9b':'#ab8580',0,-3,14,-6,33,-5,56,-10,83,-20,75,-10,65,-5,69,-6,58,1,47,4,49,1,38,7,27,9,29,6,17,11,8,9,1,5)
  poly(c,blue?'#b9d2d7':'#e9c7af',1,-2,13,-5,33,-4,57,-9,82,-19,65,-8,47,-2,29,3,11,6)
  for (const x of [19,31,44,57]) line(c,blue?'#91abb9':'#cca79e',x,3-(x-19)*.20,x-5,7-(x-19)*.20)
  line(c,'#faf0cc',13,1,55,-6)
  poly(c,'#bc996d',-4,-8,0,-8,4,-4,4,5,-2,11,-6,10,-2,3)
}

function biyi(c:Ctx) {
  c.save(); c.translate(-4,-10); c.rotate(-.09)
  wingBlade(c,true); c.restore()
  c.save(); c.translate(1,10); c.rotate(.04); c.scale(1,-1)
  wingBlade(c,false); c.restore()
}

function xingyao(c:Ctx) {
  // The key bow has a hollow center; its teeth are part of the blade silhouette.
  grip(c,29,'#6c584b','#403b39','#e5bc72')
  c.beginPath()
  c.moveTo(-58,0); c.lineTo(-53,-10); c.lineTo(-43,-16); c.lineTo(-32,-11)
  c.lineTo(-26,0); c.lineTo(-32,11); c.lineTo(-43,16); c.lineTo(-53,10); c.closePath()
  c.moveTo(-50,0); c.lineTo(-43,-8); c.lineTo(-34,0); c.lineTo(-43,8); c.closePath()
  c.fillStyle='#b68f54'; c.fill('evenodd')
  line(c,'#f6d48d',-55,-2,-43,-13,2)
  line(c,'#e3bd79',-43,-13,-33,-9)
  poly(c,'#887258',0,-6,81,-6,87,-4,103,-4,109,-1,105,3,104,16,95,16,95,9,89,9,89,20,80,20,80,7,72,7,72,13,65,13,65,5,2,5)
  poly(c,'#ddbf81',1,-5,84,-5,90,-2,104,-3,108,-1,93,1,2,1)
  line(c,'#f7dda1',7,-4,81,-4)
  line(c,'#bf9a5f',83,3,83,17,2)
  line(c,'#edd396',97,4,97,12,2)
  poly(c,'#97743e',0,-12,4,-6,11,-4,5,1,6,8,0,5,-7,10,-5,2,-10,-4,-3,-5)
  poly(c,'#ffe7a5',0,-9,2,-4,7,-3,3,0,3,4,-1,2,-5,5,-3,0,-6,-2,-1,-3)
}

function zileng(c:Ctx) {
  grip(c,28,'#564161','#393548','#be94bb')
  poly(c,'#9475ae',-38,-1,-33,-7,-26,-3,-27,4,-34,8)
  poly(c,'#674879',-3,-7,11,-22,29,-17,48,-26,54,-12,94,-17,120,-9,90,4,57,13,35,11,16,20,0,11)
  poly(c,'#c99cde',0,-5,12,-20,28,-15,20,-4)
  poly(c,'#a080c0',12,-20,28,-15,48,-25,34,-5,20,-4)
  poly(c,'#8d64b3',48,-25,53,-11,34,-5)
  poly(c,'#dac4ea',34,-5,54,-11,94,-16,119,-9,69,-6)
  poly(c,'#aa7fcc',34,-5,69,-6,119,-9,87,2,57,11)
  poly(c,'#775396',0,-4,20,-4,34,-5,57,11,35,9,16,18,0,10)
  line(c,'#f2dcff',15,-3,69,-5)
  line(c,'#d6a5e8',16,17,34,8)
  poly(c,'#b7a1bd',-7,-10,-2,-13,3,-8,2,9,-4,15,-8,12,-4,5,-4,-4)
}

function guixu(c:Ctx) {
  // Soft rings sit behind the opaque obsidian core and remain visible on the anvil.
  const halo=c.createRadialGradient(0,0,.05,0,0,1)
  halo.addColorStop(0,'#120d1cef')
  halo.addColorStop(.54,'#1c1327c7')
  halo.addColorStop(.8,'#4c355a85')
  halo.addColorStop(1,'#47345600')
  c.save(); c.translate(50,0); c.scale(78,24)
  c.fillStyle=halo; c.fillRect(-1,-1,2,2); c.restore()
  grip(c,35,'#504757','#2c2936','#a99ca4')
  poly(c,'#7a6e87',-44,-1,-37,-5,-32,-3,-32,4,-37,6)
  poly(c,'#8a7896',0,-7,21,-13,65,-11,103,-6,126,-1,102,5,63,10,21,12,0,7)
  poly(c,'#201d29',1,-5,21,-11,65,-9,103,-4,122,-1,99,3,63,8,20,10,1,6)
  poly(c,'#090911',7,-1,28,-6,81,-4,115,-1,73,2,29,5)
  line(c,'#b0a2bd',23,-12,64,-10)
  line(c,'#897995',29,10,69,7)
  poly(c,'#564a62',-6,-18,-1,-18,6,-9,7,-3,5,9,0,17,-6,18,-3,9,-3,-8)
  line(c,'#c0a5c3',-4,-16,2,-9,2)
  poly(c,'#282131',-3,0,1,-4,5,0,1,4)
}

function hongchou(c:Ctx, _sway:number, time:number) {
  grip(c,29,'#8f4746','#5e3540','#deb283')
  rect(c,'#cc945f',-35,-4,6,9)
  // Folds are painted across the ribbon to distinguish its front and reverse.
  const lift=Math.round(Math.sin(time*2)*2)
  poly(c,'#67353f',0,-4,16,-9,34,-16,48,-15,64,-5,77,3,90,3,109,-5,128,-15+lift,116,-4+lift,101,7,87,12,73,12,58,6,46,-2,36,-3,22,5,6,10,0,6)
  poly(c,'#db5a55',1,-3,18,-8,36,-15,48,-14,59,-8,54,-6,45,-7,36,-5,22,3,5,8)
  poly(c,'#a13f4a',40,-13,49,-13,65,-3,77,5,83,6,81,10,72,10,59,4,49,-3)
  poly(c,'#eb7060',72,6,87,5,104,-2,126,-14+lift,114,-3+lift,98,7,85,11,77,10)
  line(c,'#f3a37d',7,-2,32,-12)
  line(c,'#f4ae82',88,6,110,-4)
  poly(c,'#b1865e',-6,-11,-1,-13,4,-7,6,5,1,10,-7,14,-4,6,-2,1,-4,-5)
  rect(c,'#dfbf83',0,-3,3,7)
}

export function echoBlade(c:Ctx,short:boolean) {
  const reach=short?57:112
  grip(c,short?20:31,short?'#574e60':'#3e5265','#303039','#b4aaae')
  poly(c,'#8c91a0',-4,-9,0,-9,4,-4,4,4,-1,9,-6,8,-3,2)
  poly(c,short?'#615570':'#4b6175',3,-4,12,-6,reach-17,-5,reach+1,-3,reach-9,2,20,7,3,4)
  poly(c,short?'#b7a4c1':'#b1c4cd',4,-3,14,-5,reach-17,-4,reach,-3,20,2,4,2)
  line(c,short?'#d9b6cb':'#d0e2dc',12,1,reach-9,-3)
}
function cuoying(c:Ctx) {
  c.save(); c.translate(-16,-10); c.rotate(-.10)
  echoBlade(c,false); c.restore()
  c.save(); c.translate(19,13); c.rotate(.10)
  echoBlade(c,true); c.restore()
}

export const chapter3Art = { guhong, duanbei, fengzhen, huichao, biyi, xingyao, zileng, guixu, hongchou, cuoying }
export const chapter3Points = {
  guhong:[66,0], duanbei:[53,3], fengzhen:[61,0], huichao:[62,1], biyi:[43,11],
  xingyao:[48,0], zileng:[55,0], guixu:[63,0], hongchou:[63,1], cuoying:[51,-17],
} as const
