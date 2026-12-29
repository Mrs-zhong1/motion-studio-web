import { assetPath } from "@/lib/utils";
import type { TemplateSectionSpec } from "@/lib/motion";
import type { TemplateCustomConfig } from "@/lib/whiteboard";

export interface DepthTunnelFrame {
  id: string;
  index: string;
  code: string;
  title: string;
  enTitle: string;
  category: string;
  year: string;
  location: string;
  dimensions: string;
  /** Position along the 3D Z-axis in pixels (negative = deeper inside the tunnel) */
  z: number;
  /** Horizontal offset from the central sightline in pixels (desktop baseline) */
  x: number;
  /** Vertical offset from the central sightline in pixels */
  y: number;
  /** Subtle inward yaw angle (degrees) toward the corridor sightline */
  rotateY: number;
  image: string;
  caption: string;
}

export const DEPTH_TUNNEL_SECTIONS: TemplateSectionSpec[] = [
  {
    id: "tunnel",
    label: "三维纵深回廊",
    description: "3D Z 轴飞行视口、建筑透视网格、指针微倾与六幅悬浮展陈画框",
    defaultEnabled: true,
  },
  {
    id: "archive",
    label: "双栏典藏索引",
    description: "按空间坐标编排的双栏作品目录，支持定位跳转与全屏策展审阅",
    defaultEnabled: true,
  },
  {
    id: "cta",
    label: "空间策展落款",
    description: "极简建筑感品牌落款、策展预约入口与页脚",
    defaultEnabled: true,
  },
];

export const DEFAULT_DEPTH_TUNNEL_CONFIG: TemplateCustomConfig = {
  brandName: "时空回廊 · VORTEX",
  heroTitle: "向前穿行，步入三维展廊",
  heroSubtitle:
    "沿着真实 Z 轴纵深与建筑透视线向前飞行，在流动的光影坐标中逐一停驻于六幅空间典藏。",
  accentColor: "#E2C7B5",
  motionSpeed: 1,
  enableWebGL: true,
  enabledSections: {
    tunnel: true,
    archive: true,
    cta: true,
  },
  ctaText: "预约空间策展",
  plugins: {
    stagePlugin: "default",
    headlinePlugin: "default",
    buttonPlugin: "default",
    galleryPlugin: "default",
    enablePreloader: false,
    soundEnabled: false,
    pluginParams: {},
  },
};

export const DEPTH_TUNNEL_FRAMES: DepthTunnelFrame[] = [
  {
    id: "vortex-frame-01",
    index: "01",
    code: "Z -0200",
    title: "序厅光幕 · 品牌视域",
    enTitle: "THRESHOLD APERTURE",
    category: "数字旗舰展陈",
    year: "2026",
    location: "上海 · 东厅",
    dimensions: "240 × 150 cm",
    z: -200,
    x: -230,
    y: -30,
    rotateY: 7,
    image: assetPath("/assets/templates/agency-case-01.png"),
    caption:
      "以建筑级构图切开暗室空间，让第一束暖砂色漫射光成为进入数字展廊的时空坐标。",
  },
  {
    id: "vortex-frame-02",
    index: "02",
    code: "Z -0800",
    title: "清水廊柱 · 静默尺度",
    enTitle: "MONOLITH CORRIDOR",
    category: "空间建筑摄影",
    year: "2026",
    location: "北京 · 柱廊",
    dimensions: "180 × 225 cm",
    z: -800,
    x: 245,
    y: 36,
    rotateY: -7,
    image: assetPath("/assets/templates/arch-01.png"),
    caption:
      "混凝土立面与斜向日影交错出严谨的纵深秩序，在无声行进中建立真实的体量感知。",
  },
  {
    id: "vortex-frame-03",
    index: "03",
    code: "Z -1400",
    title: "宽银幕诗 · 晨昏地平",
    enTitle: "HORIZON IN SCOPE",
    category: "电影镜头美学",
    year: "2026",
    location: "京都 · 暗房",
    dimensions: "260 × 146 cm",
    z: -1400,
    x: -245,
    y: 44,
    rotateY: 7,
    image: assetPath("/assets/templates/cinema-01.png"),
    caption:
      "定格冷蓝与琥珀交界的宽银幕瞬间，将胶片颗粒与空气透视转译为可穿越的立体景深。",
  },
  {
    id: "vortex-frame-04",
    index: "04",
    code: "Z -2000",
    title: "纸上建筑 · 出版物志",
    enTitle: "EDITORIAL MONOGRAPH",
    category: "视觉编辑设计",
    year: "2025",
    location: "杭州 · 书阁",
    dimensions: "175 × 215 cm",
    z: -2000,
    x: 240,
    y: -40,
    rotateY: -7,
    image: assetPath("/assets/templates/editorial-01.png"),
    caption:
      "克制的栏格留白与柔和侧光并置，使静态纸本的阅读节奏在三维廊道中重新呼吸。",
  },
  {
    id: "vortex-frame-05",
    index: "05",
    code: "Z -2600",
    title: "织物轮廓 · 雕塑垂坠",
    enTitle: "SCULPTED SILHOUETTE",
    category: "高级时装影像",
    year: "2025",
    location: "巴黎 · 沙龙",
    dimensions: "185 × 230 cm",
    z: -2600,
    x: -225,
    y: -26,
    rotateY: 6,
    image: assetPath("/assets/templates/fashion-02.png"),
    caption:
      "以柔雾高光勾勒面料肌理与人体线条，在深邃黑曜石背景前浮现雕塑般的凝视张力。",
  },
  {
    id: "vortex-frame-06",
    index: "06",
    code: "Z -3200",
    title: "穹顶终章 · 镜面回响",
    enTitle: "SANCTUARY ARCHIVE",
    category: "当代美术馆藏",
    year: "2025",
    location: "苏黎世 · 穹厅",
    dimensions: "240 × 160 cm",
    z: -3200,
    x: 225,
    y: 30,
    rotateY: -6,
    image: assetPath("/assets/templates/gallery-01.png"),
    caption:
      "行至时空回廊的尽头，光线在展壁与镜面间收束为一点，完成由外向内的沉浸闭环。",
  },
];
