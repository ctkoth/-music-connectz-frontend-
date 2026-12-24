// SentenceZ links and tables: the pure part, so it runs under plain node.
// A link is checked on the way in AND on the way out of a note (pasted or reloaded html), so only http, https and mailto survive.

export const TABLE_MAX_ROWS = 12;
export const TABLE_MAX_COLS = 8;

/** What a member typed -> a safe address, or "". "example.com" gets https://. javascript:, data: and the rest are refused. */
export function cleanHref(v) {
  const s = String(v || "").trim();
  if (!s || /[\s<>"]/.test(s)) return "";
  if (/^(https?:\/\/|mailto:)/i.test(s)) {
    if (/^mailto:/i.test(s)) return /^mailto:[^@\s]+@[^@\s]+\.[^@\s]+$/i.test(s) ? s : "";
    try { const u = new URL(s); return u.hostname.includes(".") || u.hostname === "localhost" ? s : ""; } catch { return ""; }
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(s)) return "";        // some other scheme: refused, never guessed at
  if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s)) return `mailto:${s}`;
  return /^[^\s/]+\.[^\s/]{2,}(\/.*)?$/.test(s) ? cleanHref(`https://${s}`) : "";
}
/** Used by the editor's link mark so a pasted or reloaded href can only be one of ours. */
export const allowedUri = (url) => !!cleanHref(url);

/** Rows and columns asked for -> whole numbers inside the bounds (junk is the default 3 x 3). */
export function tableSize(rows, cols) {
  const f = (v, max) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n >= 1 ? Math.min(n, max) : 3; };
  return { rows: f(rows, TABLE_MAX_ROWS), cols: f(cols, TABLE_MAX_COLS) };
}
/** Whether one more row / column fits (what the buttons say before they are pressed). */
export const canAddRow = (rows) => rows < TABLE_MAX_ROWS;
export const canAddCol = (cols) => cols < TABLE_MAX_COLS;

// Images: a note only ever shows a picture the member uploaded to us (the server's stable media address), never a pasted outside address
// or a data: URI (a tracking pixel, or a note that balloons). The server's tier caps decide whether the upload is accepted.
export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
export const IMAGE_ALT_MAX = 200;
const MEDIA = /^\/api\/economy\/media\/\d+\/[^/?#\s]+$/;

/** An address from the editor or a pasted note -> the same address if it is one of OUR uploads, else "". */
export function cleanImageSrc(v) {
  const s = String(v || "").trim();
  if (!s) return "";
  if (MEDIA.test(s)) return s;
  try { const u = new URL(s); return /^https?:$/.test(u.protocol) && !u.search && !u.hash && MEDIA.test(u.pathname) ? s : ""; } catch { return ""; }
}
/** Why a picked file can't go in a note, or "" when it can. The size and the plan's storage are the server's to refuse. */
export function imageProblem(file) {
  if (!file) return "Pick a picture first.";
  if (!IMAGE_TYPES.includes(String(file.type || "").toLowerCase())) return "Pictures here are PNG, JPEG, WebP or GIF.";
  if (!file.size) return "That file is empty.";
  return "";
}
export const cleanAlt = (v) => String(v || "").replace(/\s+/g, " ").trim().slice(0, IMAGE_ALT_MAX);

// How a picture sits in the page: a closed list of widths and three sides, read the same way on the way in (a pasted or reloaded note) as out.
export const IMAGE_WIDTHS = [25, 50, 75, 100];
export const IMAGE_ALIGNS = ["left", "center", "right"];
export const PICTURES_AT_ONCE = 6;
/** "50", 50 or "50%" -> 50 when it is one of ours, else 100 (full width, what every picture was before). */
export const cleanWidth = (v) => { const n = Number(String(v ?? "").trim().replace(/%$/, "")); return IMAGE_WIDTHS.includes(n) ? n : 100; };
export const cleanAlign = (v) => { const s = String(v || "").trim().toLowerCase(); return IMAGE_ALIGNS.includes(s) ? s : "left"; };
/** Text being typed into a box: one line and bounded, but a trailing space survives so the next word can be typed. */
export const typedLine = (v) => String(v || "").replace(/\s+/g, " ").slice(0, IMAGE_ALT_MAX);
/** A picture with nothing set stays the plain <img> every older note already holds. */
export const plainPicture = (a) => cleanWidth(a?.width) === 100 && cleanAlign(a?.align) === "left" && !cleanAlt(a?.caption);

/** The files in a paste or a drop -> the pictures to add, and a sentence for whatever is left out. */
export function pickPictures(files) {
  const all = Array.from(files || []);
  const good = all.filter((f) => !imageProblem(f));
  const bad = all.length - good.length;
  const over = Math.max(0, good.length - PICTURES_AT_ONCE);
  const notes = [];
  if (bad) notes.push(`${bad} ${bad === 1 ? "file was" : "files were"} left out: pictures here are PNG, JPEG, WebP or GIF.`);
  if (over) notes.push(`${over} left out: ${PICTURES_AT_ONCE} pictures at a time.`);
  return { pictures: good.slice(0, PICTURES_AT_ONCE), note: notes.join(" ") };
}
/** A paste is a picture only when it carries files and no words: a paste from Word or a web page brings both, and there the words win. */
export const isPicturePaste = (types, fileCount) => fileCount > 0 && !Array.from(types || []).some((t) => t === "text/html" || t === "text/plain");

/** Nothing worth keeping: no title, no words and no picture. */
export const noteIsEmpty = (n) => !String(n?.title || "").trim() && !String(n?.text || "").trim() && !/<img\b/i.test(String(n?.html || ""));
