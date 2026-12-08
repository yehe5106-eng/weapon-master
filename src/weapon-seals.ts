import type { weapons, WeaponId } from './catalog'

type PaintedId = { [K in WeaponId]: 'art' extends keyof typeof weapons[K] ? never : K }[WeaponId]

// The later chapters are painted in native sword coordinates. Each reveal has its
// own engraved seal and enamel, fitted inside the blade without filling cutouts.
export const seals: Record<PaintedId, [string,string]> = {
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
