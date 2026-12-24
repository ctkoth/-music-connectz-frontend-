// Bring a file into SentenceZ as a note: Word (.docx), Markdown, a web page (which is what our own Word export is) or plain
// text. Read on the device; no import here, so it runs under plain node. What comes out is HTML that still goes through the
// editor's own schema (noteExtensions.js) before it is a note, so nothing here has to be trusted to be safe.
//
// What a note cannot hold is COUNTED and said (`left`), never dropped quietly.

export const FILES_AT_ONCE = 10;
export const FILE_MAX_MB = 20;
const PART_MAX = 40_000_000;        // one unpacked part of a .docx: a small file can unpack to gigabytes
export const NOTE_MAX = 1_000_000;  // the server's MAX_JSON_BYTES, counted the way it counts

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** What a file is, by its bytes first and its name second. `why` is the sentence when it can't be read. */
export function fileKind(name, bytes) {
  const ext = (/\.([a-z0-9]+)$/i.exec(name || "")?.[1] || "").toLowerCase();
  const is = (...b) => b.every((x, i) => bytes[i] === x);
  if (!bytes?.length) return { why: "it's empty." };
  if (is(0x50, 0x4b, 3, 4)) return ext === "docx" ? { kind: "docx" } : { why: "it isn't a Word, Markdown, web page or text file." };
  if (is(0xd0, 0xcf, 0x11, 0xe0)) return { why: "it's an older or locked Word file. Open it in Word or Google Docs and save it as .docx, without a password." };
  if (is(0x25, 0x50, 0x44, 0x46)) return { why: "it's a PDF. Save it as Word (.docx) or text first." };
  if (is(0x7b, 0x5c, 0x72, 0x74, 0x66)) return { why: "it's a rich text (RTF) file. Save it as Word (.docx) first." };
  if (["html", "htm"].includes(ext)) return { kind: "html" };
  const utf16 = is(0xff, 0xfe) || is(0xfe, 0xff);
  if (!utf16 && bytes.subarray(0, 4000).includes(0)) return { why: "it isn't a Word, Markdown, web page or text file." };
  if (ext === "doc") return /^\s*<(!doctype|html|\?xml)/i.test(decodeText(bytes).slice(0, 200)) ? { kind: "html" } : { kind: "text" };
  return { kind: ["md", "markdown"].includes(ext) ? "md" : "text" };
}

/** Text from bytes: UTF-8 or UTF-16 by its mark, and an old Windows file (not valid UTF-8) as Windows-1252. */
export function decodeText(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes);
  try { return new TextDecoder("utf-8", { fatal: true }).decode(bytes); } catch { return new TextDecoder("windows-1252").decode(bytes); }
}

/** The note's name: the file's, without its ending. */
export const titleFromFile = (name) => String(name || "").replace(/^.*[\\/]/, "").replace(/\.[a-z0-9]+$/i, "").replace(/\s+/g, " ").trim().slice(0, 120) || "Imported note";

// ---- plain text and Markdown --------------------------------------------------------------------------------------

/** Every line is a line, blank ones too: these are lyrics as often as prose. */
export const textToHtml = (text) => String(text || "").replace(/\r\n?/g, "\n").replace(/\n+$/, "").split("\n").map((l) => `<p>${esc(l)}</p>`).join("");

function inline(src) {
  const held = [];
  const hold = (html) => `\u0000${held.push(html) - 1}\u0000`;
  let s = String(src).replace(/\u0000/g, "");
  s = s.replace(/(`+)(.+?)\1/g, (_, _t, code) => hold(`<code>${esc(code.trim())}</code>`));
  s = s.replace(/\\([\\`*_{}[\]()#+\-.!~>|])/g, (_, c) => hold(esc(c)));
  s = s.replace(/!\[([^\]]*)\]\([^)]*\)/g, (_, alt) => alt);
  s = s.replace(/\[([^\][]+)\]\(<?([^\s)>]+)>?(?:\s+"[^"]*")?\)/g, (_, words, to) => `${hold(`<a href="${esc(to)}">`)}${words}${hold("</a>")}`);
  s = esc(s)
    .replace(/(\*\*|__)(\S(?:.*?\S)?)\1/g, "<strong>$2</strong>")
    .replace(/~~(\S(?:.*?\S)?)~~/g, "<s>$1</s>")
    .replace(/==(\S(?:.*?\S)?)==/g, "<mark>$1</mark>")
    .replace(/\*(\S(?:.*?\S)?)\*/g, "<em>$1</em>")
    .replace(/(^|[^\p{L}\p{N}_])_(\S(?:.*?\S)?)_(?![\p{L}\p{N}_])/gu, "$1<em>$2</em>");
  for (let i = 0; i < 3 && s.includes("\u0000"); i++) s = s.replace(/\u0000(\d+)\u0000/g, (_, n) => held[+n]);
  return s;
}

/** List rows `{level, ordered, checked, html}` -> nested lists. A row may only go one level deeper than the one above it. */
export function listHtml(rows) {
  const build = (i, level) => {
    let out = "";
    while (i < rows.length && rows[i].level >= level) {
      const task = rows[i].checked !== undefined, ordered = rows[i].ordered;
      const open = task ? '<ul data-type="taskList">' : ordered ? "<ol>" : "<ul>";
      out += open;
      while (i < rows.length && rows[i].level >= level && (rows[i].checked !== undefined) === task && (task || rows[i].ordered === ordered)) {
        const r = rows[i++];
        let inner = `<p>${r.html}</p>`;
        if (i < rows.length && rows[i].level > level) { const deeper = build(i, level + 1); inner += deeper.out; i = deeper.i; }
        out += task ? `<li data-type="taskItem" data-checked="${!!r.checked}">${inner}</li>` : `<li>${inner}</li>`;
      }
      out += task || !ordered ? "</ul>" : "</ol>";
    }
    return { out, i };
  };
  return build(0, 0).out;
}

const LIST = /^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/;
const RULE = /^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/;
const cells = (l) => l.trim().replace(/\\\|/g, "\u0001").replace(/^\||\|$/g, "").split("|").map((c) => inline(c.trim().replace(/\u0001/g, "|")));

/** Markdown -> HTML. A single line break stays a line break, because in a lyric it is one. `left` counts the pictures. */
export function mdToHtml(text) {
  const src = String(text || "").replace(/\r\n?/g, "\n");
  const lines = src.replace(/^---\n[\s\S]*?\n---\n/, "").split("\n");   // the properties block Obsidian and others put on top
  const left = { pictures: (src.match(/!\[[^\]]*\]\([^)]*\)/g) || []).length };
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    const fence = /^\s*(```+|~~~+)/.exec(l);
    if (fence) {
      const code = [];
      for (i++; i < lines.length && !lines[i].trim().startsWith(fence[1]); i++) code.push(lines[i]);
      i++;
      out.push(`<pre><code>${esc(code.join("\n"))}</code></pre>`);
      continue;
    }
    if (!l.trim()) { i++; continue; }
    const h = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(l);
    if (h) { const n = Math.min(3, h[1].length); out.push(`<h${n}>${inline(h[2])}</h${n}>`); i++; continue; }
    if (RULE.test(l)) { out.push("<hr>"); i++; continue; }
    if (/^\s{0,3}>/.test(l)) {
      const q = [];
      for (; i < lines.length && /^\s{0,3}>/.test(lines[i]); i++) q.push(lines[i].replace(/^\s{0,3}>\s?/, ""));
      out.push(`<blockquote>${q.map((x) => `<p>${inline(x)}</p>`).join("")}</blockquote>`);
      continue;
    }
    if (l.includes("|") && /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(lines[i + 1] || "") && lines[i + 1].includes("|")) {
      const head = cells(l), rows = [];
      for (i += 2; i < lines.length && lines[i].includes("|") && lines[i].trim(); i++) rows.push(cells(lines[i]));
      const row = (r, tag) => `<tr>${head.map((_, c) => `<${tag}><p>${r[c] || ""}</p></${tag}>`).join("")}</tr>`;
      out.push(`<table><tbody>${row(head, "th")}${rows.map((r) => row(r, "td")).join("")}</tbody></table>`);
      continue;
    }
    if (LIST.test(l)) {
      const rows = [], steps = [];
      for (; i < lines.length; i++) {
        const m = LIST.exec(lines[i]);
        if (m) {
          const pad = m[1].replace(/\t/g, "    ").length;
          while (steps.length && pad < steps[steps.length - 1]) steps.pop();
          if (!steps.length || pad > steps[steps.length - 1]) steps.push(pad);
          const t = /^\[([ xX])\]\s+(.*)$/.exec(m[3]);
          rows.push({ level: steps.length - 1, ordered: /\d/.test(m[2]), ...(t ? { checked: t[1] !== " " } : {}), html: inline(t ? t[2] : m[3]) });
        } else if (lines[i].trim() && /^\s+/.test(lines[i]) && rows.length) rows[rows.length - 1].html += `<br>${inline(lines[i].trim())}`;
        else if (!lines[i].trim() && LIST.test(lines[i + 1] || "")) continue;
        else break;
      }
      out.push(listHtml(rows));
      continue;
    }
    out.push(`<p>${inline(l.trim())}</p>`);
    i++;
    if (i < lines.length && !lines[i].trim() && lines.slice(i).some((x) => x.trim())) out.push("<p></p>");   // the gap between verses
  }
  // A gap belongs between lines of words, not before a heading or a list, which already stand apart.
  const html = out.filter((b, n) => b !== "<p></p>" || (out[n + 1] || "").startsWith("<p>")).join("");
  return { html, left };
}

// ---- Word (.docx) -------------------------------------------------------------------------------------------------

/** The named parts of a zip, unpacked. Throws a sentence for a file that is damaged or unpacks to something enormous. */
export async function unzip(bytes, wanted) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = bytes.length - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error("the file is damaged.");
  const out = {};
  let at = v.getUint32(end + 16, true);
  for (let n = v.getUint16(end + 10, true); n > 0; n--) {
    if (at + 46 > bytes.length || v.getUint32(at, true) !== 0x02014b50) throw new Error("the file is damaged.");
    const method = v.getUint16(at + 10, true), size = v.getUint32(at + 20, true);
    const nameLen = v.getUint16(at + 28, true), from = v.getUint32(at + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLen));
    at += 46 + nameLen + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
    if (!wanted.includes(name)) continue;
    if (from + 30 > bytes.length) throw new Error("the file is damaged.");
    const start = from + 30 + v.getUint16(from + 26, true) + v.getUint16(from + 28, true);
    out[name] = new TextDecoder().decode(await inflate(bytes.subarray(start, start + size), method));
  }
  return out;
}

async function inflate(data, method) {
  if (method === 0) return data;
  if (method !== 8) throw new Error("it's packed in a way this can't open.");
  if (typeof DecompressionStream === "undefined") throw new Error("this browser is too old to open Word files. Update it, or save the file as text.");
  const reader = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
  const parts = [];
  let total = 0;
  for (;;) {
    let step;
    try { step = await reader.read(); } catch { throw new Error("the file is damaged."); }
    if (step.done) break;
    total += step.value.length;
    if (total > PART_MAX) { reader.cancel().catch(() => {}); throw new Error("it's too long to be one note."); }
    parts.push(step.value);
  }
  const all = new Uint8Array(total);
  let i = 0;
  for (const p of parts) { all.set(p, i); i += p.length; }
  return all;
}

const NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const code = (n) => (n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : "");
const unesc = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) => (e[0] === "#" ? code(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : +e.slice(1)) : NAMED[e] ?? m));

/** XML -> {n: name, a: attributes, c: children, t: text}. Only what a Word part needs: no entities of its own, so none can be expanded. */
export function parseXml(src) {
  const root = { n: "", a: {}, c: [] };
  const stack = [root];
  const re = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[([\s\S]*?)\]\]>|<!(?:[^>]*)>|<\/([^\s>]+)\s*>|<([^\s/>]+)((?:\s+[^\s=>/]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g;
  for (let m; (m = re.exec(src));) {
    const top = stack[stack.length - 1];
    if (m[6] !== undefined) top.c.push({ t: unesc(m[6]) });
    else if (m[1] !== undefined) top.c.push({ t: m[1] });
    else if (m[2]) { if (stack.length > 1) stack.pop(); }
    else if (m[3]) {
      const a = {};
      for (const x of m[4].matchAll(/([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) a[x[1]] = unesc(x[2] ?? x[3]);
      const node = { n: m[3], a, c: [] };
      top.c.push(node);
      if (!m[5]) stack.push(node);
    }
  }
  return root;
}
const kid = (x, n) => x?.c?.find((k) => k.n === n);
const kids = (x, n) => (x?.c || []).filter((k) => k.n === n);
const val = (x, n) => kid(x, n)?.a["w:val"];
const flag = (pr, n) => { const k = kid(pr, n); return !!k && !["0", "false", "off", "none"].includes(k.a["w:val"]); };
function find(x, n) { for (const k of x.c || []) { if (k.n === n) return k; const f = find(k, n); if (f) return f; } return null; }
// Word writes a picture or a text box twice, once for older versions (mc:Fallback): that copy is not a second one.
const count = (x, n) => (x.c || []).reduce((t, k) => (k.n === "mc:Fallback" ? t : t + (k.n === n) + count(k, n)), 0);

/** A .docx's parts -> HTML, and how much of what it held a note can't. */
export function docxToHtml(parts) {
  const body = find(parseXml(parts["word/document.xml"] || ""), "w:body");
  if (!body) throw new Error("there's no document inside it.");

  // Style names are English whatever language Word ran in; style ids are not.
  const styles = {};
  for (const s of kids(find(parseXml(parts["word/styles.xml"] || ""), "w:styles"), "w:style")) {
    styles[s.a["w:styleId"]] = { name: (val(s, "w:name") || "").toLowerCase(), num: kid(kid(s, "w:pPr"), "w:numPr"), base: val(s, "w:basedOn") };
  }
  const styleOf = (id) => { const chain = []; for (let k = id; styles[k] && chain.length < 12; k = styles[k].base) chain.push(styles[k]); return chain; };
  const headingOf = (id) => { for (const s of styleOf(id)) { const m = /^heading ([1-9])$/.exec(s.name); if (m) return Math.min(3, +m[1]); if (s.name === "title") return 1; } return 0; };

  const numbering = find(parseXml(parts["word/numbering.xml"] || ""), "w:numbering");
  const shapes = {}, nums = {};
  for (const a of kids(numbering, "w:abstractNum")) shapes[a.a["w:abstractNumId"]] = Object.fromEntries(kids(a, "w:lvl").map((l) => [l.a["w:ilvl"], val(l, "w:numFmt")]));
  for (const n of kids(numbering, "w:num")) nums[n.a["w:numId"]] = shapes[val(n, "w:abstractNumId")] || {};

  const links = {};
  for (const r of kids(find(parseXml(parts["word/_rels/document.xml.rels"] || ""), "Relationships"), "Relationship")) links[r.a.Id] = r.a.Target;

  const boxes = count(body, "w:txbxContent");
  const left = {
    pictures: Math.max(0, count(body, "w:drawing") + count(body, "w:pict") - boxes),
    boxes,
    footnotes: count(body, "w:footnoteReference") + count(body, "w:endnoteReference"),
    comments: count(body, "w:commentReference"),
  };

  function run(r) {
    const pr = kid(r, "w:rPr");
    if (flag(pr, "w:vanish")) return "";
    let s = "";
    for (const k of r.c) {
      if (k.n === "w:t") s += esc(k.c.map((x) => x.t || "").join(""));
      else if (k.n === "w:tab") s += "\t";
      else if (k.n === "w:noBreakHyphen") s += "-";
      else if (k.n === "w:cr" || (k.n === "w:br" && !["page", "column"].includes(k.a["w:type"]))) s += "<br>";
      else if (k.n === "w:sym") s += "•";
    }
    if (!s) return "";
    const colour = val(pr, "w:color"), shade = val(pr, "w:highlight");
    // Black, white and automatic are the page's own ink, not a choice: kept, they would be unreadable on a dark page.
    if (/^[0-9a-f]{6}$/i.test(colour || "") && !/^(000000|ffffff)$/i.test(colour)) s = `<span style="color:#${colour}">${s}</span>`;
    if (shade && shade !== "none") s = `<mark>${s}</mark>`;
    if (flag(pr, "w:strike")) s = `<s>${s}</s>`;
    if (flag(pr, "w:u")) s = `<u>${s}</u>`;
    if (flag(pr, "w:i")) s = `<em>${s}</em>`;
    if (flag(pr, "w:b")) s = `<strong>${s}</strong>`;
    return s;
  }
  // Text somebody deleted with Track Changes on is gone; text they added is in. Every other wrapper is looked through.
  function runs(x) {
    let s = "";
    for (const k of x.c || []) {
      if (k.n === "w:r") s += run(k);
      else if (k.n === "w:hyperlink") { const to = links[k.a["r:id"]]; s += to ? `<a href="${esc(to)}">${runs(k)}</a>` : runs(k); }
      else if (["w:ins", "w:moveTo", "w:smartTag", "w:sdt", "w:sdtContent", "w:fldSimple", "w:customXml", "w:dir", "w:bdo"].includes(k.n)) s += runs(k);
    }
    return s;
  }

  function blocks(x) {
    const out = [];
    let list = [], quote = [];
    const flush = () => {
      if (list.length) out.push(listHtml(list));
      if (quote.length) out.push(`<blockquote>${quote.join("")}</blockquote>`);
      list = []; quote = [];
    };
    const walk = (nodes) => {
      for (const k of nodes || []) {
        if (["w:sdt", "w:sdtContent", "w:customXml", "w:ins"].includes(k.n)) walk(k.c);
        else if (k.n === "w:tbl") {
          flush();
          const rows = kids(k, "w:tr").map((tr) => `<tr>${kids(tr, "w:tc").map((tc) => {
            const span = parseInt(val(kid(tc, "w:tcPr"), "w:gridSpan"), 10);
            return `<td${span > 1 && span < 64 ? ` colspan="${span}"` : ""}>${blocks(tc) || "<p></p>"}</td>`;
          }).join("")}</tr>`);
          if (rows.length) out.push(`<table><tbody>${rows.join("")}</tbody></table>`);
        } else if (k.n === "w:p") {
          const pr = kid(k, "w:pPr"), id = val(pr, "w:pStyle"), html = runs(k);
          const h = headingOf(id), chain = styleOf(id);
          const np = kid(pr, "w:numPr") || chain.find((s) => s.num)?.num;
          const num = val(np, "w:numId");
          const side = { center: "center", right: "right", end: "right" }[val(pr, "w:jc")];
          const st = side ? ` style="text-align:${side}"` : "";
          if (h) { flush(); if (html) out.push(`<h${h}${st}>${html}</h${h}>`); }
          else if (num && num !== "0" && nums[num]) {
            if (quote.length) flush();
            const lvl = Math.min(8, Math.max(0, parseInt(val(np, "w:ilvl"), 10) || 0));
            const fmt = nums[num][lvl];
            if (html) list.push({ level: lvl, ordered: !!fmt && fmt !== "bullet" && fmt !== "none", html });
          } else if (chain.some((s) => /^(intense )?quote$|^block text$/.test(s.name))) { if (list.length) flush(); quote.push(`<p${st}>${html}</p>`); }
          else { flush(); out.push(`<p${st}>${html}</p>`); }
        }
      }
    };
    walk(x.c);
    flush();
    return out.join("");
  }
  return { html: blocks(body), left };
}

// ---- what is said -------------------------------------------------------------------------------------------------

const WORDS = { pictures: ["picture", "pictures"], boxes: ["text box", "text boxes"], footnotes: ["footnote", "footnotes"], comments: ["comment", "comments"] };
/** "2 pictures and 1 footnote" for what a note can't hold, or "". */
export function leftLine(left) {
  const parts = Object.entries(WORDS).filter(([k]) => left?.[k] > 0).map(([k, w]) => `${left[k]} ${w[left[k] === 1 ? 0 : 1]}`);
  return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}` : parts[0] || "";
}

/** Whether a note is over what the account keeps, counted as the server counts it (a non-English letter is six bytes there). */
export const tooLong = (data) => JSON.stringify(data).replace(/[^\x00-\x7f]/g, "\\uxxxx").length > NOTE_MAX * 0.98;

/** Everything that happened, in sentences. `done` is [{name, left}], `failed` is [{file, why}]. */
export function resultLines({ done = [], failed = [], over = 0 }) {
  const out = [];
  if (done.length === 1) out.push(`Imported “${done[0].name}”.`);
  if (done.length > 1) out.push(`Imported ${done.length} files, each as its own note.`);
  for (const d of done) {
    if (!leftLine(d.left)) continue;
    out.push(`${done.length > 1 ? `“${d.name}”: ` : ""}${leftLine(d.left)} didn't come in.${d.left.pictures ? " You can add pictures to the note yourself." : ""}`);
  }
  for (const f of failed) out.push(`${f.file} wasn't imported: ${f.why}`);
  if (over) out.push(`${over} more left out: ${FILES_AT_ONCE} files at a time.`);
  return out;
}
