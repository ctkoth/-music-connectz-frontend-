// Turning one file into what BeatZ sells, on the producer's own device: its tempo and key read, a tagged MP3 anybody may hear, and
// the MP3 and WAV a buyer gets. Nothing leaves the device until the listing is sent.
import { decodeFile, run } from "./mastering/client.js";
import { MP3_RATES } from "./mastering/mp3.js";
import { resample } from "./mastering/resample.js";
import { beatGrid } from "./beatGrid.js";
import { detectKeyFromChannels } from "./songKey.js";
import { TAG_MAX, chime, layTag, trimTag } from "./beatStore.js";

const KEPT = "mcz_beatz_tag";
const LOSSLESS = /\.(wav|wave|flac|aif|aiff)$/i;
const breath = () => new Promise((r) => setTimeout(r, 30));      // let "Listening…" reach the screen first

const downmix = (channels) => {
  if (channels.length === 1) return channels[0];
  const out = new Float32Array(channels[0].length);
  for (const c of channels) for (let i = 0; i < out.length; i++) out[i] += c[i] / channels.length;
  return out;
};

/** Decode a beat and read its tempo and key. Either may come back blank: a beat with no steady pulse, or no notes, has none to give. */
export async function readBeat(file) {
  const { channels, sampleRate, seconds } = await decodeFile(file, "BeatZ takes beats");
  if (seconds < 5) throw new Error("That's under 5 seconds. A beat needs to be longer to sell.");
  await breath();
  const mono = downmix(channels);
  let top = 0;
  for (let i = 0; i < mono.length; i += 7) top = Math.max(top, Math.abs(mono[i]));
  if (top < 0.003) throw new Error("That file is silent.");
  let bpm = "", key = "";
  try { bpm = String(Math.round(beatGrid(mono, sampleRate)?.bpm || 0) || ""); } catch { /* no steady pulse */ }
  await breath();
  try { const k = detectKeyFromChannels({ channels, rate: sampleRate }); key = k ? `${k.root}${k.mode === "minor" ? "m" : ""}` : ""; } catch { /* no clear key */ }
  return { file, channels, rate: sampleRate, seconds, lossless: LOSSLESS.test(file.name), bpm, key };
}

/** The files a listing needs, as blobs: { preview, mp3, wav }. The producer's own WAV or MP3 is sent as it is, never re-made. */
export async function makeFiles(beat, tag, { wav = false, only = null } = {}, say = () => {}) {
  const mp3Rate = MP3_RATES.includes(beat.rate) ? {} : { rate: 44100 }, name = beat.file.name.toLowerCase(), out = {};
  const mp3 = async (channels, kbps, words) => {
    say(words, 0);
    const r = await run("export", { channels, sampleRate: beat.rate, options: { format: "mp3", kbps, ...mp3Rate } }, { onProgress: (p) => say(words, p) });
    return new Blob([r.bytes], { type: "audio/mpeg" });
  };
  const t = tag || { x: chime(beat.rate), rate: beat.rate };
  out.preview = await mp3(layTag(beat.channels, beat.rate, t.rate === beat.rate ? t.x : resample([t.x], t.rate, beat.rate)[0]), 128, "Making the tagged preview");
  if (only === "preview") return out;
  out.mp3 = name.endsWith(".mp3") ? beat.file : await mp3(beat.channels, 320, "Making the MP3");
  if (wav && beat.lossless) {
    if (/\.wave?$/.test(name)) out.wav = beat.file;
    else {
      say("Making the WAV", 0);
      out.wav = new Blob([await run("encode", { channels: beat.channels, sampleRate: beat.rate, bitDepth: 24, dither: false })], { type: "audio/wav" });
    }
  }
  return out;
}

// ---- the producer's own tag, kept on this device so it is only made once -----------------------------------------------------

async function keep(tag) {
  try {
    const rate = MP3_RATES.includes(tag.rate) ? {} : { rate: 44100 };
    const r = await run("export", { channels: [tag.x], sampleRate: tag.rate, options: { format: "mp3", kbps: 128, ...rate } });
    let s = "";
    for (const b of new Uint8Array(r.bytes)) s += String.fromCharCode(b);
    localStorage.setItem(KEPT, btoa(s));
  } catch { /* storage blocked or full: the tag still works for this listing */ }
}
const ready = (x, rate) => {
  const cut = trimTag(x, rate);
  if (!cut) throw new Error("Nothing could be heard in that. Get closer to the microphone, or pick a file.");
  return { x: cut, rate, seconds: cut.length / rate };
};

export async function tagFromFile(file) {
  const { channels, sampleRate, seconds } = await decodeFile(file, "BeatZ takes tags");
  if (seconds > 30) throw new Error(`That's ${Math.round(seconds)} seconds. A tag is a few words, ${TAG_MAX} seconds at most.`);
  const tag = ready(downmix(channels), sampleRate);
  await keep(tag);
  return tag;
}
export async function tagFromMic(samples, rate) {
  const tag = ready(samples, rate);
  await keep(tag);
  return tag;
}
export async function keptTag() {
  let s = null;
  try { s = localStorage.getItem(KEPT); } catch { return null; }
  if (!s) return null;
  try {
    const raw = atob(s), b = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) b[i] = raw.charCodeAt(i);
    const { channels, sampleRate } = await decodeFile(b.buffer);
    return ready(downmix(channels), sampleRate);
  } catch { return null; }
}
export function forgetTag() { try { localStorage.removeItem(KEPT); } catch { /* storage blocked */ } }
