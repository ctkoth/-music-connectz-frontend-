// The microphone on the audio clock. A MediaRecorder starts whenever the browser gets to it, so its first sample could be anywhere
// within a tenth of a second; here every block carries the frame it was heard on, so "how late was that" is a question with an answer.

import { isBluetooth } from "./inputPick.js";

const WORKLET = `
class Mic extends AudioWorkletProcessor {
  process(inputs) {
    const c = inputs[0] && inputs[0][0];
    if (c) this.port.postMessage({ frame: currentFrame, data: c.slice(0) });
    return true;
  }
}
registerProcessor("mcz-mic", Mic);`;

// How long sound takes to get out of this device and back in. A Bluetooth headset is a quarter of a second or so later than a wire, so
// it keeps a number of its own (by the input's name), and taking the headset off never leaves its delay on the next microphone.
const DELAY_KEY = "mcz_beat_delay";
const delayKey = (label) => (isBluetooth(label) ? `${DELAY_KEY}_bt` : DELAY_KEY);
/** Seconds, measured or typed in by the member for this kind of input, or null. */
export function keptDelay(label = "") {
  try { const v = Number(localStorage.getItem(delayKey(label))); return v > 0 && v < 1 ? v : null; } catch { return null; }
}
/** `secs` null forgets it. */
export function keepDelay(label, secs) {
  try { if (secs > 0 && secs < 1) localStorage.setItem(delayKey(label), String(secs)); else localStorage.removeItem(delayKey(label)); } catch { /* storage blocked: this visit only */ }
}

/** The delay to take off a take: the member's when there is one, otherwise as the browser reports it. -> { secs, measured } */
export function deviceDelay(ctx, mic) {
  const kept = keptDelay(mic?.label);
  if (kept) return { secs: kept, measured: true };
  return { secs: (Number(ctx.outputLatency) || 0) + (Number(ctx.baseLatency) || 0) + (mic?.latency || 0), measured: false };
}

/** Listen to `stream`. -> { begin(at): keep everything from `at` (seconds on ctx's clock), soFar() and stop() -> Float32Array from there,
 *  level() 0..1, latency } */
export async function captureMic(ctx, stream) {
  const blocks = [];
  let node, now = 0, from = Infinity;
  const heard = () => {
    if (!Number.isFinite(from)) return new Float32Array(0);
    const end = blocks.reduce((m, b) => Math.max(m, b.frame + b.data.length), from), out = new Float32Array(end - from);
    for (const { frame, data } of blocks) for (let i = Math.max(0, from - frame); i < data.length; i++) out[frame + i - from] = data[i];
    return out;
  };
  const got = (frame, data) => {
    let m = 0;
    for (let i = 0; i < data.length; i += 4) m = Math.max(m, Math.abs(data[i]));
    now = Math.max(m, now * 0.92);
    if (frame + data.length > from) blocks.push({ frame, data });
  };
  if (ctx.audioWorklet && typeof AudioWorkletNode !== "undefined") {
    const url = URL.createObjectURL(new Blob([WORKLET], { type: "text/javascript" }));
    try { await ctx.audioWorklet.addModule(url); } finally { URL.revokeObjectURL(url); }
    node = new AudioWorkletNode(ctx, "mcz-mic", { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1, channelCountMode: "explicit" });
    node.port.onmessage = (e) => got(e.data.frame, e.data.data);
  } else {
    node = ctx.createScriptProcessor(2048, 1, 1);
    node.onaudioprocess = (e) => got(Math.round(e.playbackTime * ctx.sampleRate), e.inputBuffer.getChannelData(0).slice(0));
  }
  // A silent way out keeps the node running; the microphone itself is never sent to the speaker.
  const src = ctx.createMediaStreamSource(stream), mute = ctx.createGain();
  mute.gain.value = 0;
  src.connect(node); node.connect(mute); mute.connect(ctx.destination);
  return {
    label: stream.mczInput?.label || "",
    latency: Number(stream.getAudioTracks()[0]?.getSettings?.().latency) || 0,
    level: () => now,
    begin(at) { from = Math.round(at * ctx.sampleRate); },
    soFar: heard,
    stop() {
      try { src.disconnect(); node.disconnect(); mute.disconnect(); } catch { /* already gone */ }
      const out = heard();
      blocks.length = 0;
      return out;
    },
  };
}
