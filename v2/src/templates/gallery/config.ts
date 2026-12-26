import { assetPath } from "@/lib/utils";
import type { TemplateConfig, TemplateSectionSpec } from "@/lib/motion";

export interface GalleryPlate {
  id: string;
  hallId: string;
  catalogCode: string;
  titleZh: string;
  titleEn: string;
  artist: string;
  artistOrigin: string;
  year: string;
  medium: string;
  dimensions: string;
  collection: string;
  lightingSpec: string;
  image: string;
  imageAlt: string;
  objectPosition: string;
  wallLabel: string;
  audioDuration: string;
  audioDurationSec: number;
  audioNarrator: string;
  audioTranscript: string;
}

export interface GalleryHall {
  id: string;
  index: string;
  tabLabel: string;
  shortTitle: string;
  titleEn: string;
  floor: string;
  area: string;
  ceilingHeight: string;
  illuminance: string;
  acousticProfile: string;
  spatialSummary: string;
  plate: GalleryPlate;
}

export interface GalleryFloorStop {
  id: string;
  step: string;
  floor: string;
  zone: string;
  titleEn: string;
  duration: string;
  lighting: string;
  description: string;
}

export interface GalleryTicketTier {
  id: string;
  label: string;
  sublabel: string;
  price: number;
}

export const GALLERY_SECTIONS: TemplateSectionSpec[] = [
  {
    id: "hero",
    label: "特展序幕封面",
    description: "白盒美术馆瑞士策展排版、展期地点元信息与14px实体白边装裱主展品",
    defaultEnabled: true,
  },
  {
    id: "halls",
    label: "三厅交互导览与灯箱",
    description: "Motion layoutId 三厅切换、博物馆展签与带语音导览波形的策展灯箱",
    defaultEnabled: true,
  },
  {
    id: "curatorial",
    label: "策展前言与动线时间轴",
    description: "随滚动逐字点亮的策展人长文与跨楼层空间观展动线",
    defaultEnabled: true,
  },
  {
    id: "cta",
    label: "分时预约与美术馆页脚",
    description: "博物馆分时门票预约条、电子入场码与机构开放信息页脚",
    defaultEnabled: true,
  },
];

export const DEFAULT_GALLERY_CONFIG: TemplateConfig = {
  brandName: "白盒美术馆 / KUNSTHALLE",
  heroTitle: "当形体退场，\n光线成为作品",
  heroSubtitle:
    "2026 冬季年度大展汇集雕塑、水墨光影与空间声场三座独立展厅。在去除多余装饰的纯白建筑体量中，邀观者以步行与凝视重新测量光、材质与寂静的边界。",
  accentColor: "#1D4ED8",
  motionSpeed: 1,
  enableWebGL: false,
  enabledSections: {
    hero: true,
    halls: true,
    curatorial: true,
    cta: true,
  },
  ctaText: "确认分时预约",
};

export const GALLERY_EXHIBITION_META = {
  exhibitionNo: "EXHIBITION NO. 2026—04",
  datesAndVenue: "2026.11.01 — 2027.03.15 · 上海西岸",
  venueFull: "上海市徐汇区龙腾大道 2555 号 · 西岸白盒美术馆",
  hours: "周二至周日 10:00 — 19:00（18:15 停止入场 · 周一闭馆）",
  chiefCurator: "周景行 / Dr. Jingxing Zhou",
  coCurator: "Elena Lindqvist（苏黎世艺术馆客座策展人）",
  catalogEdition: "精装双语图录 · ISBN 978-7-5586-2026-4",
};

export const GALLERY_HALLS: GalleryHall[] = [
  {
    id: "hall-1",
    index: "01",
    tabLabel: "一号厅 · 极简雕塑",
    shortTitle: "极简雕塑",
    titleEn: "HALL I · MINIMALIST SCULPTURE",
    floor: "2F 东翼",
    area: "680 m²",
    ceilingHeight: "7.8 m 无柱挑高",
    illuminance: "150 Lux · 漫射天光",
    acousticProfile: "混响 0.9s · 沉静石材反射",
    spatialSummary:
      "一号厅以高侧天窗引入恒定北向自然光，削弱体块自身的重量感，使石材与青铜在一天之中呈现出缓慢推移的灰阶阴影。",
    plate: {
      id: "plate-01",
      hallId: "hall-1",
      catalogCode: "CAT. 01 / 2026",
      titleZh: "静默的柱体（第七号变奏）",
      titleEn: "Silent Monolith (Variation VII)",
      artist: "顾明川 / Gu Mingchuan",
      artistOrigin: "生于 1974 年，现工作生活于上海与巴塞尔",
      year: "2025",
      medium: "手工凿面汉白玉、氧化冷轧钢底座、自然漫射光",
      dimensions: "218 × 84 × 76 cm",
      collection: "白盒美术馆永久典藏 · 编号 KH-SC-2025-07",
      lightingSpec: "4000K 博物馆级无紫外线轨道射灯 · CRI 98",
      image: assetPath("/assets/templates/gallery-01.png"),
      imageAlt: "极简主义当代雕塑在纯白美术馆空间中的自然光影呈现",
      objectPosition: "center center",
      wallLabel:
        "艺术家历时十一个月以手工平凿修整整块矿石，仅在朝北立面保留一道 4 毫米的微弧凹槽。当午后天光掠过展厅中轴线，凹槽内的阴影便化作一根悬浮的细线，消解了石材本身的沉重质感。",
      audioDuration: "02:18",
      audioDurationSec: 138,
      audioNarrator: "策展人 周景行 原声导览",
      audioTranscript:
        "欢迎来到一号厅。请您先不要急于贴近作品，而是站在距离底座约三米的灰色地标线外观察。这件《静默的柱体》表面没有任何抛光涂层，您所看到的柔和亮边完全来自头顶 7.8 米高的锯齿天窗。当您沿顺时针方向缓慢绕行，石面上的微凿肌理会像纸张一样吸收光线……",
    },
  },
  {
    id: "hall-2",
    index: "02",
    tabLabel: "二号厅 · 水墨光影",
    shortTitle: "水墨光影",
    titleEn: "HALL II · INK & LUMINOUS GOLD",
    floor: "2F 南翼",
    area: "520 m²",
    ceilingHeight: "5.4 m 柔光吊顶",
    illuminance: "85 Lux · 恒湿低照度保护",
    acousticProfile: "混响 0.5s · 吸音织物墙面",
    spatialSummary:
      "二号厅采用 85 Lux 纸本保护级照度，令传统松烟墨色与手工金箔在低光环境下产生内敛的金属折射，还原东方屏风的观览呼吸。",
    plate: {
      id: "plate-02",
      hallId: "hall-2",
      catalogCode: "CAT. 02 / 2026",
      titleZh: "金箔与寒烟（双联画）",
      titleEn: "Gold Leaf & Winter Mist (Diptych)",
      artist: "沈清和 / Shen Qinghe",
      artistOrigin: "生于 1981 年，现工作生活于杭州与京都",
      year: "2026",
      medium: "手工皮纸、宿墨、24K 截金箔、胡桃木隐形内框",
      dimensions: "180 × 240 cm（双联总尺幅）",
      collection: "私人藏家惠借 · 亚洲当代纸本基金会支持",
      lightingSpec: "3200K 纸本低照度柔光洗墙 · 相对湿度 50%",
      image: assetPath("/assets/templates/gallery-02.png"),
      imageAlt: "水墨与金箔双联当代绘画作品，呈现东方留白与微光层次",
      objectPosition: "center center",
      wallLabel:
        "双联画以十二遍淡墨积染出湿润的雾层，再于纸背托贴极薄的手工金箔。正面观之沉静如冬夜江面；侧移三步，隐于纤维深处的暖金便随视角微微浮现，形成可随身体移动而变化的动态光场。",
      audioDuration: "02:44",
      audioDurationSec: 164,
      audioNarrator: "客座策展人 Elena Lindqvist / 中文配音",
      audioTranscript:
        "在二号厅，我们将环境照度严格控制在 85 勒克斯。这不仅是为了保护手工皮纸与天然胶墨，更是为了让您的瞳孔逐渐适应微暗的尺度。请试着向左移动两步，观察画面中央那道细微的暖金色边缘——它并非画在纸面，而是从纸张纤维背后透出的微光……",
    },
  },
  {
    id: "hall-3",
    index: "03",
    tabLabel: "三号厅 · 空间声场",
    shortTitle: "空间声场",
    titleEn: "HALL III · SPATIAL ACOUSTICS",
    floor: "3F 西翼",
    area: "740 m²",
    ceilingHeight: "6.6 m 声学折板顶",
    illuminance: "110 Lux · 线型窄束光",
    acousticProfile: "16 声道沉浸式环绕 · 42Hz 空间驻波",
    spatialSummary:
      "三号厅将建筑本身转化为乐器。十六组隐藏式定向扬声器沿混凝土梁柱排布，以低频脉冲与狭缝光线共同构筑可步入的时间雕塑。",
    plate: {
      id: "plate-03",
      hallId: "hall-3",
      catalogCode: "CAT. 03 / 2026",
      titleZh: "回声建筑学：第四象限",
      titleEn: "Architecture of Echoes: Quadrant IV",
      artist: "林序工作室 / Studio Linxu",
      artistOrigin: "成立于 2018 年，跨学科空间与声音艺术团体",
      year: "2026",
      medium: "16 通道空间音频、阳极氧化铝声学反射板、激光切光",
      dimensions: "场地特定装置 · 18.0 × 12.5 × 6.6 m",
      collection: "白盒美术馆 2026 年度委约创作",
      lightingSpec: "5000K 窄角 6° 线型控光 · 暗场高对比",
      image: assetPath("/assets/templates/agency-case-01.png"),
      imageAlt: "极简建筑光影与空间声场装置的几何构图",
      objectPosition: "center center",
      wallLabel:
        "装置实时采集展厅外部黄浦江面的风速与江轮低频震动，经算法转译为缓慢呼吸的声波矩阵。观者在展厅内移动的每一步，都会因声波相位干涉而听到截然不同的和声纹理。",
      audioDuration: "03:05",
      audioDurationSec: 185,
      audioNarrator: "声音艺术总监 林序 导览片段",
      audioTranscript:
        "您现在听到的是三号厅空间声场的双耳缩混节选。在真实展厅中，声音并不是从某一个音箱里发出，而是借助墙面的铝制折板在空气中交汇。当您站在展厅正中央的白色方格内，所有低频会恰好归于寂静——我们称之为‘声学留白’……",
    },
  },
];

export const GALLERY_CURATORIAL = {
  eyebrow: "CURATORIAL STATEMENT · 策展前言",
  title: "在退场之处，光线开始显影",
  scrubQuote:
    "白盒空间从不是虚无的背景；当雕塑、水墨与声波都克制地退后一步，进入展厅的每一束天光与观者的每一次停顿，便共同完成了作品最后的笔触。",
  paragraphs: [
    "在图像以毫秒为单位被消费的当下，美术馆仍然保有一种近乎固执的物理承诺：你必须亲身走入建筑内部，以步行的速度穿过光线、温湿度与声学混响的细微变化，才能真正与一件作品相遇。",
    "本次冬季特展《当形体退场，光线成为作品》打破以媒介划分展厅的惯例，转而以「感知的减法」作为策展轴线。从一号厅 7.8 米挑高下的自然北向天光，到二号厅 85 Lux 纸本低照度中的金箔微芒，再到三号厅以建筑尺度编织的空间驻波，三座展厅构成一段由实入虚、由视觉过渡至全身感官的静谧旅程。",
    "我们刻意在每一件展品之间保留超过六米的纯白墙面。正如瑞士网格排版中的留白并非空白，美术馆墙面上的空旷同样是一种积极的策展语言——它为视线提供缓冲，也让记忆有足够的空间沉淀。",
  ],
  signature: "周景行 · 白盒美术馆首席策展人",
  dateLine: "写于上海西岸 · 2026 年 10 月",
};

export const GALLERY_FLOOR_TIMELINE: GalleryFloorStop[] = [
  {
    id: "stop-1",
    step: "01",
    floor: "1F · 序厅",
    zone: "前廊与天光过渡区",
    titleEn: "ATRIUM & DAYLIGHT THRESHOLD",
    duration: "建议停留 10 分钟",
    lighting: "自然漫射光 · 300 Lux",
    description:
      "完成分时检票与免费语音导览设备领取，穿过 14 米长的清水混凝土折光长廊，让视觉与听觉从城市街道平稳过渡至美术馆尺度。",
  },
  {
    id: "stop-2",
    step: "02",
    floor: "2F · 东翼",
    zone: "一号厅 · 极简雕塑",
    titleEn: "HALL I · MINIMALIST SCULPTURE",
    duration: "建议停留 25 分钟",
    lighting: "北向天窗 · 150 Lux",
    description:
      "展出顾明川等五位雕塑家的石材与金属单色体量作品，围绕中轴线设置 360° 环绕观览动线，推荐午后 14:00—16:00 感受最佳斜射影。",
  },
  {
    id: "stop-3",
    step: "03",
    floor: "2F · 南翼",
    zone: "二号厅 · 水墨光影",
    titleEn: "HALL II · INK & LUMINOUS GOLD",
    duration: "建议停留 20 分钟",
    lighting: "纸本保护照度 · 85 Lux",
    description:
      "恒温恒湿微暗展厅，呈现当代纸本水墨与截金箔双联画作。墙面采用低反射亚麻织物，消除眩光干扰。",
  },
  {
    id: "stop-4",
    step: "04",
    floor: "3F · 西翼",
    zone: "三号厅 · 空间声场",
    titleEn: "HALL III · SPATIAL ACOUSTICS",
    duration: "建议停留 20 分钟",
    lighting: "窄束控光 · 110 Lux",
    description:
      "每整点进行一次 18 分钟完整声场循环，展厅中央设有长条橡木观演席，允许观者静坐聆听建筑与江风的实时共振。",
  },
  {
    id: "stop-5",
    step: "05",
    floor: "3F · 文献区",
    zone: "策展档案室与艺术书店",
    titleEn: "ARCHIVE READING ROOM & BOOKSHOP",
    duration: "自由停留",
    lighting: "桌面阅读光 · 400 Lux",
    description:
      "开放翻阅艺术家手稿、建筑采光模型与本次特展双语精装图录，并可于江景露台小憩。",
  },
];

export const GALLERY_RESERVATION_DATES = [
  { id: "2026-12-19", label: "12月19日", weekday: "周六" },
  { id: "2026-12-20", label: "12月20日", weekday: "周日" },
  { id: "2026-12-22", label: "12月22日", weekday: "周二" },
  { id: "2026-12-23", label: "12月23日", weekday: "周三" },
];

export const GALLERY_TIME_SLOTS = [
  { id: "10:00", label: "10:00 — 12:00", status: "余票充足" },
  { id: "13:00", label: "13:00 — 15:00", status: "最佳天光" },
  { id: "15:30", label: "15:30 — 17:30", status: "余票紧张" },
  { id: "18:00", label: "18:00 — 19:00", status: "静谧夜场" },
];

export const GALLERY_TICKET_TIERS: GalleryTicketTier[] = [
  { id: "standard", label: "全展常规票", sublabel: "含一至三号厅及语音导览", price: 120 },
  { id: "concession", label: "学生 / 长者优待", sublabel: "凭有效证件核验入场", price: 60 },
  { id: "catalog", label: "策展图录联票", sublabel: "含观展票 + 精装双语图录", price: 240 },
];
