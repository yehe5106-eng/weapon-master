// Widths are in anvil units. Each pose registers the grip and a solid point on the main blade.
function bladeArt(file: string, forgeWidth: number, contact: [number, number], rotation = 0, name = '', detail = '') {
  return { url: new URL(`./assets/weapons/${file}.png`, import.meta.url).href, forgeWidth, contact, rotation, name, detail }
}
export const weapons = {
  qinghe: { name: '青禾', kind: '直剑', detail: '金叶剑格与青穗剑坠，细刃中央有一线叶脉。',
    art: {
      base: bladeArt('01-qinghe', 200, [0.59, 0.344]),
      mingqi: bladeArt('01-qinghe-mingqi', 199.95, [0.59, 0.3423], 0.0027,
        '玉禾抽穗', '一对青玉长叶从剑格抽出，沿着细刃舒展，柄尾低垂一束青穗。'),
      tianzhu: bladeArt('01-qinghe-tianzhu', 200.13, [0.59, 0.352], -0.0082,
        '金穗盈秋', '禾穗熟成金色，环抱碧玉剑根；修长的金线从穗尖延至剑尖。'),
    } },
  bailu: { name: '白露', kind: '直剑', detail: '刃根三滴露珠由大渐小，柄下另悬一颗水滴。',
    art: {
      base: bladeArt('02-bailu', 193, [0.59, 0.386]),
      mingqi: bladeArt('02-bailu-mingqi', 192.96, [0.59, 0.3824], 0.0025,
        '蒹葭凝露', '银芦从剑格倾出，三颗清露依次凝在蓝白色的刃根。'),
      tianzhu: bladeArt('02-bailu-tianzhu', 193, [0.59, 0.3852], 0.0001,
        '一露含月', '银月环抱珠光剑心，柄尾的三滴清露让人想起月下的芦叶。'),
    } },
  zhenyue: { name: '镇岳', kind: '阔剑', detail: '宽刃起伏如山脊，刃根嵌一道金色峰线。',
    art: {
      base: bladeArt('03-zhenyue', 189, [0.59, 0.504]),
      mingqi: bladeArt('03-zhenyue-mingqi', 188.08, [0.59, 0.5029], 0.0025,
        '青岩叠嶂', '青岩、玄铁和古铜叠成山脊，一线金边勾出层次，方玉嵌在剑格。'),
      tianzhu: bladeArt('03-zhenyue-tianzhu', 186.76, [0.59, 0.4709], 0.0277,
        '五岳朝晖', '雪色峰顶沿剑背起伏，一带金云穿过山腰，将群峰连成剑身。'),
    } },
  wumen: { name: '乌门', kind: '重剑', detail: '方首乌铁剑身配三枚门钉，剑格下垂一只铜环。',
    art: {
      base: bladeArt('04-wumen', 181, [0.59, 0.457]),
      mingqi: bladeArt('04-wumen-mingqi', 181.26, [0.59, 0.4806], -0.0165,
        '兽首镇关', '兽首衔铜环，三枚门钉落在乌铁剑身上，回纹围成一道门框。'),
      tianzhu: bladeArt('04-wumen-tianzhu', 178.24, [0.59, 0.4682], -0.0116,
        '双扉金阙', '玄黑双扉各悬一枚兽首门环，门楼的飞檐收入剑格。'),
    } },
  queling: { name: '雀翎', kind: '短刃', detail: '蓝绿羽片沿剑背展开，雀眼藏在金边刃根。',
    art: {
      base: bladeArt('05-queling', 150, [0.59, 0.489]),
      mingqi: bladeArt('05-queling-mingqi', 151.94, [0.59, 0.5037], -0.0329,
        '翠羽含章', '翡翠色羽片沿金色刃缘层叠，一枚深蓝翎眼藏在护手之下。'),
      tianzhu: bladeArt('05-queling-tianzhu', 151.88, [0.59, 0.5792], -0.0263,
        '孔雀开屏', '多枚彩翎眼从剑格向上扇开，翠蓝长羽顺着锋线向剑尖收拢。'),
    } },
  xianyue: { name: '弦月', kind: '弧刃', detail: '深靛剑柄接细长月弧，刃尖向上挑起。',
    art: {
      base: bladeArt('06-xianyue', 198, [0.59, 0.683]),
      mingqi: bladeArt('06-xianyue-mingqi', 195.74, [0.59, 0.6503], 0.0014,
        '新弦照影', '银色护手弯成一钩新月，冷银与靛蓝在弧刃上分出月光和暗影。'),
      tianzhu: bladeArt('06-xianyue-tianzhu', 196.22, [0.59, 0.6254], -0.0344,
        '月满弦上', '满月珠悬在镂空月轮里，一列金色月相沿着珠母光泽的弧刃延伸。'),
    } },
  yangui: { name: '燕归', kind: '双剑', detail: '一长一短两柄燕翼剑，长剑系着红结。',
    art: {
      base: bladeArt('07-yangui', 178, [0.59, 0.455]),
      mingqi: bladeArt('07-yangui-mingqi', 179.32, [0.59, 0.4615], -0.0116,
        '双燕穿帘', '成对的燕翼护手一前一后，燕尾红结映着两道修长的银刃。'),
      tianzhu: bladeArt('07-yangui-tianzhu', 178.31, [0.59, 0.4394], -0.0188,
        '金银比翼', '金翼、银翼分别拥住两柄剑，翼尖向后翻卷，刃脊拖着两道云痕。'),
    } },
  tongqian: { name: '铜钱', kind: '直剑', detail: '圆形钱纹剑格中间有方孔，柄尾垂一枚旧钱。',
    art: {
      base: bladeArt('08-tongqian', 183, [0.59, 0.481]),
      mingqi: bladeArt('08-tongqian-mingqi', 183.1, [0.59, 0.4889], -0.0075,
        '四时钱', '方孔四周盘着四朵鎏金云纹，铜色剑格与锋线相接，柄尾系一枚小钱。'),
      tianzhu: bladeArt('08-tongqian-tianzhu', 182.61, [0.59, 0.4782], -0.086,
        '天圆玉璧', '方孔外是一圈翡翠圆璧，金环由四个白云扣牵住，碧纹沿银刃渐淡。'),
    } },
  bingya: { name: '冰芽', kind: '晶刃', detail: '冰蓝叶脉贯穿刃身，两枚晶芽由剑根生出。',
    art: {
      base: bladeArt('09-bingya', 177, [0.59, 0.454]),
      mingqi: bladeArt('09-bingya-mingqi', 178.33, [0.59, 0.4693], -0.0169,
        '舒叶含苞', '银脉顺着蓝冰剑身伸展，几片新叶之间藏着一枚白色花苞。'),
      tianzhu: bladeArt('09-bingya-tianzhu', 176.17, [0.59, 0.4482], -0.0027,
        '冰玉兰开', '月白玉兰在剑格盛放，金蕊伸出层层冰瓣，叶脉仍与主刃相连。'),
    } },
  suixing: { name: '碎星', kind: '悬刃', detail: '两片紫色断刃悬在主刃前方，断口之间透出天光。',
    art: {
      base: bladeArt('10-suixing', 201, [0.53, 0.439]),
      mingqi: bladeArt('10-suixing-mingqi', 199.92, [0.53, 0.451], -0.0087,
        '金线星图', '紫黑断刃上的点金细线连成星图，四芒星剑格与每段碎片遥相呼应。'),
      tianzhu: bladeArt('10-suixing-tianzhu', 197.26, [0.53, 0.4597], -0.024,
        '浑天星枢', '双环浑仪环抱金色星芯，紫晶碎刃沿同一条轨迹悬空排开。'),
    } },
  mozhu: { name: '墨竹', kind: '直剑', detail: '剑脊如竹，节节分明。' },
  chenzhong: { name: '沉钟', kind: '重剑', detail: '铜钟垂作护手，钟口朝刃。' },
  yudeng: { name: '鱼灯', kind: '直剑', detail: '鳞纹相叠，灯珠一点暖光。' },
  hejing: { name: '鹤颈', kind: '弧刃', detail: '长颈舒展，鹤首回望。' },
  rishi: { name: '日蚀', kind: '双刃', detail: '金黑两刃相合，如日食影。' },
  huilang: { name: '回廊', kind: '镂空剑', detail: '长窗贯穿刃心。' },
  hupo: { name: '琥珀', kind: '晶刃', detail: '金色剑身内封一片古叶。' },
  zhulong: { name: '烛龙', kind: '直剑', detail: '护手之间，龙瞳微张。' },
  qiushui: { name: '秋水', kind: '直剑', detail: '水波暗纹沿刃荡开。' },
  yueya: { name: '月牙', kind: '短刃', detail: '新月形短刃，两尖内收。' },
  guhong: { name: '孤鸿', kind: '直剑', detail: '雁翼向两侧展开，护住剑柄。' },
  duanbei: { name: '断碑', kind: '阔剑', detail: '碑首残缺，石面刻有古字。' },
  fengzhen: { name: '蜂针', kind: '刺剑', detail: '金黑细刃，尖如蜂针。' },
  huichao: { name: '回潮', kind: '弧刃', detail: '刃尖反卷，卷起一重浪头。' },
  biyi: { name: '比翼', kind: '双剑', detail: '一左一右，各是一把翼形剑。' },
  xingyao: { name: '星钥', kind: '异形剑', detail: '末端有齿，轮廓如古钥。' },
  zileng: { name: '紫棱', kind: '晶刃', detail: '不对称紫晶面切出斜锋。' },
  guixu: { name: '归墟', kind: '直剑', detail: '剑心墨黑，暗晕沿刃扩散。' },
  hongchou: { name: '红绸', kind: '软刃', detail: '绸带般的曲线绕过剑脊。' },
  cuoying: { name: '错影', kind: '双剑', detail: '长短双剑，前后错落。' },
  fushan: { name: '负山', kind: '阔剑', detail: '厚重剑脊层叠如岩。' },
  cangye: { name: '藏叶', kind: '短剑', detail: '叶面折起，折痕通向剑尖。' },
  luoxia: { name: '落霞', kind: '直剑', detail: '橘红剑身，护手如云。' },
  shuangshenglian: { name: '双生莲', kind: '双刃', detail: '两刃并排，合成莲形。' },
  suoyun: { name: '锁云', kind: '镂空剑', detail: '连环的云纹间透出空隙。' },
  guanchao: { name: '观潮', kind: '异形剑', detail: '刃腹之中，蓝珠悬空。' },
  yinghe: { name: '萤河', kind: '直剑', detail: '深青刃上，萤光浮游。' },
  jinghu: { name: '镜湖', kind: '直剑', detail: '剑身如镜，映出一片天光。' },
  sangengxue: { name: '三更雪', kind: '直剑', detail: '刃上悬着三片雪。' },
  wuzi: { name: '无字', kind: '光刃', detail: '静时唯见剑柄，挥动方显光刃。' },
} as const

export type WeaponId = keyof typeof weapons
export const weaponIds = Object.keys(weapons) as WeaponId[]
export type WeaponForm = 'base' | 'mingqi' | 'tianzhu'
export function weaponForm(id: WeaponId, score: number): WeaponForm {
  if (!('art' in weapons[id]) || score < 70) return 'base'
  return score < 130 ? 'mingqi' : 'tianzhu'
}

export function weaponDescription(id: WeaponId, form: WeaponForm) {
  const weapon = weapons[id]
  if ('art' in weapon && form !== 'base') {
    const art = weapon.art[form]
    return `${art.name} · ${art.detail}`
  }
  return weapon.detail
}

export function isWeaponId(value: unknown): value is WeaponId {
  return typeof value === 'string' && Object.hasOwn(weapons, value)
}

export const chapters: ReadonlyArray<{ name: string; ids: readonly WeaponId[] }> = [
  { name: '初炉见火', ids: ['qinghe', 'bailu', 'zhenyue', 'wumen', 'queling', 'xianyue', 'yangui', 'tongqian', 'bingya', 'suixing'] },
  { name: '百响成锋', ids: ['mozhu', 'chenzhong', 'yudeng', 'hejing', 'rishi', 'huilang', 'hupo', 'zhulong', 'qiushui', 'yueya'] },
  { name: '名动剑坊', ids: ['guhong', 'duanbei', 'fengzhen', 'huichao', 'biyi', 'xingyao', 'zileng', 'guixu', 'hongchou', 'cuoying'] },
  { name: '四十锋成', ids: ['fushan', 'cangye', 'luoxia', 'shuangshenglian', 'suoyun', 'guanchao', 'yinghe', 'jinghu', 'sangengxue', 'wuzi'] },
]
