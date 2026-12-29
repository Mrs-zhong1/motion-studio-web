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

export type CommunitySourceType = CommunitySubmissionType;

export interface CommunityLicenseMeta {
  label: string;
  shortTag: string;
  description: string;
  badgeClass: string;
}

export const COMMUNITY_LICENSE_META: Record<
  CommunityLicense,
  CommunityLicenseMeta
> = {
  "remix-attribution": {
    label: "可免费套用",
    shortTag: "可做同款",
    description: "免费套用并自由修改文案、图片与动效",
    badgeClass: "border-cyan-400/35 bg-cyan-500/20 text-cyan-100",
  },
  "commercial-open": {
    label: "可商用同款",
    shortTag: "商用同款",
    description: "支持商业项目落地与二次创作",
    badgeClass: "border-emerald-400/35 bg-emerald-500/20 text-emerald-100",
  },
  "preview-only": {
    label: "仅供欣赏",
    shortTag: "仅预览",
    description: "创作者仅开放实时交互体验，暂不开放修改",
    badgeClass: "border-amber-400/35 bg-amber-500/20 text-amber-100",
  },
};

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
  allowRemix: boolean;
  templateId?: TemplateId;
  projectSnapshot?: SavedProjectSnapshot;
  htmlContent?: string;
  coverImage?: string;
  createdAt: number;
  isLocalDraft?: boolean;
  audit: CommunitySecurityAudit;
}

export type CommunityWork = CommunityWorkRecord;

export interface SubmitCommunityWorkInput {
  id?: string;
  title: string;
  summary: string;
  authorName: string;
  authorUrl?: string;
  category: string;
  license: CommunityLicense;
  submissionType: CommunitySubmissionType;
  allowRemix?: boolean;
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
export const COMMUNITY_SEED_VERSION_KEY = "ms-v2-community-seed-version";
export const COMMUNITY_SEED_VERSION = "v10" as const;
export const COMMUNITY_SUBMISSION_SCHEMA = "ms-community-submission-v1" as const;

const DB_VERSION = 1;

const LEGACY_V9_SEED_IDS: ReadonlySet<string> = new Set([
  "seed-aurora-folio",
  "seed-ink-atelier",
  "seed-cyber-deck",
]);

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

function normalizeLicense(raw: unknown): CommunityLicense {
  if (typeof raw !== "string") return "remix-attribution";
  if (VALID_LICENSES.has(raw as CommunityLicense)) {
    return raw as CommunityLicense;
  }
  if (raw === "cc-by-remix") return "remix-attribution";
  if (raw === "commercial-remix") return "commercial-open";
  if (raw === "view-only") return "preview-only";
  return "remix-attribution";
}

/**
 * Audits standalone HTML content for isolation safety, payload budget,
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
      `检测到 ${riskyScriptUrls.length} 个未在白名单内的外部脚本（仅允许常见动效资源库，如 gsap / lenis / three）`
    );
  } else if (externalScriptCount > 5) {
    score -= 5;
    warnings.push(
      `引用了 ${externalScriptCount} 个外部动效脚本，建议精简以提升加载速度`
    );
  }

  // 2. Scan frame breakout attempts
  const hasBreakout =
    /\b(?:window\s*\.\s*top|top\s*\.\s*location|window\s*\.\s*parent|parent\s*\.\s*location|window\s*\.\s*frameElement|self\s*!==?\s*top|window\s*!==?\s*top)\b/i.test(
      source
    );
  if (hasBreakout) {
    hasCriticalRisk = true;
    score -= 35;
    warnings.push(
      "检测到疑似越权跳转脚本（window.top / parent.location / frameElement）"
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
    warnings.push("检测到 <base href> 标签，可能影响页面相对路径解析");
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
      `文件体积 ${sizeKb} KB 超过 2048 KB 上限，请压缩内联图片资源`
    );
  } else if (sizeKb > 1024) {
    score -= 10;
    warnings.push(
      `文件体积 ${sizeKb} KB 超过 1024 KB，建议适当压缩内联图片`
    );
  }

  // 6. Viewport meta check
  if (!hasViewportMeta) {
    score -= 10;
    warnings.push(
      '缺少 <meta name="viewport"> 响应式视口标签，手机端可能缩放异常'
    );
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

// ============================================================================
// V10 Official Curated Works (4 High-Craft Interactive Showcases)
// ============================================================================

const SEED_SILK_ATELIER_HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>流墨香氛 · 东方高定新品首秀</title>
  <style>
    :root {
      --bg: #0D0B09;
      --paper: #17130F;
      --fg: #F7F1E5;
      --muted: #B6A995;
      --gold: #D4AF37;
      --gold-soft: rgba(212, 175, 55, 0.28);
      --line: rgba(247, 241, 229, 0.12);
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      background: var(--bg);
      color: var(--fg);
      font-family: "Songti SC", "Noto Serif SC", "STSong", Georgia, serif;
      overflow-x: hidden;
    }
    #ink-stage {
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
      padding: 28px clamp(20px, 5vw, 56px) 84px;
    }
    header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 20px;
      border-bottom: 1px solid var(--line);
      font-size: 13px;
      letter-spacing: 0.22em;
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 12px;
      color: var(--fg);
    }
    .seal {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      border: 1px solid var(--gold);
      color: var(--gold);
      font-size: 12px;
      letter-spacing: 0;
      border-radius: 4px;
    }
    .season {
      font-family: ui-monospace, SFMono-Regular, monospace;
      font-size: 11px;
      color: var(--gold);
      letter-spacing: 0.18em;
    }
    .hero {
      padding: clamp(54px, 9vw, 104px) 0 42px;
      max-width: 760px;
    }
    .eyebrow {
      font-family: ui-monospace, SFMono-Regular, monospace;
      font-size: 11px;
      letter-spacing: 0.26em;
      color: var(--gold);
      margin-bottom: 18px;
    }
    h1 {
      font-size: clamp(34px, 6vw, 66px);
      line-height: 1.14;
      font-weight: 500;
      letter-spacing: 0.02em;
      background: linear-gradient(120deg, #FFFDF7 20%, #E7D294 65%, #D4AF37 100%);
      -webkit-background-clip: text;
      color: transparent;
    }
    .lead {
      margin-top: 22px;
      font-size: 15px;
      line-height: 1.95;
      color: var(--muted);
      max-width: 52ch;
      font-family: "PingFang SC", "Noto Sans SC", system-ui, sans-serif;
    }
    .controls {
      margin-top: 32px;
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
    }
    .btn {
      padding: 12px 26px;
      border-radius: 999px;
      border: 1px solid var(--gold);
      background: linear-gradient(135deg, #E2C15A, #B78A22);
      color: #141008;
      font-weight: 700;
      font-size: 13px;
      letter-spacing: 0.08em;
      cursor: pointer;
      transition: transform 0.25s ease, box-shadow 0.25s ease;
    }
    .btn:hover { transform: translateY(-2px); box-shadow: 0 14px 34px -10px rgba(212, 175, 55, 0.55); }
    .btn-ghost {
      background: rgba(247, 241, 229, 0.05);
      border-color: var(--line);
      color: var(--fg);
      font-weight: 500;
      backdrop-filter: blur(12px);
    }
    .btn-ghost.active {
      border-color: var(--gold);
      color: var(--gold);
      background: rgba(212, 175, 55, 0.12);
    }
    .notes-panel {
      margin-top: 40px;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
      gap: 16px;
    }
    .note-card {
      padding: 24px;
      border-radius: 18px;
      border: 1px solid var(--line);
      background: rgba(23, 19, 15, 0.72);
      backdrop-filter: blur(16px);
      transition: border-color 0.28s ease, transform 0.28s ease;
    }
    .note-card:hover { border-color: var(--gold-soft); transform: translateY(-3px); }
    .note-idx { font-family: ui-monospace, monospace; font-size: 11px; color: var(--gold); letter-spacing: 0.18em; }
    .note-title { margin-top: 10px; font-size: 20px; font-weight: 500; }
    .note-desc { margin-top: 8px; font-size: 13px; line-height: 1.8; color: var(--muted); font-family: "PingFang SC", system-ui, sans-serif; }
    .hint {
      margin-top: 28px;
      font-family: "PingFang SC", system-ui, sans-serif;
      font-size: 12px;
      color: rgba(212, 175, 55, 0.75);
      letter-spacing: 0.08em;
    }
  </style>
</head>
<body>
  <canvas id="ink-stage" aria-hidden="true"></canvas>
  <div class="shell">
    <header>
      <div class="brand"><span class="seal">墨</span>墨韵 · SHANGHAI</div>
      <div class="season">AW26 HAUTE PARFUMERIE</div>
    </header>
    <section class="hero">
      <div class="eyebrow" id="chapter-kicker">CHAPTER 01 · AGARWOOD &amp; INK</div>
      <h1 id="chapter-title">一滴沉香入墨，映见东方留白之境</h1>
      <p class="lead" id="chapter-lead">2026 秋冬高定香氛限定系列：以手工宣纸质感与鎏金流动光影，打造沉浸式品牌新品发布首屏。</p>
      <div class="controls">
        <button type="button" class="btn" id="bloom-btn">轻触晕染流墨 ✦</button>
        <button type="button" class="btn btn-ghost active" data-chapter="0">01 沉香入墨</button>
        <button type="button" class="btn btn-ghost" data-chapter="1">02 鎏金桂影</button>
        <button type="button" class="btn btn-ghost" data-chapter="2">03 雪松余韵</button>
      </div>
      <div class="hint">移动光标或在画面任意处点击，实时触发流墨与金箔扩散</div>
    </section>
    <section class="notes-panel">
      <article class="note-card">
        <div class="note-idx">TOP NOTE · 前调</div>
        <h3 class="note-title">松烟墨 · 冷露青柑</h3>
        <p class="note-desc">清冽微辛的青柑果皮拂过徽墨淡烟，如清晨推开园林轩窗的第一缕冷香。</p>
      </article>
      <article class="note-card">
        <div class="note-idx">HEART NOTE · 中调</div>
        <h3 class="note-title">晚香玉 · 鎏金丹桂</h3>
        <p class="note-desc">秋日丹桂与柔润花蕊在温热木质间缓缓舒展，呈现克制而深邃的东方华彩。</p>
      </article>
      <article class="note-card">
        <div class="note-idx">BASE NOTE · 尾调</div>
        <h3 class="note-title">陈年沉香 · 暖琥珀</h3>
        <p class="note-desc">丝绒般贴肤的沉香与雪松留白收尾，余韵绵延 12 小时以上。</p>
      </article>
    </section>
  </div>
  <script>
    (function () {
      var chapters = [
        {
          kicker: "CHAPTER 01 · AGARWOOD & INK",
          title: "一滴沉香入墨，映见东方留白之境",
          lead: "2026 秋冬高定香氛限定系列：以手工宣纸质感与鎏金流动光影，打造沉浸式品牌新品发布首屏。",
          hueA: "rgba(212,175,55,",
          hueB: "rgba(92,72,44,"
        },
        {
          kicker: "CHAPTER 02 · GOLDEN OSMANTHUS",
          title: "秋风掠过鎏金桂影，香气如丝绸流淌",
          lead: "手工采撷苏杭秋桂凝萃，辅以微光金箔流体动效，诠释高定香水的温润层次。",
          hueA: "rgba(245,193,92,",
          hueB: "rgba(154,96,36,"
        },
        {
          kicker: "CHAPTER 03 · SILENT CEDAR",
          title: "霜夜雪松与暖琥珀，凝练静谧余韵",
          lead: "极简暗场与柔光呼吸节奏，适合奢侈品、香氛及生活美学品牌首秀落地页。",
          hueA: "rgba(186,158,108,",
          hueB: "rgba(64,58,52,"
        }
      ];
      var current = 0;
      var canvas = document.getElementById("ink-stage");
      var ctx = canvas.getContext("2d");
      var drops = [];
      function resize() {
        var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        canvas.width = Math.floor(window.innerWidth * dpr);
        canvas.height = Math.floor(window.innerHeight * dpr);
      }
      resize();
      window.addEventListener("resize", resize);
      function spawn(x, y, gold) {
        var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        drops.push({
          x: x * dpr,
          y: y * dpr,
          r: 16 * dpr,
          maxR: (140 + Math.random() * 140) * dpr,
          alpha: gold ? 0.34 : 0.24,
          gold: gold
        });
        if (drops.length > 28) drops.shift();
      }
      window.addEventListener("pointermove", function (e) {
        if (Math.random() > 0.72) spawn(e.clientX, e.clientY, Math.random() > 0.45);
      }, { passive: true });
      window.addEventListener("pointerdown", function (e) {
        spawn(e.clientX, e.clientY, true);
        spawn(e.clientX + 24, e.clientY - 18, false);
      });
      document.getElementById("bloom-btn").addEventListener("click", function () {
        for (var i = 0; i < 4; i++) {
          spawn(window.innerWidth * (0.25 + Math.random() * 0.5), window.innerHeight * (0.25 + Math.random() * 0.45), i % 2 === 0);
        }
      });
      document.querySelectorAll("[data-chapter]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          current = Number(btn.getAttribute("data-chapter")) || 0;
          var ch = chapters[current];
          document.getElementById("chapter-kicker").textContent = ch.kicker;
          document.getElementById("chapter-title").textContent = ch.title;
          document.getElementById("chapter-lead").textContent = ch.lead;
          document.querySelectorAll("[data-chapter]").forEach(function (b, idx) {
            b.classList.toggle("active", idx === current);
          });
          spawn(window.innerWidth * 0.62, window.innerHeight * 0.35, true);
        });
      });
      spawn(window.innerWidth * 0.65, window.innerHeight * 0.3, true);
      spawn(window.innerWidth * 0.3, window.innerHeight * 0.65, false);
      function loop() {
        requestAnimationFrame(loop);
        ctx.fillStyle = "rgba(13, 11, 9, 0.08)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        var ch = chapters[current];
        ctx.globalCompositeOperation = "screen";
        drops.forEach(function (d) {
          d.r += (d.maxR - d.r) * 0.028;
          d.alpha *= 0.992;
          var g = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r);
          var prefix = d.gold ? ch.hueA : ch.hueB;
          g.addColorStop(0, prefix + d.alpha.toFixed(3) + ")");
          g.addColorStop(0.55, prefix + (d.alpha * 0.38).toFixed(3) + ")");
          g.addColorStop(1, prefix + "0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.globalCompositeOperation = "source-over";
      }
      requestAnimationFrame(loop);
    })();
  </script>
</body>
</html>`;

const SEED_TOKYO_GLOBE_HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>环球建筑漫游 · 3D 星球作品集</title>
  <style>
    :root {
      --bg: #050914;
      --panel: rgba(11, 18, 34, 0.78);
      --fg: #F8FAFC;
      --muted: #94A3B8;
      --sky: #38BDF8;
      --indigo: #818CF8;
      --line: rgba(148, 163, 184, 0.18);
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      background:
        radial-gradient(circle at 70% 35%, rgba(56, 189, 248, 0.16), transparent 52%),
        radial-gradient(circle at 20% 80%, rgba(129, 140, 248, 0.12), transparent 50%),
        var(--bg);
      color: var(--fg);
      font-family: "PingFang SC", "HarmonyOS Sans SC", system-ui, sans-serif;
      overflow-x: hidden;
    }
    .shell {
      max-width: 1120px;
      margin: 0 auto;
      padding: 26px clamp(18px, 4vw, 48px) 64px;
    }
    header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 18px;
      border-bottom: 1px solid var(--line);
      font-size: 13px;
      letter-spacing: 0.12em;
    }
    .dot {
      display: inline-block;
      width: 8px;
      height: 8px;
      border-radius: 999px;
      background: var(--sky);
      box-shadow: 0 0 12px var(--sky);
      margin-right: 10px;
    }
    .layout {
      margin-top: 34px;
      display: grid;
      grid-template-columns: minmax(280px, 1fr) minmax(300px, 460px);
      gap: 32px;
      align-items: center;
    }
    @media (max-width: 820px) { .layout { grid-template-columns: 1fr; } }
    .kicker {
      font-family: ui-monospace, SFMono-Regular, monospace;
      font-size: 11px;
      letter-spacing: 0.22em;
      color: var(--sky);
    }
    h1 {
      margin-top: 14px;
      font-size: clamp(30px, 4.8vw, 54px);
      line-height: 1.12;
      letter-spacing: -0.02em;
    }
    .lead {
      margin-top: 16px;
      font-size: 14px;
      line-height: 1.85;
      color: var(--muted);
      max-width: 46ch;
    }
    .cities {
      margin-top: 26px;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }
    .city-btn {
      text-align: left;
      padding: 14px 16px;
      border-radius: 14px;
      border: 1px solid var(--line);
      background: rgba(255, 255, 255, 0.03);
      color: var(--fg);
      cursor: pointer;
      transition: border-color 0.2s ease, background 0.2s ease, transform 0.2s ease;
    }
    .city-btn:hover { border-color: rgba(56, 189, 248, 0.45); transform: translateY(-2px); }
    .city-btn.active {
      border-color: var(--sky);
      background: rgba(56, 189, 248, 0.14);
    }
    .city-code { font-family: ui-monospace, monospace; font-size: 10px; color: var(--sky); letter-spacing: 0.16em; }
    .city-name { margin-top: 4px; font-size: 14px; font-weight: 600; }
    .city-sub { margin-top: 3px; font-size: 11px; color: var(--muted); }
    .globe-wrap {
      position: relative;
      aspect-ratio: 1 / 1;
      border-radius: 26px;
      border: 1px solid var(--line);
      background: var(--panel);
      backdrop-filter: blur(18px);
      overflow: hidden;
      cursor: grab;
    }
    .globe-wrap:active { cursor: grabbing; }
    canvas { width: 100%; height: 100%; display: block; }
    .globe-hud {
      position: absolute;
      left: 18px;
      right: 18px;
      bottom: 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 10px 14px;
      border-radius: 12px;
      background: rgba(5, 9, 20, 0.78);
      border: 1px solid var(--line);
      font-size: 12px;
      pointer-events: none;
    }
    .coords { font-family: ui-monospace, monospace; font-size: 11px; color: var(--sky); }
  </style>
</head>
<body>
  <div class="shell">
    <header>
      <div><span class="dot"></span>筑境 · ARCHIVE</div>
      <div style="font-family: ui-monospace, monospace; font-size: 11px; color: #38BDF8;">GLOBAL ARCHITECTURE · 2026</div>
    </header>
    <section class="layout">
      <div>
        <div class="kicker">3D INTERACTIVE PORTFOLIO</div>
        <h1>跨越经纬，丈量光影与空间的尺度</h1>
        <p class="lead">左右拖拽星球或点击下方城市地标，即可飞跃至对应建筑坐标，体验空间设计作品集的三维叙事视角。</p>
        <div class="cities" id="city-list"></div>
      </div>
      <div class="globe-wrap" id="globe-wrap">
        <canvas id="globe-canvas"></canvas>
        <div class="globe-hud">
          <span id="hud-name">东京 · 青山美术馆</span>
          <span class="coords" id="hud-coord">35.67° N · 139.71° E</span>
        </div>
      </div>
    </section>
  </div>
  <script>
    (function () {
      var cities = [
        { code: "TYO · 01", name: "东京 · 青山美术馆", sub: "清水混凝土与自然天光", lat: 35.67, lon: 139.71 },
        { code: "SHA · 02", name: "上海 · 西岸穹顶", sub: "滨江工业遗存改造", lat: 31.18, lon: 121.46 },
        { code: "CPH · 03", name: "哥本哈根 · 海港剧场", sub: "北欧木构悬挑空间", lat: 55.68, lon: 12.57 },
        { code: "ZRH · 04", name: "苏黎世 · 光影回廊", sub: "极简石材与湖景折光", lat: 47.37, lon: 8.54 }
      ];
      var activeIdx = 0;
      var rotY = -2.2;
      var targetRotY = -2.2;
      var dragging = false;
      var lastX = 0;

      var listEl = document.getElementById("city-list");
      function renderList() {
        listEl.innerHTML = cities.map(function (c, i) {
          return '<button type="button" class="city-btn ' + (i === activeIdx ? 'active' : '') + '" data-i="' + i + '">'
            + '<div class="city-code">' + c.code + '</div>'
            + '<div class="city-name">' + c.name + '</div>'
            + '<div class="city-sub">' + c.sub + '</div>'
            + '</button>';
        }).join("");
        listEl.querySelectorAll(".city-btn").forEach(function (btn) {
          btn.addEventListener("click", function () {
            activeIdx = Number(btn.getAttribute("data-i")) || 0;
            var c = cities[activeIdx];
            targetRotY = -c.lon * Math.PI / 180;
            document.getElementById("hud-name").textContent = c.name;
            document.getElementById("hud-coord").textContent = c.lat.toFixed(2) + "° N · " + c.lon.toFixed(2) + "° E";
            renderList();
          });
        });
      }
      renderList();

      var wrap = document.getElementById("globe-wrap");
      var canvas = document.getElementById("globe-canvas");
      var ctx = canvas.getContext("2d");
      function resize() {
        var r = wrap.getBoundingClientRect();
        var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        canvas.width = Math.max(1, Math.floor(r.width * dpr));
        canvas.height = Math.max(1, Math.floor(r.height * dpr));
      }
      resize();
      window.addEventListener("resize", resize);
      wrap.addEventListener("pointerdown", function (e) { dragging = true; lastX = e.clientX; });
      window.addEventListener("pointerup", function () { dragging = false; });
      window.addEventListener("pointermove", function (e) {
        if (!dragging) return;
        targetRotY += (e.clientX - lastX) * 0.008;
        lastX = e.clientX;
      });

      var pts = [];
      for (var lat = -70; lat <= 70; lat += 10) {
        var rad = lat * Math.PI / 180;
        var count = Math.max(10, Math.round(36 * Math.cos(rad)));
        for (var j = 0; j < count; j++) {
          pts.push({ lat: rad, lon: (j / count) * Math.PI * 2 });
        }
      }
      function project(lat, lon, r, cx, cy) {
        var x0 = Math.cos(lat) * Math.sin(lon + rotY);
        var y0 = Math.sin(lat);
        var z0 = Math.cos(lat) * Math.cos(lon + rotY);
        var tilt = 0.24;
        var y1 = y0 * Math.cos(tilt) - z0 * Math.sin(tilt);
        var z1 = y0 * Math.sin(tilt) + z0 * Math.cos(tilt);
        return { x: cx + x0 * r, y: cy - y1 * r, z: z1 };
      }

      function frame() {
        requestAnimationFrame(frame);
        if (!dragging) targetRotY += 0.003;
        rotY += (targetRotY - rotY) * 0.08;
        var w = canvas.width, h = canvas.height;
        var cx = w * 0.5, cy = h * 0.47;
        var R = Math.min(w, h) * 0.34;
        ctx.clearRect(0, 0, w, h);

        var halo = ctx.createRadialGradient(cx, cy, R * 0.45, cx, cy, R * 1.35);
        halo.addColorStop(0, "rgba(56, 189, 248, 0.22)");
        halo.addColorStop(0.65, "rgba(129, 140, 248, 0.08)");
        halo.addColorStop(1, "rgba(5, 9, 20, 0)");
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, w, h);

        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        pts.forEach(function (p) {
          var pr = project(p.lat, p.lon, R, cx, cy);
          var alpha = pr.z > 0 ? 0.2 + pr.z * 0.65 : 0.06;
          ctx.fillStyle = "rgba(148, 224, 255, " + alpha.toFixed(2) + ")";
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, pr.z > 0 ? 2.1 : 1.1, 0, Math.PI * 2);
          ctx.fill();
        });

        cities.forEach(function (c, i) {
          var pr = project(c.lat * Math.PI / 180, c.lon * Math.PI / 180, R, cx, cy);
          if (pr.z < -0.15) return;
          var isAct = i === activeIdx;
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, isAct ? 11 : 6, 0, Math.PI * 2);
          ctx.fillStyle = isAct ? "rgba(56, 189, 248, 0.28)" : "rgba(129, 140, 248, 0.22)";
          ctx.fill();
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, isAct ? 4.5 : 3, 0, Math.PI * 2);
          ctx.fillStyle = isAct ? "#38BDF8" : "#E0F2FE";
          ctx.fill();
        });
      }
      requestAnimationFrame(frame);
    })();
  </script>
</body>
</html>`;

const SEED_GRAVITY_POSTER_HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>超现实引力海报 · 独立厂牌落地页</title>
  <style>
    :root {
      --bg: #0A0612;
      --fg: #FDF2F8;
      --muted: #C4B5FD;
      --pink: #F472B6;
      --cyan: #22D3EE;
      --lime: #A3E635;
      --line: rgba(244, 114, 182, 0.26);
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      background:
        radial-gradient(circle at 18% 18%, rgba(244, 114, 182, 0.2), transparent 46%),
        radial-gradient(circle at 82% 76%, rgba(34, 211, 238, 0.16), transparent 48%),
        var(--bg);
      color: var(--fg);
      font-family: "PingFang SC", "HarmonyOS Sans SC", system-ui, sans-serif;
      display: flex;
      flex-direction: column;
      padding: 24px clamp(16px, 4vw, 44px);
    }
    header {
      max-width: 1060px;
      width: 100%;
      margin: 0 auto;
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 16px;
      border-bottom: 1px solid var(--line);
      font-size: 13px;
      letter-spacing: 0.14em;
    }
    .stage-wrap {
      max-width: 1060px;
      width: 100%;
      margin: 22px auto 0;
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .hero-row {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: flex-end;
      gap: 16px;
    }
    h1 {
      font-size: clamp(28px, 5vw, 54px);
      line-height: 1.08;
      letter-spacing: -0.02em;
    }
    .accent {
      background: linear-gradient(120deg, var(--pink), var(--cyan));
      -webkit-background-clip: text;
      color: transparent;
    }
    .btns { display: flex; gap: 10px; flex-wrap: wrap; }
    .btn {
      padding: 10px 18px;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.22);
      background: linear-gradient(135deg, var(--pink), #A855F7);
      color: #090510;
      font-weight: 700;
      font-size: 12px;
      cursor: pointer;
    }
    .btn-ghost {
      background: rgba(255, 255, 255, 0.06);
      color: var(--fg);
    }
    #arena {
      position: relative;
      flex: 1;
      min-height: 360px;
      border-radius: 24px;
      border: 1px solid var(--line);
      background: rgba(16, 10, 28, 0.72);
      overflow: hidden;
      user-select: none;
      touch-action: none;
    }
    .sticker {
      position: absolute;
      padding: 14px 22px;
      border-radius: 999px;
      font-weight: 800;
      font-size: 15px;
      letter-spacing: 0.04em;
      cursor: grab;
      box-shadow: 0 14px 36px rgba(0, 0, 0, 0.45);
      white-space: nowrap;
      will-change: transform;
    }
    .sticker:active { cursor: grabbing; }
    .hint {
      position: absolute;
      left: 20px;
      top: 16px;
      font-size: 12px;
      color: rgba(255, 255, 255, 0.52);
      pointer-events: none;
    }
  </style>
</head>
<body>
  <header>
    <div>野声 · LABEL · SOUND POSTER</div>
    <div style="font-family: ui-monospace, monospace; font-size: 11px; color: #F472B6;">SHANGHAI LIVE · 08.24</div>
  </header>
  <div class="stage-wrap">
    <div class="hero-row">
      <h1>打破重力边界，<span class="accent">让海报玩起来</span></h1>
      <div class="btns">
        <button type="button" class="btn" id="toggle-grav">切换失重漂浮</button>
        <button type="button" class="btn btn-ghost" id="burst-btn">抛起贴纸 ✦</button>
      </div>
    </div>
    <div id="arena">
      <div class="hint">点击或甩动任意贴纸，体验物理弹性碰撞</div>
    </div>
  </div>
  <script>
    (function () {
      var arena = document.getElementById("arena");
      var specs = [
        { text: "野声现场 · LIVE 2026", bg: "#F472B6", fg: "#0A0612" },
        { text: "SYNTH WAVE", bg: "#22D3EE", fg: "#06111A" },
        { text: "08.24 SHANGHAI", bg: "#A3E635", fg: "#0B1404" },
        { text: "LIMITED VINYL", bg: "#C084FC", fg: "#12061D" },
        { text: "A/V AUDIO VISUAL", bg: "#FBBF24", fg: "#1A1102" },
        { text: "NO GRAVITY CLUB", bg: "#FFFFFF", fg: "#0A0612" }
      ];
      var zeroG = false;
      var bodies = [];
      function init() {
        var r = arena.getBoundingClientRect();
        var w = r.width || 800;
        specs.forEach(function (s, i) {
          var el = document.createElement("div");
          el.className = "sticker";
          el.textContent = s.text;
          el.style.background = s.bg;
          el.style.color = s.fg;
          arena.appendChild(el);
          var bw = el.offsetWidth || 160;
          var bh = el.offsetHeight || 48;
          var body = {
            el: el,
            x: 40 + (i % 3) * Math.max(150, (w - 220) / 3),
            y: 44 + Math.floor(i / 3) * 82,
            vx: (Math.random() - 0.5) * 6,
            vy: (Math.random() - 0.5) * 2,
            w: bw,
            h: bh,
            rot: (Math.random() - 0.5) * 16,
            vr: (Math.random() - 0.5) * 1.4
          };
          el.addEventListener("pointerdown", function () {
            body.vy = -12 - Math.random() * 5;
            body.vx = (Math.random() - 0.5) * 14;
            body.vr = (Math.random() - 0.5) * 6;
          });
          bodies.push(body);
        });
      }
      init();
      document.getElementById("toggle-grav").addEventListener("click", function (e) {
        zeroG = !zeroG;
        e.currentTarget.textContent = zeroG ? "恢复自然重力" : "切换失重漂浮";
        bodies.forEach(function (b) {
          b.vy -= zeroG ? 5 : -2;
          b.vx += (Math.random() - 0.5) * 6;
        });
      });
      document.getElementById("burst-btn").addEventListener("click", function () {
        bodies.forEach(function (b) {
          b.vy = -10 - Math.random() * 7;
          b.vx = (Math.random() - 0.5) * 12;
          b.vr = (Math.random() - 0.5) * 5;
        });
      });
      function step() {
        requestAnimationFrame(step);
        var w = arena.clientWidth;
        var h = arena.clientHeight;
        for (var i = 0; i < bodies.length; i++) {
          var b = bodies[i];
          b.vy += zeroG ? 0 : 0.42;
          b.vx *= zeroG ? 0.995 : 0.992;
          b.vy *= zeroG ? 0.995 : 0.994;
          b.vr *= 0.985;
          b.x += b.vx;
          b.y += b.vy;
          b.rot += b.vr;
          if (b.x < 12) { b.x = 12; b.vx = Math.abs(b.vx) * 0.78; }
          if (b.x + b.w > w - 12) { b.x = w - 12 - b.w; b.vx = -Math.abs(b.vx) * 0.78; }
          if (b.y < 12) { b.y = 12; b.vy = Math.abs(b.vy) * 0.76; }
          if (b.y + b.h > h - 12) { b.y = h - 12 - b.h; b.vy = -Math.abs(b.vy) * 0.72; b.vx *= 0.96; }
          b.el.style.transform = "translate3d(" + b.x.toFixed(1) + "px," + b.y.toFixed(1) + "px,0) rotate(" + b.rot.toFixed(1) + "deg)";
        }
      }
      requestAnimationFrame(step);
    })();
  </script>
</body>
</html>`;

const SEED_OBSIDIAN_PRISM_HTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>黑曜光折射 · 独立交互概念展</title>
  <style>
    :root {
      --bg: #05060B;
      --fg: #F8FAFC;
      --muted: #94A3B8;
      --line: rgba(255, 255, 255, 0.12);
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      background: var(--bg);
      color: var(--fg);
      font-family: "PingFang SC", "HarmonyOS Sans SC", system-ui, sans-serif;
      overflow: hidden;
    }
    #prism-canvas {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      display: block;
    }
    .overlay {
      position: relative;
      z-index: 2;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 28px clamp(20px, 5vw, 56px);
      pointer-events: none;
    }
    header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 12px;
      letter-spacing: 0.2em;
      color: rgba(248, 250, 252, 0.85);
    }
    .bottom {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: flex-end;
      gap: 20px;
    }
    h1 {
      font-size: clamp(32px, 5.6vw, 64px);
      font-weight: 500;
      letter-spacing: -0.02em;
      line-height: 1.08;
    }
    .sub {
      margin-top: 12px;
      max-width: 44ch;
      font-size: 14px;
      line-height: 1.8;
      color: var(--muted);
    }
    .controls {
      pointer-events: auto;
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .pill {
      padding: 10px 16px;
      border-radius: 999px;
      border: 1px solid var(--line);
      background: rgba(10, 12, 22, 0.72);
      color: #E2E8F0;
      font-size: 12px;
      cursor: pointer;
      backdrop-filter: blur(12px);
      transition: border-color 0.2s ease, background 0.2s ease;
    }
    .pill.active {
      border-color: rgba(255, 255, 255, 0.65);
      background: rgba(255, 255, 255, 0.16);
      color: #FFFFFF;
      font-weight: 600;
    }
  </style>
</head>
<body>
  <canvas id="prism-canvas"></canvas>
  <div class="overlay">
    <header>
      <span>苏离 · 光影实验</span>
      <span style="font-family: ui-monospace, monospace; opacity: 0.7;">OBSIDIAN PRISM · 2026</span>
    </header>
    <div class="bottom">
      <div>
        <h1>黑曜光折射</h1>
        <p class="sub">移动光标穿越中央黑曜棱镜，实时观察入射白光在玻璃切面中分离出的流动光谱与焦散光带。</p>
      </div>
      <div class="controls" id="mode-controls">
        <button type="button" class="pill active" data-mode="0">极光色散</button>
        <button type="button" class="pill" data-mode="1">琥珀棱镜</button>
        <button type="button" class="pill" data-mode="2">幽蓝折光</button>
      </div>
    </div>
  </div>
  <script>
    (function () {
      var palettes = [
        ["#FF5E7E", "#FFB84D", "#4ADE80", "#38BDF8", "#A78BFA"],
        ["#FDE68A", "#F59E0B", "#FB7185", "#F97316", "#FFFBEB"],
        ["#E0F2FE", "#38BDF8", "#818CF8", "#C084FC", "#2DD4BF"]
      ];
      var mode = 0;
      var mx = 0.28, my = 0.36;
      var tx = 0.28, ty = 0.36;
      var canvas = document.getElementById("prism-canvas");
      var ctx = canvas.getContext("2d");
      function resize() {
        var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        canvas.width = Math.floor(window.innerWidth * dpr);
        canvas.height = Math.floor(window.innerHeight * dpr);
      }
      resize();
      window.addEventListener("resize", resize);
      window.addEventListener("pointermove", function (e) {
        tx = e.clientX / Math.max(1, window.innerWidth);
        ty = e.clientY / Math.max(1, window.innerHeight);
      }, { passive: true });
      document.querySelectorAll("#mode-controls .pill").forEach(function (btn) {
        btn.addEventListener("click", function () {
          mode = Number(btn.getAttribute("data-mode")) || 0;
          document.querySelectorAll("#mode-controls .pill").forEach(function (b, idx) {
            b.classList.toggle("active", idx === mode);
          });
        });
      });
      var t = 0;
      function frame() {
        requestAnimationFrame(frame);
        t += 0.015;
        mx += (tx - mx) * 0.07;
        my += (ty - my) * 0.07;
        var w = canvas.width, h = canvas.height;
        var cx = w * 0.5, cy = h * 0.48;
        var size = Math.min(w, h) * 0.22;
        ctx.fillStyle = "#05060B";
        ctx.fillRect(0, 0, w, h);

        // Incident white beam
        var sx = mx * w, sy = my * h;
        var angle = Math.atan2(cy - sy, cx - sx);
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        var beam = ctx.createLinearGradient(sx, sy, cx, cy);
        beam.addColorStop(0, "rgba(255,255,255,0.04)");
        beam.addColorStop(1, "rgba(255,255,255,0.72)");
        ctx.strokeStyle = beam;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(cx, cy);
        ctx.stroke();

        // Dispersed spectral rays
        var colors = palettes[mode];
        colors.forEach(function (col, i) {
          var spread = (i - 2) * 0.11 + Math.sin(t + i * 0.6) * 0.02;
          var outAngle = angle + spread;
          var len = Math.max(w, h) * 0.9;
          var ex = cx + Math.cos(outAngle) * len;
          var ey = cy + Math.sin(outAngle) * len;
          var grad = ctx.createLinearGradient(cx, cy, ex, ey);
          grad.addColorStop(0, col + "CC");
          grad.addColorStop(0.45, col + "44");
          grad.addColorStop(1, col + "00");
          ctx.strokeStyle = grad;
          ctx.lineWidth = 34 + i * 4;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(ex, ey);
          ctx.stroke();
        });
        ctx.restore();

        // Central faceted obsidian prism
        var rot = (mx - 0.5) * 0.5 + Math.sin(t * 0.5) * 0.06;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        ctx.beginPath();
        for (var k = 0; k < 3; k++) {
          var a = -Math.PI / 2 + (k * Math.PI * 2) / 3;
          var px = Math.cos(a) * size;
          var py = Math.sin(a) * size;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        var pg = ctx.createLinearGradient(-size, -size, size, size);
        pg.addColorStop(0, "rgba(255,255,255,0.16)");
        pg.addColorStop(0.5, "rgba(10,12,24,0.88)");
        pg.addColorStop(1, "rgba(255,255,255,0.08)");
        ctx.fillStyle = pg;
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.34)";
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }
      requestAnimationFrame(frame);
    })();
  </script>
</body>
</html>`;

const SEED_SILK_ATELIER_SNAPSHOT: SavedProjectSnapshot = {
  config: {
    brandName: "墨韵 · SHANGHAI",
    customPageTitle: "流墨香氛 · 东方高定新品首秀",
    heroTitle: "一滴沉香入墨，映见东方留白之境",
    heroSubtitle:
      "2026 秋冬高定香氛限定系列：以手工宣纸质感与鎏金流动光影，打造沉浸式品牌新品发布首屏。",
    accentColor: "#D4AF37",
    motionSpeed: 0.9,
    enableWebGL: true,
    enabledSections: {
      hero: true,
      story: true,
      gallery: true,
      cta: true,
    },
    ctaText: "探索限定香调",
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
      id: "seed-silk-fx-1",
      kind: "free-effect",
      label: "鎏金流墨光晕",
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
      effectColorA: "#D4AF37",
      effectColorB: "#9A6F21",
      effectColorC: "#F3E5AB",
      effectGradientAngle: 145,
      effectSpeed: 0.85,
      effectIntensity: 0.95,
      trigger: "enter",
      motionPreset: "none",
    },
  ],
};

const SEED_TOKYO_GLOBE_SNAPSHOT: SavedProjectSnapshot = {
  config: {
    brandName: "筑境 · ARCHIVE",
    customPageTitle: "环球建筑漫游 · 3D 星球作品集",
    heroTitle: "跨越经纬，丈量光影与空间的尺度",
    heroSubtitle:
      "精选东京、哥本哈根与上海的跨国建筑作品，支持拖拽旋转 3D 星球坐标并沉浸浏览每一座地标故事。",
    accentColor: "#38BDF8",
    motionSpeed: 1,
    enableWebGL: true,
    enabledSections: {
      hero: true,
      story: true,
      gallery: true,
      cta: true,
    },
    ctaText: "开启环球漫游",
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
  freeNodes: [],
};

const SEED_GRAVITY_POSTER_SNAPSHOT: SavedProjectSnapshot = {
  config: {
    brandName: "野声 · LABEL",
    customPageTitle: "超现实引力海报 · 独立厂牌落地页",
    heroTitle: "打破重力边界，让每一张海报都能玩起来",
    heroSubtitle:
      "独立音乐与先锋设计厂牌年度演出落地页，融合弹性碰撞贴纸、霓虹质感排版与即兴失重互动。",
    accentColor: "#F472B6",
    motionSpeed: 1.05,
    enableWebGL: true,
    enabledSections: {
      hero: true,
      story: true,
      gallery: true,
      cta: true,
    },
    ctaText: "预约现场门票",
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
  freeNodes: [],
};

export const OFFICIAL_COMMUNITY_WORKS: readonly CommunityWorkRecord[] = [
  {
    id: "seed-silk-atelier-remix",
    title: "流墨香氛 · 东方高定新品首秀",
    summary:
      "以流墨晕染与鎏金光影呈现东方高定香氛新品首秀，支持一键做同款替换品牌文案、主视觉与配色。",
    authorName: "林墨 · 视觉导演",
    category: "品牌官网",
    license: "commercial-open",
    submissionType: "whiteboard-project",
    allowRemix: true,
    templateId: "liquid-ink-reveal",
    projectSnapshot: SEED_SILK_ATELIER_SNAPSHOT,
    htmlContent: SEED_SILK_ATELIER_HTML,
    coverImage: "/assets/covers/liquid-ink-reveal.jpg",
    createdAt: Date.UTC(2026, 11, 28, 10, 0, 0),
    isLocalDraft: false,
    audit: auditHtmlSecurity(SEED_SILK_ATELIER_HTML),
  },
  {
    id: "seed-tokyo-globe-remix",
    title: "环球建筑漫游 · 3D 星球作品集",
    summary:
      "以可旋转 3D 航线星球串联东京、哥本哈根与上海的建筑地标，点击做同款即可定制你的全球项目坐标。",
    authorName: "陈屿 · 空间设计师",
    category: "3D 交互",
    license: "remix-attribution",
    submissionType: "whiteboard-project",
    allowRemix: true,
    templateId: "globe-storyteller",
    projectSnapshot: SEED_TOKYO_GLOBE_SNAPSHOT,
    htmlContent: SEED_TOKYO_GLOBE_HTML,
    coverImage: "/assets/covers/globe-storyteller.jpg",
    createdAt: Date.UTC(2026, 11, 26, 14, 30, 0),
    isLocalDraft: false,
    audit: auditHtmlSecurity(SEED_TOKYO_GLOBE_HTML),
  },
  {
    id: "seed-gravity-poster-remix",
    title: "超现实引力海报 · 独立厂牌落地页",
    summary:
      "支持拖拽抛掷与引力碰撞的霓虹海报舞台，点击做同款可自由替换专辑标签、活动时间与主色调。",
    authorName: "周野 · 动态平面",
    category: "创意海报",
    license: "remix-attribution",
    submissionType: "whiteboard-project",
    allowRemix: true,
    templateId: "gravity-playground",
    projectSnapshot: SEED_GRAVITY_POSTER_SNAPSHOT,
    htmlContent: SEED_GRAVITY_POSTER_HTML,
    coverImage: "/assets/covers/gravity-playground.jpg",
    createdAt: Date.UTC(2026, 11, 24, 9, 15, 0),
    isLocalDraft: false,
    audit: auditHtmlSecurity(SEED_GRAVITY_POSTER_HTML),
  },
  {
    id: "seed-obsidian-prism-showcase",
    title: "黑曜光折射 · 独立交互概念展",
    summary:
      "受棱镜光学色散启发的概念交互展页，移动光标即可折射出流动霓虹光谱与黑曜玻璃层次。",
    authorName: "苏离 · 光影实验",
    category: "数字艺术",
    license: "preview-only",
    submissionType: "standalone-html",
    allowRemix: false,
    htmlContent: SEED_OBSIDIAN_PRISM_HTML,
    coverImage: "/assets/covers/prism-optics.jpg",
    createdAt: Date.UTC(2026, 11, 22, 18, 0, 0),
    isLocalDraft: false,
    audit: auditHtmlSecurity(SEED_OBSIDIAN_PRISM_HTML),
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
        reject(
          request.error ?? new Error("Failed to open Community IndexedDB")
        );
      request.onblocked = () =>
        reject(new Error("Community IndexedDB open blocked"));
    } catch (err) {
      reject(err);
    }
  });
}

function normalizeProjectSnapshot(
  raw: unknown
): SavedProjectSnapshot | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const candidate = raw as Record<string, unknown>;
  if (!candidate.config || typeof candidate.config !== "object") {
    return undefined;
  }
  return {
    config: candidate.config as SavedProjectSnapshot["config"],
    nodeTransforms: normalizeNodeTransforms(
      candidate.nodeTransforms as
        | Record<string, Partial<NodeTransform>>
        | undefined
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
    warnings.push(`作品数据体积 ${sizeKb} KB 超过 2048 KB 上限，请精简内联图片`);
  } else if (sizeKb > 1024) {
    score = 90;
    warnings.push(`作品数据体积 ${sizeKb} KB 较大，建议压缩高分辨率底图`);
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

function normalizeCommunityWorkRecord(
  raw: unknown
): CommunityWorkRecord | null {
  if (!raw || typeof raw !== "object") return null;
  const candidate = raw as Record<string, unknown>;
  if (typeof candidate.id !== "string" || candidate.id.trim().length === 0) {
    return null;
  }

  const title =
    typeof candidate.title === "string" && candidate.title.trim().length > 0
      ? candidate.title.trim()
      : "未命名灵感作品";
  const summary =
    typeof candidate.summary === "string" ? candidate.summary.trim() : "";
  const authorName =
    typeof candidate.authorName === "string" &&
    candidate.authorName.trim().length > 0
      ? candidate.authorName.trim()
      : "匿名创作者";
  const category =
    typeof candidate.category === "string" &&
    candidate.category.trim().length > 0
      ? candidate.category.trim()
      : "数字艺术";
  const license = normalizeLicense(candidate.license);
  const submissionType: CommunitySubmissionType =
    typeof candidate.submissionType === "string" &&
    VALID_SUBMISSION_TYPES.has(
      candidate.submissionType as CommunitySubmissionType
    )
      ? (candidate.submissionType as CommunitySubmissionType)
      : "standalone-html";

  const projectSnapshot = normalizeProjectSnapshot(candidate.projectSnapshot);
  const htmlContent =
    typeof candidate.htmlContent === "string" &&
    candidate.htmlContent.length > 0
      ? candidate.htmlContent
      : undefined;

  const allowRemix =
    typeof candidate.allowRemix === "boolean"
      ? candidate.allowRemix
      : license !== "preview-only" &&
        submissionType === "whiteboard-project" &&
        Boolean(projectSnapshot);

  const record: CommunityWorkRecord = {
    id: candidate.id.trim(),
    title,
    summary,
    authorName,
    category,
    license,
    submissionType,
    allowRemix,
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

async function migrateSeedVersionIfNeeded(): Promise<void> {
  if (!isBrowser()) return;
  try {
    const storedVersion = window.localStorage.getItem(
      COMMUNITY_SEED_VERSION_KEY
    );
    if (storedVersion === COMMUNITY_SEED_VERSION) return;

    // Clean any legacy V9 seed records from localStorage fallback
    const existingFallback = readFallbackCommunityWorks();
    const cleanedFallback = existingFallback.filter(
      (item) => !LEGACY_V9_SEED_IDS.has(item.id)
    );
    if (cleanedFallback.length !== existingFallback.length) {
      writeFallbackCommunityWorks(cleanedFallback);
    }

    // Clean any legacy V9 seed records from IndexedDB
    if (hasIndexedDB()) {
      try {
        const db = await openCommunityDb();
        await new Promise<void>((resolve) => {
          const tx = db.transaction(COMMUNITY_STORE_NAME, "readwrite");
          const store = tx.objectStore(COMMUNITY_STORE_NAME);
          LEGACY_V9_SEED_IDS.forEach((legacyId) => {
            try {
              store.delete(legacyId);
            } catch {
              // Ignore per-key errors
            }
          });
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onerror = () => {
            db.close();
            resolve();
          };
          tx.onabort = () => {
            db.close();
            resolve();
          };
        });
      } catch {
        // Ignore IndexedDB cleanup errors
      }
    }

    window.localStorage.setItem(
      COMMUNITY_SEED_VERSION_KEY,
      COMMUNITY_SEED_VERSION
    );
  } catch {
    // Ignore storage access errors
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
    if (!OFFICIAL_SEED_IDS.has(local.id) && !LEGACY_V9_SEED_IDS.has(local.id)) {
      byId.set(local.id, local);
    }
  }
  return Array.from(byId.values()).sort((a, b) => b.createdAt - a.createdAt);
}

/**
 * Lists all community works, migrating legacy V9 seeds if present and merging
 * user submissions from IndexedDB (fallback localStorage) with official V10 works.
 */
export async function listCommunityWorks(): Promise<CommunityWorkRecord[]> {
  if (!isBrowser()) {
    return [...OFFICIAL_COMMUNITY_WORKS];
  }

  await migrateSeedVersionIfNeeded();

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
    !OFFICIAL_SEED_IDS.has(input.id.trim()) &&
    !LEGACY_V9_SEED_IDS.has(input.id.trim())
      ? input.id.trim()
      : createCommunityWorkId();

  const normalizedSnapshot = normalizeProjectSnapshot(input.projectSnapshot);
  const htmlContent =
    typeof input.htmlContent === "string" && input.htmlContent.trim().length > 0
      ? input.htmlContent
      : undefined;

  const audit = auditSnapshotRecord(normalizedSnapshot, htmlContent);
  const license = normalizeLicense(input.license);
  const submissionType: CommunitySubmissionType = VALID_SUBMISSION_TYPES.has(
    input.submissionType
  )
    ? input.submissionType
    : "standalone-html";
  const allowRemix =
    typeof input.allowRemix === "boolean"
      ? input.allowRemix
      : license !== "preview-only" &&
        submissionType === "whiteboard-project" &&
        Boolean(normalizedSnapshot);

  const record: CommunityWorkRecord = {
    id,
    title: input.title.trim() || "未命名灵感作品",
    summary: input.summary.trim(),
    authorName: input.authorName.trim() || "匿名创作者",
    category: input.category.trim() || "数字艺术",
    license,
    submissionType,
    allowRemix,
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
