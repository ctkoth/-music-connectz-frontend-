import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { INNER_PAGES, innerAt, innerPath, innerTabAt } from "./innerPages.js";

const read = (f) => fs.readFileSync(new URL(f, import.meta.url), "utf8");
const app = read("./App.jsx");

test("every inner page has one address, nested under a real tab, that reads back as itself", () => {
  const all = [];
  for (const [tab, list] of Object.entries(INNER_PAGES)) {
    assert.ok(app.includes(`{ key: "${tab}"`), `${tab} is not a tab`);
    for (const { key } of list) {
      const p = innerPath(tab, key);
      assert.match(p, /^\/[a-z]+\/[a-z]+$/);
      assert.equal(innerAt(tab, p), key);
      assert.equal(innerTabAt(p), tab);
      all.push(p);
    }
  }
  assert.equal(new Set(all).size, all.length);
  assert.equal(innerPath("lilith", "today"), "/lilith/today");
  assert.equal(innerPath("bodiez", "sessionz"), "/bodie/session");
});

test("the app's own address, an unknown page and another app are told apart", () => {
  assert.equal(innerAt("lilith", "/lilith"), "");
  assert.equal(innerAt("lilith", "/lilith/nope"), null);
  assert.equal(innerAt("lilith", "/bodie/today"), null);
  assert.equal(innerTabAt("/tool/metz"), null);
});

test("each page listed is really in its app", () => {
  const bodie = read("./apps/BodieZ.jsx"), lilith = read("./lilithTabs.js"), group = read("./apps/GroupZ.jsx"), chat = read("./chat.js");
  for (const { key } of INNER_PAGES.bodiez) assert.ok(bodie.includes(`{ key: "${key}", label:`), key);
  for (const { key, at } of INNER_PAGES.lilith) if (!at) assert.match(lilith, new RegExp(`\\b${key}: "`));
  for (const { key } of INNER_PAGES.groupz) assert.match(group, new RegExp(`\\b${key}: \\{ label`));
  for (const { key } of INNER_PAGES.messagez) assert.ok(chat.includes(`{ key: "${key}"`), key);
});

test("a page that names a picture names one that is registered and on disk", async () => {
  const { ICON_DEFAULTS } = await import("./iconManifest.js");
  const drawn = Object.values(INNER_PAGES).flat().filter((p) => p.icon);
  assert.deepEqual([...new Set(drawn.map((p) => p.key))].sort(), ["badgez", "blocked", "bosssongz", "bosstake", "custom", "fans", "friends", "partners", "progress", "streakz", "stylez"]);
  for (const { key, icon } of drawn) {
    const file = ICON_DEFAULTS[icon] || read("./IconImg.jsx").match(new RegExp(`"${icon.replace(".", "\\.")}": "([^"]+)"`))?.[1];
    assert.ok(file && fs.existsSync(new URL(`../public${file}`, import.meta.url)), key);
  }
});
