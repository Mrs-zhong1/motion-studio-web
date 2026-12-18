import type { MotionComponentMeta } from "@/lib/motion";

export const MOTION_COMPONENTS: MotionComponentMeta[] = [
  {
    id: "aurora-fluid-shader",
    name: "AuroraFluidShader",
    nameZh: "流体极光着色器",
    category: "webgl",
    categoryLabel: "WebGL 着色器",
    description:
      "基于 OGL 自定义 GLSL 分形噪声流体极光背景，支持三色光谱调谐、波幅与光标引力扭曲，并内置离屏暂停与 CSS 降级。",
    tags: ["OGL", "GLSL", "Shader", "Hero 背景", "光标交互"],
    usesWebGL: true,
    params: [
      {
        key: "colorA",
        label: "主极光色 A",
        type: "color",
        defaultValue: "#38BDF8",
        description: "控制第一层极光流带的冷暖主色调",
      },
      {
        key: "colorB",
        label: "谐波极光色 B",
        type: "color",
        defaultValue: "#818CF8",
        description: "控制第二层折射光带与过渡层次",
      },
      {
        key: "colorC",
        label: "高光脊线色 C",
        type: "color",
        defaultValue: "#F472B6",
        description: "控制流体波峰处的高亮溢光色彩",
      },
      {
        key: "speed",
        label: "流动速率",
        type: "number",
        defaultValue: 1,
        min: 0.2,
        max: 2.5,
        step: 0.1,
        unit: "x",
      },
      {
        key: "amplitude",
        label: "流体波幅",
        type: "number",
        defaultValue: 1.2,
        min: 0.4,
        max: 2.2,
        step: 0.1,
      },
      {
        key: "mouseReact",
        label: "光标引力交互",
        type: "boolean",
        defaultValue: true,
      },
    ],
    defaultProps: {
      colorA: "#38BDF8",
      colorB: "#818CF8",
      colorC: "#F472B6",
      speed: 1,
      amplitude: 1.2,
      mouseReact: true,
    },
    sourceCode: `import { AuroraFluidShader } from "@/components/registry";

export function HeroBackdrop() {
  return (
    <div className="relative h-[520px] w-full overflow-hidden rounded-3xl">
      <AuroraFluidShader
        colorA="#38BDF8"
        colorB="#818CF8"
        colorC="#F472B6"
        speed={1}
        amplitude={1.2}
        mouseReact={true}
      />
    </div>
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中使用原生 WebGL2 / OGL 全屏三角形片元着色器实现三色 Simplex FBM 流体极光背景，绑定 uTime 与阻尼平滑 uMouse uniform；当设备不支持 WebGL 或开启 prefers-reduced-motion 时自动降级为三层 radial-gradient 暗色极光背景。",
  },
  {
    id: "liquid-glass-grid",
    name: "LiquidGlassGrid",
    nameZh: "液态玻璃折射网格",
    category: "webgl",
    categoryLabel: "WebGL 着色器",
    description:
      "基于 OGL 的交互式液态玻璃折射与 RGB 色散网格着色器，随光标划过产生水波透镜畸变与焦散高光，适合科技产品 Hero 与卡片底层。",
    tags: ["OGL", "GLSL", "液态玻璃", "色散", "网格"],
    usesWebGL: true,
    params: [
      {
        key: "color",
        label: "折射高光色",
        type: "color",
        defaultValue: "#38BDF8",
      },
      {
        key: "speed",
        label: "波动速率",
        type: "number",
        defaultValue: 1,
        min: 0.2,
        max: 2.5,
        step: 0.1,
        unit: "x",
      },
      {
        key: "distortion",
        label: "液态折射强度",
        type: "number",
        defaultValue: 0.45,
        min: 0.1,
        max: 1.2,
        step: 0.05,
      },
      {
        key: "gridScale",
        label: "网格密度",
        type: "number",
        defaultValue: 12,
        min: 6,
        max: 24,
        step: 1,
      },
    ],
    defaultProps: {
      color: "#38BDF8",
      speed: 1,
      distortion: 0.45,
      gridScale: 12,
    },
    sourceCode: `import { LiquidGlassGrid } from "@/components/registry";

export function GlassStage() {
  return (
    <div className="relative h-[460px] w-full overflow-hidden rounded-3xl">
      <LiquidGlassGrid
        color="#38BDF8"
        speed={1}
        distortion={0.45}
        gridScale={12}
      />
    </div>
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中使用全屏 WebGL 片元着色器绘制建筑感网格，基于鼠标距离计算径向波纹偏移并对 R/G/B 通道施加微幅色散采样与光标焦散光晕；降级方案使用 CSS repeating-linear-gradient 1px 网格叠加 radial-gradient 高光。",
  },
  {
    id: "particle-field-3d",
    name: "ParticleField3D",
    nameZh: "三维星云粒子场",
    category: "webgl",
    categoryLabel: "WebGL 着色器",
    description:
      "基于 Three.js 自定义 GPU ShaderMaterial 的三维星云深度粒子场，支持景深雾化、循环穿越与阻尼鼠标视差相机。",
    tags: ["Three.js", "GPU 粒子", "3D 视差", "星云"],
    usesWebGL: true,
    params: [
      {
        key: "count",
        label: "粒子数量",
        type: "number",
        defaultValue: 1600,
        min: 400,
        max: 3600,
        step: 200,
      },
      {
        key: "color",
        label: "星云主色",
        type: "color",
        defaultValue: "#A5F3FC",
      },
      {
        key: "speed",
        label: "穿梭速度",
        type: "number",
        defaultValue: 0.8,
        min: 0.1,
        max: 2.5,
        step: 0.1,
        unit: "x",
      },
      {
        key: "depth",
        label: "空间景深",
        type: "number",
        defaultValue: 45,
        min: 20,
        max: 80,
        step: 5,
      },
    ],
    defaultProps: {
      count: 1600,
      color: "#A5F3FC",
      speed: 0.8,
      depth: 45,
    },
    sourceCode: `import { ParticleField3D } from "@/components/registry";

export function NebulaCanvas() {
  return (
    <div className="relative h-[500px] w-full overflow-hidden rounded-3xl">
      <ParticleField3D
        count={1600}
        color="#A5F3FC"
        speed={0.8}
        depth={45}
      />
    </div>
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中可通过 Canvas 2D 透视投影或 Three.js CDN（unpkg/jsdelivr）绘制 1200+ 发光星点，随时间沿 Z 轴循环推进并结合鼠标位置做平滑相机视差偏移，移动端限制 DPR <= 1.5 且离屏暂停动画。",
  },
  {
    id: "kinetic-split-headline",
    name: "KineticSplitHeadline",
    nameZh: "中文动能拆字标题",
    category: "typography",
    categoryLabel: "中文排版与滚动",
    description:
      "基于浏览器原生 Intl.Segmenter('zh-CN') 与 GSAP useGSAP() 的中文/中英混排标题入场动效，支持遮罩上浮与逐字 3D 翻折，并自带一键重播。",
    tags: ["GSAP", "中文分词", "Intl.Segmenter", "标题动效"],
    usesWebGL: false,
    params: [
      {
        key: "text",
        label: "标题文案",
        type: "string",
        defaultValue: "以流体动效，重塑中文数字叙事",
      },
      {
        key: "mode",
        label: "拆字模式",
        type: "select",
        defaultValue: "mask-lines",
        options: [
          { label: "遮罩上浮 (mask-lines)", value: "mask-lines" },
          { label: "逐字翻折 (char-stagger)", value: "char-stagger" },
        ],
      },
      {
        key: "speed",
        label: "节奏倍率",
        type: "number",
        defaultValue: 1,
        min: 0.4,
        max: 2.2,
        step: 0.1,
        unit: "x",
      },
      {
        key: "stagger",
        label: "错峰间隔",
        type: "number",
        defaultValue: 0.045,
        min: 0.01,
        max: 0.12,
        step: 0.005,
        unit: "s",
      },
      {
        key: "color",
        label: "文字颜色",
        type: "color",
        defaultValue: "#F8FAFC",
      },
    ],
    defaultProps: {
      text: "以流体动效，重塑中文数字叙事",
      mode: "mask-lines",
      speed: 1,
      stagger: 0.045,
      color: "#F8FAFC",
    },
    sourceCode: `import { KineticSplitHeadline } from "@/components/registry";

export function EditorialHeroTitle() {
  return (
    <KineticSplitHeadline
      text="以流体动效，重塑中文数字叙事"
      mode="mask-lines"
      speed={1}
      stagger={0.045}
      color="#F8FAFC"
    />
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中使用浏览器原生 Intl.Segmenter('zh-CN', { granularity: 'word' | 'grapheme' }) 切分中文标题（不要按空格 split），外层包 overflow:hidden 遮罩，等待 document.fonts.ready 后使用 GSAP fromTo({ yPercent: 115, opacity: 0 }, { yPercent: 0, opacity: 1, stagger: 0.045, ease: 'power4.out' }) 实现杂志级标题揭示。",
  },
  {
    id: "scroll-highlight-story",
    name: "ScrollHighlightStory",
    nameZh: "滚动逐词点亮叙事",
    category: "typography",
    categoryLabel: "中文排版与滚动",
    description:
      "随着页面滚动或进度条推演逐词点亮中文宣言段落，兼具实验室实时进度预览与真实页面 GSAP ScrollTrigger scrub 绑定能力。",
    tags: ["GSAP", "ScrollTrigger", "中文宣言", "进度点亮"],
    usesWebGL: false,
    params: [
      {
        key: "text",
        label: "叙事宣言文案",
        type: "string",
        defaultValue:
          "好的动效从不喧宾夺主。它像呼吸一样自然，在每一次滚动与停顿之间，引导视线、建立秩序、赋予界面真实的物理重量与情绪温度。",
      },
      {
        key: "accentColor",
        label: "点亮微光色",
        type: "color",
        defaultValue: "#38BDF8",
      },
      {
        key: "progress",
        label: "滚动点亮进度",
        type: "number",
        defaultValue: 0.62,
        min: 0,
        max: 1,
        step: 0.01,
        description: "在实验室中模拟页面滚动 scrub 进度（0~1）",
      },
    ],
    defaultProps: {
      text: "好的动效从不喧宾夺主。它像呼吸一样自然，在每一次滚动与停顿之间，引导视线、建立秩序、赋予界面真实的物理重量与情绪温度。",
      accentColor: "#38BDF8",
      progress: 0.62,
    },
    sourceCode: `import { ScrollHighlightStory } from "@/components/registry";

export function BrandManifesto() {
  return (
    <ScrollHighlightStory
      text="好的动效从不喧宾夺主。它像呼吸一样自然，在每一次滚动与停顿之间，引导视线、建立秩序、赋予界面真实的物理重量与情绪温度。"
      accentColor="#38BDF8"
      // 生产页面中省略 progress 即可自动绑定 GSAP ScrollTrigger 滚动点亮
    />
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中先用 Intl.Segmenter('zh-CN', { granularity: 'word' }) 将中文段落拆分为行内 span，初始 opacity:0.18，绑定 GSAP ScrollTrigger({ start: 'top 80%', end: 'bottom 35%', scrub: 0.65 }) 将词元依次过渡到 opacity:1 与柔和荧光高亮。",
  },
  {
    id: "velocity-marquee",
    name: "VelocityMarquee",
    nameZh: "速度感应无缝跑马灯",
    category: "typography",
    categoryLabel: "中文排版与滚动",
    description:
      "响应滚动速度与滚轮方向的无缝双轨文字跑马灯，支持动态加速、反向切换与速度关联斜切形变，自带两侧渐隐遮罩。",
    tags: ["GSAP", "滚动速度", "无缝跑马灯", "斜切"],
    usesWebGL: false,
    params: [
      {
        key: "text",
        label: "跑马灯词条",
        type: "string",
        defaultValue: "MOTION STUDIO · 流体动效 · 交互美学 · WEBGL SHADER · 中文排版",
      },
      {
        key: "baseVelocity",
        label: "基础巡航速度",
        type: "number",
        defaultValue: 65,
        min: 20,
        max: 180,
        step: 5,
        unit: "px/s",
      },
      {
        key: "skewFactor",
        label: "速度斜切系数",
        type: "number",
        defaultValue: 0.35,
        min: 0,
        max: 1,
        step: 0.05,
      },
      {
        key: "accentColor",
        label: "分隔光点色",
        type: "color",
        defaultValue: "#38BDF8",
      },
    ],
    defaultProps: {
      text: "MOTION STUDIO · 流体动效 · 交互美学 · WEBGL SHADER · 中文排版",
      baseVelocity: 65,
      skewFactor: 0.35,
      accentColor: "#38BDF8",
    },
    sourceCode: `import { VelocityMarquee } from "@/components/registry";

export function BrandTicker() {
  return (
    <VelocityMarquee
      text="MOTION STUDIO · 流体动效 · 交互美学 · WEBGL SHADER · 中文排版"
      baseVelocity={65}
      skewFactor={0.35}
      accentColor="#38BDF8"
    />
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中构建双份等宽无缝文字轨道，在 requestAnimationFrame 或 gsap.ticker 中按基础速度平移并对轨道宽度取模循环；监听 ScrollTrigger.getVelocity() 或 wheel deltaY 叠加瞬时冲量并指数衰减，同时映射到轻微 skewX 形变。",
  },
  {
    id: "magnetic-button",
    name: "MagneticButton",
    nameZh: "弹簧磁吸光晕按钮",
    category: "interaction",
    categoryLabel: "物理交互与容器",
    description:
      "基于 Motion 弹簧物理引擎（useMotionValue + useSpring）的双层视差磁吸按钮，外框与内层文案分层位移并伴随光标径向辉光。",
    tags: ["Motion", "弹簧物理", "磁吸按钮", "微交互"],
    usesWebGL: false,
    params: [
      {
        key: "label",
        label: "按钮文案",
        type: "string",
        defaultValue: "探索动效实验室",
      },
      {
        key: "strength",
        label: "磁吸强度",
        type: "number",
        defaultValue: 0.38,
        min: 0.1,
        max: 0.75,
        step: 0.02,
      },
      {
        key: "accentColor",
        label: "径向辉光色",
        type: "color",
        defaultValue: "#38BDF8",
      },
    ],
    defaultProps: {
      label: "探索动效实验室",
      strength: 0.38,
      accentColor: "#38BDF8",
    },
    sourceCode: `import { MagneticButton } from "@/components/registry";

export function PrimaryCta() {
  return (
    <MagneticButton
      label="探索动效实验室"
      strength={0.38}
      accentColor="#38BDF8"
    />
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中监听按钮 pointermove 计算光标相对按钮中心的偏移量，使用阻尼插值（lerp）或弹簧物理驱动外层按钮 translate3d，并给内部文字层施加 1.3x 位移形成双层视差，同时更新 CSS 变量控制 radial-gradient 光晕中心。",
  },
  {
    id: "spotlight-tilt-card",
    name: "SpotlightTiltCard",
    nameZh: "3D 聚光倾斜卡片",
    category: "interaction",
    categoryLabel: "物理交互与容器",
    description:
      "具备 3D 透视倾角回弹与 1px 光标追踪径向聚光边框的暗色展厅卡片，悬停时呈现精细的边缘流光与内部镜面微光。",
    tags: ["Motion", "3D 倾斜", "聚光边框", "暗色卡片"],
    usesWebGL: false,
    params: [
      {
        key: "title",
        label: "卡片标题",
        type: "string",
        defaultValue: "空间流体折射引擎",
      },
      {
        key: "subtitle",
        label: "描述文案",
        type: "string",
        defaultValue:
          "结合 3D 透视倾角与 1px 径向聚光边框，为暗色数字展厅打造细腻的物理触感与微光反馈。",
      },
      {
        key: "tag",
        label: "角标文本",
        type: "string",
        defaultValue: "INTERACTION · 08",
      },
      {
        key: "tiltMax",
        label: "最大倾角",
        type: "number",
        defaultValue: 12,
        min: 4,
        max: 24,
        step: 1,
        unit: "°",
      },
      {
        key: "spotlightColor",
        label: "聚光边框色",
        type: "color",
        defaultValue: "#38BDF8",
      },
    ],
    defaultProps: {
      title: "空间流体折射引擎",
      subtitle:
        "结合 3D 透视倾角与 1px 径向聚光边框，为暗色数字展厅打造细腻的物理触感与微光反馈。",
      tag: "INTERACTION · 08",
      tiltMax: 12,
      spotlightColor: "#38BDF8",
    },
    sourceCode: `import { SpotlightTiltCard } from "@/components/registry";

export function FeatureCard() {
  return (
    <SpotlightTiltCard
      title="空间流体折射引擎"
      subtitle="结合 3D 透视倾角与 1px 径向聚光边框，为暗色数字展厅打造细腻的物理触感与微光反馈。"
      tag="INTERACTION · 08"
      tiltMax={12}
      spotlightColor="#38BDF8"
    />
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中使用外层 1px padding 容器承载光标跟随的 radial-gradient 作为亮边，内层放置深色圆角卡片；在 pointermove 中按归一化坐标设置 perspective(1100px) rotateX/rotateY，离场时平滑归零。",
  },
  {
    id: "horizontal-pin-gallery",
    name: "HorizontalPinGallery",
    nameZh: "横向视差作品画廊",
    category: "interaction",
    categoryLabel: "物理交互与容器",
    description:
      "支持画廊内图片视差缩放的横向作品陈列带，提供适合实验室容器的 preview 预览模式与全屏页面 GSAP ScrollTrigger pin 锁定模式。",
    tags: ["GSAP", "ScrollTrigger Pin", "横向画廊", "图片视差"],
    usesWebGL: false,
    params: [
      {
        key: "mode",
        label: "交互模式",
        type: "select",
        defaultValue: "preview",
        options: [
          { label: "容器预览 (preview)", value: "preview" },
          { label: "滚动锁定 (pin)", value: "pin" },
        ],
      },
      {
        key: "gap",
        label: "卡片间距",
        type: "number",
        defaultValue: 24,
        min: 12,
        max: 48,
        step: 4,
        unit: "px",
      },
      {
        key: "parallaxStrength",
        label: "图片视差幅度",
        type: "number",
        defaultValue: 18,
        min: 0,
        max: 36,
        step: 2,
        unit: "%",
      },
    ],
    defaultProps: {
      mode: "preview",
      gap: 24,
      parallaxStrength: 18,
    },
    sourceCode: `import { HorizontalPinGallery } from "@/components/registry";

export function CaseShowcase() {
  return (
    <HorizontalPinGallery
      mode="pin"
      gap={24}
      parallaxStrength={18}
    />
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中使用横向 flex 作品轨道，全屏叙事场景通过 GSAP ScrollTrigger({ pin: true, scrub: 0.9 }) 将纵向滚动映射为横向位移，并同步对每张 16:10 封面图施加反向 xPercent 视差偏移。",
  },
  {
    id: "interactive-dock",
    name: "InteractiveDock",
    nameZh: "磁感放大悬浮程序坞",
    category: "interaction",
    categoryLabel: "物理交互与容器",
    description:
      "仿 macOS 弹簧磁感放大悬浮 Dock，基于 Motion useMotionValue 实时计算光标距离，丝滑驱动图标尺寸、悬浮中文提示与激活态微光。",
    tags: ["Motion", "悬浮 Dock", "弹簧放大", "导航栏"],
    usesWebGL: false,
    params: [
      {
        key: "baseSize",
        label: "基础图标尺寸",
        type: "number",
        defaultValue: 48,
        min: 36,
        max: 60,
        step: 2,
        unit: "px",
      },
      {
        key: "magnification",
        label: "峰值放大尺寸",
        type: "number",
        defaultValue: 78,
        min: 56,
        max: 104,
        step: 2,
        unit: "px",
      },
      {
        key: "distance",
        label: "磁感影响半径",
        type: "number",
        defaultValue: 150,
        min: 80,
        max: 240,
        step: 10,
        unit: "px",
      },
    ],
    defaultProps: {
      baseSize: 48,
      magnification: 78,
      distance: 150,
    },
    sourceCode: `import { InteractiveDock } from "@/components/registry";

export function FloatingNavDock() {
  return (
    <InteractiveDock
      baseSize={48}
      magnification={78}
      distance={150}
    />
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中使用底部磨砂玻璃圆角胶囊容器（backdrop-filter: blur(20px)），监听鼠标 X 坐标并按高斯/线性距离曲线实时缩放每个图标的宽高，辅以平滑过渡与顶部悬浮中文 Tooltip。",
  },
];

export function getMotionComponentById(
  id: string
): MotionComponentMeta | undefined {
  return MOTION_COMPONENTS.find((item) => item.id === id);
}
