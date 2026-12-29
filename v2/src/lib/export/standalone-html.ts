import type { TemplateConfig, TemplateId } from "../motion/types";
import type { WhiteboardExportExtras } from "./domestic-prompt-builder";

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
  mode: TemplateId,
  accentHex: string,
  motionSpeed: number
): string {
  const [r, g, b] = hexToRgbNormalized(accentHex);
  const shaderMap: Record<TemplateId, string> = {
    "cinema-stage": `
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
        float t = uTime * 0.3;
        float beam = exp(-2.6 * abs((p.x - m.x * 0.5) * 0.72 + (p.y - m.y * 0.4) * 0.48 - 0.14 * sin(t)));
        float glow = exp(-1.65 * length(p - vec2(m.x * 0.45, m.y * 0.35)));
        vec3 dark = vec3(0.043, 0.043, 0.052);
        vec3 warmStone = vec3(0.15, 0.135, 0.115);
        vec3 col = mix(dark, warmStone, clamp(glow * 0.75, 0.0, 1.0));
        col += uAccent * (beam * 0.22 + glow * 0.14);
        gl_FragColor = vec4(col, 1.0);
      }`,
    agency: `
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
      }`,
    saas: `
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
      }`,
    "product-3d": `
      precision mediump float;
      uniform float uTime;
      uniform vec2 uRes;
      uniform vec2 uMouse;
      uniform vec3 uAccent;
      void main() {
        vec2 uv = gl_FragCoord.xy / uRes.xy;
        vec2 p = uv * 2.0 - 1.0;
        p.x *= uRes.x / max(uRes.y, 1.0);
        vec2 c = vec2(0.35, 0.0) + (uMouse - 0.5) * 0.25;
        float d = length(p - c);
        float rings = 0.5 + 0.5 * sin(d * 18.0 - uTime * 2.2);
        float ringMask = exp(-1.9 * d) * pow(rings, 4.0);
        float sheen = exp(-2.4 * abs(p.x * 0.65 - p.y * 0.4 - sin(uTime * 0.3) * 0.3));
        vec3 base = vec3(0.051, 0.051, 0.059);
        vec3 titanium = vec3(0.14, 0.145, 0.16);
        vec3 col = mix(base, titanium, sheen * 0.45);
        col += uAccent * (ringMask * 0.28 + exp(-3.2 * d) * 0.14);
        gl_FragColor = vec4(col, 1.0);
      }`,
    editorial: `
      precision mediump float;
      uniform float uTime;
      uniform vec2 uRes;
      uniform vec2 uMouse;
      uniform vec3 uAccent;
      void main() {
        vec2 uv = gl_FragCoord.xy / uRes.xy;
        vec2 p = uv * 2.0 - 1.0;
        p.x *= uRes.x / max(uRes.y, 1.0);
        float t = uTime * 0.22;
        float dapple = sin(p.x * 1.4 + t) * cos(p.y * 1.2 - t * 0.7);
        float sun = exp(-1.6 * length(p - vec2(0.55 + (uMouse.x - 0.5) * 0.3, 0.4)));
        vec3 ivory = vec3(0.980, 0.973, 0.957);
        vec3 parchment = vec3(0.945, 0.929, 0.898);
        vec3 col = mix(ivory, parchment, smoothstep(-0.6, 0.8, dapple) * 0.55);
        col = mix(col, uAccent, clamp(sun * 0.12, 0.0, 0.15));
        gl_FragColor = vec4(col, 1.0);
      }`,
    architecture: `
      precision mediump float;
      uniform float uTime;
      uniform vec2 uRes;
      uniform vec2 uMouse;
      uniform vec3 uAccent;
      void main() {
        vec2 uv = gl_FragCoord.xy / uRes.xy;
        vec2 p = uv * 2.0 - 1.0;
        p.x *= uRes.x / max(uRes.y, 1.0);
        float t = uTime * 0.2;
        float diag = p.x * 0.72 + p.y * 0.42 - (uMouse.x - 0.5) * 0.35;
        float band = smoothstep(-0.25, 0.35, sin(diag * 3.1 + t));
        vec3 concrete = vec3(0.925, 0.918, 0.894);
        vec3 shadow = vec3(0.855, 0.843, 0.812);
        vec3 col = mix(shadow, concrete, band * 0.78 + 0.22);
        float warm = exp(-2.8 * length(p - vec2(0.6, 0.35)));
        col = mix(col, uAccent, clamp(warm * 0.11, 0.0, 0.14));
        gl_FragColor = vec4(col, 1.0);
      }`,
    cinematic: `
      precision mediump float;
      uniform float uTime;
      uniform vec2 uRes;
      uniform vec2 uMouse;
      uniform vec3 uAccent;
      void main() {
        vec2 uv = gl_FragCoord.xy / uRes.xy;
        vec2 p = uv * 2.0 - 1.0;
        p.x *= uRes.x / max(uRes.y, 1.0);
        float t = uTime * 0.45;
        float flare = exp(-7.5 * abs(p.y - (uMouse.y - 0.5) * 0.25)) * exp(-0.9 * abs(p.x));
        float vig = smoothstep(1.6, 0.2, length(p));
        float flicker = 0.96 + 0.04 * sin(t * 17.0);
        vec3 dark = vec3(0.020, 0.020, 0.027);
        vec3 silver = vec3(0.11, 0.105, 0.10);
        vec3 col = mix(dark, silver, vig * 0.32 * flicker);
        col += uAccent * flare * 0.32 * flicker;
        gl_FragColor = vec4(col, 1.0);
      }`,
    fashion: `
      precision mediump float;
      uniform float uTime;
      uniform vec2 uRes;
      uniform vec2 uMouse;
      uniform vec3 uAccent;
      void main() {
        vec2 uv = gl_FragCoord.xy / uRes.xy;
        vec2 p = uv * 2.0 - 1.0;
        p.x *= uRes.x / max(uRes.y, 1.0);
        float t = uTime * 0.24;
        vec2 m = (uMouse - 0.5) * 0.32;
        float fold1 = sin(p.x * 2.1 + p.y * 0.65 + t + m.x * 2.0);
        float fold2 = cos(p.y * 1.8 - p.x * 0.45 - t * 0.7 + m.y * 2.0);
        float silk = smoothstep(-0.7, 0.9, fold1 * 0.55 + fold2 * 0.45);
        vec3 pureWhite = vec3(1.0, 1.0, 1.0);
        vec3 pearl = vec3(0.961, 0.957, 0.953);
        vec3 col = mix(pureWhite, pearl, silk * 0.68);
        float veil = exp(-2.8 * length(p - vec2(0.55 + m.x, 0.18 + m.y)));
        col = mix(col, uAccent, clamp(veil * 0.085, 0.0, 0.11));
        gl_FragColor = vec4(col, 1.0);
      }`,
    gallery: `
      precision mediump float;
      uniform float uTime;
      uniform vec2 uRes;
      uniform vec2 uMouse;
      uniform vec3 uAccent;
      void main() {
        vec2 uv = gl_FragCoord.xy / uRes.xy;
        vec2 p = uv * 2.0 - 1.0;
        p.x *= uRes.x / max(uRes.y, 1.0);
        float t = uTime * 0.18;
        vec2 lightPos = vec2((uMouse.x - 0.5) * 0.55, 0.62 + sin(t) * 0.05);
        float beam = exp(-1.9 * length((p - lightPos) * vec2(0.75, 1.15)));
        float wash = smoothstep(-0.4, 0.9, p.y * 0.6 + 0.4);
        vec3 wall = vec3(0.969, 0.969, 0.961);
        vec3 plaster = vec3(0.935, 0.935, 0.925);
        vec3 col = mix(plaster, wall, clamp(wash * 0.75 + beam * 0.35, 0.0, 1.0));
        float tint = exp(-3.1 * length(p - vec2(-0.55 + (uMouse.x - 0.5) * 0.25, 0.32)));
        col = mix(col, uAccent, clamp(tint * 0.09, 0.0, 0.12));
        gl_FragColor = vec4(col, 1.0);
      }`,
    "spatial-3d": `
      precision mediump float;
      uniform float uTime;
      uniform vec2 uRes;
      uniform vec2 uMouse;
      uniform vec3 uAccent;
      void main() {
        vec2 uv = gl_FragCoord.xy / uRes.xy;
        vec2 p = uv * 2.0 - 1.0;
        p.x *= uRes.x / max(uRes.y, 1.0);
        float t = uTime * 0.28;
        vec2 m = (uMouse - 0.5) * 0.45;
        float r = length(p - m * 0.6);
        float horizon = exp(-4.2 * abs(p.y + 0.12 * sin(p.x * 1.4 + t) - m.y * 0.3));
        float rings = 0.5 + 0.5 * sin(r * 10.0 - t * 2.0);
        float vault = exp(-1.6 * r) * (0.55 + 0.45 * rings);
        vec3 abyss = vec3(0.039, 0.043, 0.051);
        vec3 stone = vec3(0.11, 0.118, 0.135);
        vec3 col = mix(abyss, stone, clamp(vault * 0.72, 0.0, 1.0));
        col += uAccent * (horizon * 0.22 + exp(-2.8 * r) * 0.18);
        gl_FragColor = vec4(col, 1.0);
      }`,
    "infinite-portfolio": `
      precision mediump float;
      uniform float uTime;
      uniform vec2 uRes;
      uniform vec2 uMouse;
      uniform vec3 uAccent;
      void main() {
        vec2 uv = gl_FragCoord.xy / uRes.xy;
        vec2 p = uv * 2.0 - 1.0;
        p.x *= uRes.x / max(uRes.y, 1.0);
        float t = uTime * 0.2;
        vec2 m = (uMouse - 0.5) * 0.4;
        float wave = sin(p.x * 1.5 + t) * cos(p.y * 1.3 - t * 0.7);
        float spot = exp(-2.0 * length(p - m * 0.8));
        vec3 desk = vec3(0.937, 0.925, 0.902);
        vec3 warm = vec3(0.898, 0.882, 0.851);
        vec3 col = mix(desk, warm, smoothstep(-0.7, 0.8, wave) * 0.55);
        col = mix(col, uAccent, clamp(spot * 0.10, 0.0, 0.14));
        gl_FragColor = vec4(col, 1.0);
      }`,
    "interactive-pitch": `
      precision mediump float;
      uniform float uTime;
      uniform vec2 uRes;
      uniform vec2 uMouse;
      uniform vec3 uAccent;
      void main() {
        vec2 uv = gl_FragCoord.xy / uRes.xy;
        vec2 p = uv * 2.0 - 1.0;
        p.x *= uRes.x / max(uRes.y, 1.0);
        float t = uTime * 0.34;
        vec2 c = vec2(0.32, 0.05) + (uMouse - 0.5) * 0.25;
        float d = length(p - c);
        float pulse = exp(-2.4 * abs(d - mod(t * 0.45, 1.35))) * exp(-1.2 * d);
        float atmo = exp(-1.5 * d);
        vec3 night = vec3(0.027, 0.035, 0.059);
        vec3 orbit = vec3(0.065, 0.095, 0.165);
        vec3 col = mix(night, orbit, clamp(atmo * 0.85, 0.0, 1.0));
        col += uAccent * (pulse * 0.28 + atmo * 0.14);
        gl_FragColor = vec4(col, 1.0);
      }`,
    "particle-morph": `
      precision mediump float;
      uniform float uTime;
      uniform vec2 uRes;
      uniform vec2 uMouse;
      uniform vec3 uAccent;
      void main() {
        vec2 uv = gl_FragCoord.xy / uRes.xy;
        vec2 p = uv * 2.0 - 1.0;
        p.x *= uRes.x / max(uRes.y, 1.0);
        float t = uTime * 0.32;
        vec2 m = (uMouse - 0.5) * 0.45;
        float r = length(p - m * 0.5);
        float nebula = exp(-1.6 * r) * (0.65 + 0.35 * sin(r * 7.0 - t * 2.1));
        vec3 abyss = vec3(0.020, 0.027, 0.051);
        vec3 violet = vec3(0.11, 0.09, 0.22);
        vec3 col = mix(abyss, violet, clamp(nebula * 0.72, 0.0, 1.0));
        col += uAccent * (exp(-2.4 * r) * 0.24 + nebula * 0.14);
        gl_FragColor = vec4(col, 1.0);
      }`,
    "morph-studio-3d": `
      precision mediump float;
      uniform float uTime;
      uniform vec2 uRes;
      uniform vec2 uMouse;
      uniform vec3 uAccent;
      void main() {
        vec2 uv = gl_FragCoord.xy / uRes.xy;
        vec2 p = uv * 2.0 - 1.0;
        p.x *= uRes.x / max(uRes.y, 1.0);
        float t = uTime * 0.26;
        vec2 m = (uMouse - 0.5) * 0.38;
        float sweep = exp(-3.2 * abs(p.x * 0.65 - p.y * 0.45 - sin(t) * 0.28 - m.x * 0.4));
        float halo = exp(-1.7 * length(p - m * 0.5));
        vec3 studio = vec3(0.039, 0.043, 0.055);
        vec3 metal = vec3(0.12, 0.13, 0.16);
        vec3 col = mix(studio, metal, clamp(halo * 0.65, 0.0, 1.0));
        col += uAccent * (sweep * 0.24 + halo * 0.14);
        gl_FragColor = vec4(col, 1.0);
      }`,
    "creator-persona": `
      precision mediump float;
      uniform float uTime;
      uniform vec2 uRes;
      uniform vec2 uMouse;
      uniform vec3 uAccent;
      void main() {
        vec2 uv = gl_FragCoord.xy / uRes.xy;
        vec2 p = uv * 2.0 - 1.0;
        p.x *= uRes.x / max(uRes.y, 1.0);
        float t = uTime * 0.3;
        vec2 m = (uMouse - 0.5) * 0.55;
        float ribbon = exp(-4.2 * abs(p.y - 0.22 * sin(p.x * 1.9 + t) - m.y * 0.45));
        float glow = exp(-1.9 * length(p - m * 0.7));
        vec3 base = vec3(0.027, 0.031, 0.047);
        vec3 indigo = vec3(0.09, 0.08, 0.17);
        vec3 col = mix(base, indigo, clamp(glow * 0.78, 0.0, 1.0));
        col += uAccent * (ribbon * 0.22 + glow * 0.18);
        gl_FragColor = vec4(col, 1.0);
      }`,
    "prism-optics": `
      precision mediump float;
      uniform float uTime;
      uniform vec2 uRes;
      uniform vec2 uMouse;
      uniform vec3 uAccent;
      void main() {
        vec2 uv = gl_FragCoord.xy / uRes.xy;
        float flute = sin(uv.x * 95.0) * 0.018;
        vec2 p = (uv + vec2(flute, 0.0)) * 2.0 - 1.0;
        p.x *= uRes.x / max(uRes.y, 1.0);
        float t = uTime * 0.35;
        vec2 m = (uMouse - 0.5) * 0.45;
        float beamR = exp(-3.4 * abs(p.x - 0.12 - m.x * 0.5 - 0.2 * sin(t + p.y)));
        float beamG = exp(-3.4 * abs(p.x - m.x * 0.5 - 0.2 * sin(t + p.y)));
        float beamB = exp(-3.4 * abs(p.x + 0.12 - m.x * 0.5 - 0.2 * sin(t + p.y)));
        vec3 col = vec3(0.027, 0.035, 0.055);
        col += vec3(beamR * 0.22, beamG * 0.28, beamB * 0.38) * (0.65 + uAccent * 0.85);
        gl_FragColor = vec4(col, 1.0);
      }`,
    "depth-tunnel": `
      precision mediump float;
      uniform float uTime;
      uniform vec2 uRes;
      uniform vec2 uMouse;
      uniform vec3 uAccent;
      void main() {
        vec2 uv = gl_FragCoord.xy / uRes.xy;
        vec2 p = uv * 2.0 - 1.0;
        p.x *= uRes.x / max(uRes.y, 1.0);
        vec2 m = (uMouse - 0.5) * 0.25;
        float d = length(p - m);
        float rings = exp(-2.2 * abs(fract(d * 2.4 - uTime * 0.22) - 0.5)) * exp(-0.9 * d);
        vec3 abyss = vec3(0.024, 0.027, 0.039);
        vec3 warm = vec3(0.12, 0.10, 0.09);
        vec3 col = mix(abyss, warm, clamp(exp(-1.7 * d) * 0.55, 0.0, 1.0));
        col += uAccent * rings * 0.22;
        gl_FragColor = vec4(col, 1.0);
      }`,
    "gravity-playground": `
      precision mediump float;
      uniform float uTime;
      uniform vec2 uRes;
      uniform vec2 uMouse;
      uniform vec3 uAccent;
      void main() {
        vec2 uv = gl_FragCoord.xy / uRes.xy;
        vec2 p = uv * 2.0 - 1.0;
        p.x *= uRes.x / max(uRes.y, 1.0);
        vec2 m = (uMouse - 0.5) * 0.45;
        float wave = sin(p.x * 2.2 + uTime * 0.45) * cos(p.y * 2.0 - uTime * 0.35);
        float well = exp(-2.0 * length(p - m));
        vec3 paper = vec3(0.953, 0.945, 0.922);
        vec3 sand = vec3(0.906, 0.890, 0.855);
        vec3 col = mix(paper, sand, smoothstep(-0.7, 0.8, wave) * 0.55);
        col = mix(col, uAccent, clamp(well * 0.18, 0.0, 0.22));
        gl_FragColor = vec4(col, 1.0);
      }`,
    "web-os-studio": `
      precision mediump float;
      uniform float uTime;
      uniform vec2 uRes;
      uniform vec2 uMouse;
      uniform vec3 uAccent;
      void main() {
        vec2 uv = gl_FragCoord.xy / uRes.xy;
        vec2 p = uv * 2.0 - 1.0;
        p.x *= uRes.x / max(uRes.y, 1.0);
        vec2 m = (uMouse - 0.5) * 0.4;
        float t = uTime * 0.28;
        float g1 = exp(-1.55 * length(p - vec2(-0.45 + m.x * 0.5, 0.25 + sin(t) * 0.12)));
        float g2 = exp(-1.8 * length(p - vec2(0.55 - m.x * 0.4, -0.3 + cos(t * 0.8) * 0.12)));
        vec3 base = vec3(0.035, 0.047, 0.078);
        vec3 slate = vec3(0.078, 0.106, 0.173);
        vec3 col = mix(base, slate, clamp(g1 * 0.8 + g2 * 0.5, 0.0, 1.0));
        col += uAccent * (g1 * 0.18 + g2 * 0.12);
        gl_FragColor = vec4(col, 1.0);
      }`,
    "scroll-explode": `
      precision mediump float;
      uniform float uTime;
      uniform vec2 uRes;
      uniform vec2 uMouse;
      uniform vec3 uAccent;
      void main() {
        vec2 uv = gl_FragCoord.xy / uRes.xy;
        vec2 p = uv * 2.0 - 1.0;
        p.x *= uRes.x / max(uRes.y, 1.0);
        vec2 m = (uMouse - 0.5) * 0.3;
        float grid = exp(-32.0 * abs(fract(p.x * 4.0) - 0.5)) + exp(-32.0 * abs(fract(p.y * 4.0) - 0.5));
        float halo = exp(-1.9 * length(p - m));
        vec3 obsidian = vec3(0.031, 0.035, 0.047);
        vec3 steel = vec3(0.09, 0.10, 0.13);
        vec3 col = mix(obsidian, steel, clamp(halo * 0.75, 0.0, 1.0));
        col += vec3(0.18, 0.20, 0.25) * grid * 0.12;
        col += uAccent * (halo * 0.22);
        gl_FragColor = vec4(col, 1.0);
      }`,
    "liquid-ink-reveal": `
      precision mediump float;
      uniform float uTime;
      uniform vec2 uRes;
      uniform vec2 uMouse;
      uniform vec3 uAccent;
      void main() {
        vec2 uv = gl_FragCoord.xy / uRes.xy;
        vec2 p = uv * 2.0 - 1.0;
        p.x *= uRes.x / max(uRes.y, 1.0);
        vec2 m = (uMouse * 2.0 - 1.0) * 0.55;
        float t = uTime * 0.28;
        float flow = sin(p.x * 2.1 + t + sin(p.y * 1.7 - t * 0.6)) * cos(p.y * 1.9 - t * 0.5);
        float d = length(p - m);
        float ripple = sin(d * 9.0 - t * 2.6) * exp(-1.8 * d);
        float inkMask = smoothstep(-0.35, 0.85, flow * 0.55 + ripple * 0.45 + exp(-2.2 * d) * 0.45);
        vec3 paper = vec3(0.961, 0.949, 0.922);
        vec3 inkWash = vec3(0.145, 0.161, 0.188);
        vec3 col = mix(paper, inkWash, clamp(inkMask * 0.42, 0.0, 0.52));
        float sheen = exp(-2.6 * length(p - m * 0.85));
        col = mix(col, uAccent, clamp(sheen * 0.22, 0.0, 0.26));
        gl_FragColor = vec4(col, 1.0);
      }`,
    "scrollytelling-reel": `
      precision mediump float;
      uniform float uTime;
      uniform vec2 uRes;
      uniform vec2 uMouse;
      uniform vec3 uAccent;
      void main() {
        vec2 uv = gl_FragCoord.xy / uRes.xy;
        vec2 p = uv * 2.0 - 1.0;
        p.x *= uRes.x / max(uRes.y, 1.0);
        float t = uTime * 0.36;
        vec2 m = (uMouse - 0.5) * 0.35;
        float sweep = exp(-5.2 * abs(p.y - 0.14 * sin(p.x * 1.5 + t) - m.y * 0.5));
        float vig = smoothstep(1.55, 0.15, length(p - m * 0.3));
        vec3 dark = vec3(0.031, 0.035, 0.047);
        vec3 warm = vec3(0.125, 0.114, 0.102);
        vec3 col = mix(dark, warm, clamp(vig * 0.48, 0.0, 1.0));
        col += uAccent * (sweep * 0.26 + exp(-2.8 * length(p - m)) * 0.12);
        gl_FragColor = vec4(col, 1.0);
      }`,
    "globe-storyteller": `
      precision mediump float;
      uniform float uTime;
      uniform vec2 uRes;
      uniform vec2 uMouse;
      uniform vec3 uAccent;
      void main() {
        vec2 uv = gl_FragCoord.xy / uRes.xy;
        vec2 p = uv * 2.0 - 1.0;
        p.x *= uRes.x / max(uRes.y, 1.0);
        float t = uTime * 0.3;
        vec2 c = vec2(0.28, 0.04) + (uMouse - 0.5) * 0.28;
        float d = length(p - c);
        float orbit = exp(-3.6 * abs(d - 0.58 - 0.04 * sin(t + atan(p.y - c.y, p.x - c.x) * 3.0)));
        float glow = exp(-1.6 * d);
        vec3 space = vec3(0.024, 0.035, 0.075);
        vec3 nebula = vec3(0.062, 0.098, 0.184);
        vec3 col = mix(space, nebula, clamp(glow * 0.85, 0.0, 1.0));
        col += uAccent * (orbit * 0.26 + glow * 0.15);
        gl_FragColor = vec4(col, 1.0);
      }`,
    "blank-canvas": `
      precision mediump float;
      uniform float uTime;
      uniform vec2 uRes;
      uniform vec2 uMouse;
      uniform vec3 uAccent;
      void main() {
        vec2 uv = gl_FragCoord.xy / uRes.xy;
        vec2 p = uv * 2.0 - 1.0;
        p.x *= uRes.x / max(uRes.y, 1.0);
        float t = uTime * 0.24;
        vec2 m = (uMouse - 0.5) * 0.36;
        float halo = exp(-1.55 * length(p - vec2(m.x * 0.65, 0.22 + m.y * 0.45)));
        float drift = 0.5 + 0.5 * sin(p.x * 1.4 + t) * cos(p.y * 1.2 - t * 0.7);
        vec3 base = vec3(0.027, 0.035, 0.059);
        vec3 tint = vec3(0.062, 0.082, 0.135);
        vec3 col = mix(base, tint, clamp(halo * 0.7 + drift * 0.18, 0.0, 1.0));
        col += uAccent * (halo * 0.16);
        gl_FragColor = vec4(col, 1.0);
      }`,
  };
  const fragShader = shaderMap[mode];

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

function buildProduct3DStandaloneHtml(config: TemplateConfig): string {
  const brand = escapeHtml(config.brandName || "声律实验室 / SONIC LAB");
  const title = escapeHtml(
    config.heroTitle || "以精密声学与阳极钛金，雕刻可触摸的听觉雕塑"
  );
  const subtitle = escapeHtml(
    config.heroSubtitle ||
      "参考级无损便携解码耳放 SL-01。五轴 CNC 航天级钛合金一体切削，博朗式克制功能美学与双腔体声学阻尼架构。"
  );
  const cta = escapeHtml(config.ctaText || "预订首批限量版");
  const accent = sanitizeColor(config.accentColor, "#FF5C1A");
  const speed = clampSpeed(config.motionSpeed);
  const showHero = isEnabled(config.enabledSections, "hero");
  const showCraft = isEnabled(config.enabledSections, "craft");
  const showSpecs = isEnabled(config.enabledSections, "specs");
  const showCta = isEnabled(config.enabledSections, "cta");

  const webglCanvas = config.enableWebGL
    ? `<canvas id="ambient-webgl" aria-hidden="true"></canvas>`
    : "";

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${brand} — 声学硬件旗舰</title>
  <style>
    :root {
      --bg: #0D0D0F;
      --surface: #151519;
      --surface-2: #1C1C22;
      --titanium: #D4D4D8;
      --muted: #8B8B95;
      --line: rgba(212, 212, 216, 0.12);
      --accent: ${accent};
      --font-sans: "PingFang SC", "HarmonyOS Sans SC", "MiSans", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif;
      --font-mono: ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, monospace;
    }
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0;
      background: var(--bg);
      color: #F4F4F5;
      font-family: var(--font-sans);
      -webkit-font-smoothing: antialiased;
      overflow-x: clip;
    }
    a { color: inherit; text-decoration: none; }
    .container { width: min(1280px, 100%); margin: 0 auto; padding: 0 clamp(20px, 4vw, 52px); }
    .topbar {
      position: fixed; top: 0; left: 0; right: 0; z-index: 40;
      display: flex; justify-content: space-between; align-items: center;
      padding: 16px clamp(20px, 4vw, 52px);
      background: rgba(13, 13, 15, 0.8);
      backdrop-filter: blur(14px);
      border-bottom: 1px solid var(--line);
    }
    .brand { display: inline-flex; align-items: center; gap: 10px; font-size: 14px; font-weight: 700; letter-spacing: 0.08em; }
    .brand-led { width: 8px; height: 8px; border-radius: 50%; background: var(--accent); box-shadow: 0 0 12px var(--accent); }
    .nav { display: flex; gap: 28px; font-size: 12px; color: var(--muted); letter-spacing: 0.08em; }
    .nav a:hover { color: #fff; }
    @media (max-width: 767px) { .nav { display: none; } }

    .hero { position: relative; min-height: 100svh; display: flex; align-items: center; padding: 108px 0 72px; overflow: hidden; }
    #ambient-webgl, .hero-fallback { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
    .hero-fallback {
      background: radial-gradient(circle at 72% 45%, color-mix(in srgb, var(--accent) 18%, transparent), transparent 46%),
                  radial-gradient(circle at 20% 20%, rgba(212,212,216,0.06), transparent 45%),
                  #0D0D0F;
      z-index: 0;
    }
    #ambient-webgl { z-index: 1; }
    .hero-grid { position: relative; z-index: 2; display: grid; grid-template-columns: 1.05fr 0.95fr; gap: clamp(32px, 5vw, 64px); align-items: center; }
    @media (max-width: 960px) { .hero-grid { grid-template-columns: 1fr; } }
    .kicker { font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.2em; color: var(--accent); margin-bottom: 18px; text-transform: uppercase; }
    .display-title { margin: 0; font-size: clamp(34px, 5vw, 68px); line-height: 1.1; letter-spacing: -0.025em; font-weight: 700; }
    .cjk-mask { display: inline-block; overflow: hidden; vertical-align: bottom; }
    .cjk-word { display: inline-block; will-change: transform, opacity; }
    .hero-sub { margin: 22px 0 32px; color: var(--muted); font-size: 16px; line-height: 1.8; max-width: 48ch; }
    .hero-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 18px; }
    .btn-magnetic {
      display: inline-flex; align-items: center; gap: 10px;
      padding: 15px 28px; border-radius: 6px; border: 1px solid var(--accent);
      background: var(--accent); color: #0B0B0D; font-size: 14px; font-weight: 700;
      cursor: pointer; will-change: transform; transition: filter 0.2s ease;
    }
    .btn-magnetic:hover { filter: brightness(1.08); }
    .serial-tag { font-family: var(--font-mono); font-size: 12px; color: var(--muted); }

    /* Interactive 3D Hardware Stage */
    .stage-wrap {
      perspective: 1100px;
      background: linear-gradient(180deg, rgba(255,255,255,0.03), rgba(255,255,255,0.01));
      border: 1px solid var(--line);
      border-radius: 16px;
      padding: 28px;
    }
    .stage-viewport {
      position: relative;
      min-height: 360px;
      display: flex; align-items: center; justify-content: center;
      transform-style: preserve-3d;
      transition: transform 0.18s ease-out;
    }
    .hardware-chassis {
      width: min(320px, 100%);
      aspect-ratio: 4 / 5;
      border-radius: 22px;
      padding: 24px;
      display: flex; flex-direction: column; justify-content: space-between;
      border: 1px solid rgba(255,255,255,0.16);
      box-shadow: 0 32px 70px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.22);
      transition: background 0.4s ease, border-color 0.4s ease;
      position: relative;
    }
    .chassis-obsidian { background: linear-gradient(145deg, #1E1E24 0%, #0E0E12 58%, #18181D 100%); color: #F4F4F5; }
    .chassis-titanium { background: linear-gradient(145deg, #D8D8DE 0%, #9E9EA8 52%, #C4C4CC 100%); color: #141418; border-color: rgba(255,255,255,0.55); }
    .chassis-orange { background: linear-gradient(145deg, var(--accent) 0%, #B83A0E 65%, #7A2207 100%); color: #FFF8F5; }
    .speaker-grille {
      display: grid; grid-template-columns: repeat(9, 1fr); gap: 8px; padding: 14px;
      border-radius: 12px; background: rgba(0,0,0,0.24); border: 1px solid rgba(255,255,255,0.08);
    }
    .grille-dot { width: 100%; aspect-ratio: 1; border-radius: 50%; background: rgba(0,0,0,0.58); box-shadow: inset 0 1px 1px rgba(255,255,255,0.12); }
    .dial-row { display: flex; justify-content: space-between; align-items: center; gap: 16px; }
    .rotary-dial {
      width: 96px; height: 96px; border-radius: 50%;
      background: radial-gradient(circle at 35% 35%, rgba(255,255,255,0.24), rgba(0,0,0,0.45));
      border: 2px solid rgba(255,255,255,0.22);
      position: relative; box-shadow: 0 10px 24px rgba(0,0,0,0.45);
    }
    .rotary-dial::after {
      content: ""; position: absolute; top: 10px; left: 50%; width: 3px; height: 18px;
      background: var(--accent); transform: translateX(-50%); border-radius: 2px;
    }
    .oled-screen {
      flex: 1; padding: 12px 14px; border-radius: 8px;
      background: #070709; color: #F4F4F5;
      font-family: var(--font-mono); font-size: 11px; line-height: 1.6;
      border: 1px solid rgba(255,255,255,0.12);
    }
    .oled-accent { color: var(--accent); font-weight: 700; }
    .finish-bar {
      margin-top: 22px; padding-top: 18px; border-top: 1px solid var(--line);
      display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;
    }
    .finish-btns { display: flex; gap: 8px; flex-wrap: wrap; }
    .finish-btn {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 8px 14px; border-radius: 6px; border: 1px solid var(--line);
      background: transparent; color: var(--titanium); font-size: 12px; cursor: pointer;
      transition: border-color 0.2s ease, background 0.2s ease;
    }
    .finish-btn.is-active { border-color: var(--accent); background: rgba(255,255,255,0.06); color: #fff; }
    .swatch { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }

    /* Craft Section */
    .section { padding: clamp(72px, 9vw, 120px) 0; border-top: 1px solid var(--line); }
    .section-title { margin: 0 0 12px; font-size: clamp(26px, 3.6vw, 44px); letter-spacing: -0.02em; }
    .craft-grid { margin-top: 36px; display: grid; grid-template-columns: 0.9fr 1.1fr; gap: 28px; }
    @media (max-width: 860px) { .craft-grid { grid-template-columns: 1fr; } }
    .craft-tabs { display: flex; flex-direction: column; gap: 12px; }
    .craft-tab {
      text-align: left; padding: 20px; border-radius: 10px;
      border: 1px solid var(--line); background: var(--surface); color: inherit; cursor: pointer;
      transition: border-color 0.2s ease, background 0.2s ease;
    }
    .craft-tab.is-active { border-color: var(--accent); background: var(--surface-2); }
    .craft-tab-num { font-family: var(--font-mono); font-size: 11px; color: var(--accent); }
    .craft-tab-name { margin: 6px 0 4px; font-size: 18px; font-weight: 600; }
    .craft-tab-desc { margin: 0; font-size: 13px; color: var(--muted); line-height: 1.65; }
    .craft-panel {
      border: 1px solid var(--line); border-radius: 12px; background: var(--surface);
      padding: 28px; display: flex; flex-direction: column; justify-content: space-between; gap: 20px;
    }
    .craft-metric-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
    .craft-metric { padding: 14px; border-radius: 8px; background: rgba(255,255,255,0.03); border: 1px solid var(--line); }
    .craft-metric-val { font-family: var(--font-mono); font-size: 20px; font-weight: 700; color: #fff; }
    .craft-metric-lbl { margin-top: 4px; font-size: 11px; color: var(--muted); }

    /* Specs Section */
    .specs-header { display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 16px; margin-bottom: 32px; }
    .mode-switch { display: inline-flex; border: 1px solid var(--line); border-radius: 8px; padding: 4px; background: var(--surface); }
    .mode-btn {
      padding: 8px 16px; border: 0; border-radius: 6px; background: transparent; color: var(--muted);
      font-size: 12px; font-weight: 600; cursor: pointer;
    }
    .mode-btn.is-active { background: var(--accent); color: #0B0B0D; }
    .specs-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
    @media (max-width: 900px) { .specs-grid { grid-template-columns: repeat(2, 1fr); } }
    @media (max-width: 520px) { .specs-grid { grid-template-columns: 1fr; } }
    .spec-card { padding: 22px; border-radius: 10px; border: 1px solid var(--line); background: var(--surface); }
    .spec-label { font-family: var(--font-mono); font-size: 11px; color: var(--muted); letter-spacing: 0.1em; }
    .spec-value { margin: 12px 0 6px; font-family: var(--font-mono); font-size: 26px; font-weight: 700; color: #fff; }
    .spec-note { font-size: 12px; color: var(--muted); }

    /* CTA */
    .cta-box {
      border: 1px solid var(--line); border-radius: 16px; padding: clamp(36px, 6vw, 68px);
      background: linear-gradient(135deg, var(--surface) 0%, #101014 100%);
      display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 28px;
    }
    .cta-box h2 { margin: 0; font-size: clamp(26px, 3.6vw, 44px); max-width: 18ch; line-height: 1.2; }
    .footer {
      margin-top: 48px; padding-top: 24px; border-top: 1px solid var(--line);
      display: flex; justify-content: space-between; flex-wrap: wrap; gap: 12px;
      font-family: var(--font-mono); font-size: 12px; color: var(--muted);
    }
  </style>
</head>
<body>
  <header class="topbar">
    <a href="#hero" class="brand"><span class="brand-led"></span>${brand}</a>
    <nav class="nav">
      ${showCraft ? `<a href="#craft">CRAFT 工艺</a>` : ""}
      ${showSpecs ? `<a href="#specs">SPECS 参数</a>` : ""}
      ${showCta ? `<a href="#cta">ORDER 预订</a>` : ""}
    </nav>
  </header>

  <main>
    ${
      showHero
        ? `<section class="hero" id="hero">
      ${webglCanvas}
      <div class="hero-fallback" aria-hidden="true"></div>
      <div class="container hero-grid">
        <div>
          <div class="kicker">SONIC LAB · MODEL SL-01 REFERENCE</div>
          <h1 class="display-title js-cjk-reveal">${title}</h1>
          <p class="hero-sub">${subtitle}</p>
          <div class="hero-actions">
            <a href="#${showCta ? "cta" : "specs"}" class="btn-magnetic js-magnetic">${cta} ↗</a>
            <span class="serial-tag">BATCH 01 · CNC GRADE-5 TITANIUM</span>
          </div>
        </div>
        <div class="stage-wrap">
          <div class="stage-viewport" id="hardware-stage">
            <div class="hardware-chassis chassis-obsidian" id="hardware-chassis">
              <div class="speaker-grille" id="speaker-grille"></div>
              <div class="dial-row">
                <div class="rotary-dial" aria-hidden="true"></div>
                <div class="oled-screen">
                  <div>PCM <span class="oled-accent">384kHz</span></div>
                  <div>GAIN <span class="oled-accent" id="oled-gain">-6.0 dB</span></div>
                  <div id="oled-finish">FINISH: OBSIDIAN</div>
                </div>
              </div>
              <div style="display:flex;justify-content:space-between;font-family:var(--font-mono);font-size:10px;opacity:0.7;">
                <span>SL-01 ACOUSTIC</span>
                <span>0.00018% THD+N</span>
              </div>
            </div>
          </div>
          <div class="finish-bar">
            <span class="serial-tag" id="finish-readout">表面工艺：哑光曜石黑阳极氧化</span>
            <div class="finish-btns" role="tablist" aria-label="机身材质切换">
              <button type="button" class="finish-btn is-active" data-finish="obsidian">
                <span class="swatch" style="background:#1C1C22;border:1px solid #666;"></span>曜石黑
              </button>
              <button type="button" class="finish-btn" data-finish="titanium">
                <span class="swatch" style="background:#C8C8D0;"></span>原色钛
              </button>
              <button type="button" class="finish-btn" data-finish="orange">
                <span class="swatch" style="background:var(--accent);"></span>博朗橙
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>`
        : ""
    }

    ${
      showCraft
        ? `<section class="section" id="craft">
      <div class="container">
        <div class="kicker">01 / INDUSTRIAL CRAFT</div>
        <h2 class="section-title">三层精密声学工程拆解</h2>
        <div class="craft-grid">
          <div class="craft-tabs" id="craft-tabs">
            <button type="button" class="craft-tab is-active" data-layer="0">
              <div class="craft-tab-num">LAYER 01</div>
              <div class="craft-tab-name">五轴 CNC 钛合金一体机身</div>
              <p class="craft-tab-desc">整块 Grade-5 钛合金历经 140 分钟精密铣削，零螺丝外露，谐振频率推高至听觉阈值之外。</p>
            </button>
            <button type="button" class="craft-tab" data-layer="1">
              <div class="craft-tab-num">LAYER 02</div>
              <div class="craft-tab-name">双腔体声学阻尼架构</div>
              <p class="craft-tab-desc">独立屏蔽数字时钟与模拟放大腔体，微米级镀金铜屏蔽罩隔绝底噪干扰。</p>
            </button>
            <button type="button" class="craft-tab" data-layer="2">
              <div class="craft-tab-num">LAYER 03</div>
              <div class="craft-tab-name">32-bit R-2R 精密解码阵</div>
              <p class="craft-tab-desc">0.01% 万分之一低温漂精密电阻阵列，搭配无级阻尼光学滚轮实现 0.5dB 步进控音。</p>
            </button>
          </div>
          <div class="craft-panel" id="craft-panel">
            <div>
              <div class="kicker" id="craft-kicker">CNC GRADE-5 TITANIUM UNIBODY</div>
              <h3 id="craft-heading" style="margin:0 0 12px;font-size:24px;">五轴 CNC 钛合金一体机身</h3>
              <p id="craft-body" style="margin:0;color:var(--muted);line-height:1.8;font-size:15px;">
                机身外壳采用微珠喷砂与哑光 PVD 涂层处理，触感如温润矿石，同时将加工公差控制在 ±0.015mm 以内。
              </p>
            </div>
            <div class="craft-metric-row" id="craft-metrics">
              <div class="craft-metric"><div class="craft-metric-val">±0.015mm</div><div class="craft-metric-lbl">CNC 加工公差</div></div>
              <div class="craft-metric"><div class="craft-metric-val">140 min</div><div class="craft-metric-lbl">单机铣削工时</div></div>
              <div class="craft-metric"><div class="craft-metric-val">186 g</div><div class="craft-metric-lbl">整机精密配重</div></div>
            </div>
          </div>
        </div>
      </div>
    </section>`
        : ""
    }

    ${
      showSpecs
        ? `<section class="section" id="specs">
      <div class="container">
        <div class="specs-header">
          <div>
            <div class="kicker">02 / ACOUSTIC SPECIFICATIONS</div>
            <h2 class="section-title">实验室实测声学矩阵</h2>
          </div>
          <div class="mode-switch" id="spec-mode-switch">
            <button type="button" class="mode-btn is-active" data-mode="monitor">标准监听模式</button>
            <button type="button" class="mode-btn" data-mode="master">母带直通模式</button>
          </div>
        </div>
        <div class="specs-grid" id="specs-grid">
          <div class="spec-card"><div class="spec-label">DYNAMIC RANGE</div><div class="spec-value" data-k="dr">131 dB</div><div class="spec-note">A-Weighted 平衡输出</div></div>
          <div class="spec-card"><div class="spec-label">THD + N</div><div class="spec-value" data-k="thd">0.00018%</div><div class="spec-note">1kHz @ 32Ω 负载</div></div>
          <div class="spec-card"><div class="spec-label">OUTPUT POWER</div><div class="spec-value" data-k="pwr">680 mW</div><div class="spec-note">4.4mm 全平衡驱动</div></div>
          <div class="spec-card"><div class="spec-label">BATTERY LIFE</div><div class="spec-value" data-k="bat">18.5 h</div><div class="spec-note">连续无损播放续航</div></div>
        </div>
      </div>
    </section>`
        : ""
    }

    ${
      showCta
        ? `<section class="section" id="cta">
      <div class="container">
        <div class="cta-box">
          <div>
            <div class="kicker">03 / LIMITED EDITION BATCH 01</div>
            <h2>每一台 SL-01 均附独立声学频响校准报告</h2>
          </div>
          <button type="button" class="btn-magnetic js-magnetic" id="order-btn">${cta} ↗</button>
        </div>
        <footer class="footer">
          <span>© ${new Date().getFullYear()} ${brand}</span>
          <span>MOTION STUDIO V2 · PRODUCT-3D STANDALONE</span>
        </footer>
      </div>
    </section>`
        : ""
    }
  </main>

  <script>
    (function () {
      var SPEED = ${speed.toFixed(2)};
      ${config.enableWebGL ? buildInlineWebGLScript("product-3d", accent, speed) : ""}

      var grille = document.getElementById("speaker-grille");
      if (grille) {
        for (var i = 0; i < 36; i++) {
          var d = document.createElement("span");
          d.className = "grille-dot";
          grille.appendChild(d);
        }
      }

      // 3D Stage pointer tilt
      var stage = document.getElementById("hardware-stage");
      if (stage) {
        stage.addEventListener("pointermove", function (e) {
          var r = stage.getBoundingClientRect();
          var x = (e.clientX - r.left) / r.width - 0.5;
          var y = (e.clientY - r.top) / r.height - 0.5;
          stage.style.transform = "rotateY(" + (x * 20).toFixed(2) + "deg) rotateX(" + (-y * 16).toFixed(2) + "deg)";
        });
        stage.addEventListener("pointerleave", function () {
          stage.style.transform = "rotateY(0deg) rotateX(0deg)";
        });
      }

      // Finish switcher
      var chassis = document.getElementById("hardware-chassis");
      var oledFinish = document.getElementById("oled-finish");
      var finishReadout = document.getElementById("finish-readout");
      var finishMap = {
        obsidian: { cls: "chassis-obsidian", oled: "FINISH: OBSIDIAN", text: "表面工艺：哑光曜石黑阳极氧化" },
        titanium: { cls: "chassis-titanium", oled: "FINISH: TITANIUM", text: "表面工艺：原色五级钛微珠喷砂" },
        orange: { cls: "chassis-orange", oled: "FINISH: BRAUN ORANGE", text: "表面工艺：博朗工业橙限量涂装" }
      };
      document.querySelectorAll(".finish-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var key = btn.getAttribute("data-finish") || "obsidian";
          var info = finishMap[key];
          if (!info) return;
          document.querySelectorAll(".finish-btn").forEach(function (b) { b.classList.remove("is-active"); });
          btn.classList.add("is-active");
          if (chassis) chassis.className = "hardware-chassis " + info.cls;
          if (oledFinish) oledFinish.textContent = info.oled;
          if (finishReadout) finishReadout.textContent = info.text;
        });
      });

      // Craft layer switcher
      var layers = [
        {
          kicker: "CNC GRADE-5 TITANIUM UNIBODY",
          heading: "五轴 CNC 钛合金一体机身",
          body: "机身外壳采用微珠喷砂与哑光 PVD 涂层处理，触感如温润矿石，同时将加工公差控制在 ±0.015mm 以内。",
          metrics: [["±0.015mm", "CNC 加工公差"], ["140 min", "单机铣削工时"], ["186 g", "整机精密配重"]]
        },
        {
          kicker: "DUAL-CHAMBER ACOUSTIC SHIELDING",
          heading: "双腔体声学阻尼架构",
          body: "将飞秒时钟数字电路与甲类耳放模拟腔体完全物理隔离，大幅抑制电源纹波并呈现漆黑寂静的声学背景。",
          metrics: [["-142 dBV", "实测底噪电平"], ["2x", "独立屏蔽声腔"], ["45.158 MHz", "双飞秒晶振"]]
        },
        {
          kicker: "DISCRETE 32-BIT R-2R LADDER",
          heading: "32-bit R-2R 精密解码阵",
          body: "由 192 颗万分之一精度低温漂电阻组成全平衡解码阵，完整还原母带录音的自然泛音与瞬态张力。",
          metrics: [["0.01%", "电阻匹配公差"], ["0.5 dB", "光学滚轮步进"], ["DSD512", "原生硬解规格"]]
        }
      ];
      document.querySelectorAll(".craft-tab").forEach(function (tab) {
        tab.addEventListener("click", function () {
          var idx = Number(tab.getAttribute("data-layer") || 0);
          var data = layers[idx];
          if (!data) return;
          document.querySelectorAll(".craft-tab").forEach(function (t) { t.classList.remove("is-active"); });
          tab.classList.add("is-active");
          var elK = document.getElementById("craft-kicker");
          var elH = document.getElementById("craft-heading");
          var elB = document.getElementById("craft-body");
          var elM = document.getElementById("craft-metrics");
          if (elK) elK.textContent = data.kicker;
          if (elH) elH.textContent = data.heading;
          if (elB) elB.textContent = data.body;
          if (elM) {
            elM.innerHTML = data.metrics.map(function (m) {
              return '<div class="craft-metric"><div class="craft-metric-val">' + m[0] + '</div><div class="craft-metric-lbl">' + m[1] + '</div></div>';
            }).join("");
          }
        });
      });

      // Specs mode switcher
      var specModes = {
        monitor: { dr: "131 dB", thd: "0.00018%", pwr: "680 mW", bat: "18.5 h", gain: "-6.0 dB" },
        master: { dr: "136 dB", thd: "0.00011%", pwr: "1240 mW", bat: "11.0 h", gain: "+0.0 dB" }
      };
      document.querySelectorAll("#spec-mode-switch .mode-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var m = btn.getAttribute("data-mode") || "monitor";
          var vals = specModes[m];
          if (!vals) return;
          document.querySelectorAll("#spec-mode-switch .mode-btn").forEach(function (b) { b.classList.remove("is-active"); });
          btn.classList.add("is-active");
          document.querySelectorAll("[data-k]").forEach(function (el) {
            var k = el.getAttribute("data-k");
            if (k && vals[k]) el.textContent = vals[k];
          });
          var gainEl = document.getElementById("oled-gain");
          if (gainEl) gainEl.textContent = vals.gain;
        });
      });

      // Magnetic buttons
      document.querySelectorAll(".js-magnetic").forEach(function (btn) {
        btn.addEventListener("pointermove", function (e) {
          var r = btn.getBoundingClientRect();
          var x = (e.clientX - r.left - r.width / 2) * 0.22;
          var y = (e.clientY - r.top - r.height / 2) * 0.22;
          btn.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)";
        });
        btn.addEventListener("pointerleave", function () {
          btn.style.transform = "translate3d(0,0,0)";
        });
      });

      var orderBtn = document.getElementById("order-btn");
      if (orderBtn) {
        orderBtn.addEventListener("click", function () {
          orderBtn.textContent = "已登记首批限量候补席位 ✓";
        });
      }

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
                yPercent: 110, opacity: 0, duration: 0.85 / SPEED, stagger: 0.04 / SPEED, ease: "power3.out"
              });
            }
          });
        });
      };
    })();
  </script>
  ${buildDomesticCdnLoader()}
</body>
</html>`;
}

function buildEditorialStandaloneHtml(config: TemplateConfig): string {
  const brand = escapeHtml(config.brandName || "器物志 / OBJECT JOURNAL");
  const title = escapeHtml(
    config.heroTitle || "器以载道，于日常器物间重拾慢时光的质地"
  );
  const subtitle = escapeHtml(
    config.heroSubtitle ||
      "一本记录当代东方陶艺、木作与金工匠人的季度典藏志。在温润的纸面与缓慢的阅读节奏中，凝视每一件器物的火候与手感。"
  );
  const cta = escapeHtml(config.ctaText || "订阅秋季典藏刊");
  const accent = sanitizeColor(config.accentColor, "#A64B2A");
  const speed = clampSpeed(config.motionSpeed);
  const showHero = isEnabled(config.enabledSections, "hero");
  const showEssay = isEnabled(config.enabledSections, "essay");
  const showSpread = isEnabled(config.enabledSections, "spread");
  const showArchive = isEnabled(config.enabledSections, "archive");
  const showCta = isEnabled(config.enabledSections, "cta");

  const webglCanvas = config.enableWebGL
    ? `<canvas id="ambient-webgl" aria-hidden="true"></canvas>`
    : "";

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${brand} — 典藏器物季刊</title>
  <style>
    :root {
      --paper: #FAF8F4;
      --paper-2: #F2EEE6;
      --ink: #1C1917;
      --muted: #78716C;
      --line: rgba(28, 25, 23, 0.14);
      --accent: ${accent};
      --font-serif: "Songti SC", "Noto Serif SC", "STSong", "SimSun", Georgia, serif;
      --font-sans: "PingFang SC", "HarmonyOS Sans SC", "MiSans", system-ui, sans-serif;
    }
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0;
      background: var(--paper); color: var(--ink);
      font-family: var(--font-sans);
      -webkit-font-smoothing: antialiased;
      overflow-x: clip;
    }
    a { color: inherit; text-decoration: none; }
    .container { width: min(1160px, 100%); margin: 0 auto; padding: 0 clamp(20px, 5vw, 56px); }
    .topbar {
      position: fixed; top: 0; left: 0; right: 0; z-index: 40;
      display: flex; justify-content: space-between; align-items: center;
      padding: 18px clamp(20px, 5vw, 56px);
      background: rgba(250, 248, 244, 0.86); backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--line);
    }
    .brand { font-family: var(--font-serif); font-size: 18px; font-weight: 700; letter-spacing: 0.12em; }
    .nav { display: flex; gap: 28px; font-size: 12px; letter-spacing: 0.12em; color: var(--muted); }
    .nav a:hover { color: var(--ink); }
    @media (max-width: 767px) { .nav { display: none; } }

    .hero { position: relative; min-height: 92svh; display: flex; align-items: center; padding: 120px 0 80px; overflow: hidden; }
    #ambient-webgl, .hero-fallback { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
    .hero-fallback {
      background: radial-gradient(circle at 75% 25%, color-mix(in srgb, var(--accent) 11%, transparent), transparent 50%),
                  linear-gradient(180deg, #FAF8F4 0%, #F3EFE7 100%);
      z-index: 0;
    }
    #ambient-webgl { z-index: 1; }
    .hero-inner { position: relative; z-index: 2; }
    .issue-meta {
      display: flex; justify-content: space-between; flex-wrap: wrap; gap: 12px;
      font-size: 11px; letter-spacing: 0.2em; color: var(--muted);
      border-top: 1px solid var(--line); border-bottom: 1px solid var(--line);
      padding: 12px 0; margin-bottom: 44px;
    }
    .display-title {
      margin: 0; font-family: var(--font-serif); font-weight: 600;
      font-size: clamp(36px, 5.8vw, 76px); line-height: 1.22; letter-spacing: 0.02em; max-width: 16ch;
    }
    .cjk-mask { display: inline-block; overflow: hidden; vertical-align: bottom; }
    .cjk-word { display: inline-block; will-change: transform, opacity; }
    .hero-foot { margin-top: 44px; display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 28px; }
    .hero-sub { margin: 0; max-width: 48ch; font-size: 16px; line-height: 1.9; color: #44403C; }
    .btn-magnetic {
      display: inline-flex; align-items: center; gap: 10px;
      padding: 14px 28px; border: 1px solid var(--ink); border-radius: 2px;
      background: var(--ink); color: var(--paper); font-size: 13px; letter-spacing: 0.14em;
      cursor: pointer; will-change: transform; transition: background 0.25s ease, border-color 0.25s ease;
    }
    .btn-magnetic:hover { background: var(--accent); border-color: var(--accent); }

    .section { padding: clamp(76px, 10vw, 136px) 0; border-top: 1px solid var(--line); }
    .kicker { font-size: 11px; letter-spacing: 0.22em; color: var(--accent); margin-bottom: 20px; }
    .essay-text {
      margin: 0; font-family: var(--font-serif); font-size: clamp(24px, 3.4vw, 42px);
      line-height: 1.65; max-width: 28ch; color: var(--ink);
    }
    .scrub-seg { opacity: 0.25; transition: opacity 0.2s linear; }

    /* Spread */
    .spread-grid { margin-top: 32px; display: grid; grid-template-columns: 1.15fr 0.85fr; gap: clamp(24px, 4vw, 56px); align-items: center; }
    @media (max-width: 860px) { .spread-grid { grid-template-columns: 1fr; } }
    .plate-frame {
      aspect-ratio: 4 / 3; background: var(--paper-2); border: 1px solid var(--line);
      padding: 20px; display: flex; align-items: center; justify-content: center;
    }
    .plate-frame svg { width: 100%; height: 100%; display: block; }
    .plate-tabs { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 24px; }
    .plate-tab {
      padding: 8px 16px; border: 1px solid var(--line); background: transparent;
      font-family: var(--font-serif); font-size: 14px; color: var(--muted); cursor: pointer;
    }
    .plate-tab.is-active { border-color: var(--accent); color: var(--ink); background: var(--paper-2); }
    .plate-title { margin: 0 0 12px; font-family: var(--font-serif); font-size: 28px; font-weight: 600; }
    .plate-desc { margin: 0 0 20px; font-size: 15px; line-height: 1.9; color: #44403C; }
    .plate-note { font-size: 12px; letter-spacing: 0.1em; color: var(--muted); border-top: 1px solid var(--line); padding-top: 14px; }

    /* Archive */
    .archive-head { display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 16px; margin-bottom: 28px; }
    .filter-row { display: flex; gap: 8px; flex-wrap: wrap; }
    .filter-btn {
      padding: 7px 14px; border: 1px solid var(--line); background: transparent;
      font-size: 12px; color: var(--muted); cursor: pointer;
    }
    .filter-btn.is-active { background: var(--ink); color: var(--paper); border-color: var(--ink); }
    .archive-list { border-top: 1px solid var(--line); }
    .archive-row {
      width: 100%; background: none; border: 0; border-bottom: 1px solid var(--line);
      padding: 22px 4px; display: grid; grid-template-columns: 72px 1fr 120px 32px;
      align-items: center; text-align: left; cursor: pointer; font-family: inherit; color: var(--ink);
      transition: background 0.2s ease;
    }
    .archive-row:hover { background: var(--paper-2); }
    @media (max-width: 640px) { .archive-row { grid-template-columns: 52px 1fr 24px; } .archive-cat { display: none; } }
    .archive-no { font-size: 12px; color: var(--accent); letter-spacing: 0.12em; }
    .archive-name { font-family: var(--font-serif); font-size: 20px; }
    .archive-cat { font-size: 12px; color: var(--muted); }

    /* Modal */
    .modal-backdrop {
      position: fixed; inset: 0; z-index: 60; background: rgba(28, 25, 23, 0.56);
      display: none; align-items: center; justify-content: center; padding: 20px;
    }
    .modal-backdrop.is-open { display: flex; }
    .modal-card {
      width: min(560px, 100%); background: var(--paper); border: 1px solid var(--line);
      padding: 32px; position: relative;
    }
    .modal-close {
      position: absolute; top: 16px; right: 16px; background: none; border: 1px solid var(--line);
      padding: 6px 12px; font-size: 12px; cursor: pointer;
    }

    .cta-inner { text-align: center; max-width: 640px; margin: 0 auto; }
    .cta-title { font-family: var(--font-serif); font-size: clamp(28px, 4vw, 46px); margin: 0 0 28px; line-height: 1.35; }
    .footer {
      margin-top: 64px; padding-top: 24px; border-top: 1px solid var(--line);
      display: flex; justify-content: space-between; flex-wrap: wrap; gap: 12px;
      font-size: 12px; color: var(--muted); letter-spacing: 0.08em;
    }
  </style>
</head>
<body>
  <header class="topbar">
    <a href="#hero" class="brand">${brand}</a>
    <nav class="nav">
      ${showEssay ? `<a href="#essay">随笔</a>` : ""}
      ${showSpread ? `<a href="#spread">图版</a>` : ""}
      ${showArchive ? `<a href="#archive">目录</a>` : ""}
      ${showCta ? `<a href="#cta">订阅</a>` : ""}
    </nav>
  </header>

  <main>
    ${
      showHero
        ? `<section class="hero" id="hero">
      ${webglCanvas}
      <div class="hero-fallback" aria-hidden="true"></div>
      <div class="container hero-inner">
        <div class="issue-meta">
          <span>ISSUE NO. 14 · AUTUMN ARCHIVE</span>
          <span>CERAMICS · WOODWORK · METALCRAFT</span>
        </div>
        <h1 class="display-title js-cjk-reveal">${title}</h1>
        <div class="hero-foot">
          <p class="hero-sub">${subtitle}</p>
          <a href="#${showSpread ? "spread" : "cta"}" class="btn-magnetic js-magnetic">${cta} ↗</a>
        </div>
      </div>
    </section>`
        : ""
    }

    ${
      showEssay
        ? `<section class="section" id="essay">
      <div class="container">
        <div class="kicker">01 / SCROLL ESSAY · 卷首随笔</div>
        <p class="essay-text js-scrub-text">
          器物并非静默的摆设。当柴窑余温退去、漆面历经掌心十年摩挲，时间本身便在釉色与木纹之间显形。
        </p>
      </div>
    </section>`
        : ""
    }

    ${
      showSpread
        ? `<section class="section" id="spread">
      <div class="container">
        <div class="kicker">02 / EDITORIAL SPREAD · 跨页图版</div>
        <div class="plate-tabs" id="plate-tabs">
          <button type="button" class="plate-tab is-active" data-plate="0">图版 I · 器形</button>
          <button type="button" class="plate-tab" data-plate="1">图版 II · 釉色</button>
          <button type="button" class="plate-tab" data-plate="2">图版 III · 触感</button>
        </div>
        <div class="spread-grid">
          <div class="plate-frame" id="plate-visual"></div>
          <div>
            <h2 class="plate-title" id="plate-title">草木灰釉宽口茶碗</h2>
            <p class="plate-desc" id="plate-desc">取景德镇高岭粗陶手拉成坯，历经七十二小时松木柴烧。口沿微撇贴合唇线，自然落灰在肩部凝结出温润冰裂。</p>
            <div class="plate-note" id="plate-note">景德镇 · 2026 秋季辑录 · 口径 11.8cm / 高 7.4cm</div>
          </div>
        </div>
      </div>
    </section>`
        : ""
    }

    ${
      showArchive
        ? `<section class="section" id="archive">
      <div class="container">
        <div class="archive-head">
          <div>
            <div class="kicker">03 / CURATED ARCHIVE · 器物编目</div>
            <h2 style="margin:0;font-family:var(--font-serif);font-size:clamp(26px,3.6vw,40px);">本期收录器物索引</h2>
          </div>
          <div class="filter-row" id="archive-filters">
            <button type="button" class="filter-btn is-active" data-cat="all">全部</button>
            <button type="button" class="filter-btn" data-cat="陶艺">陶艺</button>
            <button type="button" class="filter-btn" data-cat="木作">木作</button>
            <button type="button" class="filter-btn" data-cat="金工">金工</button>
          </div>
        </div>
        <div class="archive-list" id="archive-list"></div>
      </div>
    </section>`
        : ""
    }

    ${
      showCta
        ? `<section class="section" id="cta">
      <div class="container">
        <div class="cta-inner">
          <div class="kicker">04 / PRINT SUBSCRIPTION</div>
          <h2 class="cta-title">将四季纸本典藏，送达你的书案</h2>
          <button type="button" class="btn-magnetic js-magnetic" id="sub-btn">${cta} ↗</button>
        </div>
        <footer class="footer">
          <span>© ${new Date().getFullYear()} ${brand}</span>
          <span>MOTION STUDIO V2 · EDITORIAL STANDALONE</span>
        </footer>
      </div>
    </section>`
        : ""
    }
  </main>

  <div class="modal-backdrop" id="monograph-modal" role="dialog" aria-modal="true">
    <div class="modal-card">
      <button type="button" class="modal-close" id="modal-close">关闭 ✕</button>
      <div class="kicker" id="modal-cat"></div>
      <h3 id="modal-title" style="margin:0 0 14px;font-family:var(--font-serif);font-size:26px;"></h3>
      <p id="modal-body" style="margin:0;line-height:1.9;color:#44403C;font-size:15px;"></p>
    </div>
  </div>

  <script>
    (function () {
      var SPEED = ${speed.toFixed(2)};
      ${config.enableWebGL ? buildInlineWebGLScript("editorial", accent, speed) : ""}

      var plates = [
        {
          title: "草木灰釉宽口茶碗",
          desc: "取景德镇高岭粗陶手拉成坯，历经七十二小时松木柴烧。口沿微撇贴合唇线，自然落灰在肩部凝结出温润冰裂。",
          note: "景德镇 · 2026 秋季辑录 · 口径 11.8cm / 高 7.4cm",
          svg: '<svg viewBox="0 0 600 450"><rect width="600" height="450" fill="#EBE5DA"/><ellipse cx="300" cy="310" rx="170" ry="36" fill="rgba(28,25,23,0.12)"/><path d="M150 185 Q165 315 300 315 Q435 315 450 185 Z" fill="#D5C8B8" stroke="#1C1917" stroke-width="1.5"/><ellipse cx="300" cy="185" rx="150" ry="26" fill="#E6DDD0" stroke="#1C1917" stroke-width="1.5"/><circle cx="475" cy="95" r="24" fill="${accent}" fill-opacity="0.82"/></svg>'
        },
        {
          title: "黑胡桃木手凿茶则",
          desc: "以传统圆凿逐刀刻出细腻波纹，保留木材天然管孔呼吸感。反复擦拭三道生漆，遇热茶雾愈显沉静琥珀光泽。",
          note: "京都 / 杭州 · 手工木作 · 长 16.2cm / 宽 4.6cm",
          svg: '<svg viewBox="0 0 600 450"><rect width="600" height="450" fill="#E9E3D8"/><rect x="120" y="185" width="360" height="72" rx="36" fill="#4A3728"/><path d="M150 221 Q300 198 450 221" stroke="#FAF8F4" stroke-opacity="0.35" fill="none" stroke-width="2"/><line x1="80" y1="320" x2="520" y2="320" stroke="#1C1917" stroke-opacity="0.22"/><rect x="460" y="74" width="34" height="34" fill="${accent}" fill-opacity="0.82"/></svg>'
        },
        {
          title: "锻打紫铜煮水壶",
          desc: "一整张红铜历经三千余次手工锤揲成型，壶身锤目如秋水微澜。锡衬内壁令水质更显甘冽清甜。",
          note: "云南鹤庆 · 传统金工 · 容量 900ml",
          svg: '<svg viewBox="0 0 600 450"><rect width="600" height="450" fill="#ECE6DC"/><circle cx="300" cy="250" r="108" fill="#8C513A" stroke="#1C1917" stroke-width="1.5"/><path d="M220 175 C220 95, 380 95, 380 175" fill="none" stroke="#1C1917" stroke-width="3"/><circle cx="300" cy="145" r="14" fill="${accent}"/></svg>'
        }
      ];

      function renderPlate(idx) {
        var p = plates[idx] || plates[0];
        var v = document.getElementById("plate-visual");
        var t = document.getElementById("plate-title");
        var d = document.getElementById("plate-desc");
        var n = document.getElementById("plate-note");
        if (v) v.innerHTML = p.svg;
        if (t) t.textContent = p.title;
        if (d) d.textContent = p.desc;
        if (n) n.textContent = p.note;
      }
      renderPlate(0);

      document.querySelectorAll(".plate-tab").forEach(function (tab) {
        tab.addEventListener("click", function () {
          document.querySelectorAll(".plate-tab").forEach(function (t) { t.classList.remove("is-active"); });
          tab.classList.add("is-active");
          renderPlate(Number(tab.getAttribute("data-plate") || 0));
        });
      });

      var items = [
        { no: "NO.01", name: "月白影青执壶", cat: "陶艺", body: "薄胎透光，釉色如雨后天青。以景德镇传统利坯刀手工修足，出水断水干脆利落。" },
        { no: "NO.02", name: "老杉木榫卯书架", cat: "木作", body: "拆自徽州百年老宅梁木，全器不施一枚铁钉，保留岁月风化后的柔和肌理。" },
        { no: "NO.03", name: "素银锤纹建水", cat: "金工", body: "足银手工锻打，历经多次退火塑形，在日复一日的茶汤滋养中沉淀温润包浆。" },
        { no: "NO.04", name: "铁锈釉柴烧花器", cat: "陶艺", body: "含铁原矿泥料在高温还原焰中析出暗红结晶，插一枝枯梅即成案头山水。" }
      ];

      var listEl = document.getElementById("archive-list");
      var modal = document.getElementById("monograph-modal");
      function renderArchive(cat) {
        if (!listEl) return;
        var filtered = cat === "all" ? items : items.filter(function (x) { return x.cat === cat; });
        listEl.innerHTML = filtered.map(function (item) {
          return '<button type="button" class="archive-row" data-no="' + item.no + '"><span class="archive-no">' + item.no + '</span><span class="archive-name">' + item.name + '</span><span class="archive-cat">' + item.cat + '</span><span>↗</span></button>';
        }).join("");
        listEl.querySelectorAll(".archive-row").forEach(function (row) {
          row.addEventListener("click", function () {
            var no = row.getAttribute("data-no");
            var found = items.find(function (x) { return x.no === no; });
            if (!found || !modal) return;
            document.getElementById("modal-cat").textContent = found.no + " · " + found.cat;
            document.getElementById("modal-title").textContent = found.name;
            document.getElementById("modal-body").textContent = found.body;
            modal.classList.add("is-open");
          });
        });
      }
      renderArchive("all");

      document.querySelectorAll("#archive-filters .filter-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          document.querySelectorAll("#archive-filters .filter-btn").forEach(function (b) { b.classList.remove("is-active"); });
          btn.classList.add("is-active");
          renderArchive(btn.getAttribute("data-cat") || "all");
        });
      });

      var closeBtn = document.getElementById("modal-close");
      if (closeBtn && modal) {
        closeBtn.addEventListener("click", function () { modal.classList.remove("is-open"); });
        modal.addEventListener("click", function (e) { if (e.target === modal) modal.classList.remove("is-open"); });
        document.addEventListener("keydown", function (e) { if (e.key === "Escape") modal.classList.remove("is-open"); });
      }

      var subBtn = document.getElementById("sub-btn");
      if (subBtn) {
        subBtn.addEventListener("click", function () { subBtn.textContent = "已加入秋季典藏刊订阅名单 ✓"; });
      }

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
          var lenis = new window.Lenis({ lerp: 0.08, smoothWheel: true });
          if (hasGsap && hasST) {
            lenis.on("scroll", window.ScrollTrigger.update);
            window.gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
            window.gsap.ticker.lagSmoothing(0);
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
                yPercent: 105, opacity: 0, duration: 0.9 / SPEED, stagger: 0.045 / SPEED, ease: "power3.out"
              });
            }
          });
          document.querySelectorAll(".js-scrub-text").forEach(function (el) {
            var parts = segmentChinese((el.textContent || "").trim());
            el.innerHTML = parts.map(function (p) {
              return '<span class="scrub-seg">' + p.replace(/</g, "&lt;") + '</span>';
            }).join("");
            var segs = el.querySelectorAll(".scrub-seg");
            if (hasGsap && hasST && !reduced) {
              window.gsap.to(segs, {
                opacity: 1, stagger: 0.04, ease: "none",
                scrollTrigger: { trigger: el, start: "top 82%", end: "bottom 42%", scrub: true }
              });
            } else {
              segs.forEach(function (s) { s.style.opacity = "1"; });
            }
          });
        });
      };
    })();
  </script>
  ${buildDomesticCdnLoader()}
</body>
</html>`;
}

function buildArchitectureStandaloneHtml(config: TemplateConfig): string {
  const brand = escapeHtml(config.brandName || "筑境空间 / ATELIER ZHUJING");
  const title = escapeHtml(
    config.heroTitle || "以清水混凝土与天光尺度，构筑可栖居的静谧秩序"
  );
  const subtitle = escapeHtml(
    config.heroSubtitle ||
      "扎根上海与苏黎世的建筑空间事务所。专注于美术馆、文化展亭与城市更新，让结构、光线与人的尺幅达成精确平衡。"
  );
  const cta = escapeHtml(config.ctaText || "发起建筑项目委托");
  const accent = sanitizeColor(config.accentColor, "#B45309");
  const speed = clampSpeed(config.motionSpeed);
  const showHero = isEnabled(config.enabledSections, "hero");
  const showSpatial = isEnabled(config.enabledSections, "spatial");
  const showPavilion = isEnabled(config.enabledSections, "pavilion");
  const showCta = isEnabled(config.enabledSections, "cta");

  const webglCanvas = config.enableWebGL
    ? `<canvas id="ambient-webgl" aria-hidden="true"></canvas>`
    : "";

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${brand} — 建筑空间事务所</title>
  <style>
    :root {
      --stone: #ECEAE4;
      --stone-2: #E2DFD7;
      --charcoal: #1A1A18;
      --muted: #64635D;
      --grid: rgba(26, 26, 24, 0.12);
      --accent: ${accent};
      --font-sans: "PingFang SC", "HarmonyOS Sans SC", "MiSans", system-ui, sans-serif;
      --font-mono: ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
    }
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0;
      background: var(--stone); color: var(--charcoal);
      font-family: var(--font-sans);
      -webkit-font-smoothing: antialiased;
      overflow-x: clip;
    }
    a { color: inherit; text-decoration: none; }
    .container { width: min(1320px, 100%); margin: 0 auto; padding: 0 clamp(20px, 4vw, 52px); }
    .topbar {
      position: fixed; top: 0; left: 0; right: 0; z-index: 40;
      display: flex; justify-content: space-between; align-items: center;
      padding: 16px clamp(20px, 4vw, 52px);
      background: rgba(236, 234, 228, 0.85); backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--grid);
    }
    .brand { font-size: 14px; font-weight: 700; letter-spacing: 0.14em; }
    .nav { display: flex; gap: 28px; font-family: var(--font-mono); font-size: 11px; color: var(--muted); }
    .nav a:hover { color: var(--charcoal); }
    @media (max-width: 767px) { .nav { display: none; } }

    .hero {
      position: relative; min-height: 100svh; display: flex; align-items: stretch;
      padding: 108px 0 64px; overflow: hidden;
      background-image: linear-gradient(to right, var(--grid) 1px, transparent 1px),
                        linear-gradient(to bottom, var(--grid) 1px, transparent 1px);
      background-size: 96px 96px;
    }
    #ambient-webgl, .hero-fallback { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
    .hero-fallback { background: linear-gradient(135deg, rgba(236,234,228,0.88), rgba(220,216,207,0.72)); z-index: 0; }
    #ambient-webgl { z-index: 1; opacity: 0.82; }
    .hero-inner { position: relative; z-index: 2; display: flex; flex-direction: column; justify-content: space-between; gap: 40px; }
    .coord-bar {
      display: flex; justify-content: space-between; flex-wrap: wrap; gap: 12px;
      font-family: var(--font-mono); font-size: 11px; color: var(--muted);
      border-bottom: 1px solid var(--grid); padding-bottom: 14px;
    }
    .display-title { margin: 0; font-size: clamp(36px, 6vw, 82px); line-height: 1.08; letter-spacing: -0.025em; max-width: 16ch; }
    .cjk-mask { display: inline-block; overflow: hidden; vertical-align: bottom; }
    .cjk-word { display: inline-block; will-change: transform, opacity; }
    .hero-foot { display: grid; grid-template-columns: 1fr auto; gap: 28px; align-items: end; border-top: 1px solid var(--grid); padding-top: 28px; }
    @media (max-width: 767px) { .hero-foot { grid-template-columns: 1fr; } }
    .hero-sub { margin: 0; max-width: 52ch; line-height: 1.8; color: #3D3C38; font-size: 16px; }
    .btn-magnetic {
      display: inline-flex; align-items: center; gap: 10px;
      padding: 15px 28px; border: 1px solid var(--charcoal); background: var(--charcoal); color: var(--stone);
      font-size: 13px; letter-spacing: 0.1em; font-weight: 600; cursor: pointer; will-change: transform;
      transition: background 0.25s ease, border-color 0.25s ease;
    }
    .btn-magnetic:hover { background: var(--accent); border-color: var(--accent); }

    .section { padding: clamp(72px, 9vw, 124px) 0; border-top: 1px solid var(--grid); }
    .kicker { font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.18em; color: var(--accent); margin-bottom: 14px; }
    .section-title { margin: 0 0 28px; font-size: clamp(26px, 3.8vw, 46px); letter-spacing: -0.02em; }

    /* Spatial Study */
    .spatial-bar { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 24px; }
    .pill-btn {
      padding: 9px 18px; border: 1px solid var(--grid); background: transparent;
      font-family: var(--font-mono); font-size: 12px; color: var(--muted); cursor: pointer;
    }
    .pill-btn.is-active { background: var(--charcoal); color: var(--stone); border-color: var(--charcoal); }
    .spatial-box {
      display: grid; grid-template-columns: 1.2fr 0.8fr; border: 1px solid var(--grid); background: var(--stone-2);
    }
    @media (max-width: 860px) { .spatial-box { grid-template-columns: 1fr; } }
    .daylight-canvas {
      min-height: 300px; padding: 28px; position: relative; overflow: hidden;
      display: flex; flex-direction: column; justify-content: space-between;
      transition: background 0.5s ease;
    }
    .spatial-info { padding: 32px; border-left: 1px solid var(--grid); display: flex; flex-direction: column; justify-content: space-between; gap: 20px; }
    @media (max-width: 860px) { .spatial-info { border-left: 0; border-top: 1px solid var(--grid); } }

    /* Pavilion 3-Level Floorplan Switcher */
    .floor-grid { display: grid; grid-template-columns: 280px 1fr; border: 1px solid var(--grid); background: #F4F2EC; }
    @media (max-width: 900px) { .floor-grid { grid-template-columns: 1fr; } }
    .floor-tabs { display: flex; flex-direction: column; border-right: 1px solid var(--grid); }
    @media (max-width: 900px) { .floor-tabs { border-right: 0; border-bottom: 1px solid var(--grid); } }
    .floor-tab {
      text-align: left; padding: 22px 24px; border: 0; border-bottom: 1px solid var(--grid);
      background: transparent; cursor: pointer; font-family: inherit; color: var(--charcoal);
      transition: background 0.2s ease;
    }
    .floor-tab:last-child { border-bottom: 0; }
    .floor-tab.is-active { background: var(--charcoal); color: var(--stone); }
    .floor-tab-lvl { font-family: var(--font-mono); font-size: 11px; color: var(--accent); }
    .floor-tab.is-active .floor-tab-lvl { color: #FDE68A; }
    .floor-tab-name { margin-top: 6px; font-size: 18px; font-weight: 600; }
    .floor-stage { padding: 28px; display: flex; flex-direction: column; gap: 20px; }
    .blueprint-box { border: 1px solid var(--grid); background: var(--stone); padding: 16px; }
    .blueprint-box svg { width: 100%; height: auto; display: block; }
    .floor-metrics { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
    .floor-metric { border-top: 1px solid var(--grid); padding-top: 12px; }
    .floor-metric-val { font-family: var(--font-mono); font-size: 20px; font-weight: 700; }
    .floor-metric-lbl { font-size: 12px; color: var(--muted); margin-top: 4px; }

    .cta-grid {
      border: 1px solid var(--grid); padding: clamp(36px, 5vw, 64px);
      display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 24px;
      background: var(--stone-2);
    }
    .footer {
      margin-top: 48px; padding-top: 20px; border-top: 1px solid var(--grid);
      display: flex; justify-content: space-between; flex-wrap: wrap; gap: 12px;
      font-family: var(--font-mono); font-size: 11px; color: var(--muted);
    }
  </style>
</head>
<body>
  <header class="topbar">
    <a href="#hero" class="brand">${brand}</a>
    <nav class="nav">
      ${showSpatial ? `<a href="#spatial">01 SPATIAL</a>` : ""}
      ${showPavilion ? `<a href="#pavilion">02 FLOORPLAN</a>` : ""}
      ${showCta ? `<a href="#cta">03 COMMISSION</a>` : ""}
    </nav>
  </header>

  <main>
    ${
      showHero
        ? `<section class="hero" id="hero">
      ${webglCanvas}
      <div class="hero-fallback" aria-hidden="true"></div>
      <div class="container hero-inner">
        <div class="coord-bar">
          <span>31.2304° N, 121.4737° E · SHANGHAI / ZÜRICH</span>
          <span>SWISS GRID SYSTEM · ELEVATION ±0.000m</span>
        </div>
        <h1 class="display-title js-cjk-reveal">${title}</h1>
        <div class="hero-foot">
          <p class="hero-sub">${subtitle}</p>
          <a href="#${showPavilion ? "pavilion" : "cta"}" class="btn-magnetic js-magnetic">${cta} ↗</a>
        </div>
      </div>
    </section>`
        : ""
    }

    ${
      showSpatial
        ? `<section class="section" id="spatial">
      <div class="container">
        <div class="kicker">01 / SPATIAL DAYLIGHT STUDY</div>
        <h2 class="section-title">混凝土墙面的三时段光影研究</h2>
        <div class="spatial-bar" id="daylight-tabs">
          <button type="button" class="pill-btn is-active" data-time="morning">晨光 08:00</button>
          <button type="button" class="pill-btn" data-time="noon">正午 13:00</button>
          <button type="button" class="pill-btn" data-time="dusk">暮色 17:30</button>
        </div>
        <div class="spatial-box">
          <div class="daylight-canvas" id="daylight-canvas" style="background:linear-gradient(125deg,#F3EFE6 0%,#D8D3C7 60%,#C5BFB2 100%);">
            <span class="kicker" id="sun-angle" style="margin:0;">SOLAR ALTITUDE 24° · EAST SKYLIGHT</span>
            <div style="font-family:var(--font-mono);font-size:12px;color:var(--charcoal);" id="sun-lux">ILLUMINANCE 420 LUX · COLOR TEMP 4300K</div>
          </div>
          <div class="spatial-info">
            <div>
              <h3 id="spatial-title" style="margin:0 0 12px;font-size:22px;">东侧锯齿天窗的低角度斜射</h3>
              <p id="spatial-desc" style="margin:0;color:var(--muted);line-height:1.85;font-size:14px;">
                清晨阳光沿 24° 倾角掠过现浇清水混凝土模板缝，在 9 米挑高展墙上拉出修长的明暗节律，引导观者步入静默状态。
              </p>
            </div>
            <div style="font-family:var(--font-mono);font-size:11px;color:var(--muted);">MATERIAL: ARCHITECTURAL EXPOSED CONCRETE + TRAVERTINE</div>
          </div>
        </div>
      </div>
    </section>`
        : ""
    }

    ${
      showPavilion
        ? `<section class="section" id="pavilion">
      <div class="container">
        <div class="kicker">02 / PAVILION 3-LEVEL FLOORPLAN</div>
        <h2 class="section-title">云岫美术展亭 · 三层交互式平面图</h2>
        <div class="floor-grid">
          <div class="floor-tabs" id="floor-tabs">
            <button type="button" class="floor-tab is-active" data-level="0">
              <div class="floor-tab-lvl">LEVEL B1 · -4.800m</div>
              <div class="floor-tab-name">沉思展厅</div>
            </button>
            <button type="button" class="floor-tab" data-level="1">
              <div class="floor-tab-lvl">LEVEL 1F · ±0.000m</div>
              <div class="floor-tab-name">清水混凝土中庭</div>
            </button>
            <button type="button" class="floor-tab" data-level="2">
              <div class="floor-tab-lvl">LEVEL 2F · +6.400m</div>
              <div class="floor-tab-name">天光阅览长廊</div>
            </button>
          </div>
          <div class="floor-stage">
            <div class="blueprint-box" id="blueprint-box"></div>
            <p id="floor-desc" style="margin:0;color:var(--muted);line-height:1.8;font-size:14px;"></p>
            <div class="floor-metrics" id="floor-metrics"></div>
          </div>
        </div>
      </div>
    </section>`
        : ""
    }

    ${
      showCta
        ? `<section class="section" id="cta">
      <div class="container">
        <div class="cta-grid">
          <div>
            <div class="kicker">03 / NEW COMMISSIONS</div>
            <h2 style="margin:0;font-size:clamp(24px,3.4vw,40px);">期待与您共同推演下一座空间地标</h2>
          </div>
          <button type="button" class="btn-magnetic js-magnetic" id="arch-cta-btn">${cta} ↗</button>
        </div>
        <footer class="footer">
          <span>© ${new Date().getFullYear()} ${brand}</span>
          <span>MOTION STUDIO V2 · ARCHITECTURE STANDALONE</span>
        </footer>
      </div>
    </section>`
        : ""
    }
  </main>

  <script>
    (function () {
      var SPEED = ${speed.toFixed(2)};
      ${config.enableWebGL ? buildInlineWebGLScript("architecture", accent, speed) : ""}

      var daylight = {
        morning: {
          bg: "linear-gradient(125deg,#F3EFE6 0%,#D8D3C7 60%,#C5BFB2 100%)",
          angle: "SOLAR ALTITUDE 24° · EAST SKYLIGHT",
          lux: "ILLUMINANCE 420 LUX · COLOR TEMP 4300K",
          title: "东侧锯齿天窗的低角度斜射",
          desc: "清晨阳光沿 24° 倾角掠过现浇清水混凝土模板缝，在 9 米挑高展墙上拉出修长的明暗节律，引导观者步入静默状态。"
        },
        noon: {
          bg: "linear-gradient(180deg,#F7F5F0 0%,#E5E2DA 55%,#D4D0C7 100%)",
          angle: "SOLAR ALTITUDE 68° · ZENITH DIFFUSER",
          lux: "ILLUMINANCE 780 LUX · COLOR TEMP 5400K",
          title: "正午顶部漫射光的均匀洗墙",
          desc: "高角度阳光经双层磨砂玻璃百叶漫射后垂直倾泻，消解尖锐投影，使建筑本身的几何比例与体块关系成为绝对主角。"
        },
        dusk: {
          bg: "linear-gradient(235deg,#E6D6C3 0%,#C9BEB2 52%,#9D978E 100%)",
          angle: "SOLAR ALTITUDE 11° · WEST COURT",
          lux: "ILLUMINANCE 210 LUX · COLOR TEMP 3100K",
          title: "西侧水院反射的琥珀暮色",
          desc: "落日余晖经入口浅水池漫反射至檐下混凝土顶板，暖色调波纹与冷灰石材形成克制而深沉的诗意对话。"
        }
      };

      document.querySelectorAll("#daylight-tabs .pill-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var k = btn.getAttribute("data-time") || "morning";
          var d = daylight[k];
          if (!d) return;
          document.querySelectorAll("#daylight-tabs .pill-btn").forEach(function (b) { b.classList.remove("is-active"); });
          btn.classList.add("is-active");
          var cv = document.getElementById("daylight-canvas");
          if (cv) cv.style.background = d.bg;
          document.getElementById("sun-angle").textContent = d.angle;
          document.getElementById("sun-lux").textContent = d.lux;
          document.getElementById("spatial-title").textContent = d.title;
          document.getElementById("spatial-desc").textContent = d.desc;
        });
      });

      var floors = [
        {
          desc: "下沉式无柱静音展厅，四周环绕暗藏式声学吸音槽与 4.8 米深光井，适合大型装置与影像艺术呈现。",
          metrics: [["620 m²", "室内净面积"], ["4.8 m", "层高净空"], ["18.0 m", "无柱最大跨度"]],
          svg: '<svg viewBox="0 0 720 320"><rect width="720" height="320" fill="#ECEAE4"/><g stroke="#1A1A18" stroke-opacity="0.18" fill="none"><line x1="0" y1="80" x2="720" y2="80"/><line x1="0" y1="160" x2="720" y2="160"/><line x1="0" y1="240" x2="720" y2="240"/><line x1="180" y1="0" x2="180" y2="320"/><line x1="360" y1="0" x2="360" y2="320"/><line x1="540" y1="0" x2="540" y2="320"/></g><rect x="70" y="46" width="580" height="228" fill="none" stroke="#1A1A18" stroke-width="2.5"/><rect x="110" y="86" width="320" height="148" fill="${accent}" fill-opacity="0.14" stroke="${accent}" stroke-width="1.5"/><rect x="470" y="86" width="140" height="148" fill="none" stroke="#1A1A18" stroke-dasharray="6 4"/><text x="128" y="166" font-size="13" fill="#1A1A18" font-family="monospace">B1 MAIN GALLERY (620m²)</text><text x="488" y="166" font-size="11" fill="#64635D" font-family="monospace">LIGHT WELL</text></svg>'
        },
        {
          desc: "首层以十字轴线贯通城市广场与南侧水院，清水混凝土折板楼梯悬浮于中庭正中，串联上下三层动线。",
          metrics: [["840 m²", "首层开放面积"], ["6.4 m", "中庭挑高"], ["360°", "庭院通透视野"]],
          svg: '<svg viewBox="0 0 720 320"><rect width="720" height="320" fill="#ECEAE4"/><rect x="60" y="40" width="600" height="240" fill="none" stroke="#1A1A18" stroke-width="2.5"/><line x1="60" y1="160" x2="660" y2="160" stroke="${accent}" stroke-dasharray="8 5" stroke-width="1.5"/><rect x="260" y="90" width="200" height="140" fill="${accent}" fill-opacity="0.16" stroke="#1A1A18" stroke-width="1.5"/><line x1="300" y1="110" x2="300" y2="210" stroke="#1A1A18"/><line x1="320" y1="110" x2="320" y2="210" stroke="#1A1A18"/><line x1="340" y1="110" x2="340" y2="210" stroke="#1A1A18"/><text x="280" y="258" font-size="12" fill="#1A1A18" font-family="monospace">1F CONCRETE ATRIUM &amp; STAIR</text></svg>'
        },
        {
          desc: "二层悬挑 9 米的线性阅览长廊，北向连续天窗引入稳定冷光，远眺城市天际线与庭院树冠。",
          metrics: [["410 m²", "长廊面积"], ["9.0 m", "北向悬挑"], ["42 m", "线性观景轴"]],
          svg: '<svg viewBox="0 0 720 320"><rect width="720" height="320" fill="#ECEAE4"/><rect x="50" y="92" width="620" height="136" fill="${accent}" fill-opacity="0.12" stroke="#1A1A18" stroke-width="2.5"/><line x1="50" y1="128" x2="670" y2="128" stroke="${accent}" stroke-width="1.5"/><circle cx="140" cy="176" r="14" fill="none" stroke="#1A1A18"/><circle cx="360" cy="176" r="14" fill="none" stroke="#1A1A18"/><circle cx="580" cy="176" r="14" fill="none" stroke="#1A1A18"/><text x="72" y="116" font-size="12" fill="#1A1A18" font-family="monospace">2F CANTILEVER READING GALLERY (42m SPAN)</text></svg>'
        }
      ];

      function renderFloor(idx) {
        var f = floors[idx] || floors[0];
        var box = document.getElementById("blueprint-box");
        var desc = document.getElementById("floor-desc");
        var met = document.getElementById("floor-metrics");
        if (box) box.innerHTML = f.svg;
        if (desc) desc.textContent = f.desc;
        if (met) {
          met.innerHTML = f.metrics.map(function (m) {
            return '<div class="floor-metric"><div class="floor-metric-val">' + m[0] + '</div><div class="floor-metric-lbl">' + m[1] + '</div></div>';
          }).join("");
        }
      }
      renderFloor(0);

      document.querySelectorAll(".floor-tab").forEach(function (tab) {
        tab.addEventListener("click", function () {
          document.querySelectorAll(".floor-tab").forEach(function (t) { t.classList.remove("is-active"); });
          tab.classList.add("is-active");
          renderFloor(Number(tab.getAttribute("data-level") || 0));
        });
      });

      var archBtn = document.getElementById("arch-cta-btn");
      if (archBtn) {
        archBtn.addEventListener("click", function () { archBtn.textContent = "已收到项目委托意向 ✓"; });
      }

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
                yPercent: 108, opacity: 0, duration: 0.85 / SPEED, stagger: 0.04 / SPEED, ease: "power3.out"
              });
            }
          });
        });
      };
    })();
  </script>
  ${buildDomesticCdnLoader()}
</body>
</html>`;
}

function buildCinematicStandaloneHtml(config: TemplateConfig): string {
  const brand = escapeHtml(config.brandName || "暗房影业 / DARKROOM PICTURES");
  const title = escapeHtml(
    config.heroTitle || "在 35mm 银盐暗影之中，打捞未曾显影的记忆"
  );
  const subtitle = escapeHtml(
    config.heroSubtitle ||
      "独立电影制片与 2.39:1 变形宽银幕影像实验室。第 79 届国际影展主竞赛入围作品《潜影》官方放映档案。"
  );
  const cta = escapeHtml(config.ctaText || "预约 35mm 特别放映");
  const accent = sanitizeColor(config.accentColor, "#E11D48");
  const speed = clampSpeed(config.motionSpeed);
  const showHero = isEnabled(config.enabledSections, "hero");
  const showSynopsis = isEnabled(config.enabledSections, "synopsis");
  const showStoryboard = isEnabled(config.enabledSections, "storyboard");
  const showCredits = isEnabled(config.enabledSections, "credits");
  const showCta = isEnabled(config.enabledSections, "cta");

  const webglCanvas = config.enableWebGL
    ? `<canvas id="ambient-webgl" aria-hidden="true"></canvas>`
    : "";

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${brand} — 35mm 放映档案</title>
  <style>
    :root {
      --bg: #050507;
      --surface: #0C0C10;
      --silver: #E5E2DC;
      --muted: #7A7873;
      --line: rgba(229, 226, 220, 0.14);
      --accent: ${accent};
      --font-sans: "PingFang SC", "HarmonyOS Sans SC", "MiSans", system-ui, sans-serif;
      --font-mono: ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
    }
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0;
      background: var(--bg); color: var(--silver);
      font-family: var(--font-sans);
      -webkit-font-smoothing: antialiased;
      overflow-x: clip;
    }
    a { color: inherit; text-decoration: none; }
    .container { width: min(1240px, 100%); margin: 0 auto; padding: 0 clamp(20px, 4vw, 52px); }

    /* 2.39:1 Letterbox Bars & 35mm Film Grain */
    .letterbox-top, .letterbox-bottom {
      position: fixed; left: 0; right: 0; height: 26px; background: #000; z-index: 50;
      display: flex; align-items: center; justify-content: space-between;
      padding: 0 clamp(16px, 4vw, 48px);
      font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.18em; color: #7A7873;
    }
    .letterbox-top { top: 0; border-bottom: 1px solid rgba(255,255,255,0.08); }
    .letterbox-bottom { bottom: 0; border-top: 1px solid rgba(255,255,255,0.08); }
    .rec-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--accent); display: inline-block; margin-right: 8px; }
    .film-grain {
      position: fixed; inset: 0; z-index: 45; pointer-events: none; opacity: 0.055;
      background-image: radial-gradient(rgba(255,255,255,0.7) 1px, transparent 0);
      background-size: 3px 3px;
    }

    .hero { position: relative; min-height: 100svh; display: flex; align-items: center; padding: 96px 0; overflow: hidden; }
    #ambient-webgl, .hero-fallback { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
    .hero-fallback {
      background: radial-gradient(ellipse at 50% 48%, color-mix(in srgb, var(--accent) 20%, transparent), transparent 54%),
                  #050507;
      z-index: 0;
    }
    #ambient-webgl { z-index: 1; }
    .hero-inner { position: relative; z-index: 2; text-align: center; }
    .slate-meta { font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.28em; color: var(--muted); margin-bottom: 24px; }
    .display-title {
      margin: 0 auto; font-size: clamp(34px, 6vw, 80px); line-height: 1.14;
      letter-spacing: 0.04em; font-weight: 600; max-width: 16ch;
    }
    .cjk-mask { display: inline-block; overflow: hidden; vertical-align: bottom; }
    .cjk-word { display: inline-block; will-change: transform, opacity; }
    .hero-sub { margin: 28px auto 38px; max-width: 50ch; font-size: 15px; line-height: 1.9; color: #A6A39D; }
    .btn-magnetic {
      display: inline-flex; align-items: center; gap: 10px;
      padding: 14px 32px; border: 1px solid var(--silver); background: transparent; color: var(--silver);
      font-size: 13px; letter-spacing: 0.16em; cursor: pointer; will-change: transform;
      transition: background 0.25s ease, border-color 0.25s ease, color 0.25s ease;
    }
    .btn-magnetic:hover { background: var(--accent); border-color: var(--accent); color: #fff; }

    .section { padding: clamp(76px, 10vw, 132px) 0; border-top: 1px solid var(--line); }
    .kicker { font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.24em; color: var(--accent); margin-bottom: 18px; }
    .synopsis-text {
      margin: 0; font-size: clamp(24px, 3.6vw, 44px); line-height: 1.55; max-width: 28ch; color: var(--silver);
    }
    .scrub-seg { opacity: 0.2; transition: opacity 0.2s linear; }

    /* 3-Act Storyboard Reel */
    .act-tabs { display: flex; gap: 10px; flex-wrap: wrap; margin: 24px 0; }
    .act-btn {
      padding: 10px 18px; border: 1px solid var(--line); background: var(--surface);
      color: var(--muted); font-family: var(--font-mono); font-size: 12px; letter-spacing: 0.12em; cursor: pointer;
    }
    .act-btn.is-active { border-color: var(--accent); color: #fff; background: rgba(255,255,255,0.06); }
    .scope-frame {
      width: 100%; aspect-ratio: 2.39 / 1; background: #000; border: 1px solid var(--line);
      overflow: hidden; position: relative;
    }
    .scope-frame svg { width: 100%; height: 100%; display: block; }
    .reel-meta {
      margin-top: 20px; display: grid; grid-template-columns: 1fr 2fr; gap: 24px;
      border-top: 1px solid var(--line); padding-top: 20px;
    }
    @media (max-width: 767px) { .reel-meta { grid-template-columns: 1fr; } }
    .tc-readout { font-family: var(--font-mono); font-size: 12px; color: var(--accent); line-height: 1.9; }

    /* Credits */
    .credits-head { display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 16px; margin-bottom: 28px; }
    .credit-filters { display: flex; gap: 8px; flex-wrap: wrap; }
    .credit-filter {
      padding: 7px 14px; border: 1px solid var(--line); background: transparent;
      color: var(--muted); font-size: 12px; cursor: pointer;
    }
    .credit-filter.is-active { border-color: var(--silver); color: var(--silver); }
    .credits-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 1px; background: var(--line); border: 1px solid var(--line); }
    @media (max-width: 680px) { .credits-grid { grid-template-columns: 1fr; } }
    .credit-cell { background: var(--bg); padding: 20px 24px; display: flex; justify-content: space-between; align-items: baseline; gap: 16px; }
    .credit-role { font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.14em; color: var(--muted); }
    .credit-name { font-size: 17px; color: var(--silver); }

    .cta-box { text-align: center; padding: 36px 0 20px; }
    .footer {
      margin-top: 64px; padding: 20px 0 40px; border-top: 1px solid var(--line);
      display: flex; justify-content: space-between; flex-wrap: wrap; gap: 12px;
      font-family: var(--font-mono); font-size: 11px; color: var(--muted);
    }
  </style>
</head>
<body>
  <div class="letterbox-top">
    <span><span class="rec-dot"></span>${brand}</span>
    <span>2.39:1 ANAMORPHIC · 35MM KODAK 5219</span>
  </div>
  <div class="letterbox-bottom">
    <span id="live-tc">TC 00:01:24:12</span>
    <span>24 FPS · DOLBY ATMOS</span>
  </div>
  <div class="film-grain" aria-hidden="true"></div>

  <main>
    ${
      showHero
        ? `<section class="hero" id="hero">
      ${webglCanvas}
      <div class="hero-fallback" aria-hidden="true"></div>
      <div class="container hero-inner">
        <div class="slate-meta">OFFICIAL SELECTION · REEL 01 OF 03</div>
        <h1 class="display-title js-cjk-reveal">${title}</h1>
        <p class="hero-sub">${subtitle}</p>
        <a href="#${showStoryboard ? "storyboard" : "cta"}" class="btn-magnetic js-magnetic">${cta} ↗</a>
      </div>
    </section>`
        : ""
    }

    ${
      showSynopsis
        ? `<section class="section" id="synopsis">
      <div class="container">
        <div class="kicker">01 / DIRECTOR'S SYNOPSIS</div>
        <p class="synopsis-text js-scrub-text">
          在胶片尚未浸入显影液之前，所有光影都以潜影形态沉睡。我们用三卷 35mm 负片，记录一座海滨旧暗房里被遗忘的二十四小时。
        </p>
      </div>
    </section>`
        : ""
    }

    ${
      showStoryboard
        ? `<section class="section" id="storyboard">
      <div class="container">
        <div class="kicker">02 / 3-ACT STORYBOARD REEL</div>
        <h2 style="margin:0;font-size:clamp(26px,3.6vw,44px);">三幕宽银幕分镜放映卷</h2>
        <div class="act-tabs" id="act-tabs">
          <button type="button" class="act-btn is-active" data-act="0">ACT I · 潜影</button>
          <button type="button" class="act-btn" data-act="1">ACT II · 显影</button>
          <button type="button" class="act-btn" data-act="2">ACT III · 定影</button>
        </div>
        <div class="scope-frame" id="scope-frame"></div>
        <div class="reel-meta">
          <div class="tc-readout" id="act-tc"></div>
          <div>
            <h3 id="act-title" style="margin:0 0 8px;font-size:20px;"></h3>
            <p id="act-desc" style="margin:0;color:#A6A39D;line-height:1.85;font-size:14px;"></p>
          </div>
        </div>
      </div>
    </section>`
        : ""
    }

    ${
      showCredits
        ? `<section class="section" id="credits">
      <div class="container">
        <div class="credits-head">
          <div>
            <div class="kicker">03 / CAST &amp; CREW</div>
            <h2 style="margin:0;font-size:clamp(26px,3.6vw,42px);">主创与技术演职员表</h2>
          </div>
          <div class="credit-filters" id="credit-filters">
            <button type="button" class="credit-filter is-active" data-dept="all">全部主创</button>
            <button type="button" class="credit-filter" data-dept="directing">导演与摄影</button>
            <button type="button" class="credit-filter" data-dept="craft">声音与美术</button>
          </div>
        </div>
        <div class="credits-grid" id="credits-grid"></div>
      </div>
    </section>`
        : ""
    }

    ${
      showCta
        ? `<section class="section" id="cta">
      <div class="container">
        <div class="cta-box">
          <div class="kicker">04 / FESTIVAL SCREENING</div>
          <h2 style="margin:0 0 28px;font-size:clamp(28px,4vw,48px);">灯光渐暗，胶片机即将启动</h2>
          <button type="button" class="btn-magnetic js-magnetic" id="cine-cta-btn">${cta} ↗</button>
        </div>
        <footer class="footer">
          <span>© ${new Date().getFullYear()} ${brand}</span>
          <span>MOTION STUDIO V2 · CINEMATIC STANDALONE</span>
        </footer>
      </div>
    </section>`
        : ""
    }
  </main>

  <script>
    (function () {
      var SPEED = ${speed.toFixed(2)};
      ${config.enableWebGL ? buildInlineWebGLScript("cinematic", accent, speed) : ""}

      var acts = [
        {
          tc: "TC 00:08:14:06\\nLENS: 40MM ANAMORPHIC T1.4\\nSTOCK: KODAK VISION3 500T",
          title: "第一幕 · 潜影 — 潮汐退去后的暗房窗",
          desc: "缓慢推镜穿过未开灯的海岸长廊，仅有远处灯塔每七秒一次的冷光掠过墙面湿润的相纸。",
          svg: '<svg viewBox="0 0 956 400"><rect width="956" height="400" fill="#07070A"/><radialGradient id="c1" cx="72%" cy="46%" r="55%"><stop offset="0%" stop-color="${accent}" stop-opacity="0.45"/><stop offset="100%" stop-color="#050507" stop-opacity="0"/></radialGradient><rect width="956" height="400" fill="url(#c1)"/><line x1="0" y1="200" x2="956" y2="200" stroke="${accent}" stroke-opacity="0.38" stroke-width="1"/><rect x="330" y="96" width="296" height="208" fill="none" stroke="rgba(229,226,220,0.34)" stroke-width="1.2"/><text x="48" y="360" fill="rgba(229,226,220,0.55)" font-family="monospace" font-size="12">SCENE 04 / EXT. COASTAL DARKROOM - NIGHT</text></svg>'
        },
        {
          tc: "TC 00:42:51:19\\nLENS: 75MM ANAMORPHIC T1.8\\nSTOCK: KODAK DOUBLE-X 5222",
          title: "第二幕 · 显影 — 红灯下的银盐浮现",
          desc: "固定机位凝视显影盘，暗红安全灯映照出失联十年的面孔轮廓，环境声仅余水滴与胶片齿孔摩擦。",
          svg: '<svg viewBox="0 0 956 400"><rect width="956" height="400" fill="#080406"/><circle cx="478" cy="200" r="138" fill="${accent}" fill-opacity="0.22"/><circle cx="478" cy="200" r="88" fill="none" stroke="rgba(229,226,220,0.5)" stroke-width="1.5"/><line x1="220" y1="200" x2="736" y2="200" stroke="rgba(229,226,220,0.22)"/><text x="48" y="360" fill="rgba(229,226,220,0.55)" font-family="monospace" font-size="12">SCENE 19 / INT. SAFELIGHT TRAY - CONTINUOUS</text></svg>'
        },
        {
          tc: "TC 01:28:03:02\\nLENS: 28MM ANAMORPHIC T2.0\\nSTOCK: KODAK VISION3 250D",
          title: "第三幕 · 定影 — 破晓海面的长镜头",
          desc: "长达四分钟的水平横摇镜头，黎明灰蓝海面与暗房开门瞬间的强白光融为一体，全片归于静默。",
          svg: '<svg viewBox="0 0 956 400"><rect width="956" height="400" fill="#07090D"/><rect x="0" y="218" width="956" height="182" fill="#10131B"/><line x1="0" y1="218" x2="956" y2="218" stroke="#E5E2DC" stroke-opacity="0.65" stroke-width="1.5"/><ellipse cx="478" cy="218" rx="220" ry="18" fill="${accent}" fill-opacity="0.34"/><text x="48" y="360" fill="rgba(229,226,220,0.55)" font-family="monospace" font-size="12">SCENE 42 / EXT. BREAKWATER - DAWN</text></svg>'
        }
      ];

      function renderAct(idx) {
        var a = acts[idx] || acts[0];
        var sf = document.getElementById("scope-frame");
        var tc = document.getElementById("act-tc");
        var t = document.getElementById("act-title");
        var d = document.getElementById("act-desc");
        var liveTc = document.getElementById("live-tc");
        if (sf) sf.innerHTML = a.svg;
        if (tc) tc.innerHTML = a.tc.replace(/\\n/g, "<br/>");
        if (t) t.textContent = a.title;
        if (d) d.textContent = a.desc;
        if (liveTc) liveTc.textContent = a.tc.split("\\n")[0];
      }
      renderAct(0);

      document.querySelectorAll("#act-tabs .act-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          document.querySelectorAll("#act-tabs .act-btn").forEach(function (b) { b.classList.remove("is-active"); });
          btn.classList.add("is-active");
          renderAct(Number(btn.getAttribute("data-act") || 0));
        });
      });

      var credits = [
        { role: "DIRECTOR / 导演", name: "林予深", dept: "directing" },
        { role: "CINEMATOGRAPHY / 摄影指导", name: "陆沉舟", dept: "directing" },
        { role: "EDITOR / 剪辑指导", name: "周闻清", dept: "directing" },
        { role: "SOUND DESIGN / 声音指导", name: "许知微", dept: "craft" },
        { role: "PRODUCTION DESIGN / 美术指导", name: "宋南星", dept: "craft" },
        { role: "35MM COLORIST / 胶片调色", name: "暗房光学印片室", dept: "craft" }
      ];

      function renderCredits(dept) {
        var grid = document.getElementById("credits-grid");
        if (!grid) return;
        var list = dept === "all" ? credits : credits.filter(function (c) { return c.dept === dept; });
        grid.innerHTML = list.map(function (c) {
          return '<div class="credit-cell"><span class="credit-role">' + c.role + '</span><span class="credit-name">' + c.name + '</span></div>';
        }).join("");
      }
      renderCredits("all");

      document.querySelectorAll("#credit-filters .credit-filter").forEach(function (btn) {
        btn.addEventListener("click", function () {
          document.querySelectorAll("#credit-filters .credit-filter").forEach(function (b) { b.classList.remove("is-active"); });
          btn.classList.add("is-active");
          renderCredits(btn.getAttribute("data-dept") || "all");
        });
      });

      var cineBtn = document.getElementById("cine-cta-btn");
      if (cineBtn) {
        cineBtn.addEventListener("click", function () { cineBtn.textContent = "已锁定 35mm 放映厅座席 ✓"; });
      }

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
          var lenis = new window.Lenis({ lerp: 0.08, smoothWheel: true });
          if (hasGsap && hasST) {
            lenis.on("scroll", window.ScrollTrigger.update);
            window.gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
            window.gsap.ticker.lagSmoothing(0);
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
                yPercent: 110, opacity: 0, duration: 0.9 / SPEED, stagger: 0.045 / SPEED, ease: "power3.out"
              });
            }
          });
          document.querySelectorAll(".js-scrub-text").forEach(function (el) {
            var parts = segmentChinese((el.textContent || "").trim());
            el.innerHTML = parts.map(function (p) {
              return '<span class="scrub-seg">' + p.replace(/</g, "&lt;") + '</span>';
            }).join("");
            var segs = el.querySelectorAll(".scrub-seg");
            if (hasGsap && hasST && !reduced) {
              window.gsap.to(segs, {
                opacity: 1, stagger: 0.04, ease: "none",
                scrollTrigger: { trigger: el, start: "top 82%", end: "bottom 42%", scrub: true }
              });
            } else {
              segs.forEach(function (s) { s.style.opacity = "1"; });
            }
          });
        });
      };
    })();
  </script>
  ${buildDomesticCdnLoader()}
</body>
</html>`;
}

function buildFashionStandaloneHtml(config: TemplateConfig): string {
  const brand = escapeHtml(config.brandName || "素序高定 / SUXU ATELIER");
  const title = escapeHtml(
    config.heroTitle || "以刀锋剪裁与纯白留白，重塑当代高定廓形"
  );
  const subtitle = escapeHtml(
    config.heroSubtitle ||
      "创立于上海与巴黎的独立高级定制时装屋。在极简建筑比例与重磅桑蚕丝之间，探索克制而极具张力的身体雕塑语言。"
  );
  const cta = escapeHtml(config.ctaText || "预约私享高定沙龙");
  const accent = sanitizeColor(config.accentColor, "#991B1B");
  const speed = clampSpeed(config.motionSpeed);
  const showHero = isEnabled(config.enabledSections, "hero");
  const showCollection = isEnabled(config.enabledSections, "collection");
  const showAtelier = isEnabled(config.enabledSections, "atelier");
  const showCta = isEnabled(config.enabledSections, "cta");

  const webglCanvas = config.enableWebGL
    ? `<canvas id="ambient-webgl" aria-hidden="true"></canvas>`
    : "";

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${brand} — 高级定制时装档案</title>
  <style>
    :root {
      --bg: #FFFFFF;
      --surface: #F7F6F4;
      --ink: #0A0A0A;
      --muted: #6B6B6B;
      --line: rgba(10, 10, 10, 0.12);
      --accent: ${accent};
      --font-serif: "Songti SC", "Noto Serif SC", "STSong", "SimSun", Georgia, serif;
      --font-sans: "PingFang SC", "HarmonyOS Sans SC", "MiSans", system-ui, sans-serif;
      --font-mono: ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
    }
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0;
      background: var(--bg); color: var(--ink);
      font-family: var(--font-sans);
      -webkit-font-smoothing: antialiased;
      overflow-x: clip;
    }
    a { color: inherit; text-decoration: none; }
    .container { width: min(1320px, 100%); margin: 0 auto; padding: 0 clamp(20px, 4vw, 56px); }

    .topbar {
      position: fixed; top: 0; left: 0; right: 0; z-index: 40;
      display: flex; justify-content: space-between; align-items: center;
      padding: 18px clamp(20px, 4vw, 56px);
      background: rgba(255, 255, 255, 0.88);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--line);
    }
    .brand {
      font-family: var(--font-serif); font-size: 16px; font-weight: 700;
      letter-spacing: 0.2em; display: inline-flex; align-items: center; gap: 10px;
    }
    .brand-mark { width: 8px; height: 8px; background: var(--accent); display: inline-block; }
    .nav { display: flex; gap: 28px; font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.16em; color: var(--muted); }
    .nav a:hover { color: var(--ink); }
    @media (max-width: 767px) { .nav { display: none; } }

    /* Hero */
    .hero {
      position: relative; min-height: 100svh; display: flex; align-items: stretch;
      padding: 112px 0 64px; overflow: hidden;
    }
    #ambient-webgl, .hero-fallback { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
    .hero-fallback {
      background: radial-gradient(circle at 78% 24%, color-mix(in srgb, var(--accent) 8%, transparent), transparent 48%), #FFFFFF;
      z-index: 0;
    }
    #ambient-webgl { z-index: 1; }
    .hero-inner {
      position: relative; z-index: 2;
      display: flex; flex-direction: column; justify-content: space-between; gap: 40px;
    }
    .issue-bar {
      display: flex; justify-content: space-between; flex-wrap: wrap; gap: 12px;
      font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.18em; color: var(--muted);
      border-bottom: 1px solid var(--line); padding-bottom: 14px;
    }
    .issue-tag { color: var(--accent); }
    .display-title {
      margin: 0; font-family: var(--font-serif); font-weight: 500;
      font-size: clamp(38px, 6.4vw, 88px); line-height: 1.12; letter-spacing: -0.02em; max-width: 15ch;
    }
    .cjk-mask { display: inline-block; overflow: hidden; vertical-align: bottom; }
    .cjk-word { display: inline-block; will-change: transform, opacity; }
    .hero-foot {
      display: grid; grid-template-columns: 1fr auto; gap: 28px; align-items: end;
      border-top: 1px solid var(--line); padding-top: 28px;
    }
    @media (max-width: 767px) { .hero-foot { grid-template-columns: 1fr; } }
    .hero-sub { margin: 0; max-width: 52ch; font-size: 15px; line-height: 1.9; color: #3A3A3A; }
    .btn-magnetic {
      display: inline-flex; align-items: center; gap: 12px;
      padding: 15px 32px; border: 1px solid var(--ink); background: var(--ink); color: #FFFFFF;
      font-size: 12px; letter-spacing: 0.2em; font-weight: 600; cursor: pointer; will-change: transform;
      transition: background 0.25s ease, border-color 0.25s ease;
    }
    .btn-magnetic:hover { background: var(--accent); border-color: var(--accent); }

    .section { padding: clamp(76px, 10vw, 132px) 0; border-top: 1px solid var(--line); }
    .kicker { font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.22em; color: var(--accent); margin-bottom: 14px; }
    .section-title { margin: 0; font-family: var(--font-serif); font-size: clamp(28px, 4vw, 48px); font-weight: 500; }

    /* 3-Season Lookbook */
    .collection-head {
      display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 20px;
      margin-bottom: 36px;
    }
    .season-tabs { display: flex; gap: 8px; flex-wrap: wrap; }
    .season-tab {
      padding: 10px 20px; border: 1px solid var(--line); background: #FFFFFF; color: var(--muted);
      font-size: 12px; letter-spacing: 0.14em; cursor: pointer; transition: all 0.2s ease;
    }
    .season-tab.is-active { background: var(--ink); color: #FFFFFF; border-color: var(--ink); }
    .season-brief {
      margin: 0 0 32px; padding: 18px 24px; border-left: 2px solid var(--accent); background: var(--surface);
      font-size: 14px; line-height: 1.8; color: #3A3A3A;
    }
    .look-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 28px; }
    @media (max-width: 900px) { .look-grid { grid-template-columns: 1fr; } }
    .look-card { cursor: pointer; border: 1px solid var(--line); background: #FFFFFF; transition: border-color 0.25s ease; }
    .look-card:hover { border-color: var(--ink); }
    .look-plate { aspect-ratio: 3 / 4; overflow: hidden; background: var(--surface); border-bottom: 1px solid var(--line); }
    .look-plate svg { width: 100%; height: 100%; display: block; transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1); }
    .look-card:hover .look-plate svg { transform: scale(1.035); }
    .look-meta { padding: 20px 22px; }
    .look-no { font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.18em; color: var(--accent); }
    .look-name { margin: 8px 0 6px; font-family: var(--font-serif); font-size: 20px; font-weight: 500; }
    .look-fabric { margin: 0; font-size: 12px; color: var(--muted); line-height: 1.7; }

    /* Atelier */
    .atelier-grid { display: grid; grid-template-columns: 320px 1fr; border: 1px solid var(--line); margin-top: 32px; }
    @media (max-width: 860px) { .atelier-grid { grid-template-columns: 1fr; } }
    .atelier-tabs { display: flex; flex-direction: column; border-right: 1px solid var(--line); }
    @media (max-width: 860px) { .atelier-tabs { border-right: 0; border-bottom: 1px solid var(--line); } }
    .atelier-tab {
      text-align: left; padding: 24px; border: 0; border-bottom: 1px solid var(--line);
      background: #FFFFFF; cursor: pointer; font-family: inherit; color: var(--ink);
    }
    .atelier-tab:last-child { border-bottom: 0; }
    .atelier-tab.is-active { background: var(--ink); color: #FFFFFF; }
    .atelier-tab-idx { font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.16em; color: var(--accent); }
    .atelier-tab.is-active .atelier-tab-idx { color: #FCA5A5; }
    .atelier-tab-name { margin-top: 8px; font-family: var(--font-serif); font-size: 20px; }
    .atelier-stage { padding: 36px; display: flex; flex-direction: column; justify-content: space-between; gap: 28px; background: var(--surface); }
    .atelier-metrics { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; border-top: 1px solid var(--line); padding-top: 20px; }
    @media (max-width: 600px) { .atelier-metrics { grid-template-columns: 1fr; } }
    .metric-val { font-family: var(--font-mono); font-size: 20px; font-weight: 600; }
    .metric-lbl { font-size: 12px; color: var(--muted); margin-top: 4px; }

    /* CTA */
    .cta-box {
      border: 1px solid var(--ink); padding: clamp(40px, 6vw, 76px);
      display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 28px;
      background: var(--ink); color: #FFFFFF;
    }
    .cta-box .btn-magnetic { background: #FFFFFF; color: var(--ink); border-color: #FFFFFF; }
    .cta-box .btn-magnetic:hover { background: var(--accent); border-color: var(--accent); color: #FFFFFF; }
    .footer {
      margin-top: 48px; padding-top: 20px; border-top: 1px solid var(--line);
      display: flex; justify-content: space-between; flex-wrap: wrap; gap: 12px;
      font-family: var(--font-mono); font-size: 11px; color: var(--muted);
    }

    /* Lookbook Lightbox */
    .modal-backdrop {
      position: fixed; inset: 0; z-index: 60; background: rgba(10, 10, 10, 0.72);
      display: none; align-items: center; justify-content: center; padding: 24px;
    }
    .modal-backdrop.is-open { display: flex; }
    .modal-card {
      width: min(860px, 100%); background: #FFFFFF; border: 1px solid var(--ink);
      display: grid; grid-template-columns: 1fr 1fr; max-height: 90vh; overflow-y: auto;
    }
    @media (max-width: 720px) { .modal-card { grid-template-columns: 1fr; } }
    .modal-visual { background: var(--surface); border-right: 1px solid var(--line); }
    @media (max-width: 720px) { .modal-visual { border-right: 0; border-bottom: 1px solid var(--line); } }
    .modal-visual svg { width: 100%; height: 100%; display: block; }
    .modal-body { padding: 32px; display: flex; flex-direction: column; justify-content: space-between; gap: 20px; }
    .modal-close {
      align-self: flex-end; border: 1px solid var(--line); background: transparent;
      padding: 6px 14px; font-family: var(--font-mono); font-size: 11px; cursor: pointer;
    }
  </style>
</head>
<body>
  <header class="topbar">
    <a href="#hero" class="brand"><span class="brand-mark"></span>${brand}</a>
    <nav class="nav">
      ${showCollection ? `<a href="#collection">01 LOOKBOOK</a>` : ""}
      ${showAtelier ? `<a href="#atelier">02 ATELIER</a>` : ""}
      ${showCta ? `<a href="#cta">03 SALON</a>` : ""}
    </nav>
  </header>

  <main>
    ${
      showHero
        ? `<section class="hero" id="hero">
      ${webglCanvas}
      <div class="hero-fallback" aria-hidden="true"></div>
      <div class="container hero-inner">
        <div class="issue-bar">
          <span>HAUTE COUTURE · SHANGHAI / PARIS</span>
          <span class="issue-tag">ARCHIVE NO. 26 · PURE GALLERY EDITION</span>
        </div>
        <h1 class="display-title js-cjk-reveal">${title}</h1>
        <div class="hero-foot">
          <p class="hero-sub">${subtitle}</p>
          <a href="#${showCollection ? "collection" : "cta"}" class="btn-magnetic js-magnetic">${cta} ↗</a>
        </div>
      </div>
    </section>`
        : ""
    }

    ${
      showCollection
        ? `<section class="section" id="collection">
      <div class="container">
        <div class="collection-head">
          <div>
            <div class="kicker">01 / 3-SEASON COUTURE LOOKBOOK</div>
            <h2 class="section-title">三季高级定制造型档案</h2>
          </div>
          <div class="season-tabs" id="season-tabs">
            <button type="button" class="season-tab is-active" data-season="0">2026 春夏 · 素丝</button>
            <button type="button" class="season-tab" data-season="1">2026 秋冬 · 曜黑</button>
            <button type="button" class="season-tab" data-season="2">高定胶囊 · 绯红</button>
          </div>
        </div>
        <p class="season-brief" id="season-brief"></p>
        <div class="look-grid" id="look-grid"></div>
      </div>
    </section>`
        : ""
    }

    ${
      showAtelier
        ? `<section class="section" id="atelier">
      <div class="container">
        <div class="kicker">02 / ATELIER SAVOIR-FAIRE</div>
        <h2 class="section-title">高定工坊手艺与立体剪裁</h2>
        <div class="atelier-grid">
          <div class="atelier-tabs" id="atelier-tabs">
            <button type="button" class="atelier-tab is-active" data-craft="0">
              <div class="atelier-tab-idx">CRAFT 01</div>
              <div class="atelier-tab-name">无省道建筑立体剪裁</div>
            </button>
            <button type="button" class="atelier-tab" data-craft="1">
              <div class="atelier-tab-idx">CRAFT 02</div>
              <div class="atelier-tab-name">重磅桑蚕丝手推微褶</div>
            </button>
            <button type="button" class="atelier-tab" data-craft="2">
              <div class="atelier-tab-idx">CRAFT 03</div>
              <div class="atelier-tab-name">暗纹绯红丝线手工钉珠</div>
            </button>
          </div>
          <div class="atelier-stage">
            <div>
              <div class="kicker" id="craft-kicker" style="margin-bottom:10px;"></div>
              <h3 id="craft-title" style="margin:0 0 14px;font-family:var(--font-serif);font-size:26px;font-weight:500;"></h3>
              <p id="craft-desc" style="margin:0;color:#3A3A3A;line-height:1.9;font-size:14px;"></p>
            </div>
            <div class="atelier-metrics" id="craft-metrics"></div>
          </div>
        </div>
      </div>
    </section>`
        : ""
    }

    ${
      showCta
        ? `<section class="section" id="cta">
      <div class="container">
        <div class="cta-box">
          <div>
            <div class="kicker" style="color:#FCA5A5;">03 / PRIVATE SALON APPOINTMENT</div>
            <h2 style="margin:0;font-family:var(--font-serif);font-size:clamp(26px,3.6vw,42px);font-weight:500;">一对一高定量体与面料甄选</h2>
          </div>
          <button type="button" class="btn-magnetic js-magnetic" id="fashion-cta-btn">${cta} ↗</button>
        </div>
        <footer class="footer">
          <span>© ${new Date().getFullYear()} ${brand}</span>
          <span>MOTION STUDIO V2 · FASHION STANDALONE</span>
        </footer>
      </div>
    </section>`
        : ""
    }
  </main>

  <div class="modal-backdrop" id="look-modal" role="dialog" aria-modal="true" aria-hidden="true">
    <div class="modal-card">
      <div class="modal-visual" id="modal-visual"></div>
      <div class="modal-body">
        <button type="button" class="modal-close" id="modal-close">CLOSE · ESC</button>
        <div>
          <div class="look-no" id="modal-no"></div>
          <h3 id="modal-title" style="margin:10px 0 14px;font-family:var(--font-serif);font-size:28px;font-weight:500;"></h3>
          <p id="modal-desc" style="margin:0 0 18px;font-size:14px;line-height:1.85;color:#3A3A3A;"></p>
          <div id="modal-specs" style="font-family:var(--font-mono);font-size:11px;line-height:2;color:var(--muted);border-top:1px solid var(--line);padding-top:14px;"></div>
        </div>
      </div>
    </div>
  </div>

  <script>
    (function () {
      var SPEED = ${speed.toFixed(2)};
      ${config.enableWebGL ? buildInlineWebGLScript("fashion", accent, speed) : ""}

      var seasons = [
        {
          brief: "SS26「素丝」系列以未漂染重磅桑蚕丝与极简建筑肩线为核心，在纯白画廊光线下呈现近乎失重的雕塑垂坠感。",
          looks: [
            {
              no: "SS26 · LOOK 01",
              name: "斜裁象牙白桑蚕丝长袍",
              fabric: "40 姆米双宫真丝 · 68 工时手工卷边",
              desc: "整幅真丝未经横向拼接，仅凭 45° 斜裁张力贴合肩颈曲线，行走间呈现水波般克制光泽。",
              specs: "ORIGIN: HANGZHOU SILK LOOM / ATELIER HOURS: 68H / EDITION: 08 PCS",
              svg: '<svg viewBox="0 0 420 560"><rect width="420" height="560" fill="#F8F7F5"/><path d="M165 92 L255 92 L288 492 L132 492 Z" fill="#FFFFFF" stroke="#0A0A0A" stroke-width="1.2"/><line x1="210" y1="92" x2="210" y2="492" stroke="#0A0A0A" stroke-opacity="0.22"/><line x1="165" y1="160" x2="275" y2="340" stroke="${accent}" stroke-width="1.4"/><text x="28" y="42" font-family="monospace" font-size="11" fill="#6B6B6B">LOOK 01 / BIAS SILK</text></svg>'
            },
            {
              no: "SS26 · LOOK 07",
              name: "雕塑感立领精纺羊毛大衣",
              fabric: "Super 180s 澳毛 · 隐形牛角暗扣",
              desc: "以建筑悬挑概念重塑肩部结构，内衬采用手工锁边素绸，保持锋利轮廓与轻盈体感。",
              specs: "ORIGIN: BIELLA WOOL MILL / ATELIER HOURS: 92H / EDITION: 05 PCS",
              svg: '<svg viewBox="0 0 420 560"><rect width="420" height="560" fill="#F4F3F0"/><polygon points="140,108 280,108 310,486 110,486" fill="#0A0A0A"/><rect x="198" y="108" width="24" height="378" fill="#FFFFFF" fill-opacity="0.1"/><line x1="140" y1="196" x2="280" y2="196" stroke="${accent}" stroke-width="2"/><text x="28" y="42" font-family="monospace" font-size="11" fill="#6B6B6B">LOOK 07 / ARCHITECTURAL COAT</text></svg>'
            },
            {
              no: "SS26 · LOOK 14",
              name: "单褶几何阔腿礼服套装",
              fabric: "真丝羊毛混纺 · 手工马尾衬",
              desc: "修长单褶自腰际垂直延伸至地面，极度克制的正负空间比例勾勒利落步态。",
              specs: "ORIGIN: PARIS ATELIER / ATELIER HOURS: 74H / EDITION: 10 PCS",
              svg: '<svg viewBox="0 0 420 560"><rect width="420" height="560" fill="#FAF9F7"/><rect x="150" y="104" width="120" height="165" fill="none" stroke="#0A0A0A" stroke-width="1.4"/><rect x="136" y="274" width="66" height="218" fill="#0A0A0A"/><rect x="218" y="274" width="66" height="218" fill="#0A0A0A"/><circle cx="210" cy="186" r="24" fill="${accent}" fill-opacity="0.85"/><text x="28" y="42" font-family="monospace" font-size="11" fill="#6B6B6B">LOOK 14 / MONOLITH SUIT</text></svg>'
            }
          ]
        },
        {
          brief: "AW26「曜黑」系列向墨黑光影致敬，通过哑光羊绒、漆面真丝与暗绯红内衬构筑高反差冬日廓形。",
          looks: [
            {
              no: "AW26 · LOOK 02",
              name: "双面羊绒茧形斗篷大衣",
              fabric: "100% 内蒙古阿拉善白羊绒 · 全手工暗缝",
              desc: "零明线工艺将两层羊绒无缝贴合，下摆暗藏绯红真丝滚边，仅在转身瞬间隐约闪现。",
              specs: "ORIGIN: ALXA CASHMERE / ATELIER HOURS: 110H / EDITION: 06 PCS",
              svg: '<svg viewBox="0 0 420 560"><rect width="420" height="560" fill="#111111"/><path d="M120 120 Q210 76 300 120 L330 480 L90 480 Z" fill="#050505" stroke="rgba(255,255,255,0.28)"/><line x1="210" y1="100" x2="210" y2="480" stroke="${accent}" stroke-width="2"/><text x="28" y="42" font-family="monospace" font-size="11" fill="#A3A3A3">LOOK 02 / OBSIDIAN CAPE</text></svg>'
            },
            {
              no: "AW26 · LOOK 09",
              name: "高领结构针织与塔夫绸半裙",
              fabric: "精纺美利奴 + 法国挺括塔夫绸",
              desc: "上半身极致贴合的针织肌理与下半身雕塑感几何裙摆形成戏剧化体积对比。",
              specs: "ORIGIN: LYON TAFFETA / ATELIER HOURS: 64H / EDITION: 12 PCS",
              svg: '<svg viewBox="0 0 420 560"><rect width="420" height="560" fill="#18181B"/><rect x="165" y="100" width="90" height="150" fill="#09090B" stroke="rgba(255,255,255,0.3)"/><polygon points="165,255 255,255 322,486 98,486" fill="#27272A" stroke="rgba(255,255,255,0.35)"/><line x1="98" y1="486" x2="322" y2="486" stroke="${accent}" stroke-width="3"/><text x="28" y="42" font-family="monospace" font-size="11" fill="#A3A3A3">LOOK 09 / TAFFETA VOLUME</text></svg>'
            },
            {
              no: "AW26 · LOOK 18",
              name: "曜石黑缎面驳领吸烟装",
              fabric: "重磅真丝公爵缎 · 手工纳驳头",
              desc: "以精密男装工艺重新定义女性晚装礼服，锋利枪驳领在微光下折射克制银芒。",
              specs: "ORIGIN: SHANGHAI ATELIER / ATELIER HOURS: 86H / EDITION: 08 PCS",
              svg: '<svg viewBox="0 0 420 560"><rect width="420" height="560" fill="#0E0E10"/><polygon points="145,108 210,235 275,108 290,486 130,486" fill="#1F1F23" stroke="rgba(255,255,255,0.28)"/><polygon points="175,108 210,235 245,108" fill="#FFFFFF"/><circle cx="210" cy="276" r="6" fill="${accent}"/><text x="28" y="42" font-family="monospace" font-size="11" fill="#A3A3A3">LOOK 18 / LE SMOKING</text></svg>'
            }
          ]
        },
        {
          brief: "COUTURE CAPSULE「绯红」限量高定胶囊系列，全系列仅制作 15 件独立编号藏品，向东方朱砂与巴黎高定传统致意。",
          looks: [
            {
              no: "CAPSULE · NO. 01",
              name: "朱砂绯红手推褶晚礼服",
              fabric: "定制植物染真丝欧根纱 · 180 工时",
              desc: "超过 240 道手工细褶在人台逐一固定定型，呈现宛如折纸雕塑般的立体光影。",
              specs: "EDITION: 03 PCS WORLDWIDE / ATELIER HOURS: 180H / NUMBERED",
              svg: '<svg viewBox="0 0 420 560"><rect width="420" height="560" fill="#FFFFFF"/><polygon points="155,96 265,96 314,492 106,492" fill="${accent}"/><g stroke="rgba(255,255,255,0.32)" stroke-width="1"><line x1="175" y1="96" x2="145" y2="492"/><line x1="210" y1="96" x2="210" y2="492"/><line x1="245" y1="96" x2="275" y2="492"/></g><text x="28" y="42" font-family="monospace" font-size="11" fill="#0A0A0A">CAPSULE 01 / CRIMSON PLEAT</text></svg>'
            },
            {
              no: "CAPSULE · NO. 02",
              name: "纯白极简披风与绯红腰封",
              fabric: "双层重磅公爵缎 · 丝绒手工镶边",
              desc: "大面积无装饰纯白披风仅以一道建筑感绯红腰封收束，视觉重心高度纯粹。",
              specs: "EDITION: 05 PCS WORLDWIDE / ATELIER HOURS: 135H / NUMBERED",
              svg: '<svg viewBox="0 0 420 560"><rect width="420" height="560" fill="#F5F5F4"/><path d="M130 104 L290 104 L320 490 L100 490 Z" fill="#FFFFFF" stroke="#0A0A0A" stroke-width="1.2"/><rect x="136" y="236" width="148" height="34" fill="${accent}"/><text x="28" y="42" font-family="monospace" font-size="11" fill="#0A0A0A">CAPSULE 02 / GALLERY CAPE</text></svg>'
            },
            {
              no: "CAPSULE · NO. 03",
              name: "墨黑丝绒暗纹钉珠长裙",
              fabric: "真丝基底丝绒 · 4200 颗手工微珠",
              desc: "手工缝制哑光黑曜石微珠与绯红玻璃管珠，在步履移动时勾勒低语般的星轨光泽。",
              specs: "EDITION: 02 PCS WORLDWIDE / ATELIER HOURS: 240H / NUMBERED",
              svg: '<svg viewBox="0 0 420 560"><rect width="420" height="560" fill="#0A0A0A"/><path d="M168 98 L252 98 L272 492 L148 492 Z" fill="#171717" stroke="rgba(255,255,255,0.28)"/><circle cx="210" cy="180" r="3" fill="${accent}"/><circle cx="195" cy="240" r="2.5" fill="#FFFFFF"/><circle cx="226" cy="295" r="3" fill="${accent}"/><circle cx="204" cy="356" r="2.5" fill="#FFFFFF"/><text x="28" y="42" font-family="monospace" font-size="11" fill="#A3A3A3">CAPSULE 03 / NOCTURNE BEAD</text></svg>'
            }
          ]
        }
      ];

      var activeSeason = 0;
      var modal = document.getElementById("look-modal");

      function openLookModal(look) {
        if (!modal || !look) return;
        document.getElementById("modal-visual").innerHTML = look.svg;
        document.getElementById("modal-no").textContent = look.no;
        document.getElementById("modal-title").textContent = look.name;
        document.getElementById("modal-desc").textContent = look.desc;
        document.getElementById("modal-specs").textContent = look.specs;
        modal.classList.add("is-open");
        modal.setAttribute("aria-hidden", "false");
      }

      function closeLookModal() {
        if (!modal) return;
        modal.classList.remove("is-open");
        modal.setAttribute("aria-hidden", "true");
      }

      var closeBtn = document.getElementById("modal-close");
      if (closeBtn) closeBtn.addEventListener("click", closeLookModal);
      if (modal) {
        modal.addEventListener("click", function (e) { if (e.target === modal) closeLookModal(); });
      }
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeLookModal(); });

      function renderSeason(idx) {
        activeSeason = idx;
        var s = seasons[idx] || seasons[0];
        var brief = document.getElementById("season-brief");
        var grid = document.getElementById("look-grid");
        if (brief) brief.textContent = s.brief;
        if (!grid) return;
        grid.innerHTML = s.looks.map(function (look, i) {
          return '<article class="look-card" data-look="' + i + '">' +
            '<div class="look-plate">' + look.svg + '</div>' +
            '<div class="look-meta">' +
              '<div class="look-no">' + look.no + '</div>' +
              '<h3 class="look-name">' + look.name + '</h3>' +
              '<p class="look-fabric">' + look.fabric + '</p>' +
            '</div></article>';
        }).join("");
        grid.querySelectorAll(".look-card").forEach(function (card) {
          card.addEventListener("click", function () {
            var li = Number(card.getAttribute("data-look") || 0);
            openLookModal(seasons[activeSeason].looks[li]);
          });
        });
      }
      renderSeason(0);

      document.querySelectorAll("#season-tabs .season-tab").forEach(function (tab) {
        tab.addEventListener("click", function () {
          document.querySelectorAll("#season-tabs .season-tab").forEach(function (t) { t.classList.remove("is-active"); });
          tab.classList.add("is-active");
          renderSeason(Number(tab.getAttribute("data-season") || 0));
        });
      });

      var crafts = [
        {
          kicker: "MOULAGE · 3D DRAPING",
          title: "直接于白胚人台完成的无省道立体剪裁",
          desc: "摒弃平面纸样套版，首席版师在 1:1 定制白胚人台上直接以大头针塑形，反复推敲领口、肩斜与背部余量的重力平衡。",
          metrics: [["38 次", "平均人台试坯次数"], ["±0.5 mm", "手工锁边精度"], ["100%", "天然纤维胚布"]]
        },
        {
          kicker: "PLISSÉ · HAND-PLEATING",
          title: "重磅桑蚕丝高温蒸汽手推微褶工艺",
          desc: "精选 40 姆米以上重磅真丝，经由工坊定制折纸模具与低温蒸汽定型，令织物拥有既锋利又柔韧的建筑折痕。",
          metrics: [["240 道", "单件礼服褶皱数"], ["180 h", "单件手工定型工时"], ["40 mm", "桑蚕丝克重规格"]]
        },
        {
          kicker: "BRODERIE · COUTURE EMBROIDERY",
          title: "克制留白中的暗纹手工钉珠与丝线刺绣",
          desc: "拒绝浮夸满绣，仅在领缘、袖口与暗褶转折处以法式钩针点缀哑光黑曜石微珠与绯红真丝线。",
          metrics: [["4,200 颗", "手工微珠精选"], ["12 位", "资深刺绣工艺师"], ["编号签章", "每件独立档案"]]
        }
      ];

      function renderCraft(idx) {
        var c = crafts[idx] || crafts[0];
        var k = document.getElementById("craft-kicker");
        var t = document.getElementById("craft-title");
        var d = document.getElementById("craft-desc");
        var m = document.getElementById("craft-metrics");
        if (k) k.textContent = c.kicker;
        if (t) t.textContent = c.title;
        if (d) d.textContent = c.desc;
        if (m) {
          m.innerHTML = c.metrics.map(function (row) {
            return '<div><div class="metric-val">' + row[0] + '</div><div class="metric-lbl">' + row[1] + '</div></div>';
          }).join("");
        }
      }
      renderCraft(0);

      document.querySelectorAll("#atelier-tabs .atelier-tab").forEach(function (tab) {
        tab.addEventListener("click", function () {
          document.querySelectorAll("#atelier-tabs .atelier-tab").forEach(function (t) { t.classList.remove("is-active"); });
          tab.classList.add("is-active");
          renderCraft(Number(tab.getAttribute("data-craft") || 0));
        });
      });

      var ctaBtn = document.getElementById("fashion-cta-btn");
      if (ctaBtn) {
        ctaBtn.addEventListener("click", function () { ctaBtn.textContent = "已登记高定私享沙龙预约 ✓"; });
      }

      document.querySelectorAll(".js-magnetic").forEach(function (btn) {
        btn.addEventListener("pointermove", function (e) {
          var rect = btn.getBoundingClientRect();
          var dx = (e.clientX - (rect.left + rect.width / 2)) * 0.18;
          var dy = (e.clientY - (rect.top + rect.height / 2)) * 0.18;
          btn.style.transform = "translate3d(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px,0)";
        });
        btn.addEventListener("pointerleave", function () {
          btn.style.transform = "translate3d(0,0,0)";
        });
      });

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
          var lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true });
          if (hasGsap && hasST) {
            lenis.on("scroll", window.ScrollTrigger.update);
            window.gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
            window.gsap.ticker.lagSmoothing(0);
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
                yPercent: 108, opacity: 0, duration: 0.9 / SPEED, stagger: 0.042 / SPEED, ease: "power3.out"
              });
            }
          });
        });
      };
    })();
  </script>
  ${buildDomesticCdnLoader()}
</body>
</html>`;
}

function buildGalleryStandaloneHtml(config: TemplateConfig): string {
  const brand = escapeHtml(config.brandName || "白盒美术馆 / WHITE CUBE MUSEUM");
  const title = escapeHtml(
    config.heroTitle || "在静默白盒之中，聆听光影与单色的空间回响"
  );
  const subtitle = escapeHtml(
    config.heroSubtitle ||
      "2026 年度特展《光的边界：当代极简艺术与空间知觉》。三大主题展厅呈现 9 件馆藏代表作，支持在线语音导览与策展档案检索。"
  );
  const cta = escapeHtml(config.ctaText || "预约特展观展门票");
  const accent = sanitizeColor(config.accentColor, "#1D4ED8");
  const speed = clampSpeed(config.motionSpeed);
  const showHero = isEnabled(config.enabledSections, "hero");
  const showHalls = isEnabled(config.enabledSections, "halls");
  const showCuratorial = isEnabled(config.enabledSections, "curatorial");
  const showCta = isEnabled(config.enabledSections, "cta");

  const webglCanvas = config.enableWebGL
    ? `<canvas id="ambient-webgl" aria-hidden="true"></canvas>`
    : "";

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${brand} — 当代艺术策展导览</title>
  <style>
    :root {
      --wall: #F7F7F5;
      --wall-deep: #EFEFEA;
      --mat: #FFFFFF;
      --ink: #111111;
      --muted: #666660;
      --line: rgba(17, 17, 17, 0.11);
      --accent: ${accent};
      --font-sans: "PingFang SC", "HarmonyOS Sans SC", "MiSans", system-ui, sans-serif;
      --font-mono: ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
    }
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0;
      background: var(--wall); color: var(--ink);
      font-family: var(--font-sans);
      -webkit-font-smoothing: antialiased;
      overflow-x: clip;
    }
    a { color: inherit; text-decoration: none; }
    .container { width: min(1320px, 100%); margin: 0 auto; padding: 0 clamp(20px, 4vw, 56px); }

    .topbar {
      position: fixed; top: 0; left: 0; right: 0; z-index: 40;
      display: flex; justify-content: space-between; align-items: center;
      padding: 18px clamp(20px, 4vw, 56px);
      background: rgba(247, 247, 245, 0.88);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--line);
    }
    .brand { font-size: 14px; font-weight: 700; letter-spacing: 0.14em; display: inline-flex; align-items: center; gap: 10px; }
    .brand-sq { width: 10px; height: 10px; background: var(--accent); display: inline-block; }
    .nav { display: flex; gap: 28px; font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.14em; color: var(--muted); }
    .nav a:hover { color: var(--ink); }
    @media (max-width: 767px) { .nav { display: none; } }

    /* Hero */
    .hero {
      position: relative; min-height: 100svh; display: flex; align-items: stretch;
      padding: 112px 0 64px; overflow: hidden;
    }
    #ambient-webgl, .hero-fallback { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
    .hero-fallback {
      background: radial-gradient(circle at 22% 24%, color-mix(in srgb, var(--accent) 10%, transparent), transparent 46%), #F7F7F5;
      z-index: 0;
    }
    #ambient-webgl { z-index: 1; }
    .hero-inner {
      position: relative; z-index: 2;
      display: flex; flex-direction: column; justify-content: space-between; gap: 40px;
    }
    .exhibition-bar {
      display: flex; justify-content: space-between; flex-wrap: wrap; gap: 12px;
      font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.16em; color: var(--muted);
      border-bottom: 1px solid var(--line); padding-bottom: 14px;
    }
    .exhibition-dates { color: var(--accent); font-weight: 600; }
    .display-title {
      margin: 0; font-size: clamp(36px, 5.8vw, 80px); font-weight: 600;
      line-height: 1.12; letter-spacing: -0.025em; max-width: 16ch;
    }
    .cjk-mask { display: inline-block; overflow: hidden; vertical-align: bottom; }
    .cjk-word { display: inline-block; will-change: transform, opacity; }
    .hero-foot {
      display: grid; grid-template-columns: 1fr auto; gap: 28px; align-items: end;
      border-top: 1px solid var(--line); padding-top: 28px;
    }
    @media (max-width: 767px) { .hero-foot { grid-template-columns: 1fr; } }
    .hero-sub { margin: 0; max-width: 54ch; font-size: 15px; line-height: 1.85; color: #3F3F3B; }
    .btn-magnetic {
      display: inline-flex; align-items: center; gap: 10px;
      padding: 15px 30px; border: 1px solid var(--ink); background: var(--ink); color: #FFFFFF;
      font-size: 13px; letter-spacing: 0.12em; font-weight: 600; cursor: pointer; will-change: transform;
      transition: background 0.25s ease, border-color 0.25s ease;
    }
    .btn-magnetic:hover { background: var(--accent); border-color: var(--accent); }

    .section { padding: clamp(76px, 10vw, 132px) 0; border-top: 1px solid var(--line); }
    .kicker { font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.2em; color: var(--accent); margin-bottom: 14px; }
    .section-title { margin: 0; font-size: clamp(26px, 3.8vw, 46px); font-weight: 600; letter-spacing: -0.02em; }

    /* 3-Hall Curatorial Guide with Physical 14px White Frame Matting */
    .halls-head {
      display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 20px;
      margin-bottom: 32px;
    }
    .hall-tabs { display: flex; gap: 8px; flex-wrap: wrap; }
    .hall-tab {
      padding: 10px 18px; border: 1px solid var(--line); background: var(--mat);
      color: var(--muted); font-size: 12px; letter-spacing: 0.08em; cursor: pointer;
    }
    .hall-tab.is-active { background: var(--accent); border-color: var(--accent); color: #FFFFFF; }
    .hall-note {
      margin: 0 0 36px; max-width: 70ch; font-size: 14px; line-height: 1.85; color: var(--muted);
    }
    .artwork-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 36px; }
    @media (max-width: 960px) { .artwork-grid { grid-template-columns: 1fr; } }
    .artwork-card { cursor: pointer; display: flex; flex-direction: column; gap: 18px; }
    .artwork-frame {
      padding: 14px;
      background: var(--mat);
      border: 1px solid rgba(17, 17, 17, 0.1);
      box-shadow: 0 12px 32px rgba(17, 17, 17, 0.07), inset 0 0 0 1px rgba(17, 17, 17, 0.04);
      transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.45s ease;
    }
    .artwork-card:hover .artwork-frame {
      transform: translateY(-4px);
      box-shadow: 0 18px 42px rgba(17, 17, 17, 0.11), inset 0 0 0 1px rgba(17, 17, 17, 0.06);
    }
    .artwork-canvas { aspect-ratio: 4 / 3; overflow: hidden; background: #EAEAE6; }
    .artwork-canvas svg { width: 100%; height: 100%; display: block; }
    .wall-label {
      border-left: 2px solid var(--line); padding-left: 14px;
      display: flex; flex-direction: column; gap: 4px;
    }
    .artwork-card:hover .wall-label { border-left-color: var(--accent); }
    .wl-artist { font-size: 12px; color: var(--muted); }
    .wl-title { font-size: 17px; font-weight: 600; }
    .wl-spec { font-family: var(--font-mono); font-size: 11px; color: var(--muted); }
    .wl-audio {
      margin-top: 6px; display: inline-flex; align-items: center; gap: 6px;
      font-family: var(--font-mono); font-size: 11px; color: var(--accent);
    }

    /* Curatorial Statement */
    .curatorial-text {
      margin: 0; font-size: clamp(24px, 3.5vw, 42px); line-height: 1.55; max-width: 30ch; font-weight: 500;
    }
    .scrub-seg { opacity: 0.22; transition: opacity 0.2s linear; }
    .visitor-grid {
      margin-top: 48px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 1px;
      background: var(--line); border: 1px solid var(--line);
    }
    @media (max-width: 760px) { .visitor-grid { grid-template-columns: 1fr; } }
    .visitor-cell { background: var(--wall); padding: 24px; }
    .visitor-lbl { font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.16em; color: var(--muted); }
    .visitor-val { margin-top: 8px; font-size: 15px; line-height: 1.7; }

    /* CTA */
    .cta-panel {
      background: var(--mat); border: 1px solid var(--line);
      padding: clamp(36px, 5vw, 68px);
      display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 24px;
    }
    .footer {
      margin-top: 48px; padding-top: 20px; border-top: 1px solid var(--line);
      display: flex; justify-content: space-between; flex-wrap: wrap; gap: 12px;
      font-family: var(--font-mono); font-size: 11px; color: var(--muted);
    }

    /* Audio-Guide Lightbox */
    .lightbox {
      position: fixed; inset: 0; z-index: 60; background: rgba(17, 17, 17, 0.72);
      display: none; align-items: center; justify-content: center; padding: 24px;
    }
    .lightbox.is-open { display: flex; }
    .lightbox-panel {
      width: min(940px, 100%); background: var(--wall); border: 1px solid var(--line);
      display: grid; grid-template-columns: 1.1fr 0.9fr; max-height: 92vh; overflow-y: auto;
    }
    @media (max-width: 780px) { .lightbox-panel { grid-template-columns: 1fr; } }
    .lightbox-art { padding: 32px; display: flex; align-items: center; justify-content: center; background: var(--wall-deep); }
    .lightbox-art .artwork-frame { width: 100%; }
    .lightbox-info { padding: 32px; display: flex; flex-direction: column; justify-content: space-between; gap: 20px; background: var(--mat); }
    .lb-close {
      align-self: flex-end; border: 1px solid var(--line); background: transparent;
      padding: 6px 14px; font-family: var(--font-mono); font-size: 11px; cursor: pointer;
    }
    .audio-box {
      border: 1px solid var(--line); background: var(--wall); padding: 16px;
      display: flex; flex-direction: column; gap: 12px;
    }
    .audio-controls { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .audio-btn {
      padding: 8px 16px; border: 1px solid var(--accent); background: var(--accent); color: #FFFFFF;
      font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.12em; cursor: pointer;
    }
    .audio-bar { width: 100%; height: 4px; background: rgba(17, 17, 17, 0.12); overflow: hidden; }
    .audio-fill { height: 100%; width: 0%; background: var(--accent); transition: width 0.2s linear; }
  </style>
</head>
<body>
  <header class="topbar">
    <a href="#hero" class="brand"><span class="brand-sq"></span>${brand}</a>
    <nav class="nav">
      ${showHalls ? `<a href="#halls">01 HALLS</a>` : ""}
      ${showCuratorial ? `<a href="#curatorial">02 CURATORIAL</a>` : ""}
      ${showCta ? `<a href="#cta">03 VISIT</a>` : ""}
    </nav>
  </header>

  <main>
    ${
      showHero
        ? `<section class="hero" id="hero">
      ${webglCanvas}
      <div class="hero-fallback" aria-hidden="true"></div>
      <div class="container hero-inner">
        <div class="exhibition-bar">
          <span>CURRENT EXHIBITION · WHITE CUBE PERMANENT &amp; SPECIAL HALLS</span>
          <span class="exhibition-dates">2026.05.01 — 2026.10.18</span>
        </div>
        <h1 class="display-title js-cjk-reveal">${title}</h1>
        <div class="hero-foot">
          <p class="hero-sub">${subtitle}</p>
          <a href="#${showHalls ? "halls" : "cta"}" class="btn-magnetic js-magnetic">${cta} ↗</a>
        </div>
      </div>
    </section>`
        : ""
    }

    ${
      showHalls
        ? `<section class="section" id="halls">
      <div class="container">
        <div class="halls-head">
          <div>
            <div class="kicker">01 / 3-HALL CURATORIAL GUIDE</div>
            <h2 class="section-title">三展厅策展导览与语音灯箱</h2>
          </div>
          <div class="hall-tabs" id="hall-tabs">
            <button type="button" class="hall-tab is-active" data-hall="0">一号展厅 · 空间与光</button>
            <button type="button" class="hall-tab" data-hall="1">二号展厅 · 单色秩序</button>
            <button type="button" class="hall-tab" data-hall="2">三号展厅 · 静默装置</button>
          </div>
        </div>
        <p class="hall-note" id="hall-note"></p>
        <div class="artwork-grid" id="artwork-grid"></div>
      </div>
    </section>`
        : ""
    }

    ${
      showCuratorial
        ? `<section class="section" id="curatorial">
      <div class="container">
        <div class="kicker">02 / CURATORIAL ESSAY</div>
        <p class="curatorial-text js-scrub-text">
          当白墙退后至纯粹的尺度与光线，作品便不再是被解释的对象，而成为观者感知时间、呼吸与寂静的容器。
        </p>
        <div class="visitor-grid">
          <div class="visitor-cell">
            <div class="visitor-lbl">OPENING HOURS</div>
            <div class="visitor-val">周二至周日 10:00 — 18:00<br/>周一闭馆（法定节假日除外）</div>
          </div>
          <div class="visitor-cell">
            <div class="visitor-lbl">CURATORIAL TEAM</div>
            <div class="visitor-val">总策展人：沈清晏<br/>空间光影顾问：白盒建筑研究组</div>
          </div>
          <div class="visitor-cell">
            <div class="visitor-lbl">AUDIO GUIDE</div>
            <div class="visitor-val">全馆支持双语语音导览<br/>点击上方任意装裱作品即可试听</div>
          </div>
        </div>
      </div>
    </section>`
        : ""
    }

    ${
      showCta
        ? `<section class="section" id="cta">
      <div class="container">
        <div class="cta-panel">
          <div>
            <div class="kicker">03 / PLAN YOUR VISIT</div>
            <h2 style="margin:0;font-size:clamp(24px,3.4vw,40px);">预约分时段入馆与策展人导览</h2>
          </div>
          <button type="button" class="btn-magnetic js-magnetic" id="gallery-cta-btn">${cta} ↗</button>
        </div>
        <footer class="footer">
          <span>© ${new Date().getFullYear()} ${brand}</span>
          <span>MOTION STUDIO V2 · GALLERY STANDALONE</span>
        </footer>
      </div>
    </section>`
        : ""
    }
  </main>

  <div class="lightbox" id="art-lightbox" role="dialog" aria-modal="true" aria-hidden="true">
    <div class="lightbox-panel">
      <div class="lightbox-art">
        <div class="artwork-frame"><div class="artwork-canvas" id="lb-canvas"></div></div>
      </div>
      <div class="lightbox-info">
        <button type="button" class="lb-close" id="lb-close">CLOSE · ESC</button>
        <div>
          <div class="kicker" id="lb-hall" style="margin-bottom:8px;"></div>
          <h3 id="lb-title" style="margin:0 0 6px;font-size:24px;"></h3>
          <div id="lb-meta" style="font-family:var(--font-mono);font-size:11px;color:var(--muted);margin-bottom:18px;"></div>
          <div class="audio-box">
            <div class="audio-controls">
              <button type="button" class="audio-btn" id="audio-toggle">▶ 播放语音导览</button>
              <span style="font-family:var(--font-mono);font-size:11px;color:var(--muted);" id="audio-time">00:00 / 01:30</span>
            </div>
            <div class="audio-bar"><div class="audio-fill" id="audio-fill"></div></div>
          </div>
          <p id="lb-transcript" style="margin:18px 0 0;font-size:14px;line-height:1.9;color:#3F3F3B;"></p>
        </div>
      </div>
    </div>
  </div>

  <script>
    (function () {
      var SPEED = ${speed.toFixed(2)};
      ${config.enableWebGL ? buildInlineWebGLScript("gallery", accent, speed) : ""}

      var halls = [
        {
          label: "HALL 01 · SPACE & LIGHT",
          note: "一号展厅聚焦自然光与建筑几何的关系，三件大尺度作品均在无直射人工光条件下依靠天窗漫射呈现层次。",
          works: [
            {
              artist: "林序之 · 2024",
              title: "《午后天窗 No. 04》",
              spec: "布面矿物颜料 · 180 × 135 cm",
              duration: 90,
              transcript: "艺术家在长达六个月的观察中，记录美术馆北向天窗于每日下午两点投射在石灰墙上的灰白梯度，以十三层稀薄矿物颜料还原光的厚度。",
              svg: '<svg viewBox="0 0 600 450"><rect width="600" height="450" fill="#EFEFE9"/><polygon points="120,0 440,0 520,450 200,450" fill="#FFFFFF" fill-opacity="0.72"/><line x1="200" y1="450" x2="120" y2="0" stroke="#111111" stroke-opacity="0.18"/><rect x="330" y="130" width="90" height="190" fill="${accent}" fill-opacity="0.16"/></svg>'
            },
            {
              artist: "周岚 · 2025",
              title: "《折射与余白》",
              spec: "光学玻璃、铝板 · 140 × 105 cm",
              duration: 75,
              transcript: "当观者在作品前左右缓步移动时，夹层光学玻璃将展厅墙面的环境光折射出极细微的冷暖偏移，使空白本身成为画面。",
              svg: '<svg viewBox="0 0 600 450"><rect width="600" height="450" fill="#E9ECEF"/><rect x="110" y="75" width="380" height="300" fill="#F8FAFC" stroke="#111111" stroke-opacity="0.22"/><line x1="110" y1="225" x2="490" y2="225" stroke="${accent}" stroke-width="2"/><circle cx="300" cy="225" r="78" fill="none" stroke="#111111" stroke-opacity="0.28"/></svg>'
            },
            {
              artist: "陈默白 · 2023",
              title: "《灰墙上的第三种白》",
              spec: "石膏、亚麻布 · 160 × 120 cm",
              duration: 105,
              transcript: "通过不同目数的天然石膏粉与冷榨亚麻仁油调和，作品表面呈现由哑光至微光的连续过渡，邀请观者近距离凝视肌理。",
              svg: '<svg viewBox="0 0 600 450"><rect width="600" height="450" fill="#F4F3EF"/><rect x="64" y="64" width="220" height="322" fill="#ECEAE3"/><rect x="316" y="64" width="220" height="322" fill="#FFFFFF"/><line x1="300" y1="64" x2="300" y2="386" stroke="#111111" stroke-opacity="0.2"/></svg>'
            }
          ]
        },
        {
          label: "HALL 02 · MONOCHROME ORDER",
          note: "二号展厅以群青与炭黑单色系为主轴，探讨纯粹色域在当代白盒空间中的心理重力与边界秩序。",
          works: [
            {
              artist: "沈砚 · 2025",
              title: "《群青深度 #11》",
              spec: "天然青金石色粉、木板 · 150 × 112 cm",
              duration: 95,
              transcript: "受国际克莱因蓝启发，艺术家采用无光泽树脂黏合剂保留青金石颗粒的原始吸光特性，在白墙中央形成深邃的视觉引力场。",
              svg: '<svg viewBox="0 0 600 450"><rect width="600" height="450" fill="#F5F5F2"/><rect x="82" y="62" width="436" height="326" fill="${accent}"/><rect x="112" y="92" width="376" height="266" fill="none" stroke="rgba(255,255,255,0.22)"/></svg>'
            },
            {
              artist: "顾清河 · 2024",
              title: "《平行线秩序 VII》",
              spec: "铅笔、丙烯、棉纸 · 120 × 90 cm",
              duration: 80,
              transcript: "全幅由 480 条等距手工石墨线构成，在绝对理性网格中保留手腕呼吸带来的微弱颤动。",
              svg: '<svg viewBox="0 0 600 450"><rect width="600" height="450" fill="#FAFAF8"/><g stroke="#111111" stroke-opacity="0.35" stroke-width="1.2"><line x1="90" y1="90" x2="510" y2="90"/><line x1="90" y1="135" x2="510" y2="135"/><line x1="90" y1="180" x2="510" y2="180"/><line x1="90" y1="225" x2="510" y2="225"/><line x1="90" y1="270" x2="510" y2="270"/><line x1="90" y1="315" x2="510" y2="315"/><line x1="90" y1="360" x2="510" y2="360"/></g><line x1="90" y1="225" x2="510" y2="225" stroke="${accent}" stroke-width="2.5"/></svg>'
            },
            {
              artist: "陆知年 · 2026",
              title: "《墨块与呼吸》",
              spec: "松烟墨、宣纸裱板 · 170 × 128 cm",
              duration: 88,
              transcript: "将传统松烟墨以极简几何色块方式重塑，墨缘自然渗化出纤细灰晕，连接东方水墨与西方极简主义。",
              svg: '<svg viewBox="0 0 600 450"><rect width="600" height="450" fill="#F2F1EC"/><rect x="140" y="88" width="320" height="274" fill="#141414"/><rect x="260" y="160" width="80" height="130" fill="#F2F1EC" fill-opacity="0.08"/></svg>'
            }
          ]
        },
        {
          label: "HALL 03 · SILENT INSTALLATIONS",
          note: "三号展厅呈现三件跨媒介空间装置档案，结合声场、石材与悬置结构，构成展览的静默终章。",
          works: [
            {
              artist: "白盒声音小组 · 2026",
              title: "《440Hz 的寂静悬锤》",
              spec: "黄铜、钢索、低频共振器 · 空间装置",
              duration: 110,
              transcript: "一根长达六米的黄铜悬锤静止悬于展厅正中，每六十秒释放一次几不可闻的低频共振，提示空间的物理存在。",
              svg: '<svg viewBox="0 0 600 450"><rect width="600" height="450" fill="#EFEFE9"/><line x1="300" y1="0" x2="300" y2="285" stroke="#111111" stroke-width="1.5"/><circle cx="300" cy="308" r="24" fill="${accent}"/><ellipse cx="300" cy="396" rx="120" ry="14" fill="none" stroke="#111111" stroke-opacity="0.22"/></svg>'
            },
            {
              artist: "许闻声 · 2025",
              title: "《石材剖面与光隙》",
              spec: "洞石、隐藏式 LED · 220 × 80 × 60 cm",
              duration: 85,
              transcript: "两块未抛光罗马洞石之间仅保留 18 毫米垂直缝隙，内部隐藏柔和冷白光源，宛如建筑被切开的一道瞬间。",
              svg: '<svg viewBox="0 0 600 450"><rect width="600" height="450" fill="#E8E7E1"/><rect x="120" y="64" width="166" height="322" fill="#D5D3CA"/><rect x="314" y="64" width="166" height="322" fill="#D5D3CA"/><rect x="292" y="64" width="16" height="322" fill="#FFFFFF"/></svg>'
            },
            {
              artist: "宋微尘 · 2026",
              title: "《无题（镜像地平线）》",
              spec: "镜面不锈钢、水盘 · 300 × 150 cm",
              duration: 100,
              transcript: "静止的浅水盘与展厅地面齐平，完整倒映上方白色穹顶，使观者在步入瞬间产生天地翻转的空间错觉。",
              svg: '<svg viewBox="0 0 600 450"><rect width="600" height="450" fill="#F7F7F5"/><rect x="0" y="232" width="600" height="218" fill="#E4E6EB"/><line x1="0" y1="232" x2="600" y2="232" stroke="${accent}" stroke-width="1.8"/><circle cx="300" cy="150" r="42" fill="#FFFFFF" stroke="#111111" stroke-opacity="0.16"/><circle cx="300" cy="314" r="42" fill="#FFFFFF" fill-opacity="0.4" stroke="#111111" stroke-opacity="0.1"/></svg>'
            }
          ]
        }
      ];

      var activeHall = 0;
      var lightbox = document.getElementById("art-lightbox");
      var audioTimer = null;
      var audioPlaying = false;
      var audioElapsed = 0;
      var audioDuration = 90;

      function fmtTime(sec) {
        var m = Math.floor(sec / 60);
        var s = Math.floor(sec % 60);
        return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
      }

      function syncAudioUi() {
        var btn = document.getElementById("audio-toggle");
        var tm = document.getElementById("audio-time");
        var fill = document.getElementById("audio-fill");
        if (btn) btn.textContent = audioPlaying ? "❚❚ 暂停语音导览" : "▶ 播放语音导览";
        if (tm) tm.textContent = fmtTime(audioElapsed) + " / " + fmtTime(audioDuration);
        if (fill) fill.style.width = Math.min(100, (audioElapsed / Math.max(audioDuration, 1)) * 100).toFixed(1) + "%";
      }

      function stopAudio() {
        audioPlaying = false;
        if (audioTimer) { clearInterval(audioTimer); audioTimer = null; }
        syncAudioUi();
      }

      var audioBtn = document.getElementById("audio-toggle");
      if (audioBtn) {
        audioBtn.addEventListener("click", function () {
          if (audioPlaying) {
            stopAudio();
          } else {
            if (audioElapsed >= audioDuration) audioElapsed = 0;
            audioPlaying = true;
            syncAudioUi();
            audioTimer = setInterval(function () {
              audioElapsed += 1;
              if (audioElapsed >= audioDuration) {
                audioElapsed = audioDuration;
                stopAudio();
              } else {
                syncAudioUi();
              }
            }, 1000);
          }
        });
      }

      function openLightbox(work, hallLabel) {
        if (!lightbox || !work) return;
        stopAudio();
        audioElapsed = 0;
        audioDuration = work.duration || 90;
        document.getElementById("lb-canvas").innerHTML = work.svg;
        document.getElementById("lb-hall").textContent = hallLabel;
        document.getElementById("lb-title").textContent = work.title;
        document.getElementById("lb-meta").textContent = work.artist + " · " + work.spec;
        document.getElementById("lb-transcript").textContent = work.transcript;
        syncAudioUi();
        lightbox.classList.add("is-open");
        lightbox.setAttribute("aria-hidden", "false");
      }

      function closeLightbox() {
        if (!lightbox) return;
        stopAudio();
        lightbox.classList.remove("is-open");
        lightbox.setAttribute("aria-hidden", "true");
      }

      var lbClose = document.getElementById("lb-close");
      if (lbClose) lbClose.addEventListener("click", closeLightbox);
      if (lightbox) {
        lightbox.addEventListener("click", function (e) { if (e.target === lightbox) closeLightbox(); });
      }
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeLightbox(); });

      function renderHall(idx) {
        activeHall = idx;
        var h = halls[idx] || halls[0];
        var note = document.getElementById("hall-note");
        var grid = document.getElementById("artwork-grid");
        if (note) note.textContent = h.note;
        if (!grid) return;
        grid.innerHTML = h.works.map(function (w, i) {
          return '<article class="artwork-card" data-work="' + i + '">' +
            '<div class="artwork-frame"><div class="artwork-canvas">' + w.svg + '</div></div>' +
            '<div class="wall-label">' +
              '<span class="wl-artist">' + w.artist + '</span>' +
              '<span class="wl-title">' + w.title + '</span>' +
              '<span class="wl-spec">' + w.spec + '</span>' +
              '<span class="wl-audio">♪ 点击打开语音导览 (' + fmtTime(w.duration) + ')</span>' +
            '</div></article>';
        }).join("");
        grid.querySelectorAll(".artwork-card").forEach(function (card) {
          card.addEventListener("click", function () {
            var wi = Number(card.getAttribute("data-work") || 0);
            openLightbox(halls[activeHall].works[wi], halls[activeHall].label);
          });
        });
      }
      renderHall(0);

      document.querySelectorAll("#hall-tabs .hall-tab").forEach(function (tab) {
        tab.addEventListener("click", function () {
          document.querySelectorAll("#hall-tabs .hall-tab").forEach(function (t) { t.classList.remove("is-active"); });
          tab.classList.add("is-active");
          renderHall(Number(tab.getAttribute("data-hall") || 0));
        });
      });

      var galBtn = document.getElementById("gallery-cta-btn");
      if (galBtn) {
        galBtn.addEventListener("click", function () { galBtn.textContent = "已锁定白盒美术馆观展预约 ✓"; });
      }

      document.querySelectorAll(".js-magnetic").forEach(function (btn) {
        btn.addEventListener("pointermove", function (e) {
          var rect = btn.getBoundingClientRect();
          var dx = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
          var dy = (e.clientY - (rect.top + rect.height / 2)) * 0.16;
          btn.style.transform = "translate3d(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px,0)";
        });
        btn.addEventListener("pointerleave", function () {
          btn.style.transform = "translate3d(0,0,0)";
        });
      });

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
          var lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true });
          if (hasGsap && hasST) {
            lenis.on("scroll", window.ScrollTrigger.update);
            window.gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
            window.gsap.ticker.lagSmoothing(0);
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
                yPercent: 108, opacity: 0, duration: 0.9 / SPEED, stagger: 0.042 / SPEED, ease: "power3.out"
              });
            }
          });
          document.querySelectorAll(".js-scrub-text").forEach(function (el) {
            var parts = segmentChinese((el.textContent || "").trim());
            el.innerHTML = parts.map(function (p) {
              return '<span class="scrub-seg">' + p.replace(/</g, "&lt;") + '</span>';
            }).join("");
            var segs = el.querySelectorAll(".scrub-seg");
            if (hasGsap && hasST && !reduced) {
              window.gsap.to(segs, {
                opacity: 1, stagger: 0.04, ease: "none",
                scrollTrigger: { trigger: el, start: "top 82%", end: "bottom 42%", scrub: true }
              });
            } else {
              segs.forEach(function (s) { s.style.opacity = "1"; });
            }
          });
        });
      };
    })();
  </script>
  ${buildDomesticCdnLoader()}
</body>
</html>`;
}

function buildSpatial3DStandaloneHtml(config: TemplateConfig): string {
  const brand = escapeHtml(config.brandName || "穹境空间 / VAULT 3D");
  const title = escapeHtml(
    config.heroTitle || "在三维光影深处，漫游建筑雕塑世界"
  );
  const subtitle = escapeHtml(
    config.heroSubtitle ||
      "全屏常驻 3D 摄影机雕塑空间：滚动驱动 Z 轴景深推拉，四角建筑十字星标 HUD 实时追踪视点坐标与镜头焦段。"
  );
  const cta = escapeHtml(config.ctaText || "预约空间装置委托");
  const accent = sanitizeColor(config.accentColor, "#E8C547");
  const speed = clampSpeed(config.motionSpeed);
  const showHero = isEnabled(config.enabledSections, "hero");
  const showChapters = isEnabled(config.enabledSections, "chapters");
  const showShowcase = isEnabled(config.enabledSections, "showcase");
  const showCta = isEnabled(config.enabledSections, "cta");

  const webglCanvas = config.enableWebGL
    ? `<canvas id="ambient-webgl" aria-hidden="true"></canvas>`
    : "";

  const heroHtml = showHero
    ? `
    <section class="sp-hero" id="hero">
      <div class="container sp-hero-inner">
        <div class="sp-kicker">SPATIAL CAMERA ENGINE · 00 / ENTRANCE</div>
        <h1 class="sp-title js-cjk-reveal">${title}</h1>
        <div class="sp-hero-foot">
          <p class="sp-sub">${subtitle}</p>
          <a href="#${showChapters ? "chapters" : showShowcase ? "showcase" : "cta"}" class="sp-btn js-magnetic">
            <span>${cta}</span><span>↗</span>
          </a>
        </div>
      </div>
    </section>`
    : "";

  const chaptersHtml = showChapters
    ? `
    <section class="sp-chapters" id="chapters">
      <div class="container">
        <div class="sp-kicker">01 / SCROLL DEPTH CHOREOGRAPHY</div>
        <div class="chapter-stack">
          <article class="chapter-card" data-depth="1.0">
            <span class="ch-idx">CH.01 · Z = -12.0m</span>
            <h2>序幕 · 静默体量</h2>
            <p>摆脱传统上下翻页 PPT。随着滚轮推进，虚拟摄影机沿 Z 轴缓慢推入中央多面体建筑体量，光影在棱面间实时折射。</p>
          </article>
          <article class="chapter-card" data-depth="1.45">
            <span class="ch-idx">CH.02 · Z = -24.5m</span>
            <h2>折射 · 空间切面</h2>
            <p>建筑十字星标 HUD 实时回报焦距、俯仰与视口比例，让观者像操控专业电影摄影机一样审视品牌空间。</p>
          </article>
          <article class="chapter-card" data-depth="1.85">
            <span class="ch-idx">CH.03 · Z = -38.0m</span>
            <h2>声场 · 材质共鸣</h2>
            <p>克制的深空石墨基底配合品牌强调色地平光束，移动端自动限制 DPR 并在离屏时休眠渲染循环。</p>
          </article>
          <article class="chapter-card" data-depth="2.2">
            <span class="ch-idx">CH.04 · Z = -52.0m</span>
            <h2>边界 · 无限透视</h2>
            <p>当滚动抵达最深景深，雕塑结构展开为全景轴测阵列，平滑衔接下方交互式机位展陈。</p>
          </article>
        </div>
      </div>
    </section>`
    : "";

  const showcaseHtml = showShowcase
    ? `
    <section class="sp-showcase" id="showcase">
      <div class="container">
        <div class="sp-showcase-head">
          <div>
            <div class="sp-kicker">02 / CAMERA RIG &amp; SPATIAL ARCHIVE</div>
            <h2 class="sp-h2">雕塑机位切换与空间档案</h2>
          </div>
          <div class="rig-tabs" role="tablist">
            <button type="button" class="rig-tab is-active" data-rig="ortho">正交立面 50mm</button>
            <button type="button" class="rig-tab" data-rig="axon">轴测鸟瞰 35mm</button>
            <button type="button" class="rig-tab" data-rig="low">广角低机位 24mm</button>
          </div>
        </div>
        <div class="rig-grid">
          <article class="work-tile" data-work="0">
            <div class="work-code">ARCHIVE · 01</div>
            <h3>光穹展厅 · 声学悬挑体量</h3>
            <p>上海西岸 · 2026 · 实时空间装置</p>
            <span class="work-open">查看空间档案 ↗</span>
          </article>
          <article class="work-tile" data-work="1">
            <div class="work-code">ARCHIVE · 02</div>
            <h3>黑曜棱镜 · 数字品牌旗舰</h3>
            <p>东京表参道 · 2026 · WebGL 摄影机漫游</p>
            <span class="work-open">查看空间档案 ↗</span>
          </article>
          <article class="work-tile" data-work="2">
            <div class="work-code">ARCHIVE · 03</div>
            <h3>静默回廊 · 建筑双年展数字馆</h3>
            <p>威尼斯 / 北京 · 2026 · 互动光影叙事</p>
            <span class="work-open">查看空间档案 ↗</span>
          </article>
        </div>
      </div>
    </section>`
    : "";

  const ctaHtml = showCta
    ? `
    <section class="sp-cta" id="cta">
      <div class="container sp-cta-inner">
        <div class="sp-kicker">03 / COMMISSION</div>
        <h2 class="sp-h2">为你的品牌构建一座全屏常驻的数字空间雕塑</h2>
        <button type="button" class="sp-btn js-magnetic" id="sp-cta-btn">
          <span>${cta}</span><span>↗</span>
        </button>
        <footer class="sp-footer">
          <span>© ${new Date().getFullYear()} ${brand}</span>
          <span>31.2304° N, 121.4737° E · Motion Studio V3</span>
        </footer>
      </div>
    </section>`
    : "";

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${brand} — 3D 摄影机雕塑空间</title>
  <style>
    :root {
      --bg: #0A0B0D;
      --fg: #F4F2ED;
      --muted: rgba(244, 242, 237, 0.58);
      --line: rgba(244, 242, 237, 0.14);
      --accent: ${accent};
      --font-sans: "PingFang SC", "HarmonyOS Sans SC", "MiSans", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif;
      --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0;
      background: var(--bg); color: var(--fg);
      font-family: var(--font-sans);
      -webkit-font-smoothing: antialiased;
      overflow-x: clip;
    }
    a { color: inherit; text-decoration: none; }
    .container { width: min(1240px, 100%); margin: 0 auto; padding: 0 clamp(20px, 4vw, 56px); }
    .stage-fixed {
      position: fixed; inset: 0; z-index: 0; pointer-events: none; overflow: hidden;
      background: radial-gradient(circle at 60% 35%, color-mix(in srgb, var(--accent) 14%, transparent), transparent 55%), #0A0B0D;
    }
    #ambient-webgl, #sculpture-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
    #sculpture-canvas { z-index: 2; }
    /* Architectural HUD */
    .hud-layer { position: fixed; inset: 0; z-index: 30; pointer-events: none; font-family: var(--font-mono); font-size: 11px; color: var(--muted); }
    .hud-cross { position: absolute; width: 18px; height: 18px; }
    .hud-cross::before, .hud-cross::after { content: ""; position: absolute; background: rgba(244,242,237,0.45); }
    .hud-cross::before { left: 8px; top: 0; width: 1px; height: 18px; }
    .hud-cross::after { top: 8px; left: 0; height: 1px; width: 18px; }
    .hud-tl { top: 18px; left: 18px; }
    .hud-tr { top: 18px; right: 18px; }
    .hud-bl { bottom: 18px; left: 18px; }
    .hud-br { bottom: 18px; right: 18px; }
    .hud-readout { position: absolute; bottom: 20px; left: 48px; display: flex; gap: 18px; letter-spacing: 0.12em; }
    .hud-readout strong { color: var(--accent); font-weight: 600; }
    @media (max-width: 767px) { .hud-readout { display: none; } }

    .topbar {
      position: fixed; top: 0; left: 0; right: 0; z-index: 40;
      display: flex; justify-content: space-between; align-items: center;
      padding: 18px clamp(44px, 5vw, 64px);
      border-bottom: 1px solid var(--line);
      background: rgba(10, 11, 13, 0.58); backdrop-filter: blur(10px);
    }
    .brand { font-weight: 700; font-size: 14px; letter-spacing: 0.1em; display: inline-flex; align-items: center; gap: 10px; }
    .brand-dot { width: 8px; height: 8px; background: var(--accent); display: inline-block; }
    .nav { display: flex; gap: 24px; font-size: 12px; letter-spacing: 0.12em; color: var(--muted); }
    .nav a:hover { color: var(--fg); }
    @media (max-width: 767px) { .nav { display: none; } }

    main { position: relative; z-index: 10; }
    .sp-hero { min-height: 100svh; display: flex; align-items: flex-end; padding: 120px 0 88px; }
    .sp-hero-inner { width: 100%; }
    .sp-kicker { font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.2em; color: var(--accent); margin-bottom: 18px; }
    .sp-title { margin: 0; font-size: clamp(36px, 6.4vw, 88px); line-height: 1.08; letter-spacing: -0.025em; max-width: 16ch; }
    .cjk-mask { display: inline-block; overflow: hidden; vertical-align: bottom; }
    .cjk-word { display: inline-block; will-change: transform, opacity; }
    .sp-hero-foot { margin-top: 36px; display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 24px; }
    .sp-sub { margin: 0; max-width: 48ch; color: var(--muted); line-height: 1.75; font-size: 16px; }
    .sp-btn {
      display: inline-flex; align-items: center; gap: 12px;
      padding: 15px 28px; border: 1px solid var(--accent); background: var(--accent); color: #0A0B0D;
      font-weight: 700; font-size: 14px; letter-spacing: 0.06em; cursor: pointer;
      transition: background 0.25s ease, color 0.25s ease; will-change: transform;
    }
    .sp-btn:hover { background: transparent; color: var(--fg); }

    .sp-chapters { padding: 80px 0 120px; }
    .chapter-stack { display: grid; gap: 28px; max-width: 560px; }
    .chapter-card {
      padding: 32px; border: 1px solid var(--line);
      background: rgba(10, 11, 13, 0.72); backdrop-filter: blur(12px);
      transition: border-color 0.25s ease;
    }
    .chapter-card:hover { border-color: var(--accent); }
    .ch-idx { font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.16em; color: var(--accent); }
    .chapter-card h2 { margin: 12px 0 10px; font-size: 26px; }
    .chapter-card p { margin: 0; color: var(--muted); line-height: 1.75; font-size: 14px; }

    .sp-showcase { padding: 96px 0; border-top: 1px solid var(--line); background: rgba(10,11,13,0.78); backdrop-filter: blur(10px); }
    .sp-showcase-head { display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 20px; margin-bottom: 40px; }
    .sp-h2 { margin: 0; font-size: clamp(28px, 4vw, 48px); line-height: 1.15; }
    .rig-tabs { display: flex; flex-wrap: wrap; gap: 8px; }
    .rig-tab {
      padding: 10px 16px; border: 1px solid var(--line); background: transparent; color: var(--muted);
      font-family: var(--font-mono); font-size: 12px; cursor: pointer; transition: all 0.2s ease;
    }
    .rig-tab.is-active, .rig-tab:hover { border-color: var(--accent); color: var(--accent); }
    .rig-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 20px; }
    .work-tile {
      padding: 28px; border: 1px solid var(--line); background: rgba(255,255,255,0.02);
      cursor: pointer; transition: border-color 0.25s ease, transform 0.25s ease;
    }
    .work-tile:hover { border-color: var(--accent); transform: translateY(-4px); }
    .work-code { font-family: var(--font-mono); font-size: 11px; color: var(--accent); letter-spacing: 0.16em; }
    .work-tile h3 { margin: 14px 0 8px; font-size: 20px; }
    .work-tile p { margin: 0 0 20px; font-size: 13px; color: var(--muted); }
    .work-open { font-size: 12px; color: var(--fg); border-bottom: 1px solid var(--line); padding-bottom: 3px; }

    .sp-cta { padding: 110px 0 64px; border-top: 1px solid var(--line); background: rgba(10,11,13,0.88); }
    .sp-cta-inner { display: flex; flex-direction: column; align-items: flex-start; gap: 28px; }
    .sp-footer {
      width: 100%; margin-top: 48px; padding-top: 24px; border-top: 1px solid var(--line);
      display: flex; justify-content: space-between; flex-wrap: wrap; gap: 12px;
      font-family: var(--font-mono); font-size: 11px; color: var(--muted);
    }

    .modal-backdrop {
      position: fixed; inset: 0; z-index: 80; background: rgba(5,6,8,0.82); backdrop-filter: blur(8px);
      display: none; align-items: center; justify-content: center; padding: 20px;
    }
    .modal-backdrop.is-open { display: flex; }
    .modal-box {
      width: min(560px, 100%); border: 1px solid var(--line); background: #101216; padding: 32px;
    }
    .modal-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
    .modal-close { border: 1px solid var(--line); background: transparent; color: var(--fg); padding: 6px 12px; font-family: var(--font-mono); cursor: pointer; }
    .modal-body { margin-top: 18px; color: var(--muted); line-height: 1.8; font-size: 14px; }
  </style>
</head>
<body>
  <div class="stage-fixed" aria-hidden="true">
    ${webglCanvas}
    <canvas id="sculpture-canvas"></canvas>
  </div>
  <div class="hud-layer" aria-hidden="true">
    <span class="hud-cross hud-tl"></span>
    <span class="hud-cross hud-tr"></span>
    <span class="hud-cross hud-bl"></span>
    <span class="hud-cross hud-br"></span>
    <div class="hud-readout">
      <span>CAM Z: <strong id="hud-z">-12.0m</strong></span>
      <span>LENS: <strong id="hud-lens">50mm</strong></span>
      <span>XY: <strong id="hud-xy">0.50 / 0.50</strong></span>
    </div>
  </div>
  <header class="topbar">
    <div class="brand"><span class="brand-dot"></span>${brand}</div>
    <nav class="nav">
      ${showChapters ? `<a href="#chapters">DEPTH 章节</a>` : ""}
      ${showShowcase ? `<a href="#showcase">ARCHIVE 展陈</a>` : ""}
      ${showCta ? `<a href="#cta">COMMISSION 委托</a>` : ""}
    </nav>
  </header>
  <main>
    ${heroHtml}
    ${chaptersHtml}
    ${showcaseHtml}
    ${ctaHtml}
  </main>
  <div class="modal-backdrop" id="sp-modal" role="dialog" aria-modal="true">
    <div class="modal-box">
      <div class="modal-head">
        <div>
          <div class="sp-kicker" id="sp-modal-code">ARCHIVE</div>
          <h3 id="sp-modal-title" style="margin:0;font-size:22px;"></h3>
        </div>
        <button type="button" class="modal-close" id="sp-modal-close">ESC</button>
      </div>
      <p class="modal-body" id="sp-modal-desc"></p>
    </div>
  </div>

  <script>
    (function () {
      var SPEED = ${speed.toFixed(2)};
      var ACCENT = ${JSON.stringify(accent)};
      ${config.enableWebGL ? buildInlineWebGLScript("spatial-3d", accent, speed) : ""}

      // Persistent 3D Wireframe Architectural Sculpture Engine (Canvas 2D perspective projection)
      var sc = document.getElementById("sculpture-canvas");
      var ctx = sc ? sc.getContext("2d") : null;
      var rigMode = "ortho";
      var mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
      var scrollProgress = 0;

      var hudZ = document.getElementById("hud-z");
      var hudLens = document.getElementById("hud-lens");
      var hudXY = document.getElementById("hud-xy");

      window.addEventListener("pointermove", function (e) {
        mouse.tx = e.clientX / Math.max(window.innerWidth, 1);
        mouse.ty = e.clientY / Math.max(window.innerHeight, 1);
        if (hudXY) hudXY.textContent = mouse.tx.toFixed(2) + " / " + mouse.ty.toFixed(2);
      }, { passive: true });

      window.addEventListener("scroll", function () {
        var maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        scrollProgress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
        if (hudZ) hudZ.textContent = "-" + (12 + scrollProgress * 40).toFixed(1) + "m";
      }, { passive: true });

      if (sc && ctx) {
        var verts = [];
        var edges = [];
        // Nested octahedron + architectural cube frame
        var s1 = 1.0, s2 = 1.75;
        verts.push(
          [-s1,-s1,-s1],[s1,-s1,-s1],[s1,s1,-s1],[-s1,s1,-s1],
          [-s1,-s1,s1],[s1,-s1,s1],[s1,s1,s1],[-s1,s1,s1],
          [0,s2,0],[0,-s2,0],[s2,0,0],[-s2,0,0],[0,0,s2],[0,0,-s2]
        );
        edges.push(
          [0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7],
          [8,10],[8,11],[8,12],[8,13],[9,10],[9,11],[9,12],[9,13],[10,12],[12,11],[11,13],[13,10]
        );

        function resizeSc() {
          var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
          sc.width = Math.floor(window.innerWidth * dpr);
          sc.height = Math.floor(window.innerHeight * dpr);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        resizeSc();
        window.addEventListener("resize", resizeSc);

        var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        var t0 = performance.now();
        function drawSculpture(now) {
          requestAnimationFrame(drawSculpture);
          if (document.hidden) return;
          mouse.x += (mouse.tx - mouse.x) * 0.06;
          mouse.y += (mouse.ty - mouse.y) * 0.06;
          var t = reduced ? 0 : ((now - t0) / 1000) * 0.35 * SPEED;
          var w = window.innerWidth, h = window.innerHeight;
          ctx.clearRect(0, 0, w, h);

          var rigY = rigMode === "axon" ? 0.8 : rigMode === "low" ? -0.45 : 0.25;
          var rigScale = rigMode === "low" ? 1.25 : rigMode === "axon" ? 0.92 : 1.0;
          var ay = t + scrollProgress * 2.4 + (mouse.x - 0.5) * 0.9;
          var ax = rigY + scrollProgress * 0.6 + (mouse.y - 0.5) * 0.6;
          var camZ = 4.8 - scrollProgress * 1.6;
          var fov = Math.min(w, h) * 0.58 * rigScale;
          var cx = w * (w >= 900 ? 0.66 : 0.5);
          var cy = h * 0.5;

          var proj = verts.map(function (v) {
            var x = v[0], y = v[1], z = v[2];
            var x1 = x * Math.cos(ay) - z * Math.sin(ay);
            var z1 = x * Math.sin(ay) + z * Math.cos(ay);
            var y2 = y * Math.cos(ax) - z1 * Math.sin(ax);
            var z2 = y * Math.sin(ax) + z1 * Math.cos(ax);
            var scale = fov / Math.max(0.8, camZ + z2);
            return [cx + x1 * scale, cy + y2 * scale, z2];
          });

          ctx.lineWidth = 1;
          edges.forEach(function (e, idx) {
            var p1 = proj[e[0]], p2 = proj[e[1]];
            ctx.beginPath();
            ctx.moveTo(p1[0], p1[1]);
            ctx.lineTo(p2[0], p2[1]);
            ctx.strokeStyle = idx >= 12 ? ACCENT : "rgba(244,242,237,0.34)";
            ctx.globalAlpha = idx >= 12 ? 0.68 : 0.45;
            ctx.stroke();
          });
          ctx.globalAlpha = 1;
          proj.forEach(function (p, i) {
            ctx.fillStyle = i >= 8 ? ACCENT : "#F4F2ED";
            ctx.beginPath();
            ctx.arc(p[0], p[1], i >= 8 ? 3 : 2, 0, Math.PI * 2);
            ctx.fill();
          });
        }
        requestAnimationFrame(drawSculpture);
      }

      // Rig tabs
      document.querySelectorAll(".rig-tab").forEach(function (btn) {
        btn.addEventListener("click", function () {
          document.querySelectorAll(".rig-tab").forEach(function (b) { b.classList.remove("is-active"); });
          btn.classList.add("is-active");
          rigMode = btn.getAttribute("data-rig") || "ortho";
          if (hudLens) hudLens.textContent = rigMode === "axon" ? "35mm" : rigMode === "low" ? "24mm" : "50mm";
        });
      });

      // Modal
      var works = [
        { code: "ARCHIVE · 01", title: "光穹展厅 · 声学悬挑体量", desc: "以 28 米无柱悬挑结构承载实时光影与空间声场，网页端通过滚轮景深推拉还原从入口暗廊步入穹顶中庭的建筑压迫感与释怀感。" },
        { code: "ARCHIVE · 02", title: "黑曜棱镜 · 数字品牌旗舰", desc: "围绕核心多面体雕塑建立常驻 3D 摄影机轨迹，替代传统平铺图文页，访客平均停留时长提升 2.8 倍。" },
        { code: "ARCHIVE · 03", title: "静默回廊 · 建筑双年展数字馆", desc: "融合瑞士十字星标 HUD 与三机位实时切换，将实体建筑展陈完整转译为 60fps 浏览器零构建空间体验。" }
      ];
      var modal = document.getElementById("sp-modal");
      var mCode = document.getElementById("sp-modal-code");
      var mTitle = document.getElementById("sp-modal-title");
      var mDesc = document.getElementById("sp-modal-desc");
      function closeModal() { if (modal) modal.classList.remove("is-open"); }
      document.querySelectorAll(".work-tile").forEach(function (tile) {
        tile.addEventListener("click", function () {
          var w = works[Number(tile.getAttribute("data-work") || 0)] || works[0];
          if (mCode) mCode.textContent = w.code;
          if (mTitle) mTitle.textContent = w.title;
          if (mDesc) mDesc.textContent = w.desc;
          if (modal) modal.classList.add("is-open");
        });
      });
      var closeBtn = document.getElementById("sp-modal-close");
      if (closeBtn) closeBtn.addEventListener("click", closeModal);
      if (modal) modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeModal(); });

      // Magnetic buttons
      document.querySelectorAll(".js-magnetic").forEach(function (el) {
        el.addEventListener("pointermove", function (e) {
          var r = el.getBoundingClientRect();
          var dx = (e.clientX - (r.left + r.width / 2)) * 0.24;
          var dy = (e.clientY - (r.top + r.height / 2)) * 0.24;
          el.style.transform = "translate(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px)";
        });
        el.addEventListener("pointerleave", function () { el.style.transform = "translate(0,0)"; });
      });

      function segmentChinese(text) {
        if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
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
          var lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true });
          if (hasGsap && hasST) {
            lenis.on("scroll", window.ScrollTrigger.update);
            window.gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
            window.gsap.ticker.lagSmoothing(0);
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
                yPercent: 108, opacity: 0, duration: 0.9 / SPEED, stagger: 0.042 / SPEED, ease: "power3.out"
              });
            }
          });
        });
      };
    })();
  </script>
  ${buildDomesticCdnLoader()}
</body>
</html>`;
}

function buildInfinitePortfolioStandaloneHtml(config: TemplateConfig): string {
  const brand = escapeHtml(config.brandName || "异维工坊 / DERIVA LAB");
  const title = escapeHtml(
    config.heroTitle || "打破垂直翻页，自由拖拽探索的 2.5D 作品画布"
  );
  const subtitle = escapeHtml(
    config.heroSubtitle ||
      "按住画布任意拖拽平移，使用缩放按钮或滚轮缩放视角，点击散落在工作台上的作品卡片即可展开完整策展档案。"
  );
  const cta = escapeHtml(config.ctaText || "发起合作或下载简历");
  const accent = sanitizeColor(config.accentColor, "#D94E28");
  const speed = clampSpeed(config.motionSpeed);
  const showCanvas = isEnabled(config.enabledSections, "canvas");
  const showDossier = isEnabled(config.enabledSections, "dossier");
  const showContact = isEnabled(config.enabledSections, "contact");

  const webglCanvas = config.enableWebGL
    ? `<canvas id="ambient-webgl" aria-hidden="true"></canvas>`
    : "";

  const canvasHtml = showCanvas
    ? `
    <section class="ip-stage-wrap" id="canvas">
      ${webglCanvas}
      <div class="ip-overlay-head">
        <div>
          <div class="ip-kicker">2.5D INFINITE WORKSPACE · DRAG &amp; ZOOM</div>
          <h1 class="ip-title js-cjk-reveal">${title}</h1>
          <p class="ip-sub">${subtitle}</p>
        </div>
        <div class="ip-controls">
          <div class="ip-filters">
            <button type="button" class="ip-chip is-active" data-cat="all">全部作品</button>
            <button type="button" class="ip-chip" data-cat="spatial">空间交互</button>
            <button type="button" class="ip-chip" data-cat="object">器物硬件</button>
            <button type="button" class="ip-chip" data-cat="editorial">出版视觉</button>
          </div>
          <div class="ip-zoom-bar">
            <button type="button" id="zoom-out">−</button>
            <span id="zoom-readout">100%</span>
            <button type="button" id="zoom-in">+</button>
            <button type="button" id="zoom-reset">复位</button>
          </div>
        </div>
      </div>

      <div class="ip-viewport" id="ip-viewport">
        <div class="ip-world" id="ip-world">
          <article class="ip-card" data-cat="spatial" data-idx="0" style="left:80px;top:60px;transform:rotate(-2deg);">
            <div class="ip-thumb" style="background:linear-gradient(135deg,#1A1918,${accent});"><span>01 / SPATIAL</span></div>
            <h3>Gufram 精神 · 可玩雕塑展厅</h3>
            <p>WebGL 物理材质 / 2026</p>
          </article>
          <article class="ip-card" data-cat="object" data-idx="1" style="left:410px;top:30px;transform:rotate(1.8deg);">
            <div class="ip-thumb" style="background:linear-gradient(135deg,#25282B,#586068);"><span>02 / OBJECT</span></div>
            <h3>声律 SL-01 工业声学控制台</h3>
            <p>3D 硬件交互 / 2026</p>
          </article>
          <article class="ip-card" data-cat="editorial" data-idx="2" style="left:740px;top:95px;transform:rotate(-1.2deg);">
            <div class="ip-thumb" style="background:linear-gradient(135deg,#2E2722,#9B7E62);"><span>03 / EDITORIAL</span></div>
            <h3>器物志 · 中文排印互动季刊</h3>
            <p>Intl.Segmenter / 2025</p>
          </article>
          <article class="ip-card" data-cat="spatial" data-idx="3" style="left:210px;top:340px;transform:rotate(1.4deg);">
            <div class="ip-thumb" style="background:linear-gradient(135deg,#121822,#2B4C7E);"><span>04 / SPATIAL</span></div>
            <h3>筑境空间 · 瑞士三层图纸漫游</h3>
            <p>建筑可视化 / 2025</p>
          </article>
          <article class="ip-card" data-cat="object" data-idx="4" style="left:570px;top:360px;transform:rotate(-2.2deg);">
            <div class="ip-thumb" style="background:linear-gradient(135deg,#1C1C1E,${accent});"><span>05 / OBJECT</span></div>
            <h3>触感合成器 · 浏览器微音效引擎</h3>
            <p>Web Audio API / 2026</p>
          </article>
        </div>
        <div class="ip-hud" id="ip-hud">X: 0 · Y: 0 · 按住拖拽画布</div>
      </div>
    </section>`
    : "";

  const dossierHtml = showDossier
    ? `
    <section class="ip-dossier" id="dossier">
      <div class="container">
        <div class="ip-kicker">02 / PLAYABLE DOSSIER &amp; EXPERIENCE</div>
        <h2 class="ip-h2">触感互动简历与能力坐标</h2>
        <div class="dossier-grid">
          <div class="timeline-list" id="timeline-list">
            <button type="button" class="tl-item is-active" data-tl="0">
              <span>2024 — 2026</span><strong>首席创意技术总监 · 异维工坊</strong>
            </button>
            <button type="button" class="tl-item" data-tl="1">
              <span>2022 — 2024</span><strong>高级动效工程师 · 光影数字旗舰</strong>
            </button>
            <button type="button" class="tl-item" data-tl="2">
              <span>2019 — 2022</span><strong>交互设计师 · 独立出版与空间实验室</strong>
            </button>
          </div>
          <div class="dossier-detail" id="dossier-detail">
            <div class="ip-kicker" id="tl-period">2024 — 2026</div>
            <h3 id="tl-role">首席创意技术总监 · 异维工坊</h3>
            <p id="tl-desc">主导电影级非 PPT 交互画布与 WebGL 实时空间站研发，沉淀中文分词动效引擎与单文件零构建交付体系。</p>
            <div class="skill-pills">
              <span>WebGL / GLSL</span><span>GSAP + Lenis</span><span>2.5D Canvas</span><span>Web Audio 合成</span><span>中文排版工程</span>
            </div>
          </div>
        </div>
      </div>
    </section>`
    : "";

  const contactHtml = showContact
    ? `
    <section class="ip-contact" id="contact">
      <div class="container ip-contact-box">
        <div class="ip-kicker">03 / STUDIO DISPATCH</div>
        <h2 class="ip-h2">让我们一起做一件真正好玩、能被记住的网页</h2>
        <div class="ip-contact-actions">
          <button type="button" class="ip-btn js-magnetic" id="ip-cta-btn"><span>${cta}</span><span>↗</span></button>
          <button type="button" class="ip-btn-ghost" id="copy-mail">复制邮箱：studio@deriva.design</button>
        </div>
        <footer class="ip-footer">
          <span>© ${new Date().getFullYear()} ${brand}</span>
          <span>Infinite 2.5D Portfolio · Motion Studio V3</span>
        </footer>
      </div>
    </section>`
    : "";

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${brand} — 2.5D 无限画布作品集</title>
  <style>
    :root {
      --bg: #EFECE6;
      --card: #FAF8F4;
      --ink: #141413;
      --muted: #5F5B54;
      --line: rgba(20, 20, 19, 0.14);
      --accent: ${accent};
      --font-sans: "PingFang SC", "HarmonyOS Sans SC", "MiSans", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif;
      --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0; background: var(--bg); color: var(--ink);
      font-family: var(--font-sans); -webkit-font-smoothing: antialiased; overflow-x: clip;
    }
    a { color: inherit; text-decoration: none; }
    .container { width: min(1240px, 100%); margin: 0 auto; padding: 0 clamp(20px, 4vw, 48px); }
    .topbar {
      position: sticky; top: 0; z-index: 40;
      display: flex; justify-content: space-between; align-items: center;
      padding: 16px clamp(20px, 4vw, 48px);
      background: rgba(239, 236, 230, 0.86); backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--line);
    }
    .brand { font-weight: 700; font-size: 14px; letter-spacing: 0.06em; display: inline-flex; align-items: center; gap: 9px; }
    .brand-dot { width: 9px; height: 9px; border-radius: 50%; background: var(--accent); display: inline-block; }
    .nav { display: flex; gap: 22px; font-size: 13px; color: var(--muted); }
    .nav a:hover { color: var(--ink); }
    @media (max-width: 767px) { .nav { display: none; } }

    .ip-stage-wrap { position: relative; padding: 32px clamp(20px, 4vw, 48px) 48px; border-bottom: 1px solid var(--line); overflow: hidden; }
    #ambient-webgl { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 0; opacity: 0.7; }
    .ip-overlay-head { position: relative; z-index: 2; display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 20px; margin-bottom: 24px; }
    .ip-kicker { font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.16em; color: var(--accent); margin-bottom: 10px; }
    .ip-title { margin: 0; font-size: clamp(28px, 4.2vw, 54px); line-height: 1.1; max-width: 18ch; }
    .cjk-mask { display: inline-block; overflow: hidden; vertical-align: bottom; }
    .cjk-word { display: inline-block; will-change: transform, opacity; }
    .ip-sub { margin: 12px 0 0; max-width: 52ch; color: var(--muted); font-size: 14px; line-height: 1.7; }
    .ip-controls { display: flex; flex-direction: column; align-items: flex-end; gap: 10px; }
    .ip-filters, .ip-zoom-bar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    .ip-chip, .ip-zoom-bar button {
      padding: 7px 13px; border: 1px solid var(--line); background: var(--card); color: var(--ink);
      font-size: 12px; cursor: pointer; transition: all 0.2s ease;
    }
    .ip-chip.is-active, .ip-chip:hover, .ip-zoom-bar button:hover { border-color: var(--accent); background: var(--accent); color: #fff; }
    #zoom-readout { font-family: var(--font-mono); font-size: 12px; min-width: 48px; text-align: center; }

    .ip-viewport {
      position: relative; z-index: 2; height: min(68vh, 620px); min-height: 440px;
      border: 1px solid var(--line); background-color: rgba(250, 248, 244, 0.72);
      background-image: radial-gradient(rgba(20,20,19,0.18) 1px, transparent 1px);
      background-size: 24px 24px; overflow: hidden; cursor: grab; touch-action: none; user-select: none;
    }
    .ip-viewport:active { cursor: grabbing; }
    .ip-world { position: absolute; left: 0; top: 0; width: 1120px; height: 680px; transform-origin: 0 0; will-change: transform; }
    .ip-card {
      position: absolute; width: 270px; padding: 14px; background: var(--card);
      border: 1px solid var(--line); box-shadow: 0 14px 32px rgba(20,20,19,0.08);
      cursor: pointer; transition: box-shadow 0.25s ease, opacity 0.25s ease;
    }
    .ip-card:hover { box-shadow: 0 22px 44px rgba(20,20,19,0.16); border-color: var(--accent); }
    .ip-card.is-dimmed { opacity: 0.22; }
    .ip-thumb {
      height: 150px; display: flex; align-items: flex-end; padding: 12px;
      color: rgba(255,255,255,0.88); font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.14em;
    }
    .ip-card h3 { margin: 12px 0 4px; font-size: 16px; }
    .ip-card p { margin: 0; font-size: 12px; color: var(--muted); }
    .ip-hud {
      position: absolute; left: 14px; bottom: 14px; padding: 6px 12px;
      background: rgba(20,20,19,0.84); color: #FAF8F4; font-family: var(--font-mono); font-size: 11px;
      pointer-events: none;
    }

    .ip-dossier { padding: 88px 0; border-bottom: 1px solid var(--line); }
    .ip-h2 { margin: 0 0 32px; font-size: clamp(26px, 3.6vw, 44px); }
    .dossier-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 28px; }
    .timeline-list { display: flex; flex-direction: column; gap: 10px; }
    .tl-item {
      display: flex; flex-direction: column; gap: 4px; padding: 18px 20px; text-align: left;
      border: 1px solid var(--line); background: var(--card); cursor: pointer; transition: all 0.2s ease;
    }
    .tl-item span { font-family: var(--font-mono); font-size: 11px; color: var(--muted); }
    .tl-item.is-active, .tl-item:hover { border-color: var(--accent); transform: translateX(4px); }
    .dossier-detail { padding: 28px; border: 1px solid var(--line); background: var(--card); }
    .dossier-detail h3 { margin: 6px 0 12px; font-size: 22px; }
    .dossier-detail p { margin: 0 0 20px; color: var(--muted); line-height: 1.8; font-size: 14px; }
    .skill-pills { display: flex; flex-wrap: wrap; gap: 8px; }
    .skill-pills span { padding: 6px 12px; border: 1px solid var(--line); font-size: 12px; background: var(--bg); }

    .ip-contact { padding: 88px 0 56px; }
    .ip-contact-actions { display: flex; flex-wrap: wrap; gap: 14px; align-items: center; }
    .ip-btn {
      display: inline-flex; align-items: center; gap: 10px; padding: 15px 28px;
      border: 1px solid var(--ink); background: var(--ink); color: #FAF8F4;
      font-weight: 600; font-size: 14px; cursor: pointer; will-change: transform;
    }
    .ip-btn:hover { background: var(--accent); border-color: var(--accent); }
    .ip-btn-ghost { padding: 15px 22px; border: 1px solid var(--line); background: var(--card); color: var(--ink); font-size: 13px; cursor: pointer; }
    .ip-footer {
      margin-top: 56px; padding-top: 22px; border-top: 1px solid var(--line);
      display: flex; justify-content: space-between; flex-wrap: wrap; gap: 12px;
      font-family: var(--font-mono); font-size: 11px; color: var(--muted);
    }

    .modal-backdrop { position: fixed; inset: 0; z-index: 80; background: rgba(20,20,19,0.72); display: none; align-items: center; justify-content: center; padding: 20px; }
    .modal-backdrop.is-open { display: flex; }
    .modal-box { width: min(520px, 100%); background: var(--card); border: 1px solid var(--line); padding: 28px; }
  </style>
</head>
<body>
  <header class="topbar">
    <div class="brand"><span class="brand-dot"></span>${brand}</div>
    <nav class="nav">
      ${showCanvas ? `<a href="#canvas">2.5D 画布</a>` : ""}
      ${showDossier ? `<a href="#dossier">互动履历</a>` : ""}
      ${showContact ? `<a href="#contact">联系合作</a>` : ""}
    </nav>
  </header>
  <main>
    ${canvasHtml}
    ${dossierHtml}
    ${contactHtml}
  </main>
  <div class="modal-backdrop" id="ip-modal" role="dialog" aria-modal="true">
    <div class="modal-box">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
        <div>
          <div class="ip-kicker" id="ip-m-tag">PROJECT</div>
          <h3 id="ip-m-title" style="margin:0;font-size:22px;"></h3>
        </div>
        <button type="button" id="ip-m-close" style="border:1px solid var(--line);background:transparent;padding:6px 10px;cursor:pointer;">ESC</button>
      </div>
      <p id="ip-m-desc" style="margin:16px 0 0;color:var(--muted);line-height:1.8;font-size:14px;"></p>
    </div>
  </div>

  <script>
    (function () {
      var SPEED = ${speed.toFixed(2)};
      ${config.enableWebGL ? buildInlineWebGLScript("infinite-portfolio", accent, speed) : ""}

      // 2.5D Infinite Drag & Zoom Canvas
      var viewport = document.getElementById("ip-viewport");
      var world = document.getElementById("ip-world");
      var hud = document.getElementById("ip-hud");
      var zoomLabel = document.getElementById("zoom-readout");
      var state = { x: 24, y: 16, scale: 1, dragging: false, sx: 0, sy: 0, moved: false };

      function applyTransform() {
        if (world) world.style.transform = "translate3d(" + state.x.toFixed(1) + "px," + state.y.toFixed(1) + "px,0) scale(" + state.scale.toFixed(2) + ")";
        if (hud) hud.textContent = "X: " + Math.round(state.x) + " · Y: " + Math.round(state.y) + " · ZOOM " + Math.round(state.scale * 100) + "%";
        if (zoomLabel) zoomLabel.textContent = Math.round(state.scale * 100) + "%";
      }
      applyTransform();

      if (viewport) {
        viewport.addEventListener("pointerdown", function (e) {
          state.dragging = true; state.moved = false;
          state.sx = e.clientX - state.x; state.sy = e.clientY - state.y;
          viewport.setPointerCapture && viewport.setPointerCapture(e.pointerId);
        });
        viewport.addEventListener("pointermove", function (e) {
          if (!state.dragging) return;
          var nx = e.clientX - state.sx, ny = e.clientY - state.sy;
          if (Math.hypot(nx - state.x, ny - state.y) > 4) state.moved = true;
          state.x = nx; state.y = ny;
          applyTransform();
        });
        viewport.addEventListener("pointerup", function () { state.dragging = false; });
        viewport.addEventListener("wheel", function (e) {
          if (!e.ctrlKey && !e.metaKey) return;
          e.preventDefault();
          state.scale = Math.max(0.6, Math.min(1.6, state.scale - e.deltaY * 0.0015));
          applyTransform();
        }, { passive: false });
      }
      var zIn = document.getElementById("zoom-in");
      var zOut = document.getElementById("zoom-out");
      var zReset = document.getElementById("zoom-reset");
      if (zIn) zIn.addEventListener("click", function () { state.scale = Math.min(1.6, state.scale + 0.15); applyTransform(); });
      if (zOut) zOut.addEventListener("click", function () { state.scale = Math.max(0.6, state.scale - 0.15); applyTransform(); });
      if (zReset) zReset.addEventListener("click", function () { state.x = 24; state.y = 16; state.scale = 1; applyTransform(); });

      // Category filter
      document.querySelectorAll(".ip-chip").forEach(function (chip) {
        chip.addEventListener("click", function () {
          document.querySelectorAll(".ip-chip").forEach(function (c) { c.classList.remove("is-active"); });
          chip.classList.add("is-active");
          var cat = chip.getAttribute("data-cat");
          document.querySelectorAll(".ip-card").forEach(function (card) {
            var match = cat === "all" || card.getAttribute("data-cat") === cat;
            card.classList.toggle("is-dimmed", !match);
          });
        });
      });

      // Card detail modal
      var projects = [
        { tag: "01 / SPATIAL", title: "Gufram 精神 · 可玩雕塑展厅", desc: "打破垂直滚动惯性，在浏览器工作台上以 2.5D 自由散落的方式陈列雕塑作品，支持任意拖拽与缩放检视。" },
        { tag: "02 / OBJECT", title: "声律 SL-01 工业声学控制台", desc: "受博朗工业设计启发，融合金属拉丝饰面实时切换与声学频响读数联动。" },
        { tag: "03 / EDITORIAL", title: "器物志 · 中文排印互动季刊", desc: "基于 Intl.Segmenter 原生中文分词与象牙纸面排印，为当代手工艺打造沉浸式数字刊物。" },
        { tag: "04 / SPATIAL", title: "筑境空间 · 瑞士三层图纸漫游", desc: "以 1px 精密制图坐标与三层建筑平面交互切换，呈现清水混凝土空间的日照韵律。" },
        { tag: "05 / OBJECT", title: "触感合成器 · 浏览器微音效引擎", desc: "零外部音频文件，纯 Web Audio API 实时合成清脆物理按压与阻尼微音效。" }
      ];
      var modal = document.getElementById("ip-modal");
      document.querySelectorAll(".ip-card").forEach(function (card) {
        card.addEventListener("click", function () {
          if (state.moved) return;
          var p = projects[Number(card.getAttribute("data-idx") || 0)] || projects[0];
          document.getElementById("ip-m-tag").textContent = p.tag;
          document.getElementById("ip-m-title").textContent = p.title;
          document.getElementById("ip-m-desc").textContent = p.desc;
          modal.classList.add("is-open");
        });
      });
      var mClose = document.getElementById("ip-m-close");
      if (mClose) mClose.addEventListener("click", function () { modal.classList.remove("is-open"); });
      if (modal) modal.addEventListener("click", function (e) { if (e.target === modal) modal.classList.remove("is-open"); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && modal) modal.classList.remove("is-open"); });

      // Interactive dossier timeline
      var timeline = [
        { period: "2024 — 2026", role: "首席创意技术总监 · 异维工坊", desc: "主导电影级非 PPT 交互画布与 WebGL 实时空间站研发，沉淀中文分词动效引擎与单文件零构建交付体系。" },
        { period: "2022 — 2024", role: "高级动效工程师 · 光影数字旗舰", desc: "负责 12+ 国际与本土品牌旗舰网站上线，建立 GSAP ScrollTrigger + Lenis 严苛 60fps 动效工程规范。" },
        { period: "2019 — 2022", role: "交互设计师 · 独立出版与空间实验室", desc: "探索印刷网格与数字屏幕的跨界语言，作品入选多项国际数字设计年度展。" }
      ];
      document.querySelectorAll(".tl-item").forEach(function (btn) {
        btn.addEventListener("click", function () {
          document.querySelectorAll(".tl-item").forEach(function (b) { b.classList.remove("is-active"); });
          btn.classList.add("is-active");
          var t = timeline[Number(btn.getAttribute("data-tl") || 0)] || timeline[0];
          document.getElementById("tl-period").textContent = t.period;
          document.getElementById("tl-role").textContent = t.role;
          document.getElementById("tl-desc").textContent = t.desc;
        });
      });

      var copyBtn = document.getElementById("copy-mail");
      if (copyBtn) {
        copyBtn.addEventListener("click", function () {
          if (navigator.clipboard) navigator.clipboard.writeText("studio@deriva.design").catch(function () {});
          copyBtn.textContent = "已复制：studio@deriva.design";
          setTimeout(function () { copyBtn.textContent = "复制邮箱：studio@deriva.design"; }, 2000);
        });
      }

      document.querySelectorAll(".js-magnetic").forEach(function (el) {
        el.addEventListener("pointermove", function (e) {
          var r = el.getBoundingClientRect();
          el.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * 0.22).toFixed(1) + "px," + ((e.clientY - r.top - r.height / 2) * 0.22).toFixed(1) + "px)";
        });
        el.addEventListener("pointerleave", function () { el.style.transform = "translate(0,0)"; });
      });

      function segmentChinese(text) {
        if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
          var seg = new Intl.Segmenter("zh-CN", { granularity: "word" });
          return Array.from(seg.segment(text), function (s) { return s.segment; });
        }
        return Array.from(text);
      }

      window.__initMotionRuntime = function () {
        var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        var hasGsap = typeof window.gsap !== "undefined";
        var ready = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
        ready.then(function () {
          document.querySelectorAll(".js-cjk-reveal").forEach(function (el) {
            var parts = segmentChinese(el.textContent || "");
            el.innerHTML = parts.map(function (p) {
              return '<span class="cjk-mask"><span class="cjk-word">' + p.replace(/</g, "&lt;") + '</span></span>';
            }).join("");
            if (hasGsap && !reduced) {
              window.gsap.from(el.querySelectorAll(".cjk-word"), {
                yPercent: 108, opacity: 0, duration: 0.85 / SPEED, stagger: 0.038 / SPEED, ease: "power3.out"
              });
            }
          });
        });
      };
    })();
  </script>
  ${buildDomesticCdnLoader()}
</body>
</html>`;
}

function buildInteractivePitchStandaloneHtml(config: TemplateConfig): string {
  const brand = escapeHtml(config.brandName || "星图纪元 / ATLAS PITCH");
  const title = escapeHtml(
    config.heroTitle || "以实时 3D 飞线地球与数据叙事，重塑融资路演与年报"
  );
  const subtitle = escapeHtml(
    config.heroSubtitle ||
      "告别静态 PDF 幻灯片：拖拽旋转全球节点脉冲飞线，实时切换多情景财务模型与季度里程碑，让投资人直接交互验证增长逻辑。"
  );
  const cta = escapeHtml(config.ctaText || "预约投资人私享路演");
  const accent = sanitizeColor(config.accentColor, "#38BDF8");
  const speed = clampSpeed(config.motionSpeed);
  const showHero = isEnabled(config.enabledSections, "hero");
  const showGlobe = isEnabled(config.enabledSections, "globe");
  const showMetrics = isEnabled(config.enabledSections, "metrics");
  const showRoadmap = isEnabled(config.enabledSections, "roadmap");
  const showCta = isEnabled(config.enabledSections, "cta");

  const webglCanvas = config.enableWebGL
    ? `<canvas id="ambient-webgl" aria-hidden="true"></canvas>`
    : "";

  const heroHtml = showHero
    ? `
    <section class="pt-hero" id="hero">
      ${webglCanvas}
      <div class="container pt-hero-inner">
        <div class="pt-badge">SERIES B · INTERACTIVE DATA STORY &amp; ANNUAL REPORT</div>
        <h1 class="pt-title js-cjk-reveal">${title}</h1>
        <p class="pt-sub">${subtitle}</p>
        <div class="pt-hero-kpis">
          <div><span>ARR 年化经常性收入</span><strong>¥1.84 亿</strong></div>
          <div><span>净美元留存率 NDR</span><strong>138%</strong></div>
          <div><span>全球实时边缘节点</span><strong>42 城</strong></div>
        </div>
        <a href="#${showGlobe ? "globe" : showMetrics ? "metrics" : "cta"}" class="pt-btn js-magnetic">
          <span>${cta}</span><span>→</span>
        </a>
      </div>
    </section>`
    : "";

  const globeHtml = showGlobe
    ? `
    <section class="pt-globe" id="globe">
      <div class="container">
        <div class="pt-sec-head">
          <div>
            <div class="pt-kicker">01 / GLOBAL PULSE NETWORK</div>
            <h2 class="pt-h2">3D 脉冲飞线地球（拖拽旋转）</h2>
          </div>
          <div class="pt-tabs">
            <button type="button" class="pt-tab is-active" data-region="global">全球总览</button>
            <button type="button" class="pt-tab" data-region="apac">亚太核心</button>
            <button type="button" class="pt-tab" data-region="west">欧美枢纽</button>
          </div>
        </div>
        <div class="globe-layout">
          <div class="globe-stage">
            <canvas id="pitch-globe" width="520" height="520"></canvas>
            <span class="globe-hint">按住鼠标左右拖拽旋转地球</span>
          </div>
          <div class="globe-stats" id="globe-stats">
            <div class="stat-row"><span>当前监测区域</span><strong id="g-region">全球 42 边缘核心节点</strong></div>
            <div class="stat-row"><span>日均跨区调度请求</span><strong id="g-req">18.6 亿次 / 日</strong></div>
            <div class="stat-row"><span>平均跨洲飞线延迟</span><strong id="g-lat">34.2 ms</strong></div>
            <div class="stat-row"><span>主力核心节点</span><strong id="g-nodes">上海 · 新加坡 · 东京 · 法兰克福 · 旧金山</strong></div>
          </div>
        </div>
      </div>
    </section>`
    : "";

  const metricsHtml = showMetrics
    ? `
    <section class="pt-metrics" id="metrics">
      <div class="container">
        <div class="pt-sec-head">
          <div>
            <div class="pt-kicker">02 / SCENARIO FINANCIAL MODEL</div>
            <h2 class="pt-h2">多情景增长预测看板</h2>
          </div>
          <div class="pt-tabs">
            <button type="button" class="sc-tab" data-sc="conservative">保守情景</button>
            <button type="button" class="sc-tab is-active" data-sc="base">基准情景</button>
            <button type="button" class="sc-tab" data-sc="hyper">爆发增长</button>
          </div>
        </div>
        <div class="metrics-cards">
          <div class="m-card"><span>2027E 预计 ARR</span><strong id="m-arr">¥3.60 亿</strong></div>
          <div class="m-card"><span>毛利率 Gross Margin</span><strong id="m-gm">81.4%</strong></div>
          <div class="m-card"><span>付费企业客户</span><strong id="m-cust">1,420 家</strong></div>
        </div>
        <div class="bar-chart" id="bar-chart">
          <div class="bar-col"><div class="bar-fill" data-bar="0" style="height:34%"></div><span>2024</span></div>
          <div class="bar-col"><div class="bar-fill" data-bar="1" style="height:52%"></div><span>2025</span></div>
          <div class="bar-col"><div class="bar-fill" data-bar="2" style="height:74%"></div><span>2026</span></div>
          <div class="bar-col"><div class="bar-fill" data-bar="3" style="height:92%"></div><span>2027E</span></div>
        </div>
      </div>
    </section>`
    : "";

  const roadmapHtml = showRoadmap
    ? `
    <section class="pt-roadmap" id="roadmap">
      <div class="container">
        <div class="pt-kicker">03 / EXECUTION ROADMAP</div>
        <h2 class="pt-h2">季度演进路线图</h2>
        <div class="rm-grid">
          <button type="button" class="rm-node is-active" data-rm="0"><span>Q1 2026</span><strong>多模态数据引擎 v3 发布</strong></button>
          <button type="button" class="rm-node" data-rm="1"><span>Q2 2026</span><strong>亚太 12 城边缘集群扩容</strong></button>
          <button type="button" class="rm-node" data-rm="2"><span>Q3 2026</span><strong>金融级合规与私有化交付</strong></button>
          <button type="button" class="rm-node" data-rm="3"><span>Q4 2026</span><strong>海外生态伙伴计划上线</strong></button>
        </div>
        <p class="rm-detail" id="rm-detail">完成核心实时渲染与数据流编排引擎升级，单集群吞吐量提升 3.4 倍，支撑千万级并发交互查询。</p>
      </div>
    </section>`
    : "";

  const ctaHtml = showCta
    ? `
    <section class="pt-cta" id="cta">
      <div class="container pt-cta-box">
        <div class="pt-kicker">04 / INVESTOR RELATIONS</div>
        <h2 class="pt-h2">获取完整数据室权限与创始人一对一路演</h2>
        <button type="button" class="pt-btn js-magnetic" id="pt-cta-btn"><span>${cta}</span><span>→</span></button>
        <footer class="pt-footer">
          <span>© ${new Date().getFullYear()} ${brand}</span>
          <span>Interactive Data Pitch · Motion Studio V3</span>
        </footer>
      </div>
    </section>`
    : "";

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${brand} — 互动数据叙事与 3D 飞线地球</title>
  <style>
    :root {
      --bg: #07090F;
      --panel: #0D121E;
      --fg: #F8FAFC;
      --muted: #94A3B8;
      --line: rgba(148, 163, 184, 0.16);
      --accent: ${accent};
      --font-sans: "PingFang SC", "HarmonyOS Sans SC", "MiSans", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif;
      --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0; background: var(--bg); color: var(--fg);
      font-family: var(--font-sans); -webkit-font-smoothing: antialiased; overflow-x: clip;
    }
    a { color: inherit; text-decoration: none; }
    .container { width: min(1200px, 100%); margin: 0 auto; padding: 0 clamp(20px, 4vw, 48px); }
    .topbar {
      position: sticky; top: 0; z-index: 40;
      display: flex; justify-content: space-between; align-items: center;
      padding: 16px clamp(20px, 4vw, 48px);
      background: rgba(7, 9, 15, 0.84); backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--line);
    }
    .brand { font-weight: 700; font-size: 14px; letter-spacing: 0.08em; display: inline-flex; align-items: center; gap: 9px; }
    .brand-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--accent); display: inline-block; }
    .nav { display: flex; gap: 22px; font-size: 13px; color: var(--muted); }
    .nav a:hover { color: var(--fg); }
    @media (max-width: 767px) { .nav { display: none; } }

    .pt-hero { position: relative; padding: 112px 0 88px; overflow: hidden; border-bottom: 1px solid var(--line); }
    #ambient-webgl { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 0; }
    .pt-hero-inner { position: relative; z-index: 2; }
    .pt-badge {
      display: inline-block; padding: 6px 12px; border: 1px solid var(--line);
      font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.14em; color: var(--accent); margin-bottom: 20px;
    }
    .pt-title { margin: 0; font-size: clamp(34px, 5.5vw, 72px); line-height: 1.1; max-width: 18ch; }
    .cjk-mask { display: inline-block; overflow: hidden; vertical-align: bottom; }
    .cjk-word { display: inline-block; will-change: transform, opacity; }
    .pt-sub { margin: 20px 0 32px; max-width: 56ch; color: var(--muted); line-height: 1.75; font-size: 16px; }
    .pt-hero-kpis {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px;
      margin-bottom: 34px; max-width: 760px;
    }
    .pt-hero-kpis > div { padding: 18px; border: 1px solid var(--line); background: rgba(13,18,30,0.72); }
    .pt-hero-kpis span { display: block; font-size: 12px; color: var(--muted); margin-bottom: 6px; }
    .pt-hero-kpis strong { font-size: 26px; color: var(--fg); font-family: var(--font-mono); }
    .pt-btn {
      display: inline-flex; align-items: center; gap: 10px; padding: 15px 28px;
      border: 1px solid var(--accent); background: var(--accent); color: #07090F;
      font-weight: 700; font-size: 14px; cursor: pointer; will-change: transform;
    }

    .pt-kicker { font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.18em; color: var(--accent); margin-bottom: 10px; }
    .pt-h2 { margin: 0; font-size: clamp(26px, 3.6vw, 42px); }
    .pt-sec-head { display: flex; justify-content: space-between; align-items: flex-end; flex-wrap: wrap; gap: 18px; margin-bottom: 36px; }
    .pt-tabs { display: flex; flex-wrap: wrap; gap: 8px; }
    .pt-tab, .sc-tab {
      padding: 9px 16px; border: 1px solid var(--line); background: var(--panel); color: var(--muted);
      font-size: 13px; cursor: pointer; transition: all 0.2s ease;
    }
    .pt-tab.is-active, .sc-tab.is-active, .pt-tab:hover, .sc-tab:hover { border-color: var(--accent); color: var(--accent); }

    .pt-globe, .pt-metrics, .pt-roadmap { padding: 88px 0; border-bottom: 1px solid var(--line); }
    .globe-layout { display: grid; grid-template-columns: repeat(auto-fit, minmax(290px, 1fr)); gap: 32px; align-items: center; }
    .globe-stage {
      position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center;
      padding: 20px; border: 1px solid var(--line); background: var(--panel);
    }
    #pitch-globe { width: min(100%, 420px); height: auto; cursor: grab; touch-action: none; }
    #pitch-globe:active { cursor: grabbing; }
    .globe-hint { margin-top: 8px; font-family: var(--font-mono); font-size: 11px; color: var(--muted); }
    .globe-stats { display: flex; flex-direction: column; gap: 14px; }
    .stat-row { padding: 18px 20px; border: 1px solid var(--line); background: var(--panel); }
    .stat-row span { display: block; font-size: 12px; color: var(--muted); margin-bottom: 6px; }
    .stat-row strong { font-size: 18px; }

    .metrics-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-bottom: 28px; }
    .m-card { padding: 22px; border: 1px solid var(--line); background: var(--panel); }
    .m-card span { display: block; font-size: 12px; color: var(--muted); margin-bottom: 8px; }
    .m-card strong { font-size: 28px; font-family: var(--font-mono); color: var(--accent); }
    .bar-chart {
      height: 220px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; align-items: end;
      padding: 24px; border: 1px solid var(--line); background: var(--panel);
    }
    .bar-col { height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; gap: 10px; }
    .bar-fill { width: min(64px, 70%); background: linear-gradient(180deg, var(--accent), rgba(56,189,248,0.22)); transition: height 0.45s cubic-bezier(0.22,1,0.36,1); }
    .bar-col span { font-family: var(--font-mono); font-size: 12px; color: var(--muted); }

    .rm-grid { margin-top: 28px; display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 14px; }
    .rm-node {
      padding: 18px; text-align: left; border: 1px solid var(--line); background: var(--panel); color: var(--fg);
      cursor: pointer; display: flex; flex-direction: column; gap: 6px; transition: border-color 0.2s ease;
    }
    .rm-node span { font-family: var(--font-mono); font-size: 11px; color: var(--accent); }
    .rm-node.is-active, .rm-node:hover { border-color: var(--accent); }
    .rm-detail { margin: 22px 0 0; padding: 22px; border: 1px solid var(--line); background: var(--panel); color: var(--muted); line-height: 1.8; font-size: 14px; }

    .pt-cta { padding: 88px 0 56px; }
    .pt-cta-box { display: flex; flex-direction: column; align-items: flex-start; gap: 24px; }
    .pt-footer {
      width: 100%; margin-top: 40px; padding-top: 22px; border-top: 1px solid var(--line);
      display: flex; justify-content: space-between; flex-wrap: wrap; gap: 12px;
      font-family: var(--font-mono); font-size: 11px; color: var(--muted);
    }
  </style>
</head>
<body>
  <header class="topbar">
    <div class="brand"><span class="brand-dot"></span>${brand}</div>
    <nav class="nav">
      ${showGlobe ? `<a href="#globe">3D 飞线地球</a>` : ""}
      ${showMetrics ? `<a href="#metrics">多情景指标</a>` : ""}
      ${showRoadmap ? `<a href="#roadmap">路线图</a>` : ""}
      ${showCta ? `<a href="#cta">投资人预约</a>` : ""}
    </nav>
  </header>
  <main>
    ${heroHtml}
    ${globeHtml}
    ${metricsHtml}
    ${roadmapHtml}
    ${ctaHtml}
  </main>

  <script>
    (function () {
      var SPEED = ${speed.toFixed(2)};
      var ACCENT = ${JSON.stringify(accent)};
      ${config.enableWebGL ? buildInlineWebGLScript("interactive-pitch", accent, speed) : ""}

      // Interactive 3D Pulse Arc Globe (Canvas 2D orthographic sphere projection)
      var gc = document.getElementById("pitch-globe");
      var gctx = gc ? gc.getContext("2d") : null;
      var rotY = 0.4, targetRotY = 0.4, dragging = false, lastX = 0;

      if (gc && gctx) {
        gc.addEventListener("pointerdown", function (e) { dragging = true; lastX = e.clientX; });
        window.addEventListener("pointermove", function (e) {
          if (!dragging) return;
          targetRotY += (e.clientX - lastX) * 0.008;
          lastX = e.clientX;
        });
        window.addEventListener("pointerup", function () { dragging = false; });

        var cities = [
          { lat: 31.2, lon: 121.5 }, { lat: 35.7, lon: 139.7 }, { lat: 1.3, lon: 103.8 },
          { lat: 50.1, lon: 8.7 }, { lat: 37.8, lon: -122.4 }, { lat: 40.7, lon: -74.0 }
        ];
        var arcs = [[0,1],[0,2],[0,3],[1,4],[3,5],[2,3]];

        function to3D(lat, lon, r) {
          var phi = (90 - lat) * Math.PI / 180;
          var theta = (lon + 180) * Math.PI / 180 + rotY;
          return {
            x: -r * Math.sin(phi) * Math.cos(theta),
            y: r * Math.cos(phi),
            z: r * Math.sin(phi) * Math.sin(theta)
          };
        }

        var t0 = performance.now();
        var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        function renderGlobe(now) {
          requestAnimationFrame(renderGlobe);
          if (document.hidden) return;
          if (!dragging && !reduced) targetRotY += 0.003 * SPEED;
          rotY += (targetRotY - rotY) * 0.08;
          var w = gc.width, h = gc.height, cx = w / 2, cy = h / 2, r = w * 0.36;
          gctx.clearRect(0, 0, w, h);

          // Sphere outline & graticule
          gctx.beginPath(); gctx.arc(cx, cy, r, 0, Math.PI * 2);
          gctx.strokeStyle = "rgba(148,163,184,0.28)"; gctx.lineWidth = 1.5; gctx.stroke();

          for (var lat = -60; lat <= 60; lat += 30) {
            gctx.beginPath();
            for (var lon = -180; lon <= 180; lon += 10) {
              var pt = to3D(lat, lon, r);
              if (lon === -180) gctx.moveTo(cx + pt.x, cy - pt.y);
              else gctx.lineTo(cx + pt.x, cy - pt.y);
            }
            gctx.strokeStyle = "rgba(148,163,184,0.12)"; gctx.lineWidth = 1; gctx.stroke();
          }

          var pulse = ((now - t0) / 1400 * SPEED) % 1;
          arcs.forEach(function (pair, idx) {
            var a = to3D(cities[pair[0]].lat, cities[pair[0]].lon, r);
            var b = to3D(cities[pair[1]].lat, cities[pair[1]].lon, r);
            var mx = (a.x + b.x) * 0.5 * 1.28, my = (a.y + b.y) * 0.5 * 1.28;
            gctx.beginPath();
            gctx.moveTo(cx + a.x, cy - a.y);
            gctx.quadraticCurveTo(cx + mx, cy - my, cx + b.x, cy - b.y);
            gctx.strokeStyle = ACCENT;
            gctx.globalAlpha = 0.45;
            gctx.lineWidth = 1.6;
            gctx.stroke();

            var tt = (pulse + idx * 0.16) % 1;
            var px = (1 - tt) * (1 - tt) * a.x + 2 * (1 - tt) * tt * mx + tt * tt * b.x;
            var py = (1 - tt) * (1 - tt) * a.y + 2 * (1 - tt) * tt * my + tt * tt * b.y;
            gctx.globalAlpha = 1;
            gctx.fillStyle = "#FFFFFF";
            gctx.beginPath(); gctx.arc(cx + px, cy - py, 3, 0, Math.PI * 2); gctx.fill();
          });

          cities.forEach(function (c) {
            var p = to3D(c.lat, c.lon, r);
            if (p.z < -r * 0.25) return;
            gctx.fillStyle = ACCENT;
            gctx.beginPath(); gctx.arc(cx + p.x, cy - p.y, 4.5, 0, Math.PI * 2); gctx.fill();
          });
        }
        requestAnimationFrame(renderGlobe);
      }

      // Region tabs
      var regions = {
        global: { rot: 0.4, region: "全球 42 边缘核心节点", req: "18.6 亿次 / 日", lat: "34.2 ms", nodes: "上海 · 新加坡 · 东京 · 法兰克福 · 旧金山" },
        apac: { rot: -0.6, region: "亚太 18 边缘核心节点", req: "11.2 亿次 / 日", lat: "18.4 ms", nodes: "上海 · 北京 · 深圳 · 新加坡 · 东京" },
        west: { rot: 2.1, region: "欧美 24 边缘核心节点", req: "7.4 亿次 / 日", lat: "29.1 ms", nodes: "法兰克福 · 伦敦 · 旧金山 · 纽约" }
      };
      document.querySelectorAll(".pt-tab").forEach(function (btn) {
        btn.addEventListener("click", function () {
          document.querySelectorAll(".pt-tab").forEach(function (b) { b.classList.remove("is-active"); });
          btn.classList.add("is-active");
          var r = regions[btn.getAttribute("data-region") || "global"];
          targetRotY = r.rot;
          document.getElementById("g-region").textContent = r.region;
          document.getElementById("g-req").textContent = r.req;
          document.getElementById("g-lat").textContent = r.lat;
          document.getElementById("g-nodes").textContent = r.nodes;
        });
      });

      // Scenario model switcher
      var scenarios = {
        conservative: { arr: "¥2.65 亿", gm: "78.2%", cust: "1,080 家", bars: [34, 48, 62, 72] },
        base: { arr: "¥3.60 亿", gm: "81.4%", cust: "1,420 家", bars: [34, 52, 74, 92] },
        hyper: { arr: "¥4.85 亿", gm: "84.6%", cust: "1,960 家", bars: [34, 58, 84, 100] }
      };
      document.querySelectorAll(".sc-tab").forEach(function (btn) {
        btn.addEventListener("click", function () {
          document.querySelectorAll(".sc-tab").forEach(function (b) { b.classList.remove("is-active"); });
          btn.classList.add("is-active");
          var s = scenarios[btn.getAttribute("data-sc") || "base"];
          document.getElementById("m-arr").textContent = s.arr;
          document.getElementById("m-gm").textContent = s.gm;
          document.getElementById("m-cust").textContent = s.cust;
          document.querySelectorAll(".bar-fill").forEach(function (bar, i) {
            bar.style.height = (s.bars[i] || 50) + "%";
          });
        });
      });

      // Roadmap nodes
      var rmTexts = [
        "完成核心实时渲染与数据流编排引擎升级，单集群吞吐量提升 3.4 倍，支撑千万级并发交互查询。",
        "在亚太 12 个核心枢纽城市部署新一代低延迟节点，跨境数据同步 P99 降至 18ms 以内。",
        "通过 ISO 27001 与等保三级认证，面向金融与头部制造客户提供全栈私有化部署能力。",
        "启动北美与欧洲渠道伙伴计划，海外 ARR 占比预计于年底突破 35%。"
      ];
      document.querySelectorAll(".rm-node").forEach(function (btn) {
        btn.addEventListener("click", function () {
          document.querySelectorAll(".rm-node").forEach(function (b) { b.classList.remove("is-active"); });
          btn.classList.add("is-active");
          var d = document.getElementById("rm-detail");
          if (d) d.textContent = rmTexts[Number(btn.getAttribute("data-rm") || 0)] || rmTexts[0];
        });
      });

      document.querySelectorAll(".js-magnetic").forEach(function (el) {
        el.addEventListener("pointermove", function (e) {
          var r = el.getBoundingClientRect();
          el.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * 0.22).toFixed(1) + "px," + ((e.clientY - r.top - r.height / 2) * 0.22).toFixed(1) + "px)";
        });
        el.addEventListener("pointerleave", function () { el.style.transform = "translate(0,0)"; });
      });

      function segmentChinese(text) {
        if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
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
          var lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true });
          if (hasGsap && hasST) {
            lenis.on("scroll", window.ScrollTrigger.update);
            window.gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
            window.gsap.ticker.lagSmoothing(0);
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
                yPercent: 108, opacity: 0, duration: 0.85 / SPEED, stagger: 0.04 / SPEED, ease: "power3.out"
              });
            }
          });
        });
      };
    })();
  </script>
  ${buildDomesticCdnLoader()}
</body>
</html>`;
}

/**
 * Injects optional Whiteboard plugin enhancements into any generated standalone HTML:
 * - Serialized `window.__WHITEBOARD_PLUGINS__` config metadata
 * - Cinema opening curtain preloader when `config.plugins?.enablePreloader` is true
 * - Web Audio tactile micro-interaction sound engine & toggle when `config.plugins?.soundEnabled` is true
 */
function injectWhiteboardPluginRuntime(
  html: string,
  config: TemplateConfig
): string {
  const plugins = config.plugins;
  if (!plugins) return html;

  const brand = escapeHtml(config.brandName || "MOTION STUDIO");
  const accent = sanitizeColor(config.accentColor, "#FF4D2E");
  const speed = clampSpeed(config.motionSpeed);

  const preloaderStyleAndMarkup = plugins.enablePreloader
    ? `
  <style id="wb-preloader-style">
    .wb-preloader {
      position: fixed; inset: 0; z-index: 9999; pointer-events: all;
      display: flex; align-items: center; justify-content: center;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      transition: opacity 0.45s ease;
    }
    .wb-curtain-top, .wb-curtain-bot {
      position: absolute; left: 0; right: 0; height: 50%; background: #090A0D;
      transition: transform ${(0.75 / speed).toFixed(2)}s cubic-bezier(0.76, 0, 0.24, 1);
    }
    .wb-curtain-top { top: 0; }
    .wb-curtain-bot { bottom: 0; }
    .wb-preloader.is-done .wb-curtain-top { transform: translateY(-102%); }
    .wb-preloader.is-done .wb-curtain-bot { transform: translateY(102%); }
    .wb-preloader.is-done { pointer-events: none; }
    .wb-preloader-center {
      position: relative; z-index: 2; text-align: center; color: #F4F2ED;
      transition: opacity 0.3s ease;
    }
    .wb-preloader.is-done .wb-preloader-center { opacity: 0; }
    .wb-preloader-pct { font-size: clamp(32px, 6vw, 64px); font-weight: 700; letter-spacing: 0.08em; color: ${accent}; }
    .wb-preloader-brand { margin-top: 8px; font-size: 11px; letter-spacing: 0.24em; opacity: 0.65; }
  </style>
  <div class="wb-preloader" id="wb-preloader" aria-hidden="true">
    <div class="wb-curtain-top"></div>
    <div class="wb-curtain-bot"></div>
    <div class="wb-preloader-center">
      <div class="wb-preloader-pct" id="wb-preloader-pct">00%</div>
      <div class="wb-preloader-brand">${brand}</div>
    </div>
  </div>`
    : "";

  const soundMarkup = plugins.soundEnabled
    ? `
  <button type="button" id="wb-sound-toggle" aria-pressed="true" style="position:fixed;right:18px;bottom:18px;z-index:9000;padding:8px 14px;border:1px solid rgba(255,255,255,0.22);background:rgba(12,13,16,0.82);color:#F4F2ED;backdrop-filter:blur(8px);font-family:ui-monospace,monospace;font-size:11px;letter-spacing:0.12em;cursor:pointer;">
    SFX: ON
  </button>`
    : "";

  const runtimeScript = `
  <script id="wb-plugins-runtime">
    window.__WHITEBOARD_PLUGINS__ = ${JSON.stringify(plugins)};
    (function () {
      var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      ${
        plugins.enablePreloader
          ? `
      var pre = document.getElementById("wb-preloader");
      var pctEl = document.getElementById("wb-preloader-pct");
      if (pre) {
        if (reduced) {
          pre.remove();
        } else {
          var p = 0;
          var iv = setInterval(function () {
            p = Math.min(100, p + Math.ceil(7 * ${speed.toFixed(2)}));
            if (pctEl) pctEl.textContent = (p < 10 ? "0" : "") + p + "%";
            if (p >= 100) {
              clearInterval(iv);
              pre.classList.add("is-done");
              setTimeout(function () { if (pre && pre.parentNode) pre.parentNode.removeChild(pre); }, 850);
            }
          }, 26);
        }
      }`
          : ""
      }
      ${
        plugins.soundEnabled
          ? `
      var sfxOn = true;
      var audioCtx = null;
      function playTone(freq, dur, gainVal) {
        if (!sfxOn) return;
        try {
          var Ctx = window.AudioContext || window.webkitAudioContext;
          if (!Ctx) return;
          if (!audioCtx) audioCtx = new Ctx();
          if (audioCtx.state === "suspended") audioCtx.resume();
          var osc = audioCtx.createOscillator();
          var gain = audioCtx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
          gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start();
          osc.stop(audioCtx.currentTime + dur);
        } catch (e) {}
      }
      var toggleBtn = document.getElementById("wb-sound-toggle");
      if (toggleBtn) {
        toggleBtn.addEventListener("click", function () {
          sfxOn = !sfxOn;
          toggleBtn.textContent = sfxOn ? "SFX: ON" : "SFX: OFF";
          toggleBtn.setAttribute("aria-pressed", String(sfxOn));
          if (sfxOn) playTone(620, 0.06, 0.04);
        });
      }
      document.addEventListener("click", function (e) {
        var target = e.target && e.target.closest ? e.target.closest("button, a, [role='tab']") : null;
        if (target && target.id !== "wb-sound-toggle") playTone(480, 0.045, 0.03);
      });`
          : ""
      }
    })();
  </script>`;

  let out = html;
  if (preloaderStyleAndMarkup && out.includes("<body>")) {
    out = out.replace("<body>", `<body>${preloaderStyleAndMarkup}`);
  }
  if (out.includes("</body>")) {
    out = out.replace("</body>", `${soundMarkup}${runtimeScript}\n</body>`);
  }
  return out;
}

function sanitizeMediaUrl(url: string): string | null {
  const trimmed = String(url ?? "").trim();
  if (!trimmed) return null;
  if (
    /^data:image\/[a-zA-Z0-9.+-]+;base64,[a-zA-Z0-9+/=\s]+$/.test(trimmed) ||
    /^https?:\/\/[^\s"'<>]+$/.test(trimmed) ||
    /^\/[^\s"'<>]+$/.test(trimmed)
  ) {
    return escapeHtml(trimmed);
  }
  return null;
}

function sanitizeNodeColor(color: string): string | null {
  const trimmed = String(color ?? "").trim();
  if (
    /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(trimmed) ||
    /^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(\s*,\s*(0|1|0?\.\d+))?\s*\)$/.test(
      trimmed
    ) ||
    /^hsla?\(\s*\d{1,3}\s*,\s*\d{1,3}%\s*,\s*\d{1,3}%(\s*,\s*(0|1|0?\.\d+))?\s*\)$/.test(
      trimmed
    )
  ) {
    return trimmed;
  }
  return null;
}

/**
 * Injects optional Whiteboard free-layout nodeTransforms (`data-wb-slot`) and
 * user-uploaded full-bleed customMedia background into any generated standalone HTML.
 */
function injectWhiteboardExtras(
  html: string,
  config: TemplateConfig,
  whiteboardExtras?: WhiteboardExportExtras
): string {
  if (!whiteboardExtras) return html;

  let out = html;
  const speed = clampSpeed(config.motionSpeed);
  const styleChunks: string[] = [];
  const scriptChunks: string[] = [];

  // 1. Custom uploaded full-bleed animated background
  const media = whiteboardExtras.customMedia;
  const safeMediaUrl = media?.dataUrl ? sanitizeMediaUrl(media.dataUrl) : null;
  if (media && safeMediaUrl) {
    const allowedEffects = new Set([
      "ken-burns",
      "parallax-dof",
      "soft-blur",
      "liquid-ripple",
      "static",
    ]);
    const effect = allowedEffects.has(media.effect) ? media.effect : "ken-burns";
    const dimOpacity = Number.isFinite(media.dimOpacity)
      ? Math.min(0.9, Math.max(0, media.dimOpacity))
      : 0.35;
    const focalY = Number.isFinite(media.focalY)
      ? Math.min(100, Math.max(0, media.focalY))
      : 50;
    const filmGrain = Boolean(media.filmGrain);

    styleChunks.push(`
  <style id="wb-custom-media-style">
    #hero, .hero, .sp-hero, .pt-hero { position: relative; overflow: hidden; }
    #hero > .hero-fallback, #hero > #ambient-webgl,
    .hero > .hero-fallback, .hero > #ambient-webgl {
      opacity: 0 !important;
      pointer-events: none !important;
    }
    #hero > *:not(.wb-custom-media-bg):not(.hero-fallback):not(#ambient-webgl) {
      position: relative;
      z-index: 2;
    }
    .wb-custom-media-bg {
      position: absolute;
      inset: 0;
      z-index: 1;
      overflow: hidden;
      pointer-events: none;
    }
    .wb-custom-media-bg.is-fixed {
      position: fixed;
      z-index: 0;
    }
    .wb-custom-media-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: 50% ${focalY.toFixed(1)}%;
      display: block;
      will-change: transform;
    }
    .wb-media-fx-ken-burns {
      animation: wbKenBurns ${(20 / speed).toFixed(2)}s ease-in-out infinite alternate;
    }
    @keyframes wbKenBurns {
      0% { transform: scale(1) translate3d(0%, 0%, 0); }
      100% { transform: scale(1.12) translate3d(-1.5%, -1.2%, 0); }
    }
    .wb-media-fx-parallax-dof {
      transform: scale(1.08);
      transition: transform 0.22s ease-out;
      filter: contrast(1.03);
    }
    .wb-media-fx-soft-blur {
      filter: blur(9px) saturate(1.12);
      transform: scale(1.1);
      animation: wbSoftPulse ${(14 / speed).toFixed(2)}s ease-in-out infinite alternate;
    }
    @keyframes wbSoftPulse {
      0% { transform: scale(1.08); opacity: 0.92; }
      100% { transform: scale(1.14); opacity: 1; }
    }
    .wb-media-fx-liquid-ripple {
      transform: scale(1.07);
      animation: wbLiquidDrift ${(12 / speed).toFixed(2)}s ease-in-out infinite alternate;
    }
    @keyframes wbLiquidDrift {
      0% { transform: scale(1.06) translate3d(-0.8%, 0.5%, 0) skewX(-0.6deg); }
      50% { transform: scale(1.1) translate3d(0.8%, -0.6%, 0) skewX(0.6deg); }
      100% { transform: scale(1.07) translate3d(-0.4%, 0.4%, 0) skewX(-0.3deg); }
    }
    .wb-media-fx-static {
      transform: none;
    }
    .wb-custom-media-scrim {
      position: absolute;
      inset: 0;
      background: rgba(6, 7, 10, ${dimOpacity.toFixed(3)});
      pointer-events: none;
    }${
      filmGrain
        ? `
    .wb-custom-media-grain {
      position: absolute;
      inset: 0;
      pointer-events: none;
      opacity: 0.08;
      mix-blend-mode: overlay;
      background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
    }`
        : ""
    }
    @media (prefers-reduced-motion: reduce) {
      .wb-custom-media-img { animation: none !important; transition: none !important; }
    }
  </style>`);

    const grainDiv = filmGrain
      ? `\n      <div class="wb-custom-media-grain"></div>`
      : "";
    const mediaMarkup = (isFixed: boolean) => `
    <div class="wb-custom-media-bg${isFixed ? " is-fixed" : ""}" id="wb-custom-media-bg" aria-hidden="true">
      <img class="wb-custom-media-img wb-media-fx-${effect}" id="wb-custom-media-img" src="${safeMediaUrl}" alt="" />
      <div class="wb-custom-media-scrim"></div>${grainDiv}
    </div>`;

    const heroTagMatch = out.match(/<section\b[^>]*\bid="hero"[^>]*>/i);
    if (heroTagMatch && heroTagMatch[0]) {
      out = out.replace(heroTagMatch[0], `${heroTagMatch[0]}${mediaMarkup(false)}`);
    } else if (out.includes("<body>")) {
      out = out.replace("<body>", `<body>${mediaMarkup(true)}`);
    }

    if (effect === "parallax-dof") {
      scriptChunks.push(`
      var mediaImg = document.getElementById("wb-custom-media-img");
      if (mediaImg && !reduced) {
        window.addEventListener("pointermove", function (e) {
          var nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * -22;
          var ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * -16;
          mediaImg.style.transform = "scale(1.08) translate3d(" + nx.toFixed(1) + "px, " + ny.toFixed(1) + "px, 0)";
        }, { passive: true });
      }`);
    }
  }

  // 2. Node transform CSS overrides (`data-wb-slot`)
  const transforms = whiteboardExtras.nodeTransforms;
  if (transforms && typeof transforms === "object") {
    const cssRules: string[] = [];
    for (const [slotId, t] of Object.entries(transforms)) {
      if (!/^[a-zA-Z0-9_-]{1,64}$/.test(slotId) || !t || typeof t !== "object") {
        continue;
      }
      const decls: string[] = [];
      if (t.hidden) {
        decls.push("display: none !important;");
      } else {
        const x = Number.isFinite(t.x) ? Number(t.x.toFixed(2)) : 0;
        const y = Number.isFinite(t.y) ? Number(t.y.toFixed(2)) : 0;
        const scale = Number.isFinite(t.scale)
          ? Math.min(3, Math.max(0.2, Number(t.scale.toFixed(3))))
          : 1;
        if (x !== 0 || y !== 0 || scale !== 1) {
          decls.push(
            `transform: translate3d(${x}px, ${y}px, 0) scale(${scale}) !important;`
          );
          decls.push("transform-origin: center center;");
        }
        if (typeof t.fontSize === "number" && Number.isFinite(t.fontSize)) {
          const fs = Math.min(240, Math.max(8, Math.round(t.fontSize)));
          decls.push(`font-size: ${fs}px !important;`);
        }
        if (typeof t.color === "string" && t.color.trim()) {
          const safeColor = sanitizeNodeColor(t.color);
          if (safeColor) {
            decls.push(`color: ${safeColor} !important;`);
          }
        }
        if (
          typeof t.opacity === "number" &&
          Number.isFinite(t.opacity) &&
          t.opacity !== 1
        ) {
          const op = Math.min(1, Math.max(0, Number(t.opacity.toFixed(3))));
          decls.push(`opacity: ${op} !important;`);
        }
        if (typeof t.zIndex === "number" && Number.isFinite(t.zIndex)) {
          const zi = Math.min(9999, Math.max(-10, Math.round(t.zIndex)));
          decls.push(`z-index: ${zi} !important;`);
          decls.push("position: relative;");
        }
      }
      if (decls.length > 0) {
        cssRules.push(`    [data-wb-slot="${slotId}"] { ${decls.join(" ")} }`);
      }
    }

    if (cssRules.length > 0) {
      styleChunks.push(`
  <style id="wb-node-transforms-style">
${cssRules.join("\n")}
  </style>`);

      scriptChunks.push(`
      var slotSelectors = {
        headline: "h1",
        subtitle: ".hero-sub, .sp-sub, .ip-sub, .pt-sub",
        brand: ".brand",
        cta: ".magnetic-btn, .cta-btn, .sp-btn, .ip-btn, .pt-btn, .hero-actions button, .hero-actions a",
        stage: "#hero, section.hero, .sp-hero, .pt-hero",
        gallery: "#gallery, .gallery-section"
      };
      Object.keys(slotSelectors).forEach(function (slotKey) {
        if (!document.querySelector('[data-wb-slot="' + slotKey + '"]')) {
          var el = document.querySelector(slotSelectors[slotKey]);
          if (el) el.setAttribute("data-wb-slot", slotKey);
        }
      });`);
    }
  }

  // 3. Universal DOM click-to-edit overrides (`universalOverrides`) and freeform layers (`freeNodes`)
  const rawOverrides = whiteboardExtras.universalOverrides;
  const hasUniversalOverrides = Boolean(
    rawOverrides &&
      typeof rawOverrides === "object" &&
      Object.keys(rawOverrides).length > 0
  );
  const rawFreeNodes = Array.isArray(whiteboardExtras.freeNodes)
    ? whiteboardExtras.freeNodes.filter((n) => n && typeof n === "object" && !n.hidden)
    : [];
  const hasFreeNodes = rawFreeNodes.length > 0;

  if (hasUniversalOverrides || hasFreeNodes) {
    const safeAccent = sanitizeColor(config.accentColor, "#C9A86A");
    const serializedOverrides = JSON.stringify(rawOverrides ?? {})
      .replace(/</g, "\\u003c")
      .replace(/>/g, "\\u003e")
      .replace(/&/g, "\\u0026");
    const serializedFreeNodes = JSON.stringify(rawFreeNodes)
      .replace(/</g, "\\u003c")
      .replace(/>/g, "\\u003e")
      .replace(/&/g, "\\u0026");

    styleChunks.push(`
  <style id="wb-universal-editor-style">
    @keyframes wbUnivKenBurns {
      0% { transform: scale(1) translate3d(0%, 0%, 0); }
      100% { transform: scale(1.1) translate3d(-1.4%, -1%, 0); }
    }
    @keyframes wbUnivFloatUp {
      from { opacity: 0; translate: 0 24px; }
      to { opacity: 1; translate: 0 0; }
    }
    @keyframes wbUnivZoomFocus {
      from { opacity: 0; scale: 0.92; filter: blur(4px); }
      to { opacity: 1; scale: 1; filter: blur(0px); }
    }
    @keyframes wbUnivTextReveal {
      from { opacity: 0; clip-path: inset(0 0 100% 0); translate: 0 14px; }
      to { opacity: 1; clip-path: inset(0 0 0% 0); translate: 0 0; }
    }
    @keyframes wbUnivAurora {
      0% { background-position: 0% 50%; }
      50% { background-position: 100% 50%; }
      100% { background-position: 0% 50%; }
    }
    .wb-ufx-ken-burns {
      animation: wbUnivKenBurns ${(18 / speed).toFixed(2)}s ease-in-out infinite alternate;
      will-change: transform;
    }
    .wb-ufx-soft-blur {
      filter: blur(5px) saturate(1.08);
    }
    .wb-ufx-film-grain {
      filter: contrast(1.06) sepia(0.06);
    }
    .wb-umot-float-up {
      animation: wbUnivFloatUp ${(0.75 / speed).toFixed(2)}s cubic-bezier(0.22, 1, 0.36, 1) both;
    }
    .wb-umot-zoom-focus {
      animation: wbUnivZoomFocus ${(0.8 / speed).toFixed(2)}s cubic-bezier(0.22, 1, 0.36, 1) both;
    }
    .wb-umot-text-reveal {
      animation: wbUnivTextReveal ${(0.85 / speed).toFixed(2)}s cubic-bezier(0.22, 1, 0.36, 1) both;
    }
    .wb-umot-hover-scale {
      transition: scale 0.32s cubic-bezier(0.22, 1, 0.36, 1), filter 0.32s ease;
    }
    .wb-umot-hover-scale:hover {
      scale: 1.05;
    }
    .wb-freeform-bg-layer {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      min-height: 100%;
      pointer-events: none;
      z-index: 0;
      overflow: hidden;
    }
    .wb-freeform-layer {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      min-height: 100%;
      pointer-events: none;
      z-index: 45;
      overflow: visible;
    }
    .wb-freeform-node {
      position: absolute;
      pointer-events: auto;
      transform-origin: top left;
      box-sizing: border-box;
    }
    .wb-freeform-node.is-effect-node {
      pointer-events: none;
    }
    .wb-freeform-node.is-ambient-backdrop {
      position: fixed;
      inset: 0;
      width: 100vw !important;
      height: 100vh !important;
      left: 0 !important;
      top: 0 !important;
      pointer-events: none;
    }
    .wb-free-text {
      line-height: 1.25;
      font-weight: 500;
      letter-spacing: -0.015em;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .wb-free-image {
      display: block;
      width: 100%;
      height: auto;
      border-radius: 12px;
      object-fit: cover;
      box-shadow: 0 18px 48px rgba(0, 0, 0, 0.28);
    }
    .wb-free-button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 100%;
      padding: 12px 24px;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.18);
      background: linear-gradient(135deg, #38BDF8, #818CF8);
      color: #FFFFFF;
      font-weight: 600;
      text-decoration: none;
      box-sizing: border-box;
      cursor: pointer;
      transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease, box-shadow 0.25s ease;
    }
    .wb-free-button:hover {
      opacity: 0.94;
      transform: translateY(-1px);
    }
    .wb-free-button.wb-free-btn-brutal:hover {
      transform: translate(-2px, -2px);
      box-shadow: 6px 6px 0px #0B0B0D !important;
    }
    .wb-free-effect {
      width: 100%;
      height: 100%;
      min-height: 160px;
      overflow: hidden;
      background-size: 220% 220%;
      animation: wbUnivAurora ${(10 / speed).toFixed(2)}s ease-in-out infinite;
    }
    .wb-free-effect-fluted {
      background-image:
        repeating-linear-gradient(90deg, rgba(255, 255, 255, 0.12) 0px, rgba(255, 255, 255, 0.02) 8px, rgba(0, 0, 0, 0.14) 14px, transparent 20px),
        radial-gradient(circle at 28% 32%, ${safeAccent}78, transparent 58%),
        radial-gradient(circle at 74% 68%, rgba(148, 163, 184, 0.34), transparent 56%),
        linear-gradient(135deg, rgba(10, 12, 18, 0.72), rgba(20, 26, 38, 0.56));
    }
    .wb-free-effect-aurora {
      background-image: radial-gradient(circle at 20% 25%, ${safeAccent}66, transparent 55%), radial-gradient(circle at 80% 75%, rgba(56, 189, 248, 0.38), transparent 55%), linear-gradient(135deg, #0b0d14, #171c2b, #0e1018);
    }
    .wb-free-effect-silk {
      background-image: linear-gradient(125deg, #121216 0%, #27231e 42%, ${safeAccent}55 70%, #111114 100%);
    }
    .wb-free-effect-chromatic {
      background-image: radial-gradient(circle at 35% 40%, ${safeAccent}70, transparent 50%), radial-gradient(circle at 70% 60%, rgba(236, 72, 153, 0.32), transparent 52%), linear-gradient(140deg, #09090d, #1c1824);
    }
    @media (prefers-reduced-motion: reduce) {
      .wb-ufx-ken-burns, .wb-umot-float-up, .wb-umot-zoom-focus, .wb-umot-text-reveal, .wb-free-effect {
        animation: none !important;
      }
    }
  </style>`);

    scriptChunks.push(`
      (function applyUniversalEditorRuntime() {
        var overrides = ${serializedOverrides};
        var freeNodes = ${serializedFreeNodes};
        var GLOBAL_SPEED = ${speed.toFixed(2)};
        var TEMPLATE_ACCENT = ${JSON.stringify(safeAccent)};

        var FONT_STACKS = {
          sans: '"PingFang SC", "HarmonyOS Sans SC", "MiSans", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif',
          serif: '"Songti SC", "Noto Serif SC", "STSong", "Source Han Serif SC", Georgia, serif',
          mono: '"JetBrains Mono", "SFMono-Regular", ui-monospace, Menlo, Monaco, Consolas, monospace'
        };
        var VALID_ALIGNS = { left: true, center: true, right: true };
        var VALID_BLENDS = { screen: true, "soft-light": true, overlay: true, normal: true };

        function isSafeImgSrc(src) {
          if (typeof src !== "string") return false;
          var s = src.trim();
          return s.indexOf("data:image/") === 0 || s.indexOf("https://") === 0 || s.indexOf("http://") === 0 || s.indexOf("/") === 0;
        }

        function isSafeHref(href) {
          if (typeof href !== "string") return false;
          var h = href.trim();
          if (!h) return false;
          return h.indexOf("https://") === 0 || h.indexOf("http://") === 0 || h.indexOf("#") === 0 || h.indexOf("/") === 0 || h.indexOf("mailto:") === 0 || h.indexOf("tel:") === 0;
        }

        function isSafeCssColor(col) {
          if (typeof col !== "string") return false;
          var c = col.trim();
          return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(c) ||
            /^rgba?\\(\\s*\\d{1,3}\\s*,\\s*\\d{1,3}\\s*,\\s*\\d{1,3}(\\s*,\\s*(0|1|0?\\.\\d+))?\\s*\\)$/.test(c);
        }

        function colorToRgba(col, alpha) {
          var a = Math.max(0, Math.min(1, typeof alpha === "number" ? alpha : 1));
          if (typeof col !== "string") return "rgba(56,189,248," + a.toFixed(3) + ")";
          var c = col.trim();
          if (c.charAt(0) === "#") {
            var hex = c.slice(1);
            if (hex.length === 3) {
              hex = hex.charAt(0) + hex.charAt(0) + hex.charAt(1) + hex.charAt(1) + hex.charAt(2) + hex.charAt(2);
            }
            if (hex.length >= 6) {
              var num = parseInt(hex.slice(0, 6), 16);
              if (!isNaN(num)) {
                var r = (num >> 16) & 255;
                var g = (num >> 8) & 255;
                var b = num & 255;
                return "rgba(" + r + "," + g + "," + b + "," + a.toFixed(3) + ")";
              }
            }
          }
          var m = c.match(/^rgba?\\(\\s*(\\d{1,3})\\s*,\\s*(\\d{1,3})\\s*,\\s*(\\d{1,3})/i);
          if (m) {
            return "rgba(" + m[1] + "," + m[2] + "," + m[3] + "," + a.toFixed(3) + ")";
          }
          return "rgba(56,189,248," + a.toFixed(3) + ")";
        }

        function isSkipped(el) {
          if (!el || el.nodeType !== 1) return true;
          if (el.closest('[data-wb-chrome="true"], [data-freeform-node="true"], #wb-custom-media-bg, #cs-curtain, .preloader, #preloader')) {
            return true;
          }
          return false;
        }

        function attachMotion(el, preset, trigger) {
          if (!el || !preset || preset === "none" || reduced) return;
          if (preset === "hover-scale") {
            el.classList.add("wb-umot-hover-scale");
            return;
          }
          if (preset === "magnetic") {
            el.addEventListener("pointermove", function (e) {
              var r = el.getBoundingClientRect();
              var mx = (e.clientX - (r.left + r.width / 2)) * 0.22;
              var my = (e.clientY - (r.top + r.height / 2)) * 0.22;
              el.style.translate = mx.toFixed(1) + "px " + my.toFixed(1) + "px";
            });
            el.addEventListener("pointerleave", function () {
              el.style.translate = "0px 0px";
            });
            return;
          }
          if (preset === "parallax") {
            window.addEventListener("scroll", function () {
              var r = el.getBoundingClientRect();
              var center = r.top + r.height / 2 - window.innerHeight / 2;
              var py = Math.max(-28, Math.min(28, center * -0.06));
              el.style.translate = "0px " + py.toFixed(1) + "px";
            }, { passive: true });
            return;
          }
          var cls =
            preset === "float-up"
              ? "wb-umot-float-up"
              : preset === "zoom-focus"
              ? "wb-umot-zoom-focus"
              : preset === "text-reveal"
              ? "wb-umot-text-reveal"
              : "";
          if (!cls) return;
          if (trigger === "hover") {
            el.addEventListener("pointerenter", function () {
              el.classList.remove(cls);
              void el.offsetWidth;
              el.classList.add(cls);
            });
          } else if (trigger === "scroll" && "IntersectionObserver" in window) {
            var io = new IntersectionObserver(function (entries) {
              entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                  el.classList.add(cls);
                  io.unobserve(el);
                }
              });
            }, { threshold: 0.15 });
            io.observe(el);
          } else {
            el.classList.add(cls);
          }
        }

        function assignDeterministicIds() {
          var imgIdx = 0;
          var textIdx = 0;
          var btnIdx = 0;
          var imgs = document.querySelectorAll("img");
          for (var i = 0; i < imgs.length; i++) {
            if (isSkipped(imgs[i])) continue;
            if (!imgs[i].getAttribute("data-ms-id")) {
              imgs[i].setAttribute("data-ms-id", "img-" + imgIdx);
            }
            imgIdx++;
          }
          var texts = document.querySelectorAll("h1, h2, h3, h4, p");
          for (var j = 0; j < texts.length; j++) {
            if (isSkipped(texts[j])) continue;
            if (!texts[j].getAttribute("data-ms-id")) {
              texts[j].setAttribute("data-ms-id", "text-" + textIdx);
            }
            textIdx++;
          }
          var btns = document.querySelectorAll("button, a");
          for (var k = 0; k < btns.length; k++) {
            if (isSkipped(btns[k])) continue;
            if (!btns[k].getAttribute("data-ms-id")) {
              btns[k].setAttribute("data-ms-id", "btn-" + btnIdx);
            }
            btnIdx++;
          }
        }

        function applyOverrides() {
          assignDeterministicIds();
          Object.keys(overrides).forEach(function (id) {
            var ov = overrides[id];
            if (!ov || typeof ov !== "object") return;
            var el = document.querySelector('[data-ms-id="' + id.replace(/"/g, "") + '"]');
            if (!el) return;

            if (ov.deleted || ov.hidden) {
              el.style.setProperty("display", "none", "important");
              return;
            }
            if (el.tagName === "IMG" && isSafeImgSrc(ov.imageSrc)) {
              el.setAttribute("src", ov.imageSrc);
            }
            if (el.tagName !== "IMG" && typeof ov.text === "string") {
              el.textContent = ov.text;
            }
            var dx = typeof ov.dx === "number" && isFinite(ov.dx) ? ov.dx : 0;
            var dy = typeof ov.dy === "number" && isFinite(ov.dy) ? ov.dy : 0;
            var sc = typeof ov.scale === "number" && isFinite(ov.scale) ? Math.min(6, Math.max(0.1, ov.scale)) : 1;
            if (dx !== 0 || dy !== 0 || sc !== 1) {
              el.style.setProperty(
                "transform",
                "translate3d(" + dx.toFixed(1) + "px, " + dy.toFixed(1) + "px, 0) scale(" + sc.toFixed(3) + ")",
                "important"
              );
              el.style.transformOrigin = "center center";
            }
            if (typeof ov.fontSizeDelta === "number" && isFinite(ov.fontSizeDelta) && ov.fontSizeDelta !== 0) {
              var baseSize = parseFloat(window.getComputedStyle(el).fontSize) || 16;
              var nextSize = Math.max(10, Math.min(240, baseSize + ov.fontSizeDelta));
              el.style.setProperty("font-size", nextSize.toFixed(1) + "px", "important");
            }
            if (typeof ov.fontFamily === "string" && FONT_STACKS[ov.fontFamily]) {
              el.style.setProperty("font-family", FONT_STACKS[ov.fontFamily], "important");
            }
            if (typeof ov.textAlign === "string" && VALID_ALIGNS[ov.textAlign]) {
              el.style.setProperty("text-align", ov.textAlign, "important");
            }
            if (isSafeCssColor(ov.color)) {
              el.style.setProperty("color", ov.color.trim(), "important");
            }
            if (typeof ov.opacity === "number" && isFinite(ov.opacity) && ov.opacity !== 1) {
              el.style.setProperty("opacity", String(Math.min(1, Math.max(0, ov.opacity))), "important");
            }
            if (typeof ov.borderRadius === "number" && isFinite(ov.borderRadius)) {
              el.style.setProperty("border-radius", Math.max(0, Math.round(ov.borderRadius)) + "px", "important");
            }
            if (typeof ov.zIndex === "number" && isFinite(ov.zIndex)) {
              el.style.setProperty("z-index", String(Math.round(ov.zIndex)), "important");
              if (!el.style.position || el.style.position === "static") {
                el.style.position = "relative";
              }
            }
            if (ov.imageFilter === "ken-burns") {
              el.classList.add("wb-ufx-ken-burns");
            } else if (ov.imageFilter === "soft-blur") {
              el.classList.add("wb-ufx-soft-blur");
            } else if (ov.imageFilter === "film-grain") {
              el.classList.add("wb-ufx-film-grain");
            } else if (ov.imageFilter === "parallax-dof" && !reduced) {
              window.addEventListener("pointermove", function (e) {
                var px = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * -14;
                var py = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * -10;
                el.style.translate = px.toFixed(1) + "px " + py.toFixed(1) + "px";
              }, { passive: true });
            }
            if (ov.motionPreset && ov.motionPreset !== "none") {
              attachMotion(el, ov.motionPreset, ov.trigger || "enter");
            }
          });
        }

        function renderFreeNodes() {
          if (!Array.isArray(freeNodes) || freeNodes.length === 0) return;
          if (document.getElementById("wb-freeform-layer")) return;
          if (!document.body.style.position) {
            document.body.style.position = "relative";
          }
          var bgLayer = document.createElement("div");
          bgLayer.id = "wb-freeform-bg-layer";
          bgLayer.className = "wb-freeform-bg-layer";
          bgLayer.setAttribute("data-freeform-layer", "behind");

          var layer = document.createElement("div");
          layer.id = "wb-freeform-layer";
          layer.className = "wb-freeform-layer";
          layer.setAttribute("data-freeform-layer", "true");

          var hasBgNodes = false;

          freeNodes.forEach(function (node) {
            if (!node || node.hidden) return;
            var wrap = document.createElement("div");
            wrap.className = "wb-freeform-node";
            wrap.setAttribute("data-freeform-node", "true");
            wrap.style.left = (isFinite(node.x) ? node.x : 120) + "px";
            wrap.style.top = (isFinite(node.y) ? node.y : 120) + "px";
            wrap.style.width = Math.max(40, isFinite(node.width) ? node.width : 280) + "px";
            if (typeof node.height === "number" && isFinite(node.height) && node.height >= 40) {
              wrap.style.height = Math.round(node.height) + "px";
            }
            var sc = isFinite(node.scale) ? Math.min(6, Math.max(0.1, node.scale)) : 1;
            if (sc !== 1) {
              wrap.style.transform = "scale(" + sc.toFixed(3) + ")";
            }
            if (typeof node.opacity === "number" && isFinite(node.opacity)) {
              wrap.style.opacity = String(Math.min(1, Math.max(0, node.opacity)));
            }
            if (typeof node.zIndex === "number" && isFinite(node.zIndex)) {
              wrap.style.zIndex = String(Math.round(node.zIndex));
            }

            var targetLayer = layer;

            if (node.kind === "free-text") {
              var txt = document.createElement("div");
              txt.className = "wb-free-text";
              txt.textContent = typeof node.text === "string" ? node.text : node.label || "";
              if (isFinite(node.fontSize) && node.fontSize > 0) {
                txt.style.fontSize = Math.round(node.fontSize) + "px";
              }
              if (typeof node.fontFamily === "string" && FONT_STACKS[node.fontFamily]) {
                txt.style.fontFamily = FONT_STACKS[node.fontFamily];
              }
              if (typeof node.textAlign === "string" && VALID_ALIGNS[node.textAlign]) {
                txt.style.textAlign = node.textAlign;
              }
              if (isSafeCssColor(node.color)) {
                txt.style.color = node.color.trim();
              } else {
                txt.style.color = "#FFFFFF";
              }
              wrap.appendChild(txt);
            } else if (node.kind === "free-image") {
              var img = document.createElement("img");
              img.className = "wb-free-image";
              img.alt = node.label || "";
              img.src = isSafeImgSrc(node.imageSrc)
                ? node.imageSrc
                : "data:image/svg+xml;charset=utf-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1a1917"/><stop offset="100%" stop-color="#3a3329"/></linearGradient></defs><rect width="640" height="420" fill="url(#g)"/></svg>');
              wrap.appendChild(img);
            } else if (node.kind === "free-button") {
              var rawHref = typeof node.buttonHref === "string" ? node.buttonHref.trim() : "";
              var isLink = rawHref.length > 0 && isSafeHref(rawHref);
              var btn = document.createElement(isLink ? "a" : "button");
              if (isLink) {
                btn.setAttribute("href", rawHref);
                if (rawHref.indexOf("http://") === 0 || rawHref.indexOf("https://") === 0) {
                  btn.setAttribute("target", "_blank");
                  btn.setAttribute("rel", "noopener noreferrer");
                }
              } else {
                btn.setAttribute("type", "button");
              }

              var btnVariant = typeof node.buttonVariant === "string" ? node.buttonVariant : "gradient-fill";
              btn.className = "wb-free-button wb-free-btn-" + btnVariant;
              btn.textContent = typeof node.text === "string" ? node.text : "探索更多";

              var btnSize = node.buttonSize === "sm" || node.buttonSize === "lg" ? node.buttonSize : "md";
              if (btnSize === "sm") {
                btn.style.padding = "8px 18px";
                btn.style.fontSize = "13px";
              } else if (btnSize === "lg") {
                btn.style.padding = "16px 32px";
                btn.style.fontSize = "17px";
              } else {
                btn.style.padding = "12px 24px";
                btn.style.fontSize = "15px";
              }
              if (isFinite(node.fontSize) && node.fontSize > 0) {
                btn.style.fontSize = Math.round(node.fontSize) + "px";
              }
              if (typeof node.fontFamily === "string" && FONT_STACKS[node.fontFamily]) {
                btn.style.fontFamily = FONT_STACKS[node.fontFamily];
              }
              if (typeof node.textAlign === "string" && VALID_ALIGNS[node.textAlign]) {
                btn.style.textAlign = node.textAlign;
                btn.style.justifyContent =
                  node.textAlign === "left"
                    ? "flex-start"
                    : node.textAlign === "right"
                    ? "flex-end"
                    : "center";
              }

              var btnRadius =
                typeof node.buttonRadius === "number" && isFinite(node.buttonRadius)
                  ? Math.min(999, Math.max(0, Math.round(node.buttonRadius)))
                  : 999;
              btn.style.borderRadius = btnRadius + "px";

              var bgA = isSafeCssColor(node.buttonBgColor) ? node.buttonBgColor.trim() : "#38BDF8";
              var bgB = isSafeCssColor(node.buttonBgColorEnd) ? node.buttonBgColorEnd.trim() : "#818CF8";
              var hasCustomTextColor = isSafeCssColor(node.color);
              var textCol = hasCustomTextColor ? node.color.trim() : "#FFFFFF";

              if (btnVariant === "solid") {
                btn.style.background = bgA;
                btn.style.border = "1px solid transparent";
                btn.style.color = textCol;
                btn.style.boxShadow = "0 10px 26px -8px " + colorToRgba(bgA, 0.55);
              } else if (btnVariant === "glass") {
                btn.style.background = colorToRgba(bgA, 0.16);
                btn.style.backdropFilter = "blur(16px)";
                btn.style.webkitBackdropFilter = "blur(16px)";
                btn.style.border = "1px solid " + colorToRgba(bgA, 0.42);
                btn.style.color = textCol;
                btn.style.boxShadow = "0 10px 30px rgba(0, 0, 0, 0.24)";
              } else if (btnVariant === "gradient-border") {
                btn.style.background =
                  "linear-gradient(rgba(12, 14, 20, 0.88), rgba(12, 14, 20, 0.88)) padding-box, linear-gradient(135deg, " +
                  bgA +
                  ", " +
                  bgB +
                  ") border-box";
                btn.style.border = "2px solid transparent";
                btn.style.color = textCol;
                btn.style.boxShadow = "0 10px 26px -10px " + colorToRgba(bgA, 0.5);
              } else if (btnVariant === "outline") {
                btn.style.background = "transparent";
                btn.style.border = "1.5px solid " + bgA;
                btn.style.color = hasCustomTextColor ? textCol : bgA;
                btn.style.boxShadow = "none";
              } else if (btnVariant === "brutal") {
                btn.style.background = bgA;
                btn.style.border = "2px solid #0B0B0D";
                btn.style.color = hasCustomTextColor ? textCol : "#0B0B0D";
                btn.style.boxShadow = "4px 4px 0px #0B0B0D";
                btn.style.fontWeight = "700";
                btn.style.letterSpacing = "0.02em";
              } else {
                btn.style.background = "linear-gradient(135deg, " + bgA + ", " + bgB + ")";
                btn.style.border = "1px solid rgba(255, 255, 255, 0.22)";
                btn.style.color = textCol;
                btn.style.boxShadow = "0 12px 30px -8px " + colorToRgba(bgA, 0.55);
              }
              wrap.appendChild(btn);
            } else if (node.kind === "free-effect") {
              wrap.classList.add("is-effect-node");
              var placement = node.effectPlacement === "ambient-backdrop" ? "ambient-backdrop" : "feathered-patch";
              var blend = typeof node.blendMode === "string" && VALID_BLENDS[node.blendMode] ? node.blendMode : "screen";
              var feather = typeof node.feather === "number" && isFinite(node.feather) ? Math.min(100, Math.max(0, node.feather)) : 72;
              var effectOpacity = typeof node.opacity === "number" && isFinite(node.opacity) ? Math.min(1, Math.max(0, node.opacity)) : 0.55;
              var layerOrder = node.layerOrder === "above-content" ? "above-content" : "behind-content";

              wrap.style.mixBlendMode = blend;
              wrap.style.opacity = String(effectOpacity);
              if (typeof node.zIndex === "number" && isFinite(node.zIndex)) {
                wrap.style.zIndex = String(Math.round(node.zIndex));
              } else {
                wrap.style.zIndex = layerOrder === "above-content" ? "45" : "0";
              }

              if (placement === "ambient-backdrop") {
                wrap.classList.add("is-ambient-backdrop");
              } else {
                if (!wrap.style.height) {
                  wrap.style.height = Math.round((isFinite(node.width) ? node.width : 520) * 0.68) + "px";
                }
                if (feather > 0) {
                  var innerStop = Math.max(0, Math.round(100 - feather));
                  var maskVal = "radial-gradient(ellipse at center, #000 " + innerStop + "%, transparent 100%)";
                  wrap.style.maskImage = maskVal;
                  wrap.style.webkitMaskImage = maskVal;
                }
              }

              var fx = document.createElement("div");
              var fxId = node.effectPluginId || node.effectId || "fluted-glass-shader";
              var fxClass =
                fxId === "silk-wave-shader"
                  ? "wb-free-effect-silk"
                  : fxId === "chromatic-blob-shader"
                  ? "wb-free-effect-chromatic"
                  : fxId === "aurora-fluid-shader"
                  ? "wb-free-effect-aurora"
                  : "wb-free-effect-fluted";
              fx.className = "wb-free-effect " + fxClass;

              var colA = isSafeCssColor(node.effectColorA)
                ? node.effectColorA.trim()
                : node.syncTemplateAccent !== false
                ? TEMPLATE_ACCENT
                : "#38BDF8";
              var colB = isSafeCssColor(node.effectColorB) ? node.effectColorB.trim() : "#818CF8";
              var colC = isSafeCssColor(node.effectColorC) ? node.effectColorC.trim() : "#F472B6";
              var angle =
                typeof node.effectGradientAngle === "number" && isFinite(node.effectGradientAngle)
                  ? Math.min(360, Math.max(0, Math.round(node.effectGradientAngle)))
                  : 135;
              var fxSpeed =
                typeof node.effectSpeed === "number" && isFinite(node.effectSpeed)
                  ? Math.min(2.5, Math.max(0.2, node.effectSpeed))
                  : 1.0;
              var intensity =
                typeof node.effectIntensity === "number" && isFinite(node.effectIntensity)
                  ? Math.min(1.6, Math.max(0.2, node.effectIntensity))
                  : 1.0;

              if (fxId === "silk-wave-shader") {
                fx.style.backgroundImage =
                  "radial-gradient(ellipse at 30% 35%, " + colorToRgba(colA, 0.58) + ", transparent 58%), " +
                  "radial-gradient(ellipse at 72% 65%, " + colorToRgba(colC, 0.48) + ", transparent 58%), " +
                  "linear-gradient(" + angle + "deg, " + colorToRgba(colA, 0.25) + " 0%, " + colorToRgba(colA, 0.68) + " 30%, " + colorToRgba(colB, 0.72) + " 60%, " + colorToRgba(colC, 0.55) + " 86%, " + colorToRgba(colA, 0.18) + " 100%)";
              } else if (fxId === "chromatic-blob-shader") {
                fx.style.backgroundImage =
                  "radial-gradient(circle at 28% 36%, " + colorToRgba(colA, 0.72) + ", transparent 52%), " +
                  "radial-gradient(circle at 66% 42%, " + colorToRgba(colB, 0.64) + ", transparent 50%), " +
                  "radial-gradient(circle at 52% 72%, " + colorToRgba(colC, 0.62) + ", transparent 54%), " +
                  "linear-gradient(" + angle + "deg, " + colorToRgba(colA, 0.28) + ", " + colorToRgba(colB, 0.34) + ", " + colorToRgba(colC, 0.28) + ")";
              } else if (fxId === "aurora-fluid-shader") {
                fx.style.backgroundImage =
                  "radial-gradient(circle at 20% 25%, " + colorToRgba(colA, 0.7) + ", transparent 56%), " +
                  "radial-gradient(circle at 80% 72%, " + colorToRgba(colC, 0.62) + ", transparent 56%), " +
                  "linear-gradient(" + angle + "deg, " + colorToRgba(colA, 0.46) + " 0%, " + colorToRgba(colB, 0.58) + " 52%, " + colorToRgba(colC, 0.46) + " 100%)";
              } else if (fxId === "fluted-glass-shader") {
                fx.style.backgroundImage =
                  "repeating-linear-gradient(90deg, rgba(255, 255, 255, 0.14) 0px, rgba(255, 255, 255, 0.02) 8px, rgba(0, 0, 0, 0.16) 14px, transparent 20px), " +
                  "radial-gradient(circle at 28% 32%, " + colorToRgba(colA, 0.72) + ", transparent 58%), " +
                  "radial-gradient(circle at 74% 68%, " + colorToRgba(colC, 0.56) + ", transparent 56%), " +
                  "linear-gradient(" + angle + "deg, " + colorToRgba(colA, 0.5) + ", " + colorToRgba(colB, 0.55) + ", " + colorToRgba(colC, 0.46) + ")";
              } else {
                fx.style.backgroundImage =
                  "radial-gradient(circle at 30% 30%, " + colorToRgba(colA, 0.65) + ", transparent 58%), " +
                  "radial-gradient(circle at 72% 70%, " + colorToRgba(colC, 0.58) + ", transparent 58%), " +
                  "linear-gradient(" + angle + "deg, " + colorToRgba(colA, 0.48) + ", " + colorToRgba(colB, 0.54) + ", " + colorToRgba(colC, 0.48) + ")";
              }

              fx.style.animationDuration = Math.max(1.5, 10 / (GLOBAL_SPEED * fxSpeed)).toFixed(2) + "s";
              fx.style.filter =
                "saturate(" +
                (0.72 + intensity * 0.48).toFixed(2) +
                ") brightness(" +
                (0.74 + intensity * 0.3).toFixed(2) +
                ") contrast(" +
                (0.9 + intensity * 0.14).toFixed(2) +
                ")";
              wrap.appendChild(fx);

              if (layerOrder === "behind-content") {
                targetLayer = bgLayer;
                hasBgNodes = true;
              }
            }

            if (node.motionPreset && node.motionPreset !== "none") {
              attachMotion(wrap, node.motionPreset, node.trigger || "enter");
            }
            targetLayer.appendChild(wrap);
          });

          if (hasBgNodes) {
            document.body.insertBefore(bgLayer, document.body.firstChild);
          }
          document.body.appendChild(layer);
        }

        function bootUniversal() {
          applyOverrides();
          renderFreeNodes();
        }

        if (document.readyState === "loading") {
          document.addEventListener("DOMContentLoaded", bootUniversal);
        } else {
          bootUniversal();
        }
      })();`);
  }

  if (styleChunks.length > 0 && out.includes("</head>")) {
    out = out.replace("</head>", `${styleChunks.join("\n")}\n</head>`);
  }

  if (scriptChunks.length > 0 && out.includes("</body>")) {
    const extrasScript = `
  <script id="wb-extras-runtime">
    (function () {
      var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
${scriptChunks.join("\n")}
    })();
  </script>`;
    out = out.replace("</body>", `${extrasScript}\n</body>`);
  }

  return out;
}

function buildCinemaStageSvgDataUri(
  bg1: string,
  bg2: string,
  accent: string,
  label: string
): string {
  const safeLabel = label.replace(/[<>&"']/g, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient><radialGradient id="glow" cx="62%" cy="38%" r="58%"><stop offset="0%" stop-color="${accent}" stop-opacity="0.34"/><stop offset="100%" stop-color="${bg1}" stop-opacity="0"/></radialGradient></defs><rect width="1200" height="800" fill="url(#bg)"/><rect width="1200" height="800" fill="url(#glow)"/><line x1="120" y1="140" x2="1080" y2="140" stroke="rgba(245,242,236,0.14)" stroke-width="1"/><line x1="120" y1="660" x2="1080" y2="660" stroke="rgba(245,242,236,0.14)" stroke-width="1"/><rect x="340" y="180" width="520" height="440" fill="none" stroke="rgba(245,242,236,0.18)" stroke-width="1"/><circle cx="600" cy="400" r="145" fill="none" stroke="${accent}" stroke-opacity="0.38" stroke-width="1.2"/><text x="120" y="710" fill="rgba(245,242,236,0.48)" font-family="system-ui,sans-serif" font-size="18" letter-spacing="6">${safeLabel}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function buildCinemaStageStandaloneHtml(config: TemplateConfig): string {
  const brand = escapeHtml(config.brandName || "光影剧场 · LUMINA");
  const heroTitle = escapeHtml(config.heroTitle || "光线所至，万物生境");
  const heroSubtitle = escapeHtml(
    config.heroSubtitle ||
      "以电影视口展开、鼠标速度液态折射与惯性倾斜画廊，重新定义数字品牌体验。"
  );
  const ctaText = escapeHtml(config.ctaText || "预约专属共创");
  const accent = sanitizeColor(config.accentColor, "#C9A86A");
  const [ar, ag, ab] = hexToRgbNormalized(accent);
  const speed = clampSpeed(config.motionSpeed);
  const showHero = isEnabled(config.enabledSections, "hero");
  const showManifesto = isEnabled(config.enabledSections, "manifesto");
  const showGallery = isEnabled(config.enabledSections, "gallery");
  const showCta = isEnabled(config.enabledSections, "cta");
  const showCurtain = config.plugins?.enablePreloader !== false;

  const heroArt = buildCinemaStageSvgDataUri("#121215", "#24201A", accent, "CINEMA STAGE · 00");
  const works = [
    {
      idx: "01",
      title: "静谧回廊 · 器物光场",
      en: "SILENT COLONNADE",
      cat: "数字旗舰体验",
      meta: "2026 · 上海",
      caption:
        "在克制的明暗过渡中重组品牌叙事，让每一次停顿与滑动都拥有银幕般的纵深与呼吸感。",
      span: "cs-col-7",
      ratio: "cs-ratio-wide",
      img: buildCinemaStageSvgDataUri("#181715", "#322A21", accent, "01 · SILENT COLONNADE"),
    },
    {
      idx: "02",
      title: "纸上微光 · 出版物志",
      en: "PAPER & LUMINANCE",
      cat: "艺术指导与排版",
      meta: "2026 · 杭州",
      caption:
        "以印刷级的留白秩序与柔和自然光影，为独立文化机构构建耐久、安静的数字阅读场域。",
      span: "cs-col-5 cs-offset-top",
      ratio: "cs-ratio-tall",
      img: buildCinemaStageSvgDataUri("#1E1C19", "#3B332A", accent, "02 · PAPER & LUMINANCE"),
    },
    {
      idx: "03",
      title: "清水廊柱 · 空间漫游",
      en: "MONOLITH LIGHT",
      cat: "建筑空间展陈",
      meta: "2025 · 北京",
      caption:
        "借由侧光在混凝土立面上缓慢推移的几何阴影，在线上空间还原美术馆般的静默尺度。",
      span: "cs-col-5",
      ratio: "cs-ratio-tall",
      img: buildCinemaStageSvgDataUri("#15171B", "#2A2F36", accent, "03 · MONOLITH LIGHT"),
    },
    {
      idx: "04",
      title: "黑砂黎明 · 宽银幕诗",
      en: "DAWN IN SCOPE",
      cat: "动态影像剧场",
      meta: "2025 · 京都",
      caption:
        "提取极地晨昏线的灰蓝与琥珀余温，将宽银幕镜头语言转译为可触摸的交互视口。",
      span: "cs-col-7 cs-offset-mid",
      ratio: "cs-ratio-cinema",
      img: buildCinemaStageSvgDataUri("#0F131A", "#2A241D", accent, "04 · DAWN IN SCOPE"),
    },
  ];

  const worksJson = JSON.stringify(
    works.map((w) => ({
      idx: w.idx,
      title: w.title,
      en: w.en,
      cat: w.cat,
      meta: w.meta,
      caption: w.caption,
      img: w.img,
    }))
  )
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e");

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${brand} — 光影剧场</title>
  <style>
    :root {
      --cs-alabaster: #EAE7E1;
      --cs-ink: #111113;
      --cs-obsidian: #08080A;
      --cs-ivory: #F5F2EC;
      --cs-accent: ${accent};
      --cs-font: "PingFang SC", "HarmonyOS Sans SC", "MiSans", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif;
    }
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      overflow-x: clip;
      background: var(--cs-obsidian);
      color: var(--cs-ivory);
      font-family: var(--cs-font);
      -webkit-font-smoothing: antialiased;
    }
    a { color: inherit; text-decoration: none; }
    button { font-family: inherit; cursor: pointer; }

    /* Opening Curtain */
    .cs-curtain {
      position: fixed;
      inset: 0;
      z-index: 90;
      background: var(--cs-alabaster);
      color: var(--cs-ink);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 18px;
      transition: transform ${(0.85 / speed).toFixed(2)}s cubic-bezier(0.76, 0, 0.24, 1), opacity ${(0.55 / speed).toFixed(2)}s ease;
    }
    .cs-curtain.is-done {
      transform: translateY(-100%);
      opacity: 0;
      pointer-events: none;
    }
    .cs-curtain-dot {
      width: 7px;
      height: 7px;
      border-radius: 999px;
      background: var(--cs-accent);
    }
    .cs-curtain-brand {
      font-size: 12px;
      letter-spacing: 0.28em;
      text-transform: uppercase;
      font-weight: 500;
    }
    .cs-curtain-pct {
      font-size: 11px;
      letter-spacing: 0.2em;
      opacity: 0.55;
      font-variant-numeric: tabular-nums;
    }

    /* Hero with Alabaster Frame + Clip-Path Cinema Viewport */
    .cs-hero {
      position: relative;
      width: 100%;
      background: var(--cs-alabaster);
      color: var(--cs-ink);
      overflow: hidden;
    }
    .cs-nav {
      position: relative;
      z-index: 30;
      max-width: 1440px;
      margin: 0 auto;
      padding: 20px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.22em;
      text-transform: uppercase;
    }
    .brand-dot {
      width: 6px;
      height: 6px;
      border-radius: 999px;
      background: var(--cs-accent);
    }
    .cs-nav-links {
      display: none;
      align-items: center;
      gap: 32px;
      font-size: 12px;
      letter-spacing: 0.18em;
      color: rgba(17, 17, 19, 0.65);
    }
    .cs-nav-links a:hover { color: var(--cs-ink); }
    .cs-nav-cta {
      border: 1px solid rgba(17, 17, 19, 0.16);
      background: rgba(17, 17, 19, 0.03);
      color: var(--cs-ink);
      border-radius: 999px;
      padding: 7px 16px;
      font-size: 11px;
      letter-spacing: 0.16em;
      transition: background 0.25s ease, color 0.25s ease;
    }
    .cs-nav-cta:hover {
      background: var(--cs-ink);
      color: var(--cs-alabaster);
    }

    .cs-frame-lines {
      display: none;
      pointer-events: none;
      position: absolute;
      inset: 0;
      z-index: 10;
    }
    .cs-hl-top, .cs-hl-bot {
      position: absolute;
      left: 40px;
      right: 40px;
      height: 1px;
      background: rgba(17, 17, 19, 0.1);
    }
    .cs-hl-top { top: 11%; }
    .cs-hl-bot { bottom: 11%; }
    .cs-vl-left, .cs-vl-right {
      position: absolute;
      top: 32px;
      bottom: 32px;
      width: 1px;
      background: rgba(17, 17, 19, 0.1);
    }
    .cs-vl-left { left: 14%; }
    .cs-vl-right { right: 14%; }
    .cs-scroll-cue {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 18px;
      text-align: center;
      font-size: 10px;
      letter-spacing: 0.3em;
      color: rgba(17, 17, 19, 0.5);
    }

    .cs-window-wrap {
      padding: 8px 16px 40px;
    }
    .cs-window {
      position: relative;
      z-index: 20;
      width: 100%;
      aspect-ratio: 4 / 5;
      border-radius: 18px;
      overflow: hidden;
      background: #0D0D10;
      will-change: clip-path;
    }
    .cs-hero-img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .cs-liquid-canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      display: block;
      z-index: 2;
      mix-blend-mode: screen;
      opacity: 0.82;
      pointer-events: none;
    }
    .cs-veil {
      position: absolute;
      inset: 0;
      z-index: 3;
      pointer-events: none;
      background: linear-gradient(180deg, rgba(8,8,10,0.38) 0%, rgba(8,8,10,0.22) 48%, rgba(8,8,10,0.72) 100%);
    }
    .cs-hero-content {
      position: relative;
      z-index: 4;
      height: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-end;
      text-align: center;
      padding: 32px 24px 44px;
      color: var(--cs-ivory);
    }
    .cs-accent-rule {
      width: 40px;
      height: 1px;
      background: var(--cs-accent);
      margin-bottom: 20px;
    }
    .cs-hero h1 {
      margin: 0;
      max-width: 900px;
      font-size: clamp(2.15rem, 5.4vw, 4.75rem);
      font-weight: 500;
      line-height: 1.12;
      letter-spacing: -0.02em;
    }
    .cs-word-mask {
      display: inline-block;
      overflow: hidden;
      vertical-align: bottom;
    }
    .cs-word {
      display: inline-block;
    }
    .hero-sub {
      margin: 20px auto 0;
      max-width: 560px;
      font-size: clamp(0.92rem, 1.3vw, 1.12rem);
      line-height: 1.75;
      color: rgba(245, 242, 236, 0.8);
    }
    .magnetic-btn {
      margin-top: 32px;
      display: inline-flex;
      align-items: center;
      gap: 10px;
      border: none;
      border-radius: 999px;
      padding: 14px 30px;
      background: var(--cs-accent);
      color: var(--cs-ink);
      font-size: 13px;
      font-weight: 600;
      letter-spacing: 0.1em;
      transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease;
    }
    .magnetic-btn:hover { opacity: 0.92; }

    @media (min-width: 768px) {
      .cs-nav-links { display: flex; }
      .cs-frame-lines { display: block; }
      .cs-hero {
        height: 100vh;
        min-height: 680px;
      }
      .cs-nav {
        position: absolute;
        left: 0;
        right: 0;
        top: 0;
        padding: 24px 40px;
      }
      .cs-window-wrap {
        position: absolute;
        inset: 0;
        padding: 0;
      }
      .cs-window {
        height: 100%;
        aspect-ratio: auto;
        border-radius: 0;
        clip-path: inset(11% 14% round 20px);
      }
      .cs-hero-content {
        justify-content: center;
        padding: 40px;
      }
    }

    /* Manifesto */
    .cs-manifesto {
      background: var(--cs-obsidian);
      padding: 120px 24px;
    }
    .cs-container {
      max-width: 1200px;
      margin: 0 auto;
    }
    .cs-eyebrow {
      font-size: 11px;
      letter-spacing: 0.24em;
      color: var(--cs-accent);
      text-transform: uppercase;
      margin: 0 0 24px;
    }
    .cs-manifesto-text {
      margin: 0;
      max-width: 920px;
      font-size: clamp(1.65rem, 3.8vw, 3.25rem);
      font-weight: 500;
      line-height: 1.48;
      letter-spacing: -0.015em;
    }
    .cs-m-word {
      display: inline;
      opacity: 0.24;
      transition: opacity 0.35s ease;
    }
    .cs-m-word.is-lit {
      opacity: 1;
    }

    /* Velocity-Skew Gallery */
    .cs-gallery {
      background: var(--cs-obsidian);
      padding: 80px 24px 128px;
    }
    .cs-gallery-head {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      justify-content: space-between;
      gap: 20px;
      margin-bottom: 56px;
    }
    .cs-gallery h2 {
      margin: 0;
      font-size: clamp(1.8rem, 3.8vw, 3.2rem);
      font-weight: 500;
      letter-spacing: -0.02em;
    }
    .cs-gallery-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 56px;
    }
    @media (min-width: 768px) {
      .cs-gallery-grid {
        grid-template-columns: repeat(12, minmax(0, 1fr));
        column-gap: 44px;
        row-gap: 88px;
      }
      .cs-col-7 { grid-column: span 7 / span 7; }
      .cs-col-5 { grid-column: span 5 / span 5; }
      .cs-offset-top { margin-top: 84px; }
      .cs-offset-mid { margin-top: 64px; }
    }
    .cs-card {
      will-change: transform;
    }
    .cs-card-frame {
      position: relative;
      overflow: hidden;
      border-radius: 4px;
      border: 1px solid rgba(255, 255, 255, 0.1);
      background: #121216;
      cursor: pointer;
    }
    .cs-ratio-wide { aspect-ratio: 16 / 10; }
    .cs-ratio-tall { aspect-ratio: 4 / 5; }
    .cs-ratio-cinema { aspect-ratio: 16 / 9; }
    .cs-card-frame img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      will-change: transform;
      transition: filter 0.6s ease;
    }
    .cs-card-frame:hover img { filter: brightness(1.06); }
    .cs-card-meta {
      margin-top: 16px;
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px;
    }
    .cs-card-meta h3 {
      margin: 0;
      font-size: 18px;
      font-weight: 500;
    }
    .cs-card-meta span {
      font-size: 12px;
      color: rgba(245, 242, 236, 0.48);
    }
    .cs-card-cat {
      margin: 6px 0 0;
      font-size: 12px;
      color: rgba(245, 242, 236, 0.56);
    }

    /* CTA & Footer */
    .cs-cta {
      border-top: 1px solid rgba(255, 255, 255, 0.1);
      background: var(--cs-obsidian);
      padding: 112px 24px 64px;
    }
    .cs-cta h2 {
      margin: 0;
      max-width: 780px;
      font-size: clamp(1.9rem, 4.4vw, 3.8rem);
      font-weight: 500;
      line-height: 1.18;
      letter-spacing: -0.02em;
    }
    .cs-footer {
      margin-top: 88px;
      padding-top: 24px;
      border-top: 1px solid rgba(255, 255, 255, 0.1);
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 12px;
      font-size: 12px;
      color: rgba(245, 242, 236, 0.45);
    }

    /* Lightbox */
    .cs-lightbox {
      position: fixed;
      inset: 0;
      z-index: 80;
      background: rgba(5, 5, 7, 0.88);
      backdrop-filter: blur(12px);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .cs-lightbox.is-open { display: flex; }
    .cs-lightbox-panel {
      width: 100%;
      max-width: 820px;
      background: #101014;
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 12px;
      overflow: hidden;
      color: var(--cs-ivory);
    }
    .cs-lightbox-img {
      width: 100%;
      aspect-ratio: 16 / 9;
      object-fit: cover;
      display: block;
    }
    .cs-lightbox-body {
      padding: 24px;
    }
    .cs-lightbox-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    .cs-lightbox-actions {
      display: flex;
      gap: 8px;
    }
    .cs-lb-btn {
      border: 1px solid rgba(255, 255, 255, 0.18);
      background: transparent;
      color: var(--cs-ivory);
      border-radius: 999px;
      padding: 6px 14px;
      font-size: 12px;
    }
    .cs-lb-btn:hover { background: rgba(255, 255, 255, 0.1); }
    .cs-toast {
      position: fixed;
      right: 24px;
      bottom: 24px;
      z-index: 85;
      background: var(--cs-ivory);
      color: var(--cs-ink);
      padding: 12px 20px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 500;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.35);
      opacity: 0;
      transform: translateY(12px);
      pointer-events: none;
      transition: opacity 0.25s ease, transform 0.25s ease;
    }
    .cs-toast.is-open {
      opacity: 1;
      transform: translateY(0);
    }
  </style>
</head>
<body>
${
  showCurtain
    ? `  <div class="cs-curtain" id="cs-curtain" aria-hidden="true">
    <div class="cs-curtain-dot"></div>
    <div class="cs-curtain-brand">${brand}</div>
    <div class="cs-curtain-pct" id="cs-curtain-pct">00%</div>
  </div>`
    : ""
}
${
  showHero
    ? `  <section class="cs-hero" id="hero">
    <header class="cs-nav">
      <div class="brand"><span class="brand-dot"></span><span>${brand}</span></div>
      <nav class="cs-nav-links" aria-label="页面导航">
        ${showManifesto ? `<a href="#manifesto">宣言</a>` : ""}
        ${showGallery ? `<a href="#gallery">典藏作品</a>` : ""}
        ${showCta ? `<a href="#cta">共创联络</a>` : ""}
      </nav>
      <a class="cs-nav-cta" href="#cta">${ctaText}</a>
    </header>
    <div class="cs-frame-lines" aria-hidden="true">
      <div class="cs-hl-top"></div>
      <div class="cs-hl-bot"></div>
      <div class="cs-vl-left"></div>
      <div class="cs-vl-right"></div>
      <div class="cs-scroll-cue">向下滚动 · 步入银幕</div>
    </div>
    <div class="cs-window-wrap">
      <div class="cs-window" id="cs-window">
        <img class="cs-hero-img" src="${heroArt}" alt="${brand}" />
        ${config.enableWebGL ? `<canvas class="cs-liquid-canvas" id="cs-liquid-webgl"></canvas>` : ""}
        <div class="cs-veil" aria-hidden="true"></div>
        <div class="cs-hero-content">
          <div class="cs-accent-rule"></div>
          <h1 id="cs-hero-title">${heroTitle}</h1>
          <p class="hero-sub">${heroSubtitle}</p>
          <a class="magnetic-btn" href="#cta">${ctaText} ↗</a>
        </div>
      </div>
    </div>
  </section>`
    : ""
}
${
  showManifesto
    ? `  <section class="cs-manifesto" id="manifesto">
    <div class="cs-container">
      <p class="cs-eyebrow">01 / MANIFESTO</p>
      <p class="cs-manifesto-text" id="cs-manifesto-text">光线并非空间的装饰，而是时间在器物与银幕间留下的呼吸。我们以克制的秩序，雕刻可被凝视的数字境域。</p>
    </div>
  </section>`
    : ""
}
${
  showGallery
    ? `  <section class="cs-gallery" id="gallery">
    <div class="cs-container">
      <div class="cs-gallery-head">
        <div>
          <p class="cs-eyebrow">02 / SELECTED ARCHIVE</p>
          <h2>典藏影像画廊</h2>
        </div>
        <p style="margin:0;max-width:340px;font-size:13px;line-height:1.7;color:rgba(245,242,236,0.56);">随滚动速度柔和倾斜的四幅影像篇章，点击任意画面进入全屏静谧灯箱。</p>
      </div>
      <div class="cs-gallery-grid">
        ${works
          .map(
            (w, idx) => `        <article class="cs-card ${w.span}" data-cs-card>
          <div class="cs-card-frame ${w.ratio}" data-cs-open="${idx}" role="button" tabindex="0" aria-label="查看作品：${w.title}">
            <img src="${w.img}" alt="${w.title}" data-cs-card-img />
          </div>
          <div class="cs-card-meta">
            <h3>${w.title}</h3>
            <span>${w.meta}</span>
          </div>
          <p class="cs-card-cat">${w.idx} · ${w.cat}</p>
        </article>`
          )
          .join("\n")}
      </div>
    </div>
  </section>`
    : ""
}
${
  showCta
    ? `  <section class="cs-cta" id="cta">
    <div class="cs-container">
      <p class="cs-eyebrow">03 / COLLABORATION</p>
      <h2>以克制的秩序，共创下一幕值得凝视的数字作品。</h2>
      <button type="button" class="magnetic-btn" id="cs-inquiry-btn">${ctaText} ↗</button>
      <footer class="cs-footer">
        <span>© ${new Date().getFullYear()} ${brand}</span>
        <span>光影剧场 · 独立离线体验</span>
      </footer>
    </div>
  </section>`
    : ""
}
  <div class="cs-lightbox" id="cs-lightbox" role="dialog" aria-modal="true" aria-hidden="true">
    <div class="cs-lightbox-panel">
      <img class="cs-lightbox-img" id="cs-lb-img" src="" alt="" />
      <div class="cs-lightbox-body">
        <div class="cs-lightbox-top">
          <div>
            <div style="font-size:11px;letter-spacing:0.2em;color:${accent};" id="cs-lb-meta"></div>
            <h3 style="margin:6px 0 0;font-size:20px;font-weight:500;" id="cs-lb-title"></h3>
          </div>
          <div class="cs-lightbox-actions">
            <button type="button" class="cs-lb-btn" id="cs-lb-prev">上一幅</button>
            <button type="button" class="cs-lb-btn" id="cs-lb-next">下一幅</button>
            <button type="button" class="cs-lb-btn" id="cs-lb-close">关闭</button>
          </div>
        </div>
        <p style="margin:14px 0 0;font-size:14px;line-height:1.75;color:rgba(245,242,236,0.72);" id="cs-lb-caption"></p>
      </div>
    </div>
  </div>
  <div class="cs-toast" id="cs-toast">已收到共创意向，我们将在 24 小时内与您联络。</div>

  <script>
    (function () {
      var SPEED = ${speed};
      var REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      var WORKS = ${worksJson};

      // 1. Opening Curtain
      var curtain = document.getElementById("cs-curtain");
      var pctEl = document.getElementById("cs-curtain-pct");
      if (curtain) {
        if (REDUCED) {
          curtain.classList.add("is-done");
        } else {
          var p = 0;
          var timer = window.setInterval(function () {
            p = Math.min(100, p + Math.round(11 * SPEED + Math.random() * 14));
            if (pctEl) pctEl.textContent = (p < 10 ? "0" : "") + p + "%";
            if (p >= 100) {
              window.clearInterval(timer);
              window.setTimeout(function () {
                curtain.classList.add("is-done");
              }, 160);
            }
          }, 42);
        }
      }

      // 2. WebGL1-safe velocity liquid refraction shader
      var canvas = document.getElementById("cs-liquid-webgl");
      if (canvas && !REDUCED) {
        var gl = canvas.getContext("webgl", { alpha: true, antialias: true, powerPreference: "high-performance" });
        if (gl) {
          var vsSrc = "attribute vec2 aPos; varying vec2 vUv; void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }";
          var fsSrc = [
            "precision mediump float;",
            "uniform float uTime;",
            "uniform vec2 uRes;",
            "uniform vec2 uMouse;",
            "uniform vec2 uVel;",
            "uniform float uSpeed;",
            "uniform vec3 uAccent;",
            "varying vec2 vUv;",
            "void main() {",
            "  float aspect = uRes.x / max(uRes.y, 1.0);",
            "  vec2 diff = (vUv - uMouse) * vec2(aspect, 1.0);",
            "  float dist = length(diff);",
            "  float field = exp(-dist * dist * 5.2);",
            "  float wideField = exp(-dist * dist * 1.9);",
            "  float velMag = clamp(uSpeed, 0.0, 1.35);",
            "  float ripple = sin(dist * 18.0 - uTime * 4.2) * exp(-dist * 3.4);",
            "  vec2 radialDir = dist > 0.0001 ? diff / dist : vec2(0.0);",
            "  vec2 flowOffset = uVel * field * 0.09 + radialDir * ripple * velMag * 0.018;",
            "  vec2 uv = vUv - flowOffset;",
            "  float beam = exp(-3.0 * abs((uv.x - 0.55) * 0.78 + (uv.y - 0.48) * 0.52));",
            "  float sheen = max(0.0, ripple) * field * velMag * 0.28;",
            "  vec3 col = uAccent * (beam * 0.24 + sheen);",
            "  col.r += length(uVel) * wideField * 0.16;",
            "  col.b += length(uVel) * field * 0.14;",
            "  gl_FragColor = vec4(col, clamp(beam * 0.35 + sheen + velMag * field * 0.25, 0.0, 0.85));",
            "}"
          ].join("\\n");

          function makeShader(type, src) {
            var s = gl.createShader(type);
            gl.shaderSource(s, src);
            gl.compileShader(s);
            return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
          }
          var vs = makeShader(gl.VERTEX_SHADER, vsSrc);
          var fs = makeShader(gl.FRAGMENT_SHADER, fsSrc);
          if (vs && fs) {
            var prog = gl.createProgram();
            gl.attachShader(prog, vs);
            gl.attachShader(prog, fs);
            gl.linkProgram(prog);
            if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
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
              var uVel = gl.getUniformLocation(prog, "uVel");
              var uSpeed = gl.getUniformLocation(prog, "uSpeed");
              var uAccent = gl.getUniformLocation(prog, "uAccent");

              var mx = 0.5, my = 0.5, lastMx = 0.5, lastMy = 0.5, vx = 0, vy = 0;
              var visible = true;
              window.addEventListener("pointermove", function (e) {
                var r = canvas.getBoundingClientRect();
                if (!r.width || !r.height) return;
                var nx = (e.clientX - r.left) / r.width;
                var ny = 1 - (e.clientY - r.top) / r.height;
                vx += (nx - lastMx) * 2.4;
                vy += (ny - lastMy) * 2.4;
                lastMx = mx = nx;
                lastMy = my = ny;
              }, { passive: true });

              function resizeGl() {
                var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
                canvas.width = Math.max(1, Math.floor(canvas.clientWidth * dpr));
                canvas.height = Math.max(1, Math.floor(canvas.clientHeight * dpr));
                gl.viewport(0, 0, canvas.width, canvas.height);
              }
              resizeGl();
              window.addEventListener("resize", resizeGl);

              if ("IntersectionObserver" in window) {
                new IntersectionObserver(function (entries) {
                  visible = entries[0] ? entries[0].isIntersecting : true;
                }).observe(canvas);
              }

              var t0 = performance.now();
              function drawGl(now) {
                window.requestAnimationFrame(drawGl);
                if (!visible) return;
                vx *= 0.9;
                vy *= 0.9;
                var sp = Math.hypot(vx, vy);
                if (sp < 0.0005) { vx = 0; vy = 0; sp = 0; }
                gl.clearColor(0, 0, 0, 0);
                gl.clear(gl.COLOR_BUFFER_BIT);
                gl.uniform1f(uTime, ((now - t0) / 1000) * SPEED);
                gl.uniform2f(uRes, canvas.width, canvas.height);
                gl.uniform2f(uMouse, mx, my);
                gl.uniform2f(uVel, vx, vy);
                gl.uniform1f(uSpeed, sp);
                gl.uniform3f(uAccent, ${ar.toFixed(4)}, ${ag.toFixed(4)}, ${ab.toFixed(4)});
                gl.drawArrays(gl.TRIANGLES, 0, 6);
              }
              window.requestAnimationFrame(drawGl);
            }
          }
        }
      }

      // 3. Velocity-skewed gallery loop
      var cards = Array.prototype.slice.call(document.querySelectorAll("[data-cs-card]"));
      var cardImgs = Array.prototype.slice.call(document.querySelectorAll("[data-cs-card-img]"));
      if (cards.length > 0 && !REDUCED) {
        var lastScrollY = window.scrollY;
        var lastTime = performance.now();
        var currentSkew = 0;
        function skewTick(now) {
          window.requestAnimationFrame(skewTick);
          var dt = Math.min(0.05, Math.max(0.008, (now - lastTime) / 1000));
          lastTime = now;
          var dy = window.scrollY - lastScrollY;
          lastScrollY = window.scrollY;
          var targetSkew = Math.max(-5, Math.min(5, (dy / dt) * 0.0018));
          currentSkew += (targetSkew - currentSkew) * (1 - Math.exp(-dt * 9.5));
          if (Math.abs(currentSkew) < 0.015 && Math.abs(targetSkew) < 0.015) currentSkew = 0;
          var innerScale = 1 + Math.abs(currentSkew) * 0.012;
          for (var i = 0; i < cards.length; i++) {
            cards[i].style.transform = currentSkew === 0 ? "translate3d(0,0,0)" : "translate3d(0,0,0) skewY(" + currentSkew.toFixed(3) + "deg)";
          }
          for (var j = 0; j < cardImgs.length; j++) {
            cardImgs[j].style.transform = currentSkew === 0 ? "scale(1)" : "scale(" + innerScale.toFixed(4) + ")";
          }
        }
        window.requestAnimationFrame(skewTick);
      }

      // 4. Native clip-path fallback & Manifesto scroll illumination
      var winEl = document.getElementById("cs-window");
      var heroEl = document.getElementById("hero");
      var gsapClipBound = false;
      function updateNativeScroll() {
        if (!gsapClipBound && winEl && heroEl && window.innerWidth >= 768) {
          var rect = heroEl.getBoundingClientRect();
          var progress = Math.max(0, Math.min(1, -rect.top / Math.max(1, window.innerHeight * 0.65)));
          var vy = (11 * (1 - progress)).toFixed(2);
          var vx = (14 * (1 - progress)).toFixed(2);
          var rad = (20 * (1 - progress)).toFixed(1);
          winEl.style.clipPath = "inset(" + vy + "% " + vx + "% round " + rad + "px)";
        }
        var mWords = document.querySelectorAll(".cs-m-word");
        if (mWords.length > 0) {
          var mSec = document.getElementById("manifesto");
          if (mSec) {
            var mr = mSec.getBoundingClientRect();
            var mp = Math.max(0, Math.min(1, (window.innerHeight * 0.85 - mr.top) / Math.max(1, mr.height * 0.85)));
            var litCount = Math.round(mp * mWords.length);
            for (var i = 0; i < mWords.length; i++) {
              mWords[i].classList.toggle("is-lit", i <= litCount);
            }
          }
        }
      }

      var manifestoEl = document.getElementById("cs-manifesto-text");
      if (manifestoEl) {
        var mRaw = manifestoEl.textContent || "";
        var mSegs = typeof Intl !== "undefined" && Intl.Segmenter
          ? Array.from(new Intl.Segmenter("zh-CN", { granularity: "word" }).segment(mRaw), function (s) { return s.segment; })
          : mRaw.split("");
        manifestoEl.innerHTML = mSegs.map(function (seg) {
          return '<span class="cs-m-word">' + seg.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</span>";
        }).join("");
      }
      window.addEventListener("scroll", updateNativeScroll, { passive: true });
      updateNativeScroll();

      // 5. Lightbox & Inquiry Toast
      var lb = document.getElementById("cs-lightbox");
      var lbImg = document.getElementById("cs-lb-img");
      var lbMeta = document.getElementById("cs-lb-meta");
      var lbTitle = document.getElementById("cs-lb-title");
      var lbCaption = document.getElementById("cs-lb-caption");
      var activeIdx = 0;
      function openLb(idx) {
        activeIdx = (idx + WORKS.length) % WORKS.length;
        var w = WORKS[activeIdx];
        if (!w || !lb) return;
        lbImg.src = w.img;
        lbImg.alt = w.title;
        lbMeta.textContent = w.idx + " · " + w.en + " · " + w.meta;
        lbTitle.textContent = w.title;
        lbCaption.textContent = w.caption;
        lb.classList.add("is-open");
        lb.setAttribute("aria-hidden", "false");
      }
      function closeLb() {
        if (!lb) return;
        lb.classList.remove("is-open");
        lb.setAttribute("aria-hidden", "true");
      }
      document.querySelectorAll("[data-cs-open]").forEach(function (el) {
        el.addEventListener("click", function () {
          openLb(parseInt(el.getAttribute("data-cs-open") || "0", 10));
        });
      });
      var prevBtn = document.getElementById("cs-lb-prev");
      var nextBtn = document.getElementById("cs-lb-next");
      var closeBtn = document.getElementById("cs-lb-close");
      if (prevBtn) prevBtn.addEventListener("click", function () { openLb(activeIdx - 1); });
      if (nextBtn) nextBtn.addEventListener("click", function () { openLb(activeIdx + 1); });
      if (closeBtn) closeBtn.addEventListener("click", closeLb);
      if (lb) lb.addEventListener("click", function (e) { if (e.target === lb) closeLb(); });
      window.addEventListener("keydown", function (e) {
        if (e.key === "Escape") closeLb();
      });

      var inquiryBtn = document.getElementById("cs-inquiry-btn");
      var toast = document.getElementById("cs-toast");
      if (inquiryBtn && toast) {
        inquiryBtn.addEventListener("click", function () {
          toast.classList.add("is-open");
          window.setTimeout(function () { toast.classList.remove("is-open"); }, 2800);
        });
      }

      // 6. Magnetic buttons
      if (!REDUCED) {
        document.querySelectorAll(".magnetic-btn").forEach(function (btn) {
          btn.addEventListener("pointermove", function (e) {
            var r = btn.getBoundingClientRect();
            var mx = (e.clientX - (r.left + r.width / 2)) * 0.22;
            var my = (e.clientY - (r.top + r.height / 2)) * 0.22;
            btn.style.transform = "translate3d(" + mx.toFixed(1) + "px," + my.toFixed(1) + "px,0)";
          });
          btn.addEventListener("pointerleave", function () {
            btn.style.transform = "translate3d(0,0,0)";
          });
        });
      }

      // 7. GSAP + Lenis enhancement when CDN loads
      window.__initMotionRuntime = function () {
        if (REDUCED || typeof window.gsap === "undefined") return;
        var gsap = window.gsap;
        if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);
        if (typeof window.Lenis === "function") {
          var lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true });
          if (window.ScrollTrigger) lenis.on("scroll", window.ScrollTrigger.update);
          gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
          gsap.ticker.lagSmoothing(0);
        }
        var titleEl = document.getElementById("cs-hero-title");
        if (titleEl && !titleEl.getAttribute("data-split-done")) {
          var raw = titleEl.textContent || "";
          var segs = typeof Intl !== "undefined" && Intl.Segmenter
            ? Array.from(new Intl.Segmenter("zh-CN", { granularity: "word" }).segment(raw), function (s) { return s.segment; })
            : raw.split("");
          titleEl.innerHTML = segs.map(function (s) {
            return '<span class="cs-word-mask"><span class="cs-word">' + s.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</span></span>";
          }).join("");
          titleEl.setAttribute("data-split-done", "1");
          gsap.from(".cs-word", {
            yPercent: 110,
            opacity: 0,
            duration: 0.85 / SPEED,
            stagger: 0.045 / SPEED,
            ease: "power3.out"
          });
        }
        if (window.ScrollTrigger && heroEl && winEl) {
          gsapClipBound = true;
          var mm = gsap.matchMedia();
          mm.add("(min-width: 768px)", function () {
            gsap.to(winEl, {
              clipPath: "inset(0% 0% round 0px)",
              ease: "none",
              scrollTrigger: {
                trigger: heroEl,
                start: "top top",
                end: "+=110%",
                pin: true,
                scrub: 0.6
              }
            });
          });
        }
      };
    })();
  </script>${buildDomesticCdnLoader()}
</body>
</html>`;
}

function buildParticleMorphStandaloneHtml(config: TemplateConfig): string {
  const brand = escapeHtml(config.brandName || "星尘实验室 · AETHER");
  const title = escapeHtml(config.heroTitle || "万千粒子，随念成型");
  const subtitle = escapeHtml(
    config.heroSubtitle ||
      "以实时三维粒子场域重构数字叙事边界，鼠标轻触即可牵引星尘形态演化。"
  );
  const cta = escapeHtml(config.ctaText || "预约粒子共创");
  const accent = sanitizeColor(config.accentColor, "#38BDF8");
  const speed = clampSpeed(config.motionSpeed);
  const showStage = isEnabled(config.enabledSections, "stage");
  const showFormations = isEnabled(config.enabledSections, "formations");
  const showShowcase = isEnabled(config.enabledSections, "showcase");
  const showCta = isEnabled(config.enabledSections, "cta");

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${brand} — 星尘形变粒子宇宙</title>
  <style>
    :root {
      --bg: #05070D;
      --fg: #F8FAFC;
      --muted: rgba(248, 250, 252, 0.62);
      --line: rgba(248, 250, 252, 0.12);
      --accent: ${accent};
      --font-sans: "PingFang SC", "HarmonyOS Sans SC", "MiSans", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif;
    }
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0;
      background: var(--bg); color: var(--fg);
      font-family: var(--font-sans);
      -webkit-font-smoothing: antialiased;
      overflow-x: clip;
    }
    a { color: inherit; text-decoration: none; }
    #pm-canvas {
      position: fixed; inset: 0; width: 100%; height: 100%;
      z-index: 0; pointer-events: none;
    }
    .pm-layer { position: relative; z-index: 2; }
    .pm-nav {
      position: fixed; top: 0; left: 0; right: 0; z-index: 30;
      display: flex; align-items: center; justify-content: space-between;
      padding: 16px clamp(20px, 4vw, 52px);
      background: rgba(5, 7, 13, 0.65); backdrop-filter: blur(14px);
      border-bottom: 1px solid var(--line);
    }
    .pm-brand { display: inline-flex; align-items: center; gap: 10px; font-size: 14px; font-weight: 600; letter-spacing: 0.08em; }
    .pm-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--accent); box-shadow: 0 0 12px var(--accent); }
    .pm-links { display: flex; gap: 24px; font-size: 13px; color: var(--muted); }
    .pm-links a:hover { color: var(--fg); }
    @media (max-width: 767px) { .pm-links { display: none; } }
    .container { width: min(1240px, 100%); margin: 0 auto; padding: 0 clamp(20px, 4vw, 48px); }
    .pm-hero {
      min-height: 100svh; display: flex; flex-direction: column; justify-content: space-between;
      padding: 108px 0 42px;
    }
    .pm-kicker { font-size: 12px; letter-spacing: 0.2em; color: var(--accent); text-transform: uppercase; margin-bottom: 16px; }
    .pm-title { margin: 0; font-size: clamp(38px, 6.5vw, 88px); line-height: 1.08; letter-spacing: -0.025em; font-weight: 700; max-width: 14ch; }
    .pm-sub { margin: 22px 0 0; max-width: 540px; font-size: clamp(15px, 1.4vw, 18px); line-height: 1.75; color: var(--muted); }
    .pm-controls {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
      padding: 14px 18px; border: 1px solid var(--line); border-radius: 16px;
      background: rgba(8, 12, 22, 0.72); backdrop-filter: blur(16px);
    }
    .pm-pills { display: flex; flex-wrap: wrap; gap: 8px; }
    .pm-pill {
      border: 1px solid var(--line); background: rgba(255,255,255,0.03); color: var(--muted);
      padding: 9px 15px; border-radius: 999px; font-size: 13px; cursor: pointer;
      transition: all 0.22s ease; font-family: inherit;
    }
    .pm-pill:hover { color: var(--fg); border-color: rgba(255,255,255,0.28); }
    .pm-pill.is-active {
      background: var(--accent); color: #05070D; border-color: var(--accent); font-weight: 600;
    }
    .pm-hud { font-size: 12px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--muted); }
    .pm-section { padding: clamp(72px, 10vw, 120px) 0; border-top: 1px solid var(--line); }
    .pm-grid-4 { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 18px; margin-top: 32px; }
    .pm-card {
      padding: 24px; border-radius: 14px; border: 1px solid var(--line);
      background: rgba(10, 14, 26, 0.68); backdrop-filter: blur(12px);
      cursor: pointer; transition: border-color 0.25s, transform 0.25s;
    }
    .pm-card:hover, .pm-card.is-active { border-color: var(--accent); transform: translateY(-3px); }
    .pm-card-idx { font-size: 12px; color: var(--accent); font-family: ui-monospace, monospace; letter-spacing: 0.14em; }
    .pm-card h3 { margin: 12px 0 8px; font-size: 20px; }
    .pm-card p { margin: 0; font-size: 14px; line-height: 1.7; color: var(--muted); }
    .pm-showcase-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 22px; margin-top: 32px; }
    .pm-work {
      border-radius: 14px; overflow: hidden; border: 1px solid var(--line);
      background: rgba(10, 14, 24, 0.78); cursor: pointer; transition: transform 0.28s, border-color 0.28s;
    }
    .pm-work:hover { transform: translateY(-4px); border-color: rgba(255,255,255,0.28); }
    .pm-work-vis { aspect-ratio: 16 / 10; position: relative; overflow: hidden; }
    .pm-work-body { padding: 18px 20px; }
    .pm-work-body h3 { margin: 6px 0 4px; font-size: 18px; }
    .pm-work-body p { margin: 0; font-size: 13px; color: var(--muted); }
    .pm-btn {
      display: inline-flex; align-items: center; gap: 10px;
      padding: 14px 28px; border-radius: 999px; border: none;
      background: var(--accent); color: #05070D; font-weight: 700; font-size: 14px;
      cursor: pointer; transition: transform 0.18s ease, opacity 0.2s; font-family: inherit;
    }
    .pm-btn:hover { opacity: 0.92; }
    .pm-footer {
      margin-top: 56px; padding-top: 22px; border-top: 1px solid var(--line);
      display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px;
      font-size: 12px; color: var(--muted);
    }
    .pm-modal {
      position: fixed; inset: 0; z-index: 60; display: none; align-items: center; justify-content: center;
      padding: 20px; background: rgba(3, 5, 10, 0.84); backdrop-filter: blur(12px);
    }
    .pm-modal.is-open { display: flex; }
    .pm-modal-box {
      width: min(640px, 100%); border-radius: 16px; border: 1px solid var(--line);
      background: #0B101D; padding: 26px;
    }
    .pm-modal-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
    .pm-close {
      background: transparent; color: var(--muted); border: 1px solid var(--line);
      border-radius: 999px; padding: 6px 14px; font-size: 12px; cursor: pointer;
    }
  </style>
</head>
<body>
  <canvas id="pm-canvas" aria-hidden="true"></canvas>
  <header class="pm-nav">
    <div class="pm-brand"><span class="pm-dot"></span><span>${brand}</span></div>
    <nav class="pm-links">
      ${showStage ? '<a href="#stage">粒子宇宙</a>' : ""}
      ${showFormations ? '<a href="#formations">几何形态</a>' : ""}
      ${showShowcase ? '<a href="#showcase">实验档案</a>' : ""}
      ${showCta ? '<a href="#cta">联络共创</a>' : ""}
    </nav>
  </header>

  <main class="pm-layer">
    ${
      showStage
        ? `<section class="pm-hero container" id="stage">
      <div>
        <div class="pm-kicker">AETHER PARTICLE FIELD · REALTIME 3D MORPH</div>
        <h1 class="pm-title">${title}</h1>
        <p class="pm-sub">${subtitle}</p>
        <div style="margin-top:28px;">
          <a href="#${showCta ? "cta" : "stage"}" class="pm-btn js-mag">${cta} ↗</a>
        </div>
      </div>
      <div class="pm-controls">
        <div class="pm-pills" id="pm-pills">
          <button type="button" class="pm-pill is-active" data-form="0">01 星云星环</button>
          <button type="button" class="pm-pill" data-form="1">02 莫比乌斯环</button>
          <button type="button" class="pm-pill" data-form="2">03 量子球体</button>
          <button type="button" class="pm-pill" data-form="3">04 流体声波</button>
        </div>
        <div class="pm-hud" id="pm-hud">FORMATION 01 · SPIRAL GALAXY · 640 NODES</div>
      </div>
    </section>`
        : ""
    }

    ${
      showFormations
        ? `<section class="pm-section" id="formations">
      <div class="container">
        <div class="pm-kicker">01 / TOPOLOGY FORMATIONS</div>
        <h2 style="margin:0;font-size:clamp(28px,4vw,44px);">四态三维几何形态</h2>
        <div class="pm-grid-4" id="pm-form-cards">
          <article class="pm-card is-active" data-form="0">
            <div class="pm-card-idx">01 / GALAXY</div>
            <h3>星云星环</h3>
            <p>双旋臂对数螺旋分布，微粒绕中心引力井公转并响应指针扰动。</p>
          </article>
          <article class="pm-card" data-form="1">
            <div class="pm-card-idx">02 / MOBIUS</div>
            <h3>莫比乌斯环</h3>
            <p>单侧连续曲面拓扑，呈现无始无终的扭转环带与空间纵深。</p>
          </article>
          <article class="pm-card" data-form="2">
            <div class="pm-card-idx">03 / QUANTUM</div>
            <h3>量子球体</h3>
            <p>黄金角斐波那契球面均匀采样，辅以外层轨道星环共振。</p>
          </article>
          <article class="pm-card" data-form="3">
            <div class="pm-card-idx">04 / WAVE</div>
            <h3>流体声波</h3>
            <p>二维谐波干涉矩阵，粒子随相位实时起伏形成声学浪涌。</p>
          </article>
        </div>
      </div>
    </section>`
        : ""
    }

    ${
      showShowcase
        ? `<section class="pm-section" id="showcase">
      <div class="container">
        <div class="pm-kicker">02 / VISUAL ARCHIVE</div>
        <h2 style="margin:0;font-size:clamp(28px,4vw,44px);">实时图形实验档案</h2>
        <div class="pm-showcase-grid">
          <article class="pm-work" data-work="0">
            <div class="pm-work-vis" style="background:radial-gradient(circle at 30% 30%, ${accent}, #111827 68%, #05070D);"></div>
            <div class="pm-work-body">
              <div class="pm-card-idx">EXP 01 · 2026</div>
              <h3>深空引力透镜场</h3>
              <p>实时粒子流体模拟与交互式光学散景研究</p>
            </div>
          </article>
          <article class="pm-work" data-work="1">
            <div class="pm-work-vis" style="background:linear-gradient(135deg, #0F172A 0%, #312E81 55%, ${accent} 100%);"></div>
            <div class="pm-work-body">
              <div class="pm-card-idx">EXP 02 · 2026</div>
              <h3>声场谐振可视化</h3>
              <p>多频段声波驱动三维点云矩阵动态雕塑</p>
            </div>
          </article>
          <article class="pm-work" data-work="2">
            <div class="pm-work-vis" style="background:radial-gradient(circle at 70% 40%, #A78BFA, #0F172A 62%, #05070D);"></div>
            <div class="pm-work-body">
              <div class="pm-card-idx">EXP 03 · 2025</div>
              <h3>数字展厅空间导航</h3>
              <p>面向品牌发布会的沉浸式粒子过渡系统</p>
            </div>
          </article>
        </div>
      </div>
    </section>`
        : ""
    }

    ${
      showCta
        ? `<section class="pm-section" id="cta">
      <div class="container">
        <div class="pm-kicker">03 / COLLABORATION</div>
        <h2 style="margin:0 0 24px;font-size:clamp(30px,4.6vw,54px);max-width:16ch;">让品牌叙事在实时粒子场中苏醒</h2>
        <button type="button" class="pm-btn js-mag" id="pm-cta-btn">${cta} ↗</button>
        <footer class="pm-footer">
          <span>© ${new Date().getFullYear()} ${brand}</span>
          <span>星尘形变 · 离线可运行单文件导出</span>
        </footer>
      </div>
    </section>`
        : ""
    }
  </main>

  <div class="pm-modal" id="pm-modal" aria-hidden="true">
    <div class="pm-modal-box">
      <div class="pm-modal-head">
        <h3 id="pm-modal-title" style="margin:0;font-size:20px;"></h3>
        <button type="button" class="pm-close" id="pm-modal-close">关闭 (ESC)</button>
      </div>
      <p id="pm-modal-desc" style="margin:14px 0 0;line-height:1.8;color:var(--muted);font-size:14px;"></p>
    </div>
  </div>

  <script>
    (function () {
      var SPEED = ${speed.toFixed(2)};
      var ACCENT = ${JSON.stringify(accent)};
      var REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      var NAMES = [
        "FORMATION 01 · SPIRAL GALAXY",
        "FORMATION 02 · MOBIUS SCULPTURE",
        "FORMATION 03 · QUANTUM SPHERE",
        "FORMATION 04 · HARMONIC WAVE"
      ];
      var WORKS = [
        { title: "深空引力透镜场", desc: "基于实时粒子速度场与软散景渲染，模拟星尘在光标引力井附近的涡旋偏折与能量汇聚。" },
        { title: "声场谐振可视化", desc: "将多组谐波函数映射到三维点云高度场，呈现丝滑流动的数字声学波纹。" },
        { title: "数字展厅空间导航", desc: "在品牌发布会与线上策展场景中，用形态变换替代传统静态切换，提升沉浸体验。" }
      ];

      var canvas = document.getElementById("pm-canvas");
      var ctx = canvas && canvas.getContext("2d");
      var activeForm = 0;
      var hud = document.getElementById("pm-hud");

      function setFormation(idx) {
        activeForm = Math.max(0, Math.min(3, idx));
        document.querySelectorAll("[data-form]").forEach(function (el) {
          el.classList.toggle("is-active", parseInt(el.getAttribute("data-form") || "0", 10) === activeForm);
        });
        if (hud) hud.textContent = NAMES[activeForm] + " · " + count + " NODES";
      }

      document.querySelectorAll("[data-form]").forEach(function (el) {
        el.addEventListener("click", function () {
          setFormation(parseInt(el.getAttribute("data-form") || "0", 10));
        });
      });

      var isMobile = window.innerWidth < 768;
      var count = isMobile ? 320 : 640;
      var particles = [];
      var targets = [[], [], [], []];

      for (var i = 0; i < count; i++) {
        var u = i / count;
        // 0: Spiral Galaxy
        var arm = (i % 3) * ((Math.PI * 2) / 3);
        var rad = 0.25 + Math.pow(u, 0.72) * 1.65;
        var ang = arm + rad * 2.8 + (Math.random() - 0.5) * 0.45;
        targets[0].push([Math.cos(ang) * rad, (Math.random() - 0.5) * 0.28, Math.sin(ang) * rad]);

        // 1: Mobius / Twisted Torus
        var t = u * Math.PI * 2;
        var s = ((i % 16) / 16 - 0.5) * 0.55;
        var rM = 1.25 + s * Math.cos(t * 0.5);
        targets[1].push([rM * Math.cos(t), s * Math.sin(t * 0.5) * 1.4, rM * Math.sin(t)]);

        // 2: Fibonacci Sphere
        var yS = 1 - 2 * ((i + 0.5) / count);
        var rS = Math.sqrt(Math.max(0, 1 - yS * yS));
        var phi = i * 2.3999632;
        var radS = i % 9 === 0 ? 1.75 : 1.15;
        targets[2].push([Math.cos(phi) * rS * radS, yS * radS, Math.sin(phi) * rS * radS]);

        // 3: Wave Grid
        var side = Math.ceil(Math.sqrt(count));
        var gx = ((i % side) / side - 0.5) * 3.1;
        var gz = (Math.floor(i / side) / side - 0.5) * 3.1;
        var gy = Math.sin(gx * 2.3) * Math.cos(gz * 2.3) * 0.48;
        targets[3].push([gx, gy, gz]);

        particles.push({
          x: targets[0][i][0], y: targets[0][i][1], z: targets[0][i][2],
          vx: 0, vy: 0, vz: 0,
          tone: i % 3 === 0 ? ACCENT : i % 3 === 1 ? "#A78BFA" : "#F8FAFC",
          size: 1.1 + (i % 5) * 0.35
        });
      }

      var mx = 0, my = 0, pointerActive = false;
      window.addEventListener("pointermove", function (e) {
        mx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
        my = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
        pointerActive = true;
      }, { passive: true });

      function resize() {
        if (!canvas) return;
        var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
        canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
        if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      resize();
      window.addEventListener("resize", resize);

      var start = performance.now();
      function draw(now) {
        if (!REDUCED) requestAnimationFrame(draw);
        if (!ctx || document.hidden) return;
        var w = window.innerWidth, h = window.innerHeight;
        ctx.fillStyle = "rgba(5, 7, 13, 0.28)";
        ctx.fillRect(0, 0, w, h);

        var t = ((now - start) / 1000) * 0.45 * SPEED;
        var rotY = t + mx * 0.45;
        var rotX = 0.25 + my * 0.25;
        var cosY = Math.cos(rotY), sinY = Math.sin(rotY);
        var cosX = Math.cos(rotX), sinX = Math.sin(rotX);
        var scaleBase = Math.min(w, h) * 0.34;
        var tgtList = targets[activeForm];

        for (var i = 0; i < count; i++) {
          var p = particles[i];
          var tgt = tgtList[i];
          var ty = activeForm === 3 ? Math.sin(tgt[0] * 2.1 + t * 2.4) * Math.cos(tgt[2] * 2.1 + t * 1.6) * 0.48 : tgt[1];
          p.x += (tgt[0] - p.x) * 0.065;
          p.y += (ty - p.y) * 0.065;
          p.z += (tgt[2] - p.z) * 0.065;

          var x1 = p.x * cosY - p.z * sinY;
          var z1 = p.x * sinY + p.z * cosY;
          var y2 = p.y * cosX - z1 * sinX;
          var z2 = p.y * sinX + z1 * cosX;

          var persp = 3.6 / (4.4 + z2);
          var sx = w * 0.5 + x1 * scaleBase * persp;
          var sy = h * 0.5 + y2 * scaleBase * persp;

          if (pointerActive) {
            var px = (mx * 0.5 + 0.5) * w;
            var py = (my * 0.5 + 0.5) * h;
            var dx = sx - px, dy = sy - py;
            var dist = Math.hypot(dx, dy);
            if (dist < 130 && dist > 1) {
              var force = (1 - dist / 130) * 26;
              sx += (dx / dist) * force;
              sy += (dy / dist) * force;
            }
          }

          var alpha = Math.max(0.16, Math.min(0.95, (persp - 0.45) * 1.3));
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.tone;
          ctx.beginPath();
          ctx.arc(sx, sy, Math.max(0.9, p.size * persp), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      if (ctx) {
        ctx.fillStyle = "#05070D";
        ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
        requestAnimationFrame(draw);
      }
      setFormation(0);

      // Modal
      var modal = document.getElementById("pm-modal");
      var mTitle = document.getElementById("pm-modal-title");
      var mDesc = document.getElementById("pm-modal-desc");
      var mClose = document.getElementById("pm-modal-close");
      function closeModal() {
        if (modal) { modal.classList.remove("is-open"); modal.setAttribute("aria-hidden", "true"); }
      }
      document.querySelectorAll("[data-work]").forEach(function (el) {
        el.addEventListener("click", function () {
          var item = WORKS[parseInt(el.getAttribute("data-work") || "0", 10)];
          if (!item || !modal) return;
          mTitle.textContent = item.title;
          mDesc.textContent = item.desc;
          modal.classList.add("is-open");
          modal.setAttribute("aria-hidden", "false");
        });
      });
      if (mClose) mClose.addEventListener("click", closeModal);
      if (modal) modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });
      window.addEventListener("keydown", function (e) { if (e.key === "Escape") closeModal(); });

      var ctaBtn = document.getElementById("pm-cta-btn");
      if (ctaBtn) {
        ctaBtn.addEventListener("click", function () {
          ctaBtn.textContent = "已收到预约意向 ✓";
          window.setTimeout(function () { ctaBtn.textContent = ${JSON.stringify(cta + " ↗")}; }, 2400);
        });
      }
    })();
  </script>${buildDomesticCdnLoader()}
</body>
</html>`;
}

function buildMorphStudio3DStandaloneHtml(config: TemplateConfig): string {
  const brand = escapeHtml(config.brandName || "幻形工坊 · FORMA");
  const title = escapeHtml(config.heroTitle || "一念换肤，实时重塑");
  const subtitle = escapeHtml(
    config.heroSubtitle ||
      "在实时三维材质摄影棚中自由切换液态金属、虹彩琉璃与全息线框，感受瞬时光学重塑。"
  );
  const cta = escapeHtml(config.ctaText || "定制专属 3D 舞台");
  const accent = sanitizeColor(config.accentColor, "#F59E0B");
  const speed = clampSpeed(config.motionSpeed);
  const showStage = isEnabled(config.enabledSections, "stage");
  const showWardrobe = isEnabled(config.enabledSections, "wardrobe");
  const showGallery = isEnabled(config.enabledSections, "gallery");
  const showCta = isEnabled(config.enabledSections, "cta");

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${brand} — 3D 实时变装舞台</title>
  <style>
    :root {
      --bg: #0A0B0E;
      --fg: #F4F4F5;
      --muted: rgba(244, 244, 245, 0.62);
      --line: rgba(255, 255, 255, 0.12);
      --accent: ${accent};
      --tint: rgba(245, 158, 11, 0.14);
      --font-sans: "PingFang SC", "HarmonyOS Sans SC", "MiSans", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif;
    }
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0;
      background: var(--bg); color: var(--fg);
      font-family: var(--font-sans);
      -webkit-font-smoothing: antialiased;
      overflow-x: clip;
      transition: background-color 0.5s ease;
    }
    a { color: inherit; text-decoration: none; }
    .container { width: min(1240px, 100%); margin: 0 auto; padding: 0 clamp(20px, 4vw, 48px); }
    .ms-nav {
      position: fixed; top: 0; left: 0; right: 0; z-index: 30;
      display: flex; align-items: center; justify-content: space-between;
      padding: 16px clamp(20px, 4vw, 48px);
      background: rgba(10, 11, 14, 0.72); backdrop-filter: blur(14px);
      border-bottom: 1px solid var(--line);
    }
    .ms-brand { display: inline-flex; align-items: center; gap: 10px; font-weight: 600; font-size: 14px; letter-spacing: 0.08em; }
    .ms-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--accent); }
    .ms-links { display: flex; gap: 24px; font-size: 13px; color: var(--muted); }
    @media (max-width: 767px) { .ms-links { display: none; } }
    .ms-hero {
      position: relative; min-height: 100svh; padding: 100px 0 38px;
      display: flex; flex-direction: column; justify-content: space-between;
      background: radial-gradient(circle at 55% 44%, var(--tint), transparent 58%);
      transition: background 0.6s ease;
    }
    .ms-scanline {
      position: fixed; inset: 0; z-index: 40; pointer-events: none; opacity: 0;
      background: linear-gradient(180deg, transparent 0%, var(--accent) 50%, transparent 100%);
      transform: translateY(-100%);
    }
    .ms-scanline.is-flash {
      animation: msSweep 0.52s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
    @keyframes msSweep {
      0% { opacity: 0.35; transform: translateY(-100%); }
      50% { opacity: 0.25; }
      100% { opacity: 0; transform: translateY(100%); }
    }
    .ms-hero-grid {
      display: grid; grid-template-columns: 1.05fr 1fr; gap: 28px; align-items: center; flex: 1;
    }
    @media (max-width: 900px) { .ms-hero-grid { grid-template-columns: 1fr; } }
    .ms-kicker { font-size: 12px; letter-spacing: 0.2em; color: var(--accent); margin-bottom: 14px; }
    .ms-title { margin: 0; font-size: clamp(36px, 5.8vw, 78px); line-height: 1.08; font-weight: 700; letter-spacing: -0.02em; }
    .ms-sub { margin: 18px 0 0; color: var(--muted); font-size: 16px; line-height: 1.75; max-width: 480px; }
    .ms-stage-wrap {
      position: relative; aspect-ratio: 4 / 3; border-radius: 20px; border: 1px solid var(--line);
      background: rgba(16, 18, 24, 0.72); overflow: hidden; cursor: grab;
    }
    .ms-stage-wrap:active { cursor: grabbing; }
    #ms-3d-canvas { width: 100%; height: 100%; display: block; }
    .ms-stage-badge {
      position: absolute; top: 14px; left: 16px; font-size: 11px; letter-spacing: 0.14em;
      padding: 6px 10px; border-radius: 999px; border: 1px solid var(--line);
      background: rgba(10, 11, 14, 0.72); color: var(--muted);
    }
    .ms-dock {
      margin-top: 24px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px;
      padding: 14px 18px; border-radius: 16px; border: 1px solid var(--line);
      background: rgba(14, 16, 22, 0.82); backdrop-filter: blur(14px);
    }
    .ms-looks { display: flex; flex-wrap: wrap; gap: 8px; }
    .ms-look-btn {
      display: inline-flex; align-items: center; gap: 8px; padding: 9px 14px;
      border-radius: 999px; border: 1px solid var(--line); background: rgba(255,255,255,0.03);
      color: var(--muted); font-size: 13px; cursor: pointer; font-family: inherit; transition: all 0.2s;
    }
    .ms-look-btn.is-active { background: var(--fg); color: #0A0B0E; border-color: var(--fg); font-weight: 600; }
    .ms-swatch { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }
    .ms-section { padding: clamp(68px, 9vw, 112px) 0; border-top: 1px solid var(--line); }
    .ms-specs { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-top: 28px; }
    .ms-spec {
      padding: 20px; border-radius: 14px; border: 1px solid var(--line); background: rgba(255,255,255,0.025);
    }
    .ms-spec-k { font-size: 12px; color: var(--muted); letter-spacing: 0.12em; }
    .ms-spec-v { margin-top: 10px; font-size: 26px; font-weight: 700; color: var(--accent); font-family: ui-monospace, monospace; }
    .ms-gallery { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 20px; margin-top: 28px; }
    .ms-look-card { border-radius: 14px; overflow: hidden; border: 1px solid var(--line); background: rgba(255,255,255,0.02); }
    .ms-look-vis { aspect-ratio: 4 / 3; }
    .ms-look-meta { padding: 18px; }
    .ms-look-meta h3 { margin: 6px 0 4px; font-size: 17px; }
    .ms-look-meta p { margin: 0; font-size: 13px; color: var(--muted); }
    .ms-btn {
      display: inline-flex; align-items: center; gap: 10px; padding: 14px 28px; border-radius: 999px;
      border: none; background: var(--accent); color: #0A0B0E; font-weight: 700; font-size: 14px;
      cursor: pointer; font-family: inherit;
    }
    .ms-footer {
      margin-top: 48px; padding-top: 20px; border-top: 1px solid var(--line);
      display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; font-size: 12px; color: var(--muted);
    }
  </style>
</head>
<body>
  <div class="ms-scanline" id="ms-scanline" aria-hidden="true"></div>
  <header class="ms-nav">
    <div class="ms-brand"><span class="ms-dot"></span><span>${brand}</span></div>
    <nav class="ms-links">
      ${showStage ? '<a href="#stage">变装舞台</a>' : ""}
      ${showWardrobe ? '<a href="#wardrobe">材质参数</a>' : ""}
      ${showGallery ? '<a href="#gallery">造型画册</a>' : ""}
      ${showCta ? '<a href="#cta">项目定制</a>' : ""}
    </nav>
  </header>

  ${
    showStage
      ? `<section class="ms-hero" id="stage">
    <div class="container" style="display:flex;flex-direction:column;flex:1;justify-content:space-between;">
      <div class="ms-hero-grid">
        <div>
          <div class="ms-kicker">FORMA 3D · REALTIME MATERIAL MORPH</div>
          <h1 class="ms-title">${title}</h1>
          <p class="ms-sub">${subtitle}</p>
          <div style="margin-top:26px;">
            <a href="#${showCta ? "cta" : "stage"}" class="ms-btn">${cta} ↗</a>
          </div>
        </div>
        <div class="ms-stage-wrap" id="ms-stage-wrap">
          <canvas id="ms-3d-canvas"></canvas>
          <div class="ms-stage-badge" id="ms-stage-badge">拖拽 360° 旋转 · 液态铬银</div>
        </div>
      </div>
      <div class="ms-dock">
        <div class="ms-looks" id="ms-looks">
          <button type="button" class="ms-look-btn is-active" data-look="0"><span class="ms-swatch" style="background:#CBD5E1"></span>液态铬银</button>
          <button type="button" class="ms-look-btn" data-look="1"><span class="ms-swatch" style="background:#A78BFA"></span>虹彩琉璃</button>
          <button type="button" class="ms-look-btn" data-look="2"><span class="ms-swatch" style="background:#52525B"></span>哑光黑曜</button>
          <button type="button" class="ms-look-btn" data-look="3"><span class="ms-swatch" style="background:#22D3EE"></span>全息霓虹</button>
          <button type="button" class="ms-look-btn" data-look="4"><span class="ms-swatch" style="background:#F59E0B"></span>暖金丝绒</button>
        </div>
        <div style="font-size:12px;color:var(--muted);" id="ms-look-note">PBR 金属反射 · 冷白影棚三点布光</div>
      </div>
    </div>
  </section>`
      : ""
  }

  ${
    showWardrobe
      ? `<section class="ms-section" id="wardrobe">
    <div class="container">
      <div class="ms-kicker">01 / PBR MATERIAL MATRIX</div>
      <h2 style="margin:0;font-size:clamp(26px,4vw,42px);">当前造型实时材质参数</h2>
      <div class="ms-specs">
        <div class="ms-spec"><div class="ms-spec-k">金属度 METALNESS</div><div class="ms-spec-v" id="sp-metal">0.96</div></div>
        <div class="ms-spec"><div class="ms-spec-k">粗糙度 ROUGHNESS</div><div class="ms-spec-v" id="sp-rough">0.08</div></div>
        <div class="ms-spec"><div class="ms-spec-k">折射系数 IOR</div><div class="ms-spec-v" id="sp-ior">1.52</div></div>
        <div class="ms-spec"><div class="ms-spec-k">主光色温 KELVIN</div><div class="ms-spec-v" id="sp-temp">6400K</div></div>
      </div>
    </div>
  </section>`
      : ""
  }

  ${
    showGallery
      ? `<section class="ms-section" id="gallery">
    <div class="container">
      <div class="ms-kicker">02 / DIGITAL LOOKBOOK</div>
      <h2 style="margin:0;font-size:clamp(26px,4vw,42px);">数字材质造型档案</h2>
      <div class="ms-gallery">
        <article class="ms-look-card">
          <div class="ms-look-vis" style="background:linear-gradient(135deg,#1E293B,#94A3B8 55%,#0F172A);"></div>
          <div class="ms-look-meta"><div class="ms-kicker" style="margin:0;">LOOK 01</div><h3>液态铬银雕塑</h3><p>高镜面反射与冷冽建筑切面光影</p></div>
        </article>
        <article class="ms-look-card">
          <div class="ms-look-vis" style="background:linear-gradient(135deg,#1E1B4B,#A78BFA 50%,#06B6D4);"></div>
          <div class="ms-look-meta"><div class="ms-kicker" style="margin:0;">LOOK 02</div><h3>虹彩琉璃折射</h3><p>双色边缘菲涅耳辉光与通透棱面</p></div>
        </article>
        <article class="ms-look-card">
          <div class="ms-look-vis" style="background:linear-gradient(135deg,#1C1917,#F59E0B 55%,#451A03);"></div>
          <div class="ms-look-meta"><div class="ms-kicker" style="margin:0;">LOOK 03</div><h3>暖金丝绒环带</h3><p>拉丝香槟金与柔焦琥珀影棚主光</p></div>
        </article>
      </div>
    </div>
  </section>`
      : ""
  }

  ${
    showCta
      ? `<section class="ms-section" id="cta">
    <div class="container">
      <div class="ms-kicker">03 / BESPOKE 3D STAGE</div>
      <h2 style="margin:0 0 22px;font-size:clamp(28px,4.5vw,52px);max-width:16ch;">为品牌打造可交互的 3D 实时换肤展厅</h2>
      <button type="button" class="ms-btn" id="ms-cta-btn">${cta} ↗</button>
      <footer class="ms-footer">
        <span>© ${new Date().getFullYear()} ${brand}</span>
        <span>幻形工坊 · 离线可运行单文件导出</span>
      </footer>
    </div>
  </section>`
      : ""
  }

  <script>
    (function () {
      var SPEED = ${speed.toFixed(2)};
      var REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      var LOOKS = [
        { name: "液态铬银", primary: "#E2E8F0", rim: "#38BDF8", tint: "rgba(148,163,184,0.18)", wire: false, metal: "0.96", rough: "0.08", ior: "1.52", temp: "6400K", note: "PBR 金属反射 · 冷白影棚三点布光" },
        { name: "虹彩琉璃", primary: "#C084FC", rim: "#22D3EE", tint: "rgba(167,139,250,0.22)", wire: false, metal: "0.35", rough: "0.05", ior: "2.18", temp: "5800K", note: "高折射透明棱面 · 紫青双色轮廓光" },
        { name: "哑光黑曜", primary: "#3F3F46", rim: "#F59E0B", tint: "rgba(245,158,11,0.14)", wire: false, metal: "0.22", rough: "0.68", ior: "1.45", temp: "3800K", note: "吸光建筑哑面 · 暖金侧逆光勾边" },
        { name: "全息霓虹", primary: "#22D3EE", rim: "#F472B6", tint: "rgba(34,211,238,0.20)", wire: true, metal: "0.80", rough: "0.15", ior: "1.80", temp: "7200K", note: "发光全息线框 · 双核能量脉冲" },
        { name: "暖金丝绒", primary: "#FBBF24", rim: "#FDE68A", tint: "rgba(245,158,11,0.22)", wire: false, metal: "0.88", rough: "0.26", ior: "1.62", temp: "3200K", note: "香槟拉丝金属 · 暖象牙柔光箱" }
      ];
      var activeLook = 0;
      var burst = 0;

      function applyLook(idx) {
        activeLook = idx;
        burst = 1;
        var l = LOOKS[idx];
        document.documentElement.style.setProperty("--tint", l.tint);
        document.querySelectorAll("[data-look]").forEach(function (b) {
          b.classList.toggle("is-active", parseInt(b.getAttribute("data-look") || "0", 10) === idx);
        });
        var badge = document.getElementById("ms-stage-badge");
        if (badge) badge.textContent = "拖拽 360° 旋转 · " + l.name;
        var note = document.getElementById("ms-look-note");
        if (note) note.textContent = l.note;
        var m = document.getElementById("sp-metal"); if (m) m.textContent = l.metal;
        var r = document.getElementById("sp-rough"); if (r) r.textContent = l.rough;
        var ior = document.getElementById("sp-ior"); if (ior) ior.textContent = l.ior;
        var t = document.getElementById("sp-temp"); if (t) t.textContent = l.temp;
        var scan = document.getElementById("ms-scanline");
        if (scan && !REDUCED) {
          scan.classList.remove("is-flash");
          void scan.offsetWidth;
          scan.classList.add("is-flash");
        }
      }

      document.querySelectorAll("[data-look]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          applyLook(parseInt(btn.getAttribute("data-look") || "0", 10));
        });
      });

      // Interactive 3D wireframe/faceted sculpture on Canvas 2D
      var canvas = document.getElementById("ms-3d-canvas");
      var wrap = document.getElementById("ms-stage-wrap");
      var ctx = canvas && canvas.getContext("2d");
      var yaw = 0.4, pitch = 0.25, dragging = false, lx = 0, ly = 0;

      if (wrap) {
        wrap.addEventListener("pointerdown", function (e) { dragging = true; lx = e.clientX; ly = e.clientY; });
        window.addEventListener("pointermove", function (e) {
          if (!dragging) return;
          yaw += (e.clientX - lx) * 0.009;
          pitch = Math.max(-1.1, Math.min(1.1, pitch + (e.clientY - ly) * 0.008));
          lx = e.clientX; ly = e.clientY;
        }, { passive: true });
        window.addEventListener("pointerup", function () { dragging = false; });
      }

      // Octahedron + orbital rings geometry
      var phi = (1 + Math.sqrt(5)) / 2;
      var verts = [
        [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
        [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
        [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]
      ].map(function (v) {
        var len = Math.hypot(v[0], v[1], v[2]);
        return [v[0] / len, v[1] / len, v[2] / len];
      });
      var edges = [
        [0,11],[0,5],[0,1],[0,7],[0,10],[1,5],[5,11],[11,10],[10,7],[7,1],
        [3,9],[3,4],[3,2],[3,6],[3,8],[4,9],[2,4],[6,2],[8,6],[9,8],
        [4,5],[2,11],[6,10],[8,7],[9,1],[5,9],[11,4],[10,2],[7,6],[1,8]
      ];

      function resize() {
        if (!canvas || !wrap) return;
        var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        canvas.width = Math.max(1, Math.floor(wrap.clientWidth * dpr));
        canvas.height = Math.max(1, Math.floor(wrap.clientHeight * dpr));
        if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      resize();
      window.addEventListener("resize", resize);

      function project(v, w, h, sc) {
        var cy = Math.cos(yaw), sy = Math.sin(yaw);
        var cx = Math.cos(pitch), sx = Math.sin(pitch);
        var x1 = v[0] * cy - v[2] * sy;
        var z1 = v[0] * sy + v[2] * cy;
        var y2 = v[1] * cx - z1 * sx;
        var z2 = v[1] * sx + z1 * cx;
        var p = 3.2 / (3.9 + z2);
        return [w * 0.5 + x1 * sc * p, h * 0.5 + y2 * sc * p, z2];
      }

      function render() {
        if (!REDUCED) requestAnimationFrame(render);
        if (!ctx || !wrap || document.hidden) return;
        var w = wrap.clientWidth, h = wrap.clientHeight;
        ctx.clearRect(0, 0, w, h);
        if (!dragging) yaw += 0.008 * SPEED + burst * 0.09;
        burst *= 0.88;

        var look = LOOKS[activeLook];
        var sc = Math.min(w, h) * (0.28 + burst * 0.04);

        // Ambient glow behind sculpture
        var grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, sc * 1.9);
        grad.addColorStop(0, look.rim + "44");
        grad.addColorStop(0.55, look.primary + "18");
        grad.addColorStop(1, "transparent");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Orbital precision rings
        ctx.strokeStyle = look.rim;
        ctx.globalAlpha = 0.42;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.ellipse(w * 0.5, h * 0.5, sc * 1.48, sc * 0.46, yaw * 0.4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(w * 0.5, h * 0.5, sc * 1.22, sc * 0.34, -yaw * 0.3 + 0.8, 0, Math.PI * 2);
        ctx.stroke();

        // Faceted core
        var proj = verts.map(function (v) { return project(v, w, h, sc); });
        if (!look.wire) {
          ctx.globalAlpha = 0.24;
          ctx.fillStyle = look.primary;
          ctx.beginPath();
          ctx.arc(w * 0.5, h * 0.5, sc * 0.92, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.globalAlpha = look.wire ? 0.92 : 0.72;
        ctx.strokeStyle = look.wire ? look.primary : look.rim;
        ctx.lineWidth = look.wire ? 1.6 : 1.1;
        for (var i = 0; i < edges.length; i++) {
          var a = proj[edges[i][0]], b = proj[edges[i][1]];
          ctx.beginPath();
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
          ctx.stroke();
        }

        ctx.globalAlpha = 0.95;
        ctx.fillStyle = look.primary;
        for (var j = 0; j < proj.length; j++) {
          ctx.beginPath();
          ctx.arc(proj[j][0], proj[j][1], 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      if (ctx) requestAnimationFrame(render);
      applyLook(0);

      var ctaBtn = document.getElementById("ms-cta-btn");
      if (ctaBtn) {
        ctaBtn.addEventListener("click", function () {
          ctaBtn.textContent = "已登记定制需求 ✓";
          window.setTimeout(function () { ctaBtn.textContent = ${JSON.stringify(cta + " ↗")}; }, 2400);
        });
      }
    })();
  </script>${buildDomesticCdnLoader()}
</body>
</html>`;
}

function buildCreatorPersonaStandaloneHtml(config: TemplateConfig): string {
  const brand = escapeHtml(config.brandName || "林序 · 交互设计师");
  const title = escapeHtml(config.heroTitle || "用代码与光影，构筑记忆点");
  const subtitle = escapeHtml(
    config.heroSubtitle ||
      "独立创意开发者与视觉交互设计师，专注实时图形、设计系统与高质感品牌数字旗舰。"
  );
  const cta = escapeHtml(config.ctaText || "发起合作交流");
  const accent = sanitizeColor(config.accentColor, "#A78BFA");
  const speed = clampSpeed(config.motionSpeed);
  const showHero = isEnabled(config.enabledSections, "hero");
  const showWorks = isEnabled(config.enabledSections, "works");
  const showSkills = isEnabled(config.enabledSections, "skills");
  const showContact = isEnabled(config.enabledSections, "contact");

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${brand} — 个体引力交互名片</title>
  <style>
    :root {
      --bg: #07080C;
      --fg: #F4F4F8;
      --muted: rgba(244, 244, 248, 0.62);
      --line: rgba(255, 255, 255, 0.11);
      --accent: ${accent};
      --font-sans: "PingFang SC", "HarmonyOS Sans SC", "MiSans", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif;
    }
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0; background: var(--bg); color: var(--fg);
      font-family: var(--font-sans); -webkit-font-smoothing: antialiased;
      overflow-x: clip; scroll-behavior: smooth;
    }
    a { color: inherit; text-decoration: none; }
    #cp-trail { position: fixed; inset: 0; width: 100%; height: 100%; z-index: 0; pointer-events: none; }
    .cp-wrap { position: relative; z-index: 2; padding-bottom: 92px; }
    .container { width: min(1140px, 100%); margin: 0 auto; padding: 0 clamp(20px, 4vw, 44px); }
    .cp-hero { min-height: 94svh; display: flex; align-items: center; padding: 72px 0 48px; }
    .cp-hero-grid { display: grid; grid-template-columns: 1.15fr 0.85fr; gap: 36px; align-items: center; width: 100%; }
    @media (max-width: 860px) { .cp-hero-grid { grid-template-columns: 1fr; } }
    .cp-status {
      display: inline-flex; align-items: center; gap: 8px; padding: 6px 14px; border-radius: 999px;
      border: 1px solid var(--line); background: rgba(255,255,255,0.04); font-size: 12px; color: var(--muted);
    }
    .cp-pulse { width: 8px; height: 8px; border-radius: 50%; background: #34D399; box-shadow: 0 0 10px #34D399; }
    .cp-title { margin: 20px 0 0; font-size: clamp(36px, 5.5vw, 74px); line-height: 1.1; font-weight: 700; letter-spacing: -0.02em; }
    .cp-sub { margin: 18px 0 0; font-size: 16px; line-height: 1.75; color: var(--muted); max-width: 500px; }
    .cp-card-stage { perspective: 1000px; }
    .cp-holo-card {
      position: relative; padding: 28px; border-radius: 22px; border: 1px solid rgba(255,255,255,0.16);
      background: linear-gradient(155deg, rgba(255,255,255,0.08), rgba(255,255,255,0.02));
      backdrop-filter: blur(18px); transform-style: preserve-3d; transition: transform 0.14s ease-out;
      overflow: hidden;
    }
    .cp-glare {
      position: absolute; inset: 0; pointer-events: none;
      background: radial-gradient(circle at var(--gx, 50%) var(--gy, 30%), rgba(255,255,255,0.22), transparent 55%);
    }
    .cp-avatar {
      width: 72px; height: 72px; border-radius: 18px; display: flex; align-items: center; justify-content: center;
      font-size: 26px; font-weight: 700; color: #07080C;
      background: linear-gradient(135deg, var(--accent), #38BDF8);
    }
    .cp-tags { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 18px; }
    .cp-tag { font-size: 12px; padding: 5px 11px; border-radius: 999px; border: 1px solid var(--line); color: var(--muted); }
    .cp-section { padding: clamp(64px, 8vw, 100px) 0; border-top: 1px solid var(--line); }
    .cp-kicker { font-size: 12px; letter-spacing: 0.18em; color: var(--accent); margin-bottom: 12px; }
    .cp-bento { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 18px; margin-top: 26px; }
    .cp-work {
      padding: 22px; border-radius: 18px; border: 1px solid var(--line);
      background: rgba(255,255,255,0.03); cursor: pointer; transition: transform 0.25s, border-color 0.25s;
    }
    .cp-work:hover { transform: translateY(-4px); border-color: var(--accent); }
    .cp-work-thumb { aspect-ratio: 16 / 10; border-radius: 12px; margin-bottom: 16px; }
    .cp-work h3 { margin: 0 0 6px; font-size: 18px; }
    .cp-work p { margin: 0; font-size: 13px; color: var(--muted); line-height: 1.65; }
    .cp-skill-pills { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 22px; }
    .cp-skill {
      padding: 10px 16px; border-radius: 999px; border: 1px solid var(--line);
      background: rgba(255,255,255,0.03); color: var(--fg); font-size: 13px; cursor: pointer;
      transition: all 0.2s; font-family: inherit;
    }
    .cp-skill.is-active { background: var(--accent); color: #07080C; border-color: var(--accent); font-weight: 600; }
    .cp-contact-box {
      padding: clamp(26px, 4vw, 44px); border-radius: 22px; border: 1px solid var(--line);
      background: rgba(255,255,255,0.03); display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 20px;
    }
    .cp-btn {
      display: inline-flex; align-items: center; gap: 8px; padding: 13px 24px; border-radius: 999px;
      border: none; background: var(--accent); color: #07080C; font-weight: 700; font-size: 14px;
      cursor: pointer; font-family: inherit;
    }
    .cp-btn-ghost {
      display: inline-flex; align-items: center; gap: 8px; padding: 13px 22px; border-radius: 999px;
      border: 1px solid var(--line); background: rgba(255,255,255,0.04); color: var(--fg);
      font-size: 14px; cursor: pointer; font-family: inherit;
    }
    .cp-dock {
      position: fixed; left: 50%; bottom: 18px; transform: translateX(-50%); z-index: 40;
      display: flex; gap: 6px; padding: 7px; border-radius: 999px;
      border: 1px solid rgba(255,255,255,0.16); background: rgba(12, 14, 22, 0.84);
      backdrop-filter: blur(18px); box-shadow: 0 12px 36px rgba(0,0,0,0.45);
    }
    .cp-dock-btn {
      padding: 8px 15px; border-radius: 999px; border: none; background: transparent;
      color: var(--muted); font-size: 13px; cursor: pointer; font-family: inherit; transition: all 0.2s; white-space: nowrap;
    }
    .cp-dock-btn.is-active { background: var(--accent); color: #07080C; font-weight: 600; }
    .cp-modal {
      position: fixed; inset: 0; z-index: 60; display: none; align-items: center; justify-content: center;
      padding: 20px; background: rgba(4, 5, 10, 0.84); backdrop-filter: blur(12px);
    }
    .cp-modal.is-open { display: flex; }
    .cp-modal-box { width: min(560px, 100%); border-radius: 18px; border: 1px solid var(--line); background: #0E1019; padding: 24px; }
  </style>
</head>
<body>
  <canvas id="cp-trail" aria-hidden="true"></canvas>
  <div class="cp-wrap">
    ${
      showHero
        ? `<section class="cp-hero container" id="hero">
      <div class="cp-hero-grid">
        <div>
          <span class="cp-status"><span class="cp-pulse"></span>开放合作中 · SHANGHAI</span>
          <h1 class="cp-title">${title}</h1>
          <p class="cp-sub">${subtitle}</p>
          <div style="margin-top:26px;display:flex;flex-wrap:wrap;gap:12px;">
            <a href="#${showContact ? "contact" : "hero"}" class="cp-btn">${cta} ↗</a>
            ${showWorks ? '<a href="#works" class="cp-btn-ghost">浏览代表作</a>' : ""}
          </div>
        </div>
        <div class="cp-card-stage">
          <div class="cp-holo-card" id="cp-holo-card">
            <div class="cp-glare"></div>
            <div style="display:flex;align-items:center;gap:16px;">
              <div class="cp-avatar">${brand.slice(0, 1)}</div>
              <div>
                <div style="font-size:19px;font-weight:700;">${brand}</div>
                <div style="font-size:13px;color:var(--muted);margin-top:4px;">Creative Developer &amp; Interaction Designer</div>
              </div>
            </div>
            <p style="margin:18px 0 0;font-size:14px;line-height:1.7;color:var(--muted);">
              擅长将实时着色器、微交互物理曲线与极简中文排版结合，为品牌与独立产品打造高辨识度线上体验。
            </p>
            <div class="cp-tags">
              <span class="cp-tag">WebGL / GLSL</span>
              <span class="cp-tag">交互动效系统</span>
              <span class="cp-tag">全栈原型</span>
              <span class="cp-tag">2026 档期可约</span>
            </div>
          </div>
        </div>
      </div>
    </section>`
        : ""
    }

    ${
      showWorks
        ? `<section class="cp-section container" id="works">
      <div class="cp-kicker">01 / SIGNATURE WORKS</div>
      <h2 style="margin:0;font-size:clamp(26px,4vw,40px);">精选代表作</h2>
      <div class="cp-bento">
        <article class="cp-work" data-cp-work="0">
          <div class="cp-work-thumb" style="background:linear-gradient(135deg,#1E1B4B,${accent});"></div>
          <h3>器物空间数字志</h3>
          <p>东方器物美学与滚动光影排版结合的交互式线上杂志。</p>
        </article>
        <article class="cp-work" data-cp-work="1">
          <div class="cp-work-thumb" style="background:linear-gradient(135deg,#0F172A,#38BDF8);"></div>
          <h3>光场交互控制台</h3>
          <p>实时光学滤镜与零延迟响应的创意设计工具界面。</p>
        </article>
        <article class="cp-work" data-cp-work="2">
          <div class="cp-work-thumb" style="background:linear-gradient(135deg,#1F2937,#F472B6);"></div>
          <h3>声画演出视觉官网</h3>
          <p>将舞台光束与声波节拍转译为浏览器内实时交互体验。</p>
        </article>
        <article class="cp-work" data-cp-work="3">
          <div class="cp-work-thumb" style="background:linear-gradient(135deg,#18181B,#34D399);"></div>
          <h3>白盒数字美术馆</h3>
          <p>高留白策展框架与物理装裱视觉导览系统。</p>
        </article>
      </div>
    </section>`
        : ""
    }

    ${
      showSkills
        ? `<section class="cp-section container" id="skills">
      <div class="cp-kicker">02 / CAPABILITY MAP</div>
      <h2 style="margin:0;font-size:clamp(26px,4vw,40px);">能力星图与创作领域</h2>
      <div class="cp-skill-pills" id="cp-skills">
        <button type="button" class="cp-skill is-active" data-sk="实时着色器与光学场域（WebGL1 / GLSL / 粒子系统）">实时图形着色器</button>
        <button type="button" class="cp-skill" data-sk="高响应微交互与弹簧动效架构（GSAP / Lenis / 物理曲线）">微交互动效架构</button>
        <button type="button" class="cp-skill" data-sk="中英双语排版规范与组件级设计令牌系统">设计系统与排版</button>
        <button type="button" class="cp-skill" data-sk="从概念原型到高帧率生产级前端整站交付">独立整站交付</button>
      </div>
      <p id="cp-skill-detail" style="margin:20px 0 0;color:var(--muted);font-size:15px;line-height:1.75;">
        实时着色器与光学场域（WebGL1 / GLSL / 粒子系统）
      </p>
    </section>`
        : ""
    }

    ${
      showContact
        ? `<section class="cp-section container" id="contact">
      <div class="cp-kicker">03 / DIRECT CONTACT</div>
      <div class="cp-contact-box">
        <div>
          <h2 style="margin:0 0 8px;font-size:clamp(24px,3.5vw,38px);">有有趣的创意或产品构想？</h2>
          <p style="margin:0;color:var(--muted);font-size:14px;">hello@studio-lin.design · 通常 24 小时内回复</p>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:10px;">
          <button type="button" class="cp-btn" id="cp-copy-btn">一键复制邮箱</button>
          <a href="#hero" class="cp-btn-ghost">${cta} ↗</a>
        </div>
      </div>
      <div style="margin-top:32px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px;font-size:12px;color:var(--muted);">
        <span>© ${new Date().getFullYear()} ${brand}</span>
        <span>个体引力 · 离线可运行单文件导出</span>
      </div>
    </section>`
        : ""
    }
  </div>

  <nav class="cp-dock" aria-label="章节切换">
    ${showHero ? '<button type="button" class="cp-dock-btn is-active" data-jump="hero">关于我</button>' : ""}
    ${showWorks ? '<button type="button" class="cp-dock-btn" data-jump="works">代表作</button>' : ""}
    ${showSkills ? '<button type="button" class="cp-dock-btn" data-jump="skills">能力星图</button>' : ""}
    ${showContact ? '<button type="button" class="cp-dock-btn" data-jump="contact">合作联络</button>' : ""}
  </nav>

  <div class="cp-modal" id="cp-modal" aria-hidden="true">
    <div class="cp-modal-box">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <h3 id="cp-m-title" style="margin:0;"></h3>
        <button type="button" class="cp-btn-ghost" style="padding:6px 12px;font-size:12px;" id="cp-m-close">关闭 (ESC)</button>
      </div>
      <p id="cp-m-desc" style="margin:14px 0 0;color:var(--muted);line-height:1.8;font-size:14px;"></p>
    </div>
  </div>

  <script>
    (function () {
      var SPEED = ${speed.toFixed(2)};
      var ACCENT = ${JSON.stringify(accent)};
      var REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      // 3D Tilt Holographic Card
      var card = document.getElementById("cp-holo-card");
      if (card && !REDUCED) {
        card.addEventListener("pointermove", function (e) {
          var r = card.getBoundingClientRect();
          var px = (e.clientX - r.left) / Math.max(1, r.width);
          var py = (e.clientY - r.top) / Math.max(1, r.height);
          var rx = (0.5 - py) * 14;
          var ry = (px - 0.5) * 16;
          card.style.transform = "rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg)";
          card.style.setProperty("--gx", (px * 100).toFixed(1) + "%");
          card.style.setProperty("--gy", (py * 100).toFixed(1) + "%");
        });
        card.addEventListener("pointerleave", function () {
          card.style.transform = "rotateX(0deg) rotateY(0deg)";
        });
      }

      // Dock navigation
      document.querySelectorAll("[data-jump]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var id = btn.getAttribute("data-jump");
          document.querySelectorAll("[data-jump]").forEach(function (b) { b.classList.toggle("is-active", b === btn); });
          var target = id && document.getElementById(id);
          if (target) target.scrollIntoView({ behavior: "smooth" });
        });
      });

      // Skills toggle
      var skDetail = document.getElementById("cp-skill-detail");
      document.querySelectorAll("[data-sk]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          document.querySelectorAll("[data-sk]").forEach(function (b) { b.classList.toggle("is-active", b === btn); });
          if (skDetail) skDetail.textContent = btn.getAttribute("data-sk") || "";
        });
      });

      // Work modal
      var WORKS = [
        { title: "器物空间数字志", desc: "围绕当代手工器物打造的线上数字刊物，融合中文分词排版动效与柔和自然光影。" },
        { title: "光场交互控制台", desc: "面向创意团队的实时光学参数调节台，在浏览器中实现流畅 60fps 折射预览。" },
        { title: "声画演出视觉官网", desc: "结合音频可视化波形与暗场舞台灯光，为年度巡演提供高记忆点票务与视觉入口。" },
        { title: "白盒数字美术馆", desc: "以物理画框卡纸与策展动线为核心的当代艺术线上馆藏导览空间。" }
      ];
      var modal = document.getElementById("cp-modal");
      var mTitle = document.getElementById("cp-m-title");
      var mDesc = document.getElementById("cp-m-desc");
      function closeModal() { if (modal) { modal.classList.remove("is-open"); modal.setAttribute("aria-hidden", "true"); } }
      document.querySelectorAll("[data-cp-work]").forEach(function (el) {
        el.addEventListener("click", function () {
          var w = WORKS[parseInt(el.getAttribute("data-cp-work") || "0", 10)];
          if (!w || !modal) return;
          mTitle.textContent = w.title; mDesc.textContent = w.desc;
          modal.classList.add("is-open"); modal.setAttribute("aria-hidden", "false");
        });
      });
      var mClose = document.getElementById("cp-m-close");
      if (mClose) mClose.addEventListener("click", closeModal);
      if (modal) modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });
      window.addEventListener("keydown", function (e) { if (e.key === "Escape") closeModal(); });

      // Copy email
      var copyBtn = document.getElementById("cp-copy-btn");
      if (copyBtn) {
        copyBtn.addEventListener("click", function () {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText("hello@studio-lin.design").catch(function () {});
          }
          copyBtn.textContent = "已复制 hello@studio-lin.design ✓";
          window.setTimeout(function () { copyBtn.textContent = "一键复制邮箱"; }, 2200);
        });
      }

      // Mouse trail fluid luminous ribbon
      var canvas = document.getElementById("cp-trail");
      var ctx = canvas && canvas.getContext("2d");
      var pts = [];
      for (var i = 0; i < 20; i++) pts.push({ x: window.innerWidth * 0.5, y: window.innerHeight * 0.45 });
      var tx = window.innerWidth * 0.5, ty = window.innerHeight * 0.45, lastMove = 0;
      window.addEventListener("pointermove", function (e) { tx = e.clientX; ty = e.clientY; lastMove = performance.now(); }, { passive: true });
      function resize() {
        if (!canvas) return;
        var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        canvas.width = Math.max(1, Math.floor(window.innerWidth * dpr));
        canvas.height = Math.max(1, Math.floor(window.innerHeight * dpr));
        if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      resize();
      window.addEventListener("resize", resize);
      function tick(now) {
        if (!REDUCED) requestAnimationFrame(tick);
        if (!ctx || document.hidden) return;
        var w = window.innerWidth, h = window.innerHeight;
        ctx.clearRect(0, 0, w, h);
        if (now - lastMove > 1800) {
          var t = (now / 1000) * 0.55 * SPEED;
          tx = w * (0.5 + 0.24 * Math.sin(t * 1.1));
          ty = h * (0.45 + 0.18 * Math.sin(t * 1.7));
        }
        pts[0].x += (tx - pts[0].x) * 0.16;
        pts[0].y += (ty - pts[0].y) * 0.16;
        for (var i = 1; i < pts.length; i++) {
          pts[i].x += (pts[i - 1].x - pts[i].x) * 0.28;
          pts[i].y += (pts[i - 1].y - pts[i].y) * 0.28;
        }
        for (var j = 1; j < pts.length; j++) {
          var ratio = 1 - j / pts.length;
          ctx.strokeStyle = ACCENT;
          ctx.globalAlpha = ratio * 0.26;
          ctx.lineWidth = ratio * 34;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(pts[j - 1].x, pts[j - 1].y);
          ctx.lineTo(pts[j].x, pts[j].y);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      if (ctx) requestAnimationFrame(tick);
    })();
  </script>${buildDomesticCdnLoader()}
</body>
</html>`;
}

function buildPrismOpticsStandaloneHtml(config: TemplateConfig): string {
  const brand = escapeHtml(config.brandName || "棱镜视界 · PRISM");
  const title = escapeHtml(config.heroTitle || "穿过长虹玻璃，凝视光的形态");
  const subtitle = escapeHtml(
    config.heroSubtitle ||
      "以实时长虹玻璃折射、半调点阵与流体网格着色器，构建克制而锐利的光学交互体验。"
  );
  const cta = escapeHtml(config.ctaText || "探索光学方案");
  const accent = sanitizeColor(config.accentColor, "#38BDF8");
  const speed = clampSpeed(config.motionSpeed);
  const showLens = isEnabled(config.enabledSections, "lens");
  const showGallery = isEnabled(config.enabledSections, "gallery");
  const showManifesto = isEnabled(config.enabledSections, "manifesto");
  const showCta = isEnabled(config.enabledSections, "cta");

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${brand} — 长虹玻璃光学交互站</title>
  <style>
    :root {
      --bg: #07090E;
      --fg: #F1F5F9;
      --muted: rgba(241, 245, 249, 0.62);
      --line: rgba(241, 245, 249, 0.12);
      --accent: ${accent};
      --font-sans: "PingFang SC", "HarmonyOS Sans SC", "MiSans", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif;
    }
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0; background: var(--bg); color: var(--fg);
      font-family: var(--font-sans); -webkit-font-smoothing: antialiased; overflow-x: clip;
    }
    a { color: inherit; text-decoration: none; }
    .container { width: min(1240px, 100%); margin: 0 auto; padding: 0 clamp(20px, 4vw, 48px); }
    .po-nav {
      position: fixed; top: 0; left: 0; right: 0; z-index: 30;
      display: flex; align-items: center; justify-content: space-between;
      padding: 16px clamp(20px, 4vw, 48px);
      background: rgba(7, 9, 14, 0.68); backdrop-filter: blur(14px);
      border-bottom: 1px solid var(--line);
    }
    .po-brand { display: inline-flex; align-items: center; gap: 10px; font-weight: 600; font-size: 14px; letter-spacing: 0.1em; }
    .po-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--accent); }
    .po-links { display: flex; gap: 24px; font-size: 13px; color: var(--muted); }
    @media (max-width: 767px) { .po-links { display: none; } }
    .po-hero {
      position: relative; min-height: 100svh; display: flex; flex-direction: column; justify-content: space-between;
      padding: 108px 0 40px; overflow: hidden;
    }
    #po-optics-canvas { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 0; }
    .po-hero-inner { position: relative; z-index: 2; display: flex; flex-direction: column; justify-content: space-between; flex: 1; gap: 36px; }
    .po-kicker { font-size: 12px; letter-spacing: 0.2em; color: var(--accent); margin-bottom: 14px; }
    .po-title { margin: 0; font-size: clamp(36px, 6.2vw, 84px); line-height: 1.08; font-weight: 700; max-width: 15ch; }
    .po-sub { margin: 18px 0 0; max-width: 540px; font-size: 16px; line-height: 1.75; color: var(--muted); }
    .po-bar {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
      padding: 14px 18px; border-radius: 16px; border: 1px solid var(--line);
      background: rgba(7, 9, 14, 0.78); backdrop-filter: blur(16px);
    }
    .po-modes { display: flex; flex-wrap: wrap; gap: 8px; }
    .po-mode-btn {
      padding: 8px 14px; border-radius: 999px; border: 1px solid var(--line);
      background: rgba(255,255,255,0.03); color: var(--muted); font-size: 13px; cursor: pointer; font-family: inherit;
    }
    .po-mode-btn.is-active { background: var(--accent); color: #07090E; border-color: var(--accent); font-weight: 600; }
    .po-slider-wrap { display: flex; align-items: center; gap: 12px; font-size: 12px; color: var(--muted); }
    .po-slider { accent-color: var(--accent); cursor: pointer; }
    .po-ribbon {
      overflow: hidden; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line);
      padding: 16px 0; background: rgba(255,255,255,0.02);
    }
    .po-track {
      display: flex; gap: 36px; white-space: nowrap; font-size: 13px; letter-spacing: 0.18em; color: var(--muted);
      animation: poScroll 22s linear infinite;
    }
    .po-ribbon:hover .po-track { animation-play-state: paused; }
    @keyframes poScroll { from { transform: translateX(0); } to { transform: translateX(-50%); } }
    .po-section { padding: clamp(72px, 9vw, 118px) 0; border-top: 1px solid var(--line); }
    .po-gallery { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 22px; margin-top: 32px; }
    .po-lens-card {
      border-radius: 16px; overflow: hidden; border: 1px solid var(--line); background: rgba(255,255,255,0.02);
      filter: blur(5px); opacity: 0.62; transform: translateY(14px);
      transition: filter 0.65s ease, opacity 0.65s ease, transform 0.65s ease;
    }
    .po-lens-card.is-sharp { filter: blur(0px); opacity: 1; transform: translateY(0); }
    .po-lens-vis { aspect-ratio: 4 / 3; }
    .po-lens-body { padding: 18px 20px; }
    .po-lens-body h3 { margin: 6px 0 4px; font-size: 18px; }
    .po-lens-body p { margin: 0; font-size: 13px; color: var(--muted); }
    .po-btn {
      display: inline-flex; align-items: center; gap: 10px; padding: 14px 28px; border-radius: 999px;
      border: none; background: var(--accent); color: #07090E; font-weight: 700; font-size: 14px;
      cursor: pointer; font-family: inherit;
    }
    .po-footer {
      margin-top: 48px; padding-top: 20px; border-top: 1px solid var(--line);
      display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; font-size: 12px; color: var(--muted);
    }
  </style>
</head>
<body>
  <header class="po-nav">
    <div class="po-brand"><span class="po-dot"></span><span>${brand}</span></div>
    <nav class="po-links">
      ${showLens ? '<a href="#lens">光学舞台</a>' : ""}
      ${showGallery ? '<a href="#gallery">焦距画廊</a>' : ""}
      ${showManifesto ? '<a href="#manifesto">光学宣言</a>' : ""}
      ${showCta ? '<a href="#cta">预约共创</a>' : ""}
    </nav>
  </header>

  ${
    showLens
      ? `<section class="po-hero" id="lens">
    <canvas id="po-optics-canvas" aria-hidden="true"></canvas>
    <div class="container po-hero-inner">
      <div>
        <div class="po-kicker">PRISM OPTICS · FLUTED GLASS &amp; DITHER LAB</div>
        <h1 class="po-title">${title}</h1>
        <p class="po-sub">${subtitle}</p>
      </div>
      <div class="po-bar">
        <div class="po-modes">
          <button type="button" class="po-mode-btn is-active" data-omode="0">长虹玻璃折射</button>
          <button type="button" class="po-mode-btn" data-omode="1">像素半调点阵</button>
          <button type="button" class="po-mode-btn" data-omode="2">四色流体网格</button>
        </div>
        <label class="po-slider-wrap">
          <span>折射密度</span>
          <input type="range" min="10" max="100" value="56" class="po-slider" id="po-density" />
          <span id="po-density-val">56%</span>
        </label>
      </div>
    </div>
  </section>
  <div class="po-ribbon">
    <div class="po-track">
      <span>FLUTED GLASS REFRACTION</span><span>·</span><span>BAYER HALFTONE DITHER</span><span>·</span><span>CHROMATIC DISPERSION</span><span>·</span><span>FLUID MESH OPTICS</span><span>·</span>
      <span>FLUTED GLASS REFRACTION</span><span>·</span><span>BAYER HALFTONE DITHER</span><span>·</span><span>CHROMATIC DISPERSION</span><span>·</span><span>FLUID MESH OPTICS</span>
    </div>
  </div>`
      : ""
  }

  ${
    showGallery
      ? `<section class="po-section" id="gallery">
    <div class="container">
      <div class="po-kicker">01 / LENS-FOCUS GALLERY</div>
      <h2 style="margin:0;font-size:clamp(26px,4vw,42px);">滚动对焦建筑光影画廊</h2>
      <div class="po-gallery">
        <article class="po-lens-card">
          <div class="po-lens-vis" style="background:repeating-linear-gradient(90deg,rgba(255,255,255,0.08) 0 6px,transparent 6px 14px),linear-gradient(135deg,#0F172A,${accent});"></div>
          <div class="po-lens-body"><div class="po-kicker" style="margin:0;">OPTIC 01</div><h3>柱面长虹折射立面</h3><p>光线穿过垂直棱柱玻璃后的微距色散切片</p></div>
        </article>
        <article class="po-lens-card">
          <div class="po-lens-vis" style="background:radial-gradient(circle at 40% 40%,rgba(241,245,249,0.22) 1px,transparent 2px) 0 0/10px 10px,linear-gradient(135deg,#111827,#1E293B);"></div>
          <div class="po-lens-body"><div class="po-kicker" style="margin:0;">OPTIC 02</div><h3>有序抖动点阵场</h3><p>模拟胶片银盐与数字像素之间的临界秩序</p></div>
        </article>
        <article class="po-lens-card">
          <div class="po-lens-vis" style="background:radial-gradient(circle at 30% 30%,${accent},#1E1B4B 55%,#07090E);"></div>
          <div class="po-lens-body"><div class="po-kicker" style="margin:0;">OPTIC 03</div><h3>四色柔光流体面</h3><p>丝绸般连续演化的高动态暗场环境光</p></div>
        </article>
      </div>
    </div>
  </section>`
      : ""
  }

  ${
    showManifesto
      ? `<section class="po-section" id="manifesto">
    <div class="container">
      <div class="po-kicker">02 / OPTICAL MANIFESTO</div>
      <p style="margin:0;font-size:clamp(24px,3.6vw,44px);line-height:1.48;max-width:26ch;">
        透明并非虚无，而是光线在界面间折射、色散与聚焦的精密秩序。我们用实时光学算法，为数字产品赋予可感知的玻璃温度。
      </p>
    </div>
  </section>`
      : ""
  }

  ${
    showCta
      ? `<section class="po-section" id="cta">
    <div class="container">
      <div class="po-kicker">03 / OPTICAL STUDIO</div>
      <h2 style="margin:0 0 22px;font-size:clamp(28px,4.4vw,52px);max-width:16ch;">为下一代数字体验注入光学质感</h2>
      <button type="button" class="po-btn" id="po-cta-btn">${cta} ↗</button>
      <footer class="po-footer">
        <span>© ${new Date().getFullYear()} ${brand}</span>
        <span>棱镜视界 · 离线可运行单文件导出</span>
      </footer>
    </div>
  </section>`
      : ""
  }

  <script>
    (function () {
      var SPEED = ${speed.toFixed(2)};
      var ACCENT = ${JSON.stringify(accent)};
      var REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      var mode = 0;
      var density = 0.56;

      document.querySelectorAll("[data-omode]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          mode = parseInt(btn.getAttribute("data-omode") || "0", 10);
          document.querySelectorAll("[data-omode]").forEach(function (b) { b.classList.toggle("is-active", b === btn); });
        });
      });
      var slider = document.getElementById("po-density");
      var sliderVal = document.getElementById("po-density-val");
      if (slider) {
        slider.addEventListener("input", function () {
          density = parseInt(slider.value, 10) / 100;
          if (sliderVal) sliderVal.textContent = slider.value + "%";
        });
      }

      // Lens focus IntersectionObserver
      var cards = document.querySelectorAll(".po-lens-card");
      if ("IntersectionObserver" in window && cards.length) {
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (e) { e.target.classList.toggle("is-sharp", e.isIntersecting); });
        }, { threshold: 0.25 });
        cards.forEach(function (c) { io.observe(c); });
      } else {
        cards.forEach(function (c) { c.classList.add("is-sharp"); });
      }

      // Real-time 3-mode optical canvas
      var canvas = document.getElementById("po-optics-canvas");
      var ctx = canvas && canvas.getContext("2d");
      var mx = 0.5, my = 0.5;
      window.addEventListener("pointermove", function (e) {
        mx = e.clientX / Math.max(1, window.innerWidth);
        my = e.clientY / Math.max(1, window.innerHeight);
      }, { passive: true });
      function resize() {
        if (!canvas) return;
        var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        canvas.width = Math.max(1, Math.floor(canvas.clientWidth * dpr));
        canvas.height = Math.max(1, Math.floor(canvas.clientHeight * dpr));
        if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      resize();
      window.addEventListener("resize", resize);

      var start = performance.now();
      function render(now) {
        if (!REDUCED) requestAnimationFrame(render);
        if (!ctx || !canvas || document.hidden) return;
        var w = canvas.clientWidth, h = canvas.clientHeight;
        var t = ((now - start) / 1000) * SPEED;
        ctx.fillStyle = "#07090E";
        ctx.fillRect(0, 0, w, h);

        if (mode === 0) {
          // Fluted glass ribs with chromatic sweep
          var cols = Math.max(14, Math.floor(18 + density * 46));
          var cw = w / cols;
          var lightX = w * (0.25 + mx * 0.5 + Math.sin(t * 0.5) * 0.12);
          for (var i = 0; i < cols; i++) {
            var x = i * cw;
            var dist = Math.abs(x + cw * 0.5 - lightX) / Math.max(1, w * 0.42);
            var intensity = Math.exp(-dist * dist * 2.2);
            var g = ctx.createLinearGradient(x, 0, x + cw, 0);
            g.addColorStop(0, "rgba(56,189,248," + (intensity * 0.08).toFixed(3) + ")");
            g.addColorStop(0.45, "rgba(241,245,249," + (intensity * 0.22).toFixed(3) + ")");
            g.addColorStop(0.55, ACCENT + Math.floor(intensity * 110).toString(16).padStart(2, "0"));
            g.addColorStop(1, "rgba(167,139,250," + (intensity * 0.06).toFixed(3) + ")");
            ctx.fillStyle = g;
            ctx.fillRect(x, 0, cw - 1, h);
          }
        } else if (mode === 1) {
          // Ordered halftone dither grid
          var step = Math.max(14, Math.floor(34 - density * 18));
          for (var y = step * 0.5; y < h; y += step) {
            for (var x2 = step * 0.5; x2 < w; x2 += step) {
              var nx = x2 / w, ny = y / h;
              var d = Math.hypot(nx - mx, ny - my);
              var wave = 0.5 + 0.5 * Math.sin(nx * 6 + t + Math.cos(ny * 5 - t * 0.7));
              var r = Math.max(0.8, (wave * 0.55 + Math.exp(-d * 3.5) * 0.85) * (step * 0.34));
              ctx.fillStyle = d < 0.28 ? ACCENT : "rgba(241,245,249,0.34)";
              ctx.beginPath();
              ctx.arc(x2, y, r, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        } else {
          // 4-pole mesh aurora gradient
          var poles = [
            { x: w * (0.25 + Math.sin(t * 0.4) * 0.14), y: h * 0.32, c: ACCENT },
            { x: w * (0.72 + Math.cos(t * 0.35) * 0.14), y: h * 0.65, c: "#818CF8" },
            { x: w * mx, y: h * my, c: "#34D399" }
          ];
          for (var k = 0; k < poles.length; k++) {
            var rad = Math.max(w, h) * (0.35 + density * 0.25);
            var gr = ctx.createRadialGradient(poles[k].x, poles[k].y, 0, poles[k].x, poles[k].y, rad);
            gr.addColorStop(0, poles[k].c + "55");
            gr.addColorStop(1, "transparent");
            ctx.fillStyle = gr;
            ctx.fillRect(0, 0, w, h);
          }
        }
      }
      if (ctx) requestAnimationFrame(render);

      var ctaBtn = document.getElementById("po-cta-btn");
      if (ctaBtn) {
        ctaBtn.addEventListener("click", function () {
          ctaBtn.textContent = "已发送光学方案咨询 ✓";
          window.setTimeout(function () { ctaBtn.textContent = ${JSON.stringify(cta + " ↗")}; }, 2400);
        });
      }
    })();
  </script>${buildDomesticCdnLoader()}
</body>
</html>`;
}

function buildDepthTunnelStandaloneHtml(config: TemplateConfig): string {
  const brand = escapeHtml(config.brandName || "时空回廊 · VORTEX");
  const title = escapeHtml(config.heroTitle || "向前穿行，步入三维展廊");
  const subtitle = escapeHtml(
    config.heroSubtitle ||
      "告别扁平垂直切片，以真实 Z 轴三维透视推拉穿越六座悬浮数字艺术展框。"
  );
  const cta = escapeHtml(config.ctaText || "预约空间展厅");
  const accent = sanitizeColor(config.accentColor, "#E2C7B5");
  const speed = clampSpeed(config.motionSpeed);
  const showTunnel = isEnabled(config.enabledSections, "tunnel");
  const showArchive = isEnabled(config.enabledSections, "archive");
  const showCta = isEnabled(config.enabledSections, "cta");

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${brand} — 3D Z 轴纵深漫游画廊</title>
  <style>
    :root {
      --bg: #06070A;
      --fg: #F5F2EC;
      --muted: rgba(245, 242, 236, 0.60);
      --line: rgba(245, 242, 236, 0.13);
      --accent: ${accent};
      --font-sans: "PingFang SC", "HarmonyOS Sans SC", "MiSans", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif;
    }
    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0; background: var(--bg); color: var(--fg);
      font-family: var(--font-sans); -webkit-font-smoothing: antialiased; overflow-x: clip;
    }
    a { color: inherit; text-decoration: none; }
    .container { width: min(1200px, 100%); margin: 0 auto; padding: 0 clamp(20px, 4vw, 44px); }
    .dt-nav {
      position: fixed; top: 0; left: 0; right: 0; z-index: 30;
      display: flex; align-items: center; justify-content: space-between;
      padding: 16px clamp(20px, 4vw, 44px);
      background: rgba(6, 7, 10, 0.72); backdrop-filter: blur(14px);
      border-bottom: 1px solid var(--line);
    }
    .dt-brand { display: inline-flex; align-items: center; gap: 10px; font-size: 14px; font-weight: 600; letter-spacing: 0.1em; }
    .dt-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--accent); }
    .dt-runway { position: relative; min-height: 360vh; }
    .dt-viewport {
      position: sticky; top: 0; height: 100vh; overflow: hidden;
      perspective: 1100px; display: flex; align-items: center; justify-content: center;
      background:
        radial-gradient(circle at 50% 50%, rgba(226,199,181,0.08), transparent 55%),
        linear-gradient(180deg, #06070A 0%, #0B0D13 100%);
    }
    .dt-grid-bg {
      position: absolute; inset: 0; pointer-events: none; opacity: 0.35;
      background-image:
        linear-gradient(to right, rgba(245,242,236,0.08) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(245,242,236,0.08) 1px, transparent 1px);
      background-size: 96px 96px;
      mask-image: radial-gradient(circle at 50% 50%, black 20%, transparent 78%);
    }
    .dt-world {
      position: relative; width: 100%; height: 100%;
      transform-style: preserve-3d; transition: transform 0.12s ease-out;
    }
    .dt-frame {
      position: absolute; left: 50%; top: 50%;
      width: min(520px, 84vw); margin-left: calc(min(520px, 84vw) / -2); margin-top: -170px;
      border-radius: 16px; overflow: hidden; border: 1px solid rgba(245,242,236,0.2);
      background: #101218; box-shadow: 0 28px 80px rgba(0,0,0,0.65);
      cursor: pointer; will-change: transform, opacity;
    }
    .dt-frame-vis { height: 220px; position: relative; }
    .dt-frame-meta { padding: 16px 20px; display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
    .dt-hud-top {
      position: absolute; top: 82px; left: 0; right: 0; z-index: 12; text-align: center; pointer-events: none;
      padding: 0 20px;
    }
    .dt-hud-top h1 { margin: 0; font-size: clamp(26px, 4.2vw, 52px); font-weight: 700; letter-spacing: -0.02em; }
    .dt-hud-top p { margin: 8px auto 0; max-width: 520px; font-size: 14px; color: var(--muted); }
    .dt-hud-bottom {
      position: absolute; bottom: 22px; left: 50%; transform: translateX(-50%); z-index: 15;
      display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 8px;
      padding: 10px 14px; border-radius: 999px; border: 1px solid var(--line);
      background: rgba(8, 10, 16, 0.84); backdrop-filter: blur(14px); max-width: 94vw;
    }
    .dt-stop {
      padding: 6px 12px; border-radius: 999px; border: 1px solid var(--line); background: transparent;
      color: var(--muted); font-size: 12px; cursor: pointer; font-family: ui-monospace, monospace;
    }
    .dt-stop.is-active { background: var(--accent); color: #06070A; border-color: var(--accent); font-weight: 700; }
    .dt-section { padding: clamp(68px, 9vw, 112px) 0; border-top: 1px solid var(--line); }
    .dt-kicker { font-size: 12px; letter-spacing: 0.2em; color: var(--accent); margin-bottom: 12px; }
    .dt-archive-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px; margin-top: 28px; }
    .dt-arch-row {
      padding: 18px 20px; border-radius: 12px; border: 1px solid var(--line);
      background: rgba(255,255,255,0.025); display: flex; justify-content: space-between; align-items: center; gap: 12px;
      cursor: pointer;
    }
    .dt-arch-row:hover { border-color: var(--accent); }
    .dt-btn {
      display: inline-flex; align-items: center; gap: 10px; padding: 14px 28px; border-radius: 999px;
      border: none; background: var(--accent); color: #06070A; font-weight: 700; font-size: 14px; cursor: pointer; font-family: inherit;
    }
    .dt-modal {
      position: fixed; inset: 0; z-index: 60; display: none; align-items: center; justify-content: center;
      padding: 20px; background: rgba(4, 5, 8, 0.88); backdrop-filter: blur(12px);
    }
    .dt-modal.is-open { display: flex; }
    .dt-modal-box { width: min(600px, 100%); border-radius: 16px; border: 1px solid var(--line); background: #0E1016; padding: 24px; }
    .dt-footer {
      margin-top: 48px; padding-top: 20px; border-top: 1px solid var(--line);
      display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; font-size: 12px; color: var(--muted);
    }
  </style>
</head>
<body>
  <header class="dt-nav">
    <div class="dt-brand"><span class="dt-dot"></span><span>${brand}</span></div>
    <div style="font-size:12px;font-family:ui-monospace,monospace;color:var(--muted);" id="dt-depth-readout">Z: 0000m</div>
  </header>

  ${
    showTunnel
      ? `<section class="dt-runway" id="tunnel">
    <div class="dt-viewport">
      <div class="dt-grid-bg" aria-hidden="true"></div>
      <div class="dt-hud-top">
        <h1>${title}</h1>
        <p>${subtitle}</p>
      </div>
      <div class="dt-world" id="dt-world"></div>
      <div class="dt-hud-bottom">
        <button type="button" class="dt-stop" id="dt-prev">← 后退</button>
        <button type="button" class="dt-stop is-active" data-stop="0">01</button>
        <button type="button" class="dt-stop" data-stop="1">02</button>
        <button type="button" class="dt-stop" data-stop="2">03</button>
        <button type="button" class="dt-stop" data-stop="3">04</button>
        <button type="button" class="dt-stop" data-stop="4">05</button>
        <button type="button" class="dt-stop" data-stop="5">06</button>
        <button type="button" class="dt-stop" id="dt-next">前进 →</button>
      </div>
    </div>
  </section>`
      : ""
  }

  ${
    showArchive
      ? `<section class="dt-section" id="archive">
    <div class="container">
      <div class="dt-kicker">01 / SPATIAL EXHIBITION INDEX</div>
      <h2 style="margin:0;font-size:clamp(26px,4vw,42px);">空间展陈编目</h2>
      <div class="dt-archive-grid" id="dt-archive-list"></div>
    </div>
  </section>`
      : ""
  }

  ${
    showCta
      ? `<section class="dt-section" id="cta">
    <div class="container">
      <div class="dt-kicker">02 / CURATORIAL INQUIRY</div>
      <h2 style="margin:0 0 22px;font-size:clamp(28px,4.4vw,50px);max-width:16ch;">定制属于品牌的三维纵深数字展廊</h2>
      <button type="button" class="dt-btn" id="dt-cta-btn">${cta} ↗</button>
      <footer class="dt-footer">
        <span>© ${new Date().getFullYear()} ${brand}</span>
        <span>时空回廊 · 离线可运行单文件导出</span>
      </footer>
    </div>
  </section>`
      : ""
  }

  <div class="dt-modal" id="dt-modal" aria-hidden="true">
    <div class="dt-modal-box">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
        <h3 id="dt-m-title" style="margin:0;"></h3>
        <button type="button" class="dt-stop" id="dt-m-close">关闭 (ESC)</button>
      </div>
      <p id="dt-m-desc" style="margin:14px 0 0;color:var(--muted);line-height:1.8;font-size:14px;"></p>
    </div>
  </div>

  <script>
    (function () {
      var SPEED = ${speed.toFixed(2)};
      var ACCENT = ${JSON.stringify(accent)};
      var REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      var FRAMES = [
        { idx: "01", title: "光域序章 · 建筑切面", z: -200, x: -120, y: -24, bg: "linear-gradient(135deg,#1C1917,#57534E 55%," + ACCENT + ")", desc: "深度坐标 Z=-200：以建筑立面侧光开启三维空间序列。" },
        { idx: "02", title: "静默柱廊 · 清水微光", z: -800, x: 130, y: 28, bg: "linear-gradient(135deg,#0F172A,#334155 55%,#94A3B8)", desc: "深度坐标 Z=-800：还原自然天光在混凝土廊柱间的推移。" },
        { idx: "03", title: "银盐宽画幅 · 暗室纪实", z: -1400, x: -110, y: 36, bg: "linear-gradient(135deg,#18181B,#3F3F46 55%," + ACCENT + ")", desc: "深度坐标 Z=-1400：以 35mm 银盐层次凝练时间停顿。" },
        { idx: "04", title: "器物肌理 · 象牙纸本", z: -2000, x: 120, y: -30, bg: "linear-gradient(135deg,#292524,#78716C 55%,#D6D3D1)", desc: "深度坐标 Z=-2000：在数字空间重建器物的手触温润感。" },
        { idx: "05", title: "高定褶皱 · 丝绸暗影", z: -2600, x: -100, y: -18, bg: "linear-gradient(135deg,#1E1B4B,#4338CA 55%," + ACCENT + ")", desc: "深度坐标 Z=-2600：捕捉高定面料在微光下的雕塑折痕。" },
        { idx: "06", title: "白盒终章 · 无限消失点", z: -3200, x: 80, y: 18, bg: "linear-gradient(135deg,#09090B,#27272A 55%," + ACCENT + ")", desc: "深度坐标 Z=-3200：空间回廊尽头的静默凝视时刻。" }
      ];

      var world = document.getElementById("dt-world");
      var archiveList = document.getElementById("dt-archive-list");
      var frameEls = [];
      var modal = document.getElementById("dt-modal");
      var mTitle = document.getElementById("dt-m-title");
      var mDesc = document.getElementById("dt-m-desc");

      function openModal(item) {
        if (!modal) return;
        mTitle.textContent = item.idx + " · " + item.title;
        mDesc.textContent = item.desc;
        modal.classList.add("is-open");
        modal.setAttribute("aria-hidden", "false");
      }
      function closeModal() {
        if (!modal) return;
        modal.classList.remove("is-open");
        modal.setAttribute("aria-hidden", "true");
      }

      FRAMES.forEach(function (f, i) {
        if (world) {
          var el = document.createElement("article");
          el.className = "dt-frame";
          el.innerHTML = '<div class="dt-frame-vis" style="background:' + f.bg + ';"></div>' +
            '<div class="dt-frame-meta"><div><span style="color:var(--accent);font-family:ui-monospace,monospace;font-size:12px;">' + f.idx + '</span> <strong style="margin-left:8px;font-size:16px;">' + f.title + '</strong></div><span style="font-size:12px;color:var(--muted);">Z ' + f.z + '</span></div>';
          el.addEventListener("click", function () { openModal(f); });
          world.appendChild(el);
          frameEls.push(el);
        }
        if (archiveList) {
          var row = document.createElement("div");
          row.className = "dt-arch-row";
          row.innerHTML = '<div><span style="color:var(--accent);font-family:ui-monospace,monospace;font-size:12px;">' + f.idx + '</span><strong style="margin-left:10px;">' + f.title + '</strong></div><span style="font-size:12px;color:var(--muted);">Z ' + f.z + '</span>';
          row.addEventListener("click", function () { openModal(f); });
          archiveList.appendChild(row);
        }
      });

      var targetZ = 200, currentZ = 200, activeStop = 0;
      var runway = document.getElementById("tunnel");
      var readout = document.getElementById("dt-depth-readout");

      function updateStopButtons(idx) {
        activeStop = Math.max(0, Math.min(FRAMES.length - 1, idx));
        document.querySelectorAll("[data-stop]").forEach(function (b) {
          b.classList.toggle("is-active", parseInt(b.getAttribute("data-stop") || "0", 10) === activeStop);
        });
      }

      function jumpToStop(idx) {
        updateStopButtons(idx);
        targetZ = -FRAMES[activeStop].z;
        if (runway) {
          var maxScroll = Math.max(1, runway.offsetHeight - window.innerHeight);
          var ratio = activeStop / (FRAMES.length - 1);
          window.scrollTo({ top: runway.offsetTop + ratio * maxScroll, behavior: "smooth" });
        }
      }

      document.querySelectorAll("[data-stop]").forEach(function (b) {
        b.addEventListener("click", function () { jumpToStop(parseInt(b.getAttribute("data-stop") || "0", 10)); });
      });
      var prevBtn = document.getElementById("dt-prev");
      var nextBtn = document.getElementById("dt-next");
      if (prevBtn) prevBtn.addEventListener("click", function () { jumpToStop(activeStop - 1); });
      if (nextBtn) nextBtn.addEventListener("click", function () { jumpToStop(activeStop + 1); });

      window.addEventListener("scroll", function () {
        if (!runway) return;
        var rect = runway.getBoundingClientRect();
        var max = Math.max(1, runway.offsetHeight - window.innerHeight);
        var prog = Math.max(0, Math.min(1, -rect.top / max));
        targetZ = 200 + prog * 3000;
        var near = Math.round(prog * (FRAMES.length - 1));
        updateStopButtons(near);
      }, { passive: true });

      var rx = 0, ry = 0;
      window.addEventListener("pointermove", function (e) {
        if (REDUCED) return;
        ry = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 9;
        rx = (0.5 - e.clientY / Math.max(1, window.innerHeight)) * 7;
      }, { passive: true });

      function tick() {
        if (!REDUCED) requestAnimationFrame(tick);
        currentZ += (targetZ - currentZ) * Math.min(0.18, 0.09 * SPEED);
        if (readout) readout.textContent = "Z: " + Math.round(currentZ).toString().padStart(4, "0") + "m";
        if (world) world.style.transform = "rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg)";
        var mobile = window.innerWidth < 768;
        for (var i = 0; i < frameEls.length; i++) {
          var f = FRAMES[i];
          var relZ = f.z + currentZ;
          var opacity = 1;
          if (relZ > 360) opacity = Math.max(0, 1 - (relZ - 360) / 360);
          else if (relZ < -1800) opacity = Math.max(0.08, 1 + (relZ + 1800) / 1400);
          var ox = mobile ? f.x * 0.22 : f.x;
          frameEls[i].style.transform = "translate3d(" + ox + "px," + f.y + "px," + relZ.toFixed(1) + "px)";
          frameEls[i].style.opacity = opacity.toFixed(3);
          frameEls[i].style.pointerEvents = relZ > -900 && relZ < 420 ? "auto" : "none";
        }
      }
      requestAnimationFrame(tick);

      var mClose = document.getElementById("dt-m-close");
      if (mClose) mClose.addEventListener("click", closeModal);
      if (modal) modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });
      window.addEventListener("keydown", function (e) { if (e.key === "Escape") closeModal(); });

      var ctaBtn = document.getElementById("dt-cta-btn");
      if (ctaBtn) {
        ctaBtn.addEventListener("click", function () {
          ctaBtn.textContent = "已收到空间展厅预约 ✓";
          window.setTimeout(function () { ctaBtn.textContent = ${JSON.stringify(cta + " ↗")}; }, 2400);
        });
      }
    })();
  </script>${buildDomesticCdnLoader()}
</body>
</html>`;
}

function resolvePageTitle(config: TemplateConfig, fallbackTitleZh: string): string {
  const custom = config.customPageTitle?.trim();
  if (custom) return escapeHtml(custom);
  return `${escapeHtml(config.brandName || "Motion Studio")} — ${escapeHtml(fallbackTitleZh)}`;
}

function applyCustomPageTitle(html: string, config: TemplateConfig): string {
  const custom = config.customPageTitle?.trim();
  if (!custom) return html;
  const safe = escapeHtml(custom);
  return html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safe}</title>`);
}

function buildGravityPlaygroundStandaloneHtml(config: TemplateConfig): string {
  const brand = escapeHtml(config.brandName || "引力实验室");
  const heroTitle = escapeHtml(config.heroTitle || "让界面回归真实物理直觉");
  const heroSub = escapeHtml(
    config.heroSubtitle ||
      "2D 实时重力碰撞与惯性抛投沙盒，拖拽任意胶囊感受弹簧阻尼与空间能量反馈。"
  );
  const cta = escapeHtml(config.ctaText || "发起创意实验合作");
  const accent = sanitizeColor(config.accentColor, "#FF4D2E");
  const speed = clampSpeed(config.motionSpeed);
  const pageTitle = resolvePageTitle(config, "引力游乐场 2D 物理碰撞创意站");

  const showHero = isEnabled(config.enabledSections, "hero");
  const showManifesto = isEnabled(config.enabledSections, "manifesto");
  const showShowcase = isEnabled(config.enabledSections, "showcase");
  const showCta = isEnabled(config.enabledSections, "cta");

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${pageTitle}</title>
  <style>
    :root {
      --bg: #F3F1EB;
      --fg: #121214;
      --muted: #57534E;
      --line: rgba(18, 18, 20, 0.12);
      --accent: ${accent};
      --font-sans: "PingFang SC", "HarmonyOS Sans SC", "MiSans", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif;
      --font-mono: "JetBrains Mono", "SFMono-Regular", ui-monospace, Menlo, Monaco, Consolas, monospace;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      background: var(--bg);
      color: var(--fg);
      font-family: var(--font-sans);
      overflow-x: clip;
      -webkit-font-smoothing: antialiased;
    }
    a { color: inherit; text-decoration: none; }
    .gp-header {
      position: sticky; top: 0; z-index: 40;
      display: flex; align-items: center; justify-content: space-between;
      padding: 16px clamp(20px, 4vw, 56px);
      background: rgba(243, 241, 235, 0.86);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--line);
    }
    .brand { display: inline-flex; align-items: center; gap: 10px; font-weight: 700; font-size: 15px; letter-spacing: 0.04em; }
    .brand-dot { width: 9px; height: 9px; border-radius: 999px; background: var(--accent); }
    .gp-nav { display: flex; gap: 22px; font-size: 13px; color: var(--muted); }
    @media (max-width: 760px) { .gp-nav { display: none; } }
    .gp-section { max-width: 1180px; margin: 0 auto; padding: clamp(56px, 7vw, 108px) clamp(20px, 4vw, 56px); }
    .gp-eyebrow { font-family: var(--font-mono); font-size: 12px; letter-spacing: 0.16em; text-transform: uppercase; color: var(--accent); margin-bottom: 14px; }
    h1 { font-size: clamp(34px, 5.8vw, 72px); line-height: 1.08; letter-spacing: -0.03em; max-width: 18ch; }
    .hero-sub { margin-top: 18px; max-width: 56ch; font-size: clamp(15px, 1.5vw, 18px); line-height: 1.7; color: var(--muted); }
    .gp-controls { margin-top: 24px; display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
    .gp-btn {
      border: 1px solid var(--line); background: #FFFFFF; color: var(--fg);
      padding: 9px 18px; border-radius: 999px; font-size: 13px; font-weight: 600;
      cursor: pointer; transition: transform 0.2s ease, background 0.2s ease, color 0.2s ease;
    }
    .gp-btn:hover { transform: translateY(-1px); }
    .gp-btn.primary { background: var(--accent); color: #FFFFFF; border-color: var(--accent); }
    .gp-btn.active { background: var(--fg); color: #FFFFFF; border-color: var(--fg); }
    .gp-arena-wrap {
      margin-top: 28px; position: relative; height: clamp(360px, 54vh, 520px);
      border-radius: 26px; border: 1px solid var(--line);
      background: radial-gradient(circle at 20% 20%, rgba(255,255,255,0.9), rgba(235,231,222,0.85));
      overflow: hidden; touch-action: none; user-select: none;
    }
    #gp-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; cursor: grab; }
    #gp-canvas.grabbing { cursor: grabbing; }
    .gp-hud {
      position: absolute; right: 16px; bottom: 14px; pointer-events: none;
      font-family: var(--font-mono); font-size: 11px; color: var(--muted);
      background: rgba(243,241,235,0.82); padding: 6px 12px; border-radius: 999px; border: 1px solid var(--line);
    }
    .gp-grid-3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 18px; margin-top: 28px; }
    .gp-card {
      background: #FFFFFF; border: 1px solid var(--line); border-radius: 20px; padding: 26px;
      transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.25s ease;
    }
    .gp-card:hover { transform: translateY(-4px); border-color: var(--accent); }
    .gp-grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(290px, 1fr)); gap: 20px; margin-top: 28px; }
    .gp-case { cursor: pointer; }
    .gp-tag { display: inline-block; font-family: var(--font-mono); font-size: 11px; color: var(--accent); margin-bottom: 10px; }
    .gp-modal {
      position: fixed; inset: 0; z-index: 80; display: none; align-items: center; justify-content: center;
      background: rgba(18, 18, 20, 0.72); backdrop-filter: blur(8px); padding: 20px;
    }
    .gp-modal.open { display: flex; }
    .gp-modal-card {
      width: min(560px, 100%); background: #FAF9F5; color: var(--fg);
      border-radius: 24px; padding: 30px; border: 1px solid var(--line);
    }
    .gp-cta-box {
      border-top: 1px solid var(--line);
      display: flex; flex-direction: column; gap: 22px; align-items: flex-start;
    }
    .cta-btn {
      padding: 15px 34px; border-radius: 999px; border: none;
      background: var(--accent); color: #FFFFFF; font-size: 15px; font-weight: 700; cursor: pointer;
    }
    footer {
      margin-top: 48px; width: 100%; padding-top: 20px; border-top: 1px solid var(--line);
      display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px;
      font-size: 12px; color: var(--muted); font-family: var(--font-mono);
    }
  </style>
</head>
<body>
  <header class="gp-header">
    <div class="brand"><span class="brand-dot"></span>${brand}</div>
    <nav class="gp-nav">
      ${showHero ? '<a href="#hero">物理沙盒</a>' : ""}
      ${showManifesto ? '<a href="#manifesto">实验宣言</a>' : ""}
      ${showShowcase ? '<a href="#showcase">实验档案</a>' : ""}
      ${showCta ? '<a href="#cta">合作联络</a>' : ""}
    </nav>
  </header>

  ${
    showHero
      ? `<section id="hero" class="gp-section">
    <div class="gp-eyebrow">GRAVITY PLAYGROUND · 2D PHYSICS SANDBOX</div>
    <h1>${heroTitle}</h1>
    <p class="hero-sub">${heroSub}</p>
    <div class="gp-controls">
      <button type="button" class="gp-btn" id="gp-zero-g">零重力悬浮</button>
      <button type="button" class="gp-btn primary" id="gp-impulse">引力冲击波</button>
      <button type="button" class="gp-btn" id="gp-reset">重置排布</button>
    </div>
    <div class="gp-arena-wrap" id="gp-arena">
      <canvas id="gp-canvas"></canvas>
      <div class="gp-hud" id="gp-hud">GRAVITY 1.0G · 拖拽或抛投任意模块</div>
    </div>
  </section>`
      : ""
  }

  ${
    showManifesto
      ? `<section id="manifesto" class="gp-section" style="border-top:1px solid var(--line);">
    <div class="gp-eyebrow">01 / PHYSICS PHILOSOPHY</div>
    <h2 style="font-size:clamp(26px,3.6vw,44px);letter-spacing:-0.02em;">可触摸的界面动力学</h2>
    <div class="gp-grid-3">
      <div class="gp-card"><div class="gp-tag">01 · ELASTICITY</div><h3 style="margin-bottom:8px;">真实弹性阻尼</h3><p style="font-size:14px;line-height:1.7;color:var(--muted);">以速度、质量与恢复系数替代生硬线性过渡，每一次拖拽都有清晰重量感。</p></div>
      <div class="gp-card"><div class="gp-tag">02 · TACTILE</div><h3 style="margin-bottom:8px;">直觉抛投反馈</h3><p style="font-size:14px;line-height:1.7;color:var(--muted);">鼠标与触控均支持直接抓握与惯性甩出，让用户主动探索品牌能力标签。</p></div>
      <div class="gp-card"><div class="gp-tag">03 · 60FPS</div><h3 style="margin-bottom:8px;">零依赖轻盈运行</h3><p style="font-size:14px;line-height:1.7;color:var(--muted);">纯原生 Canvas 物理积分引擎，离线双击即享丝滑帧率，低功耗零卡顿。</p></div>
    </div>
  </section>`
      : ""
  }

  ${
    showShowcase
      ? `<section id="showcase" class="gp-section" style="border-top:1px solid var(--line);">
    <div class="gp-eyebrow">02 / INTERACTIVE ARCHIVE</div>
    <h2 style="font-size:clamp(26px,3.6vw,44px);letter-spacing:-0.02em;">物理交互实验档案</h2>
    <div class="gp-grid-2">
      <article class="gp-card gp-case" data-title="弹簧磁场排版系统" data-desc="利用斥力势场驱动中文大标题字形随光标呼吸散开，静止时以临界阻尼精准归位。">
        <div class="gp-tag">EXP-01 · MAGNETIC TYPE</div>
        <h3 style="margin-bottom:8px;">弹簧磁场排版系统</h3>
        <p style="font-size:14px;line-height:1.7;color:var(--muted);">点击查看实验笔记与参数细节 →</p>
      </article>
      <article class="gp-card gp-case" data-title="流体碰撞导航胶囊" data-desc="将站点高频标签转化为可抓取碰撞的物理胶囊，兼顾趣味探索与清晰的信息可达性。">
        <div class="gp-tag">EXP-02 · COLLISION NAV</div>
        <h3 style="margin-bottom:8px;">流体碰撞导航胶囊</h3>
        <p style="font-size:14px;line-height:1.7;color:var(--muted);">点击查看实验笔记与参数细节 →</p>
      </article>
    </div>
  </section>`
      : ""
  }

  ${
    showCta
      ? `<section id="cta" class="gp-section gp-cta-box">
    <div class="gp-eyebrow">03 / COLLABORATE</div>
    <h2 style="font-size:clamp(28px,4vw,52px);letter-spacing:-0.025em;">把物理直觉带入你的下一件数字作品</h2>
    <button type="button" class="cta-btn" id="gp-cta-btn">${cta} ↗</button>
    <footer>
      <span>© ${new Date().getFullYear()} ${brand}</span>
      <span>引力游乐场 · 离线交互单页</span>
    </footer>
  </section>`
      : ""
  }

  <div class="gp-modal" id="gp-modal" role="dialog" aria-modal="true">
    <div class="gp-modal-card">
      <div class="gp-tag">EXPERIMENT DETAIL</div>
      <h3 id="gp-modal-title" style="font-size:24px;margin-bottom:12px;"></h3>
      <p id="gp-modal-desc" style="font-size:15px;line-height:1.75;color:var(--muted);margin-bottom:24px;"></p>
      <button type="button" class="gp-btn active" id="gp-modal-close">关闭窗口</button>
    </div>
  </div>

  <script>
    (function () {
      var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      var canvas = document.getElementById("gp-canvas");
      var arena = document.getElementById("gp-arena");
      var hud = document.getElementById("gp-hud");
      var zeroBtn = document.getElementById("gp-zero-g");
      var impBtn = document.getElementById("gp-impulse");
      var resetBtn = document.getElementById("gp-reset");
      var accent = ${JSON.stringify(accent)};
      var speed = ${speed.toFixed(2)};

      if (canvas && arena) {
        var ctx = canvas.getContext("2d");
        var W = 800, H = 420;
        var zeroG = false;
        var labels = ["实时物理引擎", "弹性碰撞", "惯性抛投", "零重力场", "微交互系统", "60FPS 阻尼", "创意实验", "空间排版"];
        var bodies = [];
        var dragBody = null, dragOx = 0, dragOy = 0, lastPx = 0, lastPy = 0;

        function resize() {
          var rect = arena.getBoundingClientRect();
          var dpr = Math.min(window.devicePixelRatio || 1, 2);
          W = Math.max(300, rect.width);
          H = Math.max(320, rect.height);
          canvas.width = Math.round(W * dpr);
          canvas.height = Math.round(H * dpr);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        function spawnBodies() {
          bodies = labels.map(function (text, i) {
            var bw = Math.min(186, Math.max(118, text.length * 16 + 44));
            var bh = 48;
            return {
              text: text,
              x: 40 + ((i * 137) % Math.max(120, W - bw - 80)) + bw / 2,
              y: 50 + Math.floor(i / 3) * 74,
              vx: (Math.random() - 0.5) * 4,
              vy: (Math.random() - 0.5) * 2,
              w: bw,
              h: bh,
              r: Math.max(bw, bh) * 0.44,
              angle: (Math.random() - 0.5) * 0.28,
              va: (Math.random() - 0.5) * 0.02,
              fill: i % 3 === 0 ? accent : i % 3 === 1 ? "#121214" : "#FFFFFF",
              fg: i % 3 === 2 ? "#121214" : "#FFFFFF"
            };
          });
        }

        function getPos(e) {
          var rect = canvas.getBoundingClientRect();
          return { x: e.clientX - rect.left, y: e.clientY - rect.top };
        }

        canvas.addEventListener("pointerdown", function (e) {
          var p = getPos(e);
          for (var i = bodies.length - 1; i >= 0; i--) {
            var b = bodies[i];
            if (Math.abs(p.x - b.x) <= b.w * 0.55 && Math.abs(p.y - b.y) <= b.h * 0.65) {
              dragBody = b;
              dragOx = p.x - b.x;
              dragOy = p.y - b.y;
              lastPx = p.x;
              lastPy = p.y;
              b.vx = 0; b.vy = 0;
              canvas.classList.add("grabbing");
              canvas.setPointerCapture(e.pointerId);
              break;
            }
          }
        });
        canvas.addEventListener("pointermove", function (e) {
          if (!dragBody) return;
          var p = getPos(e);
          dragBody.vx = (p.x - lastPx) * 0.85;
          dragBody.vy = (p.y - lastPy) * 0.85;
          dragBody.x = p.x - dragOx;
          dragBody.y = p.y - dragOy;
          lastPx = p.x;
          lastPy = p.y;
        });
        function endDrag() {
          dragBody = null;
          canvas.classList.remove("grabbing");
        }
        canvas.addEventListener("pointerup", endDrag);
        canvas.addEventListener("pointercancel", endDrag);

        if (zeroBtn) {
          zeroBtn.addEventListener("click", function () {
            zeroG = !zeroG;
            zeroBtn.classList.toggle("active", zeroG);
            zeroBtn.textContent = zeroG ? "恢复 1.0G 重力" : "零重力悬浮";
            if (hud) hud.textContent = (zeroG ? "ZERO-G 0.0G" : "GRAVITY 1.0G") + " · 拖拽或抛投任意模块";
            if (zeroG) {
              bodies.forEach(function (b) { b.vy -= 3.5; b.vx += (Math.random() - 0.5) * 4; });
            }
          });
        }
        if (impBtn) {
          impBtn.addEventListener("click", function () {
            bodies.forEach(function (b) {
              b.vx += (Math.random() - 0.5) * 16;
              b.vy -= 9 + Math.random() * 7;
              b.va += (Math.random() - 0.5) * 0.12;
            });
          });
        }
        if (resetBtn) {
          resetBtn.addEventListener("click", function () { spawnBodies(); });
        }

        function step() {
          ctx.clearRect(0, 0, W, H);
          var g = zeroG ? 0 : 0.42 * speed;
          for (var i = 0; i < bodies.length; i++) {
            var b = bodies[i];
            if (b !== dragBody && !reduced) {
              b.vy += g;
              b.vx *= 0.992;
              b.vy *= 0.992;
              b.x += b.vx;
              b.y += b.vy;
              b.angle += b.va;
              b.va *= 0.96;

              var hw = b.w * 0.5, hh = b.h * 0.5;
              if (b.x - hw < 10) { b.x = 10 + hw; b.vx = Math.abs(b.vx) * 0.76; }
              if (b.x + hw > W - 10) { b.x = W - 10 - hw; b.vx = -Math.abs(b.vx) * 0.76; }
              if (b.y - hh < 10) { b.y = 10 + hh; b.vy = Math.abs(b.vy) * 0.76; }
              if (b.y + hh > H - 10) { b.y = H - 10 - hh; b.vy = -Math.abs(b.vy) * 0.68; b.vx *= 0.92; }
            }
          }
          // Pairwise elastic separation
          for (var a = 0; a < bodies.length; a++) {
            for (var c = a + 1; c < bodies.length; c++) {
              var b1 = bodies[a], b2 = bodies[c];
              var dx = b2.x - b1.x, dy = b2.y - b1.y;
              var dist = Math.hypot(dx, dy) || 1;
              var minDist = (b1.h + b2.h) * 0.68;
              if (dist < minDist) {
                var nx = dx / dist, ny = dy / dist;
                var overlap = (minDist - dist) * 0.5;
                if (b1 !== dragBody) { b1.x -= nx * overlap; b1.y -= ny * overlap; b1.vx -= nx * 0.9; b1.vy -= ny * 0.9; }
                if (b2 !== dragBody) { b2.x += nx * overlap; b2.y += ny * overlap; b2.vx += nx * 0.9; b2.vy += ny * 0.9; }
              }
            }
          }
          // Draw pills
          bodies.forEach(function (b) {
            ctx.save();
            ctx.translate(b.x, b.y);
            ctx.rotate(b.angle);
            var rx = -b.w / 2, ry = -b.h / 2, rad = b.h / 2;
            ctx.beginPath();
            ctx.moveTo(rx + rad, ry);
            ctx.lineTo(rx + b.w - rad, ry);
            ctx.quadraticCurveTo(rx + b.w, ry, rx + b.w, ry + rad);
            ctx.lineTo(rx + b.w, ry + b.h - rad);
            ctx.quadraticCurveTo(rx + b.w, ry + b.h, rx + b.w - rad, ry + b.h);
            ctx.lineTo(rx + rad, ry + b.h);
            ctx.quadraticCurveTo(rx, ry + b.h, rx, ry + b.h - rad);
            ctx.lineTo(rx, ry + rad);
            ctx.quadraticCurveTo(rx, ry, rx + rad, ry);
            ctx.closePath();
            ctx.fillStyle = b.fill;
            ctx.fill();
            ctx.lineWidth = 1.25;
            ctx.strokeStyle = "rgba(18,18,20,0.16)";
            ctx.stroke();
            ctx.fillStyle = b.fg;
            ctx.font = '600 14px "PingFang SC", "Microsoft YaHei", sans-serif';
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(b.text, 0, 1);
            ctx.restore();
          });
          requestAnimationFrame(step);
        }

        resize();
        spawnBodies();
        window.addEventListener("resize", resize);
        requestAnimationFrame(step);
      }

      var modal = document.getElementById("gp-modal");
      var mTitle = document.getElementById("gp-modal-title");
      var mDesc = document.getElementById("gp-modal-desc");
      var mClose = document.getElementById("gp-modal-close");
      function closeModal() { if (modal) modal.classList.remove("open"); }
      document.querySelectorAll(".gp-case").forEach(function (card) {
        card.addEventListener("click", function () {
          if (mTitle) mTitle.textContent = card.getAttribute("data-title") || "";
          if (mDesc) mDesc.textContent = card.getAttribute("data-desc") || "";
          if (modal) modal.classList.add("open");
        });
      });
      if (mClose) mClose.addEventListener("click", closeModal);
      if (modal) modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });
      window.addEventListener("keydown", function (e) { if (e.key === "Escape") closeModal(); });

      var ctaBtn = document.getElementById("gp-cta-btn");
      if (ctaBtn) {
        ctaBtn.addEventListener("click", function () {
          ctaBtn.textContent = "已收到实验合作意向 ✓";
          window.setTimeout(function () { ctaBtn.textContent = ${JSON.stringify(cta + " ↗")}; }, 2400);
        });
      }
    })();
  </script>${buildDomesticCdnLoader()}
</body>
</html>`;
}

function buildWebOsStudioStandaloneHtml(config: TemplateConfig): string {
  const brand = escapeHtml(config.brandName || "云境工作室");
  const heroTitle = escapeHtml(config.heroTitle || "把整个创意工作室装进浏览器桌面");
  const heroSub = escapeHtml(
    config.heroSubtitle ||
      "可自由拖拽、置顶聚焦与一键唤起的多窗口 Web OS 交互工作区，离线双击即刻运行。"
  );
  const cta = escapeHtml(config.ctaText || "预约桌面系统定制");
  const accent = sanitizeColor(config.accentColor, "#38BDF8");
  const pageTitle = resolvePageTitle(config, "云境桌面 交互式多窗口 Web OS 工作室");

  const showDesktop = isEnabled(config.enabledSections, "desktop");
  const showApps = isEnabled(config.enabledSections, "apps");
  const showCta = isEnabled(config.enabledSections, "cta");

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${pageTitle}</title>
  <style>
    :root {
      --bg: #090C14;
      --fg: #F1F5F9;
      --muted: #94A3B8;
      --glass: rgba(18, 22, 34, 0.78);
      --line: rgba(255, 255, 255, 0.12);
      --accent: ${accent};
      --font-sans: "PingFang SC", "HarmonyOS Sans SC", "MiSans", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif;
      --font-mono: "JetBrains Mono", "SFMono-Regular", ui-monospace, Menlo, Monaco, Consolas, monospace;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      background: var(--bg); color: var(--fg); font-family: var(--font-sans);
      overflow-x: clip; -webkit-font-smoothing: antialiased;
    }
    .os-bar {
      position: sticky; top: 0; z-index: 60;
      display: flex; align-items: center; justify-content: space-between;
      padding: 10px 20px; background: rgba(9, 12, 20, 0.84);
      backdrop-filter: blur(14px); border-bottom: 1px solid var(--line);
      font-size: 12px;
    }
    .brand { display: inline-flex; align-items: center; gap: 8px; font-weight: 700; letter-spacing: 0.04em; }
    .brand-dot { width: 8px; height: 8px; border-radius: 999px; background: var(--accent); box-shadow: 0 0 12px var(--accent); }
    .os-bar-right { display: flex; align-items: center; gap: 14px; font-family: var(--font-mono); color: var(--muted); }
    .os-theme-btn {
      border: 1px solid var(--line); background: rgba(255,255,255,0.05); color: var(--fg);
      border-radius: 999px; padding: 4px 10px; font-size: 11px; cursor: pointer;
    }
    .os-stage {
      position: relative; min-height: 620px; padding: 36px clamp(16px, 4vw, 48px) 96px;
      background:
        radial-gradient(circle at 18% 22%, color-mix(in srgb, var(--accent) 22%, transparent), transparent 46%),
        radial-gradient(circle at 82% 76%, rgba(99, 102, 241, 0.16), transparent 48%),
        linear-gradient(180deg, #090C14 0%, #0D1220 100%);
      overflow: hidden;
    }
    .os-stage.alt-bg {
      background:
        radial-gradient(circle at 75% 24%, color-mix(in srgb, var(--accent) 24%, transparent), transparent 48%),
        radial-gradient(circle at 20% 78%, rgba(16, 185, 129, 0.14), transparent 46%),
        linear-gradient(180deg, #080D12 0%, #0F1722 100%);
    }
    .os-hero-intro { max-width: 720px; margin-bottom: 28px; position: relative; z-index: 2; }
    h1 { font-size: clamp(28px, 4.4vw, 52px); line-height: 1.14; letter-spacing: -0.025em; }
    .hero-sub { margin-top: 12px; color: var(--muted); font-size: 15px; line-height: 1.7; }
    .os-workspace { position: relative; min-height: 430px; }
    .os-win {
      position: absolute; width: min(360px, 90vw);
      background: var(--glass); backdrop-filter: blur(18px);
      border: 1px solid var(--line); border-radius: 16px;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.48);
      overflow: hidden; transition: border-color 0.2s ease, opacity 0.2s ease;
    }
    .os-win.focused { border-color: var(--accent); }
    .os-win.closed { display: none; }
    .os-win-head {
      display: flex; align-items: center; justify-content: space-between;
      padding: 10px 14px; background: rgba(255, 255, 255, 0.04);
      border-bottom: 1px solid var(--line); cursor: grab; user-select: none;
    }
    .os-win-head:active { cursor: grabbing; }
    .os-dots { display: flex; gap: 6px; align-items: center; }
    .os-close {
      width: 11px; height: 11px; border-radius: 999px; border: none;
      background: #F43F5E; cursor: pointer;
    }
    .os-dot-amber { width: 11px; height: 11px; border-radius: 999px; background: #F59E0B; opacity: 0.75; }
    .os-dot-green { width: 11px; height: 11px; border-radius: 999px; background: #10B981; opacity: 0.75; }
    .os-win-title { font-size: 12px; font-weight: 600; color: var(--fg); }
    .os-win-body { padding: 16px; font-size: 13px; line-height: 1.7; color: #CBD5E1; }
    .os-term { font-family: var(--font-mono); font-size: 12px; color: #A5F3FC; }
    .os-dock {
      position: fixed; left: 50%; bottom: 18px; transform: translateX(-50%); z-index: 70;
      display: flex; gap: 8px; padding: 8px 12px;
      background: rgba(15, 20, 32, 0.86); backdrop-filter: blur(16px);
      border: 1px solid var(--line); border-radius: 999px;
      box-shadow: 0 18px 42px rgba(0, 0, 0, 0.48);
    }
    .os-dock-btn {
      border: 1px solid transparent; background: rgba(255, 255, 255, 0.06); color: var(--fg);
      border-radius: 999px; padding: 7px 14px; font-size: 12px; font-weight: 600; cursor: pointer;
      transition: transform 0.2s ease, border-color 0.2s ease;
    }
    .os-dock-btn:hover { transform: translateY(-2px); border-color: var(--accent); }
    @media (max-width: 768px) {
      .os-workspace { display: flex; flex-direction: column; gap: 14px; min-height: auto; }
      .os-win { position: relative !important; left: auto !important; top: auto !important; width: 100% !important; }
    }
    .os-section { max-width: 1140px; margin: 0 auto; padding: 72px clamp(20px, 4vw, 48px); border-top: 1px solid var(--line); }
    .os-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 16px; margin-top: 24px; }
    .os-mod {
      background: rgba(255, 255, 255, 0.03); border: 1px solid var(--line);
      border-radius: 16px; padding: 22px; cursor: pointer; transition: border-color 0.2s ease;
    }
    .os-mod:hover { border-color: var(--accent); }
    .cta-btn {
      margin-top: 22px; padding: 14px 32px; border-radius: 999px; border: none;
      background: var(--accent); color: #090C14; font-size: 14px; font-weight: 700; cursor: pointer;
    }
    footer {
      margin-top: 44px; padding-top: 20px; border-top: 1px solid var(--line);
      display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px;
      font-size: 12px; color: var(--muted); font-family: var(--font-mono);
    }
  </style>
</head>
<body>
  <header class="os-bar">
    <div class="brand"><span class="brand-dot"></span>${brand} OS</div>
    <div class="os-bar-right">
      <button type="button" class="os-theme-btn" id="os-bg-toggle">切换光场</button>
      <span id="os-clock">--:--</span>
    </div>
  </header>

  ${
    showDesktop
      ? `<section id="desktop" class="os-stage">
    <div class="os-hero-intro">
      <h1>${heroTitle}</h1>
      <p class="hero-sub">${heroSub}</p>
    </div>
    <div class="os-workspace" id="os-workspace">
      <article class="os-win focused" data-win="about" style="left: 2%; top: 10px; z-index: 12;">
        <div class="os-win-head">
          <div class="os-dots"><button type="button" class="os-close" aria-label="关闭"></button><span class="os-dot-amber"></span><span class="os-dot-green"></span></div>
          <span class="os-win-title">关于工作室 · About</span>
          <span style="font-family:var(--font-mono);font-size:11px;color:var(--muted);">01</span>
        </div>
        <div class="os-win-body">
          <p>${heroSub}</p>
          <p style="margin-top:10px;color:var(--accent);font-family:var(--font-mono);font-size:12px;">拖拽任意窗口标题栏自由排列桌面空间。</p>
        </div>
      </article>

      <article class="os-win" data-win="works" style="left: 34%; top: 56px; z-index: 11;">
        <div class="os-win-head">
          <div class="os-dots"><button type="button" class="os-close" aria-label="关闭"></button><span class="os-dot-amber"></span><span class="os-dot-green"></span></div>
          <span class="os-win-title">精选案例 · Works</span>
          <span style="font-family:var(--font-mono);font-size:11px;color:var(--muted);">02</span>
        </div>
        <div class="os-win-body">
          <ul style="list-style:none;display:grid;gap:8px;">
            <li>• 01 / 空间光学交互官网 — WebGL1 实时渲染</li>
            <li>• 02 / 建筑数字化展陈系统 — 60fps 动效架构</li>
            <li>• 03 / 多终端交互设计系统 — 零依赖离线交付</li>
          </ul>
        </div>
      </article>

      <article class="os-win" data-win="terminal" style="left: 62%; top: 112px; z-index: 10;">
        <div class="os-win-head">
          <div class="os-dots"><button type="button" class="os-close" aria-label="关闭"></button><span class="os-dot-amber"></span><span class="os-dot-green"></span></div>
          <span class="os-win-title">实时终端 · Terminal</span>
          <span style="font-family:var(--font-mono);font-size:11px;color:var(--muted);">03</span>
        </div>
        <div class="os-win-body os-term">
          <div>$ studio --status</div>
          <div style="color:#E2E8F0;margin-top:6px;">[OK] 窗口合成器已就绪 (60fps)</div>
          <div style="color:#E2E8F0;">[OK] 离线单页内核运行中</div>
          <div style="color:var(--accent);margin-top:6px;">$ ready for new commission_</div>
        </div>
      </article>
    </div>
  </section>

  <nav class="os-dock" aria-label="桌面 Dock">
    <button type="button" class="os-dock-btn" data-open="about">关于</button>
    <button type="button" class="os-dock-btn" data-open="works">案例</button>
    <button type="button" class="os-dock-btn" data-open="terminal">终端</button>
  </nav>`
      : ""
  }

  ${
    showApps
      ? `<section id="apps" class="os-section">
    <div style="font-family:var(--font-mono);font-size:12px;color:var(--accent);letter-spacing:0.14em;">STUDIO MODULES</div>
    <h2 style="margin-top:10px;font-size:clamp(24px,3.2vw,38px);">核心数字能力模块</h2>
    <div class="os-grid">
      <div class="os-mod" data-open="about"><h3 style="margin-bottom:8px;">交互系统设计</h3><p style="font-size:13px;color:var(--muted);">为品牌构建具备操作系统级秩序感的桌面交互体验。</p></div>
      <div class="os-mod" data-open="works"><h3 style="margin-bottom:8px;">实时图形与动效</h3><p style="font-size:13px;color:var(--muted);">融合微光玻璃、物理阻尼与轻量 WebGL 氛围光场。</p></div>
      <div class="os-mod" data-open="terminal"><h3 style="margin-bottom:8px;">高可靠工程交付</h3><p style="font-size:13px;color:var(--muted);">支持 React 工程与离线单页双轨导出，开箱即用。</p></div>
    </div>
  </section>`
      : ""
  }

  ${
    showCta
      ? `<section id="cta" class="os-section" style="padding-bottom:108px;">
    <h2 style="font-size:clamp(26px,3.6vw,44px);">开启你的专属桌面数字体验</h2>
    <button type="button" class="cta-btn" id="os-cta-btn">${cta} ↗</button>
    <footer>
      <span>© ${new Date().getFullYear()} ${brand}</span>
      <span>云境桌面 · 离线交互单页</span>
    </footer>
  </section>`
      : ""
  }

  <script>
    (function () {
      var topZ = 20;
      var wins = document.querySelectorAll(".os-win");
      function focusWin(win) {
        wins.forEach(function (w) { w.classList.remove("focused"); });
        win.classList.remove("closed");
        win.classList.add("focused");
        topZ += 1;
        win.style.zIndex = String(topZ);
      }

      wins.forEach(function (win) {
        win.addEventListener("pointerdown", function () { focusWin(win); });
        var closeBtn = win.querySelector(".os-close");
        if (closeBtn) {
          closeBtn.addEventListener("click", function (e) {
            e.stopPropagation();
            win.classList.add("closed");
          });
        }
        var head = win.querySelector(".os-win-head");
        if (head) {
          head.addEventListener("pointerdown", function (e) {
            if (window.innerWidth <= 768) return;
            if (e.target && e.target.classList && e.target.classList.contains("os-close")) return;
            focusWin(win);
            var startX = e.clientX, startY = e.clientY;
            var initL = win.offsetLeft, initT = win.offsetTop;
            function onMove(ev) {
              win.style.left = Math.max(0, initL + (ev.clientX - startX)) + "px";
              win.style.top = Math.max(0, initT + (ev.clientY - startY)) + "px";
            }
            function onUp() {
              window.removeEventListener("pointermove", onMove);
              window.removeEventListener("pointerup", onUp);
            }
            window.addEventListener("pointermove", onMove);
            window.addEventListener("pointerup", onUp);
          });
        }
      });

      document.querySelectorAll("[data-open]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var id = btn.getAttribute("data-open");
          var target = document.querySelector('.os-win[data-win="' + id + '"]');
          if (target) focusWin(target);
        });
      });

      var bgToggle = document.getElementById("os-bg-toggle");
      var desktop = document.getElementById("desktop");
      if (bgToggle && desktop) {
        bgToggle.addEventListener("click", function () { desktop.classList.toggle("alt-bg"); });
      }

      var clock = document.getElementById("os-clock");
      function updateClock() {
        if (!clock) return;
        var d = new Date();
        var hh = String(d.getHours()).padStart(2, "0");
        var mm = String(d.getMinutes()).padStart(2, "0");
        clock.textContent = hh + ":" + mm;
      }
      updateClock();
      window.setInterval(updateClock, 15000);

      var ctaBtn = document.getElementById("os-cta-btn");
      if (ctaBtn) {
        ctaBtn.addEventListener("click", function () {
          ctaBtn.textContent = "已收到定制预约 ✓";
          window.setTimeout(function () { ctaBtn.textContent = ${JSON.stringify(cta + " ↗")}; }, 2400);
        });
      }
    })();
  </script>${buildDomesticCdnLoader()}
</body>
</html>`;
}

function buildScrollExplodeStandaloneHtml(config: TemplateConfig): string {
  const brand = escapeHtml(config.brandName || "解构工坊");
  const heroTitle = escapeHtml(config.heroTitle || "每一微米结构，随滚动层层显影");
  const heroSub = escapeHtml(
    config.heroSubtitle ||
      "工业级 3D 滚动分层拆解舞台：滑动页面或拖动分解滑块，逐层透视内部精密声光架构。"
  );
  const cta = escapeHtml(config.ctaText || "预约工程样机评审");
  const accent = sanitizeColor(config.accentColor, "#F59E0B");
  const pageTitle = resolvePageTitle(config, "解构视界 3D 滚动分层拆解旗舰站");

  const showHero = isEnabled(config.enabledSections, "hero");
  const showLayers = isEnabled(config.enabledSections, "layers");
  const showSpecs = isEnabled(config.enabledSections, "specs");
  const showCta = isEnabled(config.enabledSections, "cta");

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${pageTitle}</title>
  <style>
    :root {
      --bg: #08090C;
      --surface: #111319;
      --fg: #F4F4F5;
      --muted: #A1A1AA;
      --line: rgba(244, 244, 245, 0.13);
      --accent: ${accent};
      --font-sans: "PingFang SC", "HarmonyOS Sans SC", "MiSans", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif;
      --font-mono: "JetBrains Mono", "SFMono-Regular", ui-monospace, Menlo, Monaco, Consolas, monospace;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      background: var(--bg); color: var(--fg); font-family: var(--font-sans);
      overflow-x: clip; -webkit-font-smoothing: antialiased;
    }
    .se-header {
      position: sticky; top: 0; z-index: 50;
      display: flex; align-items: center; justify-content: space-between;
      padding: 15px clamp(20px, 4vw, 56px);
      background: rgba(8, 9, 12, 0.86); backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--line);
    }
    .brand { display: inline-flex; align-items: center; gap: 10px; font-weight: 700; font-size: 14px; letter-spacing: 0.06em; }
    .brand-dot { width: 8px; height: 8px; border-radius: 999px; background: var(--accent); }
    .se-meter { font-family: var(--font-mono); font-size: 12px; color: var(--accent); }
    .se-section { max-width: 1160px; margin: 0 auto; padding: clamp(56px, 7vw, 100px) clamp(20px, 4vw, 56px); }
    .se-eyebrow { font-family: var(--font-mono); font-size: 12px; letter-spacing: 0.16em; color: var(--accent); margin-bottom: 14px; }
    h1 { font-size: clamp(32px, 5.2vw, 64px); line-height: 1.1; letter-spacing: -0.03em; max-width: 18ch; }
    .hero-sub { margin-top: 16px; max-width: 58ch; color: var(--muted); font-size: 15px; line-height: 1.75; }
    .se-toolbar {
      margin-top: 26px; display: flex; flex-wrap: wrap; align-items: center; gap: 16px;
      padding: 14px 18px; border: 1px solid var(--line); border-radius: 16px; background: var(--surface);
    }
    .se-slider { width: min(280px, 100%); accent-color: var(--accent); cursor: pointer; }
    .se-stage-grid {
      margin-top: 28px; display: grid; grid-template-columns: 1.2fr 0.8fr; gap: 22px; align-items: stretch;
    }
    @media (max-width: 860px) { .se-stage-grid { grid-template-columns: 1fr; } }
    .se-viewport {
      position: relative; min-height: 440px; border-radius: 22px; border: 1px solid var(--line);
      background:
        radial-gradient(circle at 50% 45%, color-mix(in srgb, var(--accent) 14%, transparent), transparent 60%),
        linear-gradient(180deg, #0D1017 0%, #090B10 100%);
      display: flex; align-items: center; justify-content: center;
      perspective: 1100px; overflow: hidden;
    }
    .se-stack {
      position: relative; width: 280px; height: 280px;
      transform-style: preserve-3d;
      transform: rotateX(56deg) rotateZ(-36deg);
      transition: transform 0.25s ease-out;
    }
    .se-layer {
      position: absolute; inset: 28px;
      border-radius: 20px; border: 1px solid rgba(255, 255, 255, 0.22);
      background: linear-gradient(135deg, rgba(255, 255, 255, 0.12), rgba(255, 255, 255, 0.03));
      backdrop-filter: blur(6px);
      display: flex; align-items: center; justify-content: space-between; padding: 14px 18px;
      cursor: pointer; transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.2s ease, box-shadow 0.25s ease;
    }
    .se-layer.active {
      border-color: var(--accent);
      box-shadow: 0 0 28px color-mix(in srgb, var(--accent) 34%, transparent);
      background: linear-gradient(135deg, color-mix(in srgb, var(--accent) 26%, transparent), rgba(255, 255, 255, 0.05));
    }
    .se-layer-code { font-family: var(--font-mono); font-size: 11px; color: var(--accent); }
    .se-layer-name { font-size: 13px; font-weight: 600; }
    .se-inspector {
      border-radius: 22px; border: 1px solid var(--line); background: var(--surface);
      padding: 28px; display: flex; flex-direction: column; justify-content: space-between; gap: 18px;
    }
    .se-pill-list { display: flex; flex-wrap: wrap; gap: 8px; }
    .se-pill {
      border: 1px solid var(--line); background: transparent; color: var(--muted);
      padding: 6px 12px; border-radius: 999px; font-family: var(--font-mono); font-size: 12px; cursor: pointer;
    }
    .se-pill.active { background: var(--accent); color: #08090C; border-color: var(--accent); font-weight: 700; }
    .se-spec-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; margin-top: 24px; }
    .se-spec-card { border: 1px solid var(--line); border-radius: 16px; padding: 20px; background: var(--surface); }
    .se-spec-val { margin-top: 8px; font-family: var(--font-mono); font-size: 26px; font-weight: 700; color: var(--accent); }
    .cta-btn {
      margin-top: 22px; padding: 15px 34px; border-radius: 999px; border: none;
      background: var(--accent); color: #08090C; font-size: 15px; font-weight: 700; cursor: pointer;
    }
    footer {
      margin-top: 46px; padding-top: 20px; border-top: 1px solid var(--line);
      display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px;
      font-size: 12px; color: var(--muted); font-family: var(--font-mono);
    }
  </style>
</head>
<body>
  <header class="se-header">
    <div class="brand"><span class="brand-dot"></span>${brand}</div>
    <div class="se-meter" id="se-meter">EXPLODE 56%</div>
  </header>

  ${
    showHero
      ? `<section id="hero" class="se-section">
    <div class="se-eyebrow">SCROLL EXPLODE · 3D LAYER DISASSEMBLY</div>
    <h1>${heroTitle}</h1>
    <p class="hero-sub">${heroSub}</p>
    <div class="se-toolbar">
      <label for="se-range" style="font-family:var(--font-mono);font-size:12px;color:var(--muted);">手动分解行程</label>
      <input id="se-range" class="se-slider" type="range" min="0" max="100" value="56" />
      <span style="font-size:12px;color:var(--muted);">支持页面滚动联动与点击单层检视</span>
    </div>
    <div class="se-stage-grid">
      <div class="se-viewport" id="se-viewport">
        <div class="se-stack" id="se-stack">
          <div class="se-layer active" data-idx="0"><span class="se-layer-code">L01</span><span class="se-layer-name">光学微晶盖板</span></div>
          <div class="se-layer" data-idx="1"><span class="se-layer-code">L02</span><span class="se-layer-name">传感阵列模组</span></div>
          <div class="se-layer" data-idx="2"><span class="se-layer-code">L03</span><span class="se-layer-name">声学阻尼腔体</span></div>
          <div class="se-layer" data-idx="3"><span class="se-layer-code">L04</span><span class="se-layer-name">主控计算基板</span></div>
          <div class="se-layer" data-idx="4"><span class="se-layer-code">L05</span><span class="se-layer-name">一体 CNC 底座</span></div>
        </div>
      </div>
      <aside class="se-inspector">
        <div>
          <div class="se-eyebrow" id="se-ins-code">L01 · OPTICAL SHIELD</div>
          <h2 id="se-ins-title" style="font-size:26px;margin-bottom:12px;">光学微晶盖板</h2>
          <p id="se-ins-desc" style="font-size:14px;line-height:1.8;color:var(--muted);">0.65mm 纳米微晶抗反射表层，透光率 99.4%，表面莫氏硬度 7 级，兼顾触感与低眩光光学表现。</p>
        </div>
        <div class="se-pill-list" id="se-pills">
          <button type="button" class="se-pill active" data-idx="0">L01</button>
          <button type="button" class="se-pill" data-idx="1">L02</button>
          <button type="button" class="se-pill" data-idx="2">L03</button>
          <button type="button" class="se-pill" data-idx="3">L04</button>
          <button type="button" class="se-pill" data-idx="4">L05</button>
        </div>
      </aside>
    </div>
  </section>`
      : ""
  }

  ${
    showLayers
      ? `<section id="layers" class="se-section" style="border-top:1px solid var(--line);">
    <div class="se-eyebrow">01 / FIVE-LAYER ARCHITECTURE</div>
    <h2 style="font-size:clamp(24px,3.4vw,40px);">五层精密工程架构</h2>
    <div class="se-spec-grid">
      <div class="se-spec-card"><div class="se-layer-code">L01 · 光学层</div><p style="margin-top:8px;font-size:13px;color:var(--muted);">抗反射纳米镀膜与微米级防指纹涂层。</p></div>
      <div class="se-spec-card"><div class="se-layer-code">L02 · 传感层</div><p style="margin-top:8px;font-size:13px;color:var(--muted);">120Hz 高精度多维传感矩阵，公差 ±0.02mm。</p></div>
      <div class="se-spec-card"><div class="se-layer-code">L03 · 声学层</div><p style="margin-top:8px;font-size:13px;color:var(--muted);">双腔体微孔阻尼，显著抑制高频共振。</p></div>
      <div class="se-spec-card"><div class="se-layer-code">L04-05 · 计算与机身</div><p style="margin-top:8px;font-size:13px;color:var(--muted);">8 层沉金主板与航空级阳极氧化一体 CNC 底座。</p></div>
    </div>
  </section>`
      : ""
  }

  ${
    showSpecs
      ? `<section id="specs" class="se-section" style="border-top:1px solid var(--line);">
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:14px;">
      <div>
        <div class="se-eyebrow">02 / ENGINEERING METRICS</div>
        <h2 style="font-size:clamp(24px,3.4vw,40px);">工程级性能参数矩阵</h2>
      </div>
      <div class="se-pill-list">
        <button type="button" class="se-pill active" id="se-mode-std">标准工况</button>
        <button type="button" class="se-pill" id="se-mode-pro">极限负载</button>
      </div>
    </div>
    <div class="se-spec-grid">
      <div class="se-spec-card"><div style="font-size:12px;color:var(--muted);">加工公差精度</div><div class="se-spec-val" id="se-val-tol">±0.02 mm</div></div>
      <div class="se-spec-card"><div style="font-size:12px;color:var(--muted);">热散逸功率</div><div class="se-spec-val" id="se-val-therm">18.4 W</div></div>
      <div class="se-spec-card"><div style="font-size:12px;color:var(--muted);">结构响应延迟</div><div class="se-spec-val" id="se-val-lat">1.2 ms</div></div>
    </div>
  </section>`
      : ""
  }

  ${
    showCta
      ? `<section id="cta" class="se-section" style="border-top:1px solid var(--line);">
    <h2 style="font-size:clamp(26px,3.8vw,46px);">预约下一代精密结构联合评审</h2>
    <button type="button" class="cta-btn" id="se-cta-btn">${cta} ↗</button>
    <footer>
      <span>© ${new Date().getFullYear()} ${brand}</span>
      <span>解构视界 · 离线交互单页</span>
    </footer>
  </section>`
      : ""
  }

  <script>
    (function () {
      var LAYERS = [
        { code: "L01 · OPTICAL SHIELD", title: "光学微晶盖板", desc: "0.65mm 纳米微晶抗反射表层，透光率 99.4%，表面莫氏硬度 7 级，兼顾触感与低眩光光学表现。" },
        { code: "L02 · SENSOR MATRIX", title: "传感阵列模组", desc: "120Hz 同步采样传感矩阵，±0.02mm 激光校准定位，确保毫秒级姿态与微压响应。" },
        { code: "L03 · ACOUSTIC CHAMBER", title: "声学阻尼腔体", desc: "双腔体微孔阻尼与蜂窝消音结构，显著消除机身共振并保持纯净声学频响。" },
        { code: "L04 · COMPUTE CORE", title: "主控计算基板", desc: "8 层沉金高密度布线架构，集成低功耗实时信号处理器与独立温控传感回路。" },
        { code: "L05 · CNC CHASSIS", title: "一体 CNC 底座", desc: "整块航空级铝合金五轴精雕成型，微弧喷砂阳极氧化工艺兼顾结构刚性与高效导热。" }
      ];
      var slider = document.getElementById("se-range");
      var meter = document.getElementById("se-meter");
      var layerEls = document.querySelectorAll(".se-layer");
      var pillEls = document.querySelectorAll("#se-pills .se-pill");
      var insCode = document.getElementById("se-ins-code");
      var insTitle = document.getElementById("se-ins-title");
      var insDesc = document.getElementById("se-ins-desc");
      var manualOverride = false;

      function updateExplode(val) {
        var pct = Math.max(0, Math.min(100, Number(val) || 0));
        if (meter) meter.textContent = "EXPLODE " + Math.round(pct) + "%";
        if (slider && Number(slider.value) !== Math.round(pct)) slider.value = String(Math.round(pct));
        layerEls.forEach(function (el, idx) {
          var z = (2 - idx) * (pct * 0.72);
          el.style.transform = "translateZ(" + z.toFixed(1) + "px)";
        });
      }

      function selectLayer(idx) {
        var item = LAYERS[idx] || LAYERS[0];
        layerEls.forEach(function (el, i) { el.classList.toggle("active", i === idx); });
        pillEls.forEach(function (el, i) { el.classList.toggle("active", i === idx); });
        if (insCode) insCode.textContent = item.code;
        if (insTitle) insTitle.textContent = item.title;
        if (insDesc) insDesc.textContent = item.desc;
      }

      if (slider) {
        slider.addEventListener("input", function () {
          manualOverride = true;
          updateExplode(slider.value);
        });
      }
      layerEls.forEach(function (el) {
        el.addEventListener("click", function () { selectLayer(Number(el.getAttribute("data-idx")) || 0); });
      });
      pillEls.forEach(function (el) {
        el.addEventListener("click", function () { selectLayer(Number(el.getAttribute("data-idx")) || 0); });
      });

      window.addEventListener("scroll", function () {
        if (manualOverride) return;
        var ratio = Math.max(0, Math.min(1, window.scrollY / 420));
        updateExplode(22 + ratio * 74);
      }, { passive: true });

      updateExplode(56);
      selectLayer(0);

      var stdBtn = document.getElementById("se-mode-std");
      var proBtn = document.getElementById("se-mode-pro");
      var vTol = document.getElementById("se-val-tol");
      var vTherm = document.getElementById("se-val-therm");
      var vLat = document.getElementById("se-val-lat");
      if (stdBtn && proBtn) {
        stdBtn.addEventListener("click", function () {
          stdBtn.classList.add("active"); proBtn.classList.remove("active");
          if (vTol) vTol.textContent = "±0.02 mm";
          if (vTherm) vTherm.textContent = "18.4 W";
          if (vLat) vLat.textContent = "1.2 ms";
        });
        proBtn.addEventListener("click", function () {
          proBtn.classList.add("active"); stdBtn.classList.remove("active");
          if (vTol) vTol.textContent = "±0.01 mm";
          if (vTherm) vTherm.textContent = "32.0 W";
          if (vLat) vLat.textContent = "0.6 ms";
        });
      }

      var ctaBtn = document.getElementById("se-cta-btn");
      if (ctaBtn) {
        ctaBtn.addEventListener("click", function () {
          ctaBtn.textContent = "已收到工程评审预约 ✓";
          window.setTimeout(function () { ctaBtn.textContent = ${JSON.stringify(cta + " ↗")}; }, 2400);
        });
      }
    })();
  </script>${buildDomesticCdnLoader()}
</body>
</html>`;
}

function buildLiquidInkRevealStandaloneHtml(config: TemplateConfig): string {
  const brand = escapeHtml(config.brandName || "墨韵流光工坊");
  const heroTitle = escapeHtml(config.heroTitle || "一滴松烟落纸，流光自成山水");
  const heroSub = escapeHtml(
    config.heroSubtitle ||
      "融合东方留白秩序与实时流体光影渲染：轻移光标扰动宣纸墨韵，在克制呼吸感中呈现品牌诗意叙事。"
  );
  const cta = escapeHtml(config.ctaText || "预约东方美学共创");
  const accent = sanitizeColor(config.accentColor, "#C83E2B");
  const speed = clampSpeed(config.motionSpeed);
  const pageTitle = resolvePageTitle(config, "水墨流光 · 流体交互站");

  const showHero = isEnabled(config.enabledSections, "hero");
  const showChapters = isEnabled(config.enabledSections, "chapters");
  const showGallery = isEnabled(config.enabledSections, "gallery");
  const showCta = isEnabled(config.enabledSections, "cta");

  const webglScript = config.enableWebGL
    ? buildInlineWebGLScript("liquid-ink-reveal", accent, speed)
    : "";

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${pageTitle}</title>
  <style>
    :root {
      --bg: #F5F2EB;
      --surface: #ECE8DE;
      --fg: #121316;
      --muted: #5C5B57;
      --line: rgba(18, 19, 22, 0.12);
      --accent: ${accent};
      --font-serif: "Songti SC", "Noto Serif SC", "STSong", "SimSun", Georgia, serif;
      --font-sans: "PingFang SC", "HarmonyOS Sans SC", "MiSans", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif;
      --font-mono: "SFMono-Regular", ui-monospace, Menlo, Monaco, Consolas, monospace;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      background: var(--bg); color: var(--fg); font-family: var(--font-sans);
      overflow-x: clip; -webkit-font-smoothing: antialiased;
    }
    .ink-header {
      position: sticky; top: 0; z-index: 50;
      display: flex; align-items: center; justify-content: space-between;
      padding: 16px clamp(20px, 4vw, 56px);
      background: rgba(245, 242, 235, 0.86); backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--line);
    }
    .brand { display: inline-flex; align-items: center; gap: 10px; font-weight: 700; font-size: 14px; letter-spacing: 0.12em; }
    .seal {
      display: inline-grid; place-items: center; width: 22px; height: 22px;
      border: 1.5px solid var(--accent); color: var(--accent); font-family: var(--font-serif);
      font-size: 12px; font-weight: 700;
    }
    .nav-links { display: flex; gap: 22px; font-size: 13px; color: var(--muted); }
    .nav-links a { color: inherit; text-decoration: none; }
    .nav-links a:hover { color: var(--fg); }
    @media (max-width: 640px) { .nav-links { display: none; } }
    .ink-hero {
      position: relative; min-height: min(86vh, 760px); display: flex; align-items: center;
      padding: clamp(56px, 8vw, 112px) clamp(20px, 5vw, 64px); overflow: hidden;
      border-bottom: 1px solid var(--line);
    }
    #ambient-webgl, #ink-ripple-canvas {
      position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none;
    }
    #ink-ripple-canvas { opacity: 0.72; }
    .ink-hero-inner { position: relative; z-index: 2; max-width: 960px; }
    .eyebrow {
      font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.2em;
      color: var(--accent); text-transform: uppercase; margin-bottom: 18px;
    }
    h1 {
      font-family: var(--font-serif); font-size: clamp(34px, 5.8vw, 72px);
      font-weight: 600; line-height: 1.16; letter-spacing: -0.02em; max-width: 15ch;
    }
    .hero-sub {
      margin-top: 20px; max-width: 54ch; font-size: 16px; line-height: 1.8; color: var(--muted);
    }
    .ink-controls {
      margin-top: 28px; display: flex; flex-wrap: wrap; gap: 10px; align-items: center;
    }
    .ink-pill {
      border: 1px solid var(--line); background: rgba(245, 242, 235, 0.75); color: var(--fg);
      padding: 8px 16px; border-radius: 999px; font-size: 12px; cursor: pointer;
      transition: background 0.25s ease, color 0.25s ease, border-color 0.25s ease;
    }
    .ink-pill.active { background: var(--fg); color: var(--bg); border-color: var(--fg); }
    .ink-section { max-width: 1160px; margin: 0 auto; padding: clamp(56px, 7vw, 104px) clamp(20px, 4vw, 56px); }
    .section-h2 { font-family: var(--font-serif); font-size: clamp(26px, 3.6vw, 44px); font-weight: 600; }
    .chapter-tabs { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 24px; }
    .chapter-stage {
      margin-top: 24px; display: grid; grid-template-columns: 1.1fr 0.9fr; gap: 24px;
      border: 1px solid var(--line); background: var(--surface); padding: clamp(22px, 3vw, 38px);
    }
    @media (max-width: 820px) { .chapter-stage { grid-template-columns: 1fr; } }
    .chapter-art {
      min-height: 240px; border: 1px solid var(--line); position: relative; overflow: hidden;
      display: flex; align-items: flex-end; padding: 20px; color: #F5F2EB;
      background: radial-gradient(circle at 30% 35%, rgba(18,19,22,0.88), rgba(44,48,54,0.92));
      transition: background 0.45s ease;
    }
    .gallery-grid {
      margin-top: 28px; display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 20px;
    }
    .work-card {
      border: 1px solid var(--line); background: #FAF8F3; padding: 18px; cursor: pointer;
      transition: transform 0.3s ease, border-color 0.3s ease;
    }
    .work-card:hover { transform: translateY(-4px); border-color: var(--accent); }
    .work-thumb {
      aspect-ratio: 4 / 3; margin-bottom: 14px; position: relative; overflow: hidden;
      border: 1px solid var(--line);
    }
    .work-title { font-family: var(--font-serif); font-size: 18px; font-weight: 600; }
    .work-meta { margin-top: 6px; font-size: 12px; color: var(--muted); }
    .cta-btn {
      margin-top: 24px; padding: 14px 34px; border-radius: 999px; border: none;
      background: var(--accent); color: #FAF8F3; font-size: 14px; font-weight: 600; cursor: pointer;
    }
    footer {
      margin-top: 48px; padding-top: 20px; border-top: 1px solid var(--line);
      display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px;
      font-size: 12px; color: var(--muted); font-family: var(--font-mono);
    }
    .modal-backdrop {
      position: fixed; inset: 0; z-index: 80; background: rgba(18, 19, 22, 0.72);
      backdrop-filter: blur(8px); display: none; align-items: center; justify-content: center; padding: 20px;
    }
    .modal-backdrop.open { display: flex; }
    .modal-box {
      width: min(560px, 100%); background: var(--bg); color: var(--fg);
      border: 1px solid var(--line); padding: 28px;
    }
  </style>
</head>
<body>
  <header class="ink-header">
    <div class="brand"><span class="seal">墨</span><span>${brand}</span></div>
    <nav class="nav-links">
      ${showChapters ? '<a href="#chapters">墨韵三境</a>' : ""}
      ${showGallery ? '<a href="#gallery">流体作品</a>' : ""}
      ${showCta ? '<a href="#cta">美学共创</a>' : ""}
    </nav>
  </header>

  ${
    showHero
      ? `<section id="hero" class="ink-hero">
    ${config.enableWebGL ? '<canvas id="ambient-webgl" aria-hidden="true"></canvas>' : ""}
    <canvas id="ink-ripple-canvas" aria-hidden="true"></canvas>
    <div class="ink-hero-inner">
      <div class="eyebrow">LIQUID INK REVEAL · FLUID INTERACTION</div>
      <h1>${heroTitle}</h1>
      <p class="hero-sub">${heroSub}</p>
      <div class="ink-controls" id="ink-mood-bar">
        <button type="button" class="ink-pill active" data-mood="pine">松烟浓墨</button>
        <button type="button" class="ink-pill" data-mood="mist">烟雨淡墨</button>
        <button type="button" class="ink-pill" data-mood="vermilion">朱砂流金</button>
      </div>
    </div>
  </section>`
      : ""
  }

  ${
    showChapters
      ? `<section id="chapters" class="ink-section">
    <div class="eyebrow">01 / INK POETICS</div>
    <h2 class="section-h2">墨韵流变 · 东方流体三境</h2>
    <div class="chapter-tabs" id="ink-ch-tabs">
      <button type="button" class="ink-pill active" data-ch="0">01 落墨·初晕</button>
      <button type="button" class="ink-pill" data-ch="1">02 流光·生境</button>
      <button type="button" class="ink-pill" data-ch="2">03 留白·余韵</button>
    </div>
    <div class="chapter-stage">
      <div class="chapter-art" id="ink-ch-art">
        <div>
          <div class="eyebrow" style="color:#F5F2EB;opacity:0.75;" id="ink-ch-code">CHAPTER 01</div>
          <div style="font-family:var(--font-serif);font-size:24px;" id="ink-ch-heading">落墨·初晕</div>
        </div>
      </div>
      <div style="display:flex;flex-direction:column;justify-content:center;gap:14px;">
        <p id="ink-ch-desc" style="font-size:15px;line-height:1.9;color:var(--muted);">水与墨在宣纸纤维间自然渗透，无需生硬边界，交互从光标落下的第一帧便产生温润扩散。</p>
        <div style="font-family:var(--font-mono);font-size:12px;color:var(--accent);" id="ink-ch-metric">DIFFUSION 0.84 · DAMPING 0.92</div>
      </div>
    </div>
  </section>`
      : ""
  }

  ${
    showGallery
      ? `<section id="gallery" class="ink-section" style="border-top:1px solid var(--line);">
    <div class="eyebrow">02 / FLUID ARCHIVE</div>
    <h2 class="section-h2">流体光影策展画廊</h2>
    <div class="gallery-grid">
      <article class="work-card" data-work="0">
        <div class="work-thumb" style="background:radial-gradient(circle at 35% 40%, #1F2429, #D7D2C6 78%);"></div>
        <div class="work-title">松烟云岫 · 流体序幕</div>
        <div class="work-meta">2026 · 实时水墨着色器</div>
      </article>
      <article class="work-card" data-work="1">
        <div class="work-thumb" style="background:radial-gradient(circle at 65% 35%, ${accent}, #222326 68%, #ECE8DE 100%);"></div>
        <div class="work-title">朱砂折光 · 器物特展</div>
        <div class="work-meta">2026 · 光学涟漪交互</div>
      </article>
      <article class="work-card" data-work="2">
        <div class="work-thumb" style="background:linear-gradient(145deg, #161A1E 0%, #3E464C 55%, #E7E2D6 100%);"></div>
        <div class="work-title">烟雨溪山 · 空间叙事</div>
        <div class="work-meta">2025 · 滚动层次显影</div>
      </article>
    </div>
  </section>`
      : ""
  }

  ${
    showCta
      ? `<section id="cta" class="ink-section" style="border-top:1px solid var(--line);">
    <div class="eyebrow">03 / COMMISSION</div>
    <h2 class="section-h2">以克制的留白与流体光影，共创下一件数字作品</h2>
    <button type="button" class="cta-btn" id="ink-cta-btn">${cta} ↗</button>
    <footer>
      <span>© ${new Date().getFullYear()} ${brand}</span>
      <span>水墨流光 · 离线交互单页</span>
    </footer>
  </section>`
      : ""
  }

  <div class="modal-backdrop" id="ink-modal" role="dialog" aria-modal="true">
    <div class="modal-box">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
        <strong id="ink-modal-title" style="font-family:var(--font-serif);font-size:22px;"></strong>
        <button type="button" class="ink-pill" id="ink-modal-close">关闭 (ESC)</button>
      </div>
      <p id="ink-modal-desc" style="font-size:14px;line-height:1.85;color:var(--muted);"></p>
    </div>
  </div>

  <script>
    ${webglScript}
    (function () {
      var canvas = document.getElementById("ink-ripple-canvas");
      var mood = "pine";
      var drops = [];
      if (canvas && canvas.getContext) {
        var ctx = canvas.getContext("2d");
        function resize() {
          var rect = canvas.getBoundingClientRect();
          canvas.width = Math.max(1, Math.floor(rect.width));
          canvas.height = Math.max(1, Math.floor(rect.height));
        }
        resize();
        window.addEventListener("resize", resize);
        window.addEventListener("pointermove", function (e) {
          var rect = canvas.getBoundingClientRect();
          if (e.clientY > rect.bottom || e.clientY < rect.top) return;
          drops.push({ x: e.clientX - rect.left, y: e.clientY - rect.top, r: 8, a: 0.24 });
          if (drops.length > 28) drops.shift();
        }, { passive: true });
        function tick() {
          requestAnimationFrame(tick);
          if (!ctx) return;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          for (var i = drops.length - 1; i >= 0; i--) {
            var d = drops[i];
            d.r += 1.65 * ${speed.toFixed(2)};
            d.a *= 0.965;
            if (d.a < 0.01) { drops.splice(i, 1); continue; }
            var grad = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r);
            var tint = mood === "vermilion" ? ${JSON.stringify(accent)} : mood === "mist" ? "#5C6873" : "#121316";
            grad.addColorStop(0, tint);
            grad.addColorStop(1, "rgba(245,242,235,0)");
            ctx.globalAlpha = d.a;
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
        requestAnimationFrame(tick);
      }

      document.querySelectorAll("#ink-mood-bar .ink-pill").forEach(function (btn) {
        btn.addEventListener("click", function () {
          document.querySelectorAll("#ink-mood-bar .ink-pill").forEach(function (b) { b.classList.remove("active"); });
          btn.classList.add("active");
          mood = btn.getAttribute("data-mood") || "pine";
        });
      });

      var CHAPTERS = [
        { code: "CHAPTER 01", title: "落墨·初晕", desc: "水与墨在宣纸纤维间自然渗透，无需生硬边界，交互从光标落下的第一帧便产生温润扩散。", metric: "DIFFUSION 0.84 · DAMPING 0.92", bg: "radial-gradient(circle at 30% 35%, rgba(18,19,22,0.9), rgba(44,48,54,0.92))" },
        { code: "CHAPTER 02", title: "流光·生境", desc: "光线沿着墨色边缘柔和折射，在深浅层次间勾勒空间纵深，让数字界面拥有绢本般的呼吸感。", metric: "REFRACTION 0.62 · FLOW 1.15", bg: "radial-gradient(circle at 65% 40%, ${accent}, rgba(20,22,26,0.92) 72%)" },
        { code: "CHAPTER 03", title: "留白·余韵", desc: "大面积素白空间承载核心排版秩序，让每一次停顿与滚动都回归克制、耐看的东方审美。", metric: "WHITESPACE 68% · CONTRAST AAA", bg: "linear-gradient(135deg, #27292D 0%, #575B62 60%, #9E988D 100%)" }
      ];
      document.querySelectorAll("#ink-ch-tabs .ink-pill").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var idx = Number(btn.getAttribute("data-ch")) || 0;
          var ch = CHAPTERS[idx] || CHAPTERS[0];
          document.querySelectorAll("#ink-ch-tabs .ink-pill").forEach(function (b) { b.classList.remove("active"); });
          btn.classList.add("active");
          var codeEl = document.getElementById("ink-ch-code");
          var headEl = document.getElementById("ink-ch-heading");
          var descEl = document.getElementById("ink-ch-desc");
          var metEl = document.getElementById("ink-ch-metric");
          var artEl = document.getElementById("ink-ch-art");
          if (codeEl) codeEl.textContent = ch.code;
          if (headEl) headEl.textContent = ch.title;
          if (descEl) descEl.textContent = ch.desc;
          if (metEl) metEl.textContent = ch.metric;
          if (artEl) artEl.style.background = ch.bg;
        });
      });

      var WORKS = [
        { title: "松烟云岫 · 流体序幕", desc: "以实时流体着色器模拟宣纸洇墨轨迹，结合柔和速度阻尼与中文衬线排版，打造静谧的品牌开场。" },
        { title: "朱砂折光 · 器物特展", desc: "在素白展墙中克制引入朱砂色流光焦点，随指针移动呈现细腻光学折射与器物叙事。" },
        { title: "烟雨溪山 · 空间叙事", desc: "通过多层半透明墨韵叠影与滚动显影节奏，在单页浏览中重构移步换景的东方长卷体验。" }
      ];
      var modal = document.getElementById("ink-modal");
      var mTitle = document.getElementById("ink-modal-title");
      var mDesc = document.getElementById("ink-modal-desc");
      function closeModal() { if (modal) modal.classList.remove("open"); }
      document.querySelectorAll(".work-card").forEach(function (card) {
        card.addEventListener("click", function () {
          var item = WORKS[Number(card.getAttribute("data-work")) || 0] || WORKS[0];
          if (mTitle) mTitle.textContent = item.title;
          if (mDesc) mDesc.textContent = item.desc;
          if (modal) modal.classList.add("open");
        });
      });
      var closeBtn = document.getElementById("ink-modal-close");
      if (closeBtn) closeBtn.addEventListener("click", closeModal);
      if (modal) modal.addEventListener("click", function (e) { if (e.target === modal) closeModal(); });
      window.addEventListener("keydown", function (e) { if (e.key === "Escape") closeModal(); });

      var ctaBtn = document.getElementById("ink-cta-btn");
      if (ctaBtn) {
        ctaBtn.addEventListener("click", function () {
          ctaBtn.textContent = "已收到共创意向 ✓";
          window.setTimeout(function () { ctaBtn.textContent = ${JSON.stringify(cta + " ↗")}; }, 2400);
        });
      }
    })();
  </script>${buildDomesticCdnLoader()}
</body>
</html>`;
}

function buildScrollytellingReelStandaloneHtml(config: TemplateConfig): string {
  const brand = escapeHtml(config.brandName || "卷轴影业工坊");
  const heroTitle = escapeHtml(config.heroTitle || "每一帧滚动，都是电影分镜的推进");
  const heroSub = escapeHtml(
    config.heroSubtitle ||
      "以 2.39:1 宽银幕视口为核心的卷轴叙事站点：随页面滚动或章节切换，实时联动画面调度、焦段与时间码。"
  );
  const cta = escapeHtml(config.ctaText || "预约影像叙事共创");
  const accent = sanitizeColor(config.accentColor, "#D97706");
  const speed = clampSpeed(config.motionSpeed);
  const pageTitle = resolvePageTitle(config, "卷轴叙事 · 电影分镜站");

  const showHero = isEnabled(config.enabledSections, "hero");
  const showReel = isEnabled(config.enabledSections, "reel");
  const showDirector = isEnabled(config.enabledSections, "director");
  const showCta = isEnabled(config.enabledSections, "cta");

  const webglScript = config.enableWebGL
    ? buildInlineWebGLScript("scrollytelling-reel", accent, speed)
    : "";

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${pageTitle}</title>
  <style>
    :root {
      --bg: #08090C;
      --surface: #111319;
      --fg: #F4F1EA;
      --muted: #9C9A93;
      --line: rgba(244, 241, 234, 0.13);
      --accent: ${accent};
      --font-sans: "PingFang SC", "HarmonyOS Sans SC", "MiSans", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif;
      --font-mono: "SFMono-Regular", ui-monospace, Menlo, Monaco, Consolas, monospace;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      background: var(--bg); color: var(--fg); font-family: var(--font-sans);
      overflow-x: clip; -webkit-font-smoothing: antialiased;
    }
    .reel-header {
      position: sticky; top: 0; z-index: 50;
      display: flex; align-items: center; justify-content: space-between;
      padding: 15px clamp(20px, 4vw, 56px);
      background: rgba(8, 9, 12, 0.88); backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--line);
    }
    .brand { display: inline-flex; align-items: center; gap: 10px; font-weight: 700; font-size: 14px; letter-spacing: 0.08em; }
    .rec-dot { width: 8px; height: 8px; border-radius: 999px; background: var(--accent); box-shadow: 0 0 10px var(--accent); }
    .timecode { font-family: var(--font-mono); font-size: 12px; color: var(--accent); letter-spacing: 0.12em; }
    .reel-hero {
      position: relative; padding: clamp(72px, 10vw, 132px) clamp(20px, 5vw, 64px);
      border-bottom: 1px solid var(--line); overflow: hidden;
    }
    #ambient-webgl { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; opacity: 0.85; }
    .reel-hero-inner { position: relative; z-index: 2; max-width: 980px; margin: 0 auto; }
    .eyebrow { font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.2em; color: var(--accent); margin-bottom: 16px; }
    h1 { font-size: clamp(34px, 5.5vw, 68px); line-height: 1.1; letter-spacing: -0.03em; max-width: 16ch; }
    .hero-sub { margin-top: 18px; max-width: 58ch; font-size: 16px; line-height: 1.8; color: var(--muted); }
    .reel-section { max-width: 1180px; margin: 0 auto; padding: clamp(56px, 7vw, 100px) clamp(20px, 4vw, 56px); }
    .reel-grid { display: grid; grid-template-columns: 1.15fr 0.85fr; gap: 28px; align-items: start; margin-top: 28px; }
    @media (max-width: 900px) { .reel-grid { grid-template-columns: 1fr; } }
    .scope-frame {
      position: sticky; top: 84px; border: 1px solid var(--line); background: #0D0F14; padding: 18px;
    }
    .scope-screen {
      aspect-ratio: 2.39 / 1; position: relative; overflow: hidden;
      border: 1px solid rgba(244, 241, 234, 0.16);
      display: flex; flex-direction: column; justify-content: space-between; padding: 18px;
      transition: background 0.5s ease;
    }
    .scope-meta {
      margin-top: 14px; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px;
      font-family: var(--font-mono); font-size: 12px; color: var(--muted);
    }
    .act-list { display: grid; gap: 14px; }
    .act-card {
      border: 1px solid var(--line); background: var(--surface); padding: 22px; cursor: pointer;
      transition: border-color 0.25s ease, transform 0.25s ease;
    }
    .act-card.active { border-color: var(--accent); transform: translateX(4px); }
    .act-num { font-family: var(--font-mono); font-size: 11px; color: var(--accent); letter-spacing: 0.14em; }
    .act-title { margin-top: 8px; font-size: 20px; font-weight: 600; }
    .act-desc { margin-top: 8px; font-size: 13px; line-height: 1.75; color: var(--muted); }
    .grade-pills { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 20px; }
    .grade-pill {
      border: 1px solid var(--line); background: transparent; color: var(--muted);
      padding: 8px 16px; border-radius: 999px; font-size: 12px; cursor: pointer;
    }
    .grade-pill.active { background: var(--accent); color: #08090C; border-color: var(--accent); font-weight: 700; }
    .grade-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; margin-top: 24px; }
    .grade-card { border: 1px solid var(--line); background: var(--surface); padding: 20px; }
    .grade-val { margin-top: 8px; font-family: var(--font-mono); font-size: 22px; color: var(--accent); }
    .cta-btn {
      margin-top: 24px; padding: 15px 34px; border-radius: 999px; border: none;
      background: var(--accent); color: #08090C; font-size: 14px; font-weight: 700; cursor: pointer;
    }
    footer {
      margin-top: 48px; padding-top: 20px; border-top: 1px solid var(--line);
      display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px;
      font-size: 12px; color: var(--muted); font-family: var(--font-mono);
    }
  </style>
</head>
<body>
  <header class="reel-header">
    <div class="brand"><span class="rec-dot"></span><span>${brand}</span></div>
    <div class="timecode" id="reel-tc">TC 00:00:01:00 · ACT 01</div>
  </header>

  ${
    showHero
      ? `<section id="hero" class="reel-hero">
    ${config.enableWebGL ? '<canvas id="ambient-webgl" aria-hidden="true"></canvas>' : ""}
    <div class="reel-hero-inner">
      <div class="eyebrow">SCROLLYTELLING REEL · 2.39:1 ANAMORPHIC</div>
      <h1>${heroTitle}</h1>
      <p class="hero-sub">${heroSub}</p>
    </div>
  </section>`
      : ""
  }

  ${
    showReel
      ? `<section id="reel" class="reel-section">
    <div class="eyebrow">01 / FOUR-ACT STORYBOARD REEL</div>
    <h2 style="font-size:clamp(26px,3.6vw,42px);">滚动驱动多幕电影分镜</h2>
    <div class="reel-grid">
      <div class="scope-frame">
        <div class="scope-screen" id="scope-screen" style="background:linear-gradient(135deg,#12141A 0%,#26211B 58%,${accent} 145%);">
          <div style="display:flex;justify-content:space-between;font-family:var(--font-mono);font-size:11px;opacity:0.78;">
            <span id="scope-act">ACT 01 / 04</span>
            <span id="scope-lens">35mm ANAMORPHIC · T2.0</span>
          </div>
          <div>
            <div style="font-size:clamp(20px,2.4vw,28px);font-weight:600;" id="scope-title">第一幕 · 暗室序曲</div>
            <div style="margin-top:6px;font-size:13px;opacity:0.8;" id="scope-note">远景定场，光束切入静默空间，建立故事基调。</div>
          </div>
        </div>
        <div class="scope-meta">
          <span id="scope-tc">00:00:12:08</span>
          <span>2.39:1 SCOPE · 24 FPS</span>
        </div>
      </div>

      <div class="act-list" id="reel-acts">
        <article class="act-card active" data-act="0">
          <div class="act-num">ACT 01 · 00:00:12:08</div>
          <h3 class="act-title">第一幕 · 暗室序曲</h3>
          <p class="act-desc">远景定场，光线从画幅边缘缓慢切入，以克制节奏引导观众进入品牌语境。</p>
        </article>
        <article class="act-card" data-act="1">
          <div class="act-num">ACT 02 · 00:00:46:19</div>
          <h3 class="act-title">第二幕 · 轨道推进</h3>
          <p class="act-desc">镜头沿中轴平稳推进至中景，细节材质与核心信息随滚动进度逐层聚焦。</p>
        </article>
        <article class="act-card" data-act="2">
          <div class="act-num">ACT 03 · 00:01:24:04</div>
          <h3 class="act-title">第三幕 · 光影转折</h3>
          <p class="act-desc">明暗反差骤然拉升，高光色带与情绪节奏同步推向叙事高潮。</p>
        </article>
        <article class="act-card" data-act="3">
          <div class="act-num">ACT 04 · 00:02:08:15</div>
          <h3 class="act-title">第四幕 · 静默留白</h3>
          <p class="act-desc">镜头缓慢拉远回归纯粹黑场与暖白字标，在余韵中完成品牌落款。</p>
        </article>
      </div>
    </div>
  </section>`
      : ""
  }

  ${
    showDirector
      ? `<section id="director" class="reel-section" style="border-top:1px solid var(--line);">
    <div class="eyebrow">02 / COLOR GRADING &amp; LENS NOTES</div>
    <h2 style="font-size:clamp(26px,3.6vw,42px);">镜头调度与色彩分级手记</h2>
    <div class="grade-pills" id="grade-pills">
      <button type="button" class="grade-pill active" data-grade="warm">暖金银盐</button>
      <button type="button" class="grade-pill" data-grade="cool">冷调青灰</button>
      <button type="button" class="grade-pill" data-grade="mono">高反差单色</button>
    </div>
    <div class="grade-grid">
      <div class="grade-card"><div style="font-size:12px;color:var(--muted);">色温设定</div><div class="grade-val" id="g-temp">4800 K</div></div>
      <div class="grade-card"><div style="font-size:12px;color:var(--muted);">对比度曲线</div><div class="grade-val" id="g-contrast">S-Log3 · 1.18</div></div>
      <div class="grade-card"><div style="font-size:12px;color:var(--muted);">推荐焦段</div><div class="grade-val" id="g-focal">35mm / 50mm</div></div>
    </div>
  </section>`
      : ""
  }

  ${
    showCta
      ? `<section id="cta" class="reel-section" style="border-top:1px solid var(--line);">
    <div class="eyebrow">03 / FINAL REEL</div>
    <h2 style="font-size:clamp(26px,3.8vw,46px);">把你的品牌故事拍成一部可交互的网页电影</h2>
    <button type="button" class="cta-btn" id="reel-cta-btn">${cta} ↗</button>
    <footer>
      <span>© ${new Date().getFullYear()} ${brand}</span>
      <span>卷轴叙事 · 离线交互单页</span>
    </footer>
  </section>`
      : ""
  }

  <script>
    ${webglScript}
    (function () {
      var ACTS = [
        { act: "ACT 01 / 04", lens: "35mm ANAMORPHIC · T2.0", title: "第一幕 · 暗室序曲", note: "远景定场，光束切入静默空间，建立故事基调。", tc: "00:00:12:08", bg: "linear-gradient(135deg,#12141A 0%,#26211B 58%,${accent} 145%)" },
        { act: "ACT 02 / 04", lens: "50mm PRIME · T1.8", title: "第二幕 · 轨道推进", note: "中景平滑推进，核心细节随卷轴滚动逐层聚焦。", tc: "00:00:46:19", bg: "linear-gradient(145deg,#0D131D 0%,#1E293B 58%,${accent} 150%)" },
        { act: "ACT 03 / 04", lens: "75mm TELE · T2.4", title: "第三幕 · 光影转折", note: "高对比光影与主色调切入，将叙事推向视觉高潮。", tc: "00:01:24:04", bg: "radial-gradient(circle at 72% 35%, ${accent}, #181412 62%, #08090C 100%)" },
        { act: "ACT 04 / 04", lens: "28mm WIDE · T2.8", title: "第四幕 · 静默留白", note: "镜头徐徐拉远，在极简明暗秩序中完成落款。", tc: "00:02:08:15", bg: "linear-gradient(180deg,#16181F 0%,#08090C 100%)" }
      ];
      var cards = document.querySelectorAll("#reel-acts .act-card");
      var screen = document.getElementById("scope-screen");
      var sAct = document.getElementById("scope-act");
      var sLens = document.getElementById("scope-lens");
      var sTitle = document.getElementById("scope-title");
      var sNote = document.getElementById("scope-note");
      var sTc = document.getElementById("scope-tc");
      var headTc = document.getElementById("reel-tc");

      function setAct(idx) {
        var item = ACTS[idx] || ACTS[0];
        cards.forEach(function (c, i) { c.classList.toggle("active", i === idx); });
        if (screen) screen.style.background = item.bg;
        if (sAct) sAct.textContent = item.act;
        if (sLens) sLens.textContent = item.lens;
        if (sTitle) sTitle.textContent = item.title;
        if (sNote) sNote.textContent = item.note;
        if (sTc) sTc.textContent = item.tc;
        if (headTc) headTc.textContent = "TC " + item.tc + " · ACT 0" + (idx + 1);
      }

      cards.forEach(function (card) {
        card.addEventListener("click", function () { setAct(Number(card.getAttribute("data-act")) || 0); });
      });

      var GRADES = {
        warm: { temp: "4800 K", contrast: "S-Log3 · 1.18", focal: "35mm / 50mm" },
        cool: { temp: "6400 K", contrast: "CineFlat · 1.08", focal: "28mm / 40mm" },
        mono: { temp: "5500 K · B&W", contrast: "High-Key · 1.42", focal: "50mm / 75mm" }
      };
      document.querySelectorAll("#grade-pills .grade-pill").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var key = btn.getAttribute("data-grade") || "warm";
          var g = GRADES[key] || GRADES.warm;
          document.querySelectorAll("#grade-pills .grade-pill").forEach(function (b) { b.classList.remove("active"); });
          btn.classList.add("active");
          var tEl = document.getElementById("g-temp");
          var cEl = document.getElementById("g-contrast");
          var fEl = document.getElementById("g-focal");
          if (tEl) tEl.textContent = g.temp;
          if (cEl) cEl.textContent = g.contrast;
          if (fEl) fEl.textContent = g.focal;
        });
      });

      var ctaBtn = document.getElementById("reel-cta-btn");
      if (ctaBtn) {
        ctaBtn.addEventListener("click", function () {
          ctaBtn.textContent = "已收到影像共创预约 ✓";
          window.setTimeout(function () { ctaBtn.textContent = ${JSON.stringify(cta + " ↗")}; }, 2400);
        });
      }
    })();
  </script>${buildDomesticCdnLoader()}
</body>
</html>`;
}

function buildGlobeStorytellerStandaloneHtml(config: TemplateConfig): string {
  const brand = escapeHtml(config.brandName || "星轨地理叙事社");
  const heroTitle = escapeHtml(config.heroTitle || "转动星球，连接跨越洲际的数字坐标");
  const heroSub = escapeHtml(
    config.heroSubtitle ||
      "可拖拽旋转的 3D 交互经纬星球与全球城市叙事系统：点击任意坐标点，即时聚焦经纬度、脉冲航线与在地故事。"
  );
  const cta = escapeHtml(config.ctaText || "发起全球叙事合作");
  const accent = sanitizeColor(config.accentColor, "#38BDF8");
  const speed = clampSpeed(config.motionSpeed);
  const pageTitle = resolvePageTitle(config, "星球坐标 · 3D 全球漫游站");

  const showHero = isEnabled(config.enabledSections, "hero");
  const showDestinations = isEnabled(config.enabledSections, "destinations");
  const showTelemetry = isEnabled(config.enabledSections, "telemetry");
  const showCta = isEnabled(config.enabledSections, "cta");

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${pageTitle}</title>
  <style>
    :root {
      --bg: #060913;
      --surface: #0D1324;
      --fg: #F1F5F9;
      --muted: #94A3B8;
      --line: rgba(148, 163, 184, 0.18);
      --accent: ${accent};
      --font-sans: "PingFang SC", "HarmonyOS Sans SC", "MiSans", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif;
      --font-mono: "SFMono-Regular", ui-monospace, Menlo, Monaco, Consolas, monospace;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      background: var(--bg); color: var(--fg); font-family: var(--font-sans);
      overflow-x: clip; -webkit-font-smoothing: antialiased;
    }
    .gs-header {
      position: sticky; top: 0; z-index: 50;
      display: flex; align-items: center; justify-content: space-between;
      padding: 15px clamp(20px, 4vw, 56px);
      background: rgba(6, 9, 19, 0.86); backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--line);
    }
    .brand { display: inline-flex; align-items: center; gap: 10px; font-weight: 700; font-size: 14px; letter-spacing: 0.08em; }
    .brand-dot { width: 8px; height: 8px; border-radius: 999px; background: var(--accent); box-shadow: 0 0 12px var(--accent); }
    .coord-hud { font-family: var(--font-mono); font-size: 12px; color: var(--accent); }
    .gs-section { max-width: 1180px; margin: 0 auto; padding: clamp(52px, 7vw, 96px) clamp(20px, 4vw, 56px); }
    .eyebrow { font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.2em; color: var(--accent); margin-bottom: 14px; }
    .hero-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; align-items: center; }
    @media (max-width: 880px) { .hero-grid { grid-template-columns: 1fr; } }
    h1 { font-size: clamp(32px, 4.8vw, 60px); line-height: 1.12; letter-spacing: -0.025em; }
    .hero-sub { margin-top: 16px; color: var(--muted); font-size: 15px; line-height: 1.8; }
    .globe-wrap {
      position: relative; aspect-ratio: 1 / 1; max-width: 460px; width: 100%; margin: 0 auto;
      border-radius: 24px; border: 1px solid var(--line);
      background: radial-gradient(circle at 50% 50%, color-mix(in srgb, var(--accent) 16%, transparent), #080D1B 68%);
      display: grid; place-items: center; cursor: grab; overflow: hidden;
    }
    .globe-wrap:active { cursor: grabbing; }
    #gs-globe-canvas { width: 100%; height: 100%; display: block; }
    .city-pills { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 22px; }
    .city-pill {
      border: 1px solid var(--line); background: var(--surface); color: var(--muted);
      padding: 8px 14px; border-radius: 999px; font-size: 12px; cursor: pointer;
      transition: border-color 0.2s ease, color 0.2s ease, background 0.2s ease;
    }
    .city-pill.active { background: var(--accent); color: #060913; border-color: var(--accent); font-weight: 700; }
    .dest-card {
      margin-top: 22px; border: 1px solid var(--line); background: var(--surface);
      border-radius: 18px; padding: 26px; display: grid; gap: 10px;
    }
    .telemetry-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; margin-top: 24px; }
    .tel-card { border: 1px solid var(--line); background: var(--surface); border-radius: 16px; padding: 20px; }
    .tel-val { margin-top: 8px; font-family: var(--font-mono); font-size: 26px; font-weight: 700; color: var(--accent); }
    .cta-btn {
      margin-top: 24px; padding: 15px 34px; border-radius: 999px; border: none;
      background: var(--accent); color: #060913; font-size: 14px; font-weight: 700; cursor: pointer;
    }
    footer {
      margin-top: 48px; padding-top: 20px; border-top: 1px solid var(--line);
      display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px;
      font-size: 12px; color: var(--muted); font-family: var(--font-mono);
    }
  </style>
</head>
<body>
  <header class="gs-header">
    <div class="brand"><span class="brand-dot"></span><span>${brand}</span></div>
    <div class="coord-hud" id="gs-hud">31.23°N · 121.47°E · 上海</div>
  </header>

  ${
    showHero
      ? `<section id="hero" class="gs-section">
    <div class="hero-grid">
      <div>
        <div class="eyebrow">GLOBE STORYTELLER · 3D ATLAS</div>
        <h1>${heroTitle}</h1>
        <p class="hero-sub">${heroSub}</p>
        <div class="city-pills" id="gs-city-pills">
          <button type="button" class="city-pill active" data-city="0">上海</button>
          <button type="button" class="city-pill" data-city="1">东京</button>
          <button type="button" class="city-pill" data-city="2">苏黎世</button>
          <button type="button" class="city-pill" data-city="3">雷克雅未克</button>
          <button type="button" class="city-pill" data-city="4">圣地亚哥</button>
        </div>
      </div>
      <div class="globe-wrap" id="gs-globe-wrap" title="拖拽旋转 3D 星球">
        <canvas id="gs-globe-canvas"></canvas>
      </div>
    </div>
  </section>`
      : ""
  }

  ${
    showDestinations
      ? `<section id="destinations" class="gs-section" style="border-top:1px solid var(--line);">
    <div class="eyebrow">01 / ACTIVE COORDINATE STORY</div>
    <h2 style="font-size:clamp(26px,3.6vw,40px);">全球坐标站点叙事档案</h2>
    <div class="dest-card">
      <div style="font-family:var(--font-mono);font-size:12px;color:var(--accent);" id="dest-coord">31.23°N, 121.47°E · UTC+8</div>
      <h3 style="font-size:24px;" id="dest-name">上海 · 东亚创意港</h3>
      <p style="font-size:14px;line-height:1.85;color:var(--muted);" id="dest-desc">黄浦江畔的数字策展与空间交互枢纽，连接亚太与欧洲的实时创意协作节点。</p>
    </div>
  </section>`
      : ""
  }

  ${
    showTelemetry
      ? `<section id="telemetry" class="gs-section" style="border-top:1px solid var(--line);">
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:14px;">
      <div>
        <div class="eyebrow">02 / ORBIT TELEMETRY</div>
        <h2 style="font-size:clamp(26px,3.6vw,40px);">跨洲航线与节点数据看板</h2>
      </div>
      <div class="city-pills" style="margin-top:0;" id="gs-route-pills">
        <button type="button" class="city-pill active" data-route="culture">文化巡展</button>
        <button type="button" class="city-pill" data-route="climate">气候观测</button>
        <button type="button" class="city-pill" data-route="studio">创意据点</button>
      </div>
    </div>
    <div class="telemetry-grid">
      <div class="tel-card"><div style="font-size:12px;color:var(--muted);">活跃城市坐标</div><div class="tel-val" id="tel-nodes">24 座</div></div>
      <div class="tel-card"><div style="font-size:12px;color:var(--muted);">跨洲脉冲航线</div><div class="tel-val" id="tel-arcs">68 条</div></div>
      <div class="tel-card"><div style="font-size:12px;color:var(--muted);">同步刷新频率</div><div class="tel-val" id="tel-sync">60 FPS</div></div>
    </div>
  </section>`
      : ""
  }

  ${
    showCta
      ? `<section id="cta" class="gs-section" style="border-top:1px solid var(--line);">
    <div class="eyebrow">03 / GLOBAL COMMISSION</div>
    <h2 style="font-size:clamp(26px,3.8vw,44px);">以立体地理叙事，点亮全球品牌版图</h2>
    <button type="button" class="cta-btn" id="gs-cta-btn">${cta} ↗</button>
    <footer>
      <span>© ${new Date().getFullYear()} ${brand}</span>
      <span>星球坐标 · 离线交互单页</span>
    </footer>
  </section>`
      : ""
  }

  <script>
    (function () {
      var CITIES = [
        { name: "上海 · 东亚创意港", short: "上海", lat: 31.23, lon: 121.47, coord: "31.23°N, 121.47°E · UTC+8", desc: "黄浦江畔的数字策展与空间交互枢纽，连接亚太与欧洲的实时创意协作节点。" },
        { name: "东京 · 湾岸光影实验站", short: "东京", lat: 35.68, lon: 139.69, coord: "35.68°N, 139.69°E · UTC+9", desc: "融合建筑极简秩序与精密动态图形实验的环太平洋设计坐标。" },
        { name: "苏黎世 · 瑞士网格研究中心", short: "苏黎世", lat: 47.37, lon: 8.54, coord: "47.37°N, 8.54°E · UTC+1", desc: "以精确排版网格与高精度数据可视化闻名的欧洲中枢节点。" },
        { name: "雷克雅未克 · 极地观测点", short: "雷克雅未克", lat: 64.14, lon: -21.94, coord: "64.14°N, 21.94°W · UTC+0", desc: "北极圈边缘的自然地貌与极光光谱采集站，记录高纬度光影变迁。" },
        { name: "圣地亚哥 · 南美星图站", short: "圣地亚哥", lat: -33.45, lon: -70.66, coord: "33.45°S, 70.66°W · UTC-3", desc: "面向安第斯山脉与南半球夜空的跨洲数字故事连接站。" }
      ];
      var activeIdx = 0;
      var rotY = -2.1;
      var targetRotY = -2.1;
      var rotX = 0.35;
      var dragging = false;
      var lastX = 0;

      var canvas = document.getElementById("gs-globe-canvas");
      var wrap = document.getElementById("gs-globe-wrap");
      var ctx = canvas && canvas.getContext ? canvas.getContext("2d") : null;

      function resize() {
        if (!canvas || !wrap) return;
        var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        var rect = wrap.getBoundingClientRect();
        canvas.width = Math.max(1, Math.floor(rect.width * dpr));
        canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      }
      resize();
      window.addEventListener("resize", resize);

      if (wrap) {
        wrap.addEventListener("pointerdown", function (e) { dragging = true; lastX = e.clientX; });
        window.addEventListener("pointermove", function (e) {
          if (!dragging) return;
          var dx = e.clientX - lastX;
          lastX = e.clientX;
          targetRotY += dx * 0.008;
        });
        window.addEventListener("pointerup", function () { dragging = false; });
      }

      function project(latDeg, lonDeg, radius, cx, cy) {
        var lat = (latDeg * Math.PI) / 180;
        var lon = (lonDeg * Math.PI) / 180 + rotY;
        var x = radius * Math.cos(lat) * Math.sin(lon);
        var y = -radius * Math.sin(lat);
        var z = radius * Math.cos(lat) * Math.cos(lon);
        var y2 = y * Math.cos(rotX) - z * Math.sin(rotX);
        var z2 = y * Math.sin(rotX) + z * Math.cos(rotX);
        return { x: cx + x, y: cy + y2, z: z2 };
      }

      function draw() {
        requestAnimationFrame(draw);
        if (!ctx || !canvas) return;
        if (!dragging) targetRotY += 0.0022 * ${speed.toFixed(2)};
        rotY += (targetRotY - rotY) * 0.08;
        var w = canvas.width, h = canvas.height;
        var cx = w / 2, cy = h / 2, r = Math.min(w, h) * 0.38;
        ctx.clearRect(0, 0, w, h);

        ctx.strokeStyle = "rgba(148,163,184,0.2)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();

        for (var lat = -60; lat <= 60; lat += 30) {
          ctx.beginPath();
          for (var lon = -180; lon <= 180; lon += 12) {
            var pt = project(lat, lon, r, cx, cy);
            if (lon === -180) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          }
          ctx.strokeStyle = "rgba(148,163,184,0.14)";
          ctx.stroke();
        }

        for (var m = 0; m < 12; m++) {
          var lonDeg = m * 30 - 180;
          ctx.beginPath();
          for (var la = -84; la <= 84; la += 12) {
            var p2 = project(la, lonDeg, r, cx, cy);
            if (la === -84) ctx.moveTo(p2.x, p2.y);
            else ctx.lineTo(p2.x, p2.y);
          }
          ctx.strokeStyle = "rgba(148,163,184,0.12)";
          ctx.stroke();
        }

        var pts = CITIES.map(function (c) { return project(c.lat, c.lon, r, cx, cy); });
        for (var i = 0; i < pts.length; i++) {
          var a = pts[i], b = pts[(i + 1) % pts.length];
          if (a.z > -r * 0.25 && b.z > -r * 0.25) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.quadraticCurveTo(cx, cy - r * 0.42, b.x, b.y);
            ctx.strokeStyle = ${JSON.stringify(accent)};
            ctx.globalAlpha = 0.45;
            ctx.lineWidth = 1.4;
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
        }

        pts.forEach(function (p, idx) {
          if (p.z < -r * 0.15) return;
          ctx.beginPath();
          ctx.arc(p.x, p.y, idx === activeIdx ? 6 : 3.5, 0, Math.PI * 2);
          ctx.fillStyle = idx === activeIdx ? ${JSON.stringify(accent)} : "#F1F5F9";
          ctx.fill();
        });
      }
      requestAnimationFrame(draw);

      function selectCity(idx) {
        activeIdx = idx;
        var c = CITIES[idx] || CITIES[0];
        targetRotY = -(c.lon * Math.PI) / 180;
        document.querySelectorAll("#gs-city-pills .city-pill").forEach(function (b, i) {
          b.classList.toggle("active", i === idx);
        });
        var hud = document.getElementById("gs-hud");
        var coord = document.getElementById("dest-coord");
        var name = document.getElementById("dest-name");
        var desc = document.getElementById("dest-desc");
        if (hud) hud.textContent = c.coord.split(" · ")[0] + " · " + c.short;
        if (coord) coord.textContent = c.coord;
        if (name) name.textContent = c.name;
        if (desc) desc.textContent = c.desc;
      }

      document.querySelectorAll("#gs-city-pills .city-pill").forEach(function (btn) {
        btn.addEventListener("click", function () { selectCity(Number(btn.getAttribute("data-city")) || 0); });
      });

      var ROUTES = {
        culture: { nodes: "24 座", arcs: "68 条", sync: "60 FPS" },
        climate: { nodes: "42 座", arcs: "118 条", sync: "实时遥测" },
        studio: { nodes: "12 座", arcs: "36 条", sync: "低延迟 28ms" }
      };
      document.querySelectorAll("#gs-route-pills .city-pill").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var key = btn.getAttribute("data-route") || "culture";
          var r = ROUTES[key] || ROUTES.culture;
          document.querySelectorAll("#gs-route-pills .city-pill").forEach(function (b) { b.classList.remove("active"); });
          btn.classList.add("active");
          var nEl = document.getElementById("tel-nodes");
          var aEl = document.getElementById("tel-arcs");
          var sEl = document.getElementById("tel-sync");
          if (nEl) nEl.textContent = r.nodes;
          if (aEl) aEl.textContent = r.arcs;
          if (sEl) sEl.textContent = r.sync;
        });
      });

      var ctaBtn = document.getElementById("gs-cta-btn");
      if (ctaBtn) {
        ctaBtn.addEventListener("click", function () {
          ctaBtn.textContent = "已收到全球叙事合作意向 ✓";
          window.setTimeout(function () { ctaBtn.textContent = ${JSON.stringify(cta + " ↗")}; }, 2400);
        });
      }
    })();
  </script>${buildDomesticCdnLoader()}
</body>
</html>`;
}

function buildBlankCanvasStandaloneHtml(config: TemplateConfig): string {
  const brand = escapeHtml(config.brandName || "空白画布 · STUDIO");
  const title = escapeHtml(config.heroTitle || "从一张空白画布开始创作");
  const subtitle = escapeHtml(
    config.heroSubtitle ||
      "自由搭建文字、图像、按钮与实时背景特效层，并支持画布明暗底色切换。"
  );
  const cta = escapeHtml(config.ctaText || "开始自由搭建");
  const accent = sanitizeColor(config.accentColor, "#38BDF8");
  const speed = clampSpeed(config.motionSpeed);
  const showStage = isEnabled(config.enabledSections, "stage");
  const showStarter = isEnabled(config.enabledSections, "starter");

  const webglCanvas =
    showStage && config.enableWebGL
      ? `<canvas id="ambient-webgl" aria-hidden="true"></canvas>`
      : "";

  return `<!DOCTYPE html>
<html lang="zh-CN" data-tone="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${brand}</title>
  <style>
    :root {
      --accent: ${accent};
      --bg: #07090F;
      --fg: #F5F7FB;
      --muted: rgba(245, 247, 251, 0.72);
      --card-bg: rgba(11, 15, 26, 0.72);
      --card-border: rgba(255, 255, 255, 0.11);
      --pill-bg: rgba(255, 255, 255, 0.05);
      --pill-border: rgba(255, 255, 255, 0.12);
    }
    html[data-tone="light"] {
      --bg: #F5F3EE;
      --fg: #111216;
      --muted: rgba(17, 18, 22, 0.68);
      --card-bg: rgba(255, 255, 255, 0.8);
      --card-border: rgba(17, 18, 22, 0.09);
      --pill-bg: rgba(17, 18, 22, 0.04);
      --pill-border: rgba(17, 18, 22, 0.1);
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      min-height: 100%;
      overflow-x: clip;
      background: var(--bg);
      color: var(--fg);
      font-family: "PingFang SC", "HarmonyOS Sans SC", "MiSans", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, -apple-system, sans-serif;
      -webkit-font-smoothing: antialiased;
      transition: background 0.3s ease, color 0.3s ease;
    }
    .canvas-shell {
      position: relative;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    #ambient-webgl {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      z-index: 0;
      pointer-events: none;
      opacity: 0.92;
      transition: opacity 0.35s ease;
    }
    html[data-tone="light"] #ambient-webgl {
      opacity: 0.14;
    }
    .ambient-glow {
      position: fixed;
      inset: 0;
      z-index: 0;
      pointer-events: none;
      background: radial-gradient(64% 48% at 50% 24%, color-mix(in srgb, var(--accent) 16%, transparent), transparent 72%);
    }
    .top-bar {
      position: relative;
      z-index: 10;
      width: 100%;
      max-width: 1360px;
      margin: 0 auto;
      padding: 20px 28px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 12px;
      letter-spacing: 0.2em;
      text-transform: uppercase;
      opacity: 0.85;
    }
    .brand-dot {
      width: 8px;
      height: 8px;
      border-radius: 999px;
      background: var(--accent);
      box-shadow: 0 0 12px var(--accent);
    }
    .tone-toggle {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 4px;
      border-radius: 999px;
      border: 1px solid var(--pill-border);
      background: var(--pill-bg);
      backdrop-filter: blur(12px);
    }
    .tone-btn {
      border: 0;
      background: transparent;
      color: var(--muted);
      font-size: 12px;
      font-weight: 500;
      padding: 6px 12px;
      border-radius: 999px;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .tone-btn.active {
      background: var(--fg);
      color: var(--bg);
    }
    .workspace {
      position: relative;
      z-index: 10;
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 48px 20px 72px;
    }
    .starter-card {
      width: 100%;
      max-width: 680px;
      padding: 48px 40px;
      border-radius: 28px;
      border: 1px solid var(--card-border);
      background: var(--card-bg);
      backdrop-filter: blur(20px);
      text-align: center;
      box-shadow: 0 24px 80px rgba(0, 0, 0, 0.22);
    }
    .kicker {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 6px 14px;
      border-radius: 999px;
      border: 1px solid var(--pill-border);
      background: var(--pill-bg);
      font-size: 11px;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: var(--muted);
      margin-bottom: 24px;
    }
    .kicker-dot {
      width: 6px;
      height: 6px;
      border-radius: 999px;
      background: var(--accent);
    }
    .headline {
      margin: 0;
      font-size: clamp(2rem, 4.8vw, 3.25rem);
      font-weight: 600;
      line-height: 1.18;
      letter-spacing: -0.02em;
    }
    .subtitle {
      margin: 18px auto 0;
      max-width: 540px;
      font-size: 15px;
      line-height: 1.75;
      color: var(--muted);
    }
    .cta-wrap {
      margin-top: 32px;
      display: flex;
      justify-content: center;
    }
    .cta-btn {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      border: 0;
      border-radius: 999px;
      padding: 13px 28px;
      font-size: 14px;
      font-weight: 600;
      color: #07090F;
      background: var(--accent);
      cursor: pointer;
      transition: transform 0.2s ease, opacity 0.2s ease;
      box-shadow: 0 12px 32px color-mix(in srgb, var(--accent) 32%, transparent);
    }
    .cta-btn:hover { transform: translateY(-2px); }
    @media (max-width: 640px) {
      .starter-card { padding: 34px 22px; }
      .top-bar { padding: 16px 18px; }
    }
  </style>
</head>
<body>
  <div class="canvas-shell">
    ${webglCanvas}
    <div class="ambient-glow" aria-hidden="true"></div>
    <header class="top-bar">
      <div class="brand">
        <span class="brand-dot" aria-hidden="true"></span>
        <span>${brand}</span>
      </div>
      <div class="tone-toggle" role="group" aria-label="切换画布明暗底色">
        <button type="button" class="tone-btn active" data-set-tone="dark">深色底</button>
        <button type="button" class="tone-btn" data-set-tone="light">浅色底</button>
      </div>
    </header>
    <main class="workspace">
      ${
        showStarter
          ? `<article class="starter-card" data-ms-card="true">
        <div class="kicker"><span class="kicker-dot" aria-hidden="true"></span><span>FREEFORM CANVAS</span></div>
        <h1 class="headline js-cjk-reveal">${title}</h1>
        <p class="subtitle">${subtitle}</p>
        <div class="cta-wrap">
          <button type="button" class="cta-btn" id="bc-cta-btn">${cta} ↗</button>
        </div>
      </article>`
          : ""
      }
    </main>
  </div>
  <script>
    ${showStage && config.enableWebGL ? buildInlineWebGLScript("blank-canvas", accent, speed) : ""}
    (function () {
      var buttons = document.querySelectorAll("[data-set-tone]");
      buttons.forEach(function (btn) {
        btn.addEventListener("click", function () {
          var tone = btn.getAttribute("data-set-tone") || "dark";
          document.documentElement.setAttribute("data-tone", tone);
          buttons.forEach(function (b) {
            b.classList.toggle("active", b === btn);
          });
        });
      });

      var ctaBtn = document.getElementById("bc-cta-btn");
      if (ctaBtn) {
        ctaBtn.addEventListener("click", function () {
          ctaBtn.textContent = "画布已就绪 ✓";
          window.setTimeout(function () {
            ctaBtn.textContent = ${JSON.stringify(cta + " ↗")};
          }, 2200);
        });
      }

      window.__initMotionRuntime = function () {
        if (window.gsap) {
          window.gsap.from(".starter-card", {
            y: 22,
            opacity: 0,
            duration: ${(0.75 / speed).toFixed(2)},
            ease: "power3.out"
          });
        }
      };
    })();
  </script>${buildDomesticCdnLoader()}
</body>
</html>`;
}

/**
 * Generates a genuinely interactive, double-click-runnable standalone `.html` file
 * for any of the flagship templates, reflecting every TemplateConfig customization
 * (brandName, customPageTitle, heroTitle, heroSubtitle, accentColor, motionSpeed,
 * enableWebGL, enabledSections, ctaText, Whiteboard plugin bindings, and optional whiteboardExtras).
 */
export function generateStandaloneTemplateHtml(
  templateId: TemplateId,
  config: TemplateConfig,
  whiteboardExtras?: WhiteboardExportExtras
): string {
  let html: string;
  switch (templateId) {
    case "cinema-stage":
      html = buildCinemaStageStandaloneHtml(config);
      break;
    case "agency":
      html = buildAgencyStandaloneHtml(config);
      break;
    case "saas":
      html = buildSaasStandaloneHtml(config);
      break;
    case "product-3d":
      html = buildProduct3DStandaloneHtml(config);
      break;
    case "editorial":
      html = buildEditorialStandaloneHtml(config);
      break;
    case "architecture":
      html = buildArchitectureStandaloneHtml(config);
      break;
    case "cinematic":
      html = buildCinematicStandaloneHtml(config);
      break;
    case "fashion":
      html = buildFashionStandaloneHtml(config);
      break;
    case "gallery":
      html = buildGalleryStandaloneHtml(config);
      break;
    case "spatial-3d":
      html = buildSpatial3DStandaloneHtml(config);
      break;
    case "infinite-portfolio":
      html = buildInfinitePortfolioStandaloneHtml(config);
      break;
    case "interactive-pitch":
      html = buildInteractivePitchStandaloneHtml(config);
      break;
    case "particle-morph":
      html = buildParticleMorphStandaloneHtml(config);
      break;
    case "morph-studio-3d":
      html = buildMorphStudio3DStandaloneHtml(config);
      break;
    case "creator-persona":
      html = buildCreatorPersonaStandaloneHtml(config);
      break;
    case "prism-optics":
      html = buildPrismOpticsStandaloneHtml(config);
      break;
    case "depth-tunnel":
      html = buildDepthTunnelStandaloneHtml(config);
      break;
    case "gravity-playground":
      html = buildGravityPlaygroundStandaloneHtml(config);
      break;
    case "web-os-studio":
      html = buildWebOsStudioStandaloneHtml(config);
      break;
    case "scroll-explode":
      html = buildScrollExplodeStandaloneHtml(config);
      break;
    case "liquid-ink-reveal":
      html = buildLiquidInkRevealStandaloneHtml(config);
      break;
    case "scrollytelling-reel":
      html = buildScrollytellingReelStandaloneHtml(config);
      break;
    case "globe-storyteller":
      html = buildGlobeStorytellerStandaloneHtml(config);
      break;
    case "blank-canvas":
      html = buildBlankCanvasStandaloneHtml(config);
      break;
  }
  const withTitle = applyCustomPageTitle(html, config);
  const withPlugins = injectWhiteboardPluginRuntime(withTitle, config);
  return injectWhiteboardExtras(withPlugins, config, whiteboardExtras);
}
