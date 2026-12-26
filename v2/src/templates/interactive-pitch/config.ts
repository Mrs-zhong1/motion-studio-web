import type { TemplateConfig, TemplateSectionSpec } from "@/lib/motion";

export const PITCH_SECTIONS: TemplateSectionSpec[] = [
  {
    id: "hero",
    label: "企划封面 Hero",
    description: "董事会级年度企划首屏、核心财务指标条与交流预约入口",
    defaultEnabled: true,
  },
  {
    id: "thesis",
    label: "核心增长论点",
    description: "双栏滚动叙事：4 项核心商业论点联动多曲线增长图表",
    defaultEnabled: true,
  },
  {
    id: "model",
    label: "增长与盈亏测算",
    description: "3 组情景预设与实时参数滑块，动态推演 8 季度 ARR 与盈亏平衡点",
    defaultEnabled: true,
  },
  {
    id: "roadmap",
    label: "资金规划与路线图",
    description: "资金配置结构与 18 个月关键业务交付里程碑表",
    defaultEnabled: true,
  },
  {
    id: "cta",
    label: "预约深度交流",
    description: "投资委员会及战略伙伴深度沟通入口与机密页脚",
    defaultEnabled: true,
  },
];

export const DEFAULT_PITCH_CONFIG: TemplateConfig = {
  brandName: "星图资本 · 年度企划",
  heroTitle: "用清晰的增长叙事，赢得关键决策",
  heroSubtitle:
    "摒弃冗长静态文档。通过交互式核心指标与实时测算模型，在一页之内讲清商业逻辑。",
  accentColor: "#2563EB",
  motionSpeed: 1,
  enableWebGL: true,
  enabledSections: {
    hero: true,
    thesis: true,
    model: true,
    roadmap: true,
    cta: true,
  },
  ctaText: "预约深度交流",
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

export interface HeroMetricItem {
  id: string;
  value: string;
  label: string;
  footnote: string;
  delta: string;
}

export const HERO_METRICS: HeroMetricItem[] = [
  {
    id: "arr",
    value: "¥4,280 万",
    label: "年度经常性收入",
    footnote: "同比 +184% · 连续 6 季加速增长",
    delta: "+184% YoY",
  },
  {
    id: "ndr",
    value: "146%",
    label: "净收入留存",
    footnote: "头部企业客户持续增购驱动负流失",
    delta: "+14 pts",
  },
  {
    id: "ltv-cac",
    value: "6.8x",
    label: "LTV/CAC",
    footnote: "获客成本回收周期缩短至 9.2 个月",
    delta: "9.2 月回本",
  },
];

export interface PitchMilestone {
  index: string;
  tag: string;
  title: string;
  summary: string;
  metricLabel: string;
  metricValue: string;
  secondaryLabel: string;
  secondaryValue: string;
  /** Index into THESIS_CHART_SERIES (0..7) highlighted when this chapter is active */
  focusQuarterIndex: number;
  /** Range of quarters [start, end] emphasized on the chart */
  highlightSpan: [number, number];
  chartAnnotation: string;
  chartSubnote: string;
}

export const PITCH_MILESTONES: PitchMilestone[] = [
  {
    index: "01",
    tag: "MARKET SHIFT",
    title: "企业级经营决策的实时化重构",
    summary:
      "中大型企业正从按月汇编的静态报表转向按日乃至实时联动的经营驾驶舱。过去 18 个月，核心行业客户在数据中台与智能预测软件上的预算占比提升至 31%，替代周期明显提速。",
    metricLabel: "行业渗透增速",
    metricValue: "3.4x",
    secondaryLabel: "标杆客户签约周期",
    secondaryValue: "38 天",
    focusQuarterIndex: 1,
    highlightSpan: [0, 2],
    chartAnnotation: "25Q2 · 产品市场契合拐点",
    chartSubnote: "首批 42 家头部企业完成核心产线部署",
  },
  {
    index: "02",
    tag: "PRODUCT MOAT",
    title: "标准化内核叠加高毛利交付",
    summary:
      "通过自研指标语义层与零代码测算引擎，单个企业客户上线周期由传统 14 周压缩至 12 天，软件订阅毛利率稳定在 82.4%，形成显著优于定制外包的规模经济效应。",
    metricLabel: "订阅毛利率",
    metricValue: "82.4%",
    secondaryLabel: "平均上线周期",
    secondaryValue: "12 天",
    focusQuarterIndex: 3,
    highlightSpan: [2, 4],
    chartAnnotation: "25Q4 · 标准化交付成熟",
    chartSubnote: "单客实施成本下降 64%，毛利率站稳 82%+",
  },
  {
    index: "03",
    tag: "COMPOUNDING GROWTH",
    title: "存量增购驱动 146% 净收入留存",
    summary:
      "客户首年通常从单一财务或供应链部门切入，次年向集团全域与多子公司扩展。近 4 个季度存量客户增购贡献了 48% 的新增 ARR，推动整体 ARR 突破 ¥4,280 万。",
    metricLabel: "年度经常性收入",
    metricValue: "¥4,280 万",
    secondaryLabel: "净收入留存 NDR",
    secondaryValue: "146%",
    focusQuarterIndex: 5,
    highlightSpan: [4, 6],
    chartAnnotation: "26Q2 · ARR 跨越 ¥4,280 万",
    chartSubnote: "存量增购占比达 48%，LTV/CAC 达 6.8x",
  },
  {
    index: "04",
    tag: "PATH TO PROFITABILITY",
    title: "清晰的规模化盈利与现金流拐点",
    summary:
      "随着销售人效提升与研发投入边际摊薄，预计在 2027 年第 2 季度实现单季经营现金流转正，全年 ARR 冲刺 ¥1.12 亿，具备独立造血与长期复利能力。",
    metricLabel: "预计盈亏平衡",
    metricValue: "2027 Q2",
    secondaryLabel: "27 年目标 ARR",
    secondaryValue: "¥1.12 亿",
    focusQuarterIndex: 7,
    highlightSpan: [6, 7],
    chartAnnotation: "27Q2 · 经营现金流转正",
    chartSubnote: "规模效应全面释放，净利率进入正向通道",
  },
];

export interface ThesisChartPoint {
  quarter: string;
  /** Total ARR in 万元 */
  totalArr: number;
  /** Expansion ARR from existing cohort in 万元 */
  expansionArr: number;
  /** Gross profit annualized run-rate in 万元 */
  grossProfit: number;
}

export const THESIS_CHART_SERIES: ThesisChartPoint[] = [
  { quarter: "25Q1", totalArr: 960, expansionArr: 210, grossProfit: 710 },
  { quarter: "25Q2", totalArr: 1420, expansionArr: 360, grossProfit: 1100 },
  { quarter: "25Q3", totalArr: 2040, expansionArr: 610, grossProfit: 1620 },
  { quarter: "25Q4", totalArr: 2860, expansionArr: 980, grossProfit: 2310 },
  { quarter: "26Q1", totalArr: 3520, expansionArr: 1380, grossProfit: 2890 },
  { quarter: "26Q2", totalArr: 4280, expansionArr: 1920, grossProfit: 3530 },
  { quarter: "26Q4", totalArr: 7450, expansionArr: 3640, grossProfit: 6220 },
  { quarter: "27Q2", totalArr: 11200, expansionArr: 5820, grossProfit: 9410 },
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
    label: "核心产品研发与指标引擎升级",
    percent: 45,
    amount: "¥5,400 万",
    detail: "下一代多维实时计算引擎、企业级权限合规底座与自动归因分析能力",
  },
  {
    id: "gtm",
    label: "重点行业拓展与标杆客户交付",
    percent: 35,
    amount: "¥4,200 万",
    detail: "深化高端制造、消费连锁与金融服务三大垂直行业的直销与解决方案团队",
  },
  {
    id: "ecosystem",
    label: "生态伙伴体系与客户成功中心",
    percent: 20,
    amount: "¥2,400 万",
    detail: "建设区域实施认证伙伴网络，持续巩固 140%+ 净收入留存优势",
  },
];

export interface RoadmapItem {
  quarter: string;
  title: string;
  deliverable: string;
  status: "done" | "active" | "planned";
}

export const ROADMAP_ITEMS: RoadmapItem[] = [
  {
    quarter: "2026 Q1",
    title: "实时经营测算引擎 3.0 交付",
    deliverable: "支持十亿级行数据亚秒级切片，标杆客户增购率提升至 48%",
    status: "done",
  },
  {
    quarter: "2026 Q2",
    title: "ARR 突破 ¥4,280 万并启动年度企划",
    deliverable: "签约中大型企业客户达 152 家，LTV/CAC 稳定在 6.8x",
    status: "active",
  },
  {
    quarter: "2026 Q4",
    title: "华东与华南区域生态网络成形",
    deliverable: "发展 24 家认证实施伙伴，年度经常性收入突破 ¥7,400 万",
    status: "planned",
  },
  {
    quarter: "2027 Q2",
    title: "单季经营现金流转正与规模盈利",
    deliverable: "ARR 迈过 ¥1.12 亿里程碑，订阅毛利率维持 84% 以上",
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
  return "37, 99, 235";
}
