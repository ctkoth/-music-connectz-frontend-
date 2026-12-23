// Formula effects (Azrael's answer to JSFX, the safe part): the member writes the SHAPE of an effect as a formula and hears it on a track.
//   x is the sound at this instant (-1..1); a and b are two sliders (0..1); pi is pi.
//   e.g.  tanh(x*3)/tanh(3)      a soft clip          sin(x*a*8)           a wavefolder
//         floor(x*b*16+0.5)/(b*16)   a bit crusher    abs(x)*sign(x)^3     a harsh edge
// It is a MEMORYLESS curve, so it makes distortion, folding, crushing and rectifying; it cannot make a delay, filter or anything that remembers
// the last sample (that is what a real JSFX can do and this cannot). The text is read by a small parser and evaluated as a tree: nothing is ever
// passed to eval or Function, so a formula can do arithmetic and a short list of maths functions and nothing else. Pure and tested.
export const MAX_EXPR = 200;
const MAX_NODES = 150, MAX_DEPTH = 24;

const FUNCS = {
  sin: [1, Math.sin], cos: [1, Math.cos], tan: [1, Math.tan], tanh: [1, Math.tanh], atan: [1, Math.atan],
  abs: [1, Math.abs], sign: [1, Math.sign], sqrt: [1, (v) => Math.sqrt(Math.abs(v))], floor: [1, Math.floor], ceil: [1, Math.ceil], round: [1, Math.round],
  exp: [1, (v) => Math.exp(Math.max(-30, Math.min(30, v)))], log: [1, (v) => Math.log(Math.max(1e-9, Math.abs(v)))],
  min: [2, Math.min], max: [2, Math.max], pow: [2, (p, q) => Math.pow(p, Math.max(-8, Math.min(8, q)))],
};
export const FORMULA_FUNCTIONS = Object.keys(FUNCS);
const VARS = new Set(["x", "a", "b", "pi"]);

function tokenize(src) {
  const out = []; let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === " " || c === "\t") { i++; continue; }
    if (/[0-9.]/.test(c)) { const m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(src.slice(i)); if (!m) throw new Error(`Cannot read the number at "${src.slice(i, i + 6)}"`); out.push({ t: "n", v: Number(m[0]) }); i += m[0].length; continue; }
    if (/[a-z_]/i.test(c)) { const m = /^[a-z_][a-z0-9_]*/i.exec(src.slice(i)); out.push({ t: "id", v: m[0].toLowerCase() }); i += m[0].length; continue; }
    if ("+-*/%^(),".includes(c)) { out.push({ t: c }); i++; continue; }
    throw new Error(`"${c}" is not allowed. Use numbers, x, a, b, pi, + - * / % ^, brackets and ${FORMULA_FUNCTIONS.slice(0, 6).join(", ")}…`);
  }
  return out;
}

/** Parse to a tree, or throw an Error with a sentence a person can act on. */
export function parseFormula(src) {
  const text = String(src ?? "").trim();
  if (!text) throw new Error("Type a formula. Try tanh(x*3)");
  if (text.length > MAX_EXPR) throw new Error(`Keep it under ${MAX_EXPR} characters.`);
  const toks = tokenize(text); let pos = 0, nodes = 0;
  const peek = () => toks[pos]?.t, take = () => toks[pos++];
  const need = (t, why) => { if (peek() !== t) throw new Error(why); pos++; };
  const bump = (d) => { if (++nodes > MAX_NODES) throw new Error("That formula is too long. Shorten it."); if (d > MAX_DEPTH) throw new Error("Too many brackets inside brackets."); };
  const expr = (d) => { bump(d); let l = term(d + 1); while (peek() === "+" || peek() === "-") { const op = take().t; l = { op, l, r: term(d + 1) }; } return l; };
  const term = (d) => { bump(d); let l = unary(d + 1); while (peek() === "*" || peek() === "/" || peek() === "%") { const op = take().t; l = { op, l, r: unary(d + 1) }; } return l; };
  const unary = (d) => { bump(d); if (peek() === "-") { pos++; return { op: "neg", l: unary(d + 1) }; } if (peek() === "+") { pos++; return unary(d + 1); } return power(d + 1); };
  const power = (d) => { bump(d); const base = atom(d + 1); if (peek() === "^") { pos++; return { op: "^", l: base, r: unary(d + 1) }; } return base; };
  const atom = (d) => {
    bump(d);
    const k = take();
    if (!k) throw new Error("The formula ends too soon.");
    if (k.t === "n") return { num: k.v };
    if (k.t === "(") { const e = expr(d + 1); need(")", "A bracket is not closed."); return e; }
    if (k.t === "id") {
      if (peek() === "(") {
        const f = FUNCS[k.v]; if (!f) throw new Error(`"${k.v}" is not a function here. You can use: ${FORMULA_FUNCTIONS.join(", ")}.`);
        pos++; const args = [];
        if (peek() !== ")") { args.push(expr(d + 1)); while (peek() === ",") { pos++; args.push(expr(d + 1)); } }
        need(")", "A bracket is not closed.");
        if (args.length !== f[0]) throw new Error(`${k.v} takes ${f[0]} value${f[0] === 1 ? "" : "s"}, you gave ${args.length}.`);
        return { fn: f[1], args };
      }
      if (!VARS.has(k.v)) throw new Error(`"${k.v}" is not known. Use x (the sound), a, b (your sliders) or pi.`);
      return { v: k.v };
    }
    throw new Error(`Did not expect "${k.t}" there.`);
  };
  const tree = expr(0);
  if (pos < toks.length) throw new Error(`Did not expect "${toks[pos].t === "n" ? toks[pos].v : toks[pos].v ?? toks[pos].t}" there.`);
  return tree;
}

const ev = (n, s) => {
  if ("num" in n) return n.num;
  if (n.v) return n.v === "pi" ? Math.PI : s[n.v];
  if (n.fn) return n.fn(...n.args.map((a) => ev(a, s)));
  if (n.op === "neg") return -ev(n.l, s);
  const l = ev(n.l, s), r = ev(n.r, s);
  switch (n.op) { case "+": return l + r; case "-": return l - r; case "*": return l * r; case "/": return r === 0 ? 0 : l / r; case "%": return r === 0 ? 0 : l - r * Math.floor(l / r); default: return Math.pow(l, Math.max(-8, Math.min(8, r))); }
};

/** The formula as a function (x, a, b) → number, finite and within ±4 so a wild formula cannot blow the speakers; or an Error. */
export function compileFormula(src) {
  const tree = parseFormula(src), s = { x: 0, a: 0, b: 0 };
  return (x, a = 0, b = 0) => { s.x = x; s.a = a; s.b = b; const y = ev(tree, s); return Number.isFinite(y) ? Math.max(-4, Math.min(4, y)) : 0; };
}

export const CURVE_POINTS = 2049;
/** The formula sampled over -1..1 for a WaveShaperNode (which interpolates between the points). */
export function curveOf(src, a = 0.5, b = 0.5) {
  const f = compileFormula(src), out = new Float32Array(CURVE_POINTS);
  for (let i = 0; i < CURVE_POINTS; i++) out[i] = f((i / (CURVE_POINTS - 1)) * 2 - 1, a, b);
  return out;
}

/** Same text, no error: a formula that does not parse is reported, and the sound passes through unchanged until it does. */
export function checkFormula(src) { try { compileFormula(src); return { ok: true }; } catch (e) { return { ok: false, error: e.message }; } }

export const FORMULA_EXAMPLES = [
  { name: "Soft clip", expr: "tanh(x*3)/tanh(3)", why: "Rounds the peaks off smoothly, like a tube." },
  { name: "Wavefolder", expr: "sin(x*(1+a*7))", why: "Folds the wave back on itself; a adds more folds." },
  { name: "Bit crusher", expr: "floor(x*(2+b*30)+0.5)/(2+b*30)", why: "Rounds to a few steps; b sets how many." },
  { name: "Half-wave", expr: "max(x, 0)*1.5", why: "Cuts the negative half: a buzzy, octave-up edge." },
  { name: "Asymmetric", expr: "tanh(x*3+a)-tanh(a)", why: "Clips one side harder than the other; a sets how lopsided." },
];
