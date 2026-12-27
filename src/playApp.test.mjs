import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { detect, playHas, PLAY_TABS, sellsHere, setPlayForTest, tidyAddress } from "./playApp.js";
import { FOCUS_COACHES } from "./focus.js";
import { HIDE_DOWNLOADS, HIDE_PURCHASES, HIDE_SENSITIVE } from "./platform.js";
import { aabOnDesktop, buildsFor, recommendedBuild } from "./downloadBuilds.js";

const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
const win = (search = "", referrer = "", kept = {}) => ({
  location: { search, href: `https://www.musicconnectz.net/rap${search}` }, document: { referrer },
  history: { state: null, replaceState(_s, _t, u) { this.url = u; } },
  sessionStorage: { getItem: (k) => kept[k] || null, setItem: (k, v) => { kept[k] = v; } }, kept,
});

test("the Play app is known by its address or by who opened the page, and remembered for this tab", () => {
  assert.equal(detect(win("?app=play")), true);
  assert.equal(detect(win("", "android-app://net.musicconnectz.app/")), true);
  const w = win("?app=play");
  detect(w);
  assert.equal(detect(win("", "", w.kept)), true);
});

test("the website, another app and a search result are not the Play app", () => {
  for (const r of ["", "https://www.google.com/", "android-app://com.google.android.gm/", "android-app://net.musicconnectz.bodiez/",
    "android-app://net.musicconnectz.application/"]) assert.equal(detect(win("", r)), false, r);
  assert.equal(detect(win("?app=other")), false);
  assert.equal(detect(null), false);
});

test("the marker comes off the address and the rest of it stays", () => {
  const w = win("?app=play&omviardz=1");
  tidyAddress(w);
  assert.equal(w.history.url, "/rap?omviardz=1");
});

test("nothing that takes money goes out of the Play app, and everything else does", () => {
  for (const p of ["/api/economy/statz/checkout/", "/api/economy/premium/checkout/", "/api/economy/founding/checkout/", "/api/economy/checkout/stripe/",
    "/api/economy/membership/upgrade/", "/api/economy/energy/buy/", "/api/economy/promptz/buy/", "/api/economy/postz/12/sale/",
    "/api/economy/beatz/3/purchase/", "/api/economy/merch/4/buy/", "/api/economy/merch/shop/4/buy/", "/api/economy/autotopup/"]) {
    assert.ok(sellsHere(p, "POST", true), p);
    assert.ok(!sellsHere(p, "POST", false), p);
    assert.ok(!sellsHere(p, "GET", true), p);
  }
  // Paying with earned 🍥, scoring a take, cancelling a plan and getting money back all still work.
  for (const p of ["/api/economy/membership/spinaz/", "/api/economy/promptz/convert/", "/api/singz/coach/", "/api/economy/membership/plan/",
    "/api/economy/membership/refund/"]) assert.ok(!sellsHere(p, "POST", true), p);
});

test("every checkout MembershipZ posts to is on the list", () => {
  const seen = read("./apps/MembershipZ.jsx").match(/\/api\/economy\/[a-z]+\/checkout\//g);
  assert.ok(seen.length >= 3);
  seen.forEach((p) => assert.ok(sellsHere(p, "POST", true), p));
});

test("the Play app holds every coach, and only tabs that exist", () => {
  FOCUS_COACHES.forEach((k) => assert.ok(playHas(k, true), k));
  const real = new Set([...read("./App.jsx").matchAll(/key: "([a-z0-9]+)"/g)].map((m) => m[1]));
  PLAY_TABS.forEach((k) => assert.ok(real.has(k), k));
  for (const k of ["vybez", "lookmaxz", "substancez", "gamez", "merchz", "beatz", "specz", "healthz"]) assert.ok(!playHas(k, true), k);
  assert.ok(playHas("vybez", false));
});

test("inside it: no plans for money, no sensitive questions, no other way to install", () => {
  setPlayForTest(true);
  assert.ok(HIDE_PURCHASES() && HIDE_SENSITIVE() && HIDE_DOWNLOADS());
  assert.deepEqual([buildsFor("android"), recommendedBuild(), aabOnDesktop("win")], [[], null, false]);
  setPlayForTest(false);
  assert.ok(!HIDE_PURCHASES() && !HIDE_SENSITIVE() && !HIDE_DOWNLOADS() && buildsFor("android").length > 0);
});
