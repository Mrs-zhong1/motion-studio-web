import { assetPath } from "@/lib/utils";
import type { TemplateConfig, TemplateSectionSpec } from "@/lib/motion";

export interface EditorialPlate {
  id: string;
  code: string;
  tabLabel: string;
  titleZh: string;
  titleEn: string;
  image: string;
  aspect: "landscape" | "portrait";
  objectPosition: string;
  scaleClass?: string;
  location: string;
  timeOfDay: string;
  caption: string;
  curatorNote: string;
  specs: { label: string; value: string }[];
}

export interface EditorialIssue {
  id: string;
  volume: string;
  season: string;
  year: string;
  titleZh: string;
  titleEn: string;
  theme: string;
  pages: string;
  essays: number;
  image: string;
  imagePosition: string;
  excerpt: string;
  highlights: string[];
}

export interface EditorialEssayParagraph {
  id: string;
  kind: "lead" | "body" | "scrub-quote";
  text: string;
  marginalia?: {
    index: string;
    label: string;
    note: string;
  };
}

export const EDITORIAL_SECTIONS: TemplateSectionSpec[] = [
  {
    id: "hero",
    label: "杂志封面序幕",
    description: "非对称 Kinfolk 风格封面排版、期刊元信息与静物摄影视差",
    defaultEnabled: true,
  },
  {
    id: "essay",
    label: "卷首长文特稿",
    description: "居中长文中文阅读版式与随滚动逐句点亮的诗性段落",
    defaultEnabled: true,
  },
  {
    id: "spread",
    label: "跨页摄影图版",
    description: "双栏跨页建筑与器物摄影赏析及 Motion 共享指示器图版切换",
    defaultEnabled: true,
  },
  {
    id: "archive",
    label: "过刊阅读索引",
    description: "精选四期典藏过刊目录与悬停实时预览画幅",
    defaultEnabled: true,
  },
  {
    id: "cta",
    label: "纸刊订阅与版权页",
    description: "克制的纸质季刊订阅邀请与极简出版版权页脚",
    defaultEnabled: true,
  },
];

export const DEFAULT_EDITORIAL_CONFIG: TemplateConfig = {
  brandName: "器物志 / MONOGRAPH",
  heroTitle: "器物有灵，\n静水藏光",
  heroSubtitle:
    "冬至特刊 · 探访景德镇、京都与哥本哈根的手作工坊与静谧建筑。在慢火柴烧、手工石灰抹面与斜照冬阳之间，重拾可被双手感知的时间尺度。",
  accentColor: "#8C5A3C",
  motionSpeed: 1,
  enableWebGL: false,
  enabledSections: {
    hero: true,
    essay: true,
    spread: true,
    archive: true,
    cta: true,
  },
  ctaText: "订阅纸质典藏版",
};

export const EDITORIAL_ESSAY_META = {
  chapter: "CHAPTER I · 卷首长文",
  title: "在冬至的光影里，重新学习凝视",
  subtitle: "On Slowness, Stoneware, and the Architecture of Winter Light",
  author: "林砚舟",
  photographer: "陈默白",
  location: "景德镇 · 三宝村 / 京都 · 左京区",
  readingTime: "约 6 分钟阅读",
  issueDate: "2026 年 12 月 · 冬至",
};

export const EDITORIAL_ESSAY_PARAGRAPHS: EditorialEssayParagraph[] = [
  {
    id: "p1",
    kind: "lead",
    text: "十二月的午后三时，光线斜斜掠过石灰粉刷的墙面，在未施釉的粗陶瓶腹上停驻了不到二十分钟。我们习惯在屏幕上追逐永不熄灭的高亮画面，却几乎忘记了自然光是如何以极慢的速度，为一件静止的器物雕刻出呼吸般的明暗层次。",
    marginalia: {
      index: "注 01",
      label: "冬至日照角",
      note: "北纬 30° 附近冬至午后三时，太阳高度角约为 19°，光线穿过窗棂时会在粗糙墙面拉出柔和而修长的投射影。",
    },
  },
  {
    id: "p2",
    kind: "scrub-quote",
    text: "真正耐看的器物从不急于讨好视线；它只是安静地停留在桌面与光线之间，等待时间在胎土的微孔里沉淀出温润的包浆。",
  },
  {
    id: "p3",
    kind: "body",
    text: "在三宝村的一座老窑院里，陶艺家将取自山涧的原矿瓷泥反复揉炼七日，只为保留泥料中细碎的铁点与颗粒感。拉坯成型后不作过度修整，任由指腹留下的细微旋纹在 1310℃ 的还原焰中自然收缩。出窑时，每一只素瓶都呈现出微暖的象牙白，宛如初雪覆盖后的河岸沙砾。",
    marginalia: {
      index: "注 02",
      label: "素烧与触感",
      note: "低温素烧与高温还原烧的交替，使胎体表面保有微哑光的呼吸孔隙，触手温润而不冰冷。",
    },
  },
  {
    id: "p4",
    kind: "scrub-quote",
    text: "建筑亦是放大的器皿。当洞石旋梯沿着弧形灰泥墙面缓缓升起，空间不再是冰冷的几何体量，而是一只盛放寂静与天光的容器。",
  },
  {
    id: "p5",
    kind: "body",
    text: "翻阅本期《器物志》的百余页纸张时，我们刻意放宽了页边距，让留白成为叙事的一部分。无论是一支斜插在素瓶里的橄榄枝，还是修道院式画廊中被日光切分的石阶，都在提醒我们：节制并非匮乏，而是为感官留出重新敏锐的余地。",
  },
];

export const EDITORIAL_PLATES: EditorialPlate[] = [
  {
    id: "plate-staircase",
    code: "PLATE I / III",
    tabLabel: "图版一 · 旋梯天光",
    titleZh: "螺旋洞石阶梯与午后窗影",
    titleEn: "Helical Limestone Staircase in Winter Light",
    image: assetPath("/assets/templates/editorial-02.png"),
    aspect: "landscape",
    objectPosition: "center center",
    location: "哥本哈根 · 北港静谧画廊",
    timeOfDay: "冬至 14:40 · 自然侧光",
    caption:
      "整段旋转楼梯由手工打磨的米白石灰岩拼接而成，摒弃多余的金属扶手，仅以连续的弧形实体护栏引导视线向上盘旋。",
    curatorNote:
      "窗格投射在石阶与地面上的几何光斑随时间缓慢移位，使整座建筑宛如一座巨大的日晷，记录着北欧冬日短暂而珍贵的晴朗时刻。",
    specs: [
      { label: "拍摄器材", value: "Hasselblad 907X · 55mm f/2.8" },
      { label: "材质记录", value: "粗面石灰岩 / 手工石灰灰泥" },
      { label: "印刷用纸", value: "120g 日本竹尾微涂棉纸" },
      { label: "图版编号", value: "MNG-14-042" },
    ],
  },
  {
    id: "plate-vessel",
    code: "PLATE II / III",
    tabLabel: "图版二 · 素陶枝影",
    titleZh: "手拉粗陶素瓶与橄榄枝",
    titleEn: "Raw Stoneware Vessel on Travertine Plinth",
    image: assetPath("/assets/templates/editorial-01.png"),
    aspect: "portrait",
    objectPosition: "center 48%",
    location: "景德镇 · 三宝手作工坊",
    timeOfDay: "冬至 15:15 · 斜射窗光",
    caption:
      "素烧陶瓶静置在未填孔的天然洞石方台之上，一枝微干的橄榄叶顺着斜光伸展，在灰泥墙面上留下水墨般的细碎投影。",
    curatorNote:
      "器物表面的手工指痕、洞石的天然孔隙与墙面的批刀肌理构成三重相近却各异的浅暖色调，展现东方侘寂与现代极简的共鸣。",
    specs: [
      { label: "拍摄器材", value: "Leica SL3 · 75mm APO" },
      { label: "材质记录", value: "原矿粗陶 / 天然洞石 / 石灰墙" },
      { label: "印刷用纸", value: "135g 意大利费里尼美术纸" },
      { label: "图版编号", value: "MNG-14-018" },
    ],
  },
  {
    id: "plate-shadow",
    code: "PLATE III / III",
    tabLabel: "图版三 · 光影局部",
    titleZh: "石阶转折处的几何明暗",
    titleEn: "Study of Curvature and Afternoon Glare",
    image: assetPath("/assets/templates/editorial-02.png"),
    aspect: "landscape",
    objectPosition: "28% 72%",
    scaleClass: "scale-[1.22]",
    location: "哥本哈根 · 建筑光影档案",
    timeOfDay: "冬至 15:05 · 低角度散射光",
    caption:
      "拉近焦距凝视石阶起步处的弧线与窗格投影，石材接缝的严谨秩序与手工灰泥的微弱起伏在低角度光线下纤毫毕现。",
    curatorNote:
      "好的摄影编辑不仅呈现全貌，也懂得在局部停顿。这一细节图版收录于纸刊折页拉页之中，供读者近距离体会材料交接处的克制工艺。",
    specs: [
      { label: "拍摄器材", value: "Hasselblad 907X · 90mm Macro" },
      { label: "光影特征", value: "19° 低角度直照与漫反射" },
      { label: "装帧位置", value: "P.068 – P.071 十字拉页" },
      { label: "图版编号", value: "MNG-14-069" },
    ],
  },
];

export const EDITORIAL_ARCHIVE_ISSUES: EditorialIssue[] = [
  {
    id: "vol-14",
    volume: "VOL. 14",
    season: "冬至特刊",
    year: "2026",
    titleZh: "器物有灵，静水藏光",
    titleEn: "Vessels of Silence & Winter Light",
    theme: "手作陶艺 · 洞石建筑 · 慢阅读",
    pages: "168 页",
    essays: 12,
    image: assetPath("/assets/templates/editorial-01.png"),
    imagePosition: "center 45%",
    excerpt:
      "聚焦东亚与北欧的手作器物与静谧空间，以冬至斜阳为线索，记录十二位匠人与建筑师在日常中守护秩序的方式。",
    highlights: [
      "三宝村原矿粗陶的七日揉泥记",
      "哥本哈根石灰岩旋梯的光影测绘",
      "与纸张共处：独立出版物的触感复兴",
    ],
  },
  {
    id: "vol-13",
    volume: "VOL. 13",
    season: "秋分特刊",
    year: "2026",
    titleZh: "土与火的克制美学",
    titleEn: "Earth, Kiln & Measured Form",
    theme: "民艺复兴 · 窑变肌理 · 茶席",
    pages: "156 页",
    essays: 10,
    image: assetPath("/assets/templates/editorial-02.png"),
    imagePosition: "center center",
    excerpt:
      "沿着龙窑遗迹与现代木构茶室，探讨泥土经由火焰淬炼后所获得的沉静力量，以及器物在当代餐桌上的新生。",
    highlights: [
      "信乐烧灰釉中的秋日松烟",
      "京都町家改造中的阴影礼赞",
      "手绘器物图鉴：二十件日常好物",
    ],
  },
  {
    id: "vol-12",
    volume: "VOL. 12",
    season: "夏至特刊",
    year: "2025",
    titleZh: "回廊、白墙与正午阴翳",
    titleEn: "Cloisters, Limewash & Noon Shade",
    theme: "地中海建筑 · 庭院 · 纳凉哲学",
    pages: "164 页",
    essays: 11,
    image: assetPath("/assets/templates/editorial-02.png"),
    imagePosition: "75% 35%",
    excerpt:
      "当盛夏烈日垂直落下，厚实的石墙与深邃的拱廊便成为庇护所。本期走访六座以微气候与自然通风著称的当代住宅。",
    highlights: [
      "马略卡岛的干砌石墙与风洞设计",
      "白麻织物与夏季居所的呼吸感",
      "夏日午后：九段关于寂静的田野录音",
    ],
  },
  {
    id: "vol-11",
    volume: "VOL. 11",
    season: "春分特刊",
    year: "2025",
    titleZh: "纸墨、装帧与可触摸的书",
    titleEn: "Paper Grain, Binding & Tactile Print",
    theme: "独立印刷 · 活字排版 · 书籍设计",
    pages: "148 页",
    essays: 9,
    image: assetPath("/assets/templates/editorial-01.png"),
    imagePosition: "center 65%",
    excerpt:
      "回到印刷机与手工造纸作坊，探寻竹纸、棉纸与裸脊线装如何在数字洪流中，为文字赋予无可替代的物理重量。",
    highlights: [
      "浙江富阳竹纸作坊的春季抄纸",
      "中文宋体字在现代杂志网格中的比例实验",
      "瑞士装帧工坊：一本可以完全摊平的画册",
    ],
  },
];
