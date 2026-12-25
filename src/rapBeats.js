// What to rap over, and what to rap about: the built-in beats, lining up a member's own beat, and the freestyle words.
// Pure data and arithmetic, so it runs under node. The beats are rack patterns (daw/rack.js plays them); nothing is a sample.
import { findTransients } from "./daw/transients.js";
import { beatGrid } from "./beatGrid.js";

export const BARS = [4, 8, 16];
export const MIN_BPM = 60, MAX_BPM = 170;

const S = (str) => Array.from(str, (c) => c === "x");
const ch = (voice, vol, str, note = 60) => ({ voice, vol, note, steps: S(str) });
const bar = (...channels) => ({ channels });

/** Two bars each, one after the other, so a verse is not one bar eight times. `half`: the snare falls once a bar, so it feels half as fast as its number. */
export const RAP_BEATS = [
  { key: "boombap", name: "Boom bap", bpm: 90, swing: 0.28, bars: [
    bar(ch("kick", 0.95, "x......x..x....."), ch("snare", 0.8, "....x.......x..."), ch("hat", 0.5, "x.x.x.x.x.x.x.x."), ch("bass808", 0.55, "x.........x.....", 33),
      ch("pluck", 0.4, "x.....x.........", 57), ch("pluck", 0.34, "...x............", 60), ch("pluck", 0.34, ".........x......", 64)),
    bar(ch("kick", 0.95, "x..x...x..x....."), ch("snare", 0.8, "....x.......x..."), ch("hat", 0.5, "x.x.x.x.x.x.x.xx"), ch("bass808", 0.55, "x.........x.....", 31),
      ch("pluck", 0.4, "x.....x.........", 55), ch("pluck", 0.34, "...x............", 59), ch("pluck", 0.34, ".........x......", 62))] },
  { key: "trap", name: "Trap", bpm: 140, half: true, swing: 0, bars: [
    bar(ch("kick", 0.9, "x.....x...x....."), ch("clap", 0.8, "........x......."), ch("hat", 0.45, "x.x.x.x.x.xxx.xx"), ch("bass808", 0.75, "x.....x...x.....", 29),
      ch("pluck", 0.36, "x...............", 65), ch("pluck", 0.3, "....x...........", 68), ch("pluck", 0.3, "........x.......", 67), ch("pluck", 0.3, "............x...", 60)),
    bar(ch("kick", 0.9, "x......x.....x.."), ch("clap", 0.8, "........x......."), ch("hat", 0.45, "x.xxx.x.x.x.xxx."), ch("bass808", 0.75, "x...............", 29), ch("bass808", 0.75, ".......x.....x..", 25),
      ch("pluck", 0.36, "x...............", 65), ch("pluck", 0.3, "......x.........", 63), ch("pluck", 0.3, "..........x.....", 61))] },
  { key: "drill", name: "Drill", bpm: 142, half: true, swing: 0, bars: [
    bar(ch("kick", 0.9, "x.........x....."), ch("snare", 0.8, "........x......."), ch("hat", 0.5, "x..x..x.x..x..x."), ch("bass808", 0.75, "x...............", 32), ch("bass808", 0.7, "..........x.....", 35),
      ch("pluck", 0.36, "x...............", 68), ch("pluck", 0.3, "...x............", 71), ch("pluck", 0.3, "......x.........", 70)),
    bar(ch("kick", 0.9, "..x.....x......."), ch("snare", 0.8, "............x..."), ch("hat", 0.5, "x..x..x.x..x.x.x"), ch("bass808", 0.75, "..x.............", 30), ch("bass808", 0.7, "........x.......", 32),
      ch("pluck", 0.36, "x...............", 66), ch("pluck", 0.3, "...x............", 68), ch("pluck", 0.3, "......x.........", 63))] },
  { key: "lofi", name: "Lo-fi", bpm: 78, swing: 0.32, bars: [
    bar(ch("kick", 0.85, "x........x......"), ch("snare", 0.6, "....x.......x..."), ch("hat", 0.35, "x.x.x.x.x.x.x.x."), ch("bass808", 0.5, "x........x......", 38),
      ch("pluck", 0.3, "x.............x.", 53), ch("pluck", 0.3, "x.............x.", 57), ch("pluck", 0.3, "x.............x.", 60)),
    bar(ch("kick", 0.85, "x......x..x....."), ch("snare", 0.6, "....x.......x..."), ch("hat", 0.35, "x.x.x.x.x.x.x.x."), ch("bass808", 0.5, "x.........x.....", 31),
      ch("pluck", 0.3, "x.............x.", 53), ch("pluck", 0.3, "x.............x.", 55), ch("pluck", 0.3, "x.............x.", 59))] },
  { key: "click", name: "Just a click", bpm: 90, swing: 0, bars: [bar(ch("hat", 1, "x...x...x...x..."), ch("snare", 0.35, "x..............."))] },
];
export const beatOf = (key) => RAP_BEATS.find((b) => b.key === key) || RAP_BEATS[0];
export const patternsFor = (beat, bars) => Array.from({ length: bars }, (_, i) => beat.bars[i % beat.bars.length]);

/** The tempo a beat opens at: its own, moved into the range the member said they are comfortable in (RapZ's profile), if they said one. */
export function openingBpm(beat, lo, hi) {
  const a = Number(lo) >= MIN_BPM ? Number(lo) : MIN_BPM, b = Number(hi) >= a ? Math.min(MAX_BPM, Number(hi)) : MAX_BPM;
  if (beat.bpm >= a && beat.bpm <= b) return beat.bpm;
  // A half-time beat at 140 is what somebody comfortable at 70 raps over already.
  if (beat.half && beat.bpm / 2 >= a && beat.bpm / 2 <= b) return beat.bpm;
  return Math.round(Math.min(b, Math.max(a, beat.bpm)));
}

// ---- The member's own beat -----------------------------------------------------------------------------------------------

/**
 * Where the beats fall in a recording of a beat: { bpm (to a hundredth), first (seconds of a beat "one"), alt } or null when it has no
 * steady one. Which beat is the "one" cannot be heard for certain; the first strong hit is taken, and the member can move it.
 */
export function fitBeat(mono, rate, bpm = null) {
  const grid = beatGrid(mono, rate, bpm);
  if (!grid) return null;
  const hits = findTransients([mono.subarray(0, Math.round(rate * 30))], rate, { sensitivity: 0.6, minGap: 0.07 }), span = Math.round(rate * 0.06);
  const weight = hits.map((t) => { let s = 0; const a = Math.round(t * rate); for (let i = a; i < a + span; i++) s += (mono[i] || 0) ** 2; return Math.sqrt(s); });
  const start = hits.length ? hits[weight.findIndex((w) => w >= Math.max(...weight) * 0.5)] : grid.first, period = 60 / grid.bpm;
  return { bpm: grid.bpm, first: Math.max(0, grid.first + Math.max(0, Math.round((start - grid.first) / period)) * period), alt: grid.alt };
}

/** `bars` bars of a member's beat from beat one, going round again in whole bars when the file is shorter. null when it holds less than one bar. */
export function beatBars({ channels, rate }, { bpm, first, shift = 0, bars }) {
  const perBar = (240 / bpm) * rate, from = (first + (shift * 60) / bpm) * rate, have = Math.floor((channels[0].length - from) / perBar + 0.02);
  if (have < 1) return null;
  const n = Math.round(perBar * bars), take = (d) => {
    const out = new Float32Array(n);
    for (let b = 0; b < bars; b++) {
      const at = Math.round(b * perBar), src = Math.round(from + (b % have) * perBar), len = Math.min(n - at, Math.round(perBar) + 1);
      for (let i = 0; i < len; i++) out[at + i] = d[src + i] || 0;
    }
    return out;
  };
  const left = take(channels[0]);
  return { left, right: channels[1] ? take(channels[1]) : left, loops: have < bars ? have : 0 };
}

/** A straight-line resample, for a beat whose file was read at another rate than the run's. */
export function atRate(x, from, to) {
  if (from === to) return x;
  const n = Math.round((x.length * to) / from), out = new Float32Array(n), step = from / to;
  for (let i = 0; i < n; i++) { const p = i * step, k = Math.floor(p); out[i] = (x[k] || 0) + ((x[k + 1] || 0) - (x[k] || 0)) * (p - k); }
  return out;
}

// ---- Words on screen -----------------------------------------------------------------------------------------------------

/** Lyric lines, one a bar: blank lines and part headings ("[Verse 1]", "Chorus:") are not lines to rap. */
export function lyricLines(text) {
  return String(text || "").split("\n").map((l) => l.trim()).filter((l) => l && !/^\[[^\]]*\]$/.test(l) && !/^\(?(intro|verse|hook|chorus|bridge|outro|pre-chorus|refrain)\b[\s\dx:.-]*\)?:?$/i.test(l));
}

// Every family is words that truly rhyme (rapFlow.test checks them against the pronouncing dictionary), written by hand so nothing a
// freestyler is shown needs a filter.
export const WORDS = [
  "night light fight flight right sight", "time rhyme climb prime lime chime", "street beat heat feet seat repeat", "flow show glow grow throw snow",
  "day play stay way say gray", "cold gold bold hold told fold", "town crown down brown frown gown", "mind find grind behind kind blind",
  "fire wire higher desire tire flyer", "rain train chain brain lane plane", "star car far guitar bar scar", "stage page rage age cage wage",
  "clock block rock lock shock knock", "city pretty gritty witty kitty pity", "money honey sunny funny bunny runny", "paper vapor taper caper skyscraper",
  "dream team stream gleam scheme extreme", "game name fame flame same frame", "king ring sing swing bring spring", "road load code mode explode episode",
  "wave brave save cave gave rave", "wall ball tall fall call hall", "ship trip flip grip clip skip", "deep sleep keep leap sweep jeep",
  "hand land stand band brand sand", "bread red head thread instead spread", "black track pack stack back snack", "green scene machine clean queen between",
  "blue crew new view true through", "heart start smart art part chart", "phone zone stone alone throne microphone", "power tower flower shower hour devour",
  "motion ocean potion devotion emotion notion", "station nation vacation education foundation creation", "letter better sweater wetter setter debtor", "river deliver shiver giver quiver sliver",
  "winner dinner beginner spinner inner thinner", "summer drummer hummer plumber newcomer", "table label able cable stable fable", "laugh half staff graph giraffe behalf",
  "cake lake shake break make snake", "chair air stair square dare everywhere", "smoke joke spoke broke folk cloak", "ticket cricket wicket picket thicket",
  "rocket pocket socket docket locket", "thunder wonder under blunder plunder", "question suggestion digestion congestion", "school pool cool rule tool fool",
  "ground sound round found around bound", "coast toast most ghost post roast",
].map((l) => l.split(" "));

/** The words for a freestyle: one family every `every` bars, none twice until all have been, and the word on top varies. `rnd` is Math.random. */
export function freestyleWords(bars, every, rnd) {
  const left = WORDS.map((_, i) => i), out = [];
  for (let b = 0; b < bars; b += every) {
    if (!left.length) left.push(...WORDS.keys());
    const family = WORDS[left.splice(Math.floor(rnd() * left.length), 1)[0]], k = Math.floor(rnd() * family.length);
    out.push({ bar: b, word: family[k], rhymes: family.filter((_, i) => i !== k) });
  }
  return out;
}
