// How long sound takes to leave this device and come back: plays eight ticks and listens for them, so the number is known instead of taken
// on trust. RapZ counts syllables against it and the DAWs move takes by it. Nothing is kept but the number, and nothing leaves the device.
import { captureMic } from "./micCapture.js";
import { TICK_HZ, tickDelay } from "./rapFlow.js";
import { mediaError, micWords, openPlainMic } from "./recorder.js";

const TICKS = [0.1, 0.65, 1.25, 1.8, 2.45, 3, 3.65, 4.2];

export function addTick(out, rate, t, level) {
  const at = Math.round(t * rate), n = Math.round(rate * 0.014);
  for (let i = 0; i < n && at + i < out.length; i++) out[at + i] += level * Math.sin((2 * Math.PI * TICK_HZ * i) / rate) * (1 - i / n);
}

/** -> { stop, done }. `done` resolves to { secs, label, said } (secs 0 when it didn't work, and said is why), or { stopped }. */
export function tickTest() {
  let gone = false, ctx = null, stream = null;
  const drop = () => { stream?.getTracks().forEach((t) => t.stop()); ctx?.close().catch(() => {}); };
  const run = async () => {
    try { stream = await openPlainMic({ ticks: true }); } catch (x) { return { secs: 0, said: micWords(mediaError(x).why) }; }
    if (gone) { drop(); return { stopped: true }; }
    const label = stream.mczInput?.label || "";
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      await ctx.resume();
      const mic = await captureMic(ctx, stream), rate = ctx.sampleRate, buf = ctx.createBuffer(1, Math.round(4.8 * rate), rate);
      TICKS.forEach((t) => addTick(buf.getChannelData(0), rate, t, 0.9));
      const src = ctx.createBufferSource(), t0 = ctx.currentTime + 0.2;
      src.buffer = buf; src.connect(ctx.destination);
      mic.begin(t0); src.start(t0);
      await new Promise((ok) => setTimeout(ok, 5300));
      if (gone) return { stopped: true };
      const got = tickDelay(mic.stop(), rate, TICKS, { wait: 0.53 });
      if (!got || !(got.delay > 0)) return { secs: 0, label, said: "The microphone didn't hear the ticks clearly. Turn it up and hold an earpiece against the microphone, or unplug the headphones and use the speaker." };
      return { secs: got.delay, label, said: `Measured: sound takes ${Math.round(got.delay * 1000)} ms to get out and back${label ? ` with ${label}` : " on this device"}. Do it again if you change headphones.` };
    } catch { return { secs: 0, label, said: "The test couldn't run in this browser." }; } finally { drop(); }
  };
  return { stop: () => { gone = true; drop(); }, done: run() };
}
