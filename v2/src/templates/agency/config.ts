import { assetPath } from "@/lib/utils";
import type { TemplateConfig, TemplateSectionSpec } from "@/lib/motion";

export interface AgencyCaseStudy {
  id: string;
  index: string;
  titleZh: string;
  titleEn: string;
  client: string;
  year: string;
  image: string;
  disciplines: string[];
  summary: string;
  challenge: string;
  craft: string;
  deliverables: string[];
  metrics: { label: string; value: string }[];
}

export interface AgencyServiceItem {
  id: string;
  index: string;
  titleZh: string;
  titleEn: string;
  tagline: string;
  description: string;
  deliverables: string[];
  timeline: string;
}

export const AGENCY_SECTIONS: TemplateSectionSpec[] = [
  {
    id: "hero",
    label: "首屏编辑序幕",
    description: "温润米白画布、OGL 暖光着色器背景与中文动能排版",
    defaultEnabled: true,
  },
  {
    id: "manifesto",
    label: "工作室宣言",
    description: "曜石黑对比章节与随滚动逐词点亮的宣言文本",
    defaultEnabled: true,
  },
  {
    id: "gallery",
    label: "横向胶片案例画廊",
    description: "桌面端 ScrollTrigger 锁定横向滚动画廊与案例详情弹窗",
    defaultEnabled: true,
  },
  {
    id: "services",
    label: "核心专业能力",
    description: "瑞士网格手风琴列表展示四大数字设计学科",
    defaultEnabled: true,
  },
  {
    id: "cta",
    label: "致敬与项目联络",
    description: "全幅深色收束宣言、磁吸胶囊按钮与工作室页脚",
    defaultEnabled: true,
  },
];

export const DEFAULT_AGENCY_CONFIG: TemplateConfig = {
  brandName: "光影工坊 / LUME STUDIO",
  heroTitle: "以光影与秩序\n重塑数字叙事",
  heroSubtitle:
    "立足上海与东京的独立数字设计工作室。我们将建筑级排版、实时着色器工艺与克制的交互动效融为一体，为先锋品牌打造具备馆藏质感的数字旗舰。",
  accentColor: "#D94E28",
  motionSpeed: 1,
  enableWebGL: true,
  enabledSections: {
    hero: true,
    manifesto: true,
    gallery: true,
    services: true,
    cta: true,
  },
  ctaText: "预约项目洽谈",
};

export const AGENCY_CASE_STUDIES: AgencyCaseStudy[] = [
  {
    id: "aura-architecture",
    index: "01",
    titleZh: "静谧空间 · 光构建筑",
    titleEn: "AURA ARCHITECTURE",
    client: "Aura Spatial Lab",
    year: "2026",
    image: assetPath("/assets/templates/agency-case-01.png"),
    disciplines: ["品牌数字旗舰", "WebGL 空间体验"],
    summary:
      "为先锋建筑事务所打造的数字美术馆官网，以清水混凝土与漫射日光为视觉母题。",
    challenge:
      "传统建筑作品集往往沦为静态图库，难以传达真实空间中的光线推移、材质肌理与尺度压迫感。",
    craft:
      "我们构建了轻量级 OGL 光照反射系统与 Lenis 惯性滚动编排，让每一座建筑在滚动间呈现由晨至暮的微妙光影变化。",
    deliverables: ["品牌数字策略", "响应式旗舰官网", "定制着色器光场", "中英双语排版系统"],
    metrics: [
      { label: "平均停留时长", value: "4m 18s" },
      { label: "首屏渲染帧率", value: "60 FPS" },
      { label: "设计大奖收录", value: "SOTD" },
    ],
  },
  {
    id: "kineta-audio",
    index: "02",
    titleZh: "声场雕塑 · 曜石声学",
    titleEn: "KINETA AUDIO",
    client: "Kineta Acoustics",
    year: "2026",
    image: assetPath("/assets/templates/agency-case-02.png"),
    disciplines: ["交互设计系统", "动效电影指导"],
    summary:
      "旗舰级桌面声学设备的数字发布体验，将烟熏玻璃与洞石材质的触感延伸至浏览器。",
    challenge:
      "如何在不播放嘈杂音频的前提下，仅凭视觉节奏与微交互让访客感知精密声学硬件的温润低频与工程克制。",
    craft:
      "通过弹簧物理微交互、逐帧滚动拆解与低饱和度光晕反馈，建立起如同抚摸阳极氧化金属旋钮般的精准阻尼感。",
    deliverables: ["产品发布体验站", "交互组件规范", "硬件微交互动效", "移动端性能降级方案"],
    metrics: [
      { label: "预售转化提升", value: "+64%" },
      { label: "交互响应延迟", value: "< 16ms" },
      { label: "移动端评分", value: "98 / 100" },
    ],
  },
  {
    id: "vela-couture",
    index: "03",
    titleZh: "流体织境 · 维拉高定",
    titleEn: "VÉLA COUTURE",
    client: "Maison Véla Paris",
    year: "2025",
    image: assetPath("/assets/templates/agency-case-03.png"),
    disciplines: ["动效电影指导", "WebGL 空间体验"],
    summary:
      "高定时装系列的数字化秀场档案，捕捉黑曜真丝与液态金属在暖白空间中的瞬息张力。",
    challenge:
      "高定织物的轻盈垂坠感极易在网页端显得生硬，同时需兼顾国内移动网络的秒开体验。",
    craft:
      "采用编辑杂志式跨栏排版与自定义位移遮罩过渡，在保持极低资源体积的同时呈现电影级镜头推进。",
    deliverables: ["数字秀场体验", "定制光标叙事", "视觉动效规范", "全球多节点静态交付"],
    metrics: [
      { label: "页面跳出率降低", value: "-41%" },
      { label: "核心资源体积", value: "1.4 MB" },
      { label: "社交媒体分享", value: "3.2x" },
    ],
  },
  {
    id: "sora-pavilion",
    index: "04",
    titleZh: "暮光亭阁 · 苍穹茶室",
    titleEn: "SORA PAVILION",
    client: "Sora Hospitality Group",
    year: "2025",
    image: assetPath("/assets/templates/agency-case-04.png"),
    disciplines: ["品牌数字旗舰", "交互设计系统"],
    summary:
      "日式极简与北欧建筑融合的隐世度假空间官网，以和纸天光与静水倒影编织预约旅程。",
    challenge:
      "高端旅宿品牌既需要空灵诗意的情绪铺陈，又必须在关键节点提供毫不费力的客房浏览与预约动线。",
    craft:
      "我们以明暗双色章节划分情绪节奏，在柔和的呼吸感排版中嵌入克制的预约抽屉，平衡艺术氛围与商业转化。",
    deliverables: ["品牌视觉升级", "沉浸式官网开发", "预约体验重构", "多语言内容架构"],
    metrics: [
      { label: "官网直订增长", value: "+52%" },
      { label: "移动端完读率", value: "83%" },
      { label: "年度架构评选", value: "Honor" },
    ],
  },
];

export const AGENCY_SERVICES: AgencyServiceItem[] = [
  {
    id: "flagship-web",
    index: "01",
    titleZh: "品牌数字旗舰",
    titleEn: "Flagship Brand Websites",
    tagline: "以编辑杂志级叙事重塑品牌在线上的第一印象",
    description:
      "从信息架构、视觉艺术指导到前端工程落地，全链路打造具备识别度与长久生命力的品牌旗舰官网。兼顾中文字体排版美学与毫秒级加载性能。",
    deliverables: ["品牌数字定位", "编辑级视觉设计", "Next.js 工程实现", "无障碍与 SEO 优化"],
    timeline: "6 – 10 周",
  },
  {
    id: "webgl-spatial",
    index: "02",
    titleZh: "WebGL 空间体验",
    titleEn: "WebGL Spatial Experiences",
    tagline: "克制、温润、高帧率的实时着色器与三维交互",
    description:
      "摒弃喧宾夺主的眩光特效，专注使用 OGL 与定制 GLSL 着色器模拟真实材质光影、流体织物与空间景深，内置视口暂停与移动端像素比保护。",
    deliverables: ["GLSL 定制着色器", "轻量 3D 场景编排", "视口能耗守护", "低端设备优雅降级"],
    timeline: "4 – 8 周",
  },
  {
    id: "interaction-system",
    index: "03",
    titleZh: "交互设计系统",
    titleEn: "Interactive Design Systems",
    tagline: "可复用、有阻尼感且严格遵循工程边界的组件库",
    description:
      "为成长型产品与设计团队建立统一的动效曲线、微交互词典与 React 组件体系，确保跨页面、跨终端的每一次点击与滚动都保持一致的工艺水准。",
    deliverables: ["动效语言手册", "Token 化设计系统", "React / Motion 组件库", "团队交付培训"],
    timeline: "4 – 6 周",
  },
  {
    id: "motion-direction",
    index: "04",
    titleZh: "动效电影指导",
    titleEn: "Motion Art Direction",
    tagline: "用镜头语法与时间节奏驱动网页叙事高潮",
    description:
      "将电影剪辑的起承转合引入滚动体验。通过精确编排 ScrollTrigger 关键帧、分字动能排版与转场遮罩，让用户每一次滑动都如同翻阅一部动态画册。",
    deliverables: ["滚动分镜脚本", "CJK 动能排版", "转场编排原型", "发布影片与静态物料"],
    timeline: "3 – 5 周",
  },
];
