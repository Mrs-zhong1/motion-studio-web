import type { TemplateId } from "../motion/types";
import {
  normalizeCustomMedia,
  normalizeNodeTransforms,
  type CustomMediaConfig,
  type NodeTransform,
} from "../whiteboard/types";
import {
  normalizeFreeformNodes,
  normalizeUniversalOverrides,
  type FreeformNode,
  type UniversalElementOverride,
} from "../whiteboard/universal-editor";
import type { SavedProjectSnapshot } from "../whiteboard/projects-store";

export type CommunityLicense =
  | "preview-only"
  | "remix-attribution"
  | "commercial-open";

export type CommunitySubmissionType =
  | "whiteboard-project"
  | "standalone-html";

export interface CommunitySecurityAudit {
  passed: boolean;
  score: number;
  sizeKb: number;
  hasViewportMeta: boolean;
  externalScriptCount: number;
  warnings: string[];
}

export interface CommunityWorkRecord {
  id: string;
  title: string;
  summary: string;
  authorName: string;
  authorUrl?: string;
  category: string;
  license: CommunityLicense;
  submissionType: CommunitySubmissionType;
  templateId?: TemplateId;
  projectSnapshot?: SavedProjectSnapshot;
  htmlContent?: string;
  coverImage?: string;
  createdAt: number;
  isLocalDraft?: boolean;
  audit: CommunitySecurityAudit;
}

export interface SubmitCommunityWorkInput {
  id?: string;
  title: string;
  summary: string;
  authorName: string;
  authorUrl?: string;
  category: string;
  license: CommunityLicense;
  submissionType: CommunitySubmissionType;
  templateId?: TemplateId;
  projectSnapshot?: SavedProjectSnapshot;
  htmlContent?: string;
  coverImage?: string;
  createdAt?: number;
  isLocalDraft?: boolean;
}

export interface CommunitySubmissionEnvelope {
  schema: "ms-community-submission-v1";
  exportedAt: string;
  submission: CommunityWorkRecord;
}

export const COMMUNITY_DB_NAME = "motion-studio-community-db";
export const COMMUNITY_STORE_NAME = "submissions";
export const COMMUNITY_FALLBACK_STORAGE_KEY = "ms-v2-community-fallback";
export const COMMUNITY_SUBMISSION_SCHEMA = "ms-community-submission-v1" as const;

const DB_VERSION = 1;

const VALID_LICENSES: ReadonlySet<CommunityLicense> = new Set([
  "preview-only",
  "remix-attribution",
  "commercial-open",
]);

const VALID_SUBMISSION_TYPES: ReadonlySet<CommunitySubmissionType> = new Set([
  "whiteboard-project",
  "standalone-html",
]);

const SAFE_ANIMATION_CDN_HOSTS: ReadonlySet<string> = new Set([
  "cdn.staticfile.net",
  "cdn.jsdelivr.net",
  "unpkg.com",
  "cdnjs.cloudflare.com",
  "esm.sh",
]);

const SAFE_ANIMATION_LIB_PATTERN =
  /(?:^|\/|@)(?:gsap|scrolltrigger|lenis|three|ogl|animejs|anime|lottie|motion-one)(?:[/@.-]|$)/i;

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function hasIndexedDB(): boolean {
  return isBrowser() && typeof window.indexedDB !== "undefined";
}

function measureUtf8Kb(text: string): number {
  if (!text) return 0;
  let bytes = text.length;
  if (typeof TextEncoder !== "undefined") {
    bytes = new TextEncoder().encode(text).length;
  }
  return Number((bytes / 1024).toFixed(1));
}

function isSafeAnimationScriptUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    if (!SAFE_ANIMATION_CDN_HOSTS.has(host)) return false;
    return SAFE_ANIMATION_LIB_PATTERN.test(parsed.pathname);
  } catch {
    return false;
  }
}

/**
 * Audits standalone HTML content for sandbox safety, payload budget,
 * external script hygiene, and mobile viewport readiness.
 */
export function auditHtmlSecurity(html: string): CommunitySecurityAudit {
  const source = typeof html === "string" ? html : "";
  const sizeKb = measureUtf8Kb(source);
  const hasViewportMeta =
    /<meta\b[^>]*name\s*=\s*["']viewport["'][^>]*>/i.test(source);

  const warnings: string[] = [];
  let score = 100;
  let hasCriticalRisk = false;

  // 1. Scan external <script src="..."> tags
  const scriptSrcRegex =
    /<script\b[^>]*\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))[^>]*>/gi;
  let externalScriptCount = 0;
  const riskyScriptUrls: string[] = [];
  let match: RegExpExecArray | null = scriptSrcRegex.exec(source);
  while (match !== null) {
    const src = (match[1] ?? match[2] ?? match[3] ?? "").trim();
    if (src) {
      externalScriptCount += 1;
      if (!isSafeAnimationScriptUrl(src)) {
        riskyScriptUrls.push(src);
      }
    }
    match = scriptSrcRegex.exec(source);
  }

  if (riskyScriptUrls.length > 0) {
    hasCriticalRisk = true;
    score -= Math.min(45, riskyScriptUrls.length * 30);
    warnings.push(
      `检测到 ${riskyScriptUrls.length} 个未在白名单内的外部脚本（仅允许常见动效 CDN，如 gsap / lenis / three）`
    );
  } else if (externalScriptCount > 5) {
    score -= 5;
    warnings.push(
      `引用了 ${externalScriptCount} 个外部动效脚本，建议精简以提升离线预览速度`
    );
  }

  // 2. Scan frame/sandbox breakout attempts
  const hasBreakout =
    /\b(?:window\s*\.\s*top|top\s*\.\s*location|window\s*\.\s*parent|parent\s*\.\s*location|window\s*\.\s*frameElement|self\s*!==?\s*top|window\s*!==?\s*top)\b/i.test(
      source
    );
  if (hasBreakout) {
    hasCriticalRisk = true;
    score -= 35;
    warnings.push(
      "检测到疑似跳出沙箱脚本（window.top / parent.location / frameElement）"
    );
  }

  // 3. Scan cookie access
  const hasCookieAccess = /\bdocument\s*\.\s*cookie\b/i.test(source);
  if (hasCookieAccess) {
    hasCriticalRisk = true;
    score -= 35;
    warnings.push("检测到敏感 Cookie 访问（document.cookie）");
  }

  // 4. Scan <base href> hijacking or javascript: URLs
  if (/<base\b[^>]*href\s*=/i.test(source)) {
    hasCriticalRisk = true;
    score -= 20;
    warnings.push("检测到 <base href> 标签，可能影响沙箱相对路径解析");
  }
  if (/javascript\s*:/i.test(source)) {
    score -= 15;
    warnings.push("检测到 javascript: 伪协议链接，建议改为标准事件监听");
  }

  // 5. Payload budget check
  if (sizeKb > 2048) {
    hasCriticalRisk = true;
    score -= 25;
    warnings.push(
      `单文件体积 ${sizeKb} KB 超过 2048 KB 上限，请压缩内联媒体资源`
    );
  } else if (sizeKb > 1024) {
    score -= 10;
    warnings.push(
      `单文件体积 ${sizeKb} KB 超过 1024 KB，建议适当压缩内联图片`
    );
  }

  // 6. Viewport meta check
  if (!hasViewportMeta) {
    score -= 10;
    warnings.push("缺少 <meta name=\"viewport\"> 响应式视口标签，移动端可能缩放异常");
  }

  const clampedScore = Math.max(0, Math.min(100, Math.round(score)));
  const passed = !hasCriticalRisk && clampedScore >= 60;

  return {
    passed,
    score: clampedScore,
    sizeKb,
    hasViewportMeta,
    externalScriptCount,
    warnings,
  };
}

function buildSvgCover(
  bgStart: string,
  bgEnd: string,
  accentA: string,
  accentB: string,
  kicker: string,
  title: string
): string {
  const safeKicker = kicker.replace(/[<>&"']/g, "");
  const safeTitle = title.replace(/[<>&"']/g, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 600"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bgStart}"/><stop offset="100%" stop-color="${bgEnd}"/></linearGradient><radialGradient id="g1" cx="28%" cy="32%" r="58%"><stop offset="0%" stop-color="${accentA}" stop-opacity="0.65"/><stop offset="100%" stop-color="${bgStart}" stop-opacity="0"/></radialGradient><radialGradient id="g2" cx="76%" cy="72%" r="52%"><stop offset="0%" stop-color="${accentB}" stop-opacity="0.52"/><stop offset="100%" stop-color="${bgEnd}" stop-opacity="0"/></radialGradient></defs><rect width="960" height="600" fill="url(#bg)"/><rect width="960" height="600" fill="url(#g1)"/><rect width="960" height="600" fill="url(#g2)"/><rect x="44" y="44" width="872" height="512" rx="18" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="1"/><circle cx="720" cy="220" r="118" fill="none" stroke="${accentA}" stroke-opacity="0.45" stroke-width="1.5"/><circle cx="720" cy="220" r="76" fill="${accentB}" fill-opacity="0.16"/><text x="82" y="128" fill="rgba(255,255,255,0.72)" font-family="ui-monospace,monospace" font-size="16" letter-spacing="4">${safeKicker}</text><text x="82" y="476" fill="#FFFFFF" font-family="system-ui,sans-serif" font-size="40" font-weight="600">${safeTitle}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const SEED_AURORA_FOLIO_HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>极光光学作品集 · Aurora Folio</title>
  <style>
    :root {
      --bg: #070911;
      --panel: rgba(17, 22, 36, 0.72);
      --fg: #F8FAFC;
      --muted: #94A3B8;
      --line: rgba(148, 163, 184, 0.2);
      --c1: #38BDF8;
      --c2: #818CF8;
      --c3: #F472B6;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      background: var(--bg);
      color: var(--fg);
      font-family: "PingFang SC", "HarmonyOS Sans SC", "Noto Sans SC", system-ui, sans-serif;
      overflow-x: hidden;
    }
    #aurora-bg {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      z-index: 0;
      pointer-events: none;
    }
    .shell {
      position: relative;
      z-index: 1;
      max-width: 1080px;
      margin: 0 auto;
      padding: 32px clamp(20px, 4vw, 48px) 84px;
    }
    header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 24px;
      border-bottom: 1px solid var(--line);
      font-size: 13px;
      letter-spacing: 0.08em;
    }
    .dot {
      display: inline-block;
      width: 8px;
      height: 8px;
      border-radius: 999px;
      background: linear-gradient(135deg, var(--c1), var(--c3));
      margin-right: 10px;
      box-shadow: 0 0 14px var(--c1);
    }
    .hero {
      padding: clamp(56px, 10vw, 108px) 0 48px;
    }
    .kicker {
      font-family: ui-monospace, SFMono-Regular, monospace;
      font-size: 12px;
      letter-spacing: 0.22em;
      color: var(--c1);
      margin-bottom: 16px;
    }
    h1 {
      font-size: clamp(34px, 6vw, 68px);
      line-height: 1.08;
      letter-spacing: -0.03em;
      max-width: 14ch;
      background: linear-gradient(125deg, #FFFFFF 15%, var(--c1) 60%, var(--c3) 100%);
      -webkit-background-clip: text;
      color: transparent;
    }
    .lead {
      margin-top: 20px;
      max-width: 52ch;
      font-size: 16px;
      line-height: 1.8;
      color: var(--muted);
    }
    .actions {
      margin-top: 30px;
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
    }
    .btn {
      padding: 12px 24px;
      border-radius: 999px;
      border: 1px solid rgba(255,255,255,0.22);
      background: linear-gradient(135deg, var(--c1), var(--c2));
      color: #060912;
      font-weight: 700;
      font-size: 14px;
      cursor: pointer;
      transition: transform 0.25s ease, box-shadow 0.25s ease;
    }
    .btn:hover { transform: translateY(-2px); box-shadow: 0 14px 32px -10px rgba(56,189,248,0.65); }
    .btn-ghost {
      background: rgba(255,255,255,0.06);
      color: var(--fg);
      backdrop-filter: blur(12px);
    }
    .grid {
      margin-top: 32px;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 18px;
    }
    .card {
      background: var(--panel);
      border: 1px solid var(--line);
      border-radius: 18px;
      padding: 24px;
      backdrop-filter: blur(16px);
      transition: border-color 0.25s ease, transform 0.25s ease;
    }
    .card:hover { border-color: rgba(56,189,248,0.65); transform: translateY(-4px); }
    .card-idx { font-family: ui-monospace, monospace; font-size: 11px; color: var(--c1); letter-spacing: 0.14em; }
    .card h3 { margin-top: 10px; font-size: 20px; }
    .card p { margin-top: 8px; font-size: 13px; line-height: 1.75; color: var(--muted); }
  </style>
</head>
<body>
  <canvas id="aurora-bg" aria-hidden="true"></canvas>
  <div class="shell">
    <header>
      <div><span class="dot"></span>光屿光学研究室 · AURORA FOLIO</div>
      <div id="palette-label">极光青紫 · 60 FPS</div>
    </header>
    <section class="hero">
      <div class="kicker">COMMUNITY SHOWCASE · INTERACTIVE PORTFOLIO</div>
      <h1>以光学折射与流体色谱，雕刻独立视觉作品集</h1>
      <p class="lead">零外部脚本依赖的轻量级交互作品集：融合实时极光画布、光标响应微光卡片与一键氛围色板切换。</p>
      <div class="actions">
        <button type="button" class="btn" id="cycle-palette">切换极光光谱 ✦</button>
        <button type="button" class="btn btn-ghost" id="pulse-btn">触发光场脉冲</button>
      </div>
    </section>
    <section class="grid">
      <article class="card"><div class="card-idx">01 / OPTICS</div><h3>棱镜折射剧场</h3><p>围绕真实玻璃楞纹与径向色散构筑首屏视觉焦点，让文字与光影形成克制层次。</p></article>
      <article class="card"><div class="card-idx">02 / MOTION</div><h3>弹簧磁吸微交互</h3><p>所有关键操作入口均采用物理阻尼过渡，兼顾桌面端精准悬停与移动端触控反馈。</p></article>
      <article class="card"><div class="card-idx">03 / CRAFT</div><h3>零依赖离线交付</h3><p>完整 HTML、CSS 与 Canvas 渲染管线内联打包，双击浏览器即可流畅呈现。</p></article>
    </section>
  </div>
  <script>
    (function () {
      var palettes = [
        { name: "极光青紫", c1: "#38BDF8", c2: "#818CF8", c3: "#F472B6" },
        { name: "冰川银蓝", c1: "#E0F2FE", c2: "#38BDF8", c3: "#6366F1" },
        { name: "落日熔岩", c1: "#FB7185", c2: "#F97316", c3: "#FACC15" }
      ];
      var idx = 0;
      var boost = 0;
      var mx = 0.5, my = 0.4;
      var canvas = document.getElementById("aurora-bg");
      var ctx = canvas.getContext("2d");
      function resize() {
        var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        canvas.width = Math.floor(window.innerWidth * dpr);
        canvas.height = Math.floor(window.innerHeight * dpr);
      }
      resize();
      window.addEventListener("resize", resize);
      window.addEventListener("pointermove", function (e) {
        mx = e.clientX / Math.max(1, window.innerWidth);
        my = e.clientY / Math.max(1, window.innerHeight);
      }, { passive: true });
      function applyPalette() {
        var p = palettes[idx];
        document.documentElement.style.setProperty("--c1", p.c1);
        document.documentElement.style.setProperty("--c2", p.c2);
        document.documentElement.style.setProperty("--c3", p.c3);
        document.getElementById("palette-label").textContent = p.name + " · 60 FPS";
      }
      document.getElementById("cycle-palette").addEventListener("click", function () {
        idx = (idx + 1) % palettes.length;
        applyPalette();
      });
      document.getElementById("pulse-btn").addEventListener("click", function () {
        boost = 1.0;
      });
      var t = 0;
      function frame() {
        requestAnimationFrame(frame);
        t += 0.014;
        boost *= 0.94;
        var w = canvas.width, h = canvas.height;
        var p = palettes[idx];
        ctx.fillStyle = "#070911";
        ctx.fillRect(0, 0, w, h);
        var blobs = [
          { x: w * (0.28 + 0.14 * Math.sin(t) + (mx - 0.5) * 0.18), y: h * (0.28 + 0.1 * Math.cos(t * 0.8)), r: Math.max(w, h) * (0.42 + boost * 0.12), c: p.c1 },
          { x: w * (0.72 + 0.12 * Math.cos(t * 0.9) - (mx - 0.5) * 0.14), y: h * (0.62 + 0.12 * Math.sin(t * 0.7)), r: Math.max(w, h) * 0.38, c: p.c2 },
          { x: w * (0.52 + (mx - 0.5) * 0.2), y: h * (0.42 + (my - 0.5) * 0.2), r: Math.max(w, h) * (0.3 + boost * 0.15), c: p.c3 }
        ];
        ctx.globalCompositeOperation = "screen";
        blobs.forEach(function (b) {
          var g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
          g.addColorStop(0, b.c + "55");
          g.addColorStop(1, "rgba(7,9,17,0)");
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
        });
        ctx.globalCompositeOperation = "source-over";
      }
      requestAnimationFrame(frame);
    })();
  </script>
</body>
</html>`;

const SEED_INK_ATELIER_HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>砚台水墨数字工坊 · Ink Atelier</title>
  <style>
    :root {
      --paper: #F5F1E8;
      --ink: #1C1917;
      --muted: #57534E;
      --gold: #C9A86A;
      --line: rgba(28, 25, 23, 0.14);
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      background: radial-gradient(circle at 75% 20%, rgba(201,168,106,0.18), transparent 48%), var(--paper);
      color: var(--ink);
      font-family: "Songti SC", "Noto Serif SC", "STSong", Georgia, serif;
      padding: 36px clamp(20px, 5vw, 64px);
    }
    .wrap { max-width: 980px; margin: 0 auto; }
    header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 18px;
      border-bottom: 1px solid var(--line);
      font-size: 13px;
      letter-spacing: 0.16em;
    }
    .seal {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      border: 1.5px solid #9A3412;
      color: #9A3412;
      font-size: 12px;
      font-weight: 700;
      margin-right: 10px;
    }
    .hero { padding: 64px 0 42px; }
    h1 { font-size: clamp(34px, 5.5vw, 64px); line-height: 1.18; font-weight: 500; letter-spacing: 0.02em; }
    .sub { margin-top: 20px; max-width: 52ch; font-size: 16px; line-height: 1.95; color: var(--muted); }
    .ink-stage {
      margin-top: 32px;
      position: relative;
      height: 280px;
      border: 1px solid var(--line);
      border-radius: 16px;
      overflow: hidden;
      background: linear-gradient(135deg, #EFE9DC, #E7DEC8);
      cursor: crosshair;
    }
    canvas { width: 100%; height: 100%; display: block; }
    .hint {
      position: absolute;
      left: 20px;
      bottom: 16px;
      font-family: system-ui, sans-serif;
      font-size: 12px;
      letter-spacing: 0.1em;
      color: var(--muted);
      pointer-events: none;
    }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div><span class="seal">墨</span>砚台数字工坊 · INK ATELIER</div>
      <div>宣纸暖金 · 白板二创示范</div>
    </header>
    <section class="hero">
      <h1>墨韵随风化开，重塑东方叙事空间</h1>
      <p class="sub">基于「液态水墨揭示」白板模板二次创作：融合暖金点缀、宋刻排版留白与可交互宣纸晕染画布，支持一键进入白板继续微调。</p>
      <div class="ink-stage" id="ink-stage">
        <canvas id="ink-canvas"></canvas>
        <div class="hint">移动或点击画布 · 体验实时水墨晕染</div>
      </div>
    </section>
  </div>
  <script>
    (function () {
      var canvas = document.getElementById("ink-canvas");
      var stage = document.getElementById("ink-stage");
      var ctx = canvas.getContext("2d");
      var drops = [];
      function resize() {
        var r = stage.getBoundingClientRect();
        canvas.width = Math.max(1, Math.floor(r.width * 1.5));
        canvas.height = Math.max(1, Math.floor(r.height * 1.5));
      }
      resize();
      window.addEventListener("resize", resize);
      function spawn(x, y, gold) {
        drops.push({ x: x, y: y, r: 8, maxR: 90 + Math.random() * 70, alpha: 0.32, gold: gold });
        if (drops.length > 26) drops.shift();
      }
      stage.addEventListener("pointermove", function (e) {
        var r = stage.getBoundingClientRect();
        if (Math.random() > 0.62) {
          spawn((e.clientX - r.left) * 1.5, (e.clientY - r.top) * 1.5, Math.random() > 0.72);
        }
      });
      stage.addEventListener("pointerdown", function (e) {
        var r = stage.getBoundingClientRect();
        spawn((e.clientX - r.left) * 1.5, (e.clientY - r.top) * 1.5, true);
      });
      spawn(260, 180, false);
      spawn(540, 210, true);
      function loop() {
        requestAnimationFrame(loop);
        ctx.fillStyle = "rgba(245, 241, 232, 0.08)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        drops.forEach(function (d) {
          d.r += (d.maxR - d.r) * 0.035;
          d.alpha *= 0.992;
          var g = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r);
          if (d.gold) {
            g.addColorStop(0, "rgba(201,168,106," + d.alpha.toFixed(3) + ")");
            g.addColorStop(1, "rgba(201,168,106,0)");
          } else {
            g.addColorStop(0, "rgba(28,25,23," + d.alpha.toFixed(3) + ")");
            g.addColorStop(1, "rgba(28,25,23,0)");
          }
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      requestAnimationFrame(loop);
    })();
  </script>
</body>
</html>`;

const SEED_CYBER_DECK_HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>脉冲星际路演 Deck · Cyber Deck</title>
  <style>
    :root {
      --bg: #080712;
      --surface: #121024;
      --fg: #F5F3FF;
      --muted: #A5A1C4;
      --a: #22D3EE;
      --b: #A855F7;
      --c: #EC4899;
      --line: rgba(168, 85, 247, 0.24);
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      background:
        radial-gradient(circle at 20% 20%, rgba(34,211,238,0.16), transparent 45%),
        radial-gradient(circle at 82% 78%, rgba(236,72,153,0.18), transparent 48%),
        var(--bg);
      color: var(--fg);
      font-family: "PingFang SC", "HarmonyOS Sans SC", system-ui, sans-serif;
      display: grid;
      place-items: center;
      padding: 28px;
    }
    .deck {
      width: min(980px, 100%);
      border: 1px solid var(--line);
      border-radius: 22px;
      background: rgba(18, 16, 36, 0.84);
      backdrop-filter: blur(18px);
      overflow: hidden;
      box-shadow: 0 28px 80px rgba(0, 0, 0, 0.55);
    }
    .deck-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 18px 26px;
      border-bottom: 1px solid var(--line);
      font-family: ui-monospace, SFMono-Regular, monospace;
      font-size: 12px;
      color: var(--a);
    }
    .deck-body { padding: clamp(28px, 5vw, 56px); min-height: 360px; display: flex; flex-direction: column; justify-content: space-between; }
    .tag { font-family: ui-monospace, monospace; font-size: 11px; letter-spacing: 0.2em; color: var(--c); }
    h1 { margin-top: 14px; font-size: clamp(28px, 4.6vw, 52px); line-height: 1.12; letter-spacing: -0.02em; }
    .desc { margin-top: 16px; max-width: 58ch; color: var(--muted); font-size: 15px; line-height: 1.8; }
    .metrics { margin-top: 28px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
    @media (max-width: 640px) { .metrics { grid-template-columns: 1fr; } }
    .metric {
      padding: 16px;
      border-radius: 14px;
      border: 1px solid rgba(255,255,255,0.1);
      background: rgba(255,255,255,0.03);
    }
    .metric-val { font-family: ui-monospace, monospace; font-size: 24px; font-weight: 700; color: var(--a); }
    .metric-lbl { margin-top: 6px; font-size: 12px; color: var(--muted); }
    .deck-nav {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 16px 26px;
      border-top: 1px solid var(--line);
      gap: 12px;
    }
    .pills { display: flex; gap: 8px; flex-wrap: wrap; }
    .pill {
      padding: 8px 14px;
      border-radius: 999px;
      border: 1px solid var(--line);
      background: transparent;
      color: var(--muted);
      font-size: 12px;
      cursor: pointer;
    }
    .pill.active {
      background: linear-gradient(135deg, var(--a), var(--b));
      color: #080712;
      border-color: transparent;
      font-weight: 700;
    }
  </style>
</head>
<body>
  <div class="deck">
    <div class="deck-top">
      <span>星脉交互工坊 · CYBER DECK v2</span>
      <span id="slide-counter">SLIDE 01 / 03</span>
    </div>
    <div class="deck-body">
      <div>
        <div class="tag" id="slide-tag">01 / VISION</div>
        <h1 id="slide-title">用实时动效网页，取代沉闷的静态路演文档</h1>
        <p class="desc" id="slide-desc">每一页关键指标均具备可交互切换与流畅视觉反馈，让产品叙事在浏览器里拥有电影级节奏。</p>
      </div>
      <div class="metrics" id="slide-metrics"></div>
    </div>
    <div class="deck-nav">
      <div class="pills" id="slide-pills">
        <button type="button" class="pill active" data-idx="0">01 愿景</button>
        <button type="button" class="pill" data-idx="1">02 性能</button>
        <button type="button" class="pill" data-idx="2">03 交付</button>
      </div>
      <button type="button" class="pill active" id="next-slide">下一页 →</button>
    </div>
  </div>
  <script>
    (function () {
      var slides = [
        {
          tag: "01 / VISION",
          title: "用实时动效网页，取代沉闷的静态路演文档",
          desc: "每一页关键指标均具备可交互切换与流畅视觉反馈，让产品叙事在浏览器里拥有电影级节奏。",
          metrics: [["60 FPS", "实时合成帧率"], ["0 KB", "外部脚本依赖"], ["100%", "离线双击可运行"]]
        },
        {
          tag: "02 / TELEMETRY",
          title: "轻量化着色管线与自适应 DPR 守护",
          desc: "自动识别低功耗模式与系统减弱动效偏好，在移动端与桌面端保持一致的高级质感。",
          metrics: [["<= 1.5x", "安全像素比上限"], ["14 ms", "帧渲染预算"], ["3 通道", "霓虹光谱混合"]]
        },
        {
          tag: "03 / DELIVERY",
          title: "所见即所得，一键导出独立展示单页",
          desc: "无需构建链与后端服务，即可发送给投资人、客户或评审团队直接打开演示。",
          metrics: [["1 文件", "完整自包含交付"], ["24/7", "离线零故障展示"], ["A+", "沙箱安全审计"]]
        }
      ];
      var active = 0;
      function render(i) {
        active = i % slides.length;
        var s = slides[active];
        document.getElementById("slide-counter").textContent = "SLIDE 0" + (active + 1) + " / 0" + slides.length;
        document.getElementById("slide-tag").textContent = s.tag;
        document.getElementById("slide-title").textContent = s.title;
        document.getElementById("slide-desc").textContent = s.desc;
        var mEl = document.getElementById("slide-metrics");
        mEl.innerHTML = s.metrics.map(function (m) {
          return '<div class="metric"><div class="metric-val">' + m[0] + '</div><div class="metric-lbl">' + m[1] + '</div></div>';
        }).join("");
        document.querySelectorAll("#slide-pills .pill").forEach(function (btn, idx) {
          btn.classList.toggle("active", idx === active);
        });
      }
      document.querySelectorAll("#slide-pills .pill").forEach(function (btn) {
        btn.addEventListener("click", function () { render(Number(btn.getAttribute("data-idx")) || 0); });
      });
      document.getElementById("next-slide").addEventListener("click", function () { render(active + 1); });
      render(0);
    })();
  </script>
</body>
</html>`;

const SEED_INK_ATELIER_SNAPSHOT: SavedProjectSnapshot = {
  config: {
    brandName: "砚台水墨数字工坊",
    customPageTitle: "砚台水墨数字工坊 · Ink Atelier",
    heroTitle: "墨韵随风化开，重塑东方叙事空间",
    heroSubtitle:
      "基于液态水墨揭示模板打造的东方雅韵数字展厅，融合宣纸暖金配色、自由光效层与定制 CTA 按钮。",
    accentColor: "#C9A86A",
    motionSpeed: 0.9,
    enableWebGL: true,
    enabledSections: {
      hero: true,
      story: true,
      gallery: true,
      cta: true,
    },
    ctaText: "进入水墨展厅",
    plugins: {
      stagePlugin: "default",
      headlinePlugin: "kinetic-split-headline",
      buttonPlugin: "magnetic-button",
      galleryPlugin: "default",
      enablePreloader: false,
      soundEnabled: false,
      pluginParams: {},
    },
  },
  nodeTransforms: {},
  customMedia: null,
  universalOverrides: {},
  freeNodes: [
    {
      id: "seed-ink-fx-1",
      kind: "free-effect",
      label: "暖金丝绸光晕",
      effectPluginId: "silk-wave-shader",
      effectId: "silk-wave-shader",
      x: 80,
      y: 90,
      width: 580,
      height: 360,
      scale: 1,
      zIndex: 1,
      opacity: 0.5,
      effectPlacement: "feathered-patch",
      blendMode: "soft-light",
      feather: 78,
      syncTemplateAccent: true,
      layerOrder: "behind-content",
      effectColorA: "#C9A86A",
      effectColorB: "#D97706",
      effectColorC: "#E7D5B3",
      effectGradientAngle: 145,
      effectSpeed: 0.85,
      effectIntensity: 0.95,
      trigger: "enter",
      motionPreset: "none",
    },
    {
      id: "seed-ink-btn-1",
      kind: "free-button",
      label: "预约策展导览",
      text: "预约策展导览 ↗",
      x: 120,
      y: 440,
      width: 210,
      scale: 1,
      zIndex: 2,
      color: "#FFFFFF",
      fontSize: 15,
      fontFamily: "serif",
      textAlign: "center",
      opacity: 1,
      buttonVariant: "gradient-fill",
      buttonBgColor: "#C9A86A",
      buttonBgColorEnd: "#9A6F32",
      buttonRadius: 999,
      buttonSize: "md",
      buttonHref: "#cta",
      trigger: "hover",
      motionPreset: "magnetic",
    },
  ],
};

export const OFFICIAL_COMMUNITY_WORKS: readonly CommunityWorkRecord[] = [
  {
    id: "seed-aurora-folio",
    title: "极光光学作品集 · Aurora Folio",
    summary:
      "零外部脚本依赖的交互式个人作品集单页，内置实时极光 Canvas、一键光谱切换与毛玻璃质感卡片。",
    authorName: "光屿实验室",
    category: "作品集",
    license: "remix-attribution",
    submissionType: "standalone-html",
    htmlContent: SEED_AURORA_FOLIO_HTML,
    coverImage: buildSvgCover(
      "#070911",
      "#131A2E",
      "#38BDF8",
      "#F472B6",
      "STANDALONE HTML · OPTICS",
      "极光光学作品集"
    ),
    createdAt: Date.UTC(2026, 11, 20, 8, 0, 0),
    isLocalDraft: false,
    audit: auditHtmlSecurity(SEED_AURORA_FOLIO_HTML),
  },
  {
    id: "seed-ink-atelier",
    title: "砚台水墨数字工坊 · Ink Atelier",
    summary:
      "基于「液态水墨揭示」白板模板二次创作的宣纸暖金数字展厅，含暖金丝绸动效层与可编辑磁吸按钮，支持一键二创。",
    authorName: "墨韵数字社",
    category: "东方美学",
    license: "commercial-open",
    submissionType: "whiteboard-project",
    templateId: "liquid-ink-reveal",
    projectSnapshot: SEED_INK_ATELIER_SNAPSHOT,
    htmlContent: SEED_INK_ATELIER_HTML,
    coverImage: buildSvgCover(
      "#1C1917",
      "#322A21",
      "#C9A86A",
      "#E7D5B3",
      "WHITEBOARD REMIX · INK",
      "砚台水墨数字工坊"
    ),
    createdAt: Date.UTC(2026, 11, 18, 10, 30, 0),
    isLocalDraft: false,
    audit: auditHtmlSecurity(SEED_INK_ATELIER_HTML),
  },
  {
    id: "seed-cyber-deck",
    title: "脉冲星际路演 Deck · Cyber Deck",
    summary:
      "面向产品发布与技术路演的霓虹暗场交互演示单页，支持分镜切换、动态数据卡与高对比光谱氛围。",
    authorName: "星脉交互工坊",
    category: "产品发布",
    license: "preview-only",
    submissionType: "standalone-html",
    htmlContent: SEED_CYBER_DECK_HTML,
    coverImage: buildSvgCover(
      "#080712",
      "#1D1135",
      "#22D3EE",
      "#EC4899",
      "STANDALONE HTML · DECK",
      "脉冲星际路演 Deck"
    ),
    createdAt: Date.UTC(2026, 11, 15, 14, 0, 0),
    isLocalDraft: false,
    audit: auditHtmlSecurity(SEED_CYBER_DECK_HTML),
  },
];

const OFFICIAL_SEED_IDS: ReadonlySet<string> = new Set(
  OFFICIAL_COMMUNITY_WORKS.map((work) => work.id)
);

export function createCommunityWorkId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `comm_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `comm_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

function openCommunityDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!hasIndexedDB()) {
      reject(new Error("IndexedDB unavailable"));
      return;
    }

    try {
      const request = window.indexedDB.open(COMMUNITY_DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(COMMUNITY_STORE_NAME)) {
          db.createObjectStore(COMMUNITY_STORE_NAME, { keyPath: "id" });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () =>
        reject(request.error ?? new Error("Failed to open Community IndexedDB"));
      request.onblocked = () =>
        reject(new Error("Community IndexedDB open blocked"));
    } catch (err) {
      reject(err);
    }
  });
}

function normalizeProjectSnapshot(raw: unknown): SavedProjectSnapshot | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const candidate = raw as Record<string, unknown>;
  if (!candidate.config || typeof candidate.config !== "object") {
    return undefined;
  }
  return {
    config: candidate.config as SavedProjectSnapshot["config"],
    nodeTransforms: normalizeNodeTransforms(
      candidate.nodeTransforms as Record<string, Partial<NodeTransform>> | undefined
    ),
    customMedia: normalizeCustomMedia(
      candidate.customMedia as Partial<CustomMediaConfig> | null | undefined
    ),
    universalOverrides: normalizeUniversalOverrides(
      candidate.universalOverrides as
        | Record<string, Partial<UniversalElementOverride>>
        | undefined
    ),
    freeNodes: normalizeFreeformNodes(
      candidate.freeNodes as Array<Partial<FreeformNode>> | undefined
    ),
  };
}

function auditSnapshotRecord(
  snapshot: SavedProjectSnapshot | undefined,
  htmlContent?: string
): CommunitySecurityAudit {
  if (typeof htmlContent === "string" && htmlContent.trim().length > 0) {
    return auditHtmlSecurity(htmlContent);
  }
  const serialized = snapshot ? JSON.stringify(snapshot) : "";
  const sizeKb = measureUtf8Kb(serialized);
  const warnings: string[] = [];
  let score = 100;
  let passed = true;

  if (sizeKb > 2048) {
    passed = false;
    score = 70;
    warnings.push(`白板工程快照体积 ${sizeKb} KB 超过 2048 KB 上限，请精简内联图片`);
  } else if (sizeKb > 1024) {
    score = 90;
    warnings.push(`白板工程快照体积 ${sizeKb} KB 较大，建议压缩高分辨率底图`);
  }

  return {
    passed,
    score,
    sizeKb,
    hasViewportMeta: true,
    externalScriptCount: 0,
    warnings,
  };
}

function normalizeAudit(
  raw: unknown,
  htmlContent?: string,
  projectSnapshot?: SavedProjectSnapshot
): CommunitySecurityAudit {
  if (raw && typeof raw === "object") {
    const c = raw as Record<string, unknown>;
    if (
      typeof c.passed === "boolean" &&
      typeof c.score === "number" &&
      Number.isFinite(c.score) &&
      typeof c.sizeKb === "number" &&
      Number.isFinite(c.sizeKb) &&
      typeof c.hasViewportMeta === "boolean" &&
      typeof c.externalScriptCount === "number" &&
      Array.isArray(c.warnings)
    ) {
      return {
        passed: c.passed,
        score: Math.max(0, Math.min(100, Math.round(c.score))),
        sizeKb: Math.max(0, Number(c.sizeKb.toFixed(1))),
        hasViewportMeta: c.hasViewportMeta,
        externalScriptCount: Math.max(0, Math.floor(c.externalScriptCount)),
        warnings: c.warnings.filter((w): w is string => typeof w === "string"),
      };
    }
  }
  return auditSnapshotRecord(projectSnapshot, htmlContent);
}

function normalizeCommunityWorkRecord(raw: unknown): CommunityWorkRecord | null {
  if (!raw || typeof raw !== "object") return null;
  const candidate = raw as Record<string, unknown>;
  if (typeof candidate.id !== "string" || candidate.id.trim().length === 0) {
    return null;
  }

  const title =
    typeof candidate.title === "string" && candidate.title.trim().length > 0
      ? candidate.title.trim()
      : "未命名社区作品";
  const summary =
    typeof candidate.summary === "string" ? candidate.summary.trim() : "";
  const authorName =
    typeof candidate.authorName === "string" &&
    candidate.authorName.trim().length > 0
      ? candidate.authorName.trim()
      : "匿名创作者";
  const category =
    typeof candidate.category === "string" && candidate.category.trim().length > 0
      ? candidate.category.trim()
      : "创意展示";
  const license: CommunityLicense =
    typeof candidate.license === "string" &&
    VALID_LICENSES.has(candidate.license as CommunityLicense)
      ? (candidate.license as CommunityLicense)
      : "remix-attribution";
  const submissionType: CommunitySubmissionType =
    typeof candidate.submissionType === "string" &&
    VALID_SUBMISSION_TYPES.has(candidate.submissionType as CommunitySubmissionType)
      ? (candidate.submissionType as CommunitySubmissionType)
      : "standalone-html";

  const projectSnapshot = normalizeProjectSnapshot(candidate.projectSnapshot);
  const htmlContent =
    typeof candidate.htmlContent === "string" && candidate.htmlContent.length > 0
      ? candidate.htmlContent
      : undefined;

  const record: CommunityWorkRecord = {
    id: candidate.id.trim(),
    title,
    summary,
    authorName,
    category,
    license,
    submissionType,
    createdAt:
      typeof candidate.createdAt === "number" &&
      Number.isFinite(candidate.createdAt)
        ? candidate.createdAt
        : Date.now(),
    audit: normalizeAudit(candidate.audit, htmlContent, projectSnapshot),
  };

  if (
    typeof candidate.authorUrl === "string" &&
    candidate.authorUrl.trim().length > 0
  ) {
    record.authorUrl = candidate.authorUrl.trim();
  }
  if (
    typeof candidate.templateId === "string" &&
    candidate.templateId.trim().length > 0
  ) {
    record.templateId = candidate.templateId.trim() as TemplateId;
  }
  if (projectSnapshot) {
    record.projectSnapshot = projectSnapshot;
  }
  if (htmlContent) {
    record.htmlContent = htmlContent;
  }
  if (
    typeof candidate.coverImage === "string" &&
    candidate.coverImage.trim().length > 0
  ) {
    record.coverImage = candidate.coverImage.trim();
  }
  if (typeof candidate.isLocalDraft === "boolean") {
    record.isLocalDraft = candidate.isLocalDraft;
  }

  return record;
}

function readFallbackCommunityWorks(): CommunityWorkRecord[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(COMMUNITY_FALLBACK_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const list: CommunityWorkRecord[] = [];
    for (const item of parsed) {
      const normalized = normalizeCommunityWorkRecord(item);
      if (normalized) list.push(normalized);
    }
    return list;
  } catch {
    return [];
  }
}

function writeFallbackCommunityWorks(records: CommunityWorkRecord[]): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(
      COMMUNITY_FALLBACK_STORAGE_KEY,
      JSON.stringify(records)
    );
  } catch {
    try {
      // Strip heavy data-URI cover images if storage quota is tight
      const slimmed = records.map((rec) => {
        if (rec.coverImage?.startsWith("data:")) {
          const rest = { ...rec };
          delete rest.coverImage;
          return rest;
        }
        return rec;
      });
      window.localStorage.setItem(
        COMMUNITY_FALLBACK_STORAGE_KEY,
        JSON.stringify(slimmed)
      );
    } catch {
      // Ignore quota errors
    }
  }
}

function mergeWithOfficialWorks(
  localWorks: CommunityWorkRecord[]
): CommunityWorkRecord[] {
  const byId = new Map<string, CommunityWorkRecord>();
  for (const official of OFFICIAL_COMMUNITY_WORKS) {
    byId.set(official.id, official);
  }
  for (const local of localWorks) {
    if (!OFFICIAL_SEED_IDS.has(local.id)) {
      byId.set(local.id, local);
    }
  }
  return Array.from(byId.values()).sort((a, b) => b.createdAt - a.createdAt);
}

/**
 * Lists all community works, merging user submissions from IndexedDB (fallback localStorage)
 * with the curated official showcase works, sorted newest first.
 */
export async function listCommunityWorks(): Promise<CommunityWorkRecord[]> {
  if (!isBrowser()) {
    return [...OFFICIAL_COMMUNITY_WORKS];
  }

  if (hasIndexedDB()) {
    try {
      const db = await openCommunityDb();
      const localRecords = await new Promise<CommunityWorkRecord[]>(
        (resolve, reject) => {
          const tx = db.transaction(COMMUNITY_STORE_NAME, "readonly");
          const store = tx.objectStore(COMMUNITY_STORE_NAME);
          const req = store.getAll();
          req.onsuccess = () => {
            const rawList = Array.isArray(req.result) ? req.result : [];
            const valid: CommunityWorkRecord[] = [];
            for (const item of rawList) {
              const normalized = normalizeCommunityWorkRecord(item);
              if (normalized) valid.push(normalized);
            }
            resolve(valid);
          };
          req.onerror = () =>
            reject(req.error ?? new Error("Failed to list community works"));
          tx.oncomplete = () => db.close();
          tx.onabort = () => db.close();
        }
      );
      return mergeWithOfficialWorks(localRecords);
    } catch {
      // Fall through to localStorage fallback.
    }
  }

  return mergeWithOfficialWorks(readFallbackCommunityWorks());
}

/**
 * Validates, audits, and persists a new community work submission in IndexedDB
 * (with automatic localStorage fallback).
 */
export async function submitCommunityWork(
  input: SubmitCommunityWorkInput
): Promise<CommunityWorkRecord> {
  const id =
    typeof input.id === "string" &&
    input.id.trim().length > 0 &&
    !OFFICIAL_SEED_IDS.has(input.id.trim())
      ? input.id.trim()
      : createCommunityWorkId();

  const normalizedSnapshot = normalizeProjectSnapshot(input.projectSnapshot);
  const htmlContent =
    typeof input.htmlContent === "string" && input.htmlContent.trim().length > 0
      ? input.htmlContent
      : undefined;

  const audit = auditSnapshotRecord(normalizedSnapshot, htmlContent);

  const record: CommunityWorkRecord = {
    id,
    title: input.title.trim() || "未命名社区作品",
    summary: input.summary.trim(),
    authorName: input.authorName.trim() || "匿名创作者",
    category: input.category.trim() || "创意展示",
    license: VALID_LICENSES.has(input.license)
      ? input.license
      : "remix-attribution",
    submissionType: VALID_SUBMISSION_TYPES.has(input.submissionType)
      ? input.submissionType
      : "standalone-html",
    createdAt:
      typeof input.createdAt === "number" && Number.isFinite(input.createdAt)
        ? input.createdAt
        : Date.now(),
    isLocalDraft: input.isLocalDraft ?? true,
    audit,
  };

  if (input.authorUrl?.trim()) {
    record.authorUrl = input.authorUrl.trim();
  }
  if (input.templateId) {
    record.templateId = input.templateId;
  }
  if (normalizedSnapshot) {
    record.projectSnapshot = normalizedSnapshot;
  }
  if (htmlContent) {
    record.htmlContent = htmlContent;
  }
  if (input.coverImage?.trim()) {
    record.coverImage = input.coverImage.trim();
  }

  if (!isBrowser()) return record;

  if (hasIndexedDB()) {
    try {
      const db = await openCommunityDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(COMMUNITY_STORE_NAME, "readwrite");
        const store = tx.objectStore(COMMUNITY_STORE_NAME);
        const req = store.put(record);
        req.onerror = () =>
          reject(req.error ?? new Error("Failed to save community submission"));
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => {
          db.close();
          reject(tx.error ?? new Error("Community save transaction failed"));
        };
        tx.onabort = () => {
          db.close();
          reject(tx.error ?? new Error("Community save transaction aborted"));
        };
      });
      return record;
    } catch {
      // Fall through to localStorage fallback.
    }
  }

  const existing = readFallbackCommunityWorks();
  const next = [record, ...existing.filter((item) => item.id !== record.id)];
  writeFallbackCommunityWorks(next);
  return record;
}

/**
 * Deletes a user-submitted community work by ID. Built-in official works cannot be deleted.
 */
export async function deleteCommunityWork(id: string): Promise<boolean> {
  if (!isBrowser() || !id || OFFICIAL_SEED_IDS.has(id)) {
    return false;
  }

  if (hasIndexedDB()) {
    try {
      const db = await openCommunityDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(COMMUNITY_STORE_NAME, "readwrite");
        const store = tx.objectStore(COMMUNITY_STORE_NAME);
        const req = store.delete(id);
        req.onerror = () =>
          reject(req.error ?? new Error("Failed to delete community work"));
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => {
          db.close();
          reject(tx.error ?? new Error("Community delete transaction failed"));
        };
        tx.onabort = () => {
          db.close();
          reject(tx.error ?? new Error("Community delete transaction aborted"));
        };
      });
      return true;
    } catch {
      // Fall through to localStorage fallback.
    }
  }

  const existing = readFallbackCommunityWorks();
  const filtered = existing.filter((item) => item.id !== id);
  if (filtered.length === existing.length) return false;
  writeFallbackCommunityWorks(filtered);
  return true;
}

/**
 * Serializes a community work into a portable JSON submission envelope
 * for sharing, archival, or repository pull-request publication.
 */
export function buildCommunitySubmissionJson(
  record: CommunityWorkRecord
): string {
  const envelope: CommunitySubmissionEnvelope = {
    schema: COMMUNITY_SUBMISSION_SCHEMA,
    exportedAt: new Date().toISOString(),
    submission: record,
  };
  return JSON.stringify(envelope, null, 2);
}
