// Widths are in anvil units. Each pose registers the grip and a solid point on the main blade.
function bladeArt(file: string, forgeWidth: number, contact: [number, number], rotation = 0, name = '', detail = '') {
  return { url: new URL(`./assets/weapons/${file}.webp`, import.meta.url).href, forgeWidth, contact, rotation, name, detail }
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
  mozhu: { name: '墨竹', kind: '直剑', detail: '墨绿剑脊间生着银白竹节，一簇竹叶攒成剑格。',
    art: {
      base: bladeArt('11-mozhu', 196, [0.5594, 0.3955]),
      mingqi: bladeArt('11-mozhu-mingqi', 196, [0.5594, 0.3907], 0,
        '青筠漱玉', '翠色从竹节间透出来，金箍扣住刃身，柄上的玉叶舒开了。'),
      tianzhu: bladeArt('11-mozhu-tianzhu', 196, [0.5594, 0.3536], 0,
        '湘灵泣凤', '金枝绕过碧竹锋脊，在剑尖拢成一片新叶。'),
    } },
  chenzhong: { name: '沉钟', kind: '重剑', detail: '青铜古钟覆在厚刃根部，乌铁剑面还留着烟色。',
    art: {
      base: bladeArt('12-chenzhong', 183, [0.5594, 0.3857]),
      mingqi: bladeArt('12-chenzhong-mingqi', 183, [0.5594, 0.4042], 0,
        '霜钟振壑', '钟口显出悬锤，黄铜回纹沿厚重的刃缘折过两道弯。'),
      tianzhu: bladeArt('12-chenzhong-tianzhu', 183, [0.5594, 0.397], 0,
        '钧天雷音', '层叠的钟架托住悬锤，金色音纹从钟口一路荡到重锋。'),
    } },
  yudeng: { name: '鱼灯', kind: '直剑', detail: '鱼尾收在柄首，青鳞沿着直刃铺开，柄下垂着一粒灯火。',
    art: {
      base: bladeArt('13-yudeng', 181, [0.5594, 0.2823]),
      mingqi: bladeArt('13-yudeng-mingqi', 181, [0.5594, 0.2623], 0,
        '锦鳞衔珠', '锦鲤张开红鳍护住剑根，金线游过青鳞，柄下的小灯结起红穗。'),
      tianzhu: bladeArt('13-yudeng-tianzhu', 181, [0.5594, 0.2741], 0,
        '龙门星舫', '赤鳞铺满剑锋，彩鳍在灯心四周舒展，尾端一盏绛灯照路。'),
    } },
  hejing: { name: '鹤颈', kind: '弧刃', detail: '白鹤曲颈回首，颈下牵出一线薄而上挑的银弧。',
    art: {
      base: bladeArt('14-hejing', 205, [0.5594, 0.626]),
      mingqi: bladeArt('14-hejing-mingqi', 205, [0.5594, 0.5731], 0,
        '云皋振羽', '丹顶、长喙与几根银羽渐次分明，缕缕羽纹叠上弧刃。'),
      tianzhu: bladeArt('14-hejing-tianzhu', 205, [0.5594, 0.493], 0,
        '松风仙驭', '白翼在剑根完全展开，双翅合护玉珠，尾羽顺势化入弯锋。'),
    } },
  rishi: { name: '日蚀', kind: '双刃', detail: '金、玄两柄弧刃一明一暗，两枚半月护手相向而生。',
    art: {
      base: bladeArt('15-rishi', 188, [0.5594, 0.7149]),
      mingqi: bladeArt('15-rishi-mingqi', 188, [0.5594, 0.3795], 0,
        '金乌吞影', '长刃的金芒由日轮向外放射，另一柄将寒紫月光锁进银钩。'),
      tianzhu: bladeArt('15-rishi-tianzhu', 188, [0.5594, 0.31], 0,
        '重光破晦', '日轮生出金色冕芒，蚀月覆上紫夜，两刃各拖一道流火。'),
    } },
  huilang: { name: '回廊', kind: '镂空剑', detail: '修长的方窗贯穿剑心，两条银刃在尖端重新合拢。',
    art: {
      base: bladeArt('16-huilang', 195, [0.5594, 0.5288]),
      mingqi: bladeArt('16-huilang-mingqi', 195, [0.5594, 0.2877], 0,
        '曲槛流金', '金色廊柱架入剑心，将一扇长窗分成两进。'),
      tianzhu: bladeArt('16-huilang-tianzhu', 195, [0.5594, 0.3821], 0,
        '瑶台月廊', '重檐沿着剑脊起伏，四扇月洞门在金廊里依次敞开。'),
    } },
  hupo: { name: '琥珀', kind: '晶刃', detail: '蜜色晶刃里凝着一枝古叶，叶脉在光里浮出来。',
    art: {
      base: bladeArt('17-hupo', 184, [0.5594, 0.4403]),
      mingqi: bladeArt('17-hupo-mingqi', 184, [0.5594, 0.401], 0,
        '松脂凝金', '松枝结作剑格，金色棱面把晶心里的叶片映成两重。'),
      tianzhu: bladeArt('17-hupo-tianzhu', 184, [0.5594, 0.3734], 0,
        '万古藏秋', '虬枝从柄侧盘起，深沉的赤金珀心封住一整枝秋叶。'),
    } },
  zhulong: { name: '烛龙', kind: '直剑', detail: '乌红剑锋压着一线暗火，铜质剑格里睁着一只龙眼。',
    art: {
      base: bladeArt('18-zhulong', 201, [0.5594, 0.4044]),
      mingqi: bladeArt('18-zhulong-mingqi', 201, [0.5594, 0.4029], 0,
        '赤瞳衔烛', '长角从眼睑上方生出，暗红逆鳞沿着一线橙火掀起。'),
      tianzhu: bladeArt('18-zhulong-tianzhu', 201, [0.5594, 0.3628], 0,
        '九阴开暝', '金焰绕龙瞳张成冠冕，火从鳞隙一路烧到剑尖，柄尾也亮如烛芯。'),
    } },
  qiushui: { name: '秋水', kind: '直剑', detail: '蓝银直刃平滑如水，两钩银波托着一滴蓝玉。',
    art: {
      base: bladeArt('19-qiushui', 203, [0.5594, 0.4011]),
      mingqi: bladeArt('19-qiushui-mingqi', 203, [0.5594, 0.384], 0,
        '寒潭映月', '银框映着一轮明月，靛蓝水纹沿刃面缓缓散开。'),
      tianzhu: bladeArt('19-qiushui-tianzhu', 203, [0.5594, 0.3493], 0,
        '天河泻影', '湛蓝水珠浮在翻卷的银浪间，清光沿冰蓝剑锋泻出。'),
    } },
  yueya: { name: '月牙', kind: '短刃', detail: '一弯银色短刃自紫柄挑起，月华藏在柄首的圆珠里。',
    art: {
      base: bladeArt('20-yueya', 144, [0.5594, 0.6733]),
      mingqi: bladeArt('20-yueya-mingqi', 144, [0.5594, 0.67], 0,
        '银钩挂露', '细金包住月刃的内弧，新生的小月钩悬着一滴清露。'),
      tianzhu: bladeArt('20-yueya-tianzhu', 144, [0.5594, 0.6891], 0,
        '广寒清魄', '金桂在月钩下开满，长叶垂过银刃，桂影映在一弯月色里。'),
    } },
  guhong: { name: '孤鸿', kind: '直剑', detail: '雁翼向两侧展开，护住剑柄。',
    art: {
      base: bladeArt('21-guhong', 200, [0.5598, 0.3629]),
      mingqi: bladeArt('21-guhong-mingqi', 200, [0.5598, 0.35], 0,
        '霜翎掠影', '两侧雁翼护手镀上暖金羽缘，修长剑脊寒光彻骨。'),
      tianzhu: bladeArt('21-guhong-tianzhu', 200, [0.5598, 0.3021], 0,
        '万里云程', '鸿羽金铭横越白银剑心，天际星芒伴双翼齐飞。'),
    } },
  duanbei: { name: '断碑', kind: '阔剑', detail: '碑首残缺，石面刻有古字。',
    art: {
      base: bladeArt('22-duanbei', 193, [0.5598, 0.4556]),
      mingqi: bladeArt('22-duanbei-mingqi', 193, [0.5598, 0.4672], 0,
        '金石留铭', '残缺石刃边缘泛起古铜金线，碑面古字愈发苍劲。'),
      tianzhu: bladeArt('22-duanbei-tianzhu', 193, [0.5598, 0.4594], 0,
        '千秋封禅', '上古金篆深深烙入断碑石脊，岁月星尘悬浮缺口。'),
    } },
  fengzhen: { name: '蜂针', kind: '刺剑', detail: '金黑细刃，尖如蜂针。',
    art: {
      base: bladeArt('23-fengzhen', 209, [0.5598, 0.4013]),
      mingqi: bladeArt('23-fengzhen-mingqi', 209, [0.5598, 0.4019], 0,
        '金翼藏锋', '黑金条纹刃面亮起锐利金芒，细尖寒星一点。'),
      tianzhu: bladeArt('23-fengzhen-tianzhu', 209, [0.5598, 0.3092], 0,
        '惊蛰破甲', '雷纹金篆顺细刺直贯针尖，金芒星点蓄势待发。'),
    } },
  huichao: { name: '回潮', kind: '弧刃', detail: '刃尖反卷，卷起一重浪头。',
    art: {
      base: bladeArt('24-huichao', 200, [0.5598, 0.6776]),
      mingqi: bladeArt('24-huichao-mingqi', 200, [0.5598, 0.6981], 0,
        '卷雪惊涛', '反卷浪尖镀满银金泡沫高光，潮纹自剑根奔涌。'),
      tianzhu: bladeArt('24-huichao-tianzhu', 200, [0.5598, 0.6897], 0,
        '沧溟归宗', '潮汐秘纹盘旋于卷浪弧腹，碧海星珠随浪浮沉。'),
    } },
  biyi: { name: '比翼', kind: '双剑', detail: '一左一右，各是一把翼形剑。',
    art: {
      base: bladeArt('25-biyi', 207, [0.5598, 0.6029]),
      mingqi: bladeArt('25-biyi-mingqi', 207, [0.5598, 0.2902], 0,
        '彩翼双飞', '青赤双剑羽缘尽染鎏金，两柄护手遥相辉映。'),
      tianzhu: bladeArt('25-biyi-tianzhu', 207, [0.5598, 0.6024], 0,
        '云汉同心', '比翼金纹分烙左右双锋，成对星芒在双剑间流转。'),
    } },
  xingyao: { name: '星钥', kind: '异形剑', detail: '末端有齿，轮廓如古钥。',
    art: {
      base: bladeArt('26-xingyao', 200, [0.5598, 0.355]),
      mingqi: bladeArt('26-xingyao-mingqi', 200, [0.5598, 0.3755], 0,
        '璇玑启锁', '镂空钥环与末端剑齿镀上明金，齿缝寒光流溢。'),
      tianzhu: bladeArt('26-xingyao-tianzhu', 200, [0.5598, 0.4118], 0,
        '天门司钥', '星官秘篆烙于古钥主干，北辰星芒环绕钥齿闪烁。'),
    } },
  zileng: { name: '紫棱', kind: '晶刃', detail: '不对称紫晶面切出斜锋。',
    art: {
      base: bladeArt('27-zileng', 187, [0.5598, 0.4212]),
      mingqi: bladeArt('27-zileng-mingqi', 187, [0.5598, 0.345], 0,
        '紫电切云', '不对称紫晶切面勾出璀璨金棱，斜锋折射霞光。'),
      tianzhu: bladeArt('27-zileng-tianzhu', 187, [0.5598, 0.4005], 0,
        '天枢紫微', '紫微星篆嵌于晶面折角，淡紫星尘沿斜锋浮游。'),
    } },
  guixu: { name: '归墟', kind: '直剑', detail: '剑心墨黑，暗晕沿刃扩散。',
    art: {
      base: bladeArt('28-guixu', 200, [0.5598, 0.4102]),
      mingqi: bladeArt('28-guixu-mingqi', 200, [0.5598, 0.4142], 0,
        '玄渊映金', '墨黑剑心外缘浮起一圈暗金汐线，深渊微露曙色。'),
      tianzhu: bladeArt('28-guixu-tianzhu', 200, [0.5598, 0.4062], 0,
        '万川终始', '漩涡秘纹烙入玄黑核心，幽紫星芒如星辰坠渊。'),
    } },
  hongchou: { name: '红绸', kind: '软刃', detail: '绸带般的曲线绕过剑脊。',
    art: {
      base: bladeArt('29-hongchou', 203, [0.5598, 0.4195]),
      mingqi: bladeArt('29-hongchou-mingqi', 203, [0.5598, 0.4908], 0,
        '流霞绕指', '翻折绸刃边缘织入赤金丝线，柔弧流转华彩。'),
      tianzhu: bladeArt('29-hongchou-tianzhu', 203, [0.5598, 0.444], 0,
        '霓裳惊鸿', '飞天金纹顺红绸折面舒展，暖金星屑随绸带轻舞。'),
    } },
  cuoying: { name: '错影', kind: '双剑', detail: '长短双剑，前后错落。',
    art: {
      base: bladeArt('30-cuoying', 207, [0.5598, 0.2826]),
      mingqi: bladeArt('30-cuoying-mingqi', 207, [0.5598, 0.2618], 0,
        '朔望交辉', '长短双刃一银一紫皆镀金锋，错落剑影层次分明。'),
      tianzhu: bladeArt('30-cuoying-tianzhu', 207, [0.5598, 0.2895], 0,
        '双星伴月', '交错金篆同时烙印长短双剑，双色星芒前后呼应。'),
    } },
  fushan: { name: '负山', kind: '阔剑', detail: '厚重剑脊层叠如岩。',
    art: {
      base: bladeArt('31-fushan', 193, [0.5598, 0.4338]),
      mingqi: bladeArt('31-fushan-mingqi', 193, [0.5598, 0.4273], 0,
        '层岩耸翠', '层叠岩脊逐级镀上金晖，厚重剑腹稳若磐石。'),
      tianzhu: bladeArt('31-fushan-tianzhu', 193, [0.5598, 0.502], 0,
        '坤舆载物', '山岳金篆深嵌层岩主脊，大地金星环绕重锋。'),
    } },
  cangye: { name: '藏叶', kind: '短剑', detail: '叶面折起，折痕通向剑尖。',
    art: {
      base: bladeArt('32-cangye', 150, [0.5598, 0.4116]),
      mingqi: bladeArt('32-cangye-mingqi', 150, [0.5598, 0.3813], 0,
        '翻叶见金', '翻折叶尖透出淡金叶背，主脉金线直通锋端。'),
      tianzhu: bladeArt('32-cangye-tianzhu', 150, [0.5598, 0.3739], 0,
        '一叶知秋', '叶脉秘纹烙满翠金短刃，秋露星芒悬于折痕之畔。'),
    } },
  luoxia: { name: '落霞', kind: '直剑', detail: '橘红剑身，护手如云。',
    art: {
      base: bladeArt('33-luoxia', 200, [0.5598, 0.4118]),
      mingqi: bladeArt('33-luoxia-mingqi', 200, [0.5598, 0.4023], 0,
        '暮云烧空', '橘红剑身燃起鎏金霞边，双卷祥云护手瑞气盈盈。'),
      tianzhu: bladeArt('33-luoxia-tianzhu', 200, [0.5598, 0.3957], 0,
        '孤鹜齐飞', '云霞金篆横贯绯金长刃，晚星微芒在霞光中浮现。'),
    } },
  shuangshenglian: { name: '双生莲', kind: '双刃', detail: '两刃并排，合成莲形。',
    art: {
      base: bladeArt('34-shuangshenglian', 199, [0.5598, 0.6856]),
      mingqi: bladeArt('34-shuangshenglian-mingqi', 199, [0.5598, 0.3729], 0,
        '并蒂含芳', '并排莲瓣双刃勾出粉金锋缘，中缝依然澄澈通透。'),
      tianzhu: bladeArt('34-shuangshenglian-tianzhu', 199, [0.5598, 0.3421], 0,
        '净世金莲', '莲华秘纹对称烙于双瓣实刃，清雅星尘自莲心升起。'),
    } },
  suoyun: { name: '锁云', kind: '镂空剑', detail: '连环的云纹间透出空隙。',
    art: {
      base: bladeArt('35-suoyun', 200, [0.5598, 0.5]),
      mingqi: bladeArt('35-suoyun-mingqi', 200, [0.5598, 0.442], 0,
        '金环绾雾', '三重镂空云环尽镀暖金边线，环内天光通透如初。'),
      tianzhu: bladeArt('35-suoyun-tianzhu', 200, [0.5598, 0.3065], 0,
        '九霄云锁', '云篆金纹顺实心底刃与云脊延展，星辉穿云眼而过。'),
    } },
  guanchao: { name: '观潮', kind: '异形剑', detail: '刃腹之中，蓝珠悬空。',
    art: {
      base: bladeArt('36-guanchao', 200, [0.6591, 0.625]),
      mingqi: bladeArt('36-guanchao-mingqi', 200, [0.6591, 0.6912], 0,
        '明珠映浪', '上下浪颚镀亮银金锋线，刃腹悬空蓝珠清辉大盛。'),
      tianzhu: bladeArt('36-guanchao-tianzhu', 200, [0.6591, 0.7432], 0,
        '海月生潮', '潮音金铭烙印上下实心刃颚，星芒拱卫悬空海珠。'),
    } },
  yinghe: { name: '萤河', kind: '直剑', detail: '深青刃上，萤光浮游。',
    art: {
      base: bladeArt('37-yinghe', 200, [0.5598, 0.3971]),
      mingqi: bladeArt('37-yinghe-mingqi', 200, [0.5598, 0.3598], 0,
        '流萤染金', '深青剑脊镀上翠金微光，浮游萤火愈发明澈灵动。'),
      tianzhu: bladeArt('37-yinghe-tianzhu', 200, [0.5598, 0.3639], 0,
        '星汉浮槎', '银河秘篆隐于深青剑面，漫天星萤与金纹交相辉映。'),
    } },
  jinghu: { name: '镜湖', kind: '直剑', detail: '剑身如镜，映出一片天光。',
    art: {
      base: bladeArt('38-jinghu', 200, [0.5598, 0.424]),
      mingqi: bladeArt('38-jinghu-mingqi', 200, [0.5598, 0.4358], 0,
        '水天涵金', '如镜剑面映出鎏金云影，平湖远山尽收锋锷之间。'),
      tianzhu: bladeArt('38-jinghu-tianzhu', 200, [0.5598, 0.4066], 0,
        '万里澄明', '山水金篆融于镜面天光，清冷星芒如夜星落湖。'),
    } },
  sangengxue: { name: '三更雪', kind: '直剑', detail: '刃上悬着三片雪。',
    art: {
      base: bladeArt('39-sangengxue', 200, [0.5598, 0.4024]),
      mingqi: bladeArt('39-sangengxue-mingqi', 200, [0.5598, 0.3922], 0,
        '寒梅映雪', '霜白细刃浮起清金锋芒，刃上三片六出冰花晶莹剔透。'),
      tianzhu: bladeArt('39-sangengxue-tianzhu', 200, [0.5598, 0.3989], 0,
        '琼楼玉宇', '冰晶金篆烙入霜色剑脊，凛冽星雪在三朵冰花间流转。'),
    } },
  wuzi: { name: '无字', kind: '光刃', detail: '静时唯见剑柄，挥动方显光刃。',
    art: {
      base: bladeArt('40-wuzi', 200, [0.5598, 0.2944]),
      mingqi: bladeArt('40-wuzi-mingqi', 200, [0.5598, 0.331], 0,
        '微茫孕锋', '静置亦见剑格吐出半寸星芒剑芽，无形锋气初成。'),
      tianzhu: bladeArt('40-wuzi-tianzhu', 200, [0.5598, 0.3148], 0,
        '太虚无相', '太虚金篆隐现于澄明光廓，不挥亦自带天铸星辉，挥动则耀金满堂。'),
    } },
} as const

export type WeaponId = keyof typeof weapons
export const weaponIds = Object.keys(weapons) as WeaponId[]
export type WeaponForm = 'base' | 'mingqi' | 'tianzhu'
export function weaponForm(_id: WeaponId, score: number): WeaponForm {
  return score < 70 ? 'base' : score < 130 ? 'mingqi' : 'tianzhu'
}

export function weaponFormLabel(id: WeaponId, form: WeaponForm) {
  return form === 'base' ? '初成素胚' : weapons[id].art[form].name
}

export function weaponDescription(id: WeaponId, form: WeaponForm) {
  if (form === 'base') return weapons[id].detail
  const { name, detail } = weapons[id].art[form]
  return `${name} · ${detail}`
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
