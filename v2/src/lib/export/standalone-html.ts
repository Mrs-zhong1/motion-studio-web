import type { TemplateConfig, TemplateId } from "../motion/types";

function escapeHtml(input: string): string {
  return String(input)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeColor(color: string, fallback: string): string {
  const trimmed = String(color ?? "").trim();
  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(trimmed)) {
    return trimmed;
  }
  return fallback;
}

function hexToRgbNormalized(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [0.22, 0.74, 0.97];
  return [
    ((num >> 16) & 255) / 255,
    ((num >> 8) & 255) / 255,
    (num & 255) / 255,
  ];
}

function clampSpeed(speed: number): number {
  if (!Number.isFinite(speed)) return 1;
  return Math.max(0.25, Math.min(3, speed));
}

function isEnabled(
  enabledSections: Record<string, boolean> | undefined,
  key: string
): boolean {
  if (!enabledSections) return true;
  return enabledSections[key] !== false;
}

/**
 * Shared domestic CDN script loader snippet: tries cdn.staticfile.net first
 * and falls back to cdn.jsdelivr.net on error, invoking `onMotionLibsReady()`.
 */
function buildDomesticCdnLoader(): string {
  return `
  <script>
    (function () {
      var libs = [
        {
          primary: "https://cdn.staticfile.net/gsap/3.12.5/gsap.min.js",
          fallback: "https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js"
        },
        {
          primary: "https://cdn.staticfile.net/gsap/3.12.5/ScrollTrigger.min.js",
          fallback: "https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/ScrollTrigger.min.js"
        },
        {
          primary: "https://cdn.staticfile.net/lenis/1.1.14/lenis.min.js",
          fallback: "https://cdn.jsdelivr.net/npm/lenis@1.1.14/dist/lenis.min.js"
        }
      ];

      function loadSequential(index) {
        if (index >= libs.length) {
          if (typeof window.__initMotionRuntime === "function") {
            window.__initMotionRuntime();
          }
          return;
        }
        var item = libs[index];
        var s = document.createElement("script");
        s.src = item.primary;
        s.async = false;
        s.onload = function () { loadSequential(index + 1); };
        s.onerror = function () {
          var fb = document.createElement("script");
          fb.src = item.fallback;
          fb.async = false;
          fb.onload = function () { loadSequential(index + 1); };
          fb.onerror = function () { loadSequential(index + 1); };
          document.head.appendChild(fb);
        };
        document.head.appendChild(s);
      }

      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", function () { loadSequential(0); });
      } else {
        loadSequential(0);
      }
    })();
  </script>`;
}

/**
 * Shared inline native WebGL1 ambient GLSL shader script.
 * Respects IntersectionObserver, DPR <= 1.5, prefers-reduced-motion, and degrades cleanly.
 */
function buildInlineWebGLScript(
  mode: "agency" | "saas",
  accentHex: string,
  motionSpeed: number
): string {
  const [r, g, b] = hexToRgbNormalized(accentHex);
  const fragShader =
    mode === "agency"
      ? `
      precision mediump float;
      uniform float uTime;
      uniform vec2 uRes;
      uniform vec2 uMouse;
      uniform vec3 uAccent;
      void main() {
        vec2 uv = gl_FragCoord.xy / uRes.xy;
        vec2 p = uv * 2.0 - 1.0;
        p.x *= uRes.x / max(uRes.y, 1.0);
        vec2 m = (uMouse * 2.0 - 1.0) * 0.35;
        float t = uTime * 0.35;
        float w1 = sin(p.x * 1.8 + t + m.x) * cos(p.y * 1.4 - t * 0.8 + m.y);
        float w2 = sin(length(p - m) * 2.6 - t * 1.1);
        float blend = smoothstep(-0.8, 0.9, w1 * 0.55 + w2 * 0.45);
        vec3 paper = vec3(0.957, 0.949, 0.929);
        vec3 warmSand = vec3(0.91, 0.87, 0.81);
        vec3 col = mix(paper, warmSand, blend * 0.72);
        float glow = exp(-2.2 * length(p - vec2(0.45 + m.x * 0.6, 0.25 + m.y * 0.6)));
        col = mix(col, uAccent, clamp(glow * 0.28, 0.0, 0.34));
        gl_FragColor = vec4(col, 1.0);
      }`
      : `
      precision mediump float;
      uniform float uTime;
      uniform vec2 uRes;
      uniform vec2 uMouse;
      uniform vec3 uAccent;
      void main() {
        vec2 uv = gl_FragCoord.xy / uRes.xy;
        vec2 p = uv * 2.0 - 1.0;
        p.x *= uRes.x / max(uRes.y, 1.0);
        vec2 m = (uMouse * 2.0 - 1.0) * 0.4;
        float t = uTime * 0.4;
        float beam = exp(-3.4 * abs(p.y - 0.18 * sin(p.x * 1.6 + t) - m.y * 0.35));
        float halo = exp(-1.8 * length(p - vec2(m.x * 0.7, 0.32)));
        vec3 obsidian = vec3(0.035, 0.039, 0.059);
        vec3 slate = vec3(0.07, 0.09, 0.14);
        vec3 col = mix(obsidian, slate, clamp(halo * 0.85, 0.0, 1.0));
        col += uAccent * (beam * 0.24 + halo * 0.16);
        gl_FragColor = vec4(col, 1.0);
      }`;

  return `
    (function initAmbientWebGL() {
      var canvas = document.getElementById("ambient-webgl");
      if (!canvas) return;
      var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced) { canvas.style.display = "none"; return; }
      var gl = canvas.getContext("webgl", { alpha: true, antialias: false, powerPreference: "low-power" });
      if (!gl) { canvas.style.display = "none"; return; }

      var vsSource = "attribute vec2 aPos; void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }";
      var fsSource = ${JSON.stringify(fragShader)};

      function compile(type, src) {
        var sh = gl.createShader(type);
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return null;
        return sh;
      }

      var vs = compile(gl.VERTEX_SHADER, vsSource);
      var fs = compile(gl.FRAGMENT_SHADER, fsSource);
      if (!vs || !fs) { canvas.style.display = "none"; return; }

      var prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.style.display = "none"; return; }
      gl.useProgram(prog);

      var buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, -1,1, 1,-1, 1,1]), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(prog, "aPos");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

      var uTime = gl.getUniformLocation(prog, "uTime");
      var uRes = gl.getUniformLocation(prog, "uRes");
      var uMouse = gl.getUniformLocation(prog, "uMouse");
      var uAccent = gl.getUniformLocation(prog, "uAccent");
      gl.uniform3f(uAccent, ${r.toFixed(4)}, ${g.toFixed(4)}, ${b.toFixed(4)});

      var mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
      window.addEventListener("pointermove", function (e) {
        mouse.tx = e.clientX / Math.max(window.innerWidth, 1);
        mouse.ty = 1.0 - e.clientY / Math.max(window.innerHeight, 1);
      }, { passive: true });

      function resize() {
        var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        var rect = canvas.getBoundingClientRect();
        canvas.width = Math.max(1, Math.floor(rect.width * dpr));
        canvas.height = Math.max(1, Math.floor(rect.height * dpr));
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(uRes, canvas.width, canvas.height);
      }
      resize();
      window.addEventListener("resize", resize);

      var visible = true;
      if ("IntersectionObserver" in window) {
        var io = new IntersectionObserver(function (entries) {
          visible = entries[0] && entries[0].isIntersecting;
        }, { threshold: 0.02 });
        io.observe(canvas);
      }

      var start = performance.now();
      var speed = ${motionSpeed.toFixed(2)};
      function render(now) {
        requestAnimationFrame(render);
        if (!visible || document.hidden) return;
        mouse.x += (mouse.tx - mouse.x) * 0.05;
        mouse.y += (mouse.ty - mouse.y) * 0.05;
        gl.uniform1f(uTime, ((now - start) / 1000) * speed);
        gl.uniform2f(uMouse, mouse.x, mouse.y);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
      requestAnimationFrame(render);
    })();`;
}

function buildAgencyStandaloneHtml(config: TemplateConfig): string {
  const brand = escapeHtml(config.brandName || "光影工坊 / LUME STUDIO");
  const title = escapeHtml(config.heroTitle || "以空间感与动效电影，重塑品牌数字旗舰");
  const subtitle = escapeHtml(
    config.heroSubtitle ||
      "我们是一支扎根上海的独立数字创意工作室，融合建筑排版、实时 WebGL 光影与精密交互节奏。"
  );
  const cta = escapeHtml(config.ctaText || "预约创意垂询");
  const accent = sanitizeColor(config.accentColor, "#FF4D2E");
  const speed = clampSpeed(config.motionSpeed);
  const showHero = isEnabled(config.enabledSections, "hero");
  const showManifesto = isEnabled(config.enabledSections, "manifesto");
  const showGallery = isEnabled(config.enabledSections, "gallery");
  const showServices = isEnabled(config.enabledSections, "services");
  const showCta = isEnabled(config.enabledSections, "cta");

  const webglCanvas = config.enableWebGL
    ? `<canvas id="ambient-webgl" aria-hidden="true"></canvas>`
    : "";

  const heroHtml = showHero
    ? `
    <section class="hero" id="hero">
      ${webglCanvas}
      <div class="hero-fallback" aria-hidden="true"></div>
      <div class="container hero-inner">
        <div class="meta-bar">
          <span>DIGITAL CRAFT &amp; MOTION DIRECTION</span>
          <span>SHANGHAI · BEIJING · TOKYO</span>
        </div>
        <div class="hero-body">
          <h1 class="display-title js-cjk-reveal">${title}</h1>
          <div class="hero-bottom">
            <p class="hero-sub">${subtitle}</p>
            <a href="#${showGallery ? "gallery" : showCta ? "cta" : "hero"}" class="btn-magnetic js-magnetic" data-cursor-label="探索">
              <span>${cta}</span>
              <span class="arrow">↗</span>
            </a>
          </div>
        </div>
      </div>
    </section>`
    : "";

  const manifestoHtml = showManifesto
    ? `
    <section class="manifesto" id="manifesto">
      <div class="container">
        <div class="section-kicker">01 / STUDIO MANIFESTO</div>
        <p class="manifesto-text js-scrub-text">
          我们拒绝千篇一律的模板堆砌。每一像素的留白、每一次滚动的阻尼、每一帧光影的呼吸，都应成为品牌不可复制的空间记忆。
        </p>
      </div>
    </section>`
    : "";

  const galleryHtml = showGallery
    ? `
    <section class="gallery-section" id="gallery">
      <div class="gallery-header container">
        <div>
          <div class="section-kicker dark">02 / SELECTED WORKS</div>
          <h2 class="section-title">精选旗舰作品</h2>
        </div>
        <span class="gallery-hint">滑动浏览胶片画廊 · 点击查看项目详情</span>
      </div>
      <div class="gallery-pin-wrap">
        <div class="gallery-track" id="gallery-track">
          <article class="case-card" data-cursor-label="查看项目" data-case="0">
            <div class="case-visual v1">
              <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#1A1918"/>
                    <stop offset="55%" stop-color="#332D29"/>
                    <stop offset="100%" stop-color="${accent}"/>
                  </linearGradient>
                </defs>
                <rect width="800" height="600" fill="url(#g1)"/>
                <circle cx="540" cy="240" r="175" fill="none" stroke="rgba(244,242,237,0.38)" stroke-width="1.5"/>
                <circle cx="540" cy="240" r="115" fill="rgba(244,242,237,0.08)"/>
                <path d="M80 490 Q 340 210 720 430" fill="none" stroke="rgba(244,242,237,0.55)" stroke-width="2"/>
                <text x="64" y="108" fill="rgba(244,242,237,0.65)" font-size="18" letter-spacing="6">ARCHIVE 01 · ARCHITECTURE</text>
              </svg>
            </div>
            <div class="case-meta">
              <span class="case-idx">01 / 04</span>
              <h3>岚境建筑美术馆 · 数字空间旗舰</h3>
              <p>品牌网站 / WebGL 漫游 / 视觉系统</p>
            </div>
          </article>

          <article class="case-card" data-cursor-label="查看项目" data-case="1">
            <div class="case-visual v2">
              <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                <defs>
                  <radialGradient id="g2" cx="35%" cy="35%" r="75%">
                    <stop offset="0%" stop-color="${accent}" stop-opacity="0.85"/>
                    <stop offset="48%" stop-color="#221E1D"/>
                    <stop offset="100%" stop-color="#0B0B0D"/>
                  </radialGradient>
                </defs>
                <rect width="800" height="600" fill="url(#g2)"/>
                <rect x="130" y="110" width="540" height="380" rx="2" fill="none" stroke="rgba(244,242,237,0.35)" stroke-width="1.5"/>
                <line x1="130" y1="300" x2="670" y2="300" stroke="rgba(244,242,237,0.22)"/>
                <line x1="400" y1="110" x2="400" y2="490" stroke="rgba(244,242,237,0.22)"/>
                <text x="64" y="108" fill="rgba(244,242,237,0.65)" font-size="18" letter-spacing="6">ARCHIVE 02 · SOUND OBJECT</text>
              </svg>
            </div>
            <div class="case-meta">
              <span class="case-idx">02 / 04</span>
              <h3>声澜工业声学 · 沉浸式产品发布</h3>
              <p>实时着色器 / 滚动电影叙事 / 交互设计</p>
            </div>
          </article>

          <article class="case-card" data-cursor-label="查看项目" data-case="2">
            <div class="case-visual v3">
              <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                <rect width="800" height="600" fill="#171615"/>
                <polygon points="120,480 400,110 680,480" fill="none" stroke="rgba(244,242,237,0.45)" stroke-width="1.5"/>
                <polygon points="220,450 400,210 580,450" fill="${accent}" fill-opacity="0.28"/>
                <text x="64" y="108" fill="rgba(244,242,237,0.65)" font-size="18" letter-spacing="6">ARCHIVE 03 · EDITION</text>
              </svg>
            </div>
            <div class="case-meta">
              <span class="case-idx">03 / 04</span>
              <h3>素物当代器物 · 线上策展杂志</h3>
              <p>中英混排系统 / 动效指导 / 电商体验</p>
            </div>
          </article>

          <article class="case-card" data-cursor-label="查看项目" data-case="3">
            <div class="case-visual v4">
              <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                <rect width="800" height="600" fill="#0F1013"/>
                <g stroke="rgba(244,242,237,0.28)" fill="none">
                  <ellipse cx="400" cy="300" rx="280" ry="120"/>
                  <ellipse cx="400" cy="300" rx="280" ry="120" transform="rotate(30 400 300)"/>
                  <ellipse cx="400" cy="300" rx="280" ry="120" transform="rotate(60 400 300)"/>
                </g>
                <circle cx="400" cy="300" r="24" fill="${accent}"/>
                <text x="64" y="108" fill="rgba(244,242,237,0.65)" font-size="18" letter-spacing="6">ARCHIVE 04 · MOBILITY</text>
              </svg>
            </div>
            <div class="case-meta">
              <span class="case-idx">04 / 04</span>
              <h3>星轨概念出行 · 品牌数字中枢</h3>
              <p>数字旗舰 / 交互规范 / 动效内核</p>
            </div>
          </article>
        </div>
      </div>
    </section>`
    : "";

  const servicesHtml = showServices
    ? `
    <section class="services" id="services">
      <div class="container">
        <div class="section-kicker dark">03 / CAPABILITIES</div>
        <h2 class="section-title">核心服务维度</h2>
        <div class="accordion-list" id="accordion-list">
          <div class="acc-item is-open">
            <button class="acc-trigger" type="button" aria-expanded="true">
              <span class="acc-num">01</span>
              <span class="acc-name">品牌数字旗舰</span>
              <span class="acc-icon">+</span>
            </button>
            <div class="acc-panel">
              <p>从视觉定位、中英双语排版系统到高转化叙事结构，打造兼具博物馆质感与商业说服力的品牌官网。</p>
            </div>
          </div>
          <div class="acc-item">
            <button class="acc-trigger" type="button" aria-expanded="false">
              <span class="acc-num">02</span>
              <span class="acc-name">WebGL 空间体验</span>
              <span class="acc-icon">+</span>
            </button>
            <div class="acc-panel">
              <p>定制 GLSL 着色器光影与轻量 3D 实时场景，自动针对移动端与弱网环境做 DPR 与视口休眠优化。</p>
            </div>
          </div>
          <div class="acc-item">
            <button class="acc-trigger" type="button" aria-expanded="false">
              <span class="acc-num">03</span>
              <span class="acc-name">交互设计系统</span>
              <span class="acc-icon">+</span>
            </button>
            <div class="acc-panel">
              <p>建立可复用的动效物理曲线、组件状态机与设计令牌规范，让产品团队长期保持一致的高级手感。</p>
            </div>
          </div>
          <div class="acc-item">
            <button class="acc-trigger" type="button" aria-expanded="false">
              <span class="acc-num">04</span>
              <span class="acc-name">动效电影指导</span>
              <span class="acc-icon">+</span>
            </button>
            <div class="acc-panel">
              <p>结合 Lenis 惯性滚动与 GSAP 时间轴编排，将产品发布页打造成可交互的网页电影体验。</p>
            </div>
          </div>
        </div>
      </div>
    </section>`
    : "";

  const ctaHtml = showCta
    ? `
    <section class="cta-section" id="cta">
      <div class="container cta-inner">
        <div class="section-kicker">04 / START A CONVERSATION</div>
        <h2 class="cta-title">准备好共同创作下一件<br/>令人过目不忘的数字作品了吗？</h2>
        <button type="button" class="btn-magnetic btn-large js-magnetic" id="cta-btn">
          <span>${cta}</span>
          <span class="arrow">↗</span>
        </button>
        <footer class="footer">
          <span>© ${new Date().getFullYear()} ${brand}</span>
          <span>Motion Studio V2 Standalone Export</span>
        </footer>
      </div>
    </section>`
    : "";

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${brand} — 创意数字旗舰</title>
  <style>
    :root {
      --paper: #F4F2ED;
      --ink: #111113;
      --obsidian: #0B0B0D;
      --muted: #66635E;
      --line-dark: rgba(17, 17, 19, 0.14);
      --line-light: rgba(244, 242, 237, 0.16);
      --accent: ${accent};
      --font-sans: "PingFang SC", "HarmonyOS Sans SC", "MiSans", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif;
    }
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: var(--paper);
      color: var(--ink);
      font-family: var(--font-sans);
      -webkit-font-smoothing: antialiased;
      overflow-x: clip;
    }
    a { color: inherit; text-decoration: none; }
    .container {
      width: min(1320px, 100%);
      margin: 0 auto;
      padding: 0 clamp(20px, 4vw, 56px);
    }
    /* Header */
    .topbar {
      position: fixed;
      top: 0; left: 0; right: 0;
      z-index: 40;
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 18px clamp(20px, 4vw, 56px);
      background: rgba(244, 242, 237, 0.78);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--line-dark);
    }
    .brand {
      font-weight: 700;
      letter-spacing: 0.04em;
      font-size: 15px;
      display: inline-flex;
      align-items: center;
      gap: 10px;
    }
    .brand-dot {
      width: 9px; height: 9px;
      border-radius: 50%;
      background: var(--accent);
      display: inline-block;
    }
    .nav-links {
      display: flex;
      gap: 28px;
      font-size: 13px;
      color: var(--muted);
    }
    .nav-links a:hover { color: var(--ink); }
    @media (max-width: 767px) { .nav-links { display: none; } }

    /* Hero */
    .hero {
      position: relative;
      min-height: 100svh;
      display: flex;
      align-items: stretch;
      padding: 112px 0 64px;
      overflow: hidden;
    }
    #ambient-webgl, .hero-fallback {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
    }
    .hero-fallback {
      background: radial-gradient(circle at 78% 26%, color-mix(in srgb, var(--accent) 18%, transparent), transparent 52%),
                  linear-gradient(180deg, #F4F2ED 0%, #EAE5DC 100%);
      z-index: 0;
    }
    #ambient-webgl { z-index: 1; }
    .hero-inner {
      position: relative;
      z-index: 2;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 48px;
    }
    .meta-bar {
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      font-size: 12px;
      letter-spacing: 0.14em;
      color: var(--muted);
      border-bottom: 1px solid var(--line-dark);
      padding-bottom: 16px;
    }
    .display-title {
      margin: 0;
      font-size: clamp(38px, 6.8vw, 96px);
      line-height: 1.08;
      letter-spacing: -0.025em;
      font-weight: 700;
      max-width: 18ch;
    }
    .cjk-mask {
      display: inline-block;
      overflow: hidden;
      vertical-align: bottom;
    }
    .cjk-word {
      display: inline-block;
      will-change: transform, opacity;
    }
    .hero-bottom {
      margin-top: clamp(32px, 5vw, 56px);
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      flex-wrap: wrap;
      gap: 28px;
    }
    .hero-sub {
      margin: 0;
      max-width: 52ch;
      font-size: clamp(15px, 1.3vw, 18px);
      line-height: 1.75;
      color: #3B3935;
    }
    .btn-magnetic {
      display: inline-flex;
      align-items: center;
      gap: 12px;
      padding: 16px 28px;
      border-radius: 999px;
      border: 1px solid var(--ink);
      background: var(--ink);
      color: var(--paper);
      font-size: 15px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.25s ease, border-color 0.25s ease;
      will-change: transform;
    }
    .btn-magnetic:hover {
      background: var(--accent);
      border-color: var(--accent);
    }
    .btn-large {
      padding: 20px 40px;
      font-size: 17px;
      background: var(--paper);
      color: var(--obsidian);
      border-color: var(--paper);
    }
    .btn-large:hover {
      background: var(--accent);
      border-color: var(--accent);
      color: #fff;
    }

    /* Manifesto */
    .manifesto {
      background: var(--obsidian);
      color: var(--paper);
      padding: clamp(88px, 12vw, 168px) 0;
    }
    .section-kicker {
      font-size: 12px;
      letter-spacing: 0.18em;
      color: rgba(244, 242, 237, 0.56);
      margin-bottom: 24px;
    }
    .section-kicker.dark { color: var(--muted); }
    .manifesto-text {
      margin: 0;
      font-size: clamp(26px, 4.2vw, 56px);
      line-height: 1.4;
      font-weight: 600;
      letter-spacing: -0.015em;
    }
    .scrub-seg {
      opacity: 0.22;
      transition: opacity 0.15s linear;
    }

    /* Gallery */
    .gallery-section {
      padding: clamp(72px, 10vw, 130px) 0;
      background: var(--paper);
    }
    .gallery-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      flex-wrap: wrap;
      gap: 16px;
      margin-bottom: 40px;
    }
    .section-title {
      margin: 0;
      font-size: clamp(28px, 4vw, 52px);
      letter-spacing: -0.02em;
    }
    .gallery-hint {
      font-size: 13px;
      color: var(--muted);
    }
    .gallery-pin-wrap {
      overflow: hidden;
      padding: 12px 0 24px;
    }
    .gallery-track {
      display: flex;
      gap: 28px;
      padding: 0 clamp(20px, 4vw, 56px);
      width: max-content;
    }
    .case-card {
      width: min(620px, 74vw);
      flex: 0 0 auto;
      cursor: pointer;
    }
    .case-visual {
      aspect-ratio: 4 / 3;
      border-radius: 16px;
      overflow: hidden;
      border: 1px solid var(--line-dark);
      background: #141416;
    }
    .case-visual svg {
      width: 100%;
      height: 100%;
      display: block;
      transition: transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .case-card:hover .case-visual svg {
      transform: scale(1.05);
    }
    .case-meta {
      padding: 18px 4px 0;
    }
    .case-idx {
      font-size: 12px;
      letter-spacing: 0.14em;
      color: var(--accent);
      font-weight: 600;
    }
    .case-meta h3 {
      margin: 8px 0 6px;
      font-size: 22px;
      font-weight: 600;
    }
    .case-meta p {
      margin: 0;
      font-size: 14px;
      color: var(--muted);
    }
    @media (max-width: 767px) {
      .gallery-track {
        flex-direction: column;
        width: 100%;
        gap: 32px;
      }
      .case-card { width: 100%; }
    }

    /* Services Accordion */
    .services {
      padding: clamp(72px, 9vw, 128px) 0;
      border-top: 1px solid var(--line-dark);
    }
    .accordion-list {
      margin-top: 36px;
      border-top: 1px solid var(--line-dark);
    }
    .acc-item {
      border-bottom: 1px solid var(--line-dark);
    }
    .acc-trigger {
      width: 100%;
      background: none;
      border: 0;
      padding: 26px 0;
      display: grid;
      grid-template-columns: 56px 1fr 32px;
      align-items: center;
      text-align: left;
      color: var(--ink);
      font-family: inherit;
      cursor: pointer;
    }
    .acc-num {
      font-size: 13px;
      color: var(--muted);
      letter-spacing: 0.12em;
    }
    .acc-name {
      font-size: clamp(20px, 2.4vw, 30px);
      font-weight: 600;
    }
    .acc-icon {
      font-size: 24px;
      text-align: right;
      transition: transform 0.3s ease, color 0.3s ease;
    }
    .acc-item.is-open .acc-icon {
      transform: rotate(45deg);
      color: var(--accent);
    }
    .acc-panel {
      max-height: 0;
      overflow: hidden;
      transition: max-height 0.4s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .acc-item.is-open .acc-panel { max-height: 200px; }
    .acc-panel p {
      margin: 0 0 26px 56px;
      max-width: 60ch;
      color: var(--muted);
      line-height: 1.75;
      font-size: 15px;
    }
    @media (max-width: 600px) {
      .acc-panel p { margin-left: 0; }
    }

    /* CTA & Footer */
    .cta-section {
      background: var(--obsidian);
      color: var(--paper);
      padding: clamp(88px, 12vw, 152px) 0 40px;
    }
    .cta-title {
      margin: 0 0 36px;
      font-size: clamp(30px, 4.8vw, 64px);
      line-height: 1.18;
      letter-spacing: -0.02em;
    }
    .footer {
      margin-top: 84px;
      padding-top: 24px;
      border-top: 1px solid var(--line-light);
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      font-size: 13px;
      color: rgba(244, 242, 237, 0.55);
    }

    /* Case Modal */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 80;
      background: rgba(11, 11, 13, 0.72);
      backdrop-filter: blur(8px);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .modal-backdrop.is-open { display: flex; }
    .modal-card {
      width: min(620px, 100%);
      background: var(--paper);
      color: var(--ink);
      border-radius: 20px;
      padding: 32px;
      border: 1px solid var(--line-dark);
    }
    .modal-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
    }
    .modal-close {
      border: 1px solid var(--line-dark);
      background: transparent;
      border-radius: 999px;
      width: 36px; height: 36px;
      cursor: pointer;
      font-size: 18px;
    }

    /* Custom Semantic Cursor (Desktop fine pointer only) */
    .custom-cursor {
      position: fixed;
      top: 0; left: 0;
      z-index: 100;
      pointer-events: none;
      width: 12px; height: 12px;
      border-radius: 999px;
      background: var(--accent);
      transform: translate(-50%, -50%);
      transition: width 0.25s ease, height 0.25s ease, background 0.25s ease;
      display: none;
      align-items: center;
      justify-content: center;
      color: #fff;
      font-size: 12px;
      font-weight: 600;
      white-space: nowrap;
    }
    .custom-cursor.has-label {
      width: 88px;
      height: 88px;
      background: var(--obsidian);
      border: 1px solid var(--accent);
    }
    @media (hover: hover) and (pointer: fine) {
      .custom-cursor { display: flex; }
    }
  </style>
</head>
<body>
  <header class="topbar">
    <a href="#hero" class="brand"><span class="brand-dot"></span>${brand}</a>
    <nav class="nav-links">
      ${showManifesto ? '<a href="#manifesto">宣言</a>' : ""}
      ${showGallery ? '<a href="#gallery">作品集</a>' : ""}
      ${showServices ? '<a href="#services">服务</a>' : ""}
      ${showCta ? '<a href="#cta">联系我们</a>' : ""}
    </nav>
  </header>

  <main>
    ${heroHtml}
    ${manifestoHtml}
    ${galleryHtml}
    ${servicesHtml}
    ${ctaHtml}
  </main>

  <div class="modal-backdrop" id="case-modal" role="dialog" aria-modal="true">
    <div class="modal-card">
      <div class="modal-top">
        <span class="case-idx" id="modal-idx">01 / 04</span>
        <button class="modal-close" id="modal-close" type="button" aria-label="关闭">×</button>
      </div>
      <h3 id="modal-title" style="margin:0 0 12px;font-size:24px;"></h3>
      <p id="modal-desc" style="margin:0 0 20px;line-height:1.8;color:#55524D;"></p>
      <div id="modal-tags" style="font-size:13px;color:var(--accent);font-weight:600;"></div>
    </div>
  </div>

  <div class="custom-cursor" id="custom-cursor" aria-hidden="true"></div>

  <script>
    (function () {
      var SPEED = ${speed.toFixed(2)};

      // 1. Native WebGL Ambient Shader
      ${config.enableWebGL ? buildInlineWebGLScript("agency", accent, speed) : ""}

      // 2. Accordion Interaction
      document.querySelectorAll(".acc-trigger").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var item = btn.closest(".acc-item");
          var wasOpen = item.classList.contains("is-open");
          document.querySelectorAll(".acc-item").forEach(function (el) {
            el.classList.remove("is-open");
            var b = el.querySelector(".acc-trigger");
            if (b) b.setAttribute("aria-expanded", "false");
          });
          if (!wasOpen) {
            item.classList.add("is-open");
            btn.setAttribute("aria-expanded", "true");
          }
        });
      });

      // 3. Case Detail Modal
      var cases = [
        { idx: "01 / 04", title: "岚境建筑美术馆 · 数字空间旗舰", desc: "以暖白宣纸质感与实时 WebGL 光影重建线上美术馆动线，上线首月平均停留时长提升 2.8 倍。", tags: "品牌官网 · WebGL 空间 · 视觉设计" },
        { idx: "02 / 04", title: "声澜工业声学 · 沉浸式产品发布", desc: "通过滚动驱动的声波着色器与精密微交互，呈现旗舰音响的声学结构与材质工艺。", tags: "GLSL 着色器 · 滚动叙事 · 交互工程" },
        { idx: "03 / 04", title: "素物当代器物 · 线上策展杂志", desc: "围绕中文阅读韵律打造混排栅格系统，将器物故事转化为如翻阅实体画册般的数字体验。", tags: "中文排版 · 策展体验 · 动效指导" },
        { idx: "04 / 04", title: "星轨概念出行 · 品牌数字中枢", desc: "构建跨端统一的动效规范与 60fps 旗舰发布站，兼顾桌面端电影感与移动端丝滑响应。", tags: "数字旗舰 · 动效系统 · 响应式工程" }
      ];
      var modal = document.getElementById("case-modal");
      var closeBtn = document.getElementById("modal-close");
      document.querySelectorAll(".case-card").forEach(function (card) {
        card.addEventListener("click", function () {
          var idx = Number(card.getAttribute("data-case") || 0);
          var data = cases[idx] || cases[0];
          document.getElementById("modal-idx").textContent = data.idx;
          document.getElementById("modal-title").textContent = data.title;
          document.getElementById("modal-desc").textContent = data.desc;
          document.getElementById("modal-tags").textContent = data.tags;
          modal.classList.add("is-open");
        });
      });
      if (closeBtn) closeBtn.addEventListener("click", function () { modal.classList.remove("is-open"); });
      if (modal) modal.addEventListener("click", function (e) { if (e.target === modal) modal.classList.remove("is-open"); });
      window.addEventListener("keydown", function (e) { if (e.key === "Escape" && modal) modal.classList.remove("is-open"); });

      // 4. CTA Feedback
      var ctaBtn = document.getElementById("cta-btn");
      if (ctaBtn) {
        ctaBtn.addEventListener("click", function () {
          ctaBtn.querySelector("span").textContent = "已收到垂询意向 ✓";
        });
      }

      // 5. Magnetic Buttons & Semantic Cursor
      if (window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        document.querySelectorAll(".js-magnetic").forEach(function (btn) {
          btn.addEventListener("pointermove", function (e) {
            var r = btn.getBoundingClientRect();
            var dx = (e.clientX - (r.left + r.width / 2)) * 0.24;
            var dy = (e.clientY - (r.top + r.height / 2)) * 0.24;
            btn.style.transform = "translate3d(" + dx + "px," + dy + "px,0)";
          });
          btn.addEventListener("pointerleave", function () {
            btn.style.transform = "translate3d(0,0,0)";
          });
        });

        var cursor = document.getElementById("custom-cursor");
        if (cursor) {
          window.addEventListener("pointermove", function (e) {
            cursor.style.left = e.clientX + "px";
            cursor.style.top = e.clientY + "px";
          }, { passive: true });
          document.querySelectorAll("[data-cursor-label]").forEach(function (el) {
            el.addEventListener("pointerenter", function () {
              cursor.textContent = el.getAttribute("data-cursor-label") || "";
              cursor.classList.add("has-label");
            });
            el.addEventListener("pointerleave", function () {
              cursor.textContent = "";
              cursor.classList.remove("has-label");
            });
          });
        }
      }

      // 6. CJK Intl.Segmenter Split + GSAP + Lenis Runtime
      function segmentChinese(text) {
        if (typeof Intl !== "undefined" && Intl.Segmenter) {
          var seg = new Intl.Segmenter("zh-CN", { granularity: "word" });
          return Array.from(seg.segment(text), function (s) { return s.segment; });
        }
        return Array.from(text);
      }

      window.__initMotionRuntime = function () {
        var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        var hasGsap = typeof window.gsap !== "undefined";
        var hasST = typeof window.ScrollTrigger !== "undefined";
        if (hasGsap && hasST) window.gsap.registerPlugin(window.ScrollTrigger);

        // Lenis Smooth Scroll
        if (!reduced && typeof window.Lenis !== "undefined") {
          var lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true });
          if (hasGsap && hasST) {
            lenis.on("scroll", window.ScrollTrigger.update);
            window.gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
            window.gsap.ticker.lagSmoothing(0);
          } else {
            (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(0);
          }
        }

        // CJK Headline Reveal
        var ready = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
        ready.then(function () {
          document.querySelectorAll(".js-cjk-reveal").forEach(function (el) {
            var raw = el.textContent || "";
            var parts = segmentChinese(raw);
            el.innerHTML = parts.map(function (p) {
              return '<span class="cjk-mask"><span class="cjk-word">' + p.replace(/</g, "&lt;") + '</span></span>';
            }).join("");
            if (hasGsap && !reduced) {
              window.gsap.from(el.querySelectorAll(".cjk-word"), {
                yPercent: 110,
                opacity: 0,
                duration: 0.85 / SPEED,
                stagger: 0.045 / SPEED,
                ease: "power3.out"
              });
            }
          });

          // Manifesto Scroll-Scrub Reveal
          document.querySelectorAll(".js-scrub-text").forEach(function (el) {
            var parts = segmentChinese((el.textContent || "").trim());
            el.innerHTML = parts.map(function (p) {
              return '<span class="scrub-seg">' + p.replace(/</g, "&lt;") + '</span>';
            }).join("");
            var segs = el.querySelectorAll(".scrub-seg");
            if (hasGsap && hasST && !reduced) {
              window.gsap.to(segs, {
                opacity: 1,
                stagger: 0.04,
                ease: "none",
                scrollTrigger: {
                  trigger: el,
                  start: "top 80%",
                  end: "bottom 42%",
                  scrub: true
                }
              });
            } else {
              segs.forEach(function (s) { s.style.opacity = "1"; });
            }
          });

          // Horizontal Pin Gallery on Desktop (>=768px)
          var track = document.getElementById("gallery-track");
          var section = document.getElementById("gallery");
          if (track && section && hasGsap && hasST && !reduced) {
            var mm = window.gsap.matchMedia();
            mm.add("(min-width: 768px)", function () {
              var scrollDist = function () { return Math.max(0, track.scrollWidth - window.innerWidth + 40); };
              window.gsap.to(track, {
                x: function () { return -scrollDist(); },
                ease: "none",
                scrollTrigger: {
                  trigger: section,
                  pin: true,
                  scrub: 0.8,
                  invalidateOnRefresh: true,
                  end: function () { return "+=" + scrollDist(); }
                }
              });
            });
          }
        });
      };
    })();
  </script>
  ${buildDomesticCdnLoader()}
</body>
</html>`;
}

function buildSaasStandaloneHtml(config: TemplateConfig): string {
  const brand = escapeHtml(config.brandName || "星枢 OS / NEXUS OS");
  const title = escapeHtml(
    config.heroTitle || "面向下一代研发团队的实时智能编排引擎"
  );
  const subtitle = escapeHtml(
    config.heroSubtitle ||
      "以毫秒级信号采集、自动化任务编排与零摩擦交付流水线，将复杂协作转化为清晰可控的工程节奏。"
  );
  const cta = escapeHtml(config.ctaText || "免费开启工作区");
  const accent = sanitizeColor(config.accentColor, "#38BDF8");
  const speed = clampSpeed(config.motionSpeed);
  const showHero = isEnabled(config.enabledSections, "hero");
  const showWorkflow = isEnabled(config.enabledSections, "workflow");
  const showBento = isEnabled(config.enabledSections, "bento");
  const showPricing = isEnabled(config.enabledSections, "pricing");
  const showCta = isEnabled(config.enabledSections, "cta");

  const webglCanvas = config.enableWebGL
    ? `<canvas id="ambient-webgl" aria-hidden="true"></canvas>`
    : "";

  const heroHtml = showHero
    ? `
    <section class="hero" id="hero">
      ${webglCanvas}
      <div class="grid-bg" aria-hidden="true"></div>
      <div class="container hero-inner">
        <div class="pill-badge"><span class="pulse-dot"></span>v2.4 实时编排内核已上线</div>
        <h1 class="display-title js-cjk-reveal">${title}</h1>
        <p class="hero-sub">${subtitle}</p>
        <div class="hero-actions">
          <a href="#${showWorkflow ? "workflow" : showCta ? "cta" : "hero"}" class="btn-primary js-magnetic">${cta} <span>→</span></a>
          <a href="#${showBento ? "bento" : "hero"}" class="btn-ghost">探索架构特性</a>
        </div>

        <div class="stage-wrap">
          <div class="stage-3d" id="hero-stage">
            <div class="stage-topbar">
              <div class="dots"><i></i><i></i><i></i></div>
              <span class="stage-url">workspace.nexus-os.cn / pipeline / production</span>
              <span class="stage-status">● 60 FPS SYNC</span>
            </div>
            <div class="stage-grid">
              <div class="stage-metric">
                <span class="m-label">P99 边缘延迟</span>
                <strong class="m-val">14.2 ms</strong>
                <span class="m-delta">↓ 38% 较上周</span>
              </div>
              <div class="stage-metric">
                <span class="m-label">今日自动编排</span>
                <strong class="m-val">12,840</strong>
                <span class="m-delta">99.98% 成功率</span>
              </div>
              <div class="stage-metric">
                <span class="m-label">活跃节点集群</span>
                <strong class="m-val">华东 · 华南 · 华北</strong>
                <span class="m-delta">全链路免翻墙直连</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>`
    : "";

  const workflowHtml = showWorkflow
    ? `
    <section class="section" id="workflow">
      <div class="container">
        <div class="kicker">01 / INTERACTIVE WORKFLOW</div>
        <h2 class="section-title">三态实时工作流控制台</h2>
        <div class="workflow-grid">
          <div class="wf-tabs" role="tablist">
            <button class="wf-tab is-active" type="button" data-step="0">
              <span class="wf-num">01</span>
              <div>
                <strong>信号采集</strong>
                <p>实时聚合代码提交、告警事件与客户反馈流。</p>
              </div>
            </button>
            <button class="wf-tab" type="button" data-step="1">
              <span class="wf-num">02</span>
              <div>
                <strong>智能编排</strong>
                <p>自动归类优先级、匹配负责人并触发验证流水线。</p>
              </div>
            </button>
            <button class="wf-tab" type="button" data-step="2">
              <span class="wf-num">03</span>
              <div>
                <strong>极速交付</strong>
                <p>一键灰度发布与实时遥测回滚保障。</p>
              </div>
            </button>
          </div>

          <div class="wf-board">
            <div class="wf-board-head">
              <div>
                <strong id="wf-board-title">信号采集队列</strong>
                <span id="wf-counter" class="wf-counter">共 4 项</span>
              </div>
              <div class="wf-filters">
                <button class="filter-pill is-active" type="button" data-filter="all">全部</button>
                <button class="filter-pill" type="button" data-filter="active">进行中</button>
                <button class="filter-pill" type="button" data-filter="done">已完成</button>
              </div>
            </div>
            <div class="wf-list" id="wf-list"></div>
          </div>
        </div>
      </div>
    </section>`
    : "";

  const bentoHtml = showBento
    ? `
    <section class="section" id="bento">
      <div class="container">
        <div class="kicker">02 / ARCHITECTURAL CAPABILITIES</div>
        <h2 class="section-title">为极致工程质感而生的 6 大内核</h2>
        <div class="bento-grid">
          <div class="bento-card span-2 js-spotlight">
            <span class="b-tag">REAL-TIME TELEMETRY</span>
            <h3>毫秒级全链路延迟监控</h3>
            <p>内置边缘节点探针，直观追踪每一条请求从触发到落盘的真实耗时。</p>
            <div class="sparkline" aria-hidden="true">
              <i style="height:42%"></i><i style="height:68%"></i><i style="height:54%"></i>
              <i style="height:82%"></i><i style="height:60%"></i><i style="height:46%"></i>
              <i style="height:38%"></i><i style="height:52%"></i><i style="height:30%"></i>
              <i style="height:26%"></i>
            </div>
          </div>

          <div class="bento-card js-spotlight">
            <span class="b-tag">COMMAND PALETTE</span>
            <h3>全局快捷键 ⌘K</h3>
            <p>无需离开键盘，毫秒直达任何流水线与环境配置。</p>
            <div class="kbd-row"><kbd>⌘</kbd><kbd>K</kbd><span class="kbd-hint">切换工作区</span></div>
          </div>

          <div class="bento-card js-spotlight">
            <span class="b-tag">CJK TYPOGRAPHY</span>
            <h3>原生中文分词引擎</h3>
            <p>基于 Intl.Segmenter 与国内系统字体栈，彻底消除中英混排错位。</p>
            <div class="metric-big">0 ms <small>字体闪烁</small></div>
          </div>

          <div class="bento-card span-2 js-spotlight">
            <span class="b-tag">ZERO-DOWNTIME PIPELINE</span>
            <h3>声明式多环境灰度发布</h3>
            <p>自动执行类型校验、安全扫描与金丝雀流量切换，异常毫秒级回滚。</p>
            <div class="pipe-steps">
              <span class="pipe-node ok">✓ Build</span>
              <span class="pipe-arrow">→</span>
              <span class="pipe-node ok">✓ Security</span>
              <span class="pipe-arrow">→</span>
              <span class="pipe-node live">● Canary 25%</span>
            </div>
          </div>
        </div>
      </div>
    </section>`
    : "";

  const pricingHtml = showPricing
    ? `
    <section class="section" id="pricing">
      <div class="container">
        <div class="pricing-head">
          <div>
            <div class="kicker">03 / TRANSPARENT PRICING</div>
            <h2 class="section-title">随团队规模平滑扩展</h2>
          </div>
          <div class="billing-toggle" role="group" aria-label="计费周期">
            <button type="button" class="bill-btn is-active" data-billing="monthly">月付</button>
            <button type="button" class="bill-btn" data-billing="yearly">年付省 20%</button>
          </div>
        </div>
        <div class="pricing-grid">
          <div class="price-card js-spotlight">
            <h3>探索版</h3>
            <p class="p-desc">适合个人开发者与小型验证团队</p>
            <div class="p-amount">¥<span class="js-price" data-m="0" data-y="0">0</span><small>/月</small></div>
            <ul>
              <li>最多 3 个活跃项目</li>
              <li>国内边缘节点预览</li>
              <li>社区支持与基础遥测</li>
            </ul>
            <a href="#cta" class="btn-ghost full">立即开始</a>
          </div>

          <div class="price-card is-featured js-spotlight">
            <span class="featured-pill">推荐方案</span>
            <h3>专业版</h3>
            <p class="p-desc">面向高速成长的产品与研发团队</p>
            <div class="p-amount">¥<span class="js-price" data-m="299" data-y="239">299</span><small>/席位/月</small></div>
            <ul>
              <li>无限工作流与自动编排</li>
              <li>全链路 P99 实时监控</li>
              <li>自定义域名与权限审计</li>
            </ul>
            <a href="#cta" class="btn-primary full">${cta}</a>
          </div>

          <div class="price-card js-spotlight">
            <h3>企业旗舰版</h3>
            <p class="p-desc">私有化部署与专属 SLA 保障</p>
            <div class="p-amount">¥<span class="js-price" data-m="1299" data-y="1039">1299</span><small>/月起</small></div>
            <ul>
              <li>专属私有集群 / 混合云</li>
              <li>SSO 单点登录与等保合规</li>
              <li>7×24 架构师专属响应</li>
            </ul>
            <a href="#cta" class="btn-ghost full">联系解决方案架构师</a>
          </div>
        </div>
      </div>
    </section>`
    : "";

  const ctaHtml = showCta
    ? `
    <section class="cta-section" id="cta">
      <div class="container">
        <div class="cta-box js-spotlight">
          <h2>让每一次交付都精准如钟表</h2>
          <p>无需繁琐配置，立即体验 ${brand} 带来的建筑级工程秩序。</p>
          <button type="button" class="btn-primary js-magnetic" id="saas-cta-btn">${cta} <span>→</span></button>
        </div>
        <footer class="footer">
          <span>© ${new Date().getFullYear()} ${brand}</span>
          <span>Motion Studio V2 Standalone Export</span>
        </footer>
      </div>
    </section>`
    : "";

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${brand} — 现代智能产品工作台</title>
  <style>
    :root {
      --bg: #090A0F;
      --surface: #0F111A;
      --line: rgba(255, 255, 255, 0.09);
      --text: #F1F5F9;
      --muted: #94A3B8;
      --accent: ${accent};
      --font-sans: "PingFang SC", "HarmonyOS Sans SC", "MiSans", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif;
    }
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: var(--bg);
      color: var(--text);
      font-family: var(--font-sans);
      -webkit-font-smoothing: antialiased;
      overflow-x: clip;
    }
    a { color: inherit; text-decoration: none; }
    .container {
      width: min(1240px, 100%);
      margin: 0 auto;
      padding: 0 clamp(20px, 4vw, 48px);
    }

    /* Header */
    .topbar {
      position: fixed;
      top: 0; left: 0; right: 0;
      z-index: 40;
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 16px clamp(20px, 4vw, 48px);
      background: rgba(9, 10, 15, 0.78);
      backdrop-filter: blur(14px);
      border-bottom: 1px solid var(--line);
    }
    .brand {
      font-weight: 700;
      font-size: 15px;
      letter-spacing: 0.04em;
      display: inline-flex;
      align-items: center;
      gap: 10px;
    }
    .brand-mark {
      width: 10px; height: 10px;
      border-radius: 3px;
      background: var(--accent);
      box-shadow: 0 0 14px color-mix(in srgb, var(--accent) 65%, transparent);
    }
    .nav-links {
      display: flex;
      gap: 26px;
      font-size: 13px;
      color: var(--muted);
    }
    .nav-links a:hover { color: var(--text); }
    @media (max-width: 767px) { .nav-links { display: none; } }

    /* Hero */
    .hero {
      position: relative;
      padding: 136px 0 88px;
      overflow: hidden;
    }
    #ambient-webgl, .grid-bg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
    }
    #ambient-webgl { z-index: 0; opacity: 0.9; }
    .grid-bg {
      z-index: 1;
      background-image:
        linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px);
      background-size: 56px 56px;
      mask-image: radial-gradient(circle at 50% 20%, black 20%, transparent 78%);
    }
    .hero-inner {
      position: relative;
      z-index: 2;
      text-align: center;
    }
    .pill-badge {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 6px 14px;
      border-radius: 999px;
      border: 1px solid var(--line);
      background: rgba(255, 255, 255, 0.04);
      font-size: 12px;
      color: var(--muted);
      margin-bottom: 24px;
    }
    .pulse-dot {
      width: 7px; height: 7px;
      border-radius: 50%;
      background: var(--accent);
    }
    .display-title {
      margin: 0 auto;
      max-width: 20ch;
      font-size: clamp(34px, 5.6vw, 72px);
      line-height: 1.12;
      letter-spacing: -0.03em;
      font-weight: 700;
    }
    .cjk-mask { display: inline-block; overflow: hidden; vertical-align: bottom; }
    .cjk-word { display: inline-block; will-change: transform, opacity; }
    .hero-sub {
      margin: 22px auto 0;
      max-width: 58ch;
      font-size: clamp(15px, 1.3vw, 18px);
      line-height: 1.75;
      color: var(--muted);
    }
    .hero-actions {
      margin-top: 32px;
      display: flex;
      justify-content: center;
      flex-wrap: wrap;
      gap: 14px;
    }
    .btn-primary, .btn-ghost {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 13px 26px;
      border-radius: 10px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid transparent;
      font-family: inherit;
      transition: background 0.2s ease, border-color 0.2s ease;
      will-change: transform;
    }
    .btn-primary {
      background: var(--accent);
      color: #061018;
    }
    .btn-primary:hover { filter: brightness(1.08); }
    .btn-ghost {
      background: rgba(255,255,255,0.03);
      border-color: var(--line);
      color: var(--text);
    }
    .btn-ghost:hover { border-color: rgba(255,255,255,0.25); }
    .full { width: 100%; }

    /* 3D Perspective Stage */
    .stage-wrap {
      margin-top: 56px;
      perspective: 1200px;
    }
    .stage-3d {
      background: linear-gradient(180deg, rgba(19, 22, 34, 0.92), rgba(11, 13, 21, 0.96));
      border: 1px solid var(--line);
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 32px 80px rgba(0, 0, 0, 0.55);
      transform: rotateX(10deg) scale(0.97);
      transform-origin: center top;
      will-change: transform;
    }
    .stage-topbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 18px;
      border-bottom: 1px solid var(--line);
      font-size: 12px;
      color: var(--muted);
      gap: 10px;
    }
    .dots { display: flex; gap: 6px; }
    .dots i { width: 9px; height: 9px; border-radius: 50%; background: rgba(255,255,255,0.18); display: block; }
    .stage-url { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .stage-status { color: var(--accent); font-weight: 600; flex-shrink: 0; }
    .stage-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 1px;
      background: var(--line);
    }
    @media (max-width: 767px) { .stage-grid { grid-template-columns: 1fr; } }
    .stage-metric {
      background: var(--surface);
      padding: 28px 24px;
      text-align: left;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .m-label { font-size: 12px; color: var(--muted); }
    .m-val { font-size: 26px; letter-spacing: -0.02em; }
    .m-delta { font-size: 12px; color: var(--accent); }

    /* Sections */
    .section {
      padding: clamp(72px, 9vw, 120px) 0;
      border-top: 1px solid var(--line);
    }
    .kicker {
      font-size: 12px;
      letter-spacing: 0.16em;
      color: var(--accent);
      margin-bottom: 12px;
    }
    .section-title {
      margin: 0 0 36px;
      font-size: clamp(26px, 3.6vw, 44px);
      letter-spacing: -0.02em;
    }

    /* Workflow */
    .workflow-grid {
      display: grid;
      grid-template-columns: 1fr 1.35fr;
      gap: 24px;
      align-items: start;
    }
    @media (max-width: 900px) { .workflow-grid { grid-template-columns: 1fr; } }
    .wf-tabs { display: flex; flex-direction: column; gap: 12px; }
    .wf-tab {
      display: flex;
      gap: 16px;
      align-items: flex-start;
      text-align: left;
      padding: 20px;
      border-radius: 14px;
      border: 1px solid var(--line);
      background: rgba(255,255,255,0.02);
      color: var(--text);
      cursor: pointer;
      font-family: inherit;
      transition: border-color 0.25s ease, background 0.25s ease;
    }
    .wf-tab.is-active {
      border-color: color-mix(in srgb, var(--accent) 60%, transparent);
      background: color-mix(in srgb, var(--accent) 8%, var(--surface));
    }
    .wf-num { font-size: 12px; color: var(--accent); font-weight: 700; padding-top: 3px; }
    .wf-tab strong { display: block; font-size: 16px; margin-bottom: 6px; }
    .wf-tab p { margin: 0; font-size: 13px; color: var(--muted); line-height: 1.6; }

    .wf-board {
      border: 1px solid var(--line);
      border-radius: 16px;
      background: var(--surface);
      padding: 22px;
    }
    .wf-board-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
      padding-bottom: 16px;
      border-bottom: 1px solid var(--line);
      margin-bottom: 16px;
    }
    .wf-counter { font-size: 12px; color: var(--muted); margin-left: 10px; }
    .wf-filters { display: flex; gap: 8px; }
    .filter-pill {
      padding: 5px 12px;
      border-radius: 999px;
      border: 1px solid var(--line);
      background: transparent;
      color: var(--muted);
      font-size: 12px;
      cursor: pointer;
      font-family: inherit;
    }
    .filter-pill.is-active {
      background: var(--accent);
      border-color: var(--accent);
      color: #061018;
      font-weight: 600;
    }
    .wf-list { display: flex; flex-direction: column; gap: 10px; }
    .wf-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      padding: 14px 16px;
      border-radius: 10px;
      border: 1px solid var(--line);
      background: rgba(255,255,255,0.02);
      cursor: pointer;
      transition: border-color 0.2s ease;
    }
    .wf-item:hover { border-color: rgba(255,255,255,0.22); }
    .wf-item-title { font-size: 14px; font-weight: 500; }
    .wf-item-meta { font-size: 12px; color: var(--muted); margin-top: 3px; }
    .wf-badge {
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 600;
      flex-shrink: 0;
    }
    .wf-badge.active { background: color-mix(in srgb, var(--accent) 18%, transparent); color: var(--accent); }
    .wf-badge.done { background: rgba(52, 211, 153, 0.16); color: #34D399; }

    /* Bento Grid with 1px Spotlight */
    .bento-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 18px;
    }
    @media (max-width: 900px) { .bento-grid { grid-template-columns: 1fr; } }
    .span-2 { grid-column: span 2; }
    @media (max-width: 900px) { .span-2 { grid-column: span 1; } }

    .js-spotlight {
      position: relative;
      --mx: 50%;
      --my: 50%;
    }
    .js-spotlight::before {
      content: "";
      position: absolute;
      inset: 0;
      border-radius: inherit;
      padding: 1px;
      background: radial-gradient(320px circle at var(--mx) var(--my), color-mix(in srgb, var(--accent) 75%, transparent), transparent 65%);
      -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
      -webkit-mask-composite: xor;
      mask-composite: exclude;
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.25s ease;
    }
    .js-spotlight:hover::before { opacity: 1; }

    .bento-card {
      border-radius: 16px;
      border: 1px solid var(--line);
      background: var(--surface);
      padding: 26px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      transition: transform 0.25s ease;
    }
    .b-tag { font-size: 11px; letter-spacing: 0.14em; color: var(--accent); }
    .bento-card h3 { margin: 0; font-size: 20px; }
    .bento-card p { margin: 0; font-size: 14px; color: var(--muted); line-height: 1.65; }
    .sparkline {
      margin-top: 16px;
      height: 64px;
      display: flex;
      align-items: flex-end;
      gap: 8px;
    }
    .sparkline i {
      flex: 1;
      border-radius: 4px 4px 0 0;
      background: linear-gradient(180deg, var(--accent), rgba(56,189,248,0.12));
    }
    .kbd-row { margin-top: 14px; display: flex; align-items: center; gap: 8px; }
    kbd {
      padding: 6px 11px;
      border-radius: 7px;
      border: 1px solid rgba(255,255,255,0.18);
      background: rgba(255,255,255,0.06);
      font-family: inherit;
      font-size: 13px;
    }
    .kbd-hint { font-size: 12px; color: var(--muted); }
    .metric-big { margin-top: 10px; font-size: 32px; font-weight: 700; color: var(--accent); }
    .metric-big small { font-size: 13px; color: var(--muted); font-weight: 400; }
    .pipe-steps { margin-top: 16px; display: flex; align-items: center; flex-wrap: wrap; gap: 10px; font-size: 13px; }
    .pipe-node { padding: 6px 12px; border-radius: 8px; border: 1px solid var(--line); }
    .pipe-node.ok { color: #34D399; border-color: rgba(52,211,153,0.3); }
    .pipe-node.live { color: var(--accent); border-color: color-mix(in srgb, var(--accent) 45%, transparent); }
    .pipe-arrow { color: var(--muted); }

    /* Pricing */
    .pricing-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      flex-wrap: wrap;
      gap: 20px;
      margin-bottom: 36px;
    }
    .pricing-head .section-title { margin-bottom: 0; }
    .billing-toggle {
      display: inline-flex;
      padding: 4px;
      border-radius: 999px;
      border: 1px solid var(--line);
      background: var(--surface);
    }
    .bill-btn {
      border: 0;
      background: transparent;
      color: var(--muted);
      padding: 8px 16px;
      border-radius: 999px;
      font-size: 13px;
      cursor: pointer;
      font-family: inherit;
    }
    .bill-btn.is-active {
      background: var(--accent);
      color: #061018;
      font-weight: 600;
    }
    .pricing-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 20px;
    }
    @media (max-width: 900px) { .pricing-grid { grid-template-columns: 1fr; } }
    .price-card {
      border-radius: 16px;
      border: 1px solid var(--line);
      background: var(--surface);
      padding: 28px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .price-card.is-featured {
      border-color: color-mix(in srgb, var(--accent) 55%, transparent);
    }
    .featured-pill {
      align-self: flex-start;
      padding: 4px 10px;
      border-radius: 999px;
      background: color-mix(in srgb, var(--accent) 16%, transparent);
      color: var(--accent);
      font-size: 11px;
      font-weight: 600;
    }
    .price-card h3 { margin: 0; font-size: 20px; }
    .p-desc { margin: 0; font-size: 13px; color: var(--muted); }
    .p-amount { font-size: 36px; font-weight: 700; letter-spacing: -0.02em; }
    .p-amount small { font-size: 13px; color: var(--muted); font-weight: 400; margin-left: 4px; }
    .price-card ul {
      list-style: none;
      padding: 0;
      margin: 6px 0 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      font-size: 14px;
      color: var(--muted);
    }
    .price-card li::before { content: "✓ "; color: var(--accent); }

    /* CTA & Footer */
    .cta-section {
      padding: 72px 0 40px;
      border-top: 1px solid var(--line);
    }
    .cta-box {
      border-radius: 20px;
      border: 1px solid var(--line);
      background: linear-gradient(180deg, rgba(17, 20, 31, 0.95), rgba(9, 10, 15, 0.98));
      padding: clamp(36px, 6vw, 72px);
      text-align: center;
    }
    .cta-box h2 { margin: 0 0 12px; font-size: clamp(26px, 4vw, 44px); }
    .cta-box p { margin: 0 auto 28px; max-width: 48ch; color: var(--muted); }
    .footer {
      margin-top: 48px;
      padding-top: 22px;
      border-top: 1px solid var(--line);
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      font-size: 13px;
      color: var(--muted);
    }
  </style>
</head>
<body>
  <header class="topbar">
    <a href="#hero" class="brand"><span class="brand-mark"></span>${brand}</a>
    <nav class="nav-links">
      ${showWorkflow ? '<a href="#workflow">工作流</a>' : ""}
      ${showBento ? '<a href="#bento">架构特性</a>' : ""}
      ${showPricing ? '<a href="#pricing">定价</a>' : ""}
      ${showCta ? '<a href="#cta">开始使用</a>' : ""}
    </nav>
  </header>

  <main>
    ${heroHtml}
    ${workflowHtml}
    ${bentoHtml}
    ${pricingHtml}
    ${ctaHtml}
  </main>

  <script>
    (function () {
      var SPEED = ${speed.toFixed(2)};

      // 1. Native WebGL Ambient Shader
      ${config.enableWebGL ? buildInlineWebGLScript("saas", accent, speed) : ""}

      // 2. Interactive Workflow Tabs & Filterable Live Dashboard
      var steps = [
        {
          title: "信号采集队列",
          items: [
            { id: "SIG-204", title: "边缘节点华东区 P99 波动预警", meta: "自动聚合 · 2 分钟前", status: "active" },
            { id: "SIG-205", title: "PR #842 动效引擎核心合并请求", meta: "GitHub Webhook · 5 分钟前", status: "done" },
            { id: "SIG-206", title: "客户工单：移动端 Safari 惯性参数调优", meta: "高优先级 · 11 分钟前", status: "active" },
            { id: "SIG-207", title: "CDN 国内静态镜像健康检查通过", meta: "系统巡检 · 18 分钟前", status: "done" }
          ]
        },
        {
          title: "智能编排流水线",
          items: [
            { id: "ORC-112", title: "自动分配 WebGL 性能回归测试至 QA", meta: "规则命中 #R09 · 刚刚", status: "active" },
            { id: "ORC-113", title: "生成单文件 HTML 预览产物并推送审阅", meta: "构建耗时 1.4s", status: "done" },
            { id: "ORC-114", title: "依赖安全审计与许可证合规校验", meta: "全部 MIT 通过", status: "done" }
          ]
        },
        {
          title: "极速交付发布台",
          items: [
            { id: "REL-088", title: "v2.4.0 金丝雀灰度切流 25%", meta: "错误率 0.00% · 运行中", status: "active" },
            { id: "REL-089", title: "静态资产同步至国内三线加速节点", meta: "耗时 3.1s · 已完成", status: "done" },
            { id: "REL-090", title: "自动生成中文版本更新日志并通知团队", meta: "已推送飞书/企微", status: "done" }
          ]
        }
      ];
      var currentStep = 0;
      var currentFilter = "all";

      function renderWorkflow() {
        var list = document.getElementById("wf-list");
        var titleEl = document.getElementById("wf-board-title");
        var counterEl = document.getElementById("wf-counter");
        if (!list) return;
        var data = steps[currentStep];
        if (titleEl) titleEl.textContent = data.title;
        var filtered = data.items.filter(function (it) {
          return currentFilter === "all" || it.status === currentFilter;
        });
        if (counterEl) counterEl.textContent = "显示 " + filtered.length + " / " + data.items.length + " 项（点击卡片可切换状态）";
        list.innerHTML = filtered.map(function (it) {
          return '<div class="wf-item" data-id="' + it.id + '">' +
            '<div><div class="wf-item-title">' + it.id + ' · ' + it.title + '</div><div class="wf-item-meta">' + it.meta + '</div></div>' +
            '<span class="wf-badge ' + it.status + '">' + (it.status === "done" ? "已完成" : "进行中") + '</span>' +
          '</div>';
        }).join("");
        list.querySelectorAll(".wf-item").forEach(function (row) {
          row.addEventListener("click", function () {
            var id = row.getAttribute("data-id");
            var found = data.items.find(function (x) { return x.id === id; });
            if (found) {
              found.status = found.status === "done" ? "active" : "done";
              renderWorkflow();
            }
          });
        });
      }
      renderWorkflow();

      document.querySelectorAll(".wf-tab").forEach(function (tab) {
        tab.addEventListener("click", function () {
          document.querySelectorAll(".wf-tab").forEach(function (t) { t.classList.remove("is-active"); });
          tab.classList.add("is-active");
          currentStep = Number(tab.getAttribute("data-step") || 0);
          renderWorkflow();
        });
      });

      document.querySelectorAll(".filter-pill").forEach(function (pill) {
        pill.addEventListener("click", function () {
          document.querySelectorAll(".filter-pill").forEach(function (p) { p.classList.remove("is-active"); });
          pill.classList.add("is-active");
          currentFilter = pill.getAttribute("data-filter") || "all";
          renderWorkflow();
        });
      });

      // 3. Pricing Billing Toggle
      document.querySelectorAll(".bill-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          document.querySelectorAll(".bill-btn").forEach(function (b) { b.classList.remove("is-active"); });
          btn.classList.add("is-active");
          var mode = btn.getAttribute("data-billing");
          document.querySelectorAll(".js-price").forEach(function (el) {
            el.textContent = mode === "yearly" ? el.getAttribute("data-y") : el.getAttribute("data-m");
          });
        });
      });

      // 4. Spotlight Border Tracking & Magnetic CTA
      document.querySelectorAll(".js-spotlight").forEach(function (card) {
        card.addEventListener("pointermove", function (e) {
          var r = card.getBoundingClientRect();
          card.style.setProperty("--mx", (e.clientX - r.left) + "px");
          card.style.setProperty("--my", (e.clientY - r.top) + "px");
        });
      });

      if (window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        document.querySelectorAll(".js-magnetic").forEach(function (btn) {
          btn.addEventListener("pointermove", function (e) {
            var r = btn.getBoundingClientRect();
            var dx = (e.clientX - (r.left + r.width / 2)) * 0.22;
            var dy = (e.clientY - (r.top + r.height / 2)) * 0.22;
            btn.style.transform = "translate3d(" + dx + "px," + dy + "px,0)";
          });
          btn.addEventListener("pointerleave", function () {
            btn.style.transform = "translate3d(0,0,0)";
          });
        });
      }

      var saasCta = document.getElementById("saas-cta-btn");
      if (saasCta) {
        saasCta.addEventListener("click", function () {
          saasCta.textContent = "工作区初始化就绪 ✓";
        });
      }

      // 5. CJK Intl.Segmenter + GSAP + Lenis
      function segmentChinese(text) {
        if (typeof Intl !== "undefined" && Intl.Segmenter) {
          var seg = new Intl.Segmenter("zh-CN", { granularity: "word" });
          return Array.from(seg.segment(text), function (s) { return s.segment; });
        }
        return Array.from(text);
      }

      window.__initMotionRuntime = function () {
        var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        var hasGsap = typeof window.gsap !== "undefined";
        var hasST = typeof window.ScrollTrigger !== "undefined";
        if (hasGsap && hasST) window.gsap.registerPlugin(window.ScrollTrigger);

        if (!reduced && typeof window.Lenis !== "undefined") {
          var lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true });
          if (hasGsap && hasST) {
            lenis.on("scroll", window.ScrollTrigger.update);
            window.gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
            window.gsap.ticker.lagSmoothing(0);
          } else {
            (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(0);
          }
        }

        var ready = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
        ready.then(function () {
          document.querySelectorAll(".js-cjk-reveal").forEach(function (el) {
            var parts = segmentChinese(el.textContent || "");
            el.innerHTML = parts.map(function (p) {
              return '<span class="cjk-mask"><span class="cjk-word">' + p.replace(/</g, "&lt;") + '</span></span>';
            }).join("");
            if (hasGsap && !reduced) {
              window.gsap.from(el.querySelectorAll(".cjk-word"), {
                yPercent: 110,
                opacity: 0,
                duration: 0.8 / SPEED,
                stagger: 0.04 / SPEED,
                ease: "power3.out"
              });
            }
          });

          var stage = document.getElementById("hero-stage");
          if (stage && hasGsap && hasST && !reduced) {
            window.gsap.to(stage, {
              rotateX: 0,
              scale: 1,
              ease: "none",
              scrollTrigger: {
                trigger: stage,
                start: "top 85%",
                end: "top 30%",
                scrub: true
              }
            });
          } else if (stage) {
            stage.style.transform = "none";
          }
        });
      };
    })();
  </script>
  ${buildDomesticCdnLoader()}
</body>
</html>`;
}

/**
 * Generates a genuinely interactive, double-click-runnable standalone `.html` file
 * for the selected flagship template (`agency` or `saas`), reflecting every
 * TemplateConfig customization (brandName, heroTitle, heroSubtitle, accentColor,
 * motionSpeed, enableWebGL, enabledSections, ctaText).
 */
export function generateStandaloneTemplateHtml(
  templateId: TemplateId,
  config: TemplateConfig
): string {
  if (templateId === "agency") {
    return buildAgencyStandaloneHtml(config);
  }
  return buildSaasStandaloneHtml(config);
}
