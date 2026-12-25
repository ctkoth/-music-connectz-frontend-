// BeatZ's plain half: money, the producer's tag over the preview, what a file can be sold as, and the browse query. Every license,
// limit and price bound is the server's (beatz_terms.py); nothing here says what one means.

export const usd = (cents) => `$${((cents || 0) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** "$29.99" typed any way -> 2999, or null when it isn't an amount. */
export function centsFrom(text) {
  const s = String(text ?? "").replace(/[$,\s]/g, "");
  if (!/^\d{1,6}(\.\d{0,2})?$/.test(s)) return null;
  return Math.round(parseFloat(s) * 100);
}

// ---- the tag over the preview ----------------------------------------------------------------------------------------------

export const TAG_FIRST = 4, TAG_EVERY = 15, TAG_MAX = 6;   // seconds: where the first one lands, how often, how long one may be
const DUCK = 0.45;                                          // the beat under the tag
const EDGE = 0.08;

/** Where the tag lands in a beat this long. A short one still gets it, or its preview would be the whole product. */
export function tagTimes(seconds, tagSeconds) {
  const out = [];
  for (let t = Math.min(TAG_FIRST, Math.max(0, (seconds - tagSeconds) / 2)); t + Math.min(tagSeconds, 0.5) < seconds; t += Math.max(TAG_EVERY, tagSeconds + 5)) out.push(t);
  return out.length ? out : [0];
}

/** The beat with the tag laid over it, the music pulled down under each one. `tag` is mono at the beat's own rate. New arrays. */
export function layTag(channels, rate, tag) {
  const n = channels[0].length, out = channels.map((c) => Float32Array.from(c)), edge = Math.round(EDGE * rate);
  let top = 0;
  for (const v of tag) top = Math.max(top, Math.abs(v));
  const gain = top > 0 ? 0.8 / top : 0;                     // every tag comes out as loud, however it was recorded
  for (const t of tagTimes(n / rate, tag.length / rate)) {
    const at = Math.round(t * rate), end = Math.min(n, at + tag.length);
    for (let i = Math.max(0, at - edge); i < Math.min(n, end + edge); i++) {
      const down = i < at ? (i - at + edge) / edge : i >= end ? (end + edge - i) / edge : 1;
      const g = 1 - (1 - DUCK) * down, v = i >= at && i < end ? tag[i - at] * gain : 0;
      for (const c of out) c[i] = Math.max(-1, Math.min(1, c[i] * g + v));
    }
  }
  return out;
}

/** The tag for somebody who hasn't got one: two bells. It says "preview" as plainly as a sound with no words can. */
export function chime(rate) {
  const n = Math.round(rate * 0.9), out = new Float32Array(n);
  for (const [f, at] of [[1318.5, 0], [987.8, 0.18]]) for (let i = Math.round(at * rate); i < n; i++) {
    const t = i / rate - at;
    out[i] += Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 6) * 0.5 + Math.sin(2 * Math.PI * f * 2.76 * t) * Math.exp(-t * 11) * 0.18;
  }
  return out;
}

/** Silence off both ends, so a tag recorded with a pause before it still lands on time. null when there is nothing in it. */
export function trimTag(x, rate) {
  let top = 0;
  for (const v of x) top = Math.max(top, Math.abs(v));
  if (top < 0.01) return null;
  const loud = (v) => Math.abs(v) > top * 0.06;
  let a = 0, b = x.length - 1;
  while (a < b && !loud(x[a])) a++;
  while (b > a && !loud(x[b])) b--;
  const pad = Math.round(rate * 0.03);
  a = Math.max(0, a - pad); b = Math.min(x.length, b + pad, a + Math.round(TAG_MAX * rate));
  return b - a < rate * 0.15 ? null : x.slice(a, b);
}

// ---- what can be sold ------------------------------------------------------------------------------------------------------

/** What one source file can become. A file that has already lost detail (MP3, M4A) can't be sold as a WAV: it would only be a bigger MP3. */
export const canMake = (lossless) => (lossless ? ["preview", "mp3", "wav"] : ["preview", "mp3"]);

const NEED = { mp3: "an MP3", wav: "a WAV, FLAC or AIFF file", stems: "a .zip of the stems", preview: "a preview" };
/** Why a license can't be offered with these files, or "". */
export const lacks = (license, have) => (have.includes(license.needs) ? "" : `Needs ${NEED[license.needs] || "its file"}`);

/** What stops this listing, in the order the form asks for it, or "". `rows` is {kind: {on, price}}. */
export function listingProblem(f, rows, licenses, have) {
  if (!have.includes("preview")) return "Pick the beat first.";
  if (!f.title.trim()) return "Give it a title.";
  if (!f.genre.trim()) return "Say its genre.";
  if (!(Number(f.bpm) >= 20 && Number(f.bpm) <= 400)) return "Its BPM is 20 to 400.";
  const on = licenses.filter((l) => rows[l.kind]?.on);
  if (!on.length) return "Pick at least one license to sell.";
  for (const l of on) {
    if (lacks(l, have)) return `${l.label}: ${lacks(l, have).toLowerCase()}.`;
    if (!l.paid) continue;
    const c = centsFrom(rows[l.kind].price);
    if (c === null) return `${l.label}: say a price.`;
    if (c < 100 || c > l.max_cents) return `${l.label}: ${usd(100)} to ${usd(l.max_cents)}.`;
  }
  const ex = on.find((l) => l.kind === "exclusive");
  if (ex && on.some((l) => l !== ex && l.paid && centsFrom(rows[l.kind].price) >= centsFrom(rows.exclusive.price))) return "Exclusive has to cost more than the others.";
  return "";
}

/** The form's rows as the server wants them. Only the limits this license lets a producer set are sent. */
export function optionsBody(rows, licenses) {
  return licenses.filter((l) => rows[l.kind]?.on).map((l) => {
    const r = rows[l.kind], terms = { share: r.terms?.share ?? l.terms.share };
    if (!l.fixed) Object.assign(terms, l.terms, r.terms);
    return { kind: l.kind, ...(l.paid ? { price_cents: centsFrom(r.price), offers: !!r.offers } : {}), terms };
  });
}

/** The rows a listing already has, or a blank set. */
export function rowsFrom(beat, licenses) {
  const out = {};
  for (const l of licenses) {
    const o = beat?.options?.find((x) => x.kind === l.kind);
    out[l.kind] = { on: !!o, price: o?.price_cents ? (o.price_cents / 100).toFixed(2).replace(/\.00$/, "") : "", offers: !!o?.offers, terms: o ? { ...l.terms, ...clean(o.terms) } : { ...l.terms } };
  }
  return out;
}
const clean = (t) => Object.fromEntries(Object.entries(t || {}).filter(([k, v]) => k !== "share" || v !== null));

/** The browse filters as a query. Blank ones are left out. */
export function browseQuery(f, offset = 0) {
  const p = new URLSearchParams();
  for (const k of ["q", "genre", "key", "license", "sort", "bpm_min", "bpm_max", "tag", "by"]) if (String(f[k] ?? "").trim()) p.set(k, String(f[k]).trim());
  const top = f.max ? centsFrom(f.max) : null;
  if (top) p.set("max_cents", String(top));
  if (f.saved) p.set("saved", "1");
  if (offset) p.set("offset", String(offset));
  const s = p.toString();
  return s ? `?${s}` : "";
}
export const filtersOn = (f) => browseQuery({ ...f, q: "", sort: "" }) !== "";

/** "2 of 4 licenses" worth of price: "$20 – $400", "Free", "Free, or from $20". */
export function priceLine(options) {
  const paid = options.map((o) => o.price_cents).filter(Boolean).sort((a, b) => a - b), free = options.some((o) => !o.price_cents);
  if (!paid.length) return "Free";
  return free ? `Free, or from ${usd(paid[0])}` : paid.length > 1 ? `From ${usd(paid[0])}` : usd(paid[0]);
}

export const sizeText = (n) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round((n || 0) / 1024))} KB`);
