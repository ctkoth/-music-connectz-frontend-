import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { APP_BOOKS } from "./appBooks.js";
import { BOOKS, SPOT, profileSteps } from "./profileSpots.js";
import { COACH_BOOKS } from "./bookSkills.js";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const files = (d) => readdirSync(new URL(d, import.meta.url), { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(`${d}${f.name}/`) : /\.jsx$/.test(f.name) ? [join(d, f.name)] : []));

test("every app leads to books", () => {
  const app = read("./App.jsx");
  const tabs = [...app.slice(app.indexOf("const ALL_TABS = ["), app.indexOf("\n];", app.indexOf("const ALL_TABS = ["))).matchAll(/\bkey: "([^"]+)", label:/g)].map((m) => m[1]);
  assert.ok(tabs.length > 90);
  assert.deepEqual(tabs.filter((k) => k !== "bookz" && !APP_BOOKS[k]), []);
  assert.deepEqual(Object.keys(APP_BOOKS).filter((k) => !tabs.includes(k)), []);
});

test("a row names one shelf or one subject that exists", () => {
  for (const to of [...Object.values(APP_BOOKS), ...Object.values(BOOKS).flat(2).filter((x) => typeof x === "object")]) {
    assert.equal(!!to.genre + !!to.persona, 1);
    if (to.persona) assert.ok(COACH_BOOKS[to.persona] || to.persona === "substancez", to.persona);
  }
});

test("every part of ProfileZ has a place on the screen and books about it", () => {
  const all = files("./").map((f) => read(`./${f}`)).join("\n");
  for (const [k, [, target]] of Object.entries(SPOT)) assert.ok(all.includes(`data-tour="${target}"`), `${k}: no anchor ${target}`);
  for (const k of Object.keys(SPOT)) if (!["photo", "links"].includes(k)) assert.ok(all.includes(`<BooksAbout about="${k}"`), `${k}: no books button`);
});

test("OnboardZ adds each part once, and the Play build leaves out what it does not show", () => {
  const items = Object.keys(SPOT).map((key) => ({ key }));
  assert.deepEqual(profileSteps(items).map((i) => i.key).filter((k) => ["personality", "nationalities", "sign"].includes(k)), []);
  const play = profileSteps(items, { sensitive: false, health: false }).map((i) => i.key);
  assert.deepEqual(play, ["photo", "bio", "details", "links", "seeking", "languages"]);
});

test("the PoliticZ test keeps nothing and reports nothing", () => {
  const src = read("./components/PoliticZTest.jsx");
  assert.doesNotMatch(src, /localStorage|sessionStorage|track\(|auth: true/);
  assert.equal(src.match(/auth: false/g).length, 2);
});
