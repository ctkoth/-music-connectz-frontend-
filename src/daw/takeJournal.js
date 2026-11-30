// Writes a take to this device while it is being recorded (store.js has the tables). Pure of the audio graph: the engine hands it each block
// it captured and it batches them to about a second a row, so the device is written to once a second per input and never once per block.
// A failed write is remembered, never thrown — a journal that broke a recording would be worse than none — and `ok()` says whether the
// take can be recovered, so the screen never promises a recovery it cannot give.
import { journalAdd, journalBegin, journalDiscard } from "./store.js";

export function createJournal({ sessionId = "", app = "" } = {}) {
  const id = `take${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  let chain = Promise.resolve(), failed = false, began = false, rate = 48000;
  const parts = new Map();   // input key -> { n, frames, blocks: [[Float32Array per channel]] }
  const run = (fn) => { chain = chain.then(fn).catch(() => { failed = true; }); return chain; };

  const flush = (key, force = false) => {
    const p = parts.get(key);
    if (!p || !p.blocks.length || (!force && p.frames < rate)) return;
    const blocks = p.blocks; p.blocks = []; p.frames = 0;
    const chans = Math.max(...blocks.map((b) => b.length));
    const total = blocks.reduce((n, b) => n + b[0].length, 0);
    const ch = Array.from({ length: chans }, () => new Float32Array(total));
    let w = 0;
    for (const b of blocks) { for (let c = 0; c < chans; c++) ch[c].set(b[c] || b[0], w); w += b[0].length; }
    const n = p.n++;
    run(() => journalAdd({ key: `${id}:${key}:${String(n).padStart(6, "0")}`, take: id, part: key, n, ch }));
  };

  return {
    id,
    /** Called once the engine knows the sample rate and each input's own delay. */
    begin({ rate: r, from, offsets }) {
      rate = r || rate; began = true;
      run(() => journalBegin({ id, sessionId, app, startedAt: Date.now(), rate, from: from || 0, offsets: offsets || {} }));
    },
    push(key, data) {
      if (!began) return;
      let p = parts.get(key);
      if (!p) { p = { n: 0, frames: 0, blocks: [] }; parts.set(key, p); }
      p.blocks.push(data); p.frames += data[0].length;
      flush(key);
    },
    /** Remove the journal: the take it was protecting is kept. */
    discard() { return run(() => journalDiscard(id)); },
    ok: () => !failed && began,
  };
}

/** Rebuild what a journal held as per-input channel arrays with the device's own delay taken off the front, like a finished take. */
export function assembleJournal({ meta, rows }) {
  const out = [];
  const keys = [...new Set(rows.map((r) => r.part))];
  for (const key of keys) {
    const mine = rows.filter((r) => r.part === key);
    const chans = Math.max(...mine.map((r) => r.ch.length));
    const total = mine.reduce((n, r) => n + r.ch[0].length, 0);
    const drop = Math.min(total - 1, Math.round((meta.offsets?.[key] || 0) * meta.rate));
    const n = total - drop;
    if (n < 1) continue;
    const ch = Array.from({ length: Math.min(2, chans) }, () => new Float32Array(n));
    let w = -drop;
    for (const r of mine) {
      const len = r.ch[0].length;
      for (let c = 0; c < ch.length; c++) {
        const d = r.ch[c] || r.ch[0];
        for (let i = 0; i < len; i++) { const at = w + i; if (at >= 0 && at < n) ch[c][at] = d[i]; }
      }
      w += len;
    }
    out.push({ key, rate: meta.rate, ch, seconds: n / meta.rate });
  }
  return out;
}
