import type { TemplateConfig, TemplateSectionSpec } from "@/lib/motion";

export const PITCH_SECTIONS: TemplateSectionSpec[] = [
  {
    id: "hero",
    label: "融资封面 Hero",
    description: "Series B 互动路演首屏、核心增长指标条与投资者行动入口",
    defaultEnabled: true,
  },
  {
    id: "globe",
    label: "全球节点叙事",
    description: "滚动驱动 4 阶融资里程碑与 3D 全球算力枢纽联动舞台",
    defaultEnabled: true,
  },
  {
    id: "metrics",
    label: "ARR / ROI 测算器",
    description: "实时拖拽增长与留存参数，动态推演 8 季度营收柱状图与盈亏平衡点",
    defaultEnabled: true,
  },
  {
    id: "roadmap",
    label: "资金规划与路线图",
    description: "本轮 $60M 资金分配比例与 18 个月关键产品交付里程碑",
    defaultEnabled: true,
  },
  {
    id: "cta",
    label: "数据室与路演预约",
    description: "机构投资者数据室权限申请、创始人路演预约与机密页脚",
    defaultEnabled: true,
  },
];

export const DEFAULT_PITCH_CONFIG: TemplateConfig = {
  brandName: "星图智算 · ORBITA",
  heroTitle: "全球 AI 算力调度网络\n2026 Series B 互动融资 BP",
  heroSubtitle:
    "以跨洲低延迟光网与异构推理内核，为出海 AI 企业构筑零门槛全球算力底座。滑动浏览核心增长叙事，或直接拖拽 3D 全球枢纽与实时 ARR 测算器。",
  accentColor: "#38BDF8",
  motionSpeed: 1,
  enableWebGL: true,
  enabledSections: {
    hero: true,
    globe: true,
    metrics: true,
    roadmap: true,
    cta: true,
  },
  ctaText: "获取完整数据室",
  plugins: {
    stagePlugin: "interactive-globe-3d",
    headlinePlugin: "default",
    buttonPlugin: "default",
    galleryPlugin: "default",
    enablePreloader: false,
    soundEnabled: false,
    pluginParams: {},
  },
};

export interface PitchMilestone {
  index: string;
  tag: string;
  title: string;
  summary: string;
  metricLabel: string;
  metricValue: string;
  secondaryLabel: string;
  secondaryValue: string;
  hubFocus: string;
  latencyReadout: string;
  throughputReadout: string;
  arcTint: string;
}

export const PITCH_MILESTONES: PitchMilestone[] = [
  {
    index: "01",
    tag: "MARKET INFLECTION",
    title: "01 行业拐点 · AI 算力出海",
    summary:
      "全球多模态实时推理请求在 18 个月内暴涨 11.4 倍。中国头部 AI 应用与模型厂商出海正面临跨洲延迟波动、合规节点碎片化、以及异构 GPU 集群平均 42% 闲置率三大结构性瓶颈。",
    metricLabel: "多模态推理增速",
    metricValue: "11.4x",
    secondaryLabel: "闲置算力回收",
    secondaryValue: "+58%",
    hubFocus: "上海 ⇄ 硅谷 · 跨洋主干道",
    latencyReadout: "21.6 ms",
    throughputReadout: "1.84M req/s",
    arcTint: "#38BDF8",
  },
  {
    index: "02",
    tag: "GLOBAL INFRASTRUCTURE",
    title: "02 全球节点 · 6 大核心枢纽",
    summary:
      "星图自研 Orbita Mesh 异构调度引擎已完成上海、北京、深圳、东京、硅谷、伦敦 6 大核心算力枢纽互联，实现毫秒级动态路由、本地数据合规驻留与 99.99% 企业级 SLA 保障。",
    metricLabel: "全球核心枢纽",
    metricValue: "6 Hubs",
    secondaryLabel: "跨洲中位延迟",
    secondaryValue: "18.4 ms",
    hubFocus: "全网 6 枢纽 · 智能光网路由",
    latencyReadout: "18.4 ms",
    throughputReadout: "3.42M req/s",
    arcTint: "#818CF8",
  },
  {
    index: "03",
    tag: "GROWTH FLYWHEEL",
    title: "03 增长飞轮 · 340% YoY",
    summary:
      "过去 6 个季度公司 ARR 从 $9.7M 跃升至 $42.8M，同比增长 340%。前 50 大出海 AI 企业客户净美元留存率 (NDR) 连续 4 季度稳定在 146% 以上，LTV / CAC 达到 6.8x。",
    metricLabel: "年度经常性收入",
    metricValue: "$42.8M",
    secondaryLabel: "净美元留存 NDR",
    secondaryValue: "146%",
    hubFocus: "东京 · 硅谷 · 伦敦 商业化高增",
    latencyReadout: "16.9 ms",
    throughputReadout: "4.90M req/s",
    arcTint: "#34D399",
  },
  {
    index: "04",
    tag: "SERIES B ALLOCATION",
    title: "04 本轮融资 · 资金规划",
    summary:
      "本轮拟募集 $60M Series B，其中 45% 投入下一代低延迟推理调度内核与国产/海外异构芯片适配，35% 用于扩建欧亚美 6 个新边缘节点，20% 加速全球大客户交付与生态合作。",
    metricLabel: "本轮目标融资",
    metricValue: "$60M",
    secondaryLabel: "目标盈亏平衡",
    secondaryValue: "Q3 2027",
    hubFocus: "全球 12 节点扩张计划",
    latencyReadout: "14.2 ms",
    throughputReadout: "8.20M req/s",
    arcTint: "#F59E0B",
  },
];

export interface FundAllocationItem {
  id: string;
  label: string;
  percent: number;
  amount: string;
  detail: string;
}

export const FUND_ALLOCATION: FundAllocationItem[] = [
  {
    id: "rnd",
    label: "异构调度内核与芯片编译适配",
    percent: 45,
    amount: "$27.0M",
    detail: "自研 KV-Cache 跨区预取引擎、FP8/FP4 量化推理栈及多云无感故障转移",
  },
  {
    id: "infra",
    label: "全球 12 枢纽边缘集群扩容",
    percent: 35,
    amount: "$21.0M",
    detail: "新增法兰克福、新加坡、圣保罗、迪拜等 6 大合规边缘算力节点",
  },
  {
    id: "gtm",
    label: "全球企业级 GTM 与生态伙伴",
    percent: 20,
    amount: "$12.0M",
    detail: "建立硅谷与伦敦解决方案架构团队，深化头部基座模型与云厂商联合交付",
  },
];

export interface RoadmapItem {
  quarter: string;
  title: string;
  detail: string;
  status: "done" | "active" | "planned";
}

export const ROADMAP_ITEMS: RoadmapItem[] = [
  {
    quarter: "2026 Q3",
    title: "6 大核心枢纽全网贯通",
    detail: "完成上海、北京、深圳、东京、硅谷、伦敦骨干互联，ARR 突破 $35M。",
    status: "done",
  },
  {
    quarter: "2026 Q4",
    title: "Orbita Mesh 3.0 推理调度内核发布",
    detail: "跨洲推理尾延迟降低 38%，ARR 达 $42.8M，启动 $60M Series B 路演。",
    status: "active",
  },
  {
    quarter: "2027 Q2",
    title: "欧洲与中东合规节点上线",
    detail: "新增法兰克福、新加坡、迪拜节点，支持金融与主权 AI 级数据隔离。",
    status: "planned",
  },
  {
    quarter: "2027 Q4",
    title: "规模化盈利与 $120M+ ARR 冲刺",
    detail: "企业级大客户突破 450 家，实现季度经营现金流转正与 IPO 财务就绪。",
    status: "planned",
  },
];

/**
 * Convert a hex color string (#RGB or #RRGGBB) into an "r, g, b" tuple string
 * for rgba(var(--pitch-accent-rgb), alpha) styling.
 */
export function hexToRgbString(hex: string): string {
  const cleaned = hex.replace("#", "").trim();
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const r = parseInt(cleaned[0] + cleaned[0], 16);
    const g = parseInt(cleaned[1] + cleaned[1], 16);
    const b = parseInt(cleaned[2] + cleaned[2], 16);
    return `${r}, ${g}, ${b}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    const r = parseInt(cleaned.slice(0, 2), 16);
    const g = parseInt(cleaned.slice(2, 4), 16);
    const b = parseInt(cleaned.slice(4, 6), 16);
    return `${r}, ${g}, ${b}`;
  }
  return "56, 189, 248";
}
