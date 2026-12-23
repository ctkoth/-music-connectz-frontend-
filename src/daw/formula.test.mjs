import test from "node:test";
import assert from "node:assert/strict";
import { compileFormula, curveOf, checkFormula, parseFormula, FORMULA_EXAMPLES, CURVE_POINTS, MAX_EXPR } from "./formula.js";

test("arithmetic follows the usual order and brackets", () => {
  const f = (s, x = 0.5, a = 0.2, b = 0.7) => compileFormula(s)(x, a, b);
  assert.equal(f("1+2*3"), 4 > 4 ? 0 : Math.min(4, 7));         // clamped to +4: 7 is out of range, 4 is the ceiling
  assert.equal(f("(1+2)*x"), 1.5);
  assert.equal(f("-x"), -0.5); assert.equal(f("2^3^0"), 2);       // 3^0 = 1 first (right to left), so 2^1
  assert.equal(f("x*a+b"), 0.5 * 0.2 + 0.7);
  assert.ok(Math.abs(f("pi") - Math.PI) < 1e-12 || f("pi") === 3.141592653589793);
  assert.equal(f("7 % 3"), 1); assert.equal(f("x/0"), 0);
});
test("the functions work and take the right number of values", () => {
  assert.ok(Math.abs(compileFormula("tanh(x*3)/tanh(3)")(1) - 1) < 1e-12);
  assert.equal(compileFormula("max(x, 0)")(-0.4), 0); assert.equal(compileFormula("min(x, 0.1)")(0.4), 0.1);
  assert.equal(compileFormula("floor(x*4+0.5)/4")(0.3), 0.25);
  assert.equal(checkFormula("sin(x, a)").ok, false);
});
test("nothing outside the little language is accepted", () => {
  for (const bad of ["constructor", "alert(1)", "x; y", "x = 1", "this.x", "process", "Math.sin(x)", "x[0]", "`x`", "\"x\"", "x ? 1 : 2", "(x", "x)", "", "   ", "1 +", "foo(x)", "x" + "+x".repeat(MAX_EXPR)]) {
    const r = checkFormula(bad); assert.equal(r.ok, false, bad); assert.ok(r.error && r.error.length > 3, bad);
  }
});
test("a wild formula stays finite and inside ±4", () => {
  for (const s of ["exp(x*100)", "1/x", "log(x)", "pow(x, 8)*1000", "tan(x*1000)"]) for (const x of [-1, -0.3, 0, 1e-12, 0.9]) { const y = compileFormula(s)(x, 0.5, 0.5); assert.ok(Number.isFinite(y) && Math.abs(y) <= 4, `${s} @ ${x} = ${y}`); }
});
test("a curve has the right size and every example is valid", () => {
  const c = curveOf("x", 0.5, 0.5);
  assert.equal(c.length, CURVE_POINTS); assert.equal(c[0], -1); assert.equal(c[CURVE_POINTS - 1], 1); assert.ok(Math.abs(c[(CURVE_POINTS - 1) / 2]) < 1e-6);
  for (const e of FORMULA_EXAMPLES) assert.ok(checkFormula(e.expr).ok, e.name);
  assert.throws(() => parseFormula("1+"), /ends too soon/);
});
