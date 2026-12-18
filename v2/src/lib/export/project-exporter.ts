import JSZip from "jszip";
import type { TemplateConfig, TemplateId } from "../motion/types";

function slugifyProjectName(brandName: string, templateId: TemplateId): string {
  const ascii = brandName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return ascii ? `motion-studio-${ascii}` : `motion-studio-${templateId}`;
}

function buildPackageJson(templateId: TemplateId, config: TemplateConfig): string {
  const pkg = {
    name: slugifyProjectName(config.brandName, templateId),
    private: true,
    version: "1.0.0",
    type: "module",
    scripts: {
      dev: "vite",
      build: "tsc && vite build",
      preview: "vite preview",
    },
    dependencies: {
      "@gsap/react": "^2.1.2",
      gsap: "^3.12.5",
      lenis: "^1.1.14",
      "lucide-react": "^0.469.0",
      react: "^19.0.0",
      "react-dom": "^19.0.0",
    },
    devDependencies: {
      "@types/react": "^19.0.0",
      "@types/react-dom": "^19.0.0",
      "@vitejs/plugin-react": "^4.3.4",
      autoprefixer: "^10.4.20",
      postcss: "^8.4.49",
      tailwindcss: "^3.4.17",
      typescript: "^5.7.2",
      vite: "^6.0.3",
    },
  };
  return JSON.stringify(pkg, null, 2) + "\n";
}

function buildIndexHtml(config: TemplateConfig): string {
  const safeTitle = String(config.brandName || "Motion Studio")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${safeTitle}</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`;
}

function buildViteConfig(): string {
  return `import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
});
`;
}

function buildTsConfig(): string {
  return (
    JSON.stringify(
      {
        compilerOptions: {
          target: "ES2022",
          useDefineForClassFields: true,
          lib: ["ES2022", "DOM", "DOM.Iterable"],
          module: "ESNext",
          skipLibCheck: true,
          moduleResolution: "bundler",
          allowImportingTsExtensions: true,
          isolatedModules: true,
          moduleDetection: "force",
          noEmit: true,
          jsx: "react-jsx",
          strict: true,
        },
        include: ["src"],
      },
      null,
      2
    ) + "\n"
  );
}

function buildPostcssConfig(): string {
  return `export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
`;
}

function buildTailwindConfig(): string {
  return `/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {},
  },
  plugins: [],
};
`;
}

function buildIndexCss(templateId: TemplateId, config: TemplateConfig): string {
  const isAgency = templateId === "agency";
  return `@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  --brand-accent: ${config.accentColor};
}

html,
body {
  margin: 0;
  padding: 0;
  overflow-x: clip;
  background-color: ${isAgency ? "#F4F2ED" : "#090A0F"};
  color: ${isAgency ? "#111113" : "#F1F5F9"};
  font-family: "PingFang SC", "HarmonyOS Sans SC", "MiSans", "Hiragino Sans GB",
    "Microsoft YaHei", system-ui, -apple-system, sans-serif;
  -webkit-font-smoothing: antialiased;
}
`;
}

function buildMainTsx(): string {
  return `import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
`;
}

function buildAppTsx(templateId: TemplateId, config: TemplateConfig): string {
  const serializedConfig = JSON.stringify(config, null, 2);

  if (templateId === "agency") {
    return `import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const CONFIG = ${serializedConfig} as const;

const SERVICES = [
  { num: "01", title: "品牌数字旗舰", desc: "建筑感中英双语排版系统与高转化叙事结构，塑造博物馆级品牌官网。" },
  { num: "02", title: "WebGL 空间体验", desc: "定制 GLSL 着色器光影与轻量 3D 实时场景，移动端自动 DPR 降级保护。" },
  { num: "03", title: "交互设计系统", desc: "统一动效物理曲线与组件状态规范，让数字产品长期保持高级手感。" },
  { num: "04", title: "动效电影指导", desc: "融合 Lenis 惯性滚动与 GSAP 时间轴编排，呈现网页电影级发布体验。" },
];

const CASES = [
  { idx: "01 / 04", title: "岚境建筑美术馆 · 数字空间旗舰", tag: "品牌网站 / WebGL" },
  { idx: "02 / 04", title: "声澜工业声学 · 沉浸式产品发布", tag: "GLSL 着色器 / 滚动叙事" },
  { idx: "03 / 04", title: "素物当代器物 · 线上策展杂志", tag: "中英混排 / 策展体验" },
  { idx: "04 / 04", title: "星轨概念出行 · 品牌数字中枢", tag: "数字旗舰 / 动效内核" },
];

function segmentChinese(text: string): string[] {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const seg = new Intl.Segmenter("zh-CN", { granularity: "word" });
    return Array.from(seg.segment(text), (s) => s.segment);
  }
  return Array.from(text);
}

export default function App() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [openAcc, setOpenAcc] = useState<number>(0);
  const enabled = (key: string) =>
    (CONFIG.enabledSections as Record<string, boolean>)[key] !== false;
  const speed = Math.max(0.25, Math.min(3, CONFIG.motionSpeed || 1));

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  useGSAP(
    () => {
      gsap.from(".hero-word", {
        yPercent: 110,
        opacity: 0,
        duration: 0.85 / speed,
        stagger: 0.045 / speed,
        ease: "power3.out",
      });
    },
    { scope: rootRef }
  );

  const words = segmentChinese(CONFIG.heroTitle);

  return (
    <div ref={rootRef} className="min-h-screen bg-[#F4F2ED] text-[#111113]">
      <header className="fixed inset-x-0 top-0 z-40 flex items-center justify-between border-b border-black/10 bg-[#F4F2ED]/80 px-6 py-4 backdrop-blur-md md:px-12">
        <div className="flex items-center gap-2.5 text-sm font-bold tracking-wider">
          <span
            className="inline-block h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: CONFIG.accentColor }}
          />
          {CONFIG.brandName}
        </div>
        <nav className="hidden gap-7 text-xs text-neutral-600 md:flex">
          {enabled("manifesto") && <a href="#manifesto">宣言</a>}
          {enabled("gallery") && <a href="#gallery">作品集</a>}
          {enabled("services") && <a href="#services">服务</a>}
          {enabled("cta") && <a href="#cta">联系我们</a>}
        </nav>
      </header>

      {enabled("hero") && (
        <section className="relative flex min-h-screen flex-col justify-between px-6 pb-16 pt-28 md:px-12">
          <div className="flex flex-wrap justify-between gap-2 border-b border-black/15 pb-4 text-xs tracking-[0.16em] text-neutral-500">
            <span>DIGITAL CRAFT &amp; MOTION DIRECTION</span>
            <span>SHANGHAI · BEIJING · TOKYO</span>
          </div>
          <div className="my-auto py-12">
            <h1 className="max-w-5xl text-4xl font-bold leading-[1.08] tracking-tight md:text-7xl">
              {words.map((w, i) => (
                <span key={i} className="inline-block overflow-hidden align-bottom">
                  <span className="hero-word inline-block">{w}</span>
                </span>
              ))}
            </h1>
            <div className="mt-10 flex flex-wrap items-end justify-between gap-6">
              <p className="max-w-xl text-base leading-relaxed text-neutral-700 md:text-lg">
                {CONFIG.heroSubtitle}
              </p>
              <a
                href="#cta"
                className="inline-flex items-center gap-3 rounded-full px-7 py-4 text-sm font-semibold text-white transition hover:opacity-90"
                style={{ backgroundColor: CONFIG.accentColor }}
              >
                {CONFIG.ctaText} ↗
              </a>
            </div>
          </div>
        </section>
      )}

      {enabled("manifesto") && (
        <section id="manifesto" className="bg-[#0B0B0D] px-6 py-28 text-[#F4F2ED] md:px-12">
          <div className="mx-auto max-w-6xl">
            <p className="mb-6 text-xs tracking-[0.18em] text-neutral-400">
              01 / STUDIO MANIFESTO
            </p>
            <p className="text-2xl font-semibold leading-snug md:text-5xl">
              我们拒绝千篇一律的模板堆砌。每一像素的留白、每一次滚动的阻尼、每一帧光影的呼吸，都应成为品牌不可复制的空间记忆。
            </p>
          </div>
        </section>
      )}

      {enabled("gallery") && (
        <section id="gallery" className="px-6 py-24 md:px-12">
          <div className="mx-auto max-w-6xl">
            <p className="mb-3 text-xs tracking-[0.18em] text-neutral-500">
              02 / SELECTED WORKS
            </p>
            <h2 className="mb-10 text-3xl font-bold md:text-5xl">精选旗舰作品</h2>
            <div className="grid gap-8 md:grid-cols-2">
              {CASES.map((item) => (
                <article
                  key={item.idx}
                  className="group overflow-hidden rounded-2xl border border-black/15 bg-white/60 p-6 transition hover:-translate-y-1"
                >
                  <div
                    className="mb-5 flex aspect-[4/3] items-end rounded-xl p-6 text-white"
                    style={{
                      background: \`linear-gradient(135deg, #141416 0%, #262321 65%, \${CONFIG.accentColor} 100%)\`,
                    }}
                  >
                    <span className="text-xs tracking-[0.2em] opacity-80">{item.idx}</span>
                  </div>
                  <h3 className="text-xl font-semibold">{item.title}</h3>
                  <p className="mt-1 text-sm text-neutral-500">{item.tag}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {enabled("services") && (
        <section id="services" className="border-t border-black/15 px-6 py-24 md:px-12">
          <div className="mx-auto max-w-6xl">
            <p className="mb-3 text-xs tracking-[0.18em] text-neutral-500">
              03 / CAPABILITIES
            </p>
            <h2 className="mb-10 text-3xl font-bold md:text-5xl">核心服务维度</h2>
            <div className="divide-y divide-black/15 border-y border-black/15">
              {SERVICES.map((srv, idx) => {
                const isOpen = openAcc === idx;
                return (
                  <div key={srv.num}>
                    <button
                      type="button"
                      onClick={() => setOpenAcc(isOpen ? -1 : idx)}
                      className="flex w-full items-center justify-between py-6 text-left"
                    >
                      <div className="flex items-center gap-6">
                        <span className="text-xs text-neutral-500">{srv.num}</span>
                        <span className="text-xl font-semibold md:text-2xl">{srv.title}</span>
                      </div>
                      <span className="text-2xl">{isOpen ? "−" : "+"}</span>
                    </button>
                    {isOpen && (
                      <p className="pb-6 pl-10 text-sm leading-relaxed text-neutral-600 md:max-w-2xl">
                        {srv.desc}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {enabled("cta") && (
        <section id="cta" className="bg-[#0B0B0D] px-6 py-28 text-[#F4F2ED] md:px-12">
          <div className="mx-auto max-w-6xl">
            <h2 className="mb-8 max-w-3xl text-3xl font-bold leading-tight md:text-6xl">
              准备好共同创作下一件令人过目不忘的数字作品了吗？
            </h2>
            <button
              type="button"
              className="rounded-full px-9 py-4 text-base font-semibold text-white"
              style={{ backgroundColor: CONFIG.accentColor }}
            >
              {CONFIG.ctaText} ↗
            </button>
            <footer className="mt-20 flex flex-wrap justify-between gap-4 border-t border-white/15 pt-6 text-xs text-neutral-400">
              <span>© {new Date().getFullYear()} {CONFIG.brandName}</span>
              <span>Exported from Motion Studio V2</span>
            </footer>
          </div>
        </section>
      )}
    </div>
  );
}
`;
  }

  return `import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const CONFIG = ${serializedConfig} as const;

const WORKFLOW_STEPS = [
  {
    num: "01",
    name: "信号采集",
    desc: "实时聚合代码提交、边缘延迟告警与客户反馈。",
    items: [
      { id: "SIG-204", title: "华东边缘节点 P99 延迟波动预警", status: "active" as const },
      { id: "SIG-205", title: "PR #842 动效引擎核心合并", status: "done" as const },
      { id: "SIG-206", title: "移动端惯性滚动参数调优", status: "active" as const },
    ],
  },
  {
    num: "02",
    name: "智能编排",
    desc: "自动归类优先级、触发安全审计与回归校验。",
    items: [
      { id: "ORC-112", title: "自动分配 WebGL 性能回归测试", status: "active" as const },
      { id: "ORC-113", title: "构建产物与许可证合规校验", status: "done" as const },
    ],
  },
  {
    num: "03",
    name: "极速交付",
    desc: "一键金丝雀灰度切流与异常毫秒级回滚。",
    items: [
      { id: "REL-088", title: "v2.4.0 金丝雀灰度发布 25%", status: "active" as const },
      { id: "REL-089", title: "同步静态资产至国内加速节点", status: "done" as const },
    ],
  },
];

function segmentChinese(text: string): string[] {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const seg = new Intl.Segmenter("zh-CN", { granularity: "word" });
    return Array.from(seg.segment(text), (s) => s.segment);
  }
  return Array.from(text);
}

export default function App() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [yearly, setYearly] = useState(false);
  const enabled = (key: string) =>
    (CONFIG.enabledSections as Record<string, boolean>)[key] !== false;
  const speed = Math.max(0.25, Math.min(3, CONFIG.motionSpeed || 1));

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  useGSAP(
    () => {
      gsap.from(".hero-word", {
        yPercent: 110,
        opacity: 0,
        duration: 0.8 / speed,
        stagger: 0.04 / speed,
        ease: "power3.out",
      });
    },
    { scope: rootRef }
  );

  const words = segmentChinese(CONFIG.heroTitle);
  const currentStep = WORKFLOW_STEPS[stepIdx];

  return (
    <div ref={rootRef} className="min-h-screen bg-[#090A0F] text-[#F1F5F9]">
      <header className="fixed inset-x-0 top-0 z-40 flex items-center justify-between border-b border-white/10 bg-[#090A0F]/80 px-6 py-4 backdrop-blur-md md:px-12">
        <div className="flex items-center gap-2.5 text-sm font-bold tracking-wider">
          <span
            className="inline-block h-2.5 w-2.5 rounded-sm"
            style={{ backgroundColor: CONFIG.accentColor }}
          />
          {CONFIG.brandName}
        </div>
        <nav className="hidden gap-6 text-xs text-slate-400 md:flex">
          {enabled("workflow") && <a href="#workflow">工作流</a>}
          {enabled("bento") && <a href="#bento">架构特性</a>}
          {enabled("pricing") && <a href="#pricing">定价</a>}
          {enabled("cta") && <a href="#cta">开始使用</a>}
        </nav>
      </header>

      {enabled("hero") && (
        <section className="px-6 pb-20 pt-36 text-center md:px-12">
          <div className="mx-auto max-w-4xl">
            <h1 className="text-4xl font-bold leading-tight tracking-tight md:text-6xl">
              {words.map((w, i) => (
                <span key={i} className="inline-block overflow-hidden align-bottom">
                  <span className="hero-word inline-block">{w}</span>
                </span>
              ))}
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-400 md:text-lg">
              {CONFIG.heroSubtitle}
            </p>
            <div className="mt-8 flex justify-center gap-4">
              <a
                href="#workflow"
                className="rounded-lg px-6 py-3 text-sm font-semibold text-slate-950"
                style={{ backgroundColor: CONFIG.accentColor }}
              >
                {CONFIG.ctaText} →
              </a>
            </div>
          </div>
        </section>
      )}

      {enabled("workflow") && (
        <section id="workflow" className="border-t border-white/10 px-6 py-24 md:px-12">
          <div className="mx-auto max-w-6xl">
            <p className="mb-2 text-xs tracking-[0.16em]" style={{ color: CONFIG.accentColor }}>
              01 / INTERACTIVE WORKFLOW
            </p>
            <h2 className="mb-10 text-3xl font-bold md:text-4xl">三态实时工作流控制台</h2>
            <div className="grid gap-6 md:grid-cols-12">
              <div className="flex flex-col gap-3 md:col-span-5">
                {WORKFLOW_STEPS.map((st, i) => (
                  <button
                    key={st.num}
                    type="button"
                    onClick={() => setStepIdx(i)}
                    className={\`rounded-xl border p-5 text-left transition \${
                      stepIdx === i
                        ? "border-white/30 bg-white/5"
                        : "border-white/10 bg-transparent hover:border-white/20"
                    }\`}
                  >
                    <div className="text-xs font-bold" style={{ color: CONFIG.accentColor }}>
                      {st.num}
                    </div>
                    <div className="mt-1 font-semibold">{st.name}</div>
                    <p className="mt-1 text-xs text-slate-400">{st.desc}</p>
                  </button>
                ))}
              </div>
              <div className="rounded-xl border border-white/10 bg-[#0F111A] p-6 md:col-span-7">
                <div className="mb-4 border-b border-white/10 pb-3 font-semibold">
                  {currentStep.name}队列
                </div>
                <div className="flex flex-col gap-3">
                  {currentStep.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.02] px-4 py-3 text-sm"
                    >
                      <span>{item.id} · {item.title}</span>
                      <span
                        className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                        style={{
                          color: item.status === "done" ? "#34D399" : CONFIG.accentColor,
                          backgroundColor: "rgba(255,255,255,0.06)",
                        }}
                      >
                        {item.status === "done" ? "已完成" : "进行中"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {enabled("bento") && (
        <section id="bento" className="border-t border-white/10 px-6 py-24 md:px-12">
          <div className="mx-auto grid max-w-6xl gap-4 md:grid-cols-3">
            {[
              { title: "毫秒级延迟监控", desc: "边缘探针实时追踪 P99 耗时。", span: "md:col-span-2" },
              { title: "全局快捷键 ⌘K", desc: "键盘优先，直达任意流水线。", span: "" },
              { title: "原生中文分词", desc: "基于 Intl.Segmenter 与国内字体栈。", span: "" },
              { title: "零停机灰度发布", desc: "自动安全审计与毫秒级回滚。", span: "md:col-span-2" },
            ].map((card) => (
              <div
                key={card.title}
                className={\`rounded-2xl border border-white/10 bg-[#0F111A] p-6 \${card.span}\`}
              >
                <h3 className="text-lg font-semibold">{card.title}</h3>
                <p className="mt-2 text-sm text-slate-400">{card.desc}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {enabled("pricing") && (
        <section id="pricing" className="border-t border-white/10 px-6 py-24 md:px-12">
          <div className="mx-auto max-w-6xl">
            <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-3xl font-bold">透明定价方案</h2>
              <button
                type="button"
                onClick={() => setYearly((v) => !v)}
                className="rounded-full border border-white/15 px-4 py-2 text-xs text-slate-300"
              >
                当前：{yearly ? "年付（省 20%）" : "月付"} · 点击切换
              </button>
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              {[
                { name: "探索版", m: 0, y: 0 },
                { name: "专业版", m: 299, y: 239 },
                { name: "企业旗舰版", m: 1299, y: 1039 },
              ].map((tier) => (
                <div
                  key={tier.name}
                  className="rounded-2xl border border-white/10 bg-[#0F111A] p-6"
                >
                  <h3 className="text-lg font-semibold">{tier.name}</h3>
                  <div className="mt-4 text-3xl font-bold">
                    ¥{yearly ? tier.y : tier.m}
                    <span className="text-xs font-normal text-slate-400"> /月</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {enabled("cta") && (
        <section id="cta" className="border-t border-white/10 px-6 py-20 md:px-12">
          <div className="mx-auto max-w-6xl rounded-2xl border border-white/10 bg-[#0F111A] p-10 text-center">
            <h2 className="text-3xl font-bold">让每一次交付都精准如钟表</h2>
            <button
              type="button"
              className="mt-6 rounded-lg px-7 py-3 text-sm font-semibold text-slate-950"
              style={{ backgroundColor: CONFIG.accentColor }}
            >
              {CONFIG.ctaText} →
            </button>
          </div>
          <footer className="mx-auto mt-12 flex max-w-6xl justify-between border-t border-white/10 pt-6 text-xs text-slate-500">
            <span>© {new Date().getFullYear()} {CONFIG.brandName}</span>
            <span>Exported from Motion Studio V2</span>
          </footer>
        </section>
      )}
    </div>
  );
}
`;
}

function buildReadme(templateId: TemplateId, config: TemplateConfig): string {
  const modeName = templateId === "agency" ? "创意机构大片站 (Agency)" : "现代 SaaS 产品站 (SaaS)";
  return `# ${config.brandName} — Motion Studio V2 独立工程包

本项目由 **Motion Studio V2** 自动导出，基于 \`Vite + React 19 + TypeScript + Tailwind CSS + GSAP + Lenis\` 构建。

- **模板类型**：${modeName}
- **品牌强调色**：\`${config.accentColor}\`
- **动效倍率**：\`${config.motionSpeed}x\`

## 快速开始（国内环境推荐）

\`\`\`bash
# 1. 如国内网络安装依赖较慢，可先切换淘宝 npm 镜像：
npm config set registry https://registry.npmmirror.com

# 2. 安装依赖
npm install

# 3. 启动本地开发预览
npm run dev

# 4. 构建生产静态文件（输出至 dist/ 目录，可直接部署至任意静态托管或对象存储）
npm run build
\`\`\`
`;
}

/**
 * Generates a runnable `Vite + React + TypeScript + Tailwind + GSAP` project archive
 * as a Blob using `jszip`, embedding the user's TemplateConfig settings.
 */
export async function exportReactProjectZip(
  templateId: TemplateId,
  config: TemplateConfig
): Promise<Blob> {
  const zip = new JSZip();

  zip.file("package.json", buildPackageJson(templateId, config));
  zip.file("index.html", buildIndexHtml(config));
  zip.file("vite.config.ts", buildViteConfig());
  zip.file("tsconfig.json", buildTsConfig());
  zip.file("postcss.config.js", buildPostcssConfig());
  zip.file("tailwind.config.js", buildTailwindConfig());
  zip.file("README.md", buildReadme(templateId, config));

  const src = zip.folder("src");
  if (src) {
    src.file("index.css", buildIndexCss(templateId, config));
    src.file("main.tsx", buildMainTsx());
    src.file("App.tsx", buildAppTsx(templateId, config));
  }

  return zip.generateAsync({ type: "blob" });
}

/**
 * Triggers a browser file download for a Blob.
 */
export function downloadBlob(filename: string, blob: Blob): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Triggers a browser file download for a UTF-8 text string (e.g. standalone HTML or Prompt).
 */
export function downloadTextFile(
  filename: string,
  content: string,
  mimeType = "text/plain;charset=utf-8"
): void {
  const blob = new Blob([content], { type: mimeType });
  downloadBlob(filename, blob);
}

/**
 * Copies text to the user's clipboard with graceful fallback for non-secure contexts.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator === "undefined" || typeof document === "undefined") {
    return false;
  }

  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy textarea copy
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-9999px";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
