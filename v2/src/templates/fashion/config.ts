import { assetPath } from "@/lib/utils";
import type { TemplateConfig, TemplateSectionSpec } from "@/lib/motion";

export type FashionSeasonId = "ss26" | "aw26" | "resort";

export interface FashionLook {
  id: string;
  seasonId: FashionSeasonId;
  lookNumber: string;
  atelierCode: string;
  titleZh: string;
  titleEn: string;
  image: string;
  objectPosition: string;
  scaleClass?: string;
  fabricComposition: string;
  fabricWeight: string;
  tailoringHours: string;
  provenance: string;
  edition: string;
  silhouetteNote: string;
  craftDetails: string[];
}

export interface FashionSeason {
  id: FashionSeasonId;
  code: string;
  label: string;
  titleEn: string;
  year: string;
  venue: string;
  editorialNote: string;
  palette: string[];
  looks: FashionLook[];
}

export interface FashionAtelierPillar {
  index: string;
  titleZh: string;
  titleEn: string;
  metric: string;
  description: string;
}

export interface FashionSalonCity {
  id: string;
  cityZh: string;
  cityEn: string;
  address: string;
  dates: string;
}

export const FASHION_SECTIONS: TemplateSectionSpec[] = [
  {
    id: "hero",
    label: "高定秀场序幕",
    description: "纯白画廊视界、居中竖幅秀场图版、瑞士网格细线排版与磁性预约按钮",
    defaultEnabled: true,
  },
  {
    id: "collection",
    label: "三季秀场画册",
    description: "SS26 / AW26 / RESORT 三季动态切换、面料规格与单品档案抽屉",
    defaultEnabled: true,
  },
  {
    id: "atelier",
    label: "工坊织物篇章",
    description: "全幅织物摄影 GSAP 滚动视差与逐句点亮的工艺宣言",
    defaultEnabled: true,
  },
  {
    id: "cta",
    label: "私人沙龙预约",
    description: "Trunk Show 私人预览席位预约与极简高定页脚",
    defaultEnabled: true,
  },
];

export const DEFAULT_FASHION_CONFIG: TemplateConfig = {
  brandName: "素序高定 / ATELIER VERA",
  heroTitle: "2026 秋冬高定 ·\n静默雕塑",
  heroSubtitle:
    "以建筑廓形重写身体与织物的边界。摒弃浮华装饰，仅借科莫重磅真丝、托斯卡纳初剪羊毛与巴黎立裁工坊的克制针脚，构筑可被穿戴的当代雕塑。",
  accentColor: "#991B1B",
  motionSpeed: 1,
  enableWebGL: false,
  enabledSections: {
    hero: true,
    collection: true,
    atelier: true,
    cta: true,
  },
  ctaText: "预约私人沙龙试装",
};

export const FASHION_SEASONS: FashionSeason[] = [
  {
    id: "ss26",
    code: "01 / SS26",
    label: "SS26 静默雕塑",
    titleEn: "SILENT SCULPTURE",
    year: "2026 春夏",
    venue: "PARIS · PALAIS DE TOKYO",
    editorialNote:
      "以单块未经拼接的整幅重磅真丝绉与冷白精纺羊毛为媒材，借由肩线微倾与斜裁垂坠，捕捉白昼光线滑过身体折面时的静谧张力。",
    palette: ["#FFFFFF", "#E7E5E4", "#1C1917", "#991B1B"],
    looks: [
      {
        id: "ss26-look-01",
        seasonId: "ss26",
        lookNumber: "LOOK 01",
        atelierCode: "AV-SS26-001",
        titleZh: "单褶建筑领长风衣",
        titleEn: "Monolith Fold Architectural Coat",
        image: assetPath("/assets/templates/fashion-01.png"),
        objectPosition: "50% 18%",
        fabricComposition: "100% 科莫双面重磅真丝绉 · 桑蚕丝衬里",
        fabricWeight: "340 g/m²",
        tailoringHours: "148 小时手工立裁",
        provenance: "巴黎圣奥诺雷工坊 · 意大利科莫织造",
        edition: "全球限量 12 件 · 独立刺绣编号",
        silhouetteNote:
          "无肩垫结构依靠内嵌马尾衬撑起利落折角，行走时下摆呈现雕塑般的柱状垂坠。",
        craftDetails: [
          "前襟采用 4.2 米整幅面料一次折纸式立裁，零多余省道",
          "全手工暗藏丝线锁边，内衬接缝全部以法式包缝收口",
          "领口内侧隐藏式磁吸暗扣，可于立领与大驳领间自由切换",
        ],
      },
      {
        id: "ss26-look-02",
        seasonId: "ss26",
        lookNumber: "LOOK 02",
        atelierCode: "AV-SS26-014",
        titleZh: "斜裁象牙白真丝长裙",
        titleEn: "Bias-Cut Ivory Silk Column Gown",
        image: assetPath("/assets/templates/fashion-02.png"),
        objectPosition: "32% 45%",
        scaleClass: "scale-[1.06]",
        fabricComposition: "94% 6A 级双宫桑蚕丝 · 6% 精纺亚麻",
        fabricWeight: "215 g/m²",
        tailoringHours: "96 小时手工斜裁",
        provenance: "上海巨鹿路高定工坊 · 湖州古法缫丝",
        edition: "全球限量 18 件 · 专属量体定制",
        silhouetteNote:
          "45° 绝对斜裁贴合脊椎曲线，后背留白以一根极细绯红丝绳平衡视觉重心。",
        craftDetails: [
          "成衣静置垂挂 72 小时自然定型后再行手工修剪下摆",
          "采用单针手工卷边工艺，每厘米 11 针均匀密缝",
          "腰侧隐形骨撑仅重 18 克，提供轻盈而笃定的支撑感",
        ],
      },
      {
        id: "ss26-look-03",
        seasonId: "ss26",
        lookNumber: "LOOK 03",
        atelierCode: "AV-SS26-027",
        titleZh: "无结构廓形精纺西装",
        titleEn: "Unstructured Virgin Wool Tailoring",
        image: assetPath("/assets/templates/fashion-01.png"),
        objectPosition: "50% 62%",
        scaleClass: "scale-[1.12]",
        fabricComposition: "88% 托斯卡纳 Super 160s 初剪羊毛 · 12% 桑蚕丝",
        fabricWeight: "260 g/m²",
        tailoringHours: "112 小时半麻衬工艺",
        provenance: "米兰布雷拉裁缝室 · 比耶拉织布厂",
        edition: "全球限量 20 套 · 附面料溯源卡",
        silhouetteNote:
          "刻意拉长的袖山比例与极简无袋盖设计，弱化性别界限，突出冷峻的线条秩序。",
        craftDetails: [
          "手工纳驳头 1,800 针，使翻领呈现出自然的微弧立体感",
          "天然水牛角哑光纽扣，经手工抛光至如墨玉般温润",
          "后开衩暗藏绯红真丝滚边，随步履若隐若现",
        ],
      },
    ],
  },
  {
    id: "aw26",
    code: "02 / AW26",
    label: "AW26 暗夜流光",
    titleEn: "NOCTURNE SHEEN",
    year: "2026 秋冬",
    venue: "SHANGHAI · WEST BUND ART MUSEUM",
    editorialNote:
      "在深邃的黑曜石色与暗绯红之间寻找光线的折射。高支羊绒、手工压褶缎面与重磅毡化羊毛交织，呈现如建筑暗影般的冬季仪式感。",
    palette: ["#0A0A0A", "#27272A", "#991B1B", "#F5F5F4"],
    looks: [
      {
        id: "aw26-look-01",
        seasonId: "aw26",
        lookNumber: "LOOK 01",
        atelierCode: "AV-AW26-004",
        titleZh: "黑曜石双面羊绒斗篷大衣",
        titleEn: "Obsidian Double-Faced Cashmere Cape",
        image: assetPath("/assets/templates/fashion-01.png"),
        objectPosition: "50% 35%",
        fabricComposition: "100% 内蒙古阿拉善顶级山羊绒（双面手缝）",
        fabricWeight: "580 g/m²",
        tailoringHours: "184 小时手工剖缝",
        provenance: "巴黎工坊立裁 · 阿拉善白绒原产",
        edition: "全球限量 8 件 · 典藏级档案款",
        silhouetteNote:
          "披肩式双层结构包覆双肩，静止时宛如一块完整切割的黑曜石，行走间流露柔韧光晕。",
        craftDetails: [
          "双层面料手工剖开 8 毫米并隐形挑缝，全衣无一处机缝明线",
          "领口内置可拆卸高领围脖，兼顾严冬保暖与建筑轮廓",
          "每件耗用 6 只阿拉善白山羊全年梳绒，触感如温热绸缎",
        ],
      },
      {
        id: "aw26-look-02",
        seasonId: "aw26",
        lookNumber: "LOOK 02",
        atelierCode: "AV-AW26-019",
        titleZh: "绯红内衬雕塑感晚装礼服",
        titleEn: "Crimson-Lined Sculptural Evening Dress",
        image: assetPath("/assets/templates/fashion-02.png"),
        objectPosition: "65% 42%",
        scaleClass: "scale-[1.08]",
        fabricComposition: "76% 法国里昂公爵缎 · 24% 精纺羊毛混纺",
        fabricWeight: "310 g/m²",
        tailoringHours: "210 小时手工塑形",
        provenance: "巴黎圣奥诺雷工坊 · 法国里昂丝织厂",
        edition: "全球限量 6 件 · 仅限私人沙龙定制",
        silhouetteNote:
          "不对称悬垂胸衣与收紧的高腰线条形成戏剧张力，转身瞬间露出一抹克制的高定绯红。",
        craftDetails: [
          "内部采用 14 根法式鲸骨替代柔韧支撑，零束缚贴合身形",
          "手工蒸汽定型褶裥历时 40 小时，确保光线反射层次分明",
          "裙摆内侧缀有手工织造真丝签标，可定制藏家姓名缩写",
        ],
      },
      {
        id: "aw26-look-03",
        seasonId: "aw26",
        lookNumber: "LOOK 03",
        atelierCode: "AV-AW26-032",
        titleZh: "重磅精纺高领束腰夹克",
        titleEn: "Heavyweight Funnel-Neck Cinched Jacket",
        image: assetPath("/assets/templates/fashion-02.png"),
        objectPosition: "50% 60%",
        scaleClass: "scale-[1.14]",
        fabricComposition: "90% 英国哈德斯菲尔德精纺羊毛 · 10% 桑蚕丝",
        fabricWeight: "420 g/m²",
        tailoringHours: "126 小时手工缝制",
        provenance: "上海工坊 · 英国约克郡织造",
        edition: "全球限量 15 件 · 独立编号",
        silhouetteNote:
          "建筑感立领包裹颈部线条，腰部以精密弧形省道收束出沙漏般的利落骨相。",
        craftDetails: [
          "袖笼采用手工归拔工艺，抬臂时肩部依旧维持平直如尺",
          "隐藏式双排暗扣与手工锁扣眼，极简正面不留视觉干扰",
          "配同材质高腰宽腿长裤，可完整呈现秀场修长比例",
        ],
      },
    ],
  },
  {
    id: "resort",
    code: "03 / RESORT",
    label: "RESORT 海岸亚麻",
    titleEn: "COASTAL LINEN",
    year: "2027 早春度假",
    venue: "MALLORCA · LIMESTONE CLIFF PAVILION",
    editorialNote:
      "面向地中海炽烈正午与微咸海风。未经漂白的比利时原色长绒亚麻、手工抽纱与轻盈桑蚕丝薄纱，赋予高定服装以呼吸般的松弛秩序。",
    palette: ["#FAFAF9", "#D6D3D1", "#78716C", "#991B1B"],
    looks: [
      {
        id: "resort-look-01",
        seasonId: "resort",
        lookNumber: "LOOK 01",
        atelierCode: "AV-RS27-002",
        titleZh: "原色亚麻褶裥长袍外套",
        titleEn: "Raw Belgian Linen Pleated Robe",
        image: assetPath("/assets/templates/fashion-02.png"),
        objectPosition: "48% 35%",
        fabricComposition: "100% 比利时科特赖克雨露沤制长绒亚麻",
        fabricWeight: "245 g/m²",
        tailoringHours: "82 小时手工抽纱与缝制",
        provenance: "米兰工坊 · 比利时科特赖克织造",
        edition: "全球限量 24 件 · 季节限定",
        silhouetteNote:
          "保留亚麻天然的微皱骨感，宽大落肩与可调节腰带令廓形在建筑感与度假松弛间自如游走。",
        craftDetails: [
          "采用零化学漂白原生纱线，经三次山泉水洗呈现柔和暖白",
          "袖口与下摆饰以手工拉丝抽纱细节，透气且极具触感",
          "天然淡水贝母暗扣，在日光下折射出细腻的珍珠微光",
        ],
      },
      {
        id: "resort-look-02",
        seasonId: "resort",
        lookNumber: "LOOK 02",
        atelierCode: "AV-RS27-011",
        titleZh: "真丝欧根纱悬垂露背裙",
        titleEn: "Silk Organza Draped Open-Back Dress",
        image: assetPath("/assets/templates/fashion-01.png"),
        objectPosition: "50% 28%",
        scaleClass: "scale-[1.08]",
        fabricComposition: "100% 意大利双层极轻真丝欧根纱",
        fabricWeight: "95 g/m²",
        tailoringHours: "104 小时手工贴衬",
        provenance: "巴黎工坊 · 意大利科莫织造",
        edition: "全球限量 16 件 · 私人定制",
        silhouetteNote:
          "双层半透明欧根纱叠加出朦胧的建筑景深，海风拂过时如白色帆布般轻盈舒展。",
        craftDetails: [
          "所有接缝采用 2 毫米极细法式来去缝，透光检视亦无瑕疵",
          "肩带内置极细真丝包芯绳，轻盈承托却不在肩头留痕",
          "下摆采用手工滚边，保留微微外扩的雕塑感裙型",
        ],
      },
      {
        id: "resort-look-03",
        seasonId: "resort",
        lookNumber: "LOOK 03",
        atelierCode: "AV-RS27-019",
        titleZh: "粗纺丝麻廓形短袖衬衫套装",
        titleEn: "Raw Silk-Linen Boxy Set",
        image: assetPath("/assets/templates/fashion-01.png"),
        objectPosition: "50% 72%",
        scaleClass: "scale-[1.15]",
        fabricComposition: "55% 野生柞蚕丝 · 45% 法国诺曼底亚麻",
        fabricWeight: "230 g/m²",
        tailoringHours: "74 小时精工缝制",
        provenance: "上海工坊 · 诺曼底亚麻原产",
        edition: "全球限量 30 套 · 独立编号",
        silhouetteNote:
          "箱型短袖上衣配以双褶高腰长裤，利落的几何比例让度假装束同样保有画廊级的庄重。",
        craftDetails: [
          "保留柞蚕丝天然结节纹理，每件成衣肌理皆独一无二",
          "裤腰内侧配有双段隐形调节袢，无需皮带亦可精准贴合",
          "后领口点缀 4 毫米手工绯红丝线十字绣工坊印记",
        ],
      },
    ],
  },
];

export const FASHION_ATELIER_MANIFESTO =
  "真正的高级定制从不喧哗。它藏匿于一万两千针手工暗缝的克制之中，藏匿于科莫织机缓慢吐出的重磅真丝里，也藏匿于剪刀落下前那三秒钟的绝对静默。当装饰退场，唯有比例、骨相与织物自身的重力，在身体周围雕刻出历久弥新的永恒秩序。";

export const FASHION_ATELIER_PILLARS: FashionAtelierPillar[] = [
  {
    index: "01",
    titleZh: "人台直接立裁",
    titleEn: "DIRECT DRAPING",
    metric: "140+ HRS",
    description:
      "每一件秀场原型皆不依赖平面套版，而由首席制版师以整幅坯布在木质人台上直接推敲折面与重力垂坠。",
  },
  {
    index: "02",
    titleZh: "溯源天然织物",
    titleEn: "PROVENANCE TEXTILES",
    metric: "100% NATURAL",
    description:
      "严选意大利科莫真丝、托斯卡纳超细初剪羊毛与比利时雨露亚麻，拒绝合成化纤，保留织物随岁月呼吸的生命力。",
  },
  {
    index: "03",
    titleZh: "三次私人试身",
    titleEn: "TRIPLE FITTING",
    metric: "BESPOKE FIT",
    description:
      "从坯布初试、半成衣微调至最终交付，历经三次一对一沙龙量体，让雕塑廓形如第二层肌肤般贴合步履。",
  },
];

export const FASHION_SALON_CITIES: FashionSalonCity[] = [
  {
    id: "shanghai",
    cityZh: "上海 · 巨鹿路私人沙龙",
    cityEn: "SHANGHAI SALON",
    address: "静安区巨鹿路 758 号静谧洋房 2F",
    dates: "2026.10.18 – 11.30",
  },
  {
    id: "beijing",
    cityZh: "北京 · 三里屯静谧空间",
    cityEn: "BEIJING TRUNK SHOW",
    address: "朝阳区三里屯北区 N8 艺廊层",
    dates: "2026.11.06 – 12.15",
  },
  {
    id: "paris",
    cityZh: "巴黎 · 圣奥诺雷工坊",
    cityEn: "PARIS ATELIER",
    address: "24 Rue du Faubourg Saint-Honoré",
    dates: "全年预约制开放",
  },
];
