// The short clip genre detection listens to: ~45 seconds, mono, 16 kHz WAV (about 1.4MB), cut on the device
// so a whole song or video is never uploaded just to name its genre.

export const CLIP_SECONDS = 45;
export const CLIP_RATE = 16000;
export const SEND_WHOLE_MAX = 14 * 1024 * 1024;      // the server's ceiling
export const DECODE_MAX = 150 * 1024 * 1024;         // decoding more than this can take a phone down

/** Where to start: a third in, past the intro, without running off the end. */
export function clipStart(duration, seconds = CLIP_SECONDS) {
  if (!(duration > seconds)) return 0;
  return Math.min(duration / 3, duration - seconds);
}

/** 16-bit mono PCM WAV. */
export function wavBytes(samples, rate = CLIP_RATE) {
  const out = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const text = (at, s) => { for (let i = 0; i < s.length; i++) out.setUint8(at + i, s.charCodeAt(i)); };
  text(0, "RIFF"); out.setUint32(4, 36 + samples.length * 2, true); text(8, "WAVE");
  text(12, "fmt "); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
  out.setUint32(24, rate, true); out.setUint32(28, rate * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true);
  text(36, "data"); out.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]));
    out.setInt16(44 + i * 2, v < 0 ? v * 0x8000 : v * 0x7fff, true);
  }
  return new Uint8Array(out.buffer);
}

/** The clip to send, the file itself when it can't be cut here but is small enough, or null. */
export async function genreClip(file) {
  if (!file || !file.size) return null;
  const Ctx = typeof window !== "undefined" && (window.OfflineAudioContext || window.webkitOfflineAudioContext);
  if (Ctx && file.size <= DECODE_MAX) {
    try {
      const audio = await new Ctx(1, 1, CLIP_RATE).decodeAudioData(await file.arrayBuffer());
      const seconds = Math.min(CLIP_SECONDS, audio.duration);
      const cut = new Ctx(1, Math.max(1, Math.floor(seconds * CLIP_RATE)), CLIP_RATE);
      const src = cut.createBufferSource();
      src.buffer = audio;
      src.connect(cut.destination);
      src.start(0, clipStart(audio.duration), seconds);
      const rendered = await cut.startRendering();
      return new Blob([wavBytes(rendered.getChannelData(0))], { type: "audio/wav" });
    } catch { /* a container this browser can't decode: send it whole if it fits */ }
  }
  return file.size <= SEND_WHOLE_MAX ? file : null;
}
