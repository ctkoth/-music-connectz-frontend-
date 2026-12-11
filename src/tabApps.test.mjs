// The apps inside each tab (Corey's "+" lines) and the address each tab opens at. Every door has to lead somewhere real,
// and an app that is not built has to say so instead of borrowing a live app's words.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { TAB_APPS, appsFor, openPlan, SOON, LIVE, STATUS_LABEL } from "./tabApps.js";
import { slugFor, pathFor } from "./tabPaths.js";
import { ICON_DEFAULTS } from "./iconManifest.js";

const here = (p) => new URL(p, import.meta.url);
const appSrc = readFileSync(here("./App.jsx"), "utf8");
const start = appSrc.indexOf("const TABS = [");
const tabKeys = [...appSrc.slice(start, appSrc.indexOf("\n];", start)).matchAll(/key: "([a-z0-9_]+)"/g)].map((m) => m[1]);
const tabs = new Set(tabKeys);
const registry = new Set([...readFileSync(here("./IconImg.jsx"), "utf8").matchAll(/^\s*"([^"]+\.(?:png|jpg|webp))":/gm)].map((m) => m[1]));
const all = Object.entries(TAB_APPS).flatMap(([tab, list]) => list.map((a) => ({ tab, ...a })));

// Icons Corey has not supplied. This list is the debt: it must shrink, and a name here that now resolves fails the test.
const NO_ART_YET = new Set(["incognito.png", "security.png"]);

test("every tab that holds apps is a real tab", () => {
  for (const k of Object.keys(TAB_APPS)) assert.ok(tabs.has(k), `${k} is not a tab`);
});

test("every Open button leads to a real tab, and an app that is not built has none", () => {
  for (const a of all) {
    const plan = openPlan(a);
    if (a.status === SOON) { assert.equal(plan, null, `${a.key} is not built and must offer no door`); continue; }
    assert.ok(plan && tabs.has(plan.tab), `${a.key} opens ${plan?.tab}, which is not a tab`);
  }
});

test("a landing spot is an anchor that exists", () => {
  const src = readdirSync(here("./apps/")).map((f) => f).concat(["PersonalitieZ.jsx"]);
  const text = [
    ...readdirSync(here("./apps/")).map((f) => readFileSync(here(`./apps/${f}`), "utf8")),
    readFileSync(here("./PersonalitieZ.jsx"), "utf8"),
  ].join("\n");
  for (const a of all) if (a.target) assert.ok(text.includes(`data-tour="${a.target}"`), `${a.key} lands on ${a.target}, which is not drawn anywhere`);
  assert.ok(src.length);
});

test("every app icon resolves, or is on the list of art still owed", () => {
  for (const a of all) {
    const resolves = !!(ICON_DEFAULTS[a.icon] || registry.has(a.icon));
    if (NO_ART_YET.has(a.icon)) assert.ok(!resolves, `${a.icon} now has art: take it off NO_ART_YET`);
    else assert.ok(resolves, `${a.key}: ${a.icon} has no art and no registry entry`);
  }
});

test("a line is in Corey's voice, has an emoji, and quotes no price", () => {
  for (const a of all) {
    assert.ok(a.line.length > 60, `${a.key}: too short to say what it is`);
    assert.match(a.line, /\p{Extended_Pictographic}|\u20E3/u, `${a.key}: no emoji`);
    assert.doesNotMatch(a.line, /\$\s?\d|\d\s?(🍥|⚡|🏷️|💵)/u, `${a.key}: a price belongs on the control, not in a description`);
    if (a.status === SOON) assert.match(a.line, /not built yet/i, `${a.key} is not built and the line must say so`);
    if (a.status === LIVE) assert.doesNotMatch(a.line, /not built yet/i, `${a.key} is live but says it is not built`);
  }
  assert.ok(STATUS_LABEL[SOON]);
});

test("an app is listed once per tab", () => {
  for (const [tab, list] of Object.entries(TAB_APPS)) {
    const keys = list.map((a) => a.key);
    assert.equal(new Set(keys).size, keys.length, `${tab} lists an app twice`);
  }
  assert.deepEqual(appsFor("nope"), []);
});

// Addresses. Corey's examples: /battle /sing /game /setting /lilith /Trumptoupee. A tab named ...Z opens at the name without the Z.
test("a tab opens at its name without the Z, and no two tabs share an address", () => {
  const expect = { battlez: "battle", singz: "sing", gamez: "game", settingz: "setting", lilith: "lilith", trumptoupee: "trumptoupee" };
  for (const [k, slug] of Object.entries(expect)) { assert.ok(tabs.has(k), k); assert.equal(slugFor(k), slug); assert.equal(pathFor(k), `/${slug}`); }
  const slugs = tabKeys.map(slugFor);
  assert.equal(new Set(slugs).size, slugs.length, "two tabs share an address");
  assert.equal(pathFor("toolz"), "/", "home stays the bare domain");
});
