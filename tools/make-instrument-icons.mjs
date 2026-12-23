// Draws the instrument-chip icons: one simple 64×64 outline per catalogue id in src/daw/catalogInstruments.js.
// Edit the shapes HERE and run `node tools/make-instrument-icons.mjs`; it rewrites src/daw/instrumentIcons.js.
// Shapes share a few families (plucked, bowed, brass, keys…) with per-instrument sizes, so a new instrument is
// one line in the table at the bottom. Every shape is stroked in currentColor; dots are filled.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const OUT = join(here, "..", "src", "daw", "instrumentIcons.js");

const dot = (x, y, r = 1.8) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/>`;
const around = (deg, body) => `<g transform="rotate(${deg} 32 32)">${body}</g>`;
const scaled = (s, body, cx = 32, cy = 58) =>
  `<g transform="translate(${cx} ${cy}) scale(${s}) translate(${-cx} ${-cy})">${body}</g>`;

// ---- plucked strings -------------------------------------------------------------------------------------------
const BODIES = {
  round: '<circle cx="24" cy="42" r="12"/>' + dot(24, 42, 2),
  pear: '<circle cx="24" cy="45" r="11"/><circle cx="24" cy="31" r="7"/>' + dot(24, 45, 2),
  square: '<rect x="13" y="32" width="22" height="22" rx="3"/>' + dot(24, 43, 2),
  tri: '<path d="M24 24 L38 54 H10 Z"/>',
  figure8: '<path d="M24 32 C16 32 14 40 18 44 C14 48 16 56 24 56 C32 56 34 48 30 44 C34 40 32 32 24 32 Z"/>' + dot(24, 44, 2),
  gourd: '<circle cx="20" cy="46" r="9"/><circle cx="20" cy="46" r="3"/>',
};
function plucked(body, { neck = 1, angle = 0, strings = 0 } = {}) {
  const top = 36 - 16 * neck;
  const n = `<path d="M30 36 L${30 + 14 * neck} ${top}"/><path d="M${30 + 14 * neck} ${top} l2 -3"/>`;
  const s = Array.from({ length: strings }, (_, i) => `<path d="M${22 + i * 3} 40 L${28 + i * 3} ${top + 2}" stroke-width="1.5"/>`).join("");
  return around(angle, BODIES[body] + n + s);
}

// ---- flat zithers, harps, frames -------------------------------------------------------------------------------
const zither = (lines) => '<path d="M6 40 H58 V50 H6 Z"/>' + Array.from({ length: lines }, (_, i) => `<path d="M${10 + i * 5} 40 V50" stroke-width="1.5"/>`).join("");
const trapezoid = (lines) => '<path d="M10 22 H54 L60 56 H4 Z"/>' + Array.from({ length: lines }, (_, i) => `<path d="M${14 + i * 6} 24 L${10 + i * 6} 54" stroke-width="1.5"/>`).join("");
const harp = '<path d="M12 58 V10 Q40 4 52 58 Z"/>' + [22, 30, 38, 46].map((x) => `<path d="M${x} 56 Q${x - 4} 30 ${x + 4} 14" stroke-width="1.5"/>`).join("");
const kalimba = '<rect x="10" y="28" width="44" height="26" rx="4"/>' + [18, 25, 32, 39, 46].map((x) => `<path d="M${x} 32 V50" stroke-width="2"/>`).join("");

// ---- bowed strings ---------------------------------------------------------------------------------------------
const VIOLIN = '<path d="M32 22 C24 22 22 30 26 34 C20 38 20 50 28 54 C32 56 36 56 40 54 C48 50 48 38 42 34 C46 30 40 22 32 22 Z"/><path d="M32 22 V6"/><path d="M34 6 H40"/><path d="M28 40 V48 M36 40 V48" stroke-width="1.5"/>';
const BOW = '<path d="M50 12 L14 54" stroke-width="1.8"/>';
const bowed = (scale, bow = true) => scaled(scale, VIOLIN) + (bow ? BOW : "");
const erhu = '<circle cx="32" cy="48" r="8"/><path d="M32 40 V8"/>' + dot(32, 48, 2) + BOW;
const sarangi = '<rect x="22" y="30" width="20" height="26" rx="3"/><path d="M32 30 V6"/>' + dot(32, 42, 2);
const nyckelharpa = '<rect x="14" y="22" width="36" height="36" rx="4"/>' + [28, 34, 40].map((y) => dot(20, y, 1.4) + dot(44, y, 1.4)).join("") + '<path d="M32 22 V6" />';
const morin = '<path d="M14 22 H50 L44 58 H20 Z"/><path d="M32 22 V6 L40 4"/>' + dot(32, 40, 2);

// ---- reed and double-reed (conical) ----------------------------------------------------------------------------
const conical = (bell = 0, holes = 4) =>
  '<path d="M29 4 H35 L35 44 L40 58 H24 L29 44 Z"/>' +
  (bell ? '<circle cx="32" cy="50" r="8"/>' : "") +
  Array.from({ length: holes }, (_, i) => dot(32, 14 + i * 8)).join("");
const shawm = '<path d="M28 4 H36 L38 30 L46 58 H18 L26 30 Z"/>' + [16, 24].map((y) => dot(32, y)).join("");

// ---- tube flutes -----------------------------------------------------------------------------------------------
const flute = '<path d="M6 30 H54 V36 H6 Z"/><path d="M6 33 L2 33"/>' + [18, 26, 34, 42].map((x) => dot(x, 33, 1.8)).join("");
const piccolo = '<path d="M14 30 H50 V35 H14 Z"/>' + [22, 30, 38, 44].map((x) => dot(x, 32.5, 1.5)).join("");
const quena = '<g transform="rotate(-25 32 32)"><rect x="28" y="4" width="8" height="56" rx="4"/>' + [18, 28, 38].map((y) => dot(32, y, 1.8)).join("") + "</g>";
const ney = '<g transform="rotate(-30 32 32)"><rect x="29.5" y="2" width="5" height="60" rx="2.5"/>' + dot(32, 10, 1.6) + "</g>";
const hulusi = '<circle cx="24" cy="44" r="10"/><path d="M30 38 L52 8 M30 42 L56 16 M30 46 L52 36" stroke-width="2.5"/>' + dot(24, 44, 2);

// ---- brass -----------------------------------------------------------------------------------------------------
const brass = (bell, loop = true) =>
  `<path d="M10 34 H${40 - bell} " stroke-width="2.5"/>` +
  (loop ? `<path d="M${40 - bell} 34 Q${40 - bell} 16 ${28 - bell} 16 H20 Q14 16 14 22 V34" stroke-width="2.5"/>` : "") +
  `<path d="M${40 - bell} 24 L${56} ${24 - bell} V${44 + bell} L${40 - bell} 34 Z" stroke-width="2.5"/>`;
const trombone = '<path d="M14 14 H50 M14 22 H50" stroke-width="2.5"/><path d="M50 10 L58 4 V30 L50 24 Z"/><path d="M14 14 V22" stroke-width="2.5"/><path d="M20 22 V40 M28 22 V40" stroke-width="2.5"/><path d="M6 30 H18" stroke-width="2.5"/>';
const frenchHorn = '<path d="M10 40 C10 24 26 16 34 24 C40 30 36 44 26 44 C18 44 18 36 24 34" stroke-width="2.5"/><path d="M34 24 L56 10 V46 L34 44" stroke-width="2.5"/>';
const alpineHorn = '<g transform="rotate(-20 32 32)"><rect x="8" y="28" width="46" height="6" rx="3"/><path d="M50 22 L60 16 V40 L50 34 Z"/></g>';
const didgeridoo = '<g transform="rotate(-25 32 32)"><path d="M26 4 H38 L42 58 H22 Z"/><path d="M24 8 H40" stroke-width="1.5"/></g>';

// ---- keyboards and pipes ---------------------------------------------------------------------------------------
function keyboard(x, y, w, h, whites) {
  const kw = w / whites;
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2"/>`;
  for (let i = 1; i < whites; i++) s += `<path d="M${x + i * kw} ${y} V${y + h}" stroke-width="1.2"/>`;
  for (let i = 0; i < whites - 1; i++) {
    if ([0, 1, 3, 4, 5].includes(i % 7)) s += `<rect x="${x + (i + 1) * kw - kw * 0.3}" y="${y}" width="${kw * 0.6}" height="${h * 0.55}" fill="currentColor" stroke="none"/>`;
  }
  return s;
}
const pipes = (hs) => hs.map((h, i) => `<rect x="${12 + i * 7}" y="${56 - h}" width="5" height="${h}" rx="2"/>`).join("");
const bars = (n, hs, top = 22) =>
  Array.from({ length: n }, (_, i) => `<rect x="${10 + i * (44 / n)}" y="${top}" width="${40 / n}" height="${hs[i % hs.length]}" rx="2"/>`).join("");
const drumPan = '<circle cx="32" cy="32" r="24"/>' + [[24, 24], [40, 24], [32, 40], [24, 36], [40, 36], [32, 24]].map(([x, y]) => dot(x, y, 2)).join("");
const tubes = [14, 22, 30, 38, 46].map((x, i) => `<rect x="${x}" y="18" width="5" height="${[34, 40, 46, 40, 34][i]}" rx="2"/>`).join("") + '<path d="M10 16 H54"/>';

// ---- electronic ------------------------------------------------------------------------------------------------
const theremin = '<rect x="10" y="40" width="44" height="14" rx="3"/><path d="M32 40 V14 M18 38 L20 14 M46 38 L44 14" stroke-width="2"/><circle cx="32" cy="10" r="3" stroke-width="2"/>';
const ondes = '<path d="M30 18 Q44 26 30 36 Q18 44 30 52" stroke-width="2.5"/>' + keyboard(14, 40, 36, 14, 8);
const stylo = '<rect x="18" y="14" width="28" height="40" rx="4"/><path d="M28 22 H36" stroke-width="2"/>' + dot(24, 44, 2) + dot(32, 44, 2) + dot(40, 44, 2) + '<path d="M50 6 L40 34" stroke-width="2"/>';

// ---- the table: catalogue id → shape -----------------------------------------------------------------------------
const CLARINET_BODY = (holes) => around(20, '<rect x="27" y="4" width="10" height="44" rx="4"/><path d="M27 48 L24 60 H40 L37 48"/>' + holes.map((y) => dot(32, y)).join(""));
const SAX = {
  sax_soprano: '<path d="M26 6 L34 52 Q35 58 42 58" stroke-width="5"/><path d="M36 56 L44 46" stroke-width="5"/>' + [18, 26, 34, 42].map((y) => dot(31, y, 1.6)).join(""),
  sax_alto: '<path d="M24 8 V46 Q24 56 34 56 Q44 56 44 46 V32" stroke-width="5"/><path d="M36 28 H50" stroke-width="5"/><path d="M20 6 H28" stroke-width="4"/>' + [18, 26, 34, 42].map((y) => dot(24, y, 1.6)).join(""),
  sax_tenor: '<path d="M22 6 V48 Q22 58 32 58 Q42 58 42 48 V30" stroke-width="5.5"/><path d="M36 28 H52" stroke-width="5.5"/><path d="M18 6 H26" stroke-width="4"/>' + [16, 24, 32, 40].map((y) => dot(22, y, 1.6)).join(""),
  sax_baritone: '<path d="M20 4 V46 Q20 60 32 60 Q44 60 44 46 V30" stroke-width="7"/><path d="M38 28 H54" stroke-width="7"/><path d="M16 4 H24" stroke-width="4"/>' + [14, 22, 30, 38].map((y) => dot(20, y, 1.6)).join(""),
};

const SHAPES = {
  // plucked
  classical_guitar: plucked("round", { neck: 1.4 }),
  mandolin: plucked("pear", { neck: 1.2 }),
  banjo: '<circle cx="24" cy="42" r="12"/><circle cx="24" cy="42" r="7" stroke-width="1.5"/>' + '<path d="M32 36 L52 8"/>',
  ukulele: plucked("figure8", { neck: 1 }),
  lute: plucked("pear", { neck: 1.5 }),
  oud: plucked("pear", { neck: 1.2 }) + dot(24, 44, 2.6),
  sitar: plucked("gourd", { neck: 1.8, strings: 2 }),
  balalaika: plucked("tri", { neck: 1.1 }),
  charango: plucked("figure8", { neck: 1.2 }),
  cuatro: plucked("square", { neck: 1.2 }),
  bouzouki: plucked("pear", { neck: 1.4 }),
  domra: plucked("pear", { neck: 1.5 }),
  pipa: around(-20, plucked("pear", { neck: 1.3 }).replace(/^<g[^>]*>|<\/g>$/g, "")),
  shamisen: plucked("square", { neck: 1.8 }),
  bandura: trapezoid(6),
  koto: zither(10),
  qanun: trapezoid(7),
  santoor: trapezoid(9),
  kalimba,
  harp,
  kora: harp + '<path d="M8 10 H20" stroke-width="2"/>',
  // bowed
  violin: bowed(1),
  viola: bowed(1.12),
  cello: bowed(1.28),
  double_bass: bowed(1.42),
  hardanger_fiddle: bowed(1) + '<path d="M26 16 H38" stroke-width="1.5"/>',
  erhu,
  sarangi,
  nyckelharpa,
  rebab: around(-15, morin) + BOW,
  kemenche: scaled(0.9, VIOLIN) + BOW,
  gadulka: scaled(0.95, VIOLIN) + BOW,
  morin_khuur: morin,
  // woodwind
  piccolo,
  flute,
  clarinet: CLARINET_BODY([13, 21, 29, 37]),
  bass_clarinet: around(20, '<rect x="27" y="2" width="11" height="48" rx="4"/><path d="M26 50 L20 62 H44 L38 50"/>' + [12, 20, 28, 36, 44].map((y) => dot(32.5, y)).join("")),
  oboe: around(20, conical(0, 4)),
  english_horn: around(20, conical(1, 3)),
  bassoon: '<path d="M18 4 H30 L26 12 H22 Z"/><path d="M24 12 V48 Q24 56 32 56 Q40 56 40 48 V30" stroke-width="6"/>' + [36, 44].map((y) => dot(32, y, 1.6)).join(""),
  ...SAX,
  recorder: '<path d="M28 10 H36 V4 H28 Z"/><rect x="24" y="10" width="16" height="50" rx="5"/>' + [24, 32, 40, 48].map((y) => dot(32, y, 2)).join(""),
  shakuhachi: around(-8, '<rect x="28" y="2" width="9" height="60" rx="4"/><path d="M28 16 H37 M28 36 H37 M28 52 H37"/>' + [24, 44].map((y) => dot(32.5, y, 1.6)).join("")),
  bansuri: around(-35, '<rect x="28" y="2" width="8" height="60" rx="4"/>' + dot(32, 8, 2) + [18, 26, 34, 42].map((y) => dot(32, y)).join("")),
  dizi: around(-20, '<rect x="26" y="4" width="12" height="56" rx="5"/><rect x="26" y="10" width="12" height="4" stroke-width="2"/>' + [24, 32, 40, 48].map((y) => dot(32, y, 2)).join("")),
  quena,
  ney,
  duduk: conical(0, 6),
  zurna: conical(1, 5),
  shawm,
  hulusi,
  pan_flute: tubes,
  bagpipes: '<path d="M12 40 Q12 60 32 60 Q52 60 52 40 Q52 30 32 30 Q12 30 12 40 Z"/><path d="M16 30 Q12 24 18 20"/><rect x="20" y="8" width="4" height="24" rx="2"/><rect x="28" y="4" width="4" height="28" rx="2"/><rect x="41" y="6" width="7" height="26" rx="3"/><path d="M38 6 H51"/>',
  // brass
  trumpet: brass(0, true),
  cornet: brass(2, true),
  flugelhorn: brass(-4, false),
  french_horn: frenchHorn,
  trombone,
  bass_trombone: trombone + '<path d="M6 36 H18" stroke-width="2.5"/>',
  euphonium: brass(-2, true),
  tuba: '<circle cx="28" cy="30" r="12" stroke-width="2.5"/><path d="M40 30 H56" stroke-width="3"/><path d="M28 18 V6 H48" stroke-width="2.5"/>',
  alpine_horn: alpineHorn,
  didgeridoo,
  // keys
  harpsichord: keyboard(8, 34, 48, 16, 12) + '<path d="M8 34 Q8 16 32 14 Q56 16 56 34" stroke-width="2"/>',
  clavichord: keyboard(12, 36, 40, 14, 8) + '<path d="M12 36 L8 22 H56 L52 36" stroke-width="2"/>',
  celesta: keyboard(10, 38, 44, 14, 8) + '<rect x="18" y="14" width="28" height="14" rx="2"/>',
  accordion: '<path d="M10 36 L18 26 L26 36 L34 26 L42 36 L50 26 L54 36" stroke-width="2.5"/>' + keyboard(14, 40, 36, 16, 6),
  harmonium: keyboard(10, 40, 44, 14, 8) + '<path d="M12 40 V20 M52 40 V20 M12 20 H52" stroke-width="2"/>',
  melodica: keyboard(10, 40, 44, 12, 8) + '<path d="M46 40 Q54 30 58 18" stroke-width="2"/>',
  wurlitzer: keyboard(8, 40, 48, 14, 10) + '<rect x="8" y="18" width="48" height="16" rx="3"/>',
  pipe_organ: pipes([54, 44, 36, 28, 44, 52]),
  // percussion
  marimba: bars(5, [30, 26, 22, 18, 14]),
  vibraphone: bars(5, [30, 30, 30, 30, 30], 26) + '<path d="M10 20 H54" stroke-width="1.5"/>',
  xylophone: bars(6, [34, 30, 26, 22, 18, 14]),
  glockenspiel: bars(7, [30, 26, 22, 18, 16, 14, 12]),
  balafon: bars(7, [26, 24, 26, 30, 26, 22, 24]),
  steel_pan: drumPan,
  handpan: drumPan + '<path d="M8 32 H56" stroke-width="1" />',
  hang_drum: drumPan + dot(32, 32, 3),
  tubular_bells: '<path d="M10 14 H54"/>' + [14, 22, 30, 38, 46].map((x, i) => `<rect x="${x}" y="18" width="5" height="${[30, 26, 34, 24, 30][i]}" rx="2"/>`).join(""),
  // electronic
  theremin,
  ondes_martenot: ondes,
  stylophone: stylo,
};

const ids = Object.keys(SHAPES);
const body = ids.map((id) => `  ${id}: ${JSON.stringify(SHAPES[id])},`).join("\n");
writeFileSync(OUT, `// Simple line icons for the instrument chips (Instrumental ConnectZ), one 64×64 outline per catalogue id in
// catalogInstruments.js. GENERATED by tools/make-instrument-icons.mjs — edit the shapes there, not here.
// Drawn in currentColor so a chip's text colour carries through. Pure data: nothing here reads the server.
// instrumentIcons.test.mjs fails if an icon names an id the catalogue does not have.

const ICONS = {
${body}
};

/** The icon's inner SVG markup for a catalogue id ("clarinet", or "cat:clarinet" as the picker sends it), or null. */
export function instrumentIconBody(id) {
  const key = String(id || "").replace(/^cat:/, "");
  return Object.prototype.hasOwnProperty.call(ICONS, key) ? ICONS[key] : null;
}

export const INSTRUMENT_ICON_IDS = Object.keys(ICONS);
`);
console.log(`${ids.length} icons written to ${OUT}`);
