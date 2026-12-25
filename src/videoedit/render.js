// VideoZ's engine: draws a project onto a canvas — a still at any time while
// you scrub, playback with sound, and an EXPORT that records that playback into
// a file. Everything happens on the member's device; nothing is uploaded until
// they press Save.
//
// Preview and export are the SAME loop with the recorder on or off, so a member
// never approves one thing and gets another. The clock is the AudioContext's
// (it does not drift with the screen's frame rate) and every frame asks
// project.activeAt what to draw and play — the schedule lives there.
//
// Export runs at playback speed. A canvas recording captures what is drawn as
// it is drawn, which is the honest cost of doing this with no server: a
// three-minute video takes three minutes, and the tab has to stay on screen (a
// browser stops drawing a hidden tab). The screen says both before Export.
import { adjustPixels, cssFilter, fitRect, lookOf, placeRect, warmthTint, zoomAt } from "./look.js";
import { ASPECTS, FPS, activeAt, extFor, lengthOf, pickRecordType } from "./project.js";
import { mouthFor, voices } from "./lipsync.js";
import { chromaProblem, keyPixels } from "./chroma.js";
import { drawCaption } from "./captions.js";
import { bandsAt, drawWave, sounds } from "./wave.js";

export const canFilter = () =>
  typeof CanvasRenderingContext2D !== "undefined" && "filter" in CanvasRenderingContext2D.prototype;

export const canRecord = () =>
  typeof MediaRecorder !== "undefined" && typeof HTMLCanvasElement !== "undefined"
  && typeof HTMLCanvasElement.prototype.captureStream === "function";

export const recordType = () =>
  (typeof MediaRecorder === "undefined" ? "" : pickRecordType((t) => MediaRecorder.isTypeSupported(t)));

// Some browsers (Safari) stop decoding a video that is not in the document, so
// media sits in an invisible corner of it.
let stage = null;
function stageEl() {
  if (stage && document.body.contains(stage)) return stage;
  stage = document.createElement("div");
  stage.setAttribute("aria-hidden", "true");
  Object.assign(stage.style, { position: "fixed", left: "0", top: "0", width: "2px", height: "2px", opacity: "0", pointerEvents: "none", overflow: "hidden" });
  document.body.appendChild(stage);
  return stage;
}

const once = (el, ok, ms = 20000) => new Promise((resolve, reject) => {
  const t = setTimeout(() => { done(); reject(new Error("The file took too long to open.")); }, ms);
  const yes = () => { done(); resolve(); };
  const no = () => { done(); reject(new Error("This browser couldn't open that file.")); };
  const done = () => { clearTimeout(t); el.removeEventListener(ok, yes); el.removeEventListener("error", no); };
  el.addEventListener(ok, yes);
  el.addEventListener("error", no);
});

/** Length and size of a file, read by opening it. */
export async function probeMedia(src, kind) {
  if (kind === "image") {
    const img = new Image();
    img.src = src;
    await img.decode().catch(() => { throw new Error("This browser couldn't open that photo."); });
    return { width: img.naturalWidth, height: img.naturalHeight, duration: 0 };
  }
  const v = document.createElement(kind === "audio" ? "audio" : "video");
  v.preload = "metadata";
  v.muted = true;
  v.src = src;
  await once(v, "loadedmetadata");
  let d = v.duration;
  // A recorded WebM can report Infinity until it is read to the end.
  if (!Number.isFinite(d)) {
    v.currentTime = 1e9;
    await once(v, "seeked").catch(() => {});
    d = v.duration;
  }
  const out = { width: v.videoWidth || 0, height: v.videoHeight || 0, duration: Number.isFinite(d) ? d : 0 };
  v.removeAttribute("src"); v.load();
  return out;
}

/**
 * One frame of a video file, as a picture: the CLIP's own pixels at `time` seconds into the file, not the composed preview,
 * so a title or another track is never baked into a freeze. Returns a blob address the project can hold, and its size
 * (capped at 1920 on the long side). The clip's filter and look are applied again when the still is drawn, so they are not in it.
 */
export async function grabFrame(src, time) {
  const v = document.createElement("video");
  v.preload = "auto"; v.muted = true; v.playsInline = true; v.src = src;
  try {
    await once(v, "loadedmetadata");
    const at = Math.max(0, Math.min(time, (Number.isFinite(v.duration) ? v.duration : time) - 0.04));
    v.currentTime = at;
    await once(v, "seeked");
    if (!v.videoWidth || !v.videoHeight) throw new Error("This clip has no picture to hold.");
    const k = Math.min(1, 1920 / Math.max(v.videoWidth, v.videoHeight));
    const w = Math.round(v.videoWidth * k), h = Math.round(v.videoHeight * k);
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    c.getContext("2d").drawImage(v, 0, 0, w, h);
    const blob = await new Promise((res) => c.toBlob(res, "image/png"));
    if (!blob) throw new Error("This browser couldn't copy that frame out.");
    return { src: URL.createObjectURL(blob), width: w, height: h };
  } finally { v.removeAttribute("src"); v.load(); }
}

/** A file we host, fetched into this tab so a canvas may draw it and record it. */
export async function fetchAsLocal(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(r.status === 404 || r.status === 410 ? "That file isn't on the server any more." : `Couldn't fetch it (${r.status}).`);
  const blob = await r.blob();
  return { src: URL.createObjectURL(blob), type: blob.type, size: blob.size };
}

/** The incoming layer, part-way (k from 0 to 1) through its transition, over what is already drawn. */
export function drawTransition(ctx, lc, { style, k }, W, H) {
  ctx.save();
  if (style === "wipe") { ctx.beginPath(); ctx.rect(0, 0, W * k, H); ctx.clip(); ctx.drawImage(lc, 0, 0); }
  else if (style === "wipeup") { ctx.beginPath(); ctx.rect(0, H * (1 - k), W, H * k); ctx.clip(); ctx.drawImage(lc, 0, 0); }
  else if (style === "slide") ctx.drawImage(lc, W * (1 - k), 0);
  else if (style === "zoom") {
    const z = 0.4 + 0.6 * k;
    ctx.globalAlpha *= k;
    ctx.drawImage(lc, (W * (1 - z)) / 2, (H * (1 - z)) / 2, W * z, H * z);
  } else if (style === "circle") {
    ctx.beginPath(); ctx.arc(W / 2, H / 2, (Math.hypot(W, H) / 2) * k, 0, Math.PI * 2); ctx.clip(); ctx.drawImage(lc, 0, 0);
  } else if (style === "dipblack" || style === "dipwhite") {
    // The outgoing fades to a colour, then the incoming rises out of it.
    if (k >= 0.5) ctx.drawImage(lc, 0, 0);
    ctx.globalAlpha = 1 - Math.abs(2 * k - 1);
    ctx.fillStyle = style === "dipblack" ? "#000" : "#fff";
    ctx.fillRect(0, 0, W, H);
  } else ctx.drawImage(lc, 0, 0);
  ctx.restore();
}

function vignette(ctx, r, amount) {
  if (!amount) return;
  const g = ctx.createRadialGradient(r.x + r.w / 2, r.y + r.h / 2, Math.min(r.w, r.h) * 0.35, r.x + r.w / 2, r.y + r.h / 2, Math.hypot(r.w, r.h) / 2);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, `rgba(0,0,0,${((amount / 100) * 0.85).toFixed(3)})`);
  ctx.fillStyle = g;
  ctx.fillRect(r.x, r.y, r.w, r.h);
}

function caption(ctx, W, H, c) {
  if (!c.text) return;
  const size = Math.round(Math.min(W, H) * (c.kind === "text" ? 0.09 : 0.07) * (c.kind === "text" ? c.scale / 100 : 1));
  ctx.font = `800 ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  // Wrap to 90% of the frame so a long line never runs off the edge.
  const lines = [];
  let cur = "";
  for (const w of c.text.split(/\s+/)) {
    const next = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(next).width > W * 0.9 && cur) { lines.push(cur); cur = w; } else cur = next;
  }
  if (cur) lines.push(cur);
  const lh = size * 1.2, block = lh * lines.length;
  let y0 = c.textAt === "top" ? H * 0.08 + lh / 2 : c.textAt === "middle" ? H / 2 - block / 2 + lh / 2 : H * 0.92 - block + lh / 2;
  const dx = c.kind === "text" ? (c.x / 100) * W : 0;
  if (c.kind === "text") y0 += (c.y / 100) * H;
  ctx.shadowColor = "rgba(0,0,0,0.85)";
  ctx.shadowBlur = size * 0.4;
  ctx.fillStyle = c.color || "#fff";
  lines.forEach((l, i) => ctx.fillText(l, W / 2 + dx, y0 + i * lh));
  ctx.shadowBlur = 0;
}

/**
 * Move the mouth inside a photo already drawn at `r`. The box marks the closed
 * lips; the lower lip and jaw are redrawn lower by how open the mouth is, the
 * upper lip lifts a little, the gap between them is the inside of a mouth, and
 * the patch is feathered back into the untouched photo so there is no seam.
 */
const mouthCanvas = typeof document !== "undefined" ? document.createElement("canvas") : null;
function drawMouth(lx, img, r, box, m, filter) {
  if (!mouthCanvas || m.open < 0.02) return;
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;   // a photo, or its green-screened copy
  if (!(iw > 0 && ih > 0)) return;
  const k = r.w / iw;                                  // photo px -> frame px
  const bw = box.w * r.w, bh = box.h * r.h;
  // The patch: the lips, some cheek either side, and the chin below.
  const R = { x: r.x + (box.x - box.w * 0.35) * r.w, y: r.y + (box.y - box.h * 0.6) * r.h, w: bw * 1.7, h: bh * 3.4 };
  const src = { x: (R.x - r.x) / k, y: (R.y - r.y) / k, w: R.w / k, h: R.h / k };
  const W = Math.max(2, Math.ceil(R.w)), H = Math.max(2, Math.ceil(R.h));
  mouthCanvas.width = W; mouthCanvas.height = H;
  const mx = mouthCanvas.getContext("2d");
  const mid = (r.y + (box.y + box.h / 2) * r.h) - R.y;  // where the lips meet, in the patch
  // A jaw opens in proportion to the mouth's WIDTH (about a third of it at most),
  // which stays right however loosely the box is drawn around the lips.
  const drop = m.open * Math.min(bw * 0.3, bh * 2.5);
  const lift = drop * 0.12;
  const piece = (sy0, sy1, dy0, dy1) => {
    const a = src.y + sy0 / k, b = src.y + sy1 / k;
    if (b - a <= 0 || dy1 - dy0 <= 0) return;
    mx.drawImage(img, src.x, a, src.w, b - a, 0, dy0, W, dy1 - dy0);
  };
  piece(0, H, 0, H);                                     // the face as it is
  const cx = W / 2, rx = (bw / 2) * 0.72 * (1 + 0.14 * m.wide);
  const g = mx.createRadialGradient(cx, mid + drop / 2, 0, cx, mid + drop / 2, Math.max(rx, 1));
  g.addColorStop(0, "#120406"); g.addColorStop(1, "#3a1216");
  mx.fillStyle = g;
  mx.beginPath();
  mx.ellipse(cx, mid + drop / 2 - lift / 2, rx, Math.max(0.5, (drop + lift) / 2 + 1), 0, 0, Math.PI * 2);
  mx.fill();
  piece(0, mid, 0, mid - lift);                          // upper lip, lifted
  piece(mid, H, mid + drop, H);                          // lower lip and jaw, dropped
  // Feather: keep the middle, fade to nothing at the patch's edge.
  mx.globalCompositeOperation = "destination-in";
  const f = mx.createRadialGradient(cx, mid, Math.min(W, H) * 0.2, cx, mid, Math.max(W, H) * 0.55);
  f.addColorStop(0, "rgba(0,0,0,1)"); f.addColorStop(1, "rgba(0,0,0,0)");
  mx.save(); mx.translate(cx, mid); mx.scale(1, H / W); mx.translate(-cx, -mid);
  mx.fillStyle = f; mx.fillRect(-W, -H * 2, W * 3, H * 5);
  mx.restore();
  mx.globalCompositeOperation = "source-over";
  lx.save();
  lx.beginPath(); lx.rect(r.x, r.y, r.w, r.h); lx.clip();
  if (filter) lx.filter = filter;
  lx.drawImage(mouthCanvas, R.x, R.y, R.w, R.h);
  lx.restore();
}

// Green screen: the clip's own pixels at a working size, with the colour taken out. One scratch canvas is enough because
// each layer is drawn onto its own canvas before the next one is keyed.
const KEY_SIDE = 1280;
let keyCanvas = null;
function keyed(el, iw, ih, chroma, big) {
  const k = Math.min(1, (KEY_SIDE * big) / Math.max(iw, ih));
  const w = Math.max(1, Math.round(iw * k)), h = Math.max(1, Math.round(ih * k));
  keyCanvas = keyCanvas || document.createElement("canvas");
  if (keyCanvas.width !== w || keyCanvas.height !== h) { keyCanvas.width = w; keyCanvas.height = h; }
  const kx = keyCanvas.getContext("2d", { willReadFrequently: true });
  kx.clearRect(0, 0, w, h);
  kx.drawImage(el, 0, 0, w, h);
  const img = kx.getImageData(0, 0, w, h);
  keyPixels(img.data, chroma);
  kx.putImageData(img, 0, 0);
  return {
    canvas: keyCanvas,
    /** The same picture with the hole filled back in, for laying tints over; `cut()` puts the hole back. */
    solid() {
      const full = new ImageData(new Uint8ClampedArray(img.data), w, h);
      for (let i = 3; i < full.data.length; i += 4) full.data[i] = 255;
      kx.putImageData(full, 0, 0);
    },
    cut() { kx.putImageData(img, 0, 0); },
  };
}

/** A picture's pixels at a small size, for picking a colour out of it. */
export async function smallPixels(src, side = 480) {
  const img = new Image();
  img.src = src;
  await img.decode().catch(() => { throw new Error("This browser couldn't open that picture."); });
  const k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const x = c.getContext("2d");
  x.drawImage(img, 0, 0, w, h);
  return { data: x.getImageData(0, 0, w, h).data, w, h };
}

/**
 * One engine per editor. `setProject` keeps a media element per clip (a clip,
 * not a file: the same file used twice can play twice at once).
 */
export function createEngine(canvas) {
  const AC = window.AudioContext || window.webkitAudioContext;
  const ac = new AC();
  const monitor = ac.createGain();
  monitor.connect(ac.destination);
  let dest = ac.createMediaStreamDestination();
  const items = new Map();          // clip id -> { src, el, gain, ready }
  const pool = [];
  const filterOK = canFilter();
  let project = null;
  let W = 1280, H = 720;
  let playing = null;               // { stop(keep) }
  let lipAllowed = false;           // lip-sync is StatZ's (or the sample's); the screen says so

  function item(c) {
    let it = items.get(c.id);
    if (it && it.src === c.src) return it;
    if (it) drop(c.id);
    if (c.kind === "text" || c.kind === "wave" || !c.src) { it = { src: c.src, el: null, ready: Promise.resolve() }; items.set(c.id, it); return it; }
    if (c.kind === "image") {
      const img = new Image();
      img.src = c.src;
      it = { src: c.src, el: img, ready: img.decode().catch(() => {}) };
    } else {
      const el = document.createElement(c.kind === "audio" ? "audio" : "video");
      el.playsInline = true;
      el.preload = "auto";
      el.src = c.src;
      stageEl().appendChild(el);
      const gain = ac.createGain();
      gain.gain.value = 0;
      ac.createMediaElementSource(el).connect(gain);
      gain.connect(monitor);
      gain.connect(dest);
      it = { src: c.src, el, gain, ready: once(el, "loadeddata").catch(() => {}) };
    }
    items.set(c.id, it);
    return it;
  }
  function drop(id) {
    const it = items.get(id);
    if (!it) return;
    if (it.el instanceof HTMLMediaElement) { it.el.pause(); it.el.removeAttribute("src"); it.el.load(); it.el.remove(); }
    try { it.gain?.disconnect(); } catch { /* already gone */ }
    items.delete(id);
  }

  function setProject(p) {
    project = p;
    ({ w: W, h: H } = ASPECTS[p.aspect] || ASPECTS["16:9"]);
    // An export at 2× (Premium) renders the same project on a canvas twice the size.
    const k = p.exportScale === 2 ? 2 : 1;
    W *= k; H *= k;
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const keep = new Set(p.clips.map((c) => c.id));
    [...items.keys()].forEach((id) => { if (!keep.has(id)) drop(id); });
    p.clips.forEach(item);
  }

  function layerCanvas(i) {
    while (pool.length <= i) pool.push(document.createElement("canvas"));
    const lc = pool[i];
    if (lc.width !== W || lc.height !== H) { lc.width = W; lc.height = H; }
    return lc;
  }

  function draw(state) {
    const ctx = canvas.getContext("2d");
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);
    state.video.forEach((L, i) => {
      const c = L.clip;
      const lc = layerCanvas(i);
      const lx = lc.getContext("2d", { willReadFrequently: !filterOK });
      lx.clearRect(0, 0, W, H);
      if (c.kind === "wave") drawWave(lx, W, H, c, L.anim || c, bandsAt(c.wave.source, state.audio, sounds));
      else if (c.kind !== "text") {
        const el = items.get(c.id)?.el;
        if (!el) return;
        const iw = el.videoWidth || el.naturalWidth, ih = el.videoHeight || el.naturalHeight;
        // A crop takes its edges off first; what is left is fitted, placed and coloured as if it were the whole picture.
        const cr = c.crop || { l: 0, r: 0, t: 0, b: 0 }, fw = 1 - (cr.l + cr.r) / 100, fh = 1 - (cr.t + cr.b) / 100;
        const show = (p, x) => { const pw = p.videoWidth || p.naturalWidth || p.width, ph = p.videoHeight || p.naturalHeight || p.height; if (c.crop) lx.drawImage(p, (pw * cr.l) / 100, (ph * cr.t) / 100, pw * fw, ph * fh, x.x, x.y, x.w, x.h); else lx.drawImage(p, x.x, x.y, x.w, x.h); };
        const r = placeRect(fitRect(iw * fw, ih * fh, W, H, project.fit, zoomAt(c.motion, L.into, c.seconds)), L.anim || c, W, H);
        const look = lookOf(c);
        const tint = warmthTint(look.warmth);
        let pic = el, cut = null;
        if (c.chroma && !chromaProblem(c.chroma) && iw > 0 && ih > 0) {
          try { cut = keyed(el, iw, ih, c.chroma, project.exportScale === 2 ? 2 : 1); pic = cut.canvas; } catch { cut = null; }
        }
        // A tint or a vignette is painted over the whole picture, so on a green-screened clip it would colour the hole.
        // There the picture is drawn whole, tinted, and the hole is cut last.
        const cutLast = cut && (tint || look.vignette);
        if (cutLast) cut.solid();
        if (filterOK) lx.filter = cssFilter(look);
        try { show(pic, r); } catch { /* a frame not decoded yet draws as nothing */ }
        lx.filter = "none";
        if (lipAllowed && c.kind === "image" && c.lip?.on) {
          const whole = { w: r.w / fw, h: r.h / fh }; whole.x = r.x - (whole.w * cr.l) / 100; whole.y = r.y - (whole.h * cr.t) / 100;
          lx.save(); lx.beginPath(); lx.rect(r.x, r.y, r.w, r.h); lx.clip();
          drawMouth(lx, pic, whole, c.lip.box, mouthFor(c.lip.source, state.audio, voices), filterOK ? cssFilter(look) : "");
          lx.restore();
        }
        if (!filterOK) {
          const img = lx.getImageData(0, 0, W, H);
          adjustPixels(img.data, look);
          lx.putImageData(img, 0, 0);
        }
        // Warmth and vignette stay inside the picture, so a picture-in-picture
        // does not tint the clip beneath it.
        lx.save();
        lx.beginPath(); lx.rect(r.x, r.y, r.w, r.h); lx.clip();
        if (tint) { lx.globalCompositeOperation = "soft-light"; lx.fillStyle = tint; lx.fillRect(r.x, r.y, r.w, r.h); lx.globalCompositeOperation = "source-over"; lx.globalAlpha = 0.35; lx.fillRect(r.x, r.y, r.w, r.h); lx.globalAlpha = 1; }
        vignette(lx, r, look.vignette);
        lx.restore();
        if (cutLast) {
          cut.cut();
          lx.globalCompositeOperation = "destination-in";
          if (filterOK && look.blur) lx.filter = `blur(${look.blur}px)`;
          show(cut.canvas, r);
          lx.filter = "none";
          lx.globalCompositeOperation = "source-over";
        }
      }
      caption(lx, W, H, L.anim ? { ...c, ...L.anim } : c);
      ctx.globalAlpha = L.alpha * state.master;
      if (L.trans) drawTransition(ctx, lc, L.trans, W, H);
      else ctx.drawImage(lc, 0, 0);
      ctx.globalAlpha = 1;
    });
    // Captions sit over everything, fades included, so they go dark with the picture.
    if (state.caption) {
      ctx.globalAlpha = state.master;
      drawCaption(ctx, W, H, project.captions, state.caption.text);
      ctx.globalAlpha = 1;
    }
  }

  const seekTo = (el, t) => new Promise((resolve) => {
    if (Math.abs(el.currentTime - t) < 1 / 60) { resolve(); return; }
    const done = () => { clearTimeout(timer); el.removeEventListener("seeked", done); resolve(); };
    const timer = setTimeout(done, 1500);
    el.addEventListener("seeked", done);
    el.currentTime = t;
  });

  /** The frame at `t`, for scrubbing and for the paused playhead. */
  let drawSeq = 0;
  async function drawAt(t) {
    if (!project || playing) return;
    // A scrub fires many of these; a slow seek must never paint over a newer frame.
    const mine = ++drawSeq;
    const st = activeAt(project, t);
    items.forEach((it) => { if (it.el instanceof HTMLMediaElement) it.el.pause(); });
    await Promise.all(st.video.map(async (L) => {
      const it = items.get(L.clip.id);
      if (!it) return;
      await it.ready;
      if (it.el instanceof HTMLVideoElement) await seekTo(it.el, Math.min(L.media, (it.el.duration || L.media) - 0.01));
    }));
    if (!playing && mine === drawSeq) draw(st);
  }

  /**
   * Play from `from` to the end (or until stopped). With `record`, resolve to
   * { blob, type, ext, hiddenSeconds }; otherwise to null. `onTick(t, total)`
   * moves the playhead.
   */
  async function play({ from = 0, record = false, onTick } = {}) {
    if (!project || playing) return null;
    await Promise.all([...items.values()].map((it) => it.ready));
    await ac.resume();
    const total = lengthOf(project);
    let rec = null;
    const chunks = [];
    const type = record ? recordType() : "";
    if (record) {
      // A fresh destination each export, so the file carries exactly this run's sound.
      dest = ac.createMediaStreamDestination();
      items.forEach((it) => it.gain?.connect(dest));
      const stream = canvas.captureStream(FPS);
      dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
      rec = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), videoBitsPerSecond: 6_000_000, audioBitsPerSecond: 160_000 });
      rec.ondataavailable = (e) => { if (e.data?.size) chunks.push(e.data); };
      rec.start(1000);
    }
    const t0 = ac.currentTime - from;
    let hiddenSeconds = 0;
    let lastWall = performance.now();
    const running = new Set();

    return new Promise((resolve, reject) => {
      let stopped = false;
      const finish = (keep) => {
        if (stopped) return;
        stopped = true;
        playing = null;
        items.forEach((it) => { if (it.el instanceof HTMLMediaElement) it.el.pause(); if (it.gain) it.gain.gain.value = 0; });
        if (!rec) { resolve(null); return; }
        rec.onstop = () => {
          if (!keep) { resolve(null); return; }
          const blob = new Blob(chunks, { type: (type || chunks[0]?.type || "video/webm").split(";")[0] });
          resolve({ blob, type: blob.type, ext: extFor(blob.type), hiddenSeconds: Math.round(hiddenSeconds) });
        };
        try { rec.requestData(); } catch { /* already flushing */ }
        rec.stop();
      };
      playing = { stop: finish };

      const frame = () => {
        if (stopped) return;
        try {
          const now = performance.now();
          if (document.hidden) hiddenSeconds += (now - lastWall) / 1000;
          lastWall = now;
          const t = ac.currentTime - t0;
          if (t >= total) { onTick?.(total, total); finish(true); return; }
          const st = activeAt(project, t);
          const live = new Map();
          st.audio.forEach((a) => live.set(a.clip.id, a));
          st.video.forEach((L) => { if (!live.has(L.clip.id)) live.set(L.clip.id, L); });
          items.forEach((it, id) => {
            if (!(it.el instanceof HTMLMediaElement)) return;
            const a = live.get(id);
            if (!a) {
              if (running.has(id)) { it.el.pause(); running.delete(id); }
              if (it.gain) it.gain.gain.value = 0;
              return;
            }
            const c = a.clip;
            // Started late, or drifted: put the file back where the timeline says.
            if (!running.has(id) || Math.abs(it.el.currentTime - a.media) > 0.25) it.el.currentTime = a.media;
            if (!running.has(id)) { it.el.playbackRate = c.speed; it.el.play().catch(() => {}); running.add(id); }
            if (it.gain) it.gain.gain.value = (a.gain ?? 0) * st.master;
          });
          draw(st);
          onTick?.(t, total);
        } catch (e) { finish(false); reject(e); return; }
        if (document.hidden) setTimeout(frame, 1000 / FPS); else requestAnimationFrame(frame);
      };
      frame();
    });
  }

  const stop = (keep = false) => playing?.stop(keep);
  const isPlaying = () => !!playing;
  function destroy() {
    stop(false);
    [...items.keys()].forEach(drop);
    ac.close().catch(() => {});
  }
  return {
    setProject, drawAt, play, stop, isPlaying, destroy,
    setMonitor: (on) => { monitor.gain.value = on ? 1 : 0; },
    context: () => ac,
    setLipAllowed: (on) => { lipAllowed = !!on; },
  };
}
