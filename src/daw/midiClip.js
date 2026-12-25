// A clip that remembers the notes it was made from (hybrid tracks). The sound on the track is still audio, so it plays, bounces and takes effects
// like any clip; the notes ride along on the clip so "Edit notes" reopens them in the piano roll and the new render REPLACES the sound in place.
// Pure and tested. Notes are kept as the piano roll made them (arrays of numbers) and only bounded and checked here.
import { cleanPatch } from "./synth/patch.js";

export const MAX_CLIP_NOTES = 4000;
export const MAX_LINE = 2048;       // beats of a part whose tempo changes on the way
export function cleanMidiClip(raw) {
  if (!raw || !Array.isArray(raw.notes) || !raw.notes.length) return null;
  const notes = [];
  for (const n of raw.notes) {
    if (!Array.isArray(n) || n.length < 3 || n.length > 8 || !n.every((v) => Number.isFinite(v))) continue;
    notes.push(n.slice());
    if (notes.length >= MAX_CLIP_NOTES) break;
  }
  if (!notes.length) return null;
  const bpm = Number(raw.bpm);
  const line = Array.isArray(raw.line) && raw.line.length > 1 && raw.line.length <= MAX_LINE && raw.line.every((t, k) => Number.isFinite(t) && (k ? t > raw.line[k - 1] : t === 0)) ? raw.line : null;
  return {
    notes, sound: String(raw.sound || "piano").slice(0, 60), bpm: Number.isFinite(bpm) && bpm >= 20 && bpm <= 400 ? bpm : 120,
    ...(line ? { line } : {}),                                              // noteClip.js: when each beat falls
    ...(raw.src ? { src: String(raw.src).slice(0, 60) } : {}),              // the sound made from these notes
    ...(raw.patch && typeof raw.patch === "object" ? { patch: { ...cleanPatch(raw.patch) } } : {}),      // a synth patch of the member's own, so it can be played again anywhere
  };
}
