/**
 * Text normalization utilities for whiteboard inline editing and CJK typography.
 * Prevents literal escaped "\n" or accidental "/n" tokens from leaking into rendered text.
 */

/**
 * Normalizes line breaks in user-provided or DOM-extracted text:
 * - Converts Windows CRLF ("\r\n") and standalone CR ("\r") to "\n"
 * - Converts literal escaped "\\n" (backslash + n) to real "\n"
 * - Converts mistaken "/n" (slash + n) to real "\n" when NOT part of a URL or path
 *   such as "https://.../news" or "/next"
 */
export function normalizeMultilineText(input: string): string {
  if (typeof input !== "string" || input.length === 0) {
    return "";
  }

  return input
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/\\n/g, "\n")
    .replace(/(?<!:\/)\/n(?![a-zA-Z0-9_-])/g, "\n");
}

/**
 * Extracts clean multiline text from a DOM element (such as a contentEditable node),
 * ensuring `<br>` tags and line breaks resolve to real "\n" characters.
 */
export function extractCleanDomText(el: HTMLElement): string {
  const raw = el.innerText ?? el.textContent ?? "";
  return normalizeMultilineText(raw);
}
