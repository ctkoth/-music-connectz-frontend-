import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { ABOUT, PENDING, aboutFor, markSeen, readSeen } from "./appAbout.js";
import { FOCUS_COACHES, FOCUS_SUPPORT, HOME_APPS } from "./focus.js";

const app = fs.readFileSync(new URL("./App.jsx", import.meta.url), "utf8");
const TABS = new Set([...app.matchAll(/key: "([a-z0-9]+)", label:/g)].map((m) => m[1]));

test("every description is for a real app, and says all four things", () => {
  for (const [key, a] of Object.entries(ABOUT)) {
    assert.ok(TABS.has(key), `${key} is not a tab`);
    for (const f of ["does", "gets"]) assert.ok(typeof a[f] === "string" && a[f].length > 20, `${key}.${f}`);
    assert.ok(typeof a.cost === "string" && a.cost.length >= 5, `${key}.cost`);   // "Free." is a whole answer
    assert.ok(Array.isArray(a.next) && a.next.length > 0, `${key} leads nowhere`);
  }
});

test("where an app leads is a real app, and never itself", () => {
  for (const [key, a] of Object.entries(ABOUT)) for (const n of a.next) {
    assert.ok(TABS.has(n), `${key} → ${n} is not a tab`);
    assert.notEqual(n, key, `${key} leads to itself`);
  }
});

test("every app a newcomer is offered up front says what it does, or is listed as still to do", () => {
  const offered = new Set([...FOCUS_COACHES, ...FOCUS_SUPPORT, ...HOME_APPS, "videoconnectz", "videoz", "collabz", "battlez", "venuez", "social", "intelligencez"]);
  for (const key of offered) assert.ok(ABOUT[key] || PENDING.includes(key), `${key} has no description`);
  for (const key of PENDING) assert.ok(!ABOUT[key], `${key} is described now: take it off PENDING`);
});

test("a cost line never types a number: prices and limits are the server's", () => {
  for (const [key, a] of Object.entries(ABOUT)) assert.ok(!/\d/.test(a.cost), `${key}: ${a.cost}`);
});

test("the two video apps say which one edits and which one generates, and point at each other", () => {
  assert.match(ABOUT.videoz.does, /edits what you already have/);
  assert.match(ABOUT.videoconnectz.does, /NEW video/);
  assert.ok(ABOUT.videoz.next.includes("videoconnectz") && ABOUT.videoconnectz.next.includes("videoz"));
  assert.match(ABOUT.videoconnectz.cost, /handed back in full if the render fails/);
  assert.match(ABOUT.videoz.cost, /^Free\./);
});

test("an unknown app has no card", () => {
  assert.equal(aboutFor("nope"), null);
  assert.ok(aboutFor("videoz"));
});

test("having read a card is remembered per app, survives junk and blocked storage, and is bounded", () => {
  const mem = new Map();
  const store = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  assert.deepEqual(readSeen(store), []);
  assert.deepEqual(markSeen(store, "videoz"), ["videoz"]);
  assert.deepEqual(markSeen(store, "videoz"), ["videoz"]);
  assert.deepEqual(markSeen(store, "postz"), ["videoz", "postz"]);
  mem.set("mcz_about_seen", "{not json");
  assert.deepEqual(readSeen(store), []);
  assert.deepEqual(markSeen({ getItem: () => { throw new Error("blocked"); }, setItem: () => { throw new Error("blocked"); } }, "x"), ["x"]);
  for (let i = 0; i < 300; i++) markSeen(store, `k${i}`);
  assert.ok(readSeen(store).length <= 200);
});
