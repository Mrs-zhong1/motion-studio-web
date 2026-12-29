import type { TemplateConfig, TemplateSectionSpec } from "@/lib/motion";

export const SAAS_SECTIONS: TemplateSectionSpec[] = [
  {
    id: "hero",
    label: "架构视界 Hero",
    description: "透视光束网格、中文分词主标题与随滚动展平的 3D 实时工作台预览",
    defaultEnabled: true,
  },
  {
    id: "workflow",
    label: "三阶交互工作流",
    description: "信号采集、智能编排与极速交付联动可交互实时研发看板",
    defaultEnabled: true,
  },
  {
    id: "bento",
    label: "矩阵能力图谱",
    description: "6 格非对称架构 Bento 矩阵，支持光标追踪 1px 金属光边与微可视化",
    defaultEnabled: true,
  },
  {
    id: "pricing",
    label: "弹性订阅方案",
    description: "三档清晰定价与弹簧动效月付/年付切换",
    defaultEnabled: true,
  },
  {
    id: "cta",
    label: "行动召唤与页脚",
    description: "高对比度极简收尾转化横幅与架构级页脚导航",
    defaultEnabled: true,
  },
];

export const DEFAULT_SAAS_CONFIG: TemplateConfig = {
  brandName: "星枢 OS",
  heroTitle: "以亚毫秒级精密编排\n重塑现代研发操作系统",
  heroSubtitle:
    "将需求信号、AI 智能体编排与全球边缘发布统一于键盘优先的暗曜工作台。零冗余延迟，让工程团队专注真正重要的交付。",
  accentColor: "#38BDF8",
  motionSpeed: 1,
  enableWebGL: true,
  enabledSections: {
    hero: true,
    workflow: true,
    bento: true,
    pricing: true,
    cta: true,
  },
  ctaText: "免费部署工作区",
};

/**
 * Convert a hex color string (#RGB or #RRGGBB) into an "r, g, b" tuple string
 * for rgba(var(--saas-accent-rgb), alpha) styling.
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
