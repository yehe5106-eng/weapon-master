import type { WeaponForm } from './catalog'
import { grip, line, poly, rect, type Ctx } from './sprite'

function fushan(c: Ctx) {
  grip(c, 38, '#514544', '#292c32', '#d3aa79')
  poly(c, '#5d514a', -48,-3, -43,-8, -35,-5, -36,5, -44,7, -49,2)
  line(c, '#cfab7c', -46,-3, -40,-6, 2)

  // Exposed strata climb in terraces to form the spine of the blade.
  poly(c, '#4e4543', 0,-8, 14,-9, 19,-15, 38,-15, 44,-21, 66,-21, 70,-24,
    80,-23, 85,-15, 94,-16, 100,-9, 122,0, 97,12, 35,17, 12,14, 0,8)
  poly(c, '#988369', 3,-5, 16,-6, 20,-12, 39,-12, 45,-18, 67,-18, 71,-21,
    79,-20, 84,-12, 93,-13, 99,-7, 117,0, 80,3, 42,8, 4,4)
  poly(c, '#c2a47a', 16,-5, 21,-10, 40,-10, 46,-16, 67,-16, 72,-19, 78,-18,
    73,-14, 52,-12, 47,-7, 27,-6, 23,-3)
  poly(c, '#6d6257', 5,0, 27,0, 33,-4, 50,-4, 56,-9, 76,-9, 80,-12, 84,-9,
    76,-6, 60,-6, 54,-1, 34,0, 30,4, 3,6)
  poly(c, '#777675', 4,6, 35,9, 80,4, 119,0, 95,10, 35,15, 13,12)
  line(c, '#e0cbaa', 35,14, 96,9)
  line(c, '#e0cbaa', 96,9, 119,0)
  line(c, '#b99b75', 54,-2, 80,-6)
  line(c, '#715b50', 72,-16, 68,-11)
  poly(c, '#51483f', -7,-12, -1,-17, 5,-14, 10,-7, 10,7, 3,15, -4,18, -8,13, -5,6, -4,-5)
  poly(c, '#aa8b66', -5,-12, 0,-15, 6,-11, 7,6, 0,14, -5,14, 0,5, 0,-7)
  rect(c, '#e2bc81', 0,-5, 5,10)
}

function cangye(c: Ctx) {
  grip(c, 23, '#7c7251', '#454f3e', '#e3cb8e')
  poly(c, '#528765', -33,0, -36,-7, -28,-5, -22,-1, -25,4, -30,6)
  line(c, '#bbd399', -33,-4, -25,1)
  // The turned-back tip exposes the pale underside of the folded leaf.
  poly(c, '#375f50', -1,-5, 12,-12, 30,-14, 48,-19, 70,-15, 60,-3, 51,8, 33,15, 15,12, 1,6)
  poly(c, '#739f62', 0,-4, 14,-10, 32,-11, 47,-17, 66,-14, 39,-2, 8,5)
  poly(c, '#4b8968', 8,5, 40,-3, 65,-13, 50,6, 33,13, 16,11)
  poly(c, '#e1e4a5', 47,-17, 69,-15, 51,-6, 29,-4)
  poly(c, '#a6be80', 47,-17, 29,-4, 35,-12)
  poly(c, '#a2be78', 7,4, 18,1, 15,-7)
  poly(c, '#a6c58b', 20,2, 32,-1, 29,9)
  line(c, '#ebe4a1', 2,6, 29,-2, 2)
  line(c, '#cecf8a', 29,-2, 65,-14)
  poly(c, '#936e48', -4,-9, 1,-11, 5,-7, 5,4, 0,10, -6,9, -2,3)
  rect(c, '#ddbc75', -1,-4, 3,9)
}

function cloudGuard(c: Ctx) {
  c.save()
  c.lineCap = 'round'
  c.lineJoin = 'round'
  for (const sign of [-1,1]) {
    c.save()
    c.scale(1,sign)
    c.beginPath()
    c.moveTo(2,1)
    c.quadraticCurveTo(8,9,1,13)
    c.quadraticCurveTo(-2,20,-9,18)
    c.quadraticCurveTo(-17,16,-13,11)
    c.quadraticCurveTo(-10,8,-7,12)
    c.lineWidth = 6; c.strokeStyle = '#9f704e'; c.stroke()
    c.lineWidth = 3; c.strokeStyle = '#f6d7a0'; c.stroke()
    c.restore()
  }
  c.restore()
}

function luoxia(c: Ctx) {
  grip(c, 33, '#914948', '#633641', '#ebbd84')
  poly(c, '#bb825b', -41,-2, -36,-5, -31,-4, -30,3, -37,6, -42,3)
  line(c, '#ffd9a0', -39,-1, -35,-3)
  poly(c, '#89494b', 0,-5, 17,-9, 59,-8, 97,-11, 121,-15, 108,-4, 76,6, 27,10, 6,7, 0,4)
  poly(c, '#e9965b', 2,-4, 17,-7, 61,-6, 99,-9, 119,-14, 102,-5, 67,1, 12,3)
  poly(c, '#d86248', 4,4, 72,0, 103,-5, 118,-13, 106,-3, 76,5, 27,9, 6,6)
  poly(c, '#fbba71', 16,-5, 35,-6, 43,-4, 56,-4, 66,-2, 37,-2, 33,-3, 16,-3)
  line(c, '#ffd98e', 9,2, 71,-1)
  line(c, '#ffcd88', 80,2, 106,-4)
  cloudGuard(c)
  poly(c, '#e7af78', -4,-4, 1,-8, 6,-4, 6,4, 1,7, -4,4)
  rect(c, '#b54442', -1,-3, 4,6)
}

function shuangshenglian(c: Ctx) {
  // Each mirrored blade carries half of the open flower. The unpainted
  // channel between them runs through the pommels, grips and cutting edges.
  for (const side of [-1,1]) {
    c.save()
    c.scale(1,side)
    c.translate(0,5)
    grip(c, 25, '#558779', '#345c57', '#e9c886')
    poly(c, '#74a68a', -34,1, -35,8, -29,7, -24,3, -24,-2, -30,-2)
    poly(c, '#617e69', -3,-3, 12,-3, 26,1, 14,9, 6,13, -1,16, -5,12)
    poly(c, '#92bc8b', -2,3, 18,-1, 9,8, -2,13)
    poly(c, '#a05f79', 1,-3, 28,-3, 53,-2, 87,-5, 76,2, 101,4, 75,12,
      54,14, 64,22, 41,18, 20,12, 7,8)
    poly(c, '#e9a9b0', 5,-2, 28,-2, 53,-1, 84,-4, 66,4, 39,6, 14,3)
    poly(c, '#ce8199', 8,1, 36,6, 60,7, 96,4, 73,11, 46,12, 21,8)
    poly(c, '#b56e89', 19,7, 37,12, 50,13, 60,20, 42,16, 29,13)
    line(c, '#ffe3d0', 17,0, 44,3)
    line(c, '#f2c3bb', 45,7, 85,5)
    rect(c, '#dbc282', 0,-2, 4,7)
    c.restore()
  }
}

function suoyun(c: Ctx) {
  grip(c, 32, '#729191', '#4a6069', '#d7c592')
  poly(c, '#9bb7ab', -41,0, -36,-5, -31,-4, -30,1, -35,6)
  // The three cloud links enclose open air; their neighbouring curls overlap.
  c.save()
  c.lineJoin = 'round'; c.lineCap = 'round'
  for (const x of [7,34,61]) {
    c.beginPath()
    c.moveTo(x+4,6)
    c.bezierCurveTo(x-3,5,x-4,-2,x+2,-4)
    c.bezierCurveTo(x+5,-6,x+6,-5,x+7,-5)
    c.bezierCurveTo(x+8,-13,x+19,-13,x+21,-6)
    c.bezierCurveTo(x+27,-9,x+33,-5,x+31,1)
    c.bezierCurveTo(x+30,7,x+21,8,x+16,6)
    c.quadraticCurveTo(x+9,10,x+4,6)
    c.lineWidth = 5; c.strokeStyle = '#415f66'; c.stroke()
    c.lineWidth = 3; c.strokeStyle = '#bfd2c5'; c.stroke()
    line(c, '#f9e4b4', x+10,-10, x+15,-11)
  }
  c.restore()
  poly(c, '#70888d', 0,7, 17,9, 64,9, 91,6, 119,0, 97,11, 69,14, 20,15, 1,12)
  poly(c, '#cbdad0', 5,10, 24,12, 69,12, 98,8, 119,0, 99,10, 70,14, 20,15, 5,12)
  poly(c, '#93a9a4', 88,-6, 99,-5, 119,0, 96,3, 88,2)
  line(c, '#e5e3c7', 93,-4, 114,-1)
  poly(c, '#9c815b', -5,-12, -1,-13, 4,-9, 5,8, 0,15, -6,14, -2,5, -2,-4)
  rect(c, '#e0c995', 0,-6, 4,15)
}

function guanchao(c: Ctx) {
  grip(c, 35, '#426e7b', '#334d60', '#d2b884')
  poly(c, '#879fa4', -43,0, -39,-6, -32,-5, -32,4, -38,7)
  // The upper and lower jaws leave a wide aperture around the suspended pearl.
  poly(c, '#3f6777', 0,-7, 18,-14, 56,-16, 80,-13, 105,-10, 123,-13,
    111,-6, 83,-4, 62,-8, 28,-7, 18,-2, 14,5, 2,8)
  poly(c, '#a9c9c5', 2,-6, 18,-12, 56,-14, 80,-11, 104,-8, 119,-11, 109,-7,
    84,-6, 61,-10, 29,-9, 17,-4, 11,3, 1,6)
  poly(c, '#789fa9', 0,2, 14,2, 24,9, 41,15, 58,16, 78,12, 98,5, 122,-12,
    111,2, 85,17, 61,22, 40,21, 19,15, 4,9)
  line(c, '#d8e8df', 28,16, 44,20)
  line(c, '#d8e8df', 44,20, 59,21)
  line(c, '#d8e8df', 62,20, 84,16)
  rect(c, '#c4ad79', 54,-10, 3,11)
  rect(c, '#ffdc93', 52,-1, 7,3)
  poly(c, '#316895', 48,4, 52,1, 59,1, 63,5, 63,9, 59,13, 53,13, 48,10)
  poly(c, '#68b3dd', 49,4, 53,2, 58,2, 61,5, 60,8, 55,11, 51,10)
  rect(c, '#dff8f8', 52,3, 4,3)
  poly(c, '#849591', -5,-12, 0,-12, 5,-7, 8,2, 5,10, -4,16, -8,13, -3,7, -1,2)
  rect(c, '#d3c49b', 0,-5, 4,13)
}

export function yingheBlade(c: Ctx) {
  grip(c, 31, '#367a72', '#244a51', '#a3b69a')
  poly(c, '#65a28f', -42,0, -36,-7, -30,-3, -30,4, -37,6)
  poly(c, '#1b444c', 0,-6, 16,-10, 44,-8, 75,-9, 119,-5, 102,2, 66,7, 29,10, 5,7)
  poly(c, '#29626a', 3,-5, 16,-8, 40,-6, 76,-7, 118,-5, 96,-2, 48,2, 13,5)
  poly(c, '#357d7d', 9,6, 46,2, 89,-1, 117,-5, 100,1, 66,6, 29,9)
  line(c, '#6bb2a6', 27,8, 66,5)
  line(c, '#91cbb2', 67,5, 101,0)
  line(c, '#6ca99d', 10,-4, 30,-5)
  poly(c, '#477f77', -6,-12, 0,-10, 7,-6, 5,4, -1,10, -6,13, -7,10, -2,4, -2,-3)
  line(c, '#b5c99a', -5,-11, 3,-6, 2)
}

export function drawFireflies(c: Ctx, time: number) {
  for (let i=0; i<8; i++) {
    const phase = time * .9 + i * 2.4
    const x = 12 + i * 12 + Math.sin(phase) * 3
    const y = -3 - Math.cos(phase * .7) * 6 - (i % 3 === 0 ? 7 : 0)
    rect(c, '#a1f7bb48', x-2,y-2, 5,5)
    rect(c, i % 2 ? '#cef4a0' : '#aafbd3', x,y-1, 2,3)
    if (i % 3 === 0) rect(c, '#f8ffbd', x-1,y, 4,1)
  }
}

function yinghe(c: Ctx, _sway: number, time: number) {
  yingheBlade(c)
  drawFireflies(c,time)
}

function jinghu(c: Ctx) {
  grip(c, 33, '#a39485', '#5f6771', '#eee4bf')
  poly(c, '#aab9b8', -42,-1, -36,-6, -31,-4, -31,4, -36,6)
  // The polished flat contains a pale sky, two clouds and a reflected horizon.
  poly(c, '#647987', 1,-6, 16,-13, 71,-14, 98,-9, 117,0, 98,9, 69,12, 16,12, 0,5)
  poly(c, '#91c9e3', 3,-4, 17,-11, 70,-12, 98,-7, 112,-1, 98,2, 71,2, 18,3, 4,2)
  poly(c, '#b3d2d8', 4,2, 25,2, 41,-1, 53,1, 67,-3, 74,0, 86,-2, 98,0, 113,0,
    97,6, 68,10, 20,10, 4,5)
  poly(c, '#748f9d', 19,3, 33,1, 42,-3, 48,0, 52,1, 64,-4, 70,-2, 74,0, 85,-3,
    96,0, 106,0, 96,2, 85,1, 72,3, 62,1, 51,4, 41,1, 29,4)
  poly(c, '#e8efdb', 19,-5, 22,-6, 24,-9, 30,-9, 33,-6, 41,-6, 44,-4, 17,-4)
  poly(c, '#dde9df', 65,-8, 69,-10, 73,-10, 76,-8, 82,-8, 85,-6, 64,-6)
  rect(c, '#fbe7b6', 49,-9, 4,4)
  line(c, '#e5e8d5', 39,6, 56,5)
  line(c, '#eaf5ed', 71,8, 99,5)
  line(c, '#f1f6ea', 18,-12, 69,-13)
  poly(c, '#8a928e', -5,-13, -1,-13, 4,-7, 6,-4, 6,5, 2,9, -4,13, -7,11, -2,3, -2,-5)
  rect(c, '#ebe3bf', 0,-6, 4,12)
}

function snowflake(c: Ctx, x: number, y: number, radius: number) {
  c.save()
  c.translate(x,y)
  for (let i=0; i<6; i++) {
    c.rotate(Math.PI/3)
    line(c, '#d8f4ff', 0,0, 0,-radius)
    line(c, '#a4d1e5', -2,-radius+1, 0,-radius+3)
    line(c, '#f2fbff', 0,-radius+3, 2,-radius+1)
  }
  rect(c, '#ffffff', -1,-1, 3,3)
  c.restore()
}

function sangengxue(c: Ctx) {
  grip(c, 32, '#999cb4', '#566378', '#e4e4df')
  poly(c, '#b9ccd4', -40,-1, -35,-6, -31,-4, -31,4, -36,6)
  poly(c, '#6c8194', 0,-4, 13,-7, 44,-6, 79,-8, 120,-11, 102,-2, 62,5, 28,8, 4,6)
  poly(c, '#d6e7e8', 2,-4, 13,-6, 44,-5, 80,-7, 118,-10, 96,-4, 44,0, 7,2)
  poly(c, '#a3b8c9', 4,3, 49,-1, 101,-5, 119,-10, 100,-1, 62,4, 27,7, 5,5)
  line(c, '#ebf8f6', 19,1, 63,-2)
  line(c, '#f2f7fc', 65,3, 99,-2)
  snowflake(c, 22,-19, 5)
  snowflake(c, 53,-28, 7)
  snowflake(c, 86,-20, 5)
  poly(c, '#8497b2', -7,-8, -5,-13, 1,-9, 5,-3, 5,3, 0,9, -7,13, -6,7, -2,1)
  line(c, '#dcecf2', -5,-11, 1,-6, 2)
  rect(c, '#d3dfe4', 0,-4, 3,9)
}

export function wuzi(c: Ctx, _sway: number, _time: number, motion: number, form: WeaponForm = 'base') {
  grip(c, 38, '#574e66', '#363241', '#c9b9b5')
  poly(c, '#766983', -49,0, -43,-6, -36,-7, -33,-3, -34,4, -40,7, -46,5)
  poly(c, '#d1bc98', -47,-1, -42,-5, -39,-4, -44,0)
  poly(c, '#81778b', -8,-15, -4,-15, 1,-7, 6,-4, 6,4, 1,7, -4,15, -8,15, -5,7, -3,0, -6,-9)
  line(c, '#e2cfac', -7,-14, -2,-7, 2)
  line(c, '#c8bad1', -6,13, 0,6, 2)
  rect(c, '#e1d4b8', 1,-4, 4,8)
  if (motion <= 0 && form === 'base') return
  if (motion <= 0 && form === 'mingqi') {
    poly(c, '#c9bfff6b', 5,-3, 17,-5, 38,-2, 49,-1, 26,3, 14,4, 5,2)
    line(c, '#fff0bf', 5,0, 43,-1)
    return
  }
  if (motion <= 0) {
    poly(c, '#c5bdf466', 5,-4, 21,-8, 86,-5, 114,-1, 92,4, 22,8, 5,4)
    line(c, '#d8ceffa6', 6,-4, 21,-8)
    line(c, '#d8ceffa6', 21,-8, 86,-5)
    line(c, '#e3d7ff9c', 86,-5, 114,-1)
    line(c, '#bfb7f69c', 22,7, 114,-1)
    line(c, '#ffe4a8', 6,0, 113,-1, 2)
    return
  }
  if (form !== 'base') motion = 1
  c.save()
  c.translate(5,0)
  c.globalAlpha = Math.min(1,motion*1.8)
  c.scale(.4 + .6 * motion,1)
  poly(c, '#c1b6ff40', 0,-8, 17,-12, 97,-8, 126,-1, 104,8, 19,12, 0,8)
  poly(c, '#c7cdffb0', 0,-5, 18,-8, 101,-5, 123,-1, 100,4, 19,8, 0,5)
  poly(c, '#e4f2fb', 1,-3, 17,-5, 101,-3, 123,-1, 99,1, 18,5, 1,3)
  line(c, '#fffff8', 1,0, 115,-1, 2)
  c.restore()
}

export const chapter4Art = { fushan, cangye, luoxia, shuangshenglian, suoyun, guanchao, yinghe, jinghu, sangengxue, wuzi }

export const chapter4Points = {
  fushan: [63,-2], cangye: [35,-3], luoxia: [60,0], shuangshenglian: [41,11],
  suoyun: [65,12], guanchao: [65,-12], yinghe: [56,0], jinghu: [58,-1],
  sangengxue: [65,-2], wuzi: [62,0],
} as const
