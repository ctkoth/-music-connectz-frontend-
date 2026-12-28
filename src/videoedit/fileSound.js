// A file's sound as one row of samples, for the visualizer and the lip-sync. A video with no sound in it is not a file that couldn't be read: the
// browser refuses both with the same error, so the file itself is asked which it is before anybody is told something is wrong.

export const mixDown = (channels, length) => {
  const mono = new Float32Array(length);
  for (const d of channels) for (let i = 0; i < length; i++) mono[i] += (d[i] || 0) / channels.length;
  return mono;
};

/** Several decoded pieces end to end as one mono row, each put where it says it starts. */
export function joinPieces(pieces, rate, max) {
  const end = Math.min(max, pieces.reduce((m, p) => Math.max(m, p.at + p.mono.length / rate), 0)), out = new Float32Array(Math.max(0, Math.round(end * rate)));
  for (const p of pieces) { const from = Math.round(p.at * rate); for (let i = Math.max(0, -from); i < p.mono.length && from + i < out.length; i++) out[from + i] = p.mono[i]; }
  return out;
}

const channelsOf = (b) => Array.from({ length: b.numberOfChannels }, (_, c) => b.getChannelData(c));

/** { mono, rate }, or null when the file has no sound in it. Throws when there is sound and this browser can't read it, or it is over `max` seconds. */
export async function fileSound(src, { rate = 44100, max, tooLong }) {
  const blob = await (await fetch(src)).blob();
  const AC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  let audio;
  try { audio = await new AC(1, 1, rate).decodeAudioData(await blob.arrayBuffer()); } catch { audio = null; }
  if (audio) {
    if (audio.duration > max) throw new Error(tooLong);
    return { mono: mixDown(channelsOf(audio), audio.length), rate: audio.sampleRate };
  }
  const m = await import("mediabunny"), input = new m.Input({ source: new m.BlobSource(blob), formats: m.ALL_FORMATS });
  try {
    const track = await input.getPrimaryAudioTrack();
    if (!track) return null;
    if (await input.computeDuration() > max) throw new Error(tooLong);
    if (!(await track.canDecode())) throw new Error("unreadable");
    const pieces = [];
    let own = rate;
    for await (const { buffer, timestamp } of new m.AudioBufferSink(track).buffers()) { own = buffer.sampleRate; pieces.push({ at: timestamp, mono: mixDown(channelsOf(buffer), buffer.length) }); }
    return pieces.length ? { mono: joinPieces(pieces, own, max), rate: own } : null;
  } finally { input.dispose?.(); }
}
