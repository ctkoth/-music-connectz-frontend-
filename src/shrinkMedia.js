// The work behind shrink.js: redraw a picture, re-encode a track or a video, on this device. Nothing is sent anywhere, the original is never
// touched, and every failure throws a sentence so the caller keeps the original. `signal` stops it.
import { fitWithin, isWorth, MP3_KBPS, renamed, videoBytes, videoTarget } from "./shrink.js";

const fail = (m) => Object.assign(new Error(m), { said: true });
const NOT_SMALLER = "It's already about as small as it gets, so the original stays.";
export const CANT = "This couldn't be made smaller here, so the original stays.";

async function picture(file) {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const { width, height } = fitWithin(bmp.width, bmp.height);
  const c = Object.assign(document.createElement("canvas"), { width, height });
  const g = c.getContext("2d");
  g.imageSmoothingQuality = "high";
  g.drawImage(bmp, 0, 0, width, height);
  bmp.close?.();
  // A cut-out keeps its see-through parts; WebP holds them and JPEG doesn't.
  let clear = false;
  if (/png|webp/.test(file.type)) {
    const px = g.getImageData(0, 0, width, height).data;
    for (let i = 3; i < px.length && !clear; i += 4) clear = px[i] < 255;
  }
  const want = clear ? "image/webp" : "image/jpeg";
  const blob = await new Promise((r) => c.toBlob(r, want, 0.86));
  // A browser that can't write WebP hands back a PNG, which may well be bigger; the size check sends it away.
  if (!blob) throw fail(CANT);
  return new File([blob], renamed(file.name, blob.type.split("/")[1].replace("jpeg", "jpg")), { type: blob.type });
}

async function track(file, onProgress, signal) {
  const { decodeFile, run } = await import("./mastering/client.js");
  const a = await decodeFile(file, "This shrinks tracks");
  if (signal?.aborted) throw fail("Stopped.");
  if (!isWorth(file.size, (a.seconds * MP3_KBPS * 1000) / 8)) throw fail(NOT_SMALLER);
  // MP3 stops at 48 kHz.
  const rate = a.sampleRate > 48000 ? (a.sampleRate % 44100 === 0 ? 44100 : 48000) : undefined;
  const r = await run("export", { channels: a.channels, sampleRate: a.sampleRate, options: { format: "mp3", kbps: MP3_KBPS, rate } },
    { onProgress, transfer: a.channels.map((c) => c.buffer) });
  return new File([r.bytes], renamed(file.name, "mp3"), { type: "audio/mpeg" });
}

async function video(file, onProgress, signal) {
  if (typeof VideoEncoder === "undefined") throw fail("This browser can't shrink a video, so the original stays. Chrome, Edge and newer Safari can.");
  const m = await import("mediabunny");
  const input = new m.Input({ source: new m.BlobSource(file), formats: m.ALL_FORMATS });
  try {
    const v = await input.getPrimaryVideoTrack();
    if (!v || !(await v.canDecode())) throw fail("This browser can't open that kind of video, so the original stays.");
    const seconds = await input.computeDuration();
    const fps = (await v.computePacketStats(120)).averagePacketRate;
    const t = videoTarget(v.displayWidth, v.displayHeight, fps);
    if (!isWorth(file.size, videoBytes(seconds, t.bitrate))) throw fail(NOT_SMALLER);
    const size = { width: t.width, height: t.height, bitrate: t.bitrate };
    // MP4 plays everywhere, so it is first; a browser with no H.264 encoder makes a WebM.
    const mp4 = await m.canEncodeVideo("avc", size);
    const codec = mp4 ? "avc" : await m.getFirstEncodableVideoCodec(["vp9", "vp8"], size);
    if (!codec) throw fail("This device has no way to write a video, so the original stays.");
    const target = new m.BufferTarget();
    const output = new m.Output({ target, format: mp4 ? new m.Mp4OutputFormat({ fastStart: "in-memory" }) : new m.WebMOutputFormat() });
    const conv = await m.Conversion.init({ input, output, tracks: "primary",
      video: { codec, width: t.width, height: t.height, fit: "contain", bitrate: t.bitrate, forceTranscode: true },
      audio: { bitrate: 160_000 }, showWarnings: false });
    // A video that would come out silent, or not at all, isn't a smaller copy of theirs.
    if (!conv.isValid || (conv.discardedTracks || []).some((d) => d.track?.type === "audio" && d.reason !== "discarded_by_user")) throw fail(CANT);
    conv.onProgress = onProgress;
    const stop = () => conv.cancel();
    if (signal?.aborted) throw fail("Stopped.");
    signal?.addEventListener("abort", stop, { once: true });
    try { await conv.execute(); } finally { signal?.removeEventListener("abort", stop); }
    return new File([target.buffer], renamed(file.name, mp4 ? "mp4" : "webm"), { type: mp4 ? "video/mp4" : "video/webm" });
  } finally { input.dispose?.(); }
}

/** The smaller copy, or a thrown sentence. `onProgress` gets 0..1. */
export async function shrink(file, kind, { onProgress, signal } = {}) {
  try {
    const out = await (kind === "image" ? picture(file) : kind === "audio" ? track(file, onProgress, signal) : video(file, onProgress, signal));
    if (signal?.aborted) throw fail("Stopped.");
    if (!isWorth(file.size, out.size)) throw fail(NOT_SMALLER);
    return Object.assign(out, { shrunk: true });
  } catch (e) {
    if (signal?.aborted) throw fail("Stopped. The original stays.");
    if (e?.said) throw e;
    throw fail(CANT);
  }
}
