import type { MotionComponentMeta } from "@/lib/motion";

export const MOTION_COMPONENTS: MotionComponentMeta[] = [
  {
    id: "aurora-fluid-shader",
    name: "AuroraFluidShader",
    nameZh: "流体极光着色器",
    category: "webgl",
    categoryLabel: "WebGL 着色器",
    slotTarget: "stage",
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
    slotTarget: "stage",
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
    slotTarget: "stage",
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
    slotTarget: "headline",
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
    slotTarget: "headline",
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
    slotTarget: "widget",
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
    slotTarget: "button",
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
    slotTarget: "widget",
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
    slotTarget: "gallery",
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
    slotTarget: "widget",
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
  {
    id: "silk-wave-shader",
    name: "SilkWaveShader",
    nameZh: "液态丝绸波纹着色器",
    category: "webgl",
    categoryLabel: "WebGL 着色器",
    slotTarget: "stage",
    description:
      "基于 OGL WebGL1 兼容片元着色器的高定液态丝绸褶皱背景，采用有限差分法线计算缎面高光与菲涅尔泛光，支持光标触碰涟漪与 CSS 降级。",
    tags: ["OGL", "GLSL", "液态丝绸", "高定背景", "WebGL1"],
    usesWebGL: true,
    params: [
      {
        key: "colorBase",
        label: "丝绸底影色",
        type: "color",
        defaultValue: "#111118",
        description: "控制丝绸褶皱深处的暗部基调",
      },
      {
        key: "colorSilk",
        label: "缎面高光色",
        type: "color",
        defaultValue: "#E2C7B5",
        description: "控制丝绸波峰的香槟/柔光色泽",
      },
      {
        key: "speed",
        label: "飘动速率",
        type: "number",
        defaultValue: 1,
        min: 0.2,
        max: 2.5,
        step: 0.1,
        unit: "x",
      },
      {
        key: "foldScale",
        label: "褶皱密度",
        type: "number",
        defaultValue: 3.2,
        min: 1.2,
        max: 6.5,
        step: 0.2,
      },
      {
        key: "mouseReact",
        label: "光标涟漪交互",
        type: "boolean",
        defaultValue: true,
      },
    ],
    defaultProps: {
      colorBase: "#111118",
      colorSilk: "#E2C7B5",
      speed: 1,
      foldScale: 3.2,
      mouseReact: true,
    },
    sourceCode: `import { SilkWaveShader } from "@/components/registry";

export function LuxuryHeroSilk() {
  return (
    <div className="relative h-[520px] w-full overflow-hidden rounded-3xl">
      <SilkWaveShader
        colorBase="#111118"
        colorSilk="#E2C7B5"
        speed={1}
        foldScale={3.2}
        mouseReact={true}
      />
    </div>
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中使用原生 WebGL1 全屏三角形片元着色器，通过多层域扭曲正弦函数构造丝绸高度场，并用有限差分（无需 fwidth/dFdx）求解法线、双光源高光与菲涅尔缎面光泽；低性能或禁用 WebGL 时降级为双层暖调径向渐变。",
  },
  {
    id: "chromatic-blob-shader",
    name: "ChromaticBlobShader",
    nameZh: "虹彩弥散光斑着色器",
    category: "webgl",
    categoryLabel: "WebGL 着色器",
    slotTarget: "stage",
    description:
      "Apple / Stripe 级柔光虹彩弥散流体光斑着色器，结合有机融球势场与径向 RGB 色散采样，呈现通透的珠光玻璃氛围背景。",
    tags: ["OGL", "GLSL", "虹彩光斑", "RGB 色散", "流体背景"],
    usesWebGL: true,
    params: [
      {
        key: "colorPrimary",
        label: "主虹彩色",
        type: "color",
        defaultValue: "#6366F1",
      },
      {
        key: "colorSecondary",
        label: "副洋红色",
        type: "color",
        defaultValue: "#EC4899",
      },
      {
        key: "colorAccent",
        label: "高光强调色",
        type: "color",
        defaultValue: "#38BDF8",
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
        key: "dispersion",
        label: "色散强度",
        type: "number",
        defaultValue: 0.55,
        min: 0.1,
        max: 1.2,
        step: 0.05,
      },
    ],
    defaultProps: {
      colorPrimary: "#6366F1",
      colorSecondary: "#EC4899",
      colorAccent: "#38BDF8",
      speed: 1,
      dispersion: 0.55,
    },
    sourceCode: `import { ChromaticBlobShader } from "@/components/registry";

export function IridescentBackdrop() {
  return (
    <div className="relative h-[500px] w-full overflow-hidden rounded-3xl">
      <ChromaticBlobShader
        colorPrimary="#6366F1"
        colorSecondary="#EC4899"
        colorAccent="#38BDF8"
        speed={1}
        dispersion={0.55}
      />
    </div>
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中使用 WebGL1 片元着色器计算 4 个漂浮融球（Metaball）势场，结合光标平滑引力与径向 R/G/B 通道微偏移实现色散光晕，并叠加微弱屏幕抖动噪点消除暗部色带；降级方案使用三层高模糊度 radial-gradient 光斑。",
  },
  {
    id: "scramble-decode-text",
    name: "ScrambleDecodeText",
    nameZh: "矩阵加密解码标题",
    category: "typography",
    categoryLabel: "中文排版与滚动",
    slotTarget: "headline",
    description:
      "面向中文与英数混排的赛博矩阵解码文字动效，基于 Intl.Segmenter 精准切分字素，逐字锁定真实文案并支持悬停/点击实时重播。",
    tags: ["Intl.Segmenter", "中文解码", "赛博字体", "微交互"],
    usesWebGL: false,
    params: [
      {
        key: "text",
        label: "解码文案",
        type: "string",
        defaultValue: "矩阵解码 · QUANTUM MOTION 2026",
      },
      {
        key: "speed",
        label: "解码速率",
        type: "number",
        defaultValue: 1,
        min: 0.3,
        max: 2.5,
        step: 0.1,
        unit: "x",
      },
      {
        key: "accentColor",
        label: "前沿高光色",
        type: "color",
        defaultValue: "#38BDF8",
      },
      {
        key: "triggerOnHover",
        label: "悬停重播",
        type: "boolean",
        defaultValue: true,
      },
    ],
    defaultProps: {
      text: "矩阵解码 · QUANTUM MOTION 2026",
      speed: 1,
      accentColor: "#38BDF8",
      triggerOnHover: true,
    },
    sourceCode: `import { ScrambleDecodeText } from "@/components/registry";

export function CyberHeadline() {
  return (
    <ScrambleDecodeText
      text="矩阵解码 · QUANTUM MOTION 2026"
      speed={1}
      accentColor="#38BDF8"
      triggerOnHover={true}
    />
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中使用 Intl.Segmenter('zh-CN', { granularity: 'grapheme' }) 切分中英混排字符串，通过 requestAnimationFrame 随缓动进度逐字锁定目标字符，未锁定前沿字符按中文/拉丁字符集分别随机跳变并高亮显示，组件销毁时清理 RAF。",
  },
  {
    id: "circular-text-orbit",
    name: "CircularTextOrbit",
    nameZh: "环形文字旋转印章",
    category: "typography",
    categoryLabel: "中文排版与滚动",
    slotTarget: "widget",
    description:
      "标志性环形 SVG 旋转印章徽章，针对中英混排自动均衡周长字距，悬停时基于角速度惯性丝滑反转或加速。",
    tags: ["SVG", "环形文字", "印章徽章", "悬停惯性"],
    usesWebGL: false,
    params: [
      {
        key: "text",
        label: "环形文案",
        type: "string",
        defaultValue: "动效实验室 · MOTION STUDIO · INTERACTIVE CRAFT · ",
      },
      {
        key: "radius",
        label: "轨道半径",
        type: "number",
        defaultValue: 96,
        min: 64,
        max: 140,
        step: 4,
        unit: "px",
      },
      {
        key: "speed",
        label: "旋转速率",
        type: "number",
        defaultValue: 1,
        min: 0.2,
        max: 3,
        step: 0.1,
        unit: "x",
      },
      {
        key: "reverseOnHover",
        label: "悬停反转方向",
        type: "boolean",
        defaultValue: true,
      },
      {
        key: "accentColor",
        label: "印章强调色",
        type: "color",
        defaultValue: "#F59E0B",
      },
    ],
    defaultProps: {
      text: "动效实验室 · MOTION STUDIO · INTERACTIVE CRAFT · ",
      radius: 96,
      speed: 1,
      reverseOnHover: true,
      accentColor: "#F59E0B",
    },
    sourceCode: `import { CircularTextOrbit } from "@/components/registry";

export function StudioStampBadge() {
  return (
    <CircularTextOrbit
      text="动效实验室 · MOTION STUDIO · INTERACTIVE CRAFT · "
      radius={96}
      speed={1}
      reverseOnHover={true}
      accentColor="#F59E0B"
    />
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中使用 SVG <path> 圆环配合 <textPath textLength> 让中英混排文字均匀环绕 360°，通过 requestAnimationFrame 持续更新旋转角度并在 mouseenter/mouseleave 时平滑插值角速度实现无跳变反转或加速。",
  },
  {
    id: "card-stack-deck",
    name: "CardStackDeck",
    nameZh: "立体拖拽卡片牌堆",
    category: "interaction",
    categoryLabel: "物理交互与容器",
    slotTarget: "gallery",
    description:
      "基于 Motion 弹簧物理与拖拽手势的 3D 层叠作品卡片堆，支持自由拖拽甩牌或点击切换 4 组精选视觉案例，实时呈现倾角与景深缩放。",
    tags: ["Motion", "拖拽手势", "卡片层叠", "弹簧物理"],
    usesWebGL: false,
    params: [
      {
        key: "cardOffset",
        label: "层叠垂直间距",
        type: "number",
        defaultValue: 14,
        min: 6,
        max: 28,
        step: 2,
        unit: "px",
      },
      {
        key: "scaleStep",
        label: "景深缩放步进",
        type: "number",
        defaultValue: 0.06,
        min: 0.02,
        max: 0.12,
        step: 0.01,
      },
      {
        key: "rotationFactor",
        label: "拖拽倾角幅度",
        type: "number",
        defaultValue: 16,
        min: 4,
        max: 30,
        step: 2,
        unit: "°",
      },
    ],
    defaultProps: {
      cardOffset: 14,
      scaleStep: 0.06,
      rotationFactor: 16,
    },
    sourceCode: `import { CardStackDeck } from "@/components/registry";

export function InteractiveCaseDeck() {
  return (
    <CardStackDeck
      cardOffset={14}
      scaleStep={0.06}
      rotationFactor={16}
    />
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中使用绝对定位卡片堆叠（按索引递减 scale 与递增 translateY），监听顶层卡片的 pointerdown/pointermove/pointerup 计算水平偏移与旋转倾角，超过阈值即触发飞出过渡并将首卡轮转至牌堆底部。",
  },
  {
    id: "curtain-reveal-image",
    name: "CurtainRevealImage",
    nameZh: "电影级幕布揭幕画幅",
    category: "interaction",
    categoryLabel: "物理交互与容器",
    slotTarget: "gallery",
    description:
      "电影级 clip-path 幕布揭幕与内部摄影画面反向缩放（Counter-Scale）组合动效，内置自底、自左、中轴展开与百叶窗 4 种导演级过场。",
    tags: ["Motion", "Clip-Path", "幕布揭幕", "反向缩放"],
    usesWebGL: false,
    params: [
      {
        key: "direction",
        label: "揭幕方向",
        type: "select",
        defaultValue: "bottom",
        options: [
          { label: "自底揭幕 (bottom)", value: "bottom" },
          { label: "自左推幕 (left)", value: "left" },
          { label: "中轴展开 (center)", value: "center" },
          { label: "百叶揭幕 (blinds)", value: "blinds" },
        ],
      },
      {
        key: "duration",
        label: "过场时长",
        type: "number",
        defaultValue: 1.1,
        min: 0.4,
        max: 2.4,
        step: 0.1,
        unit: "s",
      },
      {
        key: "curtainColor",
        label: "前导幕布色",
        type: "color",
        defaultValue: "#E2C7B5",
      },
      {
        key: "zoomScale",
        label: "画面反向初始缩放",
        type: "number",
        defaultValue: 1.22,
        min: 1.04,
        max: 1.45,
        step: 0.02,
        unit: "x",
      },
    ],
    defaultProps: {
      direction: "bottom",
      duration: 1.1,
      curtainColor: "#E2C7B5",
      zoomScale: 1.22,
    },
    sourceCode: `import { CurtainRevealImage } from "@/components/registry";

export function EditorialReveal() {
  return (
    <CurtainRevealImage
      direction="bottom"
      duration={1.1}
      curtainColor="#E2C7B5"
      zoomScale={1.22}
    />
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中使用 CSS clip-path: inset(...) 配合 cubic-bezier(0.76, 0, 0.24, 1) 实现画幅裁切揭幕，同时叠加一层纯色前导幕布（或 6 列交错 scaleY 百叶窗）并对内部 <img> 施加从 1.22 到 1.0 的反向缩放过渡。",
  },
  {
    id: "spatial-camera-3d",
    name: "SpatialCamera3DStage",
    nameZh: "空间镜头 3D 雕塑舞台",
    category: "webgl",
    categoryLabel: "WebGL 着色器",
    slotTarget: "stage",
    description:
      "pear.no / Igloo 级全画幅 Three.js 金属彩虹雕塑舞台，内置程序化三点影棚反射环境、环绕玻璃轨道环、景深体积雾与建筑十字准星 HUD，支持 scrollProgress 驱动三维镜头推拉环绕与鼠标视差。",
    tags: ["Three.js", "3D 雕塑", "滚动镜头", "体积雾", "Hero 舞台"],
    usesWebGL: true,
    params: [
      {
        key: "accentColor",
        label: "金属雕塑主色",
        type: "color",
        defaultValue: "#D4AF37",
        description: "控制中心环面结雕塑、反射补光与微尘的高光色调",
      },
      {
        key: "bgColor",
        label: "影棚体积雾底色",
        type: "color",
        defaultValue: "#0B2239",
        description: "控制空间背景与指数景深雾气色彩",
      },
      {
        key: "cameraProgress",
        label: "镜头轨推演进度",
        type: "number",
        defaultValue: 0.25,
        min: 0,
        max: 1,
        step: 0.02,
        description: "模拟滚动驱动的 3D 环绕方位角、推近景深与仰角变化",
      },
      {
        key: "speed",
        label: "悬浮自转速率",
        type: "number",
        defaultValue: 1,
        min: 0.2,
        max: 2.5,
        step: 0.1,
        unit: "x",
      },
      {
        key: "showHud",
        label: "显示建筑准星 HUD",
        type: "boolean",
        defaultValue: true,
      },
    ],
    defaultProps: {
      accentColor: "#D4AF37",
      bgColor: "#0B2239",
      cameraProgress: 0.25,
      speed: 1,
      showHud: true,
    },
    sourceCode: `import { SpatialCamera3DStage } from "@/components/registry";

export function SpatialHero() {
  return (
    <div className="relative h-[560px] w-full overflow-hidden rounded-3xl">
      <SpatialCamera3DStage
        accentColor="#D4AF37"
        bgColor="#0B2239"
        cameraProgress={0.25}
        speed={1}
        showHud={true}
      />
    </div>
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中通过 Three.js CDN 构建 TorusKnotGeometry 金属虹彩雕塑 + 2 道半透明玻璃 TorusGeometry 轨道环 + FogExp2 体积雾 + 三点影棚布光，监听页面滚动进度 scrollProgress（0..1）实时插值计算相机环绕方位角与推拉半径，并叠加四角 + 字建筑准星 HUD；不支持 WebGL 时降级为径向金属光晕圆环。",
  },
  {
    id: "interactive-globe-3d",
    name: "InteractiveGlobe3D",
    nameZh: "全球航线交互 3D 地球",
    category: "webgl",
    categoryLabel: "WebGL 着色器",
    slotTarget: "stage",
    description:
      "GitHub Globe 级可拖拽惯性三维点阵地球，内置斐波那契球面陆地密度分布、菲涅尔大气光环、上海/北京/深圳/东京/硅谷/伦敦六大枢纽脉冲节点与贝塞尔发光航线光束。",
    tags: ["Three.js", "3D 地球", "全球节点", "拖拽惯性", "航线动效"],
    usesWebGL: true,
    params: [
      {
        key: "accentColor",
        label: "球面点阵主色",
        type: "color",
        defaultValue: "#38BDF8",
      },
      {
        key: "arcColor",
        label: "航线光束色",
        type: "color",
        defaultValue: "#818CF8",
      },
      {
        key: "rotationSpeed",
        label: "自转角速度",
        type: "number",
        defaultValue: 0.45,
        min: 0,
        max: 2,
        step: 0.05,
        unit: "x",
      },
      {
        key: "pointDensity",
        label: "球面点阵密度",
        type: "number",
        defaultValue: 2200,
        min: 800,
        max: 4000,
        step: 200,
      },
    ],
    defaultProps: {
      accentColor: "#38BDF8",
      arcColor: "#818CF8",
      rotationSpeed: 0.45,
      pointDensity: 2200,
    },
    sourceCode: `import { InteractiveGlobe3D } from "@/components/registry";

export function GlobalNetworkStage() {
  return (
    <div className="relative h-[520px] w-full overflow-hidden rounded-3xl">
      <InteractiveGlobe3D
        accentColor="#38BDF8"
        arcColor="#818CF8"
        rotationSpeed={0.45}
        pointDensity={2200}
      />
    </div>
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中使用 Three.js 绘制斐波那契球面点云 + 菲涅尔边缘光球体，按经纬度映射上海/北京/深圳/东京/硅谷/伦敦 6 个枢纽脉冲点并用 QuadraticBezierCurve3 绘制跨洋飞线与移动光粒，绑定 pointerdown/pointermove 实现惯性拖拽旋转并限制 DPR <= 1.5。",
  },
  {
    id: "cinematic-preloader",
    name: "CinematicPreloader",
    nameZh: "影院级启幕过场帘幕",
    category: "typography",
    categoryLabel: "中文排版与滚动",
    slotTarget: "preloader",
    description:
      "grandecharte.co 级品牌开场帘幕系统，提供极简呼吸圆点、巨幅计数擦除与对称双开帘幕三种影院级过场编排，支持容器内预览与全屏首屏启幕模式。",
    tags: ["启幕过场", "Preloader", "帘幕动效", "品牌首屏", "Motion"],
    usesWebGL: false,
    params: [
      {
        key: "brandText",
        label: "启幕品牌标识",
        type: "string",
        defaultValue: "LUME · 启幕",
      },
      {
        key: "style",
        label: "帘幕编排风格",
        type: "select",
        defaultValue: "minimal-dot",
        options: [
          { label: "极简呼吸圆点 (minimal-dot)", value: "minimal-dot" },
          { label: "巨幅计数擦除 (counter-wipe)", value: "counter-wipe" },
          { label: "对称双开帘幕 (split-curtain)", value: "split-curtain" },
        ],
      },
      {
        key: "bgColor",
        label: "帘幕底色",
        type: "color",
        defaultValue: "#EAE7E1",
      },
      {
        key: "accentColor",
        label: "字标与进度色",
        type: "color",
        defaultValue: "#111113",
      },
    ],
    defaultProps: {
      brandText: "LUME · 启幕",
      style: "minimal-dot",
      bgColor: "#EAE7E1",
      accentColor: "#111113",
    },
    sourceCode: `import { CinematicPreloader } from "@/components/registry";

export function BrandOpening() {
  return (
    <CinematicPreloader
      brandText="LUME · 启幕"
      style="minimal-dot"
      bgColor="#EAE7E1"
      accentColor="#111113"
      contained={false}
    />
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中使用全屏 fixed 帘幕层搭配 requestAnimationFrame 缓动百分比计数器（00%→100%），加载完成后以 cubic-bezier(0.76, 0, 0.24, 1) 向上拉起或上下对开退场，并遵循 prefers-reduced-motion 缩短时长。",
  },
  {
    id: "infinite-drag-canvas",
    name: "InfiniteDragCanvas",
    nameZh: "无限拖拽 2.5D 策展画布",
    category: "interaction",
    categoryLabel: "物理交互与空间",
    slotTarget: "gallery",
    description:
      "Gufram / Deriva 级非线性 2.5D 自由拖拽与缩放策展画布，内置速度惯性滑行、分层景深视差、缩放与归中控件以及点击展品弹出灯箱精览。",
    tags: ["无限画布", "惯性拖拽", "2.5D 视差", "灯箱展厅", "策展"],
    usesWebGL: false,
    params: [
      {
        key: "zoom",
        label: "初始画布倍率",
        type: "number",
        defaultValue: 1,
        min: 0.7,
        max: 1.3,
        step: 0.05,
        unit: "x",
      },
      {
        key: "cardTilt",
        label: "开启 3D 空间倾角",
        type: "boolean",
        defaultValue: true,
      },
      {
        key: "accentColor",
        label: "策展高亮色",
        type: "color",
        defaultValue: "#F59E0B",
      },
    ],
    defaultProps: {
      zoom: 1,
      cardTilt: true,
      accentColor: "#F59E0B",
    },
    sourceCode: `import { InfiniteDragCanvas } from "@/components/registry";

export function SpatialExhibition() {
  return (
    <div className="h-[540px] w-full">
      <InfiniteDragCanvas
        zoom={1}
        cardTilt={true}
        accentColor="#F59E0B"
      />
    </div>
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中利用 Pointer Events 记录拖拽位移与释放初速度，在 requestAnimationFrame 中施加 0.91 阻尼惯性滑行；6 张策展卡片按各自 depth 系数乘以画布偏移量实现 2.5D 视差，点击距离 < 7px 时打开居中灯箱预览。",
  },
  {
    id: "scroll-explode-viewer",
    name: "ScrollExplodeViewer",
    nameZh: "五层硬件透视拆解舞台",
    category: "interaction",
    categoryLabel: "物理交互与空间",
    slotTarget: "gallery",
    description:
      "Apple AirPods Pro 级工业硬件五层等轴测 3D 透视拆解展示器，涵盖航空钛顶盖、磁悬浮音圈、声学导波环、零延迟空间芯片与碳纤底座，随展开进度平滑浮现工程引线标注。",
    tags: ["硬件拆解", "3D 透视", "工程标注", "滚动联动", "产品展示"],
    usesWebGL: false,
    params: [
      {
        key: "explodeProgress",
        label: "结构拆解进度",
        type: "number",
        defaultValue: 0.62,
        min: 0,
        max: 1,
        step: 0.02,
        description: "控制五层硬件沿中轴线展开的距离与工程引线显隐",
      },
      {
        key: "accentColor",
        label: "声学高光色",
        type: "color",
        defaultValue: "#F97316",
      },
      {
        key: "showCallouts",
        label: "显示工程引线标注",
        type: "boolean",
        defaultValue: true,
      },
    ],
    defaultProps: {
      explodeProgress: 0.62,
      accentColor: "#F97316",
      showCallouts: true,
    },
    sourceCode: `import { ScrollExplodeViewer } from "@/components/registry";

export function HardwareExplodeSection() {
  return (
    <ScrollExplodeViewer
      explodeProgress={0.62}
      accentColor="#F97316"
      showCallouts={true}
    />
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中使用 CSS perspective: 1200px 与 rotateX(58deg) rotateZ(-32deg) 堆叠 5 层金属/音圈/芯片/碳纤精密圆盘，由滚动进度或滑块驱动各层 translateY 间距与左右交替工程标注引线显隐。",
  },
  {
    id: "tactile-sound-pad",
    name: "TactileSoundPad",
    nameZh: "Web Audio 触觉微声效板",
    category: "interaction",
    categoryLabel: "物理交互与空间",
    slotTarget: "widget",
    description:
      "零外部音频文件的原生 Web Audio API 微交互声效合成板，实时合成机械微顿、玻璃悬停、空间气浪与和声共鸣四种触觉反馈，并附带 AnalyserNode 实时波形跳动视窗。",
    tags: ["Web Audio", "微声效", "触觉反馈", "波形可视化", "零依赖"],
    usesWebGL: false,
    params: [
      {
        key: "volume",
        label: "主合成音量",
        type: "number",
        defaultValue: 0.65,
        min: 0.1,
        max: 1,
        step: 0.05,
      },
      {
        key: "accentColor",
        label: "声波高光色",
        type: "color",
        defaultValue: "#38BDF8",
      },
    ],
    defaultProps: {
      volume: 0.65,
      accentColor: "#38BDF8",
    },
    sourceCode: `import { TactileSoundPad } from "@/components/registry";

export function MicroAudioLab() {
  return <TactileSoundPad volume={0.65} accentColor="#38BDF8" />;
}`,
    domesticPromptHint:
      "在单文件 HTML 中使用浏览器原生 AudioContext（首次用户交互时懒加载）合成短促高频三角波机械微顿、正弦双泛音玻璃悬停音、带通滤波白噪声空间气浪与 Cmaj7 和声钟鸣，并接入 AnalyserNode 驱动 28 柱实时声波条。",
  },
  {
    id: "fluted-glass-shader",
    name: "FlutedGlassShader",
    nameZh: "长虹玻璃光学折射着色器",
    category: "webgl",
    categoryLabel: "WebGL 着色器",
    slotTarget: "stage",
    description:
      "建筑级垂直长虹玻璃光学折射着色器，模拟柱面棱镜位移、细腻的 RGB 边缘色散与阻尼光标扫光，兼具深钴/流金高定视觉与 CSS 竖纹降级。",
    tags: ["OGL", "GLSL", "长虹玻璃", "光学折射", "色散"],
    usesWebGL: true,
    params: [
      {
        key: "colorA",
        label: "深邃底影色",
        type: "color",
        defaultValue: "#0A0D18",
        description: "控制玻璃背板暗部建筑阴影基调",
      },
      {
        key: "colorB",
        label: "折射主色调",
        type: "color",
        defaultValue: "#25468A",
        description: "控制长虹玻璃主体漫射与光幕层次",
      },
      {
        key: "accentColor",
        label: "扫光高光色",
        type: "color",
        defaultValue: "#E8C184",
        description: "控制光标追踪扫光与棱脊高光色泽",
      },
      {
        key: "ribCount",
        label: "竖棱密度",
        type: "number",
        defaultValue: 28,
        min: 10,
        max: 64,
        step: 2,
      },
      {
        key: "distortion",
        label: "折射畸变强度",
        type: "number",
        defaultValue: 0.45,
        min: 0.1,
        max: 1.0,
        step: 0.05,
      },
      {
        key: "speed",
        label: "光幕流动速率",
        type: "number",
        defaultValue: 0.6,
        min: 0.1,
        max: 2.0,
        step: 0.1,
        unit: "x",
      },
    ],
    defaultProps: {
      colorA: "#0A0D18",
      colorB: "#25468A",
      accentColor: "#E8C184",
      ribCount: 28,
      distortion: 0.45,
      speed: 0.6,
    },
    sourceCode: `import { FlutedGlassShader } from "@/components/registry";

export function ArchitecturalGlassHero() {
  return (
    <div className="relative h-[520px] w-full overflow-hidden rounded-3xl">
      <FlutedGlassShader
        colorA="#0A0D18"
        colorB="#25468A"
        accentColor="#E8C184"
        ribCount={28}
        distortion={0.45}
        speed={0.6}
      />
    </div>
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中使用原生 WebGL1 全屏三角形片元着色器，将 UV.x 按 ribCount 切分为柱面透镜相位，利用 sin/sqrt 计算柱面法线并对 R/G/B 通道施加微幅色散偏移采样底层流动光幕与光标扫光；不支持 WebGL 时降级为 CSS repeating-linear-gradient 竖纹叠加径向光晕。",
  },
  {
    id: "ascii-dither-shader",
    name: "AsciiDitherShader",
    nameZh: "像素半调点阵光场着色器",
    category: "webgl",
    categoryLabel: "WebGL 着色器",
    slotTarget: "stage",
    description:
      "WebGL1 安全实时 Bayer 有序抖动与半调点阵光场着色器，将流动的有机亮度场量化为锐利的圆点、十字与像素方块矩阵，并响应光标涟漪辉光。",
    tags: ["OGL", "GLSL", "Bayer 抖动", "半调点阵", "像素矩阵"],
    usesWebGL: true,
    params: [
      {
        key: "colorA",
        label: "点阵底色",
        type: "color",
        defaultValue: "#080B12",
      },
      {
        key: "colorB",
        label: "发光点阵色",
        type: "color",
        defaultValue: "#38BDF8",
      },
      {
        key: "cellSize",
        label: "单元像素尺寸",
        type: "number",
        defaultValue: 8,
        min: 4,
        max: 18,
        step: 1,
        unit: "px",
      },
      {
        key: "speed",
        label: "光场演进速率",
        type: "number",
        defaultValue: 0.7,
        min: 0.1,
        max: 2.2,
        step: 0.1,
        unit: "x",
      },
    ],
    defaultProps: {
      colorA: "#080B12",
      colorB: "#38BDF8",
      cellSize: 8,
      speed: 0.7,
    },
    sourceCode: `import { AsciiDitherShader } from "@/components/registry";

export function HalftoneMatrixBackdrop() {
  return (
    <div className="relative h-[500px] w-full overflow-hidden rounded-3xl">
      <AsciiDitherShader
        colorA="#080B12"
        colorB="#38BDF8"
        cellSize={8}
        speed={0.7}
      />
    </div>
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中使用 WebGL1 片元着色器按 cellSize 划分屏幕网格，在单元格中心采样多层正弦域扭曲亮度场与光标同心涟漪，用纯算术 4x4 Bayer 阈值函数量化并按亮度梯度切换圆点/十字/方块图元；降级方案使用 CSS radial-gradient 点阵平铺。",
  },
  {
    id: "mouse-trail-fluid-shader",
    name: "MouseTrailFluidShader",
    nameZh: "鼠标流体光带拖尾着色器",
    category: "webgl",
    categoryLabel: "WebGL 着色器",
    slotTarget: "stage",
    description:
      "高帧率惯性弹簧流体光带与色散拖尾画布，随指针速度动态展开三色叠加辉光丝带；光标静止时自动衔接利萨如有机巡航轨迹，确保首屏即刻灵动。",
    tags: ["Canvas 2D", "流体拖尾", "惯性光带", "色散辉光", "光标交互"],
    usesWebGL: false,
    params: [
      {
        key: "colorA",
        label: "主光带色 A",
        type: "color",
        defaultValue: "#38BDF8",
      },
      {
        key: "colorB",
        label: "谐波光带色 B",
        type: "color",
        defaultValue: "#818CF8",
      },
      {
        key: "colorC",
        label: "边缘色散色 C",
        type: "color",
        defaultValue: "#F472B6",
      },
      {
        key: "trailLength",
        label: "拖尾节点长度",
        type: "number",
        defaultValue: 26,
        min: 10,
        max: 54,
        step: 2,
      },
      {
        key: "glowIntensity",
        label: "辉光溢散强度",
        type: "number",
        defaultValue: 0.85,
        min: 0.3,
        max: 1.4,
        step: 0.05,
      },
    ],
    defaultProps: {
      colorA: "#38BDF8",
      colorB: "#818CF8",
      colorC: "#F472B6",
      trailLength: 26,
      glowIntensity: 0.85,
    },
    sourceCode: `import { MouseTrailFluidShader } from "@/components/registry";

export function InteractiveFluidRibbon() {
  return (
    <div className="relative h-[500px] w-full overflow-hidden rounded-3xl">
      <MouseTrailFluidShader
        colorA="#38BDF8"
        colorB="#818CF8"
        colorC="#F472B6"
        trailLength={26}
        glowIntensity={0.85}
      />
    </div>
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中使用全尺寸高分屏 Canvas 2D（DPR<=1.5），维护 26 个弹簧阻尼跟随节点，在光标静止超 1.4 秒时自动切换为利萨如曲线巡航；使用 globalCompositeOperation='lighter' 与二次贝塞尔曲线分层绘制三色色散光带及头部径向光晕。",
  },
  {
    id: "mesh-aurora-gradient",
    name: "MeshAuroraGradient",
    nameZh: "四色有机流体网格渐变",
    category: "webgl",
    categoryLabel: "WebGL 着色器",
    slotTarget: "stage",
    description:
      "丝绒级四色有机流体网格渐变着色器，融合三阶分形域扭曲、四极漂移高斯混色与细腻胶片颗粒，在桌面与移动端均保持丝滑流畅。",
    tags: ["OGL", "GLSL", "网格渐变", "胶片颗粒", "四色极光"],
    usesWebGL: true,
    params: [
      {
        key: "color1",
        label: "锚点色 1（深底）",
        type: "color",
        defaultValue: "#0F172A",
      },
      {
        key: "color2",
        label: "锚点色 2（钴蓝）",
        type: "color",
        defaultValue: "#2563EB",
      },
      {
        key: "color3",
        label: "锚点色 3（暮紫）",
        type: "color",
        defaultValue: "#9333EA",
      },
      {
        key: "color4",
        label: "锚点色 4（绯粉）",
        type: "color",
        defaultValue: "#F472B6",
      },
      {
        key: "speed",
        label: "漂移速率",
        type: "number",
        defaultValue: 0.45,
        min: 0.1,
        max: 1.8,
        step: 0.05,
        unit: "x",
      },
      {
        key: "grain",
        label: "胶片颗粒质感",
        type: "number",
        defaultValue: 0.06,
        min: 0,
        max: 0.18,
        step: 0.01,
      },
    ],
    defaultProps: {
      color1: "#0F172A",
      color2: "#2563EB",
      color3: "#9333EA",
      color4: "#F472B6",
      speed: 0.45,
      grain: 0.06,
    },
    sourceCode: `import { MeshAuroraGradient } from "@/components/registry";

export function SilkMeshBackdrop() {
  return (
    <div className="relative h-[520px] w-full overflow-hidden rounded-3xl">
      <MeshAuroraGradient
        color1="#0F172A"
        color2="#2563EB"
        color3="#9333EA"
        color4="#F472B6"
        speed={0.45}
        grain={0.06}
      />
    </div>
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中使用 WebGL1 片元着色器实现双层 FBM 域扭曲，将四个随时间漂移的色彩锚点按高斯径向权重平滑混合，并在输出前叠加微幅哈希胶片颗粒；低性能设备自动降级为四象限 CSS radial-gradient。",
  },
  {
    id: "kinetic-ticker-ribbon",
    name: "KineticTickerRibbon",
    nameZh: "速度响应双轨动效徽章带",
    category: "typography",
    categoryLabel: "中文排版与滚动",
    slotTarget: "gallery",
    description:
      "双轨反向巡航的动能排版与磨砂徽章带，支持悬停任意轨道平滑减速、滚轮冲量加速响应以及可切换的杂志感斜角舞台排布。",
    tags: ["双轨跑马灯", "动能徽章", "悬停减速", "中文排版", "画廊带"],
    usesWebGL: false,
    params: [
      {
        key: "items",
        label: "徽章关键词（· 分隔）",
        type: "string",
        defaultValue:
          "光学折射引擎 · 长虹玻璃质感 · 四色流体渐变 · 物理弹簧阻尼 · 中文动能排版 · 微交互声效 · 点阵半调光场 · 空间叙事节奏",
      },
      {
        key: "accentColor",
        label: "高亮强调色",
        type: "color",
        defaultValue: "#38BDF8",
      },
      {
        key: "speed",
        label: "基础巡航速度",
        type: "number",
        defaultValue: 28,
        min: 10,
        max: 80,
        step: 2,
      },
      {
        key: "tilted",
        label: "开启斜角排布",
        type: "boolean",
        defaultValue: true,
      },
    ],
    defaultProps: {
      items:
        "光学折射引擎 · 长虹玻璃质感 · 四色流体渐变 · 物理弹簧阻尼 · 中文动能排版 · 微交互声效 · 点阵半调光场 · 空间叙事节奏",
      accentColor: "#38BDF8",
      speed: 28,
      tilted: true,
    },
    sourceCode: `import { KineticTickerRibbon } from "@/components/registry";

export function MotionKeywordsRibbon() {
  return (
    <KineticTickerRibbon
      accentColor="#38BDF8"
      speed={28}
      tilted={true}
    />
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中构建上下两条无缝循环的胶囊徽章轨道，在 requestAnimationFrame 中分别向左/右平移并取模回绕；悬停轨道时使用指数阻尼将播放倍率平滑降至 0.2x，滚轮触发瞬时速度冲量后自然衰减，外层可选施加 -2deg 倾斜与两侧渐隐遮罩。",
  },
  {
    id: "liquid-metal-sphere-shader",
    name: "LiquidMetalSphereShader",
    nameZh: "液态金属熔球着色器",
    category: "webgl",
    categoryLabel: "WebGL 着色器",
    slotTarget: "stage",
    description:
      "基于 OGL WebGL1 光线步进（Raymarching）的液态铬银熔球势场着色器，支持多项式平滑融合、光标牵引液滴、棚拍镜面反射与菲涅尔薄膜虹彩边缘。",
    tags: ["OGL", "GLSL", "液态金属", "熔球", "镜面反射", "虹彩"],
    usesWebGL: true,
    params: [
      {
        key: "colorBase",
        label: "暗影棚拍底色",
        type: "color",
        defaultValue: "#07090F",
        description: "控制暗室展厅背景底色与阴影深邃度",
      },
      {
        key: "colorChrome",
        label: "液态铬银主色",
        type: "color",
        defaultValue: "#D8E3F2",
        description: "控制金属镜面漫射与顶部柔光箱高光色泽",
      },
      {
        key: "accentColor",
        label: "虹彩边缘强调色",
        type: "color",
        defaultValue: "#38BDF8",
        description: "控制轮廓菲涅尔薄膜虹彩与次级补光色调",
      },
      {
        key: "viscosity",
        label: "熔球融合黏度",
        type: "number",
        defaultValue: 0.55,
        min: 0.2,
        max: 0.95,
        step: 0.05,
      },
      {
        key: "iridescence",
        label: "薄膜虹彩强度",
        type: "number",
        defaultValue: 0.65,
        min: 0,
        max: 1.2,
        step: 0.05,
      },
      {
        key: "speed",
        label: "液滴巡航速率",
        type: "number",
        defaultValue: 0.85,
        min: 0.2,
        max: 2.2,
        step: 0.05,
        unit: "x",
      },
    ],
    defaultProps: {
      colorBase: "#07090F",
      colorChrome: "#D8E3F2",
      accentColor: "#38BDF8",
      viscosity: 0.55,
      iridescence: 0.65,
      speed: 0.85,
    },
    sourceCode: `import { LiquidMetalSphereShader } from "@/components/registry";

export function LiquidChromeHero() {
  return (
    <div className="relative h-[520px] w-full overflow-hidden rounded-3xl">
      <LiquidMetalSphereShader
        colorBase="#07090F"
        colorChrome="#D8E3F2"
        accentColor="#38BDF8"
        viscosity={0.55}
        iridescence={0.65}
        speed={0.85}
      />
    </div>
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中使用原生 WebGL1 全屏三角形片元着色器，通过 46 步定长光线步进与多项式 smin 融合 5 颗轨道液滴与 1 颗光标牵引液滴，采用四面体有限差分求解法线（无需 fwidth），结合程序化棚拍环境反射与菲涅尔余弦虹彩；降级方案为暗底高光径向渐变球体。",
  },
  {
    id: "hologram-grid-shader",
    name: "HologramGridShader",
    nameZh: "全息透视地形网",
    category: "webgl",
    categoryLabel: "WebGL 着色器",
    slotTarget: "stage",
    description:
      "建筑感三维起伏全息线框地形与地平线景深雾化着色器，采用距离比例解析抗锯齿（无 fwidth 依赖），支持光标隆起交互与脉冲扫描光波。",
    tags: ["OGL", "GLSL", "全息地形", "透视网格", "景深雾化"],
    usesWebGL: true,
    params: [
      {
        key: "colorBg",
        label: "深空底影色",
        type: "color",
        defaultValue: "#050814",
      },
      {
        key: "gridColor",
        label: "全息线框主色",
        type: "color",
        defaultValue: "#38BDF8",
      },
      {
        key: "accentColor",
        label: "地平线辉光色",
        type: "color",
        defaultValue: "#818CF8",
      },
      {
        key: "gridDensity",
        label: "网格密度",
        type: "number",
        defaultValue: 1.2,
        min: 0.5,
        max: 2.5,
        step: 0.1,
      },
      {
        key: "elevation",
        label: "地形起伏高度",
        type: "number",
        defaultValue: 0.75,
        min: 0.15,
        max: 1.6,
        step: 0.05,
      },
      {
        key: "speed",
        label: "前进巡航速率",
        type: "number",
        defaultValue: 0.7,
        min: 0.1,
        max: 2.2,
        step: 0.1,
        unit: "x",
      },
    ],
    defaultProps: {
      colorBg: "#050814",
      gridColor: "#38BDF8",
      accentColor: "#818CF8",
      gridDensity: 1.2,
      elevation: 0.75,
      speed: 0.7,
    },
    sourceCode: `import { HologramGridShader } from "@/components/registry";

export function ArchitecturalHorizonStage() {
  return (
    <div className="relative h-[520px] w-full overflow-hidden rounded-3xl">
      <HologramGridShader
        colorBg="#050814"
        gridColor="#38BDF8"
        accentColor="#818CF8"
        gridDensity={1.2}
        elevation={0.75}
        speed={0.7}
      />
    </div>
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中使用 WebGL1 片元着色器沿 Z 轴光线步进多层正弦谐波起伏地形，利用射线距离比例计算解析抗锯齿线宽（禁用 fwidth）绘制主次经纬线、等高线与扫描脉冲波，并叠加指数景深雾与地平线辉光；降级方案使用 CSS 透视网格与地平线渐变。",
  },
  {
    id: "caustic-water-shader",
    name: "CausticWaterShader",
    nameZh: "水波焦散折射光影",
    category: "webgl",
    categoryLabel: "WebGL 着色器",
    slotTarget: "stage",
    description:
      "双层景深视差光学水波焦散着色器，在深邃水体背景中实时演进清澈的折射光丝与微幅 RGB 色散，指针划过可激荡同心水纹与辉光。",
    tags: ["OGL", "GLSL", "水波焦散", "折射光影", "水面涟漪"],
    usesWebGL: true,
    params: [
      {
        key: "colorDeep",
        label: "深水基底色",
        type: "color",
        defaultValue: "#04101E",
      },
      {
        key: "colorShallow",
        label: "浅水漫射色",
        type: "color",
        defaultValue: "#0B3B5C",
      },
      {
        key: "causticColor",
        label: "焦散光网色",
        type: "color",
        defaultValue: "#67E8F9",
      },
      {
        key: "scale",
        label: "焦散网格尺度",
        type: "number",
        defaultValue: 3.2,
        min: 1.5,
        max: 6.0,
        step: 0.1,
      },
      {
        key: "intensity",
        label: "光丝折射亮度",
        type: "number",
        defaultValue: 0.85,
        min: 0.3,
        max: 1.4,
        step: 0.05,
      },
      {
        key: "speed",
        label: "水波流动速率",
        type: "number",
        defaultValue: 0.75,
        min: 0.1,
        max: 2.0,
        step: 0.05,
        unit: "x",
      },
    ],
    defaultProps: {
      colorDeep: "#04101E",
      colorShallow: "#0B3B5C",
      causticColor: "#67E8F9",
      scale: 3.2,
      intensity: 0.85,
      speed: 0.75,
    },
    sourceCode: `import { CausticWaterShader } from "@/components/registry";

export function UnderwaterCausticsStage() {
  return (
    <div className="relative h-[520px] w-full overflow-hidden rounded-3xl">
      <CausticWaterShader
        colorDeep="#04101E"
        colorShallow="#0B3B5C"
        causticColor="#67E8F9"
        scale={3.2}
        intensity={0.85}
        speed={0.75}
      />
    </div>
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中使用 WebGL1 片元着色器执行 5 轮定长三角波干涉迭代生成锐利焦散光网，分别对表层（含微幅 RGB 色散）与深层视差焦散叠加混合，并在光标附近施加径向水波位移与高光；降级方案使用深海径向多层柔光渐变。",
  },
  {
    id: "elastic-wave-text",
    name: "ElasticWaveText",
    nameZh: "物理弹性波浪字",
    category: "typography",
    categoryLabel: "中文排版与滚动",
    slotTarget: "headline",
    description:
      "基于实时弹簧阻尼物理积分器的逐字弹性波浪标题，指针靠近时按余弦高斯场平滑托举、缩放并微倾中英文字符，点击可释放横贯全句的物理弹性脉冲。",
    tags: ["中文排版", "弹簧物理", "波浪字效", "光标交互"],
    usesWebGL: false,
    params: [
      {
        key: "text",
        label: "标题文案",
        type: "string",
        defaultValue: "物理弹性波浪 · ELASTIC WAVE",
      },
      {
        key: "accentColor",
        label: "波峰微光色",
        type: "color",
        defaultValue: "#38BDF8",
      },
      {
        key: "amplitude",
        label: "波峰弹跳振幅",
        type: "number",
        defaultValue: 28,
        min: 10,
        max: 52,
        step: 2,
        unit: "px",
      },
      {
        key: "radius",
        label: "指针感应半径",
        type: "number",
        defaultValue: 140,
        min: 60,
        max: 260,
        step: 10,
        unit: "px",
      },
    ],
    defaultProps: {
      text: "物理弹性波浪 · ELASTIC WAVE",
      accentColor: "#38BDF8",
      amplitude: 28,
      radius: 140,
    },
    sourceCode: `import { ElasticWaveText } from "@/components/registry";

export function InteractiveWaveHeading() {
  return (
    <ElasticWaveText
      text="物理弹性波浪 · ELASTIC WAVE"
      accentColor="#38BDF8"
      amplitude={28}
      radius={140}
    />
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中使用 Intl.Segmenter('zh-CN', { granularity: 'grapheme' }) 切分中英文字符，在 requestAnimationFrame 中为每个字符维护弹簧阻尼状态（y/vy、scale、rotate），按光标距离余弦场计算目标托举高度并直接写入 transform 与荧光色。",
  },
  {
    id: "glitch-split-headline",
    name: "GlitchSplitHeadline",
    nameZh: "光学色差撕裂标题",
    category: "typography",
    categoryLabel: "中文排版与滚动",
    slotTarget: "headline",
    description:
      "展厅级克制 RGB 棱镜色差撕裂与水平扫光切片标题，在入场、悬停或点击时触发阻尼收敛的光学错位重聚，悬停移动还可实时微调棱镜色散。",
    tags: ["光学色差", "RGB 棱镜", "切片揭示", "标题动效"],
    usesWebGL: false,
    params: [
      {
        key: "text",
        label: "标题文案",
        type: "string",
        defaultValue: "光学色差 · PRISM SPLIT",
      },
      {
        key: "accentColor",
        label: "主色散通道色",
        type: "color",
        defaultValue: "#38BDF8",
      },
      {
        key: "intensity",
        label: "色差撕裂强度",
        type: "number",
        defaultValue: 0.75,
        min: 0.2,
        max: 1.5,
        step: 0.05,
        unit: "x",
      },
      {
        key: "triggerOnHover",
        label: "悬停触发重播",
        type: "boolean",
        defaultValue: true,
      },
    ],
    defaultProps: {
      text: "光学色差 · PRISM SPLIT",
      accentColor: "#38BDF8",
      intensity: 0.75,
      triggerOnHover: true,
    },
    sourceCode: `import { GlitchSplitHeadline } from "@/components/registry";

export function PrismHeroTitle() {
  return (
    <GlitchSplitHeadline
      text="光学色差 · PRISM SPLIT"
      accentColor="#38BDF8"
      intensity={0.75}
      triggerOnHover={true}
    />
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中叠加主文字层、青色/绯红 mix-blend-mode:screen 色散副层与带 clip-path:inset(...) 的水平扫光切片层；触发时在 560ms 内按指数衰减振荡位错并同步自上而下扫过 1px 棱镜光线。",
  },
  {
    id: "number-counter-odometer",
    name: "NumberCounterOdometer",
    nameZh: "机械翻牌数字滚轮",
    category: "typography",
    categoryLabel: "中文排版与滚动",
    slotTarget: "headline",
    description:
      "精密机械表盘质感的纵向数字滚轮计数器，每位数字在独立深色玻璃槽内错峰多圈滚动落位，支持千分位、自定义前后缀、一键重播与实时里程碑累加。",
    tags: ["数字滚轮", "KPI 指标", "机械计数", "里程碑"],
    usesWebGL: false,
    params: [
      {
        key: "value",
        label: "目标数值",
        type: "number",
        defaultValue: 12840,
        min: 0,
        max: 999999,
        step: 10,
      },
      {
        key: "prefix",
        label: "前缀符号",
        type: "string",
        defaultValue: "¥",
      },
      {
        key: "suffix",
        label: "后缀单位",
        type: "string",
        defaultValue: "+",
      },
      {
        key: "accentColor",
        label: "高光强调色",
        type: "color",
        defaultValue: "#38BDF8",
      },
      {
        key: "duration",
        label: "落位时长",
        type: "number",
        defaultValue: 1.35,
        min: 0.5,
        max: 2.8,
        step: 0.05,
        unit: "s",
      },
    ],
    defaultProps: {
      value: 12840,
      prefix: "¥",
      suffix: "+",
      accentColor: "#38BDF8",
      duration: 1.35,
    },
    sourceCode: `import { NumberCounterOdometer } from "@/components/registry";

export function MilestoneCounter() {
  return (
    <NumberCounterOdometer
      value={12840}
      prefix="¥"
      suffix="+"
      accentColor="#38BDF8"
      duration={1.35}
    />
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中将目标数字格式化为带千分位字符数组，为每个数字位创建 overflow:hidden 的深色机械槽并内置重复 0-9 的纵向数字带，使用 cubic-bezier(0.16, 1, 0.3, 1) 与逐位递进延迟驱动 translateY 滚轮落位。",
  },
  {
    id: "before-after-lens-reveal",
    name: "BeforeAfterLensReveal",
    nameZh: "光学拉帘对比画框",
    category: "interaction",
    categoryLabel: "物理交互与容器",
    slotTarget: "gallery",
    description:
      "带弹簧惯性阻尼与发光棱镜分割光束的影像前后对比画框，支持指针拖拽、键盘方向键微调及可选悬停跟随模式，直观呈现原始灰片与精调成片差异。",
    tags: ["Motion", "前后对比", "光学拉帘", "影像调色", "画框"],
    usesWebGL: false,
    params: [
      {
        key: "initialPosition",
        label: "初始分割位置",
        type: "number",
        defaultValue: 50,
        min: 10,
        max: 90,
        step: 1,
        unit: "%",
      },
      {
        key: "beforeLabel",
        label: "左侧对比标签",
        type: "string",
        defaultValue: "RAW · 原始影像",
      },
      {
        key: "afterLabel",
        label: "右侧对比标签",
        type: "string",
        defaultValue: "OPTICAL · 精调成片",
      },
      {
        key: "accentColor",
        label: "棱镜分割光束色",
        type: "color",
        defaultValue: "#38BDF8",
      },
      {
        key: "followHover",
        label: "悬停自动跟随",
        type: "boolean",
        defaultValue: false,
      },
    ],
    defaultProps: {
      initialPosition: 50,
      beforeLabel: "RAW · 原始影像",
      afterLabel: "OPTICAL · 精调成片",
      accentColor: "#38BDF8",
      followHover: false,
    },
    sourceCode: `import { BeforeAfterLensReveal } from "@/components/registry";

export function GradingComparisonFrame() {
  return (
    <BeforeAfterLensReveal
      initialPosition={50}
      beforeLabel="RAW · 原始影像"
      afterLabel="OPTICAL · 精调成片"
      accentColor="#38BDF8"
      followHover={false}
    />
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中叠放前后两层等宽 16:10 影像容器，通过 clip-path: inset(0 calc(100% - var(--pos)) 0 0) 与指针拖拽/惯性阻尼实时裁剪前层，并在分割位置渲染 2px 发光棱镜竖线与悬浮光学旋钮。",
  },
  {
    id: "magnetic-orbit-menu",
    name: "MagneticOrbitMenu",
    nameZh: "星轨磁吸悬浮菜单",
    category: "interaction",
    categoryLabel: "物理交互与容器",
    slotTarget: "button",
    description:
      "径向展开的星轨交互菜单环，每个轨道节点内置独立弹簧磁吸力场与指向性发光射线，点击切换激活胶囊遥测并支持中心核心一键展收。",
    tags: ["Motion", "星轨菜单", "磁吸物理", "径向导航", "微交互"],
    usesWebGL: false,
    params: [
      {
        key: "orbitRadius",
        label: "星轨展开半径",
        type: "number",
        defaultValue: 118,
        min: 84,
        max: 156,
        step: 4,
        unit: "px",
      },
      {
        key: "magnetStrength",
        label: "节点磁吸系数",
        type: "number",
        defaultValue: 0.38,
        min: 0.1,
        max: 0.75,
        step: 0.02,
      },
      {
        key: "accentColor",
        label: "星轨激活光色",
        type: "color",
        defaultValue: "#38BDF8",
      },
      {
        key: "defaultOpen",
        label: "默认展开星轨",
        type: "boolean",
        defaultValue: true,
      },
    ],
    defaultProps: {
      orbitRadius: 118,
      magnetStrength: 0.38,
      accentColor: "#38BDF8",
      defaultOpen: true,
    },
    sourceCode: `import { MagneticOrbitMenu } from "@/components/registry";

export function RadialActionMenu() {
  return (
    <MagneticOrbitMenu
      orbitRadius={118}
      magnetStrength={0.38}
      accentColor="#38BDF8"
      defaultOpen={true}
    />
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中以中心圆形玻璃按钮为原点，按三角函数等距排列 6 个径向轨道节点并配合缓慢旋转的虚线罗盘外环；每个节点监听 pointermove 施加弹簧磁吸偏移，选中时同步旋转中心指向射线与激活光环。",
  },
  {
    id: "ripple-surface-card",
    name: "RippleSurfaceCard",
    nameZh: "液态涟漪触感卡片",
    category: "interaction",
    categoryLabel: "物理交互与容器",
    slotTarget: "gallery",
    description:
      "融合 3D 镜面倾斜回弹与高分屏 Canvas 实时多层同心水波的暗色玻璃卡片，点击或划过面板即可从触点向外激荡光学焦散涟漪与聚光流边。",
    tags: ["Motion", "Canvas 2D", "同心涟漪", "3D 倾斜", "暗色玻璃"],
    usesWebGL: false,
    params: [
      {
        key: "title",
        label: "卡片标题",
        type: "string",
        defaultValue: "液态涟漪触感表面",
      },
      {
        key: "subtitle",
        label: "卡片描述",
        type: "string",
        defaultValue:
          "点击或划过暗色玻璃面板，实时激荡多层同心光学水波与 3D 镜面倾角反馈。",
      },
      {
        key: "accentColor",
        label: "涟漪辉光色",
        type: "color",
        defaultValue: "#38BDF8",
      },
      {
        key: "rippleSpeed",
        label: "水波扩散速率",
        type: "number",
        defaultValue: 1.0,
        min: 0.4,
        max: 2.2,
        step: 0.1,
        unit: "x",
      },
      {
        key: "tiltMax",
        label: "3D 最大倾角",
        type: "number",
        defaultValue: 10,
        min: 0,
        max: 20,
        step: 1,
        unit: "°",
      },
      {
        key: "hoverRipples",
        label: "悬停微涟漪",
        type: "boolean",
        defaultValue: true,
      },
    ],
    defaultProps: {
      title: "液态涟漪触感表面",
      subtitle:
        "点击或划过暗色玻璃面板，实时激荡多层同心光学水波与 3D 镜面倾角反馈。",
      accentColor: "#38BDF8",
      rippleSpeed: 1.0,
      tiltMax: 10,
      hoverRipples: true,
    },
    sourceCode: `import { RippleSurfaceCard } from "@/components/registry";

export function TactileRippleShowcase() {
  return (
    <RippleSurfaceCard
      title="液态涟漪触感表面"
      subtitle="点击或划过暗色玻璃面板，实时激荡多层同心光学水波与 3D 镜面倾角反馈。"
      accentColor="#38BDF8"
      rippleSpeed={1.0}
      tiltMax={10}
      hoverRipples={true}
    />
  );
}`,
    domesticPromptHint:
      "在单文件 HTML 中于深色玻璃卡片内嵌全尺寸 Canvas 2D（DPR<=1.5），在点击或节流悬停时生成包含 2-3 层同心谐波环的涟漪对象并在 requestAnimationFrame 中径向扩散衰减，同时结合 perspective(1100px) 3D 倾角与光标聚光边框。",
  },
];

export function getMotionComponentById(
  id: string
): MotionComponentMeta | undefined {
  return MOTION_COMPONENTS.find((item) => item.id === id);
}
