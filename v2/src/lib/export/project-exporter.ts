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
  const safeTitle = String(
    config.customPageTitle?.trim() || config.brandName || "Motion Studio"
  )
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

const INDEX_CSS_THEME: Record<
  TemplateId,
  { bg: string; fg: string; fontFamily: string }
> = {
  "cinema-stage": {
    bg: "#EAE7E1",
    fg: "#111113",
    fontFamily:
      '"PingFang SC", "HarmonyOS Sans SC", "MiSans", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif',
  },
  agency: {
    bg: "#F4F2ED",
    fg: "#111113",
    fontFamily:
      '"PingFang SC", "HarmonyOS Sans SC", "MiSans", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif',
  },
  saas: {
    bg: "#090A0F",
    fg: "#F1F5F9",
    fontFamily:
      '"PingFang SC", "HarmonyOS Sans SC", "MiSans", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif',
  },
  "product-3d": {
    bg: "#0D0D0F",
    fg: "#F4F4F5",
    fontFamily:
      '"PingFang SC", "HarmonyOS Sans SC", "MiSans", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif',
  },
  editorial: {
    bg: "#FAF8F4",
    fg: "#1C1917",
    fontFamily:
      '"Songti SC", "Noto Serif SC", "STSong", "PingFang SC", Georgia, serif',
  },
  architecture: {
    bg: "#ECEAE4",
    fg: "#1A1A18",
    fontFamily:
      '"PingFang SC", "HarmonyOS Sans SC", "MiSans", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif',
  },
  cinematic: {
    bg: "#050507",
    fg: "#E5E2DC",
    fontFamily:
      '"PingFang SC", "HarmonyOS Sans SC", "MiSans", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif',
  },
  fashion: {
    bg: "#FFFFFF",
    fg: "#0A0A0A",
    fontFamily:
      '"PingFang SC", "HarmonyOS Sans SC", "MiSans", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif',
  },
  gallery: {
    bg: "#F7F7F5",
    fg: "#111111",
    fontFamily:
      '"PingFang SC", "HarmonyOS Sans SC", "MiSans", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif',
  },
  "spatial-3d": {
    bg: "#0A0B0D",
    fg: "#F4F2ED",
    fontFamily:
      '"PingFang SC", "HarmonyOS Sans SC", "MiSans", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif',
  },
  "infinite-portfolio": {
    bg: "#EFECE6",
    fg: "#141413",
    fontFamily:
      '"PingFang SC", "HarmonyOS Sans SC", "MiSans", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif',
  },
  "interactive-pitch": {
    bg: "#07090F",
    fg: "#F8FAFC",
    fontFamily:
      '"PingFang SC", "HarmonyOS Sans SC", "MiSans", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif',
  },
  "particle-morph": {
    bg: "#05070D",
    fg: "#F8FAFC",
    fontFamily:
      '"PingFang SC", "HarmonyOS Sans SC", "MiSans", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif',
  },
  "morph-studio-3d": {
    bg: "#0A0B0E",
    fg: "#F4F4F5",
    fontFamily:
      '"PingFang SC", "HarmonyOS Sans SC", "MiSans", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif',
  },
  "creator-persona": {
    bg: "#07080C",
    fg: "#F4F4F8",
    fontFamily:
      '"PingFang SC", "HarmonyOS Sans SC", "MiSans", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif',
  },
  "prism-optics": {
    bg: "#07090E",
    fg: "#F1F5F9",
    fontFamily:
      '"PingFang SC", "HarmonyOS Sans SC", "MiSans", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif',
  },
  "depth-tunnel": {
    bg: "#06070A",
    fg: "#F5F2EC",
    fontFamily:
      '"PingFang SC", "HarmonyOS Sans SC", "MiSans", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif',
  },
  "gravity-playground": {
    bg: "#F3F1EB",
    fg: "#121214",
    fontFamily:
      '"PingFang SC", "HarmonyOS Sans SC", "MiSans", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif',
  },
  "web-os-studio": {
    bg: "#090C14",
    fg: "#F1F5F9",
    fontFamily:
      '"PingFang SC", "HarmonyOS Sans SC", "MiSans", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif',
  },
  "scroll-explode": {
    bg: "#08090C",
    fg: "#F4F4F5",
    fontFamily:
      '"PingFang SC", "HarmonyOS Sans SC", "MiSans", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif',
  },
  "liquid-ink-reveal": {
    bg: "#F5F2EB",
    fg: "#121316",
    fontFamily:
      '"Songti SC", "Noto Serif SC", "STSong", "PingFang SC", "HarmonyOS Sans SC", Georgia, serif',
  },
  "scrollytelling-reel": {
    bg: "#08090C",
    fg: "#F4F1EA",
    fontFamily:
      '"PingFang SC", "HarmonyOS Sans SC", "MiSans", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif',
  },
  "globe-storyteller": {
    bg: "#060913",
    fg: "#F1F5F9",
    fontFamily:
      '"PingFang SC", "HarmonyOS Sans SC", "MiSans", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif',
  },
  "blank-canvas": {
    bg: "#07090F",
    fg: "#F5F7FB",
    fontFamily:
      '"PingFang SC", "HarmonyOS Sans SC", "MiSans", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif',
  },
};

function buildIndexCss(templateId: TemplateId, config: TemplateConfig): string {
  const theme = INDEX_CSS_THEME[templateId];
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
  background-color: ${theme.bg};
  color: ${theme.fg};
  font-family: ${theme.fontFamily};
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

  if (templateId === "blank-canvas") {
    return `import { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

const CONFIG = ${serializedConfig} as const;

export default function App() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [tone, setTone] = useState<"dark" | "light">("dark");
  const [started, setStarted] = useState(false);

  const enabled = (key: string) =>
    (CONFIG.enabledSections as Record<string, boolean>)[key] !== false;
  const speed = Math.max(0.25, Math.min(3, CONFIG.motionSpeed || 1));
  const isDark = tone === "dark";

  useGSAP(
    () => {
      gsap.from(".starter-card", {
        y: 24,
        opacity: 0,
        duration: 0.75 / speed,
        ease: "power3.out",
      });
    },
    { scope: rootRef }
  );

  return (
    <div
      ref={rootRef}
      className={\`relative flex min-h-screen w-full flex-col overflow-x-clip transition-colors duration-300 \${
        isDark ? "bg-[#07090F] text-[#F5F7FB]" : "bg-[#F5F3EE] text-[#111216]"
      }\`}
    >
      {enabled("stage") && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0"
          style={{
            backgroundImage: isDark
              ? \`radial-gradient(64% 48% at 50% 24%, \${CONFIG.accentColor}24 0%, rgba(7,9,15,0) 72%)\`
              : \`radial-gradient(64% 48% at 50% 24%, \${CONFIG.accentColor}1c 0%, rgba(245,243,238,0) 72%)\`,
          }}
        />
      )}

      <header className="relative z-10 mx-auto flex w-full max-w-[1360px] items-center justify-between gap-4 px-6 py-5">
        <div className="flex items-center gap-2.5 font-mono text-xs tracking-[0.2em] uppercase opacity-85">
          <span
            className="h-2 w-2 rounded-full"
            style={{
              backgroundColor: CONFIG.accentColor,
              boxShadow: \`0 0 12px \${CONFIG.accentColor}\`,
            }}
          />
          <span>{CONFIG.brandName}</span>
        </div>

        <div
          className={\`inline-flex items-center gap-1 rounded-full border p-1 \${
            isDark
              ? "border-white/12 bg-white/5"
              : "border-black/10 bg-black/5"
          }\`}
        >
          <button
            type="button"
            onClick={() => setTone("dark")}
            className={\`rounded-full px-3 py-1 text-xs font-medium transition-colors \${
              isDark
                ? "bg-white/15 text-white"
                : "text-[#111216]/60 hover:text-[#111216]"
            }\`}
          >
            深色底
          </button>
          <button
            type="button"
            onClick={() => setTone("light")}
            className={\`rounded-full px-3 py-1 text-xs font-medium transition-colors \${
              !isDark
                ? "bg-[#111216] text-[#F5F3EE]"
                : "text-white/60 hover:text-white"
            }\`}
          >
            浅色底
          </button>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-[1200px] flex-1 items-center justify-center px-6 py-16">
        {enabled("starter") && (
          <article
            className={\`starter-card w-full max-w-2xl rounded-3xl border px-8 py-12 text-center backdrop-blur-xl sm:px-12 sm:py-14 \${
              isDark
                ? "border-white/10 bg-[#0B0F1A]/75 shadow-[0_24px_80px_rgba(0,0,0,0.45)]"
                : "border-black/10 bg-white/80 shadow-[0_24px_80px_rgba(17,18,22,0.08)]"
            }\`}
          >
            <div
              className={\`mx-auto mb-6 inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-[11px] font-medium tracking-[0.16em] uppercase \${
                isDark
                  ? "border-white/12 bg-white/5 text-white/75"
                  : "border-black/10 bg-black/5 text-[#111216]/75"
              }\`}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: CONFIG.accentColor }}
              />
              <span>FREEFORM CANVAS</span>
            </div>

            <h1 className="text-3xl font-semibold leading-[1.18] tracking-tight sm:text-5xl">
              {CONFIG.heroTitle}
            </h1>
            <p
              className={\`mx-auto mt-5 max-w-xl text-sm leading-relaxed sm:text-base \${
                isDark ? "text-slate-300/80" : "text-[#111216]/70"
              }\`}
            >
              {CONFIG.heroSubtitle}
            </p>

            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={() => setStarted(true)}
                className="rounded-full px-7 py-3 text-sm font-medium text-[#07090F] transition-transform hover:-translate-y-0.5"
                style={{ backgroundColor: CONFIG.accentColor }}
              >
                {started ? "画布已就绪 ✓" : \`\${CONFIG.ctaText} ↗\`}
              </button>
            </div>
          </article>
        )}
      </main>
    </div>
  );
}
`;
  }

  if (templateId === "cinema-stage") {
    return `import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const CONFIG = ${serializedConfig} as const;

const WORKS = [
  {
    id: "work-01",
    index: "01",
    title: "静谧回廊 · 器物光场",
    enTitle: "SILENT COLONNADE",
    category: "数字旗舰体验",
    year: "2026",
    location: "上海",
    caption: "在克制的明暗过渡中重组品牌叙事，让每一次停顿与滑动都拥有银幕般的纵深与呼吸感。",
    span: "md:col-span-7",
    aspect: "aspect-[16/10]",
    gradient: "linear-gradient(135deg, #1b1a18 0%, #2c2822 52%, #52432f 100%)",
  },
  {
    id: "work-02",
    index: "02",
    title: "纸上微光 · 出版物志",
    enTitle: "PAPER & LUMINANCE",
    category: "艺术指导与排版",
    year: "2026",
    location: "杭州",
    caption: "以印刷级的留白秩序与柔和自然光影，为独立文化机构构建耐久、安静的数字阅读场域。",
    span: "md:col-span-5 md:mt-20",
    aspect: "aspect-[4/5]",
    gradient: "linear-gradient(155deg, #211f1c 0%, #3a342c 58%, #6d5b44 100%)",
  },
  {
    id: "work-03",
    index: "03",
    title: "清水廊柱 · 空间漫游",
    enTitle: "MONOLITH LIGHT",
    category: "建筑空间展陈",
    year: "2025",
    location: "北京",
    caption: "借由侧光在混凝土立面上缓慢推移的几何阴影，在线上空间还原美术馆般的静默尺度。",
    span: "md:col-span-5",
    aspect: "aspect-[4/5]",
    gradient: "linear-gradient(145deg, #16181c 0%, #2a2f36 55%, #4a453c 100%)",
  },
  {
    id: "work-04",
    index: "04",
    title: "黑砂黎明 · 宽银幕诗",
    enTitle: "DAWN IN SCOPE",
    category: "动态影像剧场",
    year: "2025",
    location: "京都",
    caption: "提取极地晨昏线的灰蓝与琥珀余温，将宽银幕镜头语言转译为可触摸的交互视口。",
    span: "md:col-span-7 md:mt-16",
    aspect: "aspect-[16/9]",
    gradient: "linear-gradient(135deg, #101319 0%, #1d2530 50%, #5c4932 100%)",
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
  const heroPinRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const [activeWork, setActiveWork] = useState<number | null>(null);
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

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    let rafId = 0;
    let lastY = window.scrollY;
    let lastT = performance.now();
    let skew = 0;
    const loop = (now: number) => {
      rafId = window.requestAnimationFrame(loop);
      const dt = Math.min(0.05, Math.max(0.008, (now - lastT) / 1000));
      lastT = now;
      const dy = window.scrollY - lastY;
      lastY = window.scrollY;
      const target = Math.max(-5, Math.min(5, (dy / dt) * 0.0018));
      skew += (target - skew) * (1 - Math.exp(-dt * 9.5));
      if (Math.abs(skew) < 0.015 && Math.abs(target) < 0.015) skew = 0;
      for (const el of cardRefs.current) {
        if (el) {
          el.style.transform =
            skew === 0 ? "translate3d(0,0,0)" : \`translate3d(0,0,0) skewY(\${skew.toFixed(3)}deg)\`;
        }
      }
    };
    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !CONFIG.enableWebGL) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const gl = canvas.getContext("webgl", { alpha: true, antialias: true });
    if (!gl) return;

    const vs = \`attribute vec2 p; varying vec2 vUv; void main(){ vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }\`;
    const fs = \`precision mediump float;
      uniform float uTime; uniform vec2 uRes; uniform vec2 uMouse; uniform vec2 uVel; uniform float uSpeed;
      varying vec2 vUv;
      void main() {
        float aspect = uRes.x / max(uRes.y, 1.0);
        vec2 diff = (vUv - uMouse) * vec2(aspect, 1.0);
        float dist = length(diff);
        float field = exp(-dist * dist * 5.0);
        float ripple = sin(dist * 16.0 - uTime * 4.0) * exp(-dist * 3.2);
        vec2 offset = uVel * field * 0.09 + (dist > 0.001 ? diff / dist : vec2(0.0)) * ripple * clamp(uSpeed, 0.0, 1.2) * 0.016;
        vec2 uv = vUv - offset;
        float beam = exp(-2.8 * abs((uv.x - 0.55) * 0.8 + (uv.y - 0.45) * 0.55));
        float glow = exp(-1.9 * length((uv - vec2(0.5, 0.48)) * vec2(aspect, 1.0)));
        vec3 base = mix(vec3(0.05, 0.05, 0.06), vec3(0.16, 0.14, 0.12), glow * 0.85);
        base += vec3(0.79, 0.66, 0.42) * (beam * 0.22 + max(0.0, ripple) * field * clamp(uSpeed, 0.0, 1.0) * 0.16);
        gl_FragColor = vec4(base, 1.0);
      }\`;

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
    };
    const vSh = compile(gl.VERTEX_SHADER, vs);
    const fSh = compile(gl.FRAGMENT_SHADER, fs);
    if (!vSh || !fSh) return;
    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vSh);
    gl.attachShader(prog, fSh);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(prog, "uTime");
    const uRes = gl.getUniformLocation(prog, "uRes");
    const uMouse = gl.getUniformLocation(prog, "uMouse");
    const uVel = gl.getUniformLocation(prog, "uVel");
    const uSpeed = gl.getUniformLocation(prog, "uSpeed");

    let mx = 0.5, my = 0.5, vx = 0, vy = 0, lastMx = 0.5, lastMy = 0.5;
    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = 1 - (e.clientY - rect.top) / rect.height;
      vx += (nx - lastMx) * 2.4;
      vy += (ny - lastMy) * 2.4;
      lastMx = mx = nx;
      lastMy = my = ny;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      canvas.height = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    window.addEventListener("resize", resize);

    let raf = 0;
    const start = performance.now();
    const render = (now: number) => {
      raf = window.requestAnimationFrame(render);
      vx *= 0.9;
      vy *= 0.9;
      const sp = Math.hypot(vx, vy);
      gl.uniform1f(uTime, ((now - start) / 1000) * speed);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uMouse, mx, my);
      gl.uniform2f(uVel, vx, vy);
      gl.uniform1f(uSpeed, sp);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };
    raf = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", resize);
    };
  }, [speed]);

  useGSAP(
    () => {
      gsap.from(".hero-word", {
        yPercent: 110,
        opacity: 0,
        duration: 0.85 / speed,
        stagger: 0.045 / speed,
        ease: "power3.out",
      });
      const mm = gsap.matchMedia();
      mm.add("(min-width: 768px)", () => {
        if (!heroPinRef.current) return;
        gsap.to("[data-cinema-window]", {
          clipPath: "inset(0% 0% round 0px)",
          ease: "none",
          scrollTrigger: {
            trigger: heroPinRef.current,
            start: "top top",
            end: "+=110%",
            pin: true,
            scrub: 0.6,
          },
        });
      });
    },
    { scope: rootRef }
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveWork(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const words = segmentChinese(CONFIG.heroTitle);

  return (
    <div ref={rootRef} className="min-h-screen bg-[#08080A] text-[#F5F2EC]">
      {enabled("hero") && (
        <section
          ref={heroPinRef}
          id="hero"
          className="relative w-full overflow-hidden bg-[#EAE7E1] text-[#111113] md:h-screen md:min-h-[680px]"
        >
          <header className="relative z-30 mx-auto flex w-full max-w-[1440px] items-center justify-between px-6 py-5 md:absolute md:inset-x-0 md:top-0 md:px-10 md:py-6">
            <div className="flex items-center gap-2.5 text-xs font-medium tracking-[0.22em] uppercase">
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: CONFIG.accentColor }} />
              <span>{CONFIG.brandName}</span>
            </div>
            <nav className="hidden items-center gap-8 text-xs tracking-[0.18em] text-[#111113]/65 md:flex">
              {enabled("manifesto") && <a href="#manifesto" className="hover:text-[#111113]">宣言</a>}
              {enabled("gallery") && <a href="#gallery" className="hover:text-[#111113]">典藏作品</a>}
              {enabled("cta") && <a href="#cta" className="hover:text-[#111113]">共创联络</a>}
            </nav>
            <a
              href="#cta"
              className="rounded-full border border-black/15 bg-black/[0.03] px-4 py-1.5 text-[11px] font-medium tracking-[0.16em] text-[#111113]"
            >
              {CONFIG.ctaText}
            </a>
          </header>

          <div className="px-4 pb-10 pt-2 md:absolute md:inset-0 md:p-0">
            <div
              data-cinema-window
              className="relative z-20 aspect-[4/5] w-full overflow-hidden rounded-2xl bg-[#0D0D10] md:h-full md:aspect-auto md:rounded-none md:[clip-path:inset(11%_14%_round_20px)]"
            >
              <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/40 via-black/25 to-black/70" />
              <div className="relative z-10 flex h-full flex-col items-center justify-center px-6 text-center text-[#F5F2EC]">
                <div className="mb-5 h-px w-10" style={{ backgroundColor: CONFIG.accentColor }} />
                <h1 className="max-w-4xl text-4xl font-medium leading-[1.12] tracking-tight md:text-6xl lg:text-7xl">
                  {words.map((w, i) => (
                    <span key={i} className="inline-block overflow-hidden align-bottom">
                      <span className="hero-word inline-block">{w}</span>
                    </span>
                  ))}
                </h1>
                <p className="mt-5 max-w-xl text-sm leading-relaxed text-[#F5F2EC]/80 md:text-lg">
                  {CONFIG.heroSubtitle}
                </p>
                <a
                  href="#cta"
                  className="mt-8 inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-medium text-[#111113]"
                  style={{ backgroundColor: CONFIG.accentColor }}
                >
                  {CONFIG.ctaText} ↗
                </a>
              </div>
            </div>
          </div>
        </section>
      )}

      {enabled("manifesto") && (
        <section id="manifesto" className="bg-[#08080A] px-6 py-28 md:px-12 md:py-36">
          <div className="mx-auto max-w-5xl">
            <p className="mb-6 text-xs tracking-[0.22em]" style={{ color: CONFIG.accentColor }}>
              01 / MANIFESTO
            </p>
            <p className="text-2xl font-medium leading-[1.45] text-[#F5F2EC] md:text-5xl">
              光线并非空间的装饰，而是时间在器物与银幕间留下的呼吸。我们以克制的秩序，雕刻可被凝视的数字境域。
            </p>
          </div>
        </section>
      )}

      {enabled("gallery") && (
        <section id="gallery" className="bg-[#08080A] px-6 py-24 md:px-12">
          <div className="mx-auto max-w-6xl">
            <p className="mb-3 text-xs tracking-[0.22em]" style={{ color: CONFIG.accentColor }}>
              02 / SELECTED ARCHIVE
            </p>
            <h2 className="mb-14 text-3xl font-medium md:text-5xl">典藏影像画廊</h2>
            <div className="grid grid-cols-1 gap-y-16 md:grid-cols-12 md:gap-x-10 md:gap-y-24">
              {WORKS.map((work, idx) => (
                <article
                  key={work.id}
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  className={\`will-change-transform \${work.span}\`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveWork(idx)}
                    className="group block w-full text-left"
                  >
                    <div
                      className={\`relative overflow-hidden rounded-sm border border-white/10 \${work.aspect}\`}
                      style={{ background: work.gradient }}
                    >
                      <div className="absolute bottom-4 left-4 text-xs tracking-[0.2em] text-white/75">
                        {work.index} · {work.enTitle}
                      </div>
                    </div>
                    <div className="mt-4 flex items-baseline justify-between">
                      <h3 className="text-lg font-medium">{work.title}</h3>
                      <span className="text-xs text-white/50">{work.year} · {work.location}</span>
                    </div>
                    <p className="mt-1 text-xs text-white/55">{work.category}</p>
                  </button>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {enabled("cta") && (
        <section id="cta" className="border-t border-white/10 bg-[#08080A] px-6 py-28 md:px-12">
          <div className="mx-auto max-w-6xl">
            <p className="mb-4 text-xs tracking-[0.22em]" style={{ color: CONFIG.accentColor }}>
              03 / COLLABORATION
            </p>
            <h2 className="max-w-3xl text-3xl font-medium leading-tight md:text-6xl">
              以克制的秩序，共创下一幕值得凝视的数字作品。
            </h2>
            <button
              type="button"
              className="mt-10 rounded-full px-8 py-4 text-sm font-medium text-[#111113]"
              style={{ backgroundColor: CONFIG.accentColor }}
            >
              {CONFIG.ctaText} ↗
            </button>
            <footer className="mt-20 flex flex-wrap justify-between gap-4 border-t border-white/10 pt-6 text-xs text-white/45">
              <span>© {new Date().getFullYear()} {CONFIG.brandName}</span>
              <span>光影剧场 · 数字旗舰模板</span>
            </footer>
          </div>
        </section>
      )}

      {activeWork !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-6 backdrop-blur-md"
          onClick={() => setActiveWork(null)}
        >
          <div
            className="w-full max-w-2xl rounded-xl border border-white/15 bg-[#101014] p-6 text-[#F5F2EC]"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="mb-5 aspect-[16/9] rounded-lg"
              style={{ background: WORKS[activeWork].gradient }}
            />
            <div className="flex items-baseline justify-between">
              <h3 className="text-xl font-medium">{WORKS[activeWork].title}</h3>
              <button
                type="button"
                onClick={() => setActiveWork(null)}
                className="text-xs text-white/60 hover:text-white"
              >
                关闭 (ESC)
              </button>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-white/70">
              {WORKS[activeWork].caption}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
`;
  }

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

  if (templateId === "saas") {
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

  if (templateId === "product-3d") {
    return `import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const CONFIG = ${serializedConfig} as const;

const FINISHES = [
  { id: "obsidian", label: "曜石黑", bg: "linear-gradient(145deg,#1E1E24,#0E0E12)" },
  { id: "titanium", label: "原色钛", bg: "linear-gradient(145deg,#D8D8DE,#9E9EA8)" },
  { id: "orange", label: "博朗橙", bg: \`linear-gradient(145deg,\${CONFIG.accentColor},#8A280A)\` },
] as const;

const CRAFT_LAYERS = [
  { num: "01", title: "五轴 CNC 钛合金一体机身", desc: "Grade-5 钛合金 140 分钟精密铣削，加工公差 ±0.015mm。" },
  { num: "02", title: "双腔体声学阻尼架构", desc: "数字时钟与模拟放大完全物理屏蔽，实测底噪 -142 dBV。" },
  { num: "03", title: "32-bit R-2R 精密解码阵", desc: "192 颗 0.01% 低温漂精密电阻，完整还原母带泛音。" },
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
  const [finishIdx, setFinishIdx] = useState(0);
  const [layerIdx, setLayerIdx] = useState(0);
  const [masterMode, setMasterMode] = useState(false);
  const enabled = (key: string) =>
    (CONFIG.enabledSections as Record<string, boolean>)[key] !== false;
  const speed = Math.max(0.25, Math.min(3, CONFIG.motionSpeed || 1));

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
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
        stagger: 0.04 / speed,
        ease: "power3.out",
      });
    },
    { scope: rootRef }
  );

  const words = segmentChinese(CONFIG.heroTitle);
  const activeFinish = FINISHES[finishIdx];

  return (
    <div ref={rootRef} className="min-h-screen bg-[#0D0D0F] text-[#F4F4F5]">
      <header className="fixed inset-x-0 top-0 z-40 flex items-center justify-between border-b border-white/10 bg-[#0D0D0F]/80 px-6 py-4 backdrop-blur-md md:px-12">
        <div className="flex items-center gap-2.5 text-sm font-bold tracking-widest">
          <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: CONFIG.accentColor }} />
          {CONFIG.brandName}
        </div>
        <nav className="hidden gap-7 text-xs tracking-wider text-zinc-400 md:flex">
          {enabled("craft") && <a href="#craft">CRAFT 工艺</a>}
          {enabled("specs") && <a href="#specs">SPECS 参数</a>}
          {enabled("cta") && <a href="#cta">ORDER 预订</a>}
        </nav>
      </header>

      {enabled("hero") && (
        <section className="mx-auto grid min-h-screen max-w-6xl items-center gap-12 px-6 pb-16 pt-28 md:grid-cols-2 md:px-12">
          <div>
            <p className="mb-4 font-mono text-xs tracking-[0.2em]" style={{ color: CONFIG.accentColor }}>
              SONIC LAB · MODEL SL-01
            </p>
            <h1 className="text-4xl font-bold leading-tight md:text-6xl">
              {words.map((w, i) => (
                <span key={i} className="inline-block overflow-hidden align-bottom">
                  <span className="hero-word inline-block">{w}</span>
                </span>
              ))}
            </h1>
            <p className="mt-6 text-base leading-relaxed text-zinc-400">{CONFIG.heroSubtitle}</p>
            <a
              href="#cta"
              className="mt-8 inline-flex rounded-md px-7 py-3.5 text-sm font-bold text-zinc-950"
              style={{ backgroundColor: CONFIG.accentColor }}
            >
              {CONFIG.ctaText} ↗
            </a>
          </div>
          <div className="rounded-2xl border border-white/10 bg-zinc-900/50 p-8">
            <div
              className="mx-auto flex aspect-[4/5] max-w-[280px] flex-col justify-between rounded-2xl border border-white/20 p-6 shadow-2xl transition-all duration-300"
              style={{ background: activeFinish.bg }}
            >
              <div className="font-mono text-xs opacity-75">SL-01 REFERENCE</div>
              <div className="rounded-lg bg-black/80 p-3 font-mono text-xs text-zinc-200">
                <div>PCM 384kHz</div>
                <div style={{ color: CONFIG.accentColor }}>FINISH: {activeFinish.label}</div>
              </div>
            </div>
            <div className="mt-6 flex justify-center gap-2">
              {FINISHES.map((f, i) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFinishIdx(i)}
                  className={\`rounded-md border px-3.5 py-1.5 text-xs \${
                    finishIdx === i ? "border-white text-white" : "border-white/15 text-zinc-400"
                  }\`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {enabled("craft") && (
        <section id="craft" className="border-t border-white/10 px-6 py-24 md:px-12">
          <div className="mx-auto max-w-6xl">
            <p className="mb-2 font-mono text-xs tracking-[0.2em]" style={{ color: CONFIG.accentColor }}>01 / CRAFT</p>
            <h2 className="mb-10 text-3xl font-bold">三层精密声学工程拆解</h2>
            <div className="grid gap-4 md:grid-cols-3">
              {CRAFT_LAYERS.map((l, i) => (
                <button
                  key={l.num}
                  type="button"
                  onClick={() => setLayerIdx(i)}
                  className={\`rounded-xl border p-6 text-left transition \${
                    layerIdx === i ? "border-white/40 bg-zinc-900" : "border-white/10 bg-zinc-950"
                  }\`}
                >
                  <div className="font-mono text-xs" style={{ color: CONFIG.accentColor }}>LAYER {l.num}</div>
                  <div className="mt-2 text-lg font-semibold">{l.title}</div>
                  <p className="mt-2 text-sm text-zinc-400">{l.desc}</p>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {enabled("specs") && (
        <section id="specs" className="border-t border-white/10 px-6 py-24 md:px-12">
          <div className="mx-auto max-w-6xl">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-3xl font-bold">实验室实测声学参数</h2>
              <button
                type="button"
                onClick={() => setMasterMode((v) => !v)}
                className="rounded-md border border-white/20 px-4 py-2 font-mono text-xs"
              >
                当前：{masterMode ? "母带直通模式" : "标准监听模式"} · 切换
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
              {[
                { k: "DYNAMIC RANGE", v: masterMode ? "136 dB" : "131 dB" },
                { k: "THD + N", v: masterMode ? "0.00011%" : "0.00018%" },
                { k: "OUTPUT POWER", v: masterMode ? "1240 mW" : "680 mW" },
                { k: "BATTERY LIFE", v: masterMode ? "11.0 h" : "18.5 h" },
              ].map((s) => (
                <div key={s.k} className="rounded-xl border border-white/10 bg-zinc-900/60 p-6">
                  <div className="font-mono text-xs text-zinc-400">{s.k}</div>
                  <div className="mt-3 font-mono text-2xl font-bold">{s.v}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {enabled("cta") && (
        <section id="cta" className="border-t border-white/10 px-6 py-24 md:px-12">
          <div className="mx-auto max-w-6xl rounded-2xl border border-white/10 bg-zinc-900/60 p-10 text-center">
            <h2 className="text-3xl font-bold">每一台 SL-01 均附独立声学校准报告</h2>
            <button
              type="button"
              className="mt-6 rounded-md px-8 py-3.5 text-sm font-bold text-zinc-950"
              style={{ backgroundColor: CONFIG.accentColor }}
            >
              {CONFIG.ctaText} ↗
            </button>
          </div>
          <footer className="mx-auto mt-12 flex max-w-6xl justify-between border-t border-white/10 pt-6 font-mono text-xs text-zinc-500">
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

  if (templateId === "editorial") {
    return `import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const CONFIG = ${serializedConfig} as const;

const PLATES = [
  { label: "图版 I · 器形", title: "草木灰釉宽口茶碗", note: "景德镇 · 高岭粗陶松木柴烧 · 口径 11.8cm" },
  { label: "图版 II · 釉色", title: "黑胡桃木手凿茶则", note: "手工圆凿 · 三道生漆擦拭 · 长 16.2cm" },
  { label: "图版 III · 触感", title: "锻打紫铜煮水壶", note: "云南鹤庆金工 · 三千次手工锤揲 · 900ml" },
];

const ARCHIVE = [
  { no: "NO.01", name: "月白影青执壶", cat: "陶艺" },
  { no: "NO.02", name: "老杉木榫卯书架", cat: "木作" },
  { no: "NO.03", name: "素银锤纹建水", cat: "金工" },
  { no: "NO.04", name: "铁锈釉柴烧花器", cat: "陶艺" },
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
  const [plateIdx, setPlateIdx] = useState(0);
  const [cat, setCat] = useState("全部");
  const enabled = (key: string) =>
    (CONFIG.enabledSections as Record<string, boolean>)[key] !== false;
  const speed = Math.max(0.25, Math.min(3, CONFIG.motionSpeed || 1));

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ lerp: 0.08, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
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
        yPercent: 105,
        opacity: 0,
        duration: 0.9 / speed,
        stagger: 0.045 / speed,
        ease: "power3.out",
      });
    },
    { scope: rootRef }
  );

  const words = segmentChinese(CONFIG.heroTitle);
  const filtered = cat === "全部" ? ARCHIVE : ARCHIVE.filter((i) => i.cat === cat);

  return (
    <div ref={rootRef} className="min-h-screen bg-[#FAF8F4] text-[#1C1917]">
      <header className="fixed inset-x-0 top-0 z-40 flex items-center justify-between border-b border-stone-900/10 bg-[#FAF8F4]/85 px-6 py-4 backdrop-blur-md md:px-12">
        <div className="text-base font-bold tracking-[0.14em]">{CONFIG.brandName}</div>
        <nav className="hidden gap-7 text-xs tracking-widest text-stone-500 md:flex">
          {enabled("essay") && <a href="#essay">随笔</a>}
          {enabled("spread") && <a href="#spread">图版</a>}
          {enabled("archive") && <a href="#archive">目录</a>}
          {enabled("cta") && <a href="#cta">订阅</a>}
        </nav>
      </header>

      {enabled("hero") && (
        <section className="mx-auto max-w-5xl px-6 pb-20 pt-32 md:px-12">
          <div className="mb-10 flex justify-between border-y border-stone-900/15 py-3 text-xs tracking-[0.2em] text-stone-500">
            <span>ISSUE NO. 14 · AUTUMN ARCHIVE</span>
            <span>OBJECT JOURNAL</span>
          </div>
          <h1 className="max-w-4xl text-4xl font-semibold leading-snug md:text-7xl">
            {words.map((w, i) => (
              <span key={i} className="inline-block overflow-hidden align-bottom">
                <span className="hero-word inline-block">{w}</span>
              </span>
            ))}
          </h1>
          <div className="mt-10 flex flex-wrap items-end justify-between gap-6">
            <p className="max-w-xl text-base leading-loose text-stone-600">{CONFIG.heroSubtitle}</p>
            <a
              href="#cta"
              className="border border-stone-900 bg-stone-900 px-7 py-3.5 text-xs tracking-[0.16em] text-[#FAF8F4]"
            >
              {CONFIG.ctaText} ↗
            </a>
          </div>
        </section>
      )}

      {enabled("essay") && (
        <section id="essay" className="border-t border-stone-900/15 px-6 py-24 md:px-12">
          <div className="mx-auto max-w-5xl">
            <p className="mb-4 text-xs tracking-[0.22em]" style={{ color: CONFIG.accentColor }}>01 / ESSAY</p>
            <p className="max-w-3xl text-2xl leading-relaxed md:text-4xl">
              器物并非静默的摆设。当柴窑余温退去、漆面历经掌心十年摩挲，时间本身便在釉色与木纹之间显形。
            </p>
          </div>
        </section>
      )}

      {enabled("spread") && (
        <section id="spread" className="border-t border-stone-900/15 px-6 py-24 md:px-12">
          <div className="mx-auto max-w-5xl">
            <p className="mb-4 text-xs tracking-[0.22em]" style={{ color: CONFIG.accentColor }}>02 / SPREAD</p>
            <div className="mb-8 flex flex-wrap gap-2">
              {PLATES.map((p, i) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setPlateIdx(i)}
                  className={\`border px-4 py-2 text-xs \${
                    plateIdx === i ? "border-stone-900 bg-stone-900 text-[#FAF8F4]" : "border-stone-900/15 text-stone-600"
                  }\`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="border border-stone-900/15 bg-[#F2EEE6] p-10">
              <h3 className="text-2xl font-semibold">{PLATES[plateIdx].title}</h3>
              <p className="mt-3 text-sm text-stone-600">{PLATES[plateIdx].note}</p>
            </div>
          </div>
        </section>
      )}

      {enabled("archive") && (
        <section id="archive" className="border-t border-stone-900/15 px-6 py-24 md:px-12">
          <div className="mx-auto max-w-5xl">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-3xl font-semibold">本期收录器物索引</h2>
              <div className="flex gap-2">
                {["全部", "陶艺", "木作", "金工"].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCat(c)}
                    className={\`border px-3 py-1.5 text-xs \${
                      cat === c ? "border-stone-900 bg-stone-900 text-[#FAF8F4]" : "border-stone-900/15 text-stone-600"
                    }\`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
            <div className="divide-y divide-stone-900/15 border-y border-stone-900/15">
              {filtered.map((item) => (
                <div key={item.no} className="flex items-center justify-between py-5">
                  <div className="flex items-center gap-6">
                    <span className="text-xs" style={{ color: CONFIG.accentColor }}>{item.no}</span>
                    <span className="text-lg">{item.name}</span>
                  </div>
                  <span className="text-xs text-stone-500">{item.cat}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {enabled("cta") && (
        <section id="cta" className="border-t border-stone-900/15 px-6 py-24 text-center md:px-12">
          <h2 className="text-3xl font-semibold md:text-5xl">将四季纸本典藏，送达你的书案</h2>
          <button
            type="button"
            className="mt-8 px-8 py-3.5 text-xs tracking-[0.18em] text-white"
            style={{ backgroundColor: CONFIG.accentColor }}
          >
            {CONFIG.ctaText} ↗
          </button>
          <footer className="mx-auto mt-16 flex max-w-5xl justify-between border-t border-stone-900/15 pt-6 text-xs text-stone-500">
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

  if (templateId === "architecture") {
    return `import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const CONFIG = ${serializedConfig} as const;

const FLOORS = [
  { lvl: "B1 · -4.800m", name: "沉思展厅", area: "620 m²", height: "4.8 m", desc: "下沉式无柱静音展厅，四周环绕暗藏式声学吸音槽与深光井。" },
  { lvl: "1F · ±0.000m", name: "清水混凝土中庭", area: "840 m²", height: "6.4 m", desc: "十字轴线贯通城市广场与南侧水院，折板楼梯悬浮于中庭正中。" },
  { lvl: "2F · +6.400m", name: "天光阅览长廊", area: "410 m²", height: "4.2 m", desc: "北向悬挑 9 米线性阅览长廊，连续天窗引入稳定漫射冷光。" },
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
  const [floorIdx, setFloorIdx] = useState(0);
  const enabled = (key: string) =>
    (CONFIG.enabledSections as Record<string, boolean>)[key] !== false;
  const speed = Math.max(0.25, Math.min(3, CONFIG.motionSpeed || 1));

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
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
        yPercent: 108,
        opacity: 0,
        duration: 0.85 / speed,
        stagger: 0.04 / speed,
        ease: "power3.out",
      });
    },
    { scope: rootRef }
  );

  const words = segmentChinese(CONFIG.heroTitle);
  const activeFloor = FLOORS[floorIdx];

  return (
    <div ref={rootRef} className="min-h-screen bg-[#ECEAE4] text-[#1A1A18]">
      <header className="fixed inset-x-0 top-0 z-40 flex items-center justify-between border-b border-black/15 bg-[#ECEAE4]/85 px-6 py-4 backdrop-blur-md md:px-12">
        <div className="text-sm font-bold tracking-[0.14em]">{CONFIG.brandName}</div>
        <nav className="hidden gap-7 font-mono text-xs text-stone-600 md:flex">
          {enabled("spatial") && <a href="#spatial">01 SPATIAL</a>}
          {enabled("pavilion") && <a href="#pavilion">02 FLOORPLAN</a>}
          {enabled("cta") && <a href="#cta">03 COMMISSION</a>}
        </nav>
      </header>

      {enabled("hero") && (
        <section className="mx-auto flex min-h-screen max-w-6xl flex-col justify-between px-6 pb-16 pt-28 md:px-12">
          <div className="flex justify-between border-b border-black/15 pb-4 font-mono text-xs text-stone-500">
            <span>31.2304° N, 121.4737° E</span>
            <span>ELEVATION ±0.000m</span>
          </div>
          <h1 className="my-12 max-w-4xl text-4xl font-bold leading-tight md:text-7xl">
            {words.map((w, i) => (
              <span key={i} className="inline-block overflow-hidden align-bottom">
                <span className="hero-word inline-block">{w}</span>
              </span>
            ))}
          </h1>
          <div className="flex flex-wrap items-end justify-between gap-6 border-t border-black/15 pt-6">
            <p className="max-w-xl text-base leading-relaxed text-stone-700">{CONFIG.heroSubtitle}</p>
            <a
              href="#cta"
              className="px-7 py-3.5 text-xs font-semibold tracking-widest text-[#ECEAE4]"
              style={{ backgroundColor: CONFIG.accentColor }}
            >
              {CONFIG.ctaText} ↗
            </a>
          </div>
        </section>
      )}

      {enabled("spatial") && (
        <section id="spatial" className="border-t border-black/15 px-6 py-24 md:px-12">
          <div className="mx-auto max-w-6xl">
            <p className="mb-3 font-mono text-xs tracking-[0.18em]" style={{ color: CONFIG.accentColor }}>
              01 / SPATIAL LIGHT STUDY
            </p>
            <h2 className="text-3xl font-bold md:text-4xl">清水混凝土墙面的日照尺度研究</h2>
            <p className="mt-4 max-w-2xl text-sm leading-loose text-stone-600">
              通过锯齿状天窗与水院漫反射，将不同时刻的自然光转化为可读的空间几何秩序。
            </p>
          </div>
        </section>
      )}

      {enabled("pavilion") && (
        <section id="pavilion" className="border-t border-black/15 px-6 py-24 md:px-12">
          <div className="mx-auto max-w-6xl">
            <p className="mb-3 font-mono text-xs tracking-[0.18em]" style={{ color: CONFIG.accentColor }}>
              02 / 3-LEVEL FLOORPLAN
            </p>
            <h2 className="mb-8 text-3xl font-bold md:text-4xl">云岫美术展亭 · 三层交互式平面图</h2>
            <div className="grid border border-black/15 bg-[#F4F2EC] md:grid-cols-12">
              <div className="flex flex-col divide-y divide-black/15 border-b border-black/15 md:col-span-4 md:border-b-0 md:border-r">
                {FLOORS.map((f, i) => (
                  <button
                    key={f.lvl}
                    type="button"
                    onClick={() => setFloorIdx(i)}
                    className={\`p-6 text-left transition \${
                      floorIdx === i ? "bg-[#1A1A18] text-[#ECEAE4]" : "bg-transparent"
                    }\`}
                  >
                    <div className="font-mono text-xs opacity-75">{f.lvl}</div>
                    <div className="mt-1 text-lg font-semibold">{f.name}</div>
                  </button>
                ))}
              </div>
              <div className="p-8 md:col-span-8">
                <div className="font-mono text-xs" style={{ color: CONFIG.accentColor }}>{activeFloor.lvl}</div>
                <h3 className="mt-2 text-2xl font-bold">{activeFloor.name}</h3>
                <p className="mt-4 text-sm leading-relaxed text-stone-600">{activeFloor.desc}</p>
                <div className="mt-8 grid grid-cols-2 gap-6 border-t border-black/15 pt-6 font-mono">
                  <div><div className="text-xl font-bold">{activeFloor.area}</div><div className="text-xs text-stone-500">净面积</div></div>
                  <div><div className="text-xl font-bold">{activeFloor.height}</div><div className="text-xs text-stone-500">层高净空</div></div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {enabled("cta") && (
        <section id="cta" className="border-t border-black/15 px-6 py-24 md:px-12">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 border border-black/15 bg-[#E2DFD7] p-10">
            <h2 className="text-2xl font-bold md:text-4xl">期待与您共同推演下一座空间地标</h2>
            <button
              type="button"
              className="px-7 py-3.5 text-xs font-semibold tracking-widest text-white"
              style={{ backgroundColor: CONFIG.accentColor }}
            >
              {CONFIG.ctaText} ↗
            </button>
          </div>
          <footer className="mx-auto mt-12 flex max-w-6xl justify-between border-t border-black/15 pt-6 font-mono text-xs text-stone-500">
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

  if (templateId === "cinematic") {
    return `import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const CONFIG = ${serializedConfig} as const;

const ACTS = [
  { id: "ACT I", name: "潜影", tc: "TC 00:08:14:06", lens: "40MM ANAMORPHIC T1.4", desc: "潮汐退去后的海滨暗房，灯塔冷光掠过湿润相纸。" },
  { id: "ACT II", name: "显影", tc: "TC 00:42:51:19", lens: "75MM ANAMORPHIC T1.8", desc: "暗红安全灯下，显影盘中逐渐浮现失联十年的轮廓。" },
  { id: "ACT III", name: "定影", tc: "TC 01:28:03:02", lens: "28MM ANAMORPHIC T2.0", desc: "四分钟破晓海面横摇长镜头，全片归于银盐静默。" },
];

const CREDITS = [
  { role: "DIRECTOR / 导演", name: "林予深" },
  { role: "CINEMATOGRAPHY / 摄影", name: "陆沉舟" },
  { role: "SOUND DESIGN / 声音", name: "许知微" },
  { role: "PRODUCTION DESIGN / 美术", name: "宋南星" },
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
  const [actIdx, setActIdx] = useState(0);
  const enabled = (key: string) =>
    (CONFIG.enabledSections as Record<string, boolean>)[key] !== false;
  const speed = Math.max(0.25, Math.min(3, CONFIG.motionSpeed || 1));

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ lerp: 0.08, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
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
        duration: 0.9 / speed,
        stagger: 0.045 / speed,
        ease: "power3.out",
      });
    },
    { scope: rootRef }
  );

  const words = segmentChinese(CONFIG.heroTitle);
  const act = ACTS[actIdx];

  return (
    <div ref={rootRef} className="min-h-screen bg-[#050507] text-[#E5E2DC]">
      <div className="fixed inset-x-0 top-0 z-50 flex h-7 items-center justify-between border-b border-white/10 bg-black px-6 font-mono text-[10px] tracking-[0.2em] text-stone-400">
        <span>{CONFIG.brandName}</span>
        <span>2.39:1 ANAMORPHIC · 35MM</span>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-50 flex h-7 items-center justify-between border-t border-white/10 bg-black px-6 font-mono text-[10px] tracking-[0.2em] text-stone-400">
        <span>{act.tc}</span>
        <span>24 FPS · DOLBY ATMOS</span>
      </div>

      {enabled("hero") && (
        <section className="mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center px-6 py-24 text-center">
          <p className="mb-6 font-mono text-xs tracking-[0.26em] text-stone-400">OFFICIAL SELECTION · 35MM PRINT</p>
          <h1 className="text-4xl font-semibold leading-tight tracking-wide md:text-7xl">
            {words.map((w, i) => (
              <span key={i} className="inline-block overflow-hidden align-bottom">
                <span className="hero-word inline-block">{w}</span>
              </span>
            ))}
          </h1>
          <p className="mt-8 max-w-2xl text-sm leading-loose text-stone-400 md:text-base">{CONFIG.heroSubtitle}</p>
          <a
            href="#cta"
            className="mt-10 border border-stone-200 px-8 py-3.5 text-xs tracking-[0.2em] transition hover:text-white"
            style={{ borderColor: CONFIG.accentColor }}
          >
            {CONFIG.ctaText} ↗
          </a>
        </section>
      )}

      {enabled("synopsis") && (
        <section id="synopsis" className="border-t border-white/10 px-6 py-24 md:px-12">
          <div className="mx-auto max-w-5xl">
            <p className="mb-4 font-mono text-xs tracking-[0.22em]" style={{ color: CONFIG.accentColor }}>01 / SYNOPSIS</p>
            <p className="max-w-3xl text-2xl leading-relaxed md:text-4xl">
              在胶片尚未浸入显影液之前，所有光影都以潜影形态沉睡。我们用三卷 35mm 负片，记录海滨旧暗房里被遗忘的二十四小时。
            </p>
          </div>
        </section>
      )}

      {enabled("storyboard") && (
        <section id="storyboard" className="border-t border-white/10 px-6 py-24 md:px-12">
          <div className="mx-auto max-w-5xl">
            <p className="mb-4 font-mono text-xs tracking-[0.22em]" style={{ color: CONFIG.accentColor }}>02 / 3-ACT STORYBOARD REEL</p>
            <div className="mb-6 flex flex-wrap gap-2">
              {ACTS.map((a, i) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setActIdx(i)}
                  className={\`border px-4 py-2 font-mono text-xs \${
                    actIdx === i ? "border-white text-white" : "border-white/15 text-stone-400"
                  }\`}
                >
                  {a.id} · {a.name}
                </button>
              ))}
            </div>
            <div className="flex aspect-[2.39/1] flex-col justify-between border border-white/15 bg-black p-6">
              <span className="font-mono text-xs" style={{ color: CONFIG.accentColor }}>{act.tc}</span>
              <div>
                <div className="font-mono text-xs text-stone-400">{act.lens}</div>
                <p className="mt-2 text-base text-stone-200">{act.desc}</p>
              </div>
            </div>
          </div>
        </section>
      )}

      {enabled("credits") && (
        <section id="credits" className="border-t border-white/10 px-6 py-24 md:px-12">
          <div className="mx-auto max-w-5xl">
            <p className="mb-6 font-mono text-xs tracking-[0.22em]" style={{ color: CONFIG.accentColor }}>03 / CREDITS</p>
            <div className="grid gap-px bg-white/15 md:grid-cols-2">
              {CREDITS.map((c) => (
                <div key={c.role} className="flex items-baseline justify-between bg-[#050507] p-6">
                  <span className="font-mono text-xs text-stone-400">{c.role}</span>
                  <span className="text-base">{c.name}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {enabled("cta") && (
        <section id="cta" className="border-t border-white/10 px-6 pb-24 pt-24 text-center md:px-12">
          <h2 className="text-3xl font-semibold md:text-5xl">灯光渐暗，胶片机即将启动</h2>
          <button
            type="button"
            className="mt-8 px-8 py-3.5 text-xs tracking-[0.2em] text-white"
            style={{ backgroundColor: CONFIG.accentColor }}
          >
            {CONFIG.ctaText} ↗
          </button>
          <footer className="mx-auto mt-16 flex max-w-5xl justify-between border-t border-white/10 pt-6 font-mono text-xs text-stone-500">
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

  if (templateId === "fashion") {
    return `import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const CONFIG = ${serializedConfig} as const;

const SEASONS = [
  {
    id: "ss26",
    label: "2026 春夏 · 素丝",
    brief: "以未漂染重磅桑蚕丝与极简建筑肩线为核心，在纯白画廊光线下呈现失重般的雕塑垂坠感。",
    looks: [
      { no: "SS26 · LOOK 01", name: "斜裁象牙白桑蚕丝长袍", fabric: "40 姆米双宫真丝 · 68 工时" },
      { no: "SS26 · LOOK 07", name: "雕塑感立领精纺羊毛大衣", fabric: "Super 180s 澳毛 · 92 工时" },
      { no: "SS26 · LOOK 14", name: "单褶几何阔腿礼服套装", fabric: "真丝羊毛混纺 · 74 工时" },
    ],
  },
  {
    id: "aw26",
    label: "2026 秋冬 · 曜黑",
    brief: "通过哑光羊绒、漆面真丝与暗绯红内衬构筑高反差冬日高定廓形。",
    looks: [
      { no: "AW26 · LOOK 02", name: "双面羊绒茧形斗篷大衣", fabric: "100% 阿拉善白羊绒 · 110 工时" },
      { no: "AW26 · LOOK 09", name: "高领针织与塔夫绸雕塑半裙", fabric: "精纺美利奴 + 里昂塔夫绸 · 64 工时" },
      { no: "AW26 · LOOK 18", name: "曜石黑缎面驳领吸烟装", fabric: "重磅公爵缎 · 86 工时" },
    ],
  },
  {
    id: "capsule",
    label: "高定胶囊 · 绯红",
    brief: "限量 15 件独立编号藏品，向东方朱砂与巴黎高定立体剪裁传统致意。",
    looks: [
      { no: "CAPSULE · NO. 01", name: "朱砂绯红手推褶晚礼服", fabric: "植物染真丝欧根纱 · 180 工时" },
      { no: "CAPSULE · NO. 02", name: "纯白极简披风与绯红腰封", fabric: "双层重磅公爵缎 · 135 工时" },
      { no: "CAPSULE · NO. 03", name: "墨黑丝绒暗纹钉珠长裙", fabric: "真丝丝绒 · 4200 颗微珠 · 240 工时" },
    ],
  },
];

const ATELIER_CRAFTS = [
  { num: "CRAFT 01", title: "无省道建筑立体剪裁", desc: "首席版师于 1:1 定制白胚人台直接大头针塑形，平均历经 38 次试坯。" },
  { num: "CRAFT 02", title: "重磅桑蚕丝手推微褶", desc: "40 姆米真丝手工定型 240 道建筑折痕，兼具锋利度与柔韧垂感。" },
  { num: "CRAFT 03", title: "暗纹绯红丝线手工钉珠", desc: "法式钩针于领缘与暗褶处点缀哑光黑曜石微珠，每件独立编号签章。" },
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
  const [seasonIdx, setSeasonIdx] = useState(0);
  const [craftIdx, setCraftIdx] = useState(0);
  const enabled = (key: string) =>
    (CONFIG.enabledSections as Record<string, boolean>)[key] !== false;
  const speed = Math.max(0.25, Math.min(3, CONFIG.motionSpeed || 1));

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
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
        yPercent: 108,
        opacity: 0,
        duration: 0.9 / speed,
        stagger: 0.042 / speed,
        ease: "power3.out",
      });
    },
    { scope: rootRef }
  );

  const words = segmentChinese(CONFIG.heroTitle);
  const season = SEASONS[seasonIdx];

  return (
    <div ref={rootRef} className="min-h-screen bg-[#FFFFFF] text-[#0A0A0A]">
      <header className="fixed inset-x-0 top-0 z-40 flex items-center justify-between border-b border-black/10 bg-white/90 px-6 py-4 backdrop-blur-md md:px-12">
        <div className="flex items-center gap-2.5 text-sm font-bold tracking-[0.2em]">
          <span className="inline-block h-2 w-2" style={{ backgroundColor: CONFIG.accentColor }} />
          {CONFIG.brandName}
        </div>
        <nav className="hidden gap-7 font-mono text-xs tracking-widest text-neutral-500 md:flex">
          {enabled("collection") && <a href="#collection">01 LOOKBOOK</a>}
          {enabled("atelier") && <a href="#atelier">02 ATELIER</a>}
          {enabled("cta") && <a href="#cta">03 SALON</a>}
        </nav>
      </header>

      {enabled("hero") && (
        <section className="mx-auto flex min-h-screen max-w-6xl flex-col justify-between px-6 pb-16 pt-28 md:px-12">
          <div className="flex flex-wrap justify-between gap-2 border-b border-black/10 pb-4 font-mono text-xs tracking-[0.18em] text-neutral-500">
            <span>HAUTE COUTURE · SHANGHAI / PARIS</span>
            <span style={{ color: CONFIG.accentColor }}>PURE GALLERY EDITION</span>
          </div>
          <h1 className="my-12 max-w-4xl font-serif text-4xl font-medium leading-tight md:text-7xl">
            {words.map((w, i) => (
              <span key={i} className="inline-block overflow-hidden align-bottom">
                <span className="hero-word inline-block">{w}</span>
              </span>
            ))}
          </h1>
          <div className="flex flex-wrap items-end justify-between gap-6 border-t border-black/10 pt-6">
            <p className="max-w-xl text-sm leading-loose text-neutral-600 md:text-base">{CONFIG.heroSubtitle}</p>
            <a
              href="#collection"
              className="bg-[#0A0A0A] px-8 py-4 text-xs font-semibold tracking-[0.2em] text-white transition hover:opacity-90"
            >
              {CONFIG.ctaText} ↗
            </a>
          </div>
        </section>
      )}

      {enabled("collection") && (
        <section id="collection" className="border-t border-black/10 px-6 py-24 md:px-12">
          <div className="mx-auto max-w-6xl">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="mb-2 font-mono text-xs tracking-[0.2em]" style={{ color: CONFIG.accentColor }}>
                  01 / 3-SEASON LOOKBOOK
                </p>
                <h2 className="font-serif text-3xl font-medium md:text-5xl">三季高级定制造型档案</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {SEASONS.map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSeasonIdx(i)}
                    className={\`border px-4 py-2 text-xs tracking-widest transition \${
                      seasonIdx === i
                        ? "border-[#0A0A0A] bg-[#0A0A0A] text-white"
                        : "border-black/15 text-neutral-500"
                    }\`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
            <p
              className="mb-8 border-l-2 bg-[#F7F6F4] px-5 py-4 text-sm leading-relaxed text-neutral-700"
              style={{ borderColor: CONFIG.accentColor }}
            >
              {season.brief}
            </p>
            <div className="grid gap-6 md:grid-cols-3">
              {season.looks.map((look) => (
                <article key={look.no} className="border border-black/10 bg-white">
                  <div className="flex aspect-[3/4] items-end bg-[#F7F6F4] p-6">
                    <span className="font-mono text-xs tracking-[0.18em]" style={{ color: CONFIG.accentColor }}>
                      {look.no}
                    </span>
                  </div>
                  <div className="p-5">
                    <h3 className="font-serif text-lg font-medium">{look.name}</h3>
                    <p className="mt-1 text-xs text-neutral-500">{look.fabric}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {enabled("atelier") && (
        <section id="atelier" className="border-t border-black/10 px-6 py-24 md:px-12">
          <div className="mx-auto max-w-6xl">
            <p className="mb-2 font-mono text-xs tracking-[0.2em]" style={{ color: CONFIG.accentColor }}>
              02 / ATELIER SAVOIR-FAIRE
            </p>
            <h2 className="mb-8 font-serif text-3xl font-medium md:text-5xl">高定工坊手艺与立体剪裁</h2>
            <div className="grid border border-black/10 md:grid-cols-3">
              {ATELIER_CRAFTS.map((c, i) => (
                <button
                  key={c.num}
                  type="button"
                  onClick={() => setCraftIdx(i)}
                  className={\`border-b border-black/10 p-8 text-left transition md:border-b-0 md:border-r last:border-0 \${
                    craftIdx === i ? "bg-[#0A0A0A] text-white" : "bg-white text-[#0A0A0A]"
                  }\`}
                >
                  <div className="font-mono text-xs tracking-widest opacity-70">{c.num}</div>
                  <div className="mt-3 font-serif text-xl">{c.title}</div>
                  <p className="mt-3 text-sm leading-relaxed opacity-80">{c.desc}</p>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {enabled("cta") && (
        <section id="cta" className="border-t border-black/10 px-6 py-24 md:px-12">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 bg-[#0A0A0A] p-12 text-white">
            <h2 className="font-serif text-2xl font-medium md:text-4xl">一对一高定量体与私享沙龙预约</h2>
            <button
              type="button"
              className="px-8 py-4 text-xs font-semibold tracking-[0.2em] text-white"
              style={{ backgroundColor: CONFIG.accentColor }}
            >
              {CONFIG.ctaText} ↗
            </button>
          </div>
          <footer className="mx-auto mt-12 flex max-w-6xl justify-between border-t border-black/10 pt-6 font-mono text-xs text-neutral-500">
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

  if (templateId === "gallery") {
    return `import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const CONFIG = ${serializedConfig} as const;

const HALLS = [
  {
    id: "hall-1",
    label: "一号展厅 · 空间与光",
    note: "聚焦自然光与建筑几何关系，三件作品依靠天窗漫射呈现层次。",
    works: [
      { artist: "林序之 · 2024", title: "《午后天窗 No. 04》", spec: "布面矿物颜料 · 180 × 135 cm", guide: "以十三层稀薄矿物颜料还原北向天窗投射于石灰墙上的灰白梯度。" },
      { artist: "周岚 · 2025", title: "《折射与余白》", spec: "光学玻璃、铝板 · 140 × 105 cm", guide: "夹层光学玻璃随观者步移折射极细微冷暖偏移，令空白成为画面。" },
      { artist: "陈默白 · 2023", title: "《灰墙上的第三种白》", spec: "石膏、亚麻布 · 160 × 120 cm", guide: "不同目数天然石膏粉呈现由哑光至微光的连续过渡。" },
    ],
  },
  {
    id: "hall-2",
    label: "二号展厅 · 单色秩序",
    note: "以群青与炭黑单色系为主轴，探讨色域在白盒空间中的视觉重力。",
    works: [
      { artist: "沈砚 · 2025", title: "《群青深度 #11》", spec: "青金石色粉、木板 · 150 × 112 cm", guide: "无光泽树脂保留青金石颗粒吸光特性，在白墙中央构筑深邃引力场。" },
      { artist: "顾清河 · 2024", title: "《平行线秩序 VII》", spec: "铅笔、棉纸 · 120 × 90 cm", guide: "480 条等距手工石墨线在理性网格中保留手腕呼吸微颤。" },
      { artist: "陆知年 · 2026", title: "《墨块与呼吸》", spec: "松烟墨、宣纸裱板 · 170 × 128 cm", guide: "以几何色块重塑松烟墨韵，连接东方水墨与极简主义。" },
    ],
  },
  {
    id: "hall-3",
    label: "三号展厅 · 静默装置",
    note: "三件跨媒介空间装置档案，结合声场、洞石与镜像水面。",
    works: [
      { artist: "白盒声音小组 · 2026", title: "《440Hz 的寂静悬锤》", spec: "黄铜、钢索 · 空间装置", guide: "六米黄铜悬锤每分钟释放一次低频共振，提示空间的物理存在。" },
      { artist: "许闻声 · 2025", title: "《石材剖面与光隙》", spec: "罗马洞石、LED · 220 × 80 cm", guide: "两块未抛光洞石间保留 18mm 光隙，宛如建筑切开的一瞬。" },
      { artist: "宋微尘 · 2026", title: "《无题（镜像地平线）》", spec: "不锈钢、水盘 · 300 × 150 cm", guide: "浅水盘与展厅地面齐平，完整倒映上方白色穹顶。" },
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
  const [hallIdx, setHallIdx] = useState(0);
  const [selectedWork, setSelectedWork] = useState<(typeof HALLS)[number]["works"][number] | null>(null);
  const enabled = (key: string) =>
    (CONFIG.enabledSections as Record<string, boolean>)[key] !== false;
  const speed = Math.max(0.25, Math.min(3, CONFIG.motionSpeed || 1));

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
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
        yPercent: 108,
        opacity: 0,
        duration: 0.9 / speed,
        stagger: 0.042 / speed,
        ease: "power3.out",
      });
    },
    { scope: rootRef }
  );

  const words = segmentChinese(CONFIG.heroTitle);
  const hall = HALLS[hallIdx];

  return (
    <div ref={rootRef} className="min-h-screen bg-[#F7F7F5] text-[#111111]">
      <header className="fixed inset-x-0 top-0 z-40 flex items-center justify-between border-b border-black/10 bg-[#F7F7F5]/90 px-6 py-4 backdrop-blur-md md:px-12">
        <div className="flex items-center gap-2.5 text-sm font-bold tracking-[0.14em]">
          <span className="inline-block h-2.5 w-2.5" style={{ backgroundColor: CONFIG.accentColor }} />
          {CONFIG.brandName}
        </div>
        <nav className="hidden gap-7 font-mono text-xs text-neutral-500 md:flex">
          {enabled("halls") && <a href="#halls">01 HALLS</a>}
          {enabled("curatorial") && <a href="#curatorial">02 CURATORIAL</a>}
          {enabled("cta") && <a href="#cta">03 VISIT</a>}
        </nav>
      </header>

      {enabled("hero") && (
        <section className="mx-auto flex min-h-screen max-w-6xl flex-col justify-between px-6 pb-16 pt-28 md:px-12">
          <div className="flex flex-wrap justify-between gap-2 border-b border-black/10 pb-4 font-mono text-xs tracking-[0.16em] text-neutral-500">
            <span>WHITE CUBE CONTEMPORARY ART MUSEUM</span>
            <span style={{ color: CONFIG.accentColor }}>2026.05.01 — 2026.10.18</span>
          </div>
          <h1 className="my-12 max-w-4xl text-4xl font-semibold leading-tight tracking-tight md:text-7xl">
            {words.map((w, i) => (
              <span key={i} className="inline-block overflow-hidden align-bottom">
                <span className="hero-word inline-block">{w}</span>
              </span>
            ))}
          </h1>
          <div className="flex flex-wrap items-end justify-between gap-6 border-t border-black/10 pt-6">
            <p className="max-w-xl text-sm leading-loose text-neutral-600 md:text-base">{CONFIG.heroSubtitle}</p>
            <a
              href="#halls"
              className="bg-[#111111] px-8 py-4 text-xs font-semibold tracking-[0.14em] text-white"
            >
              {CONFIG.ctaText} ↗
            </a>
          </div>
        </section>
      )}

      {enabled("halls") && (
        <section id="halls" className="border-t border-black/10 px-6 py-24 md:px-12">
          <div className="mx-auto max-w-6xl">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="mb-2 font-mono text-xs tracking-[0.18em]" style={{ color: CONFIG.accentColor }}>
                  01 / 3-HALL CURATORIAL GUIDE
                </p>
                <h2 className="text-3xl font-semibold md:text-5xl">三展厅策展导览与语音灯箱</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {HALLS.map((h, i) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => setHallIdx(i)}
                    className={\`border px-4 py-2 text-xs transition \${
                      hallIdx === i ? "text-white" : "border-black/15 bg-white text-neutral-600"
                    }\`}
                    style={hallIdx === i ? { backgroundColor: CONFIG.accentColor, borderColor: CONFIG.accentColor } : undefined}
                  >
                    {h.label}
                  </button>
                ))}
              </div>
            </div>
            <p className="mb-10 max-w-2xl text-sm leading-relaxed text-neutral-600">{hall.note}</p>
            <div className="grid gap-8 md:grid-cols-3">
              {hall.works.map((w) => (
                <article
                  key={w.title}
                  onClick={() => setSelectedWork(w)}
                  className="cursor-pointer space-y-4"
                >
                  <div className="border border-black/10 bg-white p-[14px] shadow-md transition hover:-translate-y-1">
                    <div className="flex aspect-[4/3] items-end bg-[#ECECE7] p-5">
                      <span className="font-mono text-xs" style={{ color: CONFIG.accentColor }}>
                        ♪ 语音导览
                      </span>
                    </div>
                  </div>
                  <div className="border-l-2 border-black/15 pl-3.5">
                    <div className="text-xs text-neutral-500">{w.artist}</div>
                    <h3 className="text-base font-semibold">{w.title}</h3>
                    <p className="font-mono text-[11px] text-neutral-500">{w.spec}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {enabled("curatorial") && (
        <section id="curatorial" className="border-t border-black/10 px-6 py-24 md:px-12">
          <div className="mx-auto max-w-6xl">
            <p className="mb-4 font-mono text-xs tracking-[0.2em]" style={{ color: CONFIG.accentColor }}>
              02 / CURATORIAL ESSAY
            </p>
            <p className="max-w-3xl text-2xl font-medium leading-relaxed md:text-4xl">
              当白墙退后至纯粹的尺度与光线，作品便不再是被解释的对象，而成为观者感知时间、呼吸与寂静的容器。
            </p>
          </div>
        </section>
      )}

      {enabled("cta") && (
        <section id="cta" className="border-t border-black/10 px-6 py-24 md:px-12">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 border border-black/10 bg-white p-10">
            <h2 className="text-2xl font-semibold md:text-4xl">预约分时段入馆与策展人导览</h2>
            <button
              type="button"
              className="px-8 py-4 text-xs font-semibold tracking-widest text-white"
              style={{ backgroundColor: CONFIG.accentColor }}
            >
              {CONFIG.ctaText} ↗
            </button>
          </div>
          <footer className="mx-auto mt-12 flex max-w-6xl justify-between border-t border-black/10 pt-6 font-mono text-xs text-neutral-500">
            <span>© {new Date().getFullYear()} {CONFIG.brandName}</span>
            <span>Exported from Motion Studio V2</span>
          </footer>
        </section>
      )}

      {selectedWork && (
        <div
          onClick={() => setSelectedWork(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl border border-black/15 bg-white p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="font-mono text-xs" style={{ color: CONFIG.accentColor }}>
                  AUDIO GUIDE LIGHTBOX
                </div>
                <h3 className="mt-1 text-2xl font-semibold">{selectedWork.title}</h3>
                <p className="mt-1 font-mono text-xs text-neutral-500">
                  {selectedWork.artist} · {selectedWork.spec}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedWork(null)}
                className="border border-black/15 px-3 py-1 font-mono text-xs"
              >
                ESC
              </button>
            </div>
            <p className="mt-6 text-sm leading-loose text-neutral-700">{selectedWork.guide}</p>
          </div>
        </div>
      )}
    </div>
  );
}
`;
  }

  if (templateId === "spatial-3d") {
    return `import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const CONFIG = ${serializedConfig} as const;

const RIGS = [
  { id: "ortho", label: "正交立面 50mm", lens: "50mm", pitch: 0.25 },
  { id: "axon", label: "轴测鸟瞰 35mm", lens: "35mm", pitch: 0.8 },
  { id: "low", label: "广角低机位 24mm", lens: "24mm", pitch: -0.45 },
] as const;

const CHAPTERS = [
  { code: "CH.01 · Z = -12.0m", title: "序幕 · 静默体量", desc: "全屏常驻 3D 摄影机雕塑空间，滚动驱动 Z 轴景深推拉。" },
  { code: "CH.02 · Z = -24.5m", title: "折射 · 空间切面", desc: "四角建筑十字星标 HUD 实时追踪视点坐标与镜头焦段。" },
  { code: "CH.03 · Z = -38.0m", title: "声场 · 材质共鸣", desc: "深空石墨基底搭配品牌强调色地平光束，兼顾 60fps 与低功耗。" },
  { code: "CH.04 · Z = -52.0m", title: "边界 · 无限透视", desc: "滚动抵达最深景深后平滑衔接多机位雕塑展陈。" },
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
  const [rigIdx, setRigIdx] = useState(0);
  const [depthMeters, setDepthMeters] = useState(12.0);
  const enabled = (key: string) =>
    (CONFIG.enabledSections as Record<string, boolean>)[key] !== false;
  const speed = Math.max(0.25, Math.min(3, CONFIG.motionSpeed || 1));

  useEffect(() => {
    const onScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      setDepthMeters(12 + p * 40);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return () => window.removeEventListener("scroll", onScroll);
    }
    const lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      window.removeEventListener("scroll", onScroll);
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  useGSAP(
    () => {
      gsap.from(".hero-word", {
        yPercent: 110,
        opacity: 0,
        duration: 0.9 / speed,
        stagger: 0.042 / speed,
        ease: "power3.out",
      });
    },
    { scope: rootRef }
  );

  const words = segmentChinese(CONFIG.heroTitle);
  const activeRig = RIGS[rigIdx];

  return (
    <div ref={rootRef} className="min-h-screen bg-[#0A0B0D] text-[#F4F2ED]">
      <header className="fixed inset-x-0 top-0 z-40 flex items-center justify-between border-b border-white/15 bg-[#0A0B0D]/70 px-6 py-4 backdrop-blur-md md:px-12">
        <div className="flex items-center gap-2.5 text-sm font-bold tracking-widest">
          <span className="inline-block h-2 w-2" style={{ backgroundColor: CONFIG.accentColor }} />
          {CONFIG.brandName}
        </div>
        <div className="font-mono text-xs text-neutral-400">
          CAM Z: -{depthMeters.toFixed(1)}m · {activeRig.lens}
        </div>
      </header>

      {enabled("hero") && (
        <section className="mx-auto flex min-h-screen max-w-6xl flex-col justify-end px-6 pb-20 pt-28 md:px-12">
          <p className="mb-4 font-mono text-xs tracking-[0.2em]" style={{ color: CONFIG.accentColor }}>
            SPATIAL CAMERA ENGINE · 00 / ENTRANCE
          </p>
          <h1 className="max-w-4xl text-4xl font-bold leading-tight md:text-7xl">
            {words.map((w, i) => (
              <span key={i} className="inline-block overflow-hidden align-bottom">
                <span className="hero-word inline-block">{w}</span>
              </span>
            ))}
          </h1>
          <div className="mt-10 flex flex-wrap items-end justify-between gap-6">
            <p className="max-w-xl text-base leading-relaxed text-neutral-400">{CONFIG.heroSubtitle}</p>
            <a
              href="#cta"
              className="inline-flex items-center gap-3 px-7 py-4 text-sm font-bold text-[#0A0B0D]"
              style={{ backgroundColor: CONFIG.accentColor }}
            >
              {CONFIG.ctaText} ↗
            </a>
          </div>
        </section>
      )}

      {enabled("chapters") && (
        <section id="chapters" className="border-t border-white/15 px-6 py-24 md:px-12">
          <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-2">
            {CHAPTERS.map((ch) => (
              <article key={ch.code} className="border border-white/15 bg-white/[0.02] p-8">
                <div className="font-mono text-xs" style={{ color: CONFIG.accentColor }}>{ch.code}</div>
                <h2 className="mt-3 text-2xl font-bold">{ch.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-neutral-400">{ch.desc}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {enabled("showcase") && (
        <section id="showcase" className="border-t border-white/15 px-6 py-24 md:px-12">
          <div className="mx-auto max-w-6xl">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
              <h2 className="text-3xl font-bold md:text-5xl">雕塑机位切换</h2>
              <div className="flex flex-wrap gap-2">
                {RIGS.map((r, i) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRigIdx(i)}
                    className="border px-4 py-2 font-mono text-xs"
                    style={{
                      borderColor: rigIdx === i ? CONFIG.accentColor : "rgba(255,255,255,0.16)",
                      color: rigIdx === i ? CONFIG.accentColor : "#A3A3A3",
                    }}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="border border-white/15 p-10 font-mono text-sm text-neutral-300">
              当前激活机位：{activeRig.label}（俯仰角 {activeRig.pitch} rad · 实时景深 -{depthMeters.toFixed(1)}m）
            </div>
          </div>
        </section>
      )}

      {enabled("cta") && (
        <section id="cta" className="border-t border-white/15 px-6 py-24 md:px-12">
          <div className="mx-auto max-w-6xl">
            <h2 className="mb-8 text-3xl font-bold md:text-5xl">开启品牌三维空间雕塑体验</h2>
            <button
              type="button"
              className="px-8 py-4 text-sm font-bold text-[#0A0B0D]"
              style={{ backgroundColor: CONFIG.accentColor }}
            >
              {CONFIG.ctaText} ↗
            </button>
            <footer className="mt-16 flex justify-between border-t border-white/15 pt-6 font-mono text-xs text-neutral-500">
              <span>© {new Date().getFullYear()} {CONFIG.brandName}</span>
              <span>Exported from Motion Studio V3</span>
            </footer>
          </div>
        </section>
      )}
    </div>
  );
}
`;
  }

  if (templateId === "infinite-portfolio") {
    return `import { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

const CONFIG = ${serializedConfig} as const;

const WORKS = [
  { id: 0, cat: "spatial", title: "Gufram 精神 · 可玩雕塑展厅", tag: "WebGL 物理材质 / 2026", x: 60, y: 40 },
  { id: 1, cat: "object", title: "声律 SL-01 工业声学控制台", tag: "3D 硬件交互 / 2026", x: 380, y: 30 },
  { id: 2, cat: "editorial", title: "器物志 · 中文排印互动季刊", tag: "Intl.Segmenter / 2025", x: 700, y: 80 },
  { id: 3, cat: "spatial", title: "筑境空间 · 瑞士三层图纸漫游", tag: "建筑可视化 / 2025", x: 200, y: 310 },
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
  const [offset, setOffset] = useState({ x: 20, y: 20 });
  const [scale, setScale] = useState(1);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const enabled = (key: string) =>
    (CONFIG.enabledSections as Record<string, boolean>)[key] !== false;
  const speed = Math.max(0.25, Math.min(3, CONFIG.motionSpeed || 1));

  useGSAP(
    () => {
      gsap.from(".hero-word", {
        yPercent: 110,
        opacity: 0,
        duration: 0.85 / speed,
        stagger: 0.04 / speed,
        ease: "power3.out",
      });
    },
    { scope: rootRef }
  );

  const words = segmentChinese(CONFIG.heroTitle);

  return (
    <div ref={rootRef} className="min-h-screen bg-[#EFECE6] text-[#141413]">
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-black/15 bg-[#EFECE6]/90 px-6 py-4 backdrop-blur-md md:px-12">
        <div className="flex items-center gap-2.5 text-sm font-bold tracking-wider">
          <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CONFIG.accentColor }} />
          {CONFIG.brandName}
        </div>
        <div className="flex items-center gap-2 font-mono text-xs">
          <button type="button" onClick={() => setScale((s) => Math.max(0.6, +(s - 0.15).toFixed(2)))} className="border border-black/20 px-2.5 py-1">−</button>
          <span>{Math.round(scale * 100)}%</span>
          <button type="button" onClick={() => setScale((s) => Math.min(1.6, +(s + 0.15).toFixed(2)))} className="border border-black/20 px-2.5 py-1">+</button>
          <button type="button" onClick={() => { setOffset({ x: 20, y: 20 }); setScale(1); }} className="border border-black/20 px-2.5 py-1">复位</button>
        </div>
      </header>

      {enabled("canvas") && (
        <section className="border-b border-black/15 px-6 py-10 md:px-12">
          <h1 className="max-w-4xl text-3xl font-bold leading-tight md:text-5xl">
            {words.map((w, i) => (
              <span key={i} className="inline-block overflow-hidden align-bottom">
                <span className="hero-word inline-block">{w}</span>
              </span>
            ))}
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-neutral-600">{CONFIG.heroSubtitle}</p>
          <div
            onPointerDown={(e) => setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y })}
            onPointerMove={(e) => { if (dragStart) setOffset({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y }); }}
            onPointerUp={() => setDragStart(null)}
            onPointerLeave={() => setDragStart(null)}
            className="relative mt-6 h-[520px] cursor-grab overflow-hidden border border-black/15 bg-[#FAF8F4] select-none active:cursor-grabbing"
          >
            <div
              className="absolute left-0 top-0 h-[620px] w-[1040px] origin-top-left"
              style={{ transform: \`translate3d(\${offset.x}px,\${offset.y}px,0) scale(\${scale})\` }}
            >
              {WORKS.map((w) => (
                <article
                  key={w.id}
                  style={{ left: w.x, top: w.y }}
                  className="absolute w-64 border border-black/15 bg-white p-4 shadow-md"
                >
                  <div className="mb-3 h-32 p-3 font-mono text-xs text-white" style={{ background: \`linear-gradient(135deg,#18181B,\${CONFIG.accentColor})\` }}>
                    0{w.id + 1} / {w.cat.toUpperCase()}
                  </div>
                  <h3 className="font-semibold">{w.title}</h3>
                  <p className="mt-1 text-xs text-neutral-500">{w.tag}</p>
                </article>
              ))}
            </div>
            <div className="pointer-events-none absolute bottom-3 left-3 bg-black/80 px-3 py-1 font-mono text-xs text-white">
              X: {Math.round(offset.x)} · Y: {Math.round(offset.y)} · 按住拖拽画布
            </div>
          </div>
        </section>
      )}

      {enabled("dossier") && (
        <section id="dossier" className="border-b border-black/15 px-6 py-20 md:px-12">
          <div className="mx-auto max-w-6xl">
            <h2 className="mb-6 text-3xl font-bold">触感互动简历与能力矩阵</h2>
            <p className="max-w-2xl text-sm leading-relaxed text-neutral-600">
              专注电影级非 PPT 交互画布、WebGL 实时空间与中文排印工程，兼顾视觉辨识度与 60fps 流畅度。
            </p>
          </div>
        </section>
      )}

      {enabled("contact") && (
        <section id="contact" className="px-6 py-20 md:px-12">
          <div className="mx-auto max-w-6xl">
            <h2 className="mb-6 text-3xl font-bold">一起打造真正好玩的作品集体验</h2>
            <button
              type="button"
              className="px-7 py-3.5 text-sm font-semibold text-white"
              style={{ backgroundColor: CONFIG.accentColor }}
            >
              {CONFIG.ctaText} ↗
            </button>
            <footer className="mt-14 flex justify-between border-t border-black/15 pt-6 font-mono text-xs text-neutral-500">
              <span>© {new Date().getFullYear()} {CONFIG.brandName}</span>
              <span>Exported from Motion Studio V3</span>
            </footer>
          </div>
        </section>
      )}
    </div>
  );
}
`;
  }

  if (templateId === "particle-morph") {
    return `import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const CONFIG = ${serializedConfig} as const;

const FORMATIONS = [
  { id: 0, label: "01 星云星环", desc: "双旋臂对数螺旋分布，微粒绕中心引力井公转并响应指针扰动。" },
  { id: 1, label: "02 莫比乌斯环", desc: "单侧连续曲面拓扑，呈现无始无终的扭转环带与空间纵深。" },
  { id: 2, label: "03 量子球体", desc: "黄金角斐波那契球面均匀采样，辅以外层轨道星环共振。" },
  { id: 3, label: "04 流体声波", desc: "二维谐波干涉矩阵，粒子随相位实时起伏形成声学浪涌。" },
];

export default function App() {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [formation, setFormation] = useState(0);
  const formationRef = useRef(0);
  const enabled = (key: string) =>
    (CONFIG.enabledSections as Record<string, boolean>)[key] !== false;
  const speed = Math.max(0.25, Math.min(3, CONFIG.motionSpeed || 1));

  useEffect(() => {
    formationRef.current = formation;
  }, [formation]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const count = window.innerWidth < 768 ? 280 : 560;
    const targets: [number, number, number][][] = [[], [], [], []];
    const pts = Array.from({ length: count }, (_, i) => {
      const u = i / count;
      const arm = (i % 3) * ((Math.PI * 2) / 3);
      const rad = 0.25 + Math.pow(u, 0.72) * 1.65;
      const ang = arm + rad * 2.8;
      targets[0].push([Math.cos(ang) * rad, ((i % 9) - 4) * 0.05, Math.sin(ang) * rad]);
      const t = u * Math.PI * 2;
      const s = ((i % 16) / 16 - 0.5) * 0.55;
      const rM = 1.25 + s * Math.cos(t * 0.5);
      targets[1].push([rM * Math.cos(t), s * Math.sin(t * 0.5) * 1.4, rM * Math.sin(t)]);
      const yS = 1 - 2 * ((i + 0.5) / count);
      const rS = Math.sqrt(Math.max(0, 1 - yS * yS));
      const phi = i * 2.3999632;
      targets[2].push([Math.cos(phi) * rS * 1.25, yS * 1.25, Math.sin(phi) * rS * 1.25]);
      const side = Math.ceil(Math.sqrt(count));
      const gx = ((i % side) / side - 0.5) * 3;
      const gz = (Math.floor(i / side) / side - 0.5) * 3;
      targets[3].push([gx, Math.sin(gx * 2.2) * Math.cos(gz * 2.2) * 0.45, gz]);
      return {
        x: targets[0][i][0],
        y: targets[0][i][1],
        z: targets[0][i][2],
        tone: i % 3 === 0 ? CONFIG.accentColor : i % 3 === 1 ? "#A78BFA" : "#F8FAFC",
      };
    });
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
      canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);
    let raf = 0;
    const start = performance.now();
    const render = (now: number) => {
      raf = requestAnimationFrame(render);
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.fillStyle = "rgba(5,7,13,0.28)";
      ctx.fillRect(0, 0, w, h);
      const t = ((now - start) / 1000) * 0.45 * speed;
      const cosY = Math.cos(t);
      const sinY = Math.sin(t);
      const sc = Math.min(w, h) * 0.34;
      const list = targets[formationRef.current];
      for (let i = 0; i < count; i++) {
        const p = pts[i];
        const tgt = list[i];
        p.x += (tgt[0] - p.x) * 0.065;
        p.y += (tgt[1] - p.y) * 0.065;
        p.z += (tgt[2] - p.z) * 0.065;
        const x1 = p.x * cosY - p.z * sinY;
        const z1 = p.x * sinY + p.z * cosY;
        const persp = 3.6 / (4.4 + z1);
        ctx.fillStyle = p.tone;
        ctx.globalAlpha = Math.max(0.2, Math.min(0.95, persp));
        ctx.beginPath();
        ctx.arc(w * 0.5 + x1 * sc * persp, h * 0.5 + p.y * sc * persp, 1.8 * persp, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    raf = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [speed]);

  useGSAP(() => {}, { scope: rootRef });

  return (
    <div ref={rootRef} className="relative min-h-screen bg-[#05070D] text-[#F8FAFC]">
      <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 h-full w-full" />
      <header className="fixed inset-x-0 top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#05070D]/70 px-6 py-4 backdrop-blur-md md:px-12">
        <div className="flex items-center gap-2.5 text-sm font-semibold tracking-wider">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CONFIG.accentColor }} />
          {CONFIG.brandName}
        </div>
        <nav className="hidden gap-6 text-xs text-slate-400 md:flex">
          {enabled("stage") && <a href="#stage">粒子宇宙</a>}
          {enabled("formations") && <a href="#formations">几何形态</a>}
          {enabled("cta") && <a href="#cta">联络共创</a>}
        </nav>
      </header>

      <main className="relative z-10">
        {enabled("stage") && (
          <section id="stage" className="mx-auto flex min-h-screen max-w-6xl flex-col justify-between px-6 pb-12 pt-28 md:px-12">
            <div>
              <p className="mb-4 text-xs tracking-[0.2em]" style={{ color: CONFIG.accentColor }}>
                AETHER PARTICLE FIELD · REALTIME 3D MORPH
              </p>
              <h1 className="max-w-3xl text-4xl font-bold leading-tight md:text-7xl">{CONFIG.heroTitle}</h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300">{CONFIG.heroSubtitle}</p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#080C16]/75 p-4 backdrop-blur-md">
              <div className="flex flex-wrap gap-2">
                {FORMATIONS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFormation(f.id)}
                    className="rounded-full border px-4 py-2 text-xs font-medium transition"
                    style={
                      formation === f.id
                        ? { backgroundColor: CONFIG.accentColor, borderColor: CONFIG.accentColor, color: "#05070D" }
                        : { borderColor: "rgba(255,255,255,0.14)", color: "#CBD5E1" }
                    }
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <span className="font-mono text-xs text-slate-400">{FORMATIONS[formation].label}</span>
            </div>
          </section>
        )}

        {enabled("formations") && (
          <section id="formations" className="border-t border-white/10 px-6 py-24 md:px-12">
            <div className="mx-auto grid max-w-6xl gap-5 md:grid-cols-4">
              {FORMATIONS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFormation(f.id)}
                  className="rounded-xl border border-white/10 bg-[#0A0E1A]/75 p-5 text-left transition hover:border-white/30"
                >
                  <div className="text-xs font-mono" style={{ color: CONFIG.accentColor }}>{f.label}</div>
                  <p className="mt-3 text-sm leading-relaxed text-slate-300">{f.desc}</p>
                </button>
              ))}
            </div>
          </section>
        )}

        {enabled("cta") && (
          <section id="cta" className="border-t border-white/10 px-6 py-24 md:px-12">
            <div className="mx-auto max-w-6xl">
              <h2 className="mb-6 text-3xl font-bold md:text-5xl">让品牌叙事在实时粒子场中苏醒</h2>
              <button
                type="button"
                className="rounded-full px-8 py-4 text-sm font-bold text-[#05070D]"
                style={{ backgroundColor: CONFIG.accentColor }}
              >
                {CONFIG.ctaText} ↗
              </button>
              <footer className="mt-16 flex justify-between border-t border-white/10 pt-6 text-xs text-slate-500">
                <span>© {new Date().getFullYear()} {CONFIG.brandName}</span>
                <span>星尘形变 · Motion Studio</span>
              </footer>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
`;
  }

  if (templateId === "morph-studio-3d") {
    return `import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

const CONFIG = ${serializedConfig} as const;

const LOOKS = [
  { id: "chrome", name: "液态铬银", color: "#E2E8F0", tint: "rgba(148,163,184,0.18)", metal: "0.96", rough: "0.08", ior: "1.52", temp: "6400K" },
  { id: "iridescent", name: "虹彩琉璃", color: "#C084FC", tint: "rgba(167,139,250,0.22)", metal: "0.35", rough: "0.05", ior: "2.18", temp: "5800K" },
  { id: "obsidian", name: "哑光黑曜", color: "#52525B", tint: "rgba(245,158,11,0.16)", metal: "0.22", rough: "0.68", ior: "1.45", temp: "3800K" },
  { id: "hologram", name: "全息霓虹", color: "#22D3EE", tint: "rgba(34,211,238,0.20)", metal: "0.80", rough: "0.15", ior: "1.80", temp: "7200K" },
  { id: "velvet-gold", name: "暖金丝绒", color: "#F59E0B", tint: "rgba(245,158,11,0.22)", metal: "0.88", rough: "0.26", ior: "1.62", temp: "3200K" },
];

export default function App() {
  const [lookIdx, setLookIdx] = useState(0);
  const enabled = (key: string) =>
    (CONFIG.enabledSections as Record<string, boolean>)[key] !== false;
  const active = LOOKS[lookIdx];

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  return (
    <div
      className="min-h-screen bg-[#0A0B0E] text-[#F4F4F5] transition-colors duration-500"
      style={{ backgroundImage: \`radial-gradient(circle at 55% 32%, \${active.tint}, transparent 55%)\` }}
    >
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#0A0B0E]/75 px-6 py-4 backdrop-blur-md md:px-12">
        <div className="flex items-center gap-2.5 text-sm font-semibold tracking-wider">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CONFIG.accentColor }} />
          {CONFIG.brandName}
        </div>
        <span className="font-mono text-xs text-zinc-400">LOOK · {active.name}</span>
      </header>

      {enabled("stage") && (
        <section id="stage" className="mx-auto flex min-h-[88vh] max-w-6xl flex-col justify-between px-6 py-16 md:px-12">
          <div className="grid items-center gap-10 md:grid-cols-2">
            <div>
              <p className="mb-3 text-xs tracking-[0.2em]" style={{ color: CONFIG.accentColor }}>
                FORMA 3D · REALTIME MATERIAL MORPH
              </p>
              <h1 className="text-4xl font-bold leading-tight md:text-6xl">{CONFIG.heroTitle}</h1>
              <p className="mt-5 text-base leading-relaxed text-zinc-400">{CONFIG.heroSubtitle}</p>
            </div>
            <div className="flex aspect-[4/3] items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03]">
              <div
                className="h-44 w-44 rounded-full border-2 transition-all duration-500"
                style={{
                  borderColor: active.color,
                  boxShadow: \`0 0 80px \${active.tint}, inset 0 0 36px \${active.tint}\`,
                  background: \`radial-gradient(circle at 35% 30%, \${active.color}55, transparent 70%)\`,
                }}
              />
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#12141B]/80 p-4 backdrop-blur-md">
            <div className="flex flex-wrap gap-2">
              {LOOKS.map((l, idx) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setLookIdx(idx)}
                  className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition"
                  style={
                    lookIdx === idx
                      ? { backgroundColor: "#F4F4F5", borderColor: "#F4F4F5", color: "#0A0B0E" }
                      : { borderColor: "rgba(255,255,255,0.14)", color: "#D4D4D8" }
                  }
                >
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: l.color }} />
                  {l.name}
                </button>
              ))}
            </div>
            <span className="font-mono text-xs text-zinc-400">TEMP {active.temp}</span>
          </div>
        </section>
      )}

      {enabled("wardrobe") && (
        <section id="wardrobe" className="border-t border-white/10 px-6 py-20 md:px-12">
          <div className="mx-auto grid max-w-6xl gap-4 md:grid-cols-4">
            {[
              { k: "金属度 METALNESS", v: active.metal },
              { k: "粗糙度 ROUGHNESS", v: active.rough },
              { k: "折射系数 IOR", v: active.ior },
              { k: "主光色温 KELVIN", v: active.temp },
            ].map((spec) => (
              <div key={spec.k} className="rounded-xl border border-white/10 bg-white/[0.02] p-5">
                <div className="text-xs text-zinc-400">{spec.k}</div>
                <div className="mt-2 font-mono text-2xl font-bold" style={{ color: CONFIG.accentColor }}>
                  {spec.v}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {enabled("cta") && (
        <section id="cta" className="border-t border-white/10 px-6 py-20 md:px-12">
          <div className="mx-auto max-w-6xl">
            <h2 className="mb-6 text-3xl font-bold">为品牌打造 3D 实时换肤展厅</h2>
            <button
              type="button"
              className="rounded-full px-8 py-4 text-sm font-bold text-[#0A0B0E]"
              style={{ backgroundColor: CONFIG.accentColor }}
            >
              {CONFIG.ctaText} ↗
            </button>
            <footer className="mt-14 flex justify-between border-t border-white/10 pt-6 text-xs text-zinc-500">
              <span>© {new Date().getFullYear()} {CONFIG.brandName}</span>
              <span>幻形工坊 · Motion Studio</span>
            </footer>
          </div>
        </section>
      )}
    </div>
  );
}
`;
  }

  if (templateId === "creator-persona") {
    return `import { useState } from "react";

const CONFIG = ${serializedConfig} as const;

const WORKS = [
  { title: "器物空间数字志", desc: "东方器物美学与滚动光影排版结合的交互式线上杂志。" },
  { title: "光场交互控制台", desc: "实时光学滤镜与零延迟响应的创意设计工具界面。" },
  { title: "声画演出视觉官网", desc: "将舞台光束与声波节拍转译为浏览器内实时交互体验。" },
  { title: "白盒数字美术馆", desc: "高留白策展框架与物理装裱视觉导览系统。" },
];

export default function App() {
  const [activeTab, setActiveTab] = useState("hero");
  const [copied, setCopied] = useState(false);
  const enabled = (key: string) =>
    (CONFIG.enabledSections as Record<string, boolean>)[key] !== false;

  const jump = (id: string) => {
    setActiveTab(id);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-[#07080C] pb-24 text-[#F4F4F8]">
      {enabled("hero") && (
        <section id="hero" className="mx-auto grid min-h-[88vh] max-w-6xl items-center gap-10 px-6 py-20 md:grid-cols-2 md:px-12">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs text-zinc-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400" /> 开放合作中
            </span>
            <h1 className="mt-5 text-4xl font-bold leading-tight md:text-6xl">{CONFIG.heroTitle}</h1>
            <p className="mt-5 text-base leading-relaxed text-zinc-400">{CONFIG.heroSubtitle}</p>
          </div>
          <div className="rounded-3xl border border-white/15 bg-white/[0.04] p-7 backdrop-blur-xl">
            <div className="flex items-center gap-4">
              <div
                className="flex h-16 w-16 items-center justify-center rounded-2xl text-2xl font-bold text-[#07080C]"
                style={{ backgroundColor: CONFIG.accentColor }}
              >
                {CONFIG.brandName.slice(0, 1)}
              </div>
              <div>
                <div className="text-lg font-bold">{CONFIG.brandName}</div>
                <div className="text-xs text-zinc-400">Creative Developer &amp; Interaction Designer</div>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap gap-2 text-xs text-zinc-300">
              {["WebGL / GLSL", "交互动效系统", "设计系统", "全栈原型"].map((t) => (
                <span key={t} className="rounded-full border border-white/10 px-3 py-1">{t}</span>
              ))}
            </div>
          </div>
        </section>
      )}

      {enabled("works") && (
        <section id="works" className="border-t border-white/10 px-6 py-20 md:px-12">
          <div className="mx-auto max-w-6xl">
            <h2 className="mb-8 text-3xl font-bold">精选代表作</h2>
            <div className="grid gap-5 md:grid-cols-2">
              {WORKS.map((w) => (
                <article key={w.title} className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
                  <h3 className="text-lg font-semibold">{w.title}</h3>
                  <p className="mt-2 text-sm text-zinc-400">{w.desc}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {enabled("contact") && (
        <section id="contact" className="border-t border-white/10 px-6 py-20 md:px-12">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 rounded-3xl border border-white/10 bg-white/[0.03] p-8">
            <div>
              <h2 className="text-2xl font-bold">发起创意与产品合作</h2>
              <p className="mt-2 text-sm text-zinc-400">hello@studio-lin.design</p>
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText("hello@studio-lin.design").catch(() => {});
                setCopied(true);
                window.setTimeout(() => setCopied(false), 2000);
              }}
              className="rounded-full px-7 py-3.5 text-sm font-bold text-[#07080C]"
              style={{ backgroundColor: CONFIG.accentColor }}
            >
              {copied ? "已复制邮箱 ✓" : CONFIG.ctaText}
            </button>
          </div>
        </section>
      )}

      <nav className="fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 gap-1.5 rounded-full border border-white/15 bg-[#0C0E16]/85 p-1.5 backdrop-blur-lg">
        {[
          { id: "hero", label: "关于我" },
          { id: "works", label: "代表作" },
          { id: "contact", label: "合作联络" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => jump(tab.id)}
            className="rounded-full px-4 py-2 text-xs font-medium transition"
            style={
              activeTab === tab.id
                ? { backgroundColor: CONFIG.accentColor, color: "#07080C" }
                : { color: "#A1A1AA" }
            }
          >
            {tab.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
`;
  }

  if (templateId === "prism-optics") {
    return `import { useState } from "react";

const CONFIG = ${serializedConfig} as const;

const MODES = [
  { id: "fluted", label: "长虹玻璃折射" },
  { id: "dither", label: "像素半调点阵" },
  { id: "mesh", label: "四色流体网格" },
];

export default function App() {
  const [mode, setMode] = useState("fluted");
  const [density, setDensity] = useState(56);
  const enabled = (key: string) =>
    (CONFIG.enabledSections as Record<string, boolean>)[key] !== false;

  return (
    <div className="min-h-screen bg-[#07090E] text-[#F1F5F9]">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#07090E]/75 px-6 py-4 backdrop-blur-md md:px-12">
        <div className="flex items-center gap-2.5 text-sm font-semibold tracking-wider">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CONFIG.accentColor }} />
          {CONFIG.brandName}
        </div>
        <span className="font-mono text-xs text-slate-400">OPTICS · {mode.toUpperCase()}</span>
      </header>

      {enabled("lens") && (
        <section
          id="lens"
          className="relative flex min-h-[88vh] flex-col justify-between px-6 py-20 md:px-12"
          style={{
            backgroundImage:
              mode === "fluted"
                ? \`repeating-linear-gradient(90deg, rgba(255,255,255,0.06) 0 4px, transparent 4px \${Math.max(8, 28 - Math.round(density / 5))}px), radial-gradient(circle at 50% 40%, \${CONFIG.accentColor}33, transparent 60%)\`
                : mode === "dither"
                  ? \`radial-gradient(circle, rgba(241,245,249,0.22) 1px, transparent 1.5px)\`
                  : \`radial-gradient(circle at 30% 35%, \${CONFIG.accentColor}44, transparent 55%), radial-gradient(circle at 75% 65%, rgba(129,140,248,0.35), transparent 55%)\`,
            backgroundSize: mode === "dither" ? \`\${Math.max(8, 22 - Math.round(density / 8))}px \${Math.max(8, 22 - Math.round(density / 8))}px\` : undefined,
          }}
        >
          <div className="mx-auto w-full max-w-6xl">
            <p className="mb-3 text-xs tracking-[0.2em]" style={{ color: CONFIG.accentColor }}>
              PRISM OPTICS · FLUTED GLASS LAB
            </p>
            <h1 className="max-w-3xl text-4xl font-bold leading-tight md:text-7xl">{CONFIG.heroTitle}</h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300">{CONFIG.heroSubtitle}</p>
          </div>
          <div className="mx-auto mt-12 flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#07090E]/80 p-4 backdrop-blur-md">
            <div className="flex flex-wrap gap-2">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className="rounded-full border px-4 py-2 text-xs font-medium transition"
                  style={
                    mode === m.id
                      ? { backgroundColor: CONFIG.accentColor, borderColor: CONFIG.accentColor, color: "#07090E" }
                      : { borderColor: "rgba(255,255,255,0.14)", color: "#CBD5E1" }
                  }
                >
                  {m.label}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-3 text-xs text-slate-300">
              <span>折射密度</span>
              <input
                type="range"
                min={10}
                max={100}
                value={density}
                onChange={(e) => setDensity(Number(e.target.value))}
              />
              <span className="font-mono">{density}%</span>
            </label>
          </div>
        </section>
      )}

      {enabled("cta") && (
        <section id="cta" className="border-t border-white/10 px-6 py-20 md:px-12">
          <div className="mx-auto max-w-6xl">
            <h2 className="mb-6 text-3xl font-bold">为数字体验注入实时光学质感</h2>
            <button
              type="button"
              className="rounded-full px-8 py-4 text-sm font-bold text-[#07090E]"
              style={{ backgroundColor: CONFIG.accentColor }}
            >
              {CONFIG.ctaText} ↗
            </button>
            <footer className="mt-14 flex justify-between border-t border-white/10 pt-6 text-xs text-slate-500">
              <span>© {new Date().getFullYear()} {CONFIG.brandName}</span>
              <span>棱镜视界 · Motion Studio</span>
            </footer>
          </div>
        </section>
      )}
    </div>
  );
}
`;
  }

  if (templateId === "depth-tunnel") {
    return `import { useState } from "react";

const CONFIG = ${serializedConfig} as const;

const FRAMES = [
  { idx: "01", title: "光域序章 · 建筑切面", z: -200 },
  { idx: "02", title: "静默柱廊 · 清水微光", z: -800 },
  { idx: "03", title: "银盐宽画幅 · 暗室纪实", z: -1400 },
  { idx: "04", title: "器物肌理 · 象牙纸本", z: -2000 },
  { idx: "05", title: "高定褶皱 · 丝绸暗影", z: -2600 },
  { idx: "06", title: "白盒终章 · 无限消失点", z: -3200 },
];

export default function App() {
  const [stop, setStop] = useState(0);
  const enabled = (key: string) =>
    (CONFIG.enabledSections as Record<string, boolean>)[key] !== false;
  const cameraZ = -FRAMES[stop].z;

  return (
    <div className="min-h-screen bg-[#06070A] text-[#F5F2EC]">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#06070A]/80 px-6 py-4 backdrop-blur-md md:px-12">
        <div className="flex items-center gap-2.5 text-sm font-semibold tracking-wider">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CONFIG.accentColor }} />
          {CONFIG.brandName}
        </div>
        <span className="font-mono text-xs text-stone-400">Z: {cameraZ}m</span>
      </header>

      {enabled("tunnel") && (
        <section id="tunnel" className="relative flex min-h-[88vh] flex-col items-center justify-between overflow-hidden px-6 py-14">
          <div className="text-center">
            <h1 className="text-3xl font-bold md:text-5xl">{CONFIG.heroTitle}</h1>
            <p className="mt-2 text-sm text-stone-400">{CONFIG.heroSubtitle}</p>
          </div>
          <div className="relative flex h-[420px] w-full max-w-4xl items-center justify-center [perspective:1100px]">
            {FRAMES.map((f, i) => {
              const relZ = f.z + cameraZ;
              const opacity = relZ > 300 ? 0 : Math.max(0.12, 1 - Math.abs(relZ) / 2200);
              return (
                <div
                  key={f.idx}
                  onClick={() => setStop(i)}
                  className="absolute w-[min(460px,84vw)] cursor-pointer rounded-2xl border border-white/15 bg-[#11131A] p-6 shadow-2xl transition-all duration-700"
                  style={{
                    transform: \`translate3d(\${(i % 2 === 0 ? -1 : 1) * 40}px, 0px, \${relZ}px)\`,
                    opacity,
                  }}
                >
                  <div className="font-mono text-xs" style={{ color: CONFIG.accentColor }}>{f.idx} · Z {f.z}</div>
                  <div className="mt-2 text-xl font-semibold">{f.title}</div>
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2 rounded-full border border-white/10 bg-[#0A0C12]/85 p-2 backdrop-blur-md">
            <button type="button" onClick={() => setStop((s) => Math.max(0, s - 1))} className="rounded-full px-3 py-1 text-xs text-stone-300">← 后退</button>
            {FRAMES.map((f, i) => (
              <button
                key={f.idx}
                type="button"
                onClick={() => setStop(i)}
                className="rounded-full px-3 py-1 font-mono text-xs transition"
                style={
                  stop === i
                    ? { backgroundColor: CONFIG.accentColor, color: "#06070A", fontWeight: 700 }
                    : { color: "#A8A29E" }
                }
              >
                {f.idx}
              </button>
            ))}
            <button type="button" onClick={() => setStop((s) => Math.min(FRAMES.length - 1, s + 1))} className="rounded-full px-3 py-1 text-xs text-stone-300">前进 →</button>
          </div>
        </section>
      )}

      {enabled("cta") && (
        <section id="cta" className="border-t border-white/10 px-6 py-20 md:px-12">
          <div className="mx-auto max-w-6xl">
            <h2 className="mb-6 text-3xl font-bold">定制三维纵深数字展廊</h2>
            <button
              type="button"
              className="rounded-full px-8 py-4 text-sm font-bold text-[#06070A]"
              style={{ backgroundColor: CONFIG.accentColor }}
            >
              {CONFIG.ctaText} ↗
            </button>
            <footer className="mt-14 flex justify-between border-t border-white/10 pt-6 text-xs text-stone-500">
              <span>© {new Date().getFullYear()} {CONFIG.brandName}</span>
              <span>时空回廊 · Motion Studio</span>
            </footer>
          </div>
        </section>
      )}
    </div>
  );
}
`;
  }

  if (templateId === "gravity-playground") {
    return `import { useState } from "react";

const CONFIG = ${serializedConfig} as const;

const PILLS = [
  { id: "p1", label: "物理碰撞", x: 14, y: 18 },
  { id: "p2", label: "弹性阻尼", x: 46, y: 28 },
  { id: "p3", label: "零重力场", x: 72, y: 20 },
  { id: "p4", label: "触觉动效", x: 26, y: 58 },
  { id: "p5", label: "惯性抛投", x: 58, y: 62 },
];

export default function App() {
  const [zeroG, setZeroG] = useState(false);
  const [impulse, setImpulse] = useState(0);
  const enabled = (key: string) =>
    (CONFIG.enabledSections as Record<string, boolean>)[key] !== false;

  return (
    <div className="min-h-screen bg-[#F3F1EB] text-[#121214]">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-black/10 bg-[#F3F1EB]/85 px-6 py-4 backdrop-blur-md md:px-12">
        <div className="flex items-center gap-2.5 text-sm font-bold tracking-wider">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CONFIG.accentColor }} />
          {CONFIG.brandName}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setZeroG((v) => !v)}
            className="rounded-full border border-black/15 px-3.5 py-1.5 text-xs font-medium"
          >
            {zeroG ? "恢复重力" : "零重力悬浮"}
          </button>
          <button
            type="button"
            onClick={() => setImpulse((n) => n + 1)}
            className="rounded-full px-3.5 py-1.5 text-xs font-semibold text-white"
            style={{ backgroundColor: CONFIG.accentColor }}
          >
            引力冲击
          </button>
        </div>
      </header>

      {enabled("hero") && (
        <section id="hero" className="mx-auto max-w-6xl px-6 py-16 md:px-12">
          <h1 className="max-w-3xl text-4xl font-bold leading-tight md:text-6xl">{CONFIG.heroTitle}</h1>
          <p className="mt-4 max-w-xl text-base text-neutral-600">{CONFIG.heroSubtitle}</p>
          <div className="relative mt-10 h-[360px] overflow-hidden rounded-3xl border border-black/12 bg-white/80">
            {PILLS.map((p, idx) => (
              <div
                key={p.id}
                className="absolute select-none rounded-full border border-black/15 px-5 py-2.5 text-sm font-semibold shadow-sm transition-transform duration-700"
                style={{
                  left: \`\${p.x}%\`,
                  top: \`\${zeroG ? Math.max(10, p.y - 12) : Math.min(76, p.y + 14)}%\`,
                  backgroundColor: idx % 2 === 0 ? "#121214" : CONFIG.accentColor,
                  color: "#FFFFFF",
                  transform: \`translateY(\${(impulse % 2 === 1 ? -16 : 0)}px) rotate(\${(idx - 2) * 4}deg)\`,
                }}
              >
                {p.label}
              </div>
            ))}
          </div>
        </section>
      )}

      {enabled("cta") && (
        <section id="cta" className="border-t border-black/10 px-6 py-20 md:px-12">
          <div className="mx-auto max-w-6xl">
            <h2 className="mb-6 text-3xl font-bold">开启物理交互实验合作</h2>
            <button
              type="button"
              className="rounded-full px-8 py-4 text-sm font-bold text-white"
              style={{ backgroundColor: CONFIG.accentColor }}
            >
              {CONFIG.ctaText} ↗
            </button>
            <footer className="mt-14 flex justify-between border-t border-black/10 pt-6 text-xs text-neutral-500">
              <span>© {new Date().getFullYear()} {CONFIG.brandName}</span>
              <span>引力游乐场 · Motion Studio</span>
            </footer>
          </div>
        </section>
      )}
    </div>
  );
}
`;
  }

  if (templateId === "web-os-studio") {
    return `import { useState } from "react";

const CONFIG = ${serializedConfig} as const;

const APPS = [
  { id: "about", title: "关于工作室", body: CONFIG.heroSubtitle },
  { id: "works", title: "精选案例档案", body: "交互式空间叙事 · 实时着色器实验 · 数字品牌旗舰" },
  { id: "terminal", title: "系统终端", body: "status: online // 60fps // zero-dependency" },
];

export default function App() {
  const [active, setActive] = useState("about");
  const enabled = (key: string) =>
    (CONFIG.enabledSections as Record<string, boolean>)[key] !== false;

  return (
    <div className="min-h-screen bg-[#090C14] text-[#F1F5F9]">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#090C14]/85 px-6 py-3 backdrop-blur-md">
        <div className="flex items-center gap-2 text-xs font-semibold tracking-wider">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CONFIG.accentColor }} />
          {CONFIG.brandName} OS
        </div>
        <span className="font-mono text-xs text-slate-400">WORKBENCH · ACTIVE</span>
      </header>

      {enabled("desktop") && (
        <section id="desktop" className="mx-auto max-w-6xl px-6 py-16 md:px-12">
          <h1 className="text-3xl font-bold md:text-5xl">{CONFIG.heroTitle}</h1>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {APPS.map((app) => (
              <div
                key={app.id}
                onClick={() => setActive(app.id)}
                className="cursor-pointer rounded-2xl border bg-[#121622]/85 p-5 transition"
                style={{
                  borderColor: active === app.id ? CONFIG.accentColor : "rgba(255,255,255,0.12)",
                }}
              >
                <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2 text-xs font-semibold">
                  <span>{app.title}</span>
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: active === app.id ? CONFIG.accentColor : "#475569" }} />
                </div>
                <p className="text-sm leading-relaxed text-slate-300">{app.body}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {enabled("cta") && (
        <section id="cta" className="border-t border-white/10 px-6 py-20 md:px-12">
          <div className="mx-auto max-w-6xl">
            <h2 className="mb-6 text-3xl font-bold">预约桌面交互系统定制</h2>
            <button
              type="button"
              className="rounded-full px-8 py-4 text-sm font-bold text-[#090C14]"
              style={{ backgroundColor: CONFIG.accentColor }}
            >
              {CONFIG.ctaText} ↗
            </button>
            <footer className="mt-14 flex justify-between border-t border-white/10 pt-6 text-xs text-slate-500">
              <span>© {new Date().getFullYear()} {CONFIG.brandName}</span>
              <span>云境桌面 · Motion Studio</span>
            </footer>
          </div>
        </section>
      )}
    </div>
  );
}
`;
  }

  if (templateId === "scroll-explode") {
    return `import { useState } from "react";

const CONFIG = ${serializedConfig} as const;

const LAYERS = [
  { id: "L1", name: "光学微晶盖板", spec: "厚度 0.65mm · 99.4% 透光" },
  { id: "L2", name: "传感阵列模组", spec: "120Hz 采样 · ±0.02mm 公差" },
  { id: "L3", name: "声学阻尼腔体", spec: "双腔体微孔共振抑制" },
  { id: "L4", name: "主控计算基板", spec: "8 层沉金高密度布线" },
  { id: "L5", name: "一体 CNC 底座", spec: "航空级铝合金阳极氧化" },
];

export default function App() {
  const [explode, setExplode] = useState(55);
  const [selected, setSelected] = useState(0);
  const enabled = (key: string) =>
    (CONFIG.enabledSections as Record<string, boolean>)[key] !== false;

  return (
    <div className="min-h-screen bg-[#08090C] text-[#F4F4F5]">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#08090C]/85 px-6 py-4 backdrop-blur-md md:px-12">
        <div className="flex items-center gap-2.5 text-sm font-semibold tracking-wider">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CONFIG.accentColor }} />
          {CONFIG.brandName}
        </div>
        <span className="font-mono text-xs text-zinc-400">EXPLODE {explode}%</span>
      </header>

      {enabled("hero") && (
        <section id="hero" className="mx-auto max-w-6xl px-6 py-16 md:px-12">
          <h1 className="max-w-3xl text-4xl font-bold leading-tight md:text-6xl">{CONFIG.heroTitle}</h1>
          <p className="mt-4 max-w-2xl text-sm text-zinc-400">{CONFIG.heroSubtitle}</p>
          <div className="mt-8 flex items-center gap-4">
            <span className="font-mono text-xs text-zinc-400">分解比例</span>
            <input
              type="range"
              min={0}
              max={100}
              value={explode}
              onChange={(e) => setExplode(Number(e.target.value))}
              className="w-60 accent-current"
              style={{ color: CONFIG.accentColor }}
            />
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            <div className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#101218] p-6">
              {LAYERS.map((layer, idx) => {
                const offset = (idx - 2) * (explode * 0.42);
                const isSel = selected === idx;
                return (
                  <button
                    key={layer.id}
                    type="button"
                    onClick={() => setSelected(idx)}
                    className="my-1 w-64 rounded-xl border px-4 py-3 text-left text-xs transition-all duration-300"
                    style={{
                      transform: \`translateY(\${offset}px)\`,
                      borderColor: isSel ? CONFIG.accentColor : "rgba(255,255,255,0.14)",
                      backgroundColor: isSel ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.03)",
                    }}
                  >
                    <span className="font-mono" style={{ color: CONFIG.accentColor }}>{layer.id}</span> · {layer.name}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-col justify-center rounded-2xl border border-white/10 bg-[#101218] p-8">
              <div className="font-mono text-xs" style={{ color: CONFIG.accentColor }}>{LAYERS[selected].id}</div>
              <h2 className="mt-2 text-2xl font-bold">{LAYERS[selected].name}</h2>
              <p className="mt-3 text-sm text-zinc-400">{LAYERS[selected].spec}</p>
            </div>
          </div>
        </section>
      )}

      {enabled("cta") && (
        <section id="cta" className="border-t border-white/10 px-6 py-20 md:px-12">
          <div className="mx-auto max-w-6xl">
            <h2 className="mb-6 text-3xl font-bold">预约样机结构评审</h2>
            <button
              type="button"
              className="rounded-full px-8 py-4 text-sm font-bold text-[#08090C]"
              style={{ backgroundColor: CONFIG.accentColor }}
            >
              {CONFIG.ctaText} ↗
            </button>
            <footer className="mt-14 flex justify-between border-t border-white/10 pt-6 text-xs text-zinc-500">
              <span>© {new Date().getFullYear()} {CONFIG.brandName}</span>
              <span>解构视界 · Motion Studio</span>
            </footer>
          </div>
        </section>
      )}
    </div>
  );
}
`;
  }

  if (templateId === "liquid-ink-reveal") {
    return `import { useState } from "react";

const CONFIG = ${serializedConfig} as const;

const CHAPTERS = [
  { id: "01", title: "落墨·初晕", desc: "水与墨在宣纸纤维间自然渗透，光标划过即触发柔和扩散与留白呼吸。" },
  { id: "02", title: "流光·生境", desc: "光线沿墨韵边缘柔和折射，在深浅层次中勾勒出东方数字空间的纵深感。" },
  { id: "03", title: "留白·余韵", desc: "大面积温润宣纸留白承载克制排版，让每一次停顿与滚动都回归静谧秩序。" },
];

export default function App() {
  const [mood, setMood] = useState<"pine" | "mist" | "vermilion">("pine");
  const [activeChapter, setActiveChapter] = useState(0);
  const enabled = (key: string) =>
    (CONFIG.enabledSections as Record<string, boolean>)[key] !== false;

  return (
    <div className="min-h-screen bg-[#F5F2EB] text-[#121316]">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-black/10 bg-[#F5F2EB]/85 px-6 py-4 backdrop-blur-md md:px-12">
        <div className="flex items-center gap-2.5 text-sm font-semibold tracking-widest">
          <span
            className="inline-flex h-5 w-5 items-center justify-center border text-[11px]"
            style={{ borderColor: CONFIG.accentColor, color: CONFIG.accentColor }}
          >
            墨
          </span>
          {CONFIG.brandName}
        </div>
        <div className="flex gap-2">
          {(["pine", "mist", "vermilion"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMood(m)}
              className="rounded-full border px-3 py-1 text-xs transition"
              style={{
                borderColor: mood === m ? CONFIG.accentColor : "rgba(18,19,22,0.16)",
                backgroundColor: mood === m ? "#121316" : "transparent",
                color: mood === m ? "#F5F2EB" : "#5C5B57",
              }}
            >
              {m === "pine" ? "松烟浓墨" : m === "mist" ? "烟雨淡墨" : "朱砂流金"}
            </button>
          ))}
        </div>
      </header>

      {enabled("hero") && (
        <section id="hero" className="mx-auto max-w-6xl px-6 py-24 md:px-12">
          <p className="mb-4 font-mono text-xs tracking-[0.2em]" style={{ color: CONFIG.accentColor }}>
            LIQUID INK REVEAL · FLUID INTERACTION
          </p>
          <h1 className="max-w-3xl text-4xl font-semibold leading-tight md:text-6xl">
            {CONFIG.heroTitle}
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-[#5C5B57]">
            {CONFIG.heroSubtitle}
          </p>
        </section>
      )}

      {enabled("chapters") && (
        <section id="chapters" className="border-t border-black/10 px-6 py-20 md:px-12">
          <div className="mx-auto max-w-6xl">
            <div className="mb-6 flex flex-wrap gap-2">
              {CHAPTERS.map((ch, idx) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setActiveChapter(idx)}
                  className="rounded-full border px-4 py-1.5 text-xs transition"
                  style={{
                    borderColor: activeChapter === idx ? CONFIG.accentColor : "rgba(18,19,22,0.16)",
                    color: activeChapter === idx ? CONFIG.accentColor : "#5C5B57",
                  }}
                >
                  {ch.id} · {ch.title}
                </button>
              ))}
            </div>
            <div className="border border-black/10 bg-[#ECE8DE] p-8">
              <div className="font-mono text-xs" style={{ color: CONFIG.accentColor }}>
                CHAPTER {CHAPTERS[activeChapter].id} · {mood.toUpperCase()}
              </div>
              <h2 className="mt-2 text-2xl font-semibold">{CHAPTERS[activeChapter].title}</h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#5C5B57]">
                {CHAPTERS[activeChapter].desc}
              </p>
            </div>
          </div>
        </section>
      )}

      {enabled("cta") && (
        <section id="cta" className="border-t border-black/10 px-6 py-20 md:px-12">
          <div className="mx-auto max-w-6xl">
            <h2 className="mb-6 text-3xl font-semibold">共创东方流体数字体验</h2>
            <button
              type="button"
              className="rounded-full px-8 py-4 text-sm font-semibold text-[#FAF8F3]"
              style={{ backgroundColor: CONFIG.accentColor }}
            >
              {CONFIG.ctaText} ↗
            </button>
            <footer className="mt-14 flex justify-between border-t border-black/10 pt-6 text-xs text-[#5C5B57]">
              <span>© {new Date().getFullYear()} {CONFIG.brandName}</span>
              <span>水墨流光 · Motion Studio</span>
            </footer>
          </div>
        </section>
      )}
    </div>
  );
}
`;
  }

  if (templateId === "scrollytelling-reel") {
    return `import { useState } from "react";

const CONFIG = ${serializedConfig} as const;

const ACTS = [
  { id: "01", tc: "00:00:12:08", lens: "35mm · T2.0", title: "第一幕 · 暗室序曲", desc: "远景定场，光束切入静默空间，建立故事基调。" },
  { id: "02", tc: "00:00:46:19", lens: "50mm · T1.8", title: "第二幕 · 轨道推进", desc: "镜头平稳推进至中景，细节材质随滚动逐层聚焦。" },
  { id: "03", tc: "00:01:24:04", lens: "75mm · T2.4", title: "第三幕 · 光影转折", desc: "高反差明暗对比与主色调切入，推向叙事高潮。" },
  { id: "04", tc: "00:02:08:15", lens: "28mm · T2.8", title: "第四幕 · 静默留白", desc: "镜头徐徐拉远，回归极简暗场完成品牌落款。" },
];

export default function App() {
  const [act, setAct] = useState(0);
  const enabled = (key: string) =>
    (CONFIG.enabledSections as Record<string, boolean>)[key] !== false;

  return (
    <div className="min-h-screen bg-[#08090C] text-[#F4F1EA]">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#08090C]/85 px-6 py-4 backdrop-blur-md md:px-12">
        <div className="flex items-center gap-2.5 text-sm font-semibold tracking-wider">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CONFIG.accentColor }} />
          {CONFIG.brandName}
        </div>
        <span className="font-mono text-xs" style={{ color: CONFIG.accentColor }}>
          TC {ACTS[act].tc} · ACT {ACTS[act].id}
        </span>
      </header>

      {enabled("hero") && (
        <section id="hero" className="mx-auto max-w-6xl px-6 py-20 md:px-12">
          <p className="mb-4 font-mono text-xs tracking-[0.2em]" style={{ color: CONFIG.accentColor }}>
            SCROLLYTELLING REEL · 2.39:1 ANAMORPHIC
          </p>
          <h1 className="max-w-3xl text-4xl font-bold leading-tight md:text-6xl">{CONFIG.heroTitle}</h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#9C9A93]">{CONFIG.heroSubtitle}</p>
        </section>
      )}

      {enabled("reel") && (
        <section id="reel" className="border-t border-white/10 px-6 py-16 md:px-12">
          <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-2">
            <div className="flex aspect-[2.39/1] flex-col justify-between border border-white/15 bg-[#111319] p-6">
              <div className="flex justify-between font-mono text-xs text-white/60">
                <span>ACT {ACTS[act].id} / 04</span>
                <span>{ACTS[act].lens}</span>
              </div>
              <div>
                <h2 className="text-2xl font-bold">{ACTS[act].title}</h2>
                <p className="mt-1 text-xs text-white/70">{ACTS[act].desc}</p>
              </div>
            </div>
            <div className="grid gap-3">
              {ACTS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setAct(idx)}
                  className="border bg-[#111319] p-4 text-left transition"
                  style={{
                    borderColor: act === idx ? CONFIG.accentColor : "rgba(244,241,234,0.12)",
                  }}
                >
                  <div className="font-mono text-xs" style={{ color: CONFIG.accentColor }}>
                    ACT {item.id} · {item.tc}
                  </div>
                  <div className="mt-1 text-base font-semibold">{item.title}</div>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {enabled("cta") && (
        <section id="cta" className="border-t border-white/10 px-6 py-20 md:px-12">
          <div className="mx-auto max-w-6xl">
            <h2 className="mb-6 text-3xl font-bold">预约电影级卷轴叙事共创</h2>
            <button
              type="button"
              className="rounded-full px-8 py-4 text-sm font-bold text-[#08090C]"
              style={{ backgroundColor: CONFIG.accentColor }}
            >
              {CONFIG.ctaText} ↗
            </button>
            <footer className="mt-14 flex justify-between border-t border-white/10 pt-6 text-xs text-[#9C9A93]">
              <span>© {new Date().getFullYear()} {CONFIG.brandName}</span>
              <span>卷轴叙事 · Motion Studio</span>
            </footer>
          </div>
        </section>
      )}
    </div>
  );
}
`;
  }

  if (templateId === "globe-storyteller") {
    return `import { useState } from "react";

const CONFIG = ${serializedConfig} as const;

const CITIES = [
  { name: "上海", coord: "31.23°N, 121.47°E · UTC+8", story: "东亚创意港与实时数字空间协作枢纽。" },
  { name: "东京", coord: "35.68°N, 139.69°E · UTC+9", story: "融合建筑极简秩序与动态图形实验的湾岸坐标。" },
  { name: "苏黎世", coord: "47.37°N, 8.54°E · UTC+1", story: "高精度瑞士网格与地理数据可视化研究中枢。" },
  { name: "雷克雅未克", coord: "64.14°N, 21.94°W · UTC+0", story: "北极圈边缘的自然地貌与高纬度光影观测站。" },
  { name: "圣地亚哥", coord: "33.45°S, 70.66°W · UTC-3", story: "连接安第斯山脉与南半球星图的跨洲叙事站点。" },
];

export default function App() {
  const [cityIdx, setCityIdx] = useState(0);
  const enabled = (key: string) =>
    (CONFIG.enabledSections as Record<string, boolean>)[key] !== false;
  const active = CITIES[cityIdx];

  return (
    <div className="min-h-screen bg-[#060913] text-[#F1F5F9]">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-800 bg-[#060913]/85 px-6 py-4 backdrop-blur-md md:px-12">
        <div className="flex items-center gap-2.5 text-sm font-semibold tracking-wider">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CONFIG.accentColor }} />
          {CONFIG.brandName}
        </div>
        <span className="font-mono text-xs" style={{ color: CONFIG.accentColor }}>
          {active.coord}
        </span>
      </header>

      {enabled("hero") && (
        <section id="hero" className="mx-auto max-w-6xl px-6 py-20 md:px-12">
          <p className="mb-4 font-mono text-xs tracking-[0.2em]" style={{ color: CONFIG.accentColor }}>
            GLOBE STORYTELLER · 3D ATLAS
          </p>
          <h1 className="max-w-3xl text-4xl font-bold leading-tight md:text-6xl">{CONFIG.heroTitle}</h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-400">{CONFIG.heroSubtitle}</p>
          <div className="mt-8 flex flex-wrap gap-2">
            {CITIES.map((c, idx) => (
              <button
                key={c.name}
                type="button"
                onClick={() => setCityIdx(idx)}
                className="rounded-full border px-4 py-1.5 text-xs transition"
                style={{
                  borderColor: cityIdx === idx ? CONFIG.accentColor : "rgba(148,163,184,0.22)",
                  backgroundColor: cityIdx === idx ? CONFIG.accentColor : "transparent",
                  color: cityIdx === idx ? "#060913" : "#94A3B8",
                }}
              >
                {c.name}
              </button>
            ))}
          </div>
          <div className="mt-8 rounded-2xl border border-slate-800 bg-[#0D1324] p-8">
            <div className="font-mono text-xs" style={{ color: CONFIG.accentColor }}>{active.coord}</div>
            <h2 className="mt-2 text-2xl font-bold">{active.name}</h2>
            <p className="mt-2 text-sm text-slate-300">{active.story}</p>
          </div>
        </section>
      )}

      {enabled("cta") && (
        <section id="cta" className="border-t border-slate-800 px-6 py-20 md:px-12">
          <div className="mx-auto max-w-6xl">
            <h2 className="mb-6 text-3xl font-bold">开启全球 3D 地理叙事合作</h2>
            <button
              type="button"
              className="rounded-full px-8 py-4 text-sm font-bold text-[#060913]"
              style={{ backgroundColor: CONFIG.accentColor }}
            >
              {CONFIG.ctaText} ↗
            </button>
            <footer className="mt-14 flex justify-between border-t border-slate-800 pt-6 text-xs text-slate-500">
              <span>© {new Date().getFullYear()} {CONFIG.brandName}</span>
              <span>星球坐标 · Motion Studio</span>
            </footer>
          </div>
        </section>
      )}
    </div>
  );
}
`;
  }

  // interactive-pitch
  return `import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const CONFIG = ${serializedConfig} as const;

const SCENARIOS = {
  conservative: { label: "保守情景", arr: "¥2.65 亿", gm: "78.2%", cust: "1,080 家" },
  base: { label: "基准情景", arr: "¥3.60 亿", gm: "81.4%", cust: "1,420 家" },
  hyper: { label: "爆发增长", arr: "¥4.85 亿", gm: "84.6%", cust: "1,960 家" },
} as const;

type ScenarioKey = keyof typeof SCENARIOS;

function segmentChinese(text: string): string[] {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const seg = new Intl.Segmenter("zh-CN", { granularity: "word" });
    return Array.from(seg.segment(text), (s) => s.segment);
  }
  return Array.from(text);
}

export default function App() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [scenario, setScenario] = useState<ScenarioKey>("base");
  const [region, setRegion] = useState<"global" | "apac" | "west">("global");
  const enabled = (key: string) =>
    (CONFIG.enabledSections as Record<string, boolean>)[key] !== false;
  const speed = Math.max(0.25, Math.min(3, CONFIG.motionSpeed || 1));

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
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
        stagger: 0.04 / speed,
        ease: "power3.out",
      });
    },
    { scope: rootRef }
  );

  const words = segmentChinese(CONFIG.heroTitle);
  const activeSc = SCENARIOS[scenario];

  return (
    <div ref={rootRef} className="min-h-screen bg-[#07090F] text-[#F8FAFC]">
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-800 bg-[#07090F]/85 px-6 py-4 backdrop-blur-md md:px-12">
        <div className="flex items-center gap-2.5 text-sm font-bold tracking-wider">
          <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: CONFIG.accentColor }} />
          {CONFIG.brandName}
        </div>
        <nav className="hidden gap-6 text-xs text-slate-400 md:flex">
          {enabled("globe") && <a href="#globe">3D 飞线地球</a>}
          {enabled("metrics") && <a href="#metrics">多情景指标</a>}
          {enabled("roadmap") && <a href="#roadmap">路线图</a>}
          {enabled("cta") && <a href="#cta">投资人预约</a>}
        </nav>
      </header>

      {enabled("hero") && (
        <section className="mx-auto max-w-6xl px-6 pb-20 pt-28 md:px-12">
          <p className="mb-4 font-mono text-xs tracking-[0.18em]" style={{ color: CONFIG.accentColor }}>
            INTERACTIVE DATA STORY &amp; PITCH DECK
          </p>
          <h1 className="max-w-4xl text-4xl font-bold leading-tight md:text-6xl">
            {words.map((w, i) => (
              <span key={i} className="inline-block overflow-hidden align-bottom">
                <span className="hero-word inline-block">{w}</span>
              </span>
            ))}
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-slate-400">{CONFIG.heroSubtitle}</p>
        </section>
      )}

      {enabled("globe") && (
        <section id="globe" className="border-t border-slate-800 px-6 py-20 md:px-12">
          <div className="mx-auto max-w-6xl">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-3xl font-bold">全球边缘脉冲网络</h2>
              <div className="flex gap-2">
                {(["global", "apac", "west"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRegion(r)}
                    className="border px-4 py-2 text-xs"
                    style={{
                      borderColor: region === r ? CONFIG.accentColor : "rgba(148,163,184,0.2)",
                      color: region === r ? CONFIG.accentColor : "#94A3B8",
                    }}
                  >
                    {r === "global" ? "全球总览" : r === "apac" ? "亚太核心" : "欧美枢纽"}
                  </button>
                ))}
              </div>
            </div>
            <div className="border border-slate-800 bg-[#0D121E] p-8 font-mono text-sm text-slate-300">
              当前区域视图：{region.toUpperCase()} · 42 城实时脉冲飞线在线 · 跨洲平均延迟 34.2 ms
            </div>
          </div>
        </section>
      )}

      {enabled("metrics") && (
        <section id="metrics" className="border-t border-slate-800 px-6 py-20 md:px-12">
          <div className="mx-auto max-w-6xl">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-3xl font-bold">多情景财务模型</h2>
              <div className="flex gap-2">
                {(Object.keys(SCENARIOS) as ScenarioKey[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setScenario(k)}
                    className="border px-4 py-2 text-xs"
                    style={{
                      borderColor: scenario === k ? CONFIG.accentColor : "rgba(148,163,184,0.2)",
                      color: scenario === k ? CONFIG.accentColor : "#94A3B8",
                    }}
                  >
                    {SCENARIOS[k].label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="border border-slate-800 bg-[#0D121E] p-6">
                <div className="text-xs text-slate-400">2027E 预计 ARR</div>
                <div className="mt-2 font-mono text-3xl font-bold" style={{ color: CONFIG.accentColor }}>{activeSc.arr}</div>
              </div>
              <div className="border border-slate-800 bg-[#0D121E] p-6">
                <div className="text-xs text-slate-400">毛利率</div>
                <div className="mt-2 font-mono text-3xl font-bold">{activeSc.gm}</div>
              </div>
              <div className="border border-slate-800 bg-[#0D121E] p-6">
                <div className="text-xs text-slate-400">付费企业客户</div>
                <div className="mt-2 font-mono text-3xl font-bold">{activeSc.cust}</div>
              </div>
            </div>
          </div>
        </section>
      )}

      {enabled("roadmap") && (
        <section id="roadmap" className="border-t border-slate-800 px-6 py-20 md:px-12">
          <div className="mx-auto grid max-w-6xl gap-4 md:grid-cols-4">
            {["Q1 2026 · 引擎 v3 发布", "Q2 2026 · 亚太 12 城扩容", "Q3 2026 · 金融级私有化", "Q4 2026 · 海外生态伙伴"].map((m) => (
              <div key={m} className="border border-slate-800 bg-[#0D121E] p-5 text-sm font-semibold">{m}</div>
            ))}
          </div>
        </section>
      )}

      {enabled("cta") && (
        <section id="cta" className="border-t border-slate-800 px-6 py-20 md:px-12">
          <div className="mx-auto max-w-6xl">
            <h2 className="mb-6 text-3xl font-bold">预约投资人数据室与一对一路演</h2>
            <button
              type="button"
              className="px-7 py-3.5 text-sm font-bold text-[#07090F]"
              style={{ backgroundColor: CONFIG.accentColor }}
            >
              {CONFIG.ctaText} →
            </button>
            <footer className="mt-14 flex justify-between border-t border-slate-800 pt-6 font-mono text-xs text-slate-500">
              <span>© {new Date().getFullYear()} {CONFIG.brandName}</span>
              <span>Exported from Motion Studio</span>
            </footer>
          </div>
        </section>
      )}
    </div>
  );
}
`;
}

const README_TEMPLATE_NAMES: Record<TemplateId, string> = {
  "cinema-stage": "光影剧场 电影视口旗舰站 (Cinema Stage)",
  agency: "创意机构大片站 (Agency)",
  saas: "现代 SaaS 产品站 (SaaS)",
  "product-3d": "声律实验室 3D 硬件旗舰站 (Product 3D)",
  editorial: "器物志 典藏杂志出版站 (Editorial)",
  architecture: "筑境空间 瑞士网格建筑事务所站 (Architecture)",
  cinematic: "暗房影业 35mm 宽银幕电影站 (Cinematic)",
  fashion: "素序高定 极简奢华时装站 (Fashion)",
  gallery: "白盒美术馆 当代艺术策展站 (Gallery)",
  "spatial-3d": "穹境空间 3D 摄影机雕塑漫游旗舰站 (Spatial 3D)",
  "infinite-portfolio": "异维工坊 2.5D 无限拖拽画布作品集 (Infinite Portfolio)",
  "interactive-pitch": "星图纪元 3D 脉冲飞线地球数据叙事 BP (Interactive Pitch)",
  "particle-morph": "星尘形变 粒子交互宇宙 (Particle Morph)",
  "morph-studio-3d": "幻形工坊 3D 实时变装舞台 (Morph Studio 3D)",
  "creator-persona": "个体引力 爆款个人交互名片 (Creator Persona)",
  "prism-optics": "棱镜视界 长虹玻璃光学交互站 (Prism Optics)",
  "depth-tunnel": "时空回廊 3D Z 轴纵深漫游画廊 (Depth Tunnel)",
  "gravity-playground": "引力游乐场 2D 物理碰撞创意站 (Gravity Playground)",
  "web-os-studio": "云境桌面 交互式多窗口 Web OS 工作室 (Web OS Studio)",
  "scroll-explode": "解构视界 3D 滚动分层拆解旗舰站 (Scroll Explode)",
  "liquid-ink-reveal": "水墨流光 流体交互站 (Liquid Ink Reveal)",
  "scrollytelling-reel": "卷轴叙事 电影分镜站 (Scrollytelling Reel)",
  "globe-storyteller": "星球坐标 3D 全球漫游站 (Globe Storyteller)",
  "blank-canvas": "空白自由画布 (Blank Canvas)",
};

function buildReadme(templateId: TemplateId, config: TemplateConfig): string {
  const modeName = README_TEMPLATE_NAMES[templateId];
  const pluginsSection = config.plugins
    ? `\n## 白板已挂载动效积木组合\n\n- **舞台/背景积木**：\`${config.plugins.stagePlugin}\`\n- **主标题动效积木**：\`${config.plugins.headlinePlugin}\`\n- **主按钮交互积木**：\`${config.plugins.buttonPlugin}\`\n- **画廊/展示区积木**：\`${config.plugins.galleryPlugin}\`\n- **电影开场帷幕**：\`${config.plugins.enablePreloader}\`\n- **Web Audio 触感音效**：\`${config.plugins.soundEnabled}\`\n`
    : "";

  return `# ${config.brandName} — Motion Studio 独立工程包

本项目由 **Motion Studio** 自动导出，基于 \`Vite + React 19 + TypeScript + Tailwind CSS + GSAP + Lenis\` 构建。

- **模板类型**：${modeName}
- **品牌强调色**：\`${config.accentColor}\`
- **动效倍率**：\`${config.motionSpeed}x\`
${pluginsSection}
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

## 商用合规与开源许可说明

- **纯净自研代码**：本工程模板与动效脚本均为 Clean-Room 原创实现，可直接用于个人或商业项目二次开发与部署。
- **字体安全**：默认采用操作系统原生无衬线/衬线字体栈及 SIL OFL 开源字体（如 Noto Sans SC / Noto Serif SC），避免商业字体侵权风险。
- **开源依赖**：所引用的 React、Vite、Tailwind CSS、Lenis、Lucide 等核心依赖均遵循 MIT / Apache-2.0 许可；GSAP 核心库遵循其标准免费商用许可（若需付费会员插件请按需采购）。
- **自定义素材**：请确保您替换或上传的图片、视频与品牌标识均拥有合法使用授权。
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
