/**
 * Browser-side HTML image inliner for offline standalone HTML exports.
 * Finds local `assets/templates/...` image references in `<img src>`, CSS `url(...)`,
 * and embedded whiteboard JSON strings, fetches each unique asset, compresses it via
 * `<canvas>` (WebP with JPEG fallback, max width 1400px, quality 0.84), and replaces
 * the URL with a self-contained data URL so double-clicked offline HTML has zero broken images.
 */

export interface InlineImageOptions {
  /** Maximum output width in pixels (default: 1400) */
  maxWidth?: number;
  /** WebP / JPEG compression quality 0..1 (default: 0.84) */
  quality?: number;
}

const DEFAULT_MAX_WIDTH = 1400;
const DEFAULT_QUALITY = 0.84;

function collectTemplateAssetUrls(html: string): string[] {
  const found = new Set<string>();

  const addCandidate = (raw: string | undefined) => {
    if (!raw) return;
    const trimmed = raw.trim();
    if (!trimmed) return;
    if (trimmed.startsWith("data:") || trimmed.startsWith("blob:")) return;
    if (!trimmed.includes("assets/templates/")) return;
    found.add(trimmed);
  };

  // 1. <img ... src="...assets/templates/..."> or any src="..."
  const srcRegex = /\bsrc\s*=\s*(["'])([^"']*assets\/templates\/[^"']+)\1/gi;
  let match: RegExpExecArray | null;
  while ((match = srcRegex.exec(html)) !== null) {
    addCandidate(match[2]);
  }

  // 2. CSS url(...assets/templates/...)
  const cssUrlRegex =
    /url\(\s*(["']?)([^)"']*assets\/templates\/[^)"']+)\1\s*\)/gi;
  while ((match = cssUrlRegex.exec(html)) !== null) {
    addCandidate(match[2]);
  }

  // 3. Quoted image paths inside inline scripts / whiteboard JSON payloads
  const quotedAssetRegex =
    /(["'])([^"'<>]*assets\/templates\/[^"'<>]+\.(?:png|jpe?g|webp|avif|gif)(?:\?[^"'<>]*)?)\1/gi;
  while ((match = quotedAssetRegex.exec(html)) !== null) {
    addCandidate(match[2]);
  }

  return Array.from(found);
}

function blobToDataUrlFallback(blob: Blob): Promise<string | null> {
  return new Promise((resolve) => {
    try {
      const reader = new FileReader();
      reader.onload = () => {
        resolve(typeof reader.result === "string" ? reader.result : null);
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    } catch {
      resolve(null);
    }
  });
}

function loadImageFromBlob(blob: Blob): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(blob);
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(null);
    };
    img.src = objectUrl;
  });
}

async function fetchAndCompressAsset(
  rawUrl: string,
  maxWidth: number,
  quality: number
): Promise<string | null> {
  try {
    const resolvedUrl =
      /^https?:\/\//i.test(rawUrl) || rawUrl.startsWith("/")
        ? rawUrl
        : new URL(rawUrl, window.location.href).toString();

    const response = await fetch(resolvedUrl, { credentials: "same-origin" });
    if (!response.ok) return null;

    const blob = await response.blob();
    if (!blob || blob.size === 0) return null;

    // SVG assets can be inlined directly without rasterizing
    if (blob.type === "image/svg+xml") {
      return await blobToDataUrlFallback(blob);
    }

    const img = await loadImageFromBlob(blob);
    if (!img || !img.naturalWidth || !img.naturalHeight) {
      return await blobToDataUrlFallback(blob);
    }

    const srcW = img.naturalWidth;
    const srcH = img.naturalHeight;
    const scale = srcW > maxWidth ? maxWidth / srcW : 1;
    const targetW = Math.max(1, Math.round(srcW * scale));
    const targetH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return await blobToDataUrlFallback(blob);
    }

    ctx.drawImage(img, 0, 0, targetW, targetH);

    // Prefer WebP for best size/quality ratio; fall back to JPEG if WebP encoding isn't supported
    try {
      const webpDataUrl = canvas.toDataURL("image/webp", quality);
      if (webpDataUrl && webpDataUrl.startsWith("data:image/webp")) {
        return webpDataUrl;
      }
    } catch {
      // ignore and fall back to JPEG
    }

    try {
      const jpegDataUrl = canvas.toDataURL("image/jpeg", quality);
      if (jpegDataUrl && jpegDataUrl.startsWith("data:image/jpeg")) {
        return jpegDataUrl;
      }
    } catch {
      // ignore and fall back to FileReader
    }

    return await blobToDataUrlFallback(blob);
  } catch {
    return null;
  }
}

/**
 * Replaces local `assets/templates/...` image URLs in standalone HTML with compressed
 * WebP/JPEG data URLs so exported HTML renders offline with zero broken images.
 * Gracefully falls back to the original URL if any fetch or canvas conversion fails.
 */
export async function inlineHtmlAssetImages(
  html: string,
  options?: InlineImageOptions
): Promise<string> {
  if (
    !html ||
    typeof window === "undefined" ||
    typeof document === "undefined" ||
    typeof fetch !== "function"
  ) {
    return html;
  }

  const maxWidth =
    options?.maxWidth && options.maxWidth > 0
      ? options.maxWidth
      : DEFAULT_MAX_WIDTH;
  const quality =
    typeof options?.quality === "number" &&
    options.quality > 0 &&
    options.quality <= 1
      ? options.quality
      : DEFAULT_QUALITY;

  const uniqueUrls = collectTemplateAssetUrls(html);
  if (uniqueUrls.length === 0) return html;

  const resolvedPairs = await Promise.all(
    uniqueUrls.map(async (rawUrl) => {
      const dataUrl = await fetchAndCompressAsset(rawUrl, maxWidth, quality);
      return [rawUrl, dataUrl] as const;
    })
  );

  // Replace longest URLs first to prevent partial prefix collisions
  resolvedPairs.sort((a, b) => b[0].length - a[0].length);

  let output = html;
  for (const [rawUrl, dataUrl] of resolvedPairs) {
    if (!dataUrl) continue;
    output = output.split(rawUrl).join(dataUrl);
  }

  return output;
}
