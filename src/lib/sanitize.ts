/**
 * Small sanitizers shared by the email-sending API routes.
 * Keeps user input out of raw HTML (email bodies) and out of
 * email headers (control characters).
 */

/** Escape user content before embedding it into HTML email bodies. */
export function escapeHtml(s: unknown): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Strip control characters (newlines, CR, NUL…) from email subjects & names. */
export function cleanHeader(s: unknown): string {
  return String(s ?? "").replace(/[\u0000-\u001F\u007F]/g, "").trim();
}

/** Coerce + clamp a number; returns null when invalid. */
export function safeNumber(v: unknown, min: number, max: number): number | null {
  const n = Number(v);
  if (!Number.isFinite(n)) return null;
  return Math.min(Math.max(n, min), max);
}

/** Coerce + clamp a string field to a max length. */
export function safeString(v: unknown, max: number): string {
  return String(v ?? "").slice(0, max);
}
