// VideoZ's visualizer: a clip with no file of its own that moves with the sound. The sound is read once per file into how strong each part of the
// range is, 30 times a second, so a frame is always the same frame: scrubbing, playing and exporting draw the same thing, which an analyser on live
// sound could not promise. `readSound` and everything above the last section is pure and tested; the drawing needs a canvas.
import { fft } from "../mastering/dsp.js";

export const READ_FPS = 30;
export const BANDS = 48;
export const MAX_READ_SECONDS = 15 * 60;
export const WAVE_LOOKS = { bars: "Bars", mirror: "Mirrored bars", line: "Line", ring: "Ring", dots: "Dots", pulse: "Pulse" };
export const WAVE_DEFAULT = Object.freeze({ look: "bars", source: "mix", color2: "#a855f7" });

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const hex = (c, d) => (/^#[0-9a-f]{6}$/i.test(c || "") ? c : d);

export const cleanWave = (w) => ({ look: WAVE_LOOKS[w?.look] ? w.look : WAVE_DEFAULT.look, source: typeof w?.source === "string" && w.source ? w.source : "mix", color2: hex(w?.color2, WAVE_DEFAULT.color2) });

const SIZE = 2048;
/** The bins each band takes, low to high, 40 Hz to 14 kHz in even musical steps. */
export function bandEdges(rate) {
  const lo = Math.log(40), hi = Math.log(Math.min(14000, rate * 0.45)), bin = rate / SIZE, out = [];
  for (let b = 0, from = 1; b < BANDS; b++) { const to = Math.max(from + 1, Math.round(Math.exp(lo + ((hi - lo) * (b + 1)) / BANDS) / bin)); out.push([from, to]); from = to; }
  return out;
}

/** Mono samples -> { fps, bands, table: Uint8 0..255, seconds }. A band is measured against its OWN loudest, so highs show beside a bass that is far
 *  stronger, and against a floor for the whole file, so silence stays still. A generator: it yields now and then so a page can keep moving. */
export function* readSound(x, rate) {
  const n = Math.max(1, Math.ceil((x.length / rate) * READ_FPS)), db = new Float32Array(n * BANDS), edges = bandEdges(rate), win = Float32Array.from({ length: SIZE }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / SIZE)), re = new Float64Array(SIZE), im = new Float64Array(SIZE);
  for (let f = 0; f < n; f++) {
    const at = Math.round((f / READ_FPS) * rate) - SIZE / 2;
    for (let i = 0; i < SIZE; i++) { const v = x[at + i]; re[i] = v === undefined ? 0 : v * win[i]; im[i] = 0; }
    fft(re, im);
    edges.forEach(([a, z], b) => { let p = 0; for (let k = a; k < z; k++) p = Math.max(p, re[k] ** 2 + im[k] ** 2); db[f * BANDS + b] = 10 * Math.log10(p / (SIZE * SIZE) + 1e-12); });
    if (f % 200 === 199) yield f / n;
  }
  const top = new Float32Array(BANDS).fill(-120);
  for (let i = 0; i < db.length; i++) top[i % BANDS] = Math.max(top[i % BANDS], db[i]);
  const all = Math.max(...top), table = new Uint8Array(db.length);
  for (let b = 0; b < BANDS; b++) {
    const hi = Math.max(top[b], all - 40);                  // a band with nothing in it never fills the screen with its own hiss
    let v = 0;
    for (let f = 0; f < n; f++) { const u = all < -90 ? 0 : clamp((db[f * BANDS + b] - (hi - 42)) / 42, 0, 1) ** 1.4; v = u > v ? u : v + (u - v) * 0.3; table[f * BANDS + b] = Math.round(v * 255); }      // up at once, down gently
  }
  return { fps: READ_FPS, table, seconds: x.length / rate };
}
export const readAll = (x, rate) => { const g = readSound(x, rate); let r = g.next(); while (!r.done) r = g.next(); return r.value; };

/** Every band at timeline moment `audible` (project.activeAt(t).audio): the strongest of the sounds playing, or of one clip. 0..1 each. */
export function bandsAt(source, audible, sounds) {
  const out = new Float32Array(BANDS);
  for (const a of audible || []) {
    if (source !== "mix" && a.clip.id !== source) continue;
    const s = sounds.get(a.clip.src)?.sound;
    if (!s) continue;
    const x = clamp(a.media * s.fps, 0, s.table.length / BANDS - 1), f = Math.floor(x), k = x - f, g = Math.min(1, a.gain ?? 1), next = Math.min(f + 1, s.table.length / BANDS - 1);
    for (let b = 0; b < BANDS; b++) out[b] = Math.max(out[b], ((s.table[f * BANDS + b] * (1 - k) + s.table[next * BANDS + b] * k) / 255) * g);
  }
  return out;
}

/** The sounds a project's visualizers need read. */
export function soundsFor(p) {
  const wave = p.clips.filter((c) => c.kind === "wave"), sound = p.clips.filter((c) => c.kind === "video" || c.kind === "audio");
  return [...new Set(wave.flatMap((w) => (w.wave.source === "mix" ? sound : sound.filter((c) => c.id === w.wave.source)).map((c) => c.src)).filter(Boolean))];
}

// ---- drawing and reading files, in the browser ----

export function drawWave(ctx, W, H, clip, at, v) {
  const { look, color2 } = clip.wave, side = Math.min(W, H), k = at.scale / 100, cx = W / 2 + (at.x / 100) * W, cy = H / 2 + (at.y / 100) * H, w = W * 0.84 * k, h = side * 0.42 * k, x0 = cx - w / 2;
  const paint = look === "ring" || look === "pulse" ? ctx.createLinearGradient(cx - h, cy - h, cx + h, cy + h) : ctx.createLinearGradient(x0, 0, x0 + w, 0);
  paint.addColorStop(0, clip.color); paint.addColorStop(1, color2);
  ctx.save(); ctx.fillStyle = paint; ctx.strokeStyle = paint; ctx.lineCap = "round"; ctx.lineJoin = "round";
  const low = (v[2] + v[4] + v[6] + v[8]) / 4;
  if (look === "bars" || look === "mirror") {
    const step = w / BANDS, bw = step * 0.62;
    for (let b = 0; b < BANDS; b++) { const y = Math.max(bw, v[b] * h), top = look === "bars" ? cy + h / 2 - y : cy - y / 2; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x0 + b * step + (step - bw) / 2, top, bw, y, bw / 2); else ctx.rect(x0 + b * step + (step - bw) / 2, top, bw, y); ctx.fill(); }
  } else if (look === "dots") {
    const step = w / 24, rows = 10, r = Math.min(step, h / rows) * 0.34;
    for (let c = 0; c < 24; c++) { const lit = Math.round(Math.max(v[c * 2], v[c * 2 + 1]) * rows); for (let y = 0; y < rows; y++) { ctx.globalAlpha = y < Math.max(1, lit) ? 1 : 0.12; ctx.beginPath(); ctx.arc(x0 + (c + 0.5) * step, cy + h / 2 - (y + 0.5) * (h / rows), r, 0, 7); ctx.fill(); } }
  } else if (look === "line") {
    ctx.lineWidth = side * 0.009 * k; ctx.beginPath();
    const pt = (b) => [x0 + (b / (BANDS - 1)) * w, cy - (b % 2 ? -1 : 1) * v[b] * h * 0.5];
    ctx.moveTo(...pt(0)); for (let b = 1; b < BANDS - 1; b++) { const [x, y] = pt(b), [x2, y2] = pt(b + 1); ctx.quadraticCurveTo(x, y, (x + x2) / 2, (y + y2) / 2); } ctx.stroke();
  } else if (look === "ring") {
    const r = h * (0.62 + 0.06 * low); ctx.lineWidth = side * 0.008 * k;
    for (let i = 0; i < BANDS * 2; i++) { const b = i < BANDS ? i : 2 * BANDS - 1 - i, a = (i / (BANDS * 2)) * 2 * Math.PI + Math.PI / 2, z = r + side * 0.006 * k + v[b] * h * 0.42; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.lineTo(cx + Math.cos(a) * z, cy + Math.sin(a) * z); ctx.stroke(); }
  } else {
    const all = v.reduce((m, x) => m + x, 0) / BANDS;
    [[1.15, 0.14, low], [0.85, 0.28, all], [0.5, 0.95, (low + all) / 2]].forEach(([r, a, u]) => { ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(cx, cy, h * r * (0.45 + 0.55 * u), 0, 7); ctx.fill(); });
  }
  ctx.restore();
}

export const sounds = new Map();        // src -> { state: "loading"|"ready"|"error", sound?, error? }
const waiting = new Set();
export const onSounds = (f) => { waiting.add(f); return () => waiting.delete(f); };
export function loadSound(src) {
  if (!src || sounds.has(src)) return;
  const say = (x) => { sounds.set(src, x); waiting.forEach((f) => f()); };
  say({ state: "loading" });
  (async () => {
    const AC = window.OfflineAudioContext || window.webkitOfflineAudioContext, audio = await new AC(1, 1, 32000).decodeAudioData(await (await fetch(src)).arrayBuffer());
    if (audio.duration > MAX_READ_SECONDS) throw new Error(`The visualizer reads up to ${MAX_READ_SECONDS / 60} minutes of a sound.`);
    const mono = new Float32Array(audio.length);
    for (let c = 0; c < audio.numberOfChannels; c++) { const d = audio.getChannelData(c); for (let i = 0; i < d.length; i++) mono[i] += d[i] / audio.numberOfChannels; }
    const g = readSound(mono, audio.sampleRate); let r = g.next();
    while (!r.done) { await new Promise((ok) => setTimeout(ok, 0)); r = g.next(); }
    say({ state: "ready", sound: r.value });
  })().catch((e) => say({ state: "error", error: /reads up to/.test(e?.message) ? e.message : "This file's sound couldn't be read, so the visualizer can't follow it." }));
}
