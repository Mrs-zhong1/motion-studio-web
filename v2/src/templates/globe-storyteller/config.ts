import type { TemplateSectionSpec } from "@/lib/motion";
import type { TemplateCustomConfig } from "@/lib/whiteboard";
import { assetPath } from "@/lib/utils";

export interface GlobeCitySpec {
  id: string;
  index: number;
  code: string;
  shortName: string;
  name: string;
  enName: string;
  country: string;
  role: string;
  enRole: string;
  lat: number;
  lng: number;
  coordLabel: string;
  timezone: string;
  latencyMs: number;
  metricValue: string;
  metricLabel: string;
  summary: string;
  address: string;
  photo: string;
  photoAlt: string;
  accentHex: string;
  capabilities: string[];
}

export const GLOBE_STORYTELLER_SECTIONS: TemplateSectionSpec[] = [
  {
    id: "globe",
    label: "3D 星球坐标舞台",
    description:
      "实时 Three.js 发光行星地球、经纬光点矩阵、上海至全球枢纽脉冲光弧、城市飞跃切换条与浮动聚焦展卡",
    defaultEnabled: true,
  },
  {
    id: "network",
    label: "全球五城枢纽矩阵",
    description:
      "上海、东京、巴黎、苏黎世与新加坡五大全球工坊卡片，点击即可平滑滚动并驱动地球飞跃聚焦",
    defaultEnabled: true,
  },
  {
    id: "cta",
    label: "全球协作与页脚",
    description: "跨时区品牌合作与全球项目连线入口，以及极简经纬落款页脚",
    defaultEnabled: true,
  },
];

export const DEFAULT_GLOBE_STORYTELLER_CONFIG: TemplateCustomConfig = {
  brandName: "星球坐标 · ATLAS",
  heroTitle: "跨越经纬，实时聚焦全球坐标",
  heroSubtitle:
    "以五个跨时区建筑级创意与研发枢纽串联亚太与欧洲，在实时三维行星视域中同步全球设计语言、空间声学与数字基础设施。",
  accentColor: "#38BDF8",
  motionSpeed: 1,
  enableWebGL: true,
  enabledSections: {
    globe: true,
    network: true,
    cta: true,
  },
  ctaText: "预约全球连线",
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

export const GLOBE_CITIES: GlobeCitySpec[] = [
  {
    id: "shanghai",
    index: 0,
    code: "SHA",
    shortName: "上海",
    name: "上海 · 旗舰总部",
    enName: "SHANGHAI · FLAGSHIP HQ",
    country: "中国",
    role: "全球战略与空间架构总控中心",
    enRole: "GLOBAL ARCHITECTURE & COMMAND",
    lat: 31.23,
    lng: 121.47,
    coordLabel: "31.23° N, 121.47° E",
    timezone: "UTC+8",
    latencyMs: 12,
    metricValue: "48 项",
    metricLabel: "年度跨洲旗舰交付",
    summary:
      "坐落于黄浦江畔的全局中枢，统筹跨洲数字平台架构、旗舰展陈空间策略与全球多节点低延迟实时同步网络。",
    address: "上海市徐汇滨江云锦路 701 号西岸智塔",
    photo: assetPath("/assets/templates/globe-shanghai.jpg"),
    photoAlt: "上海旗舰总部建筑空间实景",
    accentHex: "#38BDF8",
    capabilities: ["全球总控架构", "旗舰空间策展", "跨洲实时同步"],
  },
  {
    id: "tokyo",
    index: 1,
    code: "TYO",
    shortName: "东京",
    name: "东京 · 声学实验室",
    enName: "TOKYO · ACOUSTIC LAB",
    country: "日本",
    role: "空间声场与光影叙事实验基地",
    enRole: "SPATIAL AUDIO & CINEMA LAB",
    lat: 35.68,
    lng: 139.69,
    coordLabel: "35.68° N, 139.69° E",
    timezone: "UTC+9",
    latencyMs: 28,
    metricValue: "0.02 ms",
    metricLabel: "多通道声场同步精度",
    summary:
      "专注于建筑级沉浸声学、交互式影院级光影编排与微触觉反馈系统，为奢华旅宿与数字展厅雕琢感官细节。",
    address: "东京都港区南青山 5-7-21 声学实验馆",
    photo: assetPath("/assets/templates/globe-tokyo.jpg"),
    photoAlt: "东京声学实验室光影空间实景",
    accentHex: "#60A5FA",
    capabilities: ["三维声场建模", "影院光影叙事", "微触觉交互"],
  },
  {
    id: "paris",
    index: 2,
    code: "PAR",
    shortName: "巴黎",
    name: "巴黎 · 造型工坊",
    enName: "PARIS · ATELIER STUDIO",
    country: "法国",
    role: "高定视觉美学与品牌艺术指导",
    enRole: "EDITORIAL ART & FORM ATELIER",
    lat: 48.85,
    lng: 2.35,
    coordLabel: "48.85° N, 2.35° E",
    timezone: "UTC+1",
    latencyMs: 118,
    metricValue: "14 城",
    metricLabel: "欧洲美学巡展矩阵",
    summary:
      "植根于玛黑区的造型与艺术指导工坊，将法式建筑比例、高定材质语言与当代数字交互语法融为一体。",
    address: "巴黎第三区图雷纳街 84 号艺术工坊",
    photo: assetPath("/assets/templates/globe-paris.jpg"),
    photoAlt: "巴黎造型工坊高定美学空间实景",
    accentHex: "#818CF8",
    capabilities: ["品牌视觉定调", "高定材质工艺", "欧洲巡展策划"],
  },
  {
    id: "zurich",
    index: 3,
    code: "ZRH",
    shortName: "苏黎世",
    name: "苏黎世 · 精密研发",
    enName: "ZURICH · PRECISION R&D",
    country: "瑞士",
    role: "图形引擎与瑞士精密系统工程",
    enRole: "GRAPHICS ENGINE & SYSTEMS R&D",
    lat: 47.37,
    lng: 8.54,
    coordLabel: "47.37° N, 8.54° E",
    timezone: "UTC+1",
    latencyMs: 112,
    metricValue: "99.99%",
    metricLabel: "全球节点核心可用性",
    summary:
      "秉承瑞士精密工程传统，主导实时渲染管线、高并发分布式云端算力编排与零误差排版系统的底层研发。",
    address: "苏黎世利马特河畔工业设计园 19 号",
    photo: assetPath("/assets/templates/globe-zurich.jpg"),
    photoAlt: "苏黎世精密研发中心空间实景",
    accentHex: "#22D3EE",
    capabilities: ["实时渲染内核", "分布式云算力", "精密设计系统"],
  },
  {
    id: "singapore",
    index: 4,
    code: "SIN",
    shortName: "新加坡",
    name: "新加坡 · 亚太枢纽",
    enName: "SINGAPORE · APAC HUB",
    country: "新加坡",
    role: "亚太企业级交付与生态互联中心",
    enRole: "APAC ENTERPRISE & NETWORK HUB",
    lat: 1.35,
    lng: 103.82,
    coordLabel: "1.35° N, 103.82° E",
    timezone: "UTC+8",
    latencyMs: 39,
    metricValue: "24/7",
    metricLabel: "跨洋全天候节点响应",
    summary:
      "连接东南亚、大洋洲与中东市场的核心枢纽，提供跨国企业级 SaaS 落地方案、跨境合规架构与全时区运营支持。",
    address: "新加坡滨海湾金融中心二座 32 层",
    photo: assetPath("/assets/templates/reel-cinema-01.jpg"),
    photoAlt: "新加坡亚太枢纽数字中枢空间实景",
    accentHex: "#34D399",
    capabilities: ["亚太企业交付", "跨境合规云网", "全时区运维"],
  },
];
