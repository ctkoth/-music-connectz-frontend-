// What the recording desk's stations tell each other: MetZ says it is clicking and how fast, TunerZ that it is listening, ChordZ which key
// it is in, and the desk says "quiet" when a take needs the microphone or the clock. Said on this page only, never stored.
const last = {}, subs = {};
export const tell = (what, value) => { last[what] = value; subs[what]?.forEach((f) => f(value)); };
export const heard = (what) => last[what];
export function listen(what, fn) { (subs[what] ||= new Set()).add(fn); return () => subs[what].delete(fn); }

/** Which stations have to stop as a take or playback starts. The tuner always gives the microphone back. The metronome stops only where
 *  there is a song with a click of its own to take over (two clocks never stay together); with no song, it is the only click there is. */
export const toQuiet = ({ song }) => (song ? ["tunerz", "metz"] : ["tunerz"]);
