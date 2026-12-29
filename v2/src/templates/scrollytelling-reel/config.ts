import { assetPath } from "@/lib/utils";
import type { TemplateSectionSpec } from "@/lib/motion";
import type { TemplateCustomConfig } from "@/lib/whiteboard";

export type ReelActKey = "curtain" | "depth" | "curve" | "compare";

export interface ReelActSpec {
  id: string;
  key: ReelActKey;
  index: string;
  title: string;
  enTitle: string;
  timecodeStart: string;
  timecodeEnd: string;
  /** Inclusive start in normalized timeline progress [0, 1] */
  rangeStart: number;
  /** Exclusive end in normalized timeline progress [0, 1] */
  rangeEnd: number;
  /** Target progress when clicking this act on the NLE timeline bar */
  focusProgress: number;
  tag: string;
  headline: string;
  summary: string;
  metricValue: string;
  metricLabel: string;
  image: string;
}

export interface ReelGrowthMilestone {
  id: string;
  year: string;
  title: string;
  metric: string;
  detail: string;
  /** SVG coordinate along the 1000x360 growth curve viewBox */
  x: number;
  y: number;
  /** Local act progress [0, 1] when this milestone illuminates */
  revealAt: number;
}

export interface ReelComparisonSpec {
  beforeLabel: string;
  beforeCode: string;
  beforeNote: string;
  afterLabel: string;
  afterCode: string;
  afterNote: string;
  image: string;
  caption: string;
}

export const SCROLLYTELLING_SECTIONS: TemplateSectionSpec[] = [
  {
    id: "reel",
    label: "电影剪辑时间轴舞台",
    description:
      "380vh 卷轴滑道驱动的四幕电影级视口：帷幕揭幕、景深推进、SVG 增长曲线与光影对比拉帘",
    defaultEnabled: true,
  },
  {
    id: "chapters",
    label: "四幕纪年索引",
    description: "按时间码编排的四幕档案卡片，点击即可定位并跳转至对应剪辑幕次",
    defaultEnabled: true,
  },
  {
    id: "cta",
    label: "年报展映落款",
    description: "极简品牌纪年展映预约入口与落款页脚",
    defaultEnabled: true,
  },
];

export const DEFAULT_SCROLLYTELLING_CONFIG: TemplateCustomConfig = {
  brandName: "纪年影册 · CHRONICLE",
  heroTitle: "滚轮即播放头，逐帧展开品牌纪年",
  heroSubtitle:
    "专为年度报告、品牌十年特展与旗舰故事打造的电影剪辑时间轴叙事引擎，让每一次滚动都如暗房拉片般精准。",
  accentColor: "#E11D48",
  motionSpeed: 1,
  enableWebGL: true,
  enabledSections: {
    reel: true,
    chapters: true,
    cta: true,
  },
  ctaText: "预约品牌纪年特展",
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

export const SCROLLYTELLING_ACTS: ReelActSpec[] = [
  {
    id: "reel-act-01",
    key: "curtain",
    index: "01",
    title: "帷幕揭幕",
    enTitle: "ACT I · APERTURE OPEN",
    timecodeStart: "00:00:00:00",
    timecodeEnd: "00:00:15:00",
    rangeStart: 0,
    rangeEnd: 0.25,
    focusProgress: 0.08,
    tag: "2.39:1 宽银幕开篇",
    headline: "以宽银幕画幅启封年度叙事",
    summary:
      "光圈画框随滚动自中央向全屏平稳舒展，大尺度编辑字体与暗房片门标尺共同定下克制而庄重的纪年序幕。",
    metricValue: "24 FPS",
    metricLabel: "影院级时间码同步",
    image: assetPath("/assets/templates/reel-cinema-01.jpg"),
  },
  {
    id: "reel-act-02",
    key: "depth",
    index: "02",
    title: "景深推进",
    enTitle: "ACT II · OPTICAL PUSH-IN",
    timecodeStart: "00:00:15:00",
    timecodeEnd: "00:00:30:00",
    rangeStart: 0.25,
    rangeEnd: 0.5,
    focusProgress: 0.37,
    tag: "35MM 定焦推轨",
    headline: "穿过光影廊柱，步入空间纵深",
    summary:
      "建筑影像沿光轴平滑推进并伴随逆向悬浮字幕视差，还原实体摄影机在展厅中缓缓推轨的呼吸节奏。",
    metricValue: "f / 1.4",
    metricLabel: "光学推轨景深视差",
    image: assetPath("/assets/templates/globe-tokyo.jpg"),
  },
  {
    id: "reel-act-03",
    key: "curve",
    index: "03",
    title: "增长曲线",
    enTitle: "ACT III · GROWTH TELEMETRY",
    timecodeStart: "00:00:30:00",
    timecodeEnd: "00:00:45:00",
    rangeStart: 0.5,
    rangeEnd: 0.75,
    focusProgress: 0.65,
    tag: "实时矢量轨迹",
    headline: "四年跃迁轨迹，逐帧点亮里程碑",
    summary:
      "贝塞尔增长曲线由时间轴进度直接驱动描边，在暗房坐标栅格中依次点亮 2023 至 2026 的关键品牌节点。",
    metricValue: "3.8x",
    metricLabel: "留存跃升 · 140+ 全球展映",
    image: assetPath("/assets/templates/ink-mercury-02.jpg"),
  },
  {
    id: "reel-act-04",
    key: "compare",
    index: "04",
    title: "光影对比",
    enTitle: "ACT IV · GRADE SPLIT",
    timecodeStart: "00:00:45:00",
    timecodeEnd: "00:01:00:00",
    rangeStart: 0.75,
    rangeEnd: 1.0,
    focusProgress: 0.89,
    tag: "实时暗房调色对比",
    headline: "左右拖拽拉帘，直击暗室原片与影院成片",
    summary:
      "可拖拽分屏拉帘将灰阶原片与最终影院级色彩科学并置同一画幅，让工艺演进与视觉张力触手可及。",
    metricValue: "14-BIT",
    metricLabel: "暗室原片 / 影院调色对照",
    image: assetPath("/assets/templates/webos-reel-02.jpg"),
  },
];

export const SCROLLYTELLING_MILESTONES: ReelGrowthMilestone[] = [
  {
    id: "ms-2023",
    year: "2023",
    title: "首部数字年报上线",
    metric: "1.0x 基准",
    detail: "确立宽银幕卷轴排版范式与暗房色域规范",
    x: 88,
    y: 298,
    revealAt: 0.12,
  },
  {
    id: "ms-2024",
    year: "2024",
    title: "多城品牌特展巡映",
    metric: "1.9x 停留时长",
    detail: "跨越 42 座城市实现线上线下双轨纪年展陈",
    x: 365,
    y: 236,
    revealAt: 0.36,
  },
  {
    id: "ms-2025",
    year: "2025",
    title: "实时互动叙事引擎",
    metric: "2.8x 留存跃升",
    detail: "引入时间轴播放头与矢量数据伴随式演进",
    x: 650,
    y: 146,
    revealAt: 0.62,
  },
  {
    id: "ms-2026",
    year: "2026",
    title: "全球旗舰纪年归档",
    metric: "3.8x 留存跃升",
    detail: "累计落地 140+ 全球展映，树立年度叙事新标尺",
    x: 912,
    y: 58,
    revealAt: 0.84,
  },
];

export const SCROLLYTELLING_COMPARISON: ReelComparisonSpec = {
  beforeLabel: "暗室原片",
  beforeCode: "LOG-C4 · FLAT PROFILE",
  beforeNote: "保留完整高光与暗部宽容度的未调色原始底片",
  afterLabel: "影院调色",
  afterCode: "CHRONICLE 2383 · PRINT LUT",
  afterNote: "注入暖琥珀高光与深曜石暗部的终版影院成片",
  image: assetPath("/assets/templates/webos-reel-02.jpg"),
  caption: "拖动中轴手柄或使用方向键，实时对比暗室原片与影院调色层级",
};
