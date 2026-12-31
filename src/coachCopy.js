// The small copy of a take the coach is sent, made on the member's own device.
//
// A phone video is mostly pixels the coach never uses, and it used to go up whole: every dance, scene and mime waited on it. The copy is a
// smaller picture at fewer frames a second with the sound left alone, aimed under the size the server can pass straight on. A sound file
// becomes stereo Opus, which is smaller AND keeps more than the 16 kHz mono WAV it replaces (uploadCompress.js, still the way out for a
// browser that cannot write Opus).
//
// It is a copy for SCORING. The original is never touched, is what gets kept, and is what is sent when anything here fails:
// `makeCoachCopy` never throws. Nothing is sent anywhere from here.
//
// The top half is pure and runs under plain node.
import { compressForCoach, planCompression } from "./uploadCompress.js";

export const MB = 1024 * 1024;
export const SHORT_SIDE = 540;         // the coach watches at a low resolution (vocalcoach.py), so this is more than it uses
export const FPS = 15;                 // it looks at up to 4 pictures a second
export const AUDIO_BPS = 128_000;
const AIM_BYTES = 12 * MB;             // under the 14MB the server passes on in one trip, with room for the encoder missing its target
const MAX_VIDEO_BPS = 800_000, MIN_VIDEO_BPS = 350_000;
const SMALL_VIDEO = 4 * MB, SMALL_AUDIO = 3 * MB;
const WORTH = 0.7;                     // a copy over 70% of the original isn't worth the wait
const SLOW_LINK_BPS = 5_000_000;       // an ordinary phone's upload, to weigh waiting for the copy against sending the original

/** The picture's size and bits a second. Never larger than it was; encoders want even sides. */
export function coachVideo(w, h, seconds, fps = 30) {
  const k = Math.min(1, SHORT_SIDE / Math.max(1, Math.min(w, h)));
  const even = (n) => Math.max(2, Math.round((n * k) / 2) * 2);
  const fits = (AIM_BYTES * 8) / Math.max(1, seconds) - AUDIO_BPS;
  return { width: even(w), height: even(h), frameRate: Math.min(FPS, fps > 0 ? fps : FPS),
    bitrate: Math.round(Math.max(MIN_VIDEO_BPS, Math.min(MAX_VIDEO_BPS, fits))) };
}

export const estimate = (seconds, bps) => Math.round((seconds * bps) / 8);
export const isWorth = (before, after) => after > 0 && after < before * WORTH;

/** Is it worth trying, from the file alone? "" or why not. */
export function skipReason(file, isVideo) {
  if (!file?.size) return "empty";
  const type = String(file.type || "").split(";")[0].toLowerCase();
  if (isVideo) return file.size < SMALL_VIDEO ? "small" : "";
  if (file.size < SMALL_AUDIO) return "small";
  return /webm|ogg|opus/.test(type) ? "already_small" : "";
}

/** Send was pressed and the copy isn't done. Wait for it only while that beats uploading the original. `elapsed` is since it was asked
 *  for; `running` is since the work was `from` done, its first real step, because loading the tools says nothing about how fast it goes. */
export function keepWaiting({ elapsed, running, from = 0, done, savedBytes }) {
  if (!(done > from) || running < 2) return elapsed < 15;
  const left = (running / (done - from)) * (1 - done);
  return left <= Math.max(6, (savedBytes * 8) / SLOW_LINK_BPS);
}

/** Two limits: `cap` is on what is SENT to the coach, `pick` is the plan's own size for one file. Over the first is fine when a smaller
 *  copy will be made; over the second never is. */
export const sizeVerdict = (size, cap, willCopy, pick = 0) => {
  if (!cap || size <= cap) return "ok";
  return willCopy && !(pick && size > pick) ? "needs_copy" : "too_big";
};

/** 10240 -> "10GB": a plan's file size, as its own page writes it. */
export const planSize = (mb) => (mb >= 1024 ? `${Math.round((mb / 1024) * 10) / 10}GB` : `${mb}MB`);

const text = (n) => (n < MB ? `${Math.max(1, Math.round(n / 1024))}KB` : `${(n / MB).toFixed(1)}MB`);
export const readyLine = (before, after) => `${text(before)} → ${text(after)} copy for the coach`;

// ---- browser half ----

const clock = () => performance.now() / 1000;

async function convert(file, isVideo, onProgress, signal) {
  if (typeof (isVideo ? VideoEncoder : AudioEncoder) === "undefined") return null;
  const m = await import("mediabunny");
  const input = new m.Input({ source: new m.BlobSource(file), formats: m.ALL_FORMATS });
  try {
    const sound = await input.getPrimaryAudioTrack();
    const seconds = await input.computeDuration();
    if (!(seconds > 0) || signal?.aborted) return null;
    const target = new m.BufferTarget();
    let format, video, audio, type, ext;
    if (isVideo) {
      const v = await input.getPrimaryVideoTrack();
      if (!v || !(await v.canDecode())) return null;
      const t = coachVideo(v.displayWidth, v.displayHeight, seconds, (await v.computePacketStats(60)).averagePacketRate);
      if (!isWorth(file.size, estimate(seconds, t.bitrate + AUDIO_BPS))) return null;
      const size = { width: t.width, height: t.height, bitrate: t.bitrate };
      // The sound is carried over as it was wherever the box allows, so the coach hears what was recorded.
      const opus = sound?.codec === "opus" || sound?.codec === "vorbis";
      const mp4 = !opus && await m.canEncodeVideo("avc", size)
        && (!sound || ["aac", "mp3"].includes(sound.codec) || await m.canEncodeAudio("aac"));
      const codec = mp4 ? "avc" : await m.getFirstEncodableVideoCodec(["vp8", "vp9"], size);
      if (!codec) return null;
      format = mp4 ? new m.Mp4OutputFormat({ fastStart: "in-memory" }) : new m.WebMOutputFormat();
      type = mp4 ? "video/mp4" : "video/webm"; ext = mp4 ? "mp4" : "webm";
      video = { codec, width: t.width, height: t.height, fit: "contain", frameRate: t.frameRate, bitrate: t.bitrate, forceTranscode: true };
    } else {
      if (!sound || !(await sound.canDecode()) || !isWorth(file.size, estimate(seconds, AUDIO_BPS))) return null;
      if (!(await m.canEncodeAudio("opus", { numberOfChannels: 2, sampleRate: 48000, bitrate: AUDIO_BPS }))) return null;
      format = new m.OggOutputFormat(); type = "audio/ogg"; ext = "ogg";
      video = { discard: true };
      audio = { codec: "opus", bitrate: AUDIO_BPS, sampleRate: 48000, forceTranscode: true,
        numberOfChannels: Math.min(2, sound.numberOfChannels || 2) };
    }
    const conv = await m.Conversion.init({ input, output: new m.Output({ target, format }), tracks: "primary",
      video, ...(audio ? { audio } : {}), showWarnings: false });
    // A copy that lost its sound isn't the take they made.
    if (!conv.isValid || (conv.discardedTracks || []).some((d) => d.track?.type === "audio" && d.reason !== "discarded_by_user")) return null;
    conv.onProgress = onProgress;
    const stop = () => conv.cancel();
    if (signal?.aborted) return null;
    signal?.addEventListener("abort", stop, { once: true });
    try { await conv.execute(); } finally { signal?.removeEventListener("abort", stop); }
    const base = String(file.name || "take").replace(/\.[^.]+$/, "") || "take";
    return new File([target.buffer], `${base}-coach.${ext}`, { type });
  } finally { input.dispose?.(); }
}

/** ALWAYS resolves: { file, compressed, method, originalBytes, newBytes }. `file` is the original unless a really smaller copy was made.
 *  method "wav" is the thin mono fallback, which is no use for rating a mix. */
export async function makeCoachCopy(file, { isVideo = false, onProgress, signal } = {}) {
  const keep = { file, compressed: false, method: null, originalBytes: file?.size || 0, newBytes: file?.size || 0 };
  const made = (f, method) => ({ file: f, compressed: true, method, originalBytes: file.size, newBytes: f.size });
  if (skipReason(file, isVideo)) return keep;
  try {
    const out = await convert(file, isVideo, onProgress, signal);
    if (signal?.aborted) return keep;
    if (out && isWorth(file.size, out.size)) return made(out, "codec");
  } catch { /* a file this browser can't read: the older way, or the original */ }
  if (isVideo || signal?.aborted || planCompression(file).action === "skip") return keep;
  const old = await compressForCoach(file, { onProgress });
  return old.compressed && !signal?.aborted ? made(old.file, "wav") : keep;
}

/** Start the copy now, before Send. `state.done` is 0..1; `finish()` waits only as long as waiting is the quicker way. */
export function startCoachCopy(file, { isVideo, onChange } = {}) {
  const stop = new AbortController(), t0 = clock();
  const state = { file, done: 0, result: null };
  let first = 0, from = 0;
  const copy = makeCoachCopy(file, { isVideo, signal: stop.signal, onProgress: (p) => { if (!first && p > 0.01) { first = clock(); from = p; } state.done = p; onChange?.(state); } })
    .then((r) => { state.result = r; if (!stop.signal.aborted) onChange?.(state); return r; });
  return {
    state,
    stop: () => stop.abort(),
    // `must`: the original is too big to send at all, so there is nothing quicker to fall back to.
    finish: (onProgress, must = false) => new Promise((resolve) => {
      let over = false;
      const end = (r) => { if (!over) { over = true; clearInterval(timer); resolve(r); } };
      const timer = setInterval(() => {
        onProgress?.(state.done);
        if (must || keepWaiting({ elapsed: clock() - t0, running: first ? clock() - first : 0, from, done: state.done, savedBytes: file.size })) return;
        stop.abort();
        end({ file, compressed: false, method: null, originalBytes: file.size, newBytes: file.size });
      }, 300);
      copy.then(end);
    }),
  };
}
