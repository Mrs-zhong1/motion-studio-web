import { assetPath } from "@/lib/utils";
import type { TemplateConfig, TemplateSectionSpec } from "@/lib/motion";

export interface SpatialChapter {
  id: string;
  index: string;
  align: "left" | "right";
  depthLabel: string;
  orbitLabel: string;
  coordinate: string;
  titleZh: string;
  titleEn: string;
  summary: string;
  specs: { label: string; value: string }[];
}

export interface SpatialArtifact {
  id: string;
  code: string;
  titleZh: string;
  titleEn: string;
  location: string;
  year: string;
  dimensions: string;
  material: string;
  lighting: string;
  description: string;
  image: string;
}

export interface SpatialSalon {
  id: string;
  cityZh: string;
  cityEn: string;
  venue: string;
  coordinate: string;
  schedule: string;
  slotsLeft: number;
}

export const SPATIAL3D_SECTIONS: TemplateSectionSpec[] = [
  {
    id: "hero",
    label: "零重力序幕",
    description: "悬浮于 3D 黄金雕塑光场之上的建筑级标题、坐标遥测与空间入口",
    defaultEnabled: true,
  },
  {
    id: "chapters",
    label: "三维轨道叙事",
    description: "随滚动驱动镜头环绕与推进的三幕浮动玻璃建筑叙事章节",
    defaultEnabled: true,
  },
  {
    id: "showcase",
    label: "数字雕塑展厅",
    description: "建筑摄影与材质光场展陈，支持热插拔无限画布/爆炸视图等画廊插件",
    defaultEnabled: true,
  },
  {
    id: "cta",
    label: "私人品鉴预约",
    description: "全球光场展厅场次选择、即时预约回执与空间通讯页脚",
    defaultEnabled: true,
  },
];

export const DEFAULT_SPATIAL3D_CONFIG: TemplateConfig = {
  brandName: "境域空间 / AETHERIA",
  heroTitle: "于光场之中\n雕塑永恒空间",
  heroSubtitle:
    "以实时三维光学舞台取代平面幻灯片。随滚动在深海蓝穹顶与悬浮黄金雕塑之间自由飞行，让建筑、品牌与空间叙事成为可被感知的立体境域。",
  accentColor: "#D4AF37",
  motionSpeed: 1,
  enableWebGL: true,
  enabledSections: {
    hero: true,
    chapters: true,
    showcase: true,
    cta: true,
  },
  ctaText: "预约空间品鉴",
  plugins: {
    stagePlugin: "spatial-camera-3d",
    headlinePlugin: "default",
    buttonPlugin: "default",
    galleryPlugin: "default",
    enablePreloader: true,
    soundEnabled: false,
    pluginParams: {},
  },
};

export const SPATIAL_CHAPTERS: SpatialChapter[] = [
  {
    id: "ch-01",
    index: "01",
    align: "left",
    depthLabel: "DEPTH 1.42m",
    orbitLabel: "ORBIT 048°",
    coordinate: "31°14'N · 121°29'E",
    titleZh: "光场引力 · 连续镜头",
    titleEn: "CONTINUOUS ORBITAL CAMERA",
    summary:
      "告别割裂的区块切换。整站共享同一座常驻 WebGL 三维舞台，滚轮进度直接驱动摄影机轨道角与焦距推进，让每一次停留都拥有真实景深。",
    specs: [
      { label: "摄影机模式", value: "平滑阻尼轨道" },
      { label: "光学反射", value: "PMREM 三点棚拍" },
    ],
  },
  {
    id: "ch-02",
    index: "02",
    align: "right",
    depthLabel: "DEPTH 2.18m",
    orbitLabel: "ORBIT 132°",
    coordinate: "47°22'N · 08°32'E",
    titleZh: "建筑标尺 · 精密留白",
    titleEn: "ARCHITECTURAL HUD PRECISION",
    summary:
      "汲取北欧工业测绘与瑞士平面排版秩序。极细十字准星线与透明玻璃信息浮层轻盈漂浮于三维雕塑两侧，为视觉呼吸保留充足负空间。",
    specs: [
      { label: "网格精度", value: "1px 建筑发丝线" },
      { label: "色彩基底", value: "#071726 深海蓝" },
    ],
  },
  {
    id: "ch-03",
    index: "03",
    align: "left",
    depthLabel: "DEPTH 3.05m",
    orbitLabel: "ORBIT 224°",
    coordinate: "35°40'N · 139°42'E",
    titleZh: "材质呼吸 · 触觉回响",
    titleEn: "MATERIAL & TACTILE RESONANCE",
    summary:
      "阳极氧化黄金金属质感与半透棱镜环随指针微幅偏转，可选配零资源 Web Audio 精密微交互声效，为数字空间注入物理仪器的阻尼触感。",
    specs: [
      { label: "表面质感", value: "拉丝金 / 光学玻璃" },
      { label: "帧率守护", value: "视口可见性节流" },
    ],
  },
];

export const SPATIAL_ARTIFACTS: SpatialArtifact[] = [
  {
    id: "artifact-01",
    code: "PLATE 01 · PAVILION",
    titleZh: "静默光廊 · 清水混凝土穹顶",
    titleEn: "THE SILENT LIGHT PAVILION",
    location: "上海西岸 · WEST BUND",
    year: "2026",
    dimensions: "42m × 18m × 11.4m",
    material: "浇筑清水混凝土 · 拉丝黄铜嵌条",
    lighting: "3200K 天窗漫射 · 黄金折射带",
    description:
      "以 14 度倾斜天窗捕捉黄昏低角度日光，在深邃的建筑体量内部切割出随时间缓缓移动的金色光刃。",
    image: assetPath("/assets/templates/arch-01.png"),
  },
  {
    id: "artifact-02",
    code: "PLATE 02 · ATRIUM",
    titleZh: "悬挑中庭 · 折叠几何声场",
    titleEn: "CANTILEVER ACOUSTIC ATRIUM",
    location: "苏黎世湖畔 · ZÜRICH",
    year: "2026",
    dimensions: "28m × 24m × 16.0m",
    material: "声学阳极铝 · 低铁超白玻璃",
    lighting: "4000K 线性洗墙 · 镜面水池反光",
    description:
      "三层无柱悬挑体量围绕中央水景展开，将环境风声与脚步回响转化为柔和低频的空间共振。",
    image: assetPath("/assets/templates/arch-02.png"),
  },
  {
    id: "artifact-03",
    code: "PLATE 03 · MONOLITH",
    titleZh: "黄金碑柱 · 沉浸式数字艺廊",
    titleEn: "AETHERIA MONOLITH GALLERY",
    location: "东京青山 · AOYAMA",
    year: "2026",
    dimensions: "19m × 19m × 9.2m",
    material: "黑曜微水泥 · 光学棱镜玻璃幕",
    lighting: "2700K 精准聚焦射灯 · 零眩光",
    description:
      "专为实时三维数字雕塑与空间影像打造的恒温暗室，消除实体展墙边界，使观者沉浸于悬浮光场。",
    image: assetPath("/assets/templates/gallery-01.png"),
  },
];

export const SPATIAL_SALONS: SpatialSalon[] = [
  {
    id: "shanghai",
    cityZh: "上海 · 外滩光场馆",
    cityEn: "SHANGHAI BUND PAVILION",
    venue: "中山东一路 18 号 · 顶层穹顶厅",
    coordinate: "31.236°N · 121.490°E",
    schedule: "周二至周日 10:30 – 20:00",
    slotsLeft: 6,
  },
  {
    id: "zurich",
    cityZh: "苏黎世 · 湖岸实验室",
    cityEn: "ZÜRICH LAKE LAB",
    venue: "Seefeldquai 41 · 空间光学室",
    coordinate: "47.358°N · 08.550°E",
    schedule: "周三至周六 11:00 – 19:00",
    slotsLeft: 4,
  },
  {
    id: "tokyo",
    cityZh: "东京 · 青山静室",
    cityEn: "TOKYO AOYAMA ATELIER",
    venue: "南青山 5-7-21 · B1 沉浸厅",
    coordinate: "35.664°N · 139.712°E",
    schedule: "周二至周日 11:00 – 19:30",
    slotsLeft: 9,
  },
];
