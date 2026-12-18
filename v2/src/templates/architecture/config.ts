import type { TemplateConfig, TemplateSectionSpec } from "@/lib/motion";

export interface SpatialMaterialChip {
  name: string;
  finish: string;
  swatch: string;
}

export interface SpatialMetric {
  label: string;
  value: string;
  unit?: string;
}

export interface SpatialLevelSpec {
  id: "L1" | "L2" | "L3";
  code: string;
  elevation: string;
  tabLabel: string;
  titleZh: string;
  titleEn: string;
  summary: string;
  orientation: string;
  structureNote: string;
  metrics: SpatialMetric[];
  materials: SpatialMaterialChip[];
}

export interface PavilionPhilosophyNote {
  index: string;
  title: string;
  titleEn: string;
  body: string;
}

export interface StructuralDataRow {
  code: string;
  label: string;
  value: string;
  note: string;
}

export const ARCHITECTURE_SECTIONS: TemplateSectionSpec[] = [
  {
    id: "hero",
    label: "基地坐标与首屏视口",
    description: "石质混凝土画布、经纬度标高标尺与随滚动舒展的建筑全幅视口",
    defaultEnabled: true,
  },
  {
    id: "spatial",
    label: "三层空间平面与标高切换",
    description: "Motion layoutId 驱动的 L1/L2/L3 极简建筑蓝图、采光参数与材质色板",
    defaultEnabled: true,
  },
  {
    id: "pavilion",
    label: "悬挑亭阁与结构详表",
    description: "编辑式图文分栏、建筑哲学手记与精密结构技术参数表",
    defaultEnabled: true,
  },
  {
    id: "cta",
    label: "委托洽谈与事务所页脚",
    description: "深炭灰空间委托联络带、交互式项目简报表单与工作室坐标页脚",
    defaultEnabled: true,
  },
];

export const DEFAULT_ARCHITECTURE_CONFIG: TemplateConfig = {
  brandName: "筑境空间 / KOMA ARCHITECTS",
  heroTitle: "以光线凿刻尺度\n让建筑回归大地",
  heroSubtitle:
    "立足杭州与东京的当代空间建筑事务所。我们以清水混凝土、碳化雪松与静水为媒介，在克制的几何秩序中回应场地气候、自然天光与时间包浆。",
  accentColor: "#9A6B4C",
  motionSpeed: 1,
  enableWebGL: false,
  enabledSections: {
    hero: true,
    spatial: true,
    pavilion: true,
    cta: true,
  },
  ctaText: "预约空间委托",
};

export const ARCHITECTURE_SITE_META = {
  coordinates: "30.2741° N, 120.1551° E · 杭州",
  projectCode: "KM-2026 / WEST LAKE PAVILION",
  datumLabel: "EL +0.00m — +8.40m",
  scaleLabel: "SCALE 1:200",
};

export const SPATIAL_LEVELS: SpatialLevelSpec[] = [
  {
    id: "L1",
    code: "L1",
    elevation: "EL +0.00m",
    tabLabel: "L1 首层苔庭展厅",
    titleZh: "首层苔庭展厅",
    titleEn: "GROUND MOSS COURTYARD & GALLERY",
    summary:
      "沿南北轴线展开的清水混凝土长廊，通过 14.4 米无框超白玻璃将内凹苔藓庭院引入室内，令青枫疏影与杉木模肌理在地面形成流动光带。",
    orientation: "南偏东 12° · 庭院漫射光",
    structureNote: "320mm 杉木模板现浇剪力墙 + 隐蔽式地槽排水体系",
    metrics: [
      { label: "建筑面积", value: "420", unit: "m²" },
      { label: "净高尺度", value: "4.20", unit: "m" },
      { label: "自然采光系数", value: "6.8", unit: "%" },
      { label: "主廊无柱跨度", value: "14.4", unit: "m" },
    ],
    materials: [
      { name: "杉木模清水混凝土", finish: "哑光原浆脱模", swatch: "#B7B3AA" },
      { name: "窑变老青石板", finish: "荔枝面防滑处理", swatch: "#5A5D58" },
      { name: "低铁超白夹胶玻璃", finish: "15+15mm 无框通高", swatch: "#D6DFDD" },
      { name: "自然生境白发藓", finish: "微喷雾恒湿覆土", swatch: "#5F6F4E" },
    ],
  },
  {
    id: "L2",
    code: "L2",
    elevation: "EL +4.20m",
    tabLabel: "L2 悬挑水景茶室",
    titleZh: "悬挑水景茶室",
    titleEn: "CANTILEVERED WATER TEA PAVILION",
    summary:
      "向水面探出 7.8 米的水平石材体量，以极薄檐口切分暮色天际线。无边镜面水池承接建筑倒影，在室内茶席与远山之间建立静谧的视觉过渡。",
    orientation: "正西向湖景 · 暮光反射",
    structureNote: "预应力箱型钢梁悬挑 7.8m + 罗马洞石干挂幕墙",
    metrics: [
      { label: "建筑面积", value: "310", unit: "m²" },
      { label: "净高尺度", value: "3.60", unit: "m" },
      { label: "自然采光系数", value: "8.4", unit: "%" },
      { label: "临水悬挑长度", value: "7.80", unit: "m" },
    ],
    materials: [
      { name: "天然罗马洞石", finish: "顺纹哑光切面", swatch: "#CFC6B8" },
      { name: "红雪松实木格栅", finish: "手工蜂蜡涂装", swatch: "#9A6B4C" },
      { name: "玄武岩镜面池底", finish: "深色火烧面", swatch: "#2B3034" },
      { name: "氧化古铜收边条", finish: "8mm 极窄门框", swatch: "#5E493A" },
    ],
  },
  {
    id: "L3",
    code: "L3",
    elevation: "EL +8.40m",
    tabLabel: "L3 屋顶天光画廊",
    titleZh: "屋顶天光画廊",
    titleEn: "ROOFTOP OCULUS LIGHT GALLERY",
    summary:
      "屏蔽周边视线干扰的纯粹精神容器。北向锯齿状天窗与悬吊雪松木格栅协同滤光，随太阳高度角推移在白灰泥墙面投射出精准如日晷般的几何光影。",
    orientation: "正北天光 · 恒定色温 5200K",
    structureNote: "双向空腹钢桁架屋盖 + 声学吸音雪松吊顶",
    metrics: [
      { label: "建筑面积", value: "265", unit: "m²" },
      { label: "净高尺度", value: "5.10", unit: "m" },
      { label: "自然采光系数", value: "9.2", unit: "%" },
      { label: "天窗采光带长", value: "18.6", unit: "m" },
    ],
    materials: [
      { name: "手工稻草灰泥", finish: "微颗粒肌理抹面", swatch: "#E5E1D8" },
      { name: "声学雪松木条", finish: "45mm 模数排布", swatch: "#8E6144" },
      { name: "水磨白水泥地坪", finish: "无缝现浇抛光", swatch: "#C8C4BC" },
      { name: "漫射釉面天窗玻璃", finish: "UV 99% 过滤", swatch: "#DCE3E6" },
    ],
  },
];

export const PAVILION_PHILOSOPHY_NOTES: PavilionPhilosophyNote[] = [
  {
    index: "01",
    title: "水平延展与场地共生",
    titleEn: "HORIZONTALITY & TOPOGRAPHY",
    body: "建筑不以垂直高度宣示存在，而是顺应临水岩岸的自然等高线展开水平檐口，使体量如同从地质岩层中生长出的静默延伸。",
  },
  {
    index: "02",
    title: "结构即美学表现",
    titleEn: "TECTONIC HONESTY",
    body: "摒弃多余装饰表皮，让 7.8 米无柱悬挑的预应力钢骨、320mm 现浇混凝土模板拼缝与洞石接缝直接成为空间的视觉韵律。",
  },
  {
    index: "03",
    title: "光影作为第四种材质",
    titleEn: "LIGHT AS MATERIAL",
    body: "从晨间苔庭的冷调漫射，到黄昏无边水池的暖金倒影，我们通过檐口出挑深度与开窗比精准校准每一小时的室内明暗层次。",
  },
];

export const PAVILION_STRUCTURAL_DATA: StructuralDataRow[] = [
  {
    code: "ST-01",
    label: "基地总面积",
    value: "2,840 m²",
    note: "含临水岩岸生态退界带",
  },
  {
    code: "ST-02",
    label: "总建筑面积",
    value: "995 m²",
    note: "地上三层 · 容积率 0.35",
  },
  {
    code: "ST-03",
    label: "最大悬挑跨度",
    value: "7,800 mm",
    note: "端部挠度控制 ≤ L/500",
  },
  {
    code: "ST-04",
    label: "主体结构体系",
    value: "型钢混凝土 + 预应力箱梁",
    note: "抗震设防烈度 7 度",
  },
  {
    code: "ST-05",
    label: "围护与幕墙",
    value: "超白三银 Low-E 中空玻璃",
    note: "传热系数 U ≤ 1.35 W/(m²·K)",
  },
  {
    code: "ST-06",
    label: "竣工与摄影",
    value: "2026 · 杭州西湖西麓",
    note: "筑境空间主创团队主持",
  },
];
