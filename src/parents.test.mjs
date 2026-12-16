import test from "node:test";
import assert from "node:assert/strict";
import { parentsOf, parentFor, rememberParent, recalledParent } from "./parents.js";
import { TOOLZ_MENU } from "./toolzMenuData.js";
import { FOCUS_COACHES } from "./focus.js";

test("every coach's parent is SkillZ, the group that holds the coaches", () => {
  for (const k of FOCUS_COACHES) assert.equal(parentFor(k), "SkillZ", k);
});

test("a catch-all parent (ToolZ, GroupZ) is only the answer when nothing narrower holds the app", () => {
  const menu = { ToolZ: [{ key: "a" }, { key: "b" }], Narrow: [{ key: "a" }] };
  assert.deepEqual(parentsOf("a", menu), ["Narrow", "ToolZ"]);
  assert.equal(parentFor("a", null, menu), "Narrow");
  assert.equal(parentFor("b", null, menu), "ToolZ");
});

test("the parent the member came from wins, but only if it really holds the app", () => {
  const menu = { ToolZ: [{ key: "a" }], Narrow: [{ key: "a" }] };
  assert.equal(parentFor("a", "ToolZ", menu), "ToolZ");
  assert.equal(parentFor("a", "Elsewhere", menu), "Narrow");
});

test("an app under no category gets no button, and a category's own entry is not its child", () => {
  assert.equal(parentFor("nope"), null);
  assert.equal(parentFor(""), null);
  const menu = { SkillZ: [{ key: "skillz", category: "SkillZ" }] };
  assert.deepEqual(parentsOf("skillz", menu), []);
});

test("a tile that points at another tab is found by that tab", () => {
  const menu = { SocialiZeZ: [{ key: "socialiZeZ", tab: "social" }] };
  assert.equal(parentFor("social", null, menu), "SocialiZeZ");
});

test("every parent offered is a real category", () => {
  for (const cat of Object.keys(TOOLZ_MENU)) assert.ok(Array.isArray(TOOLZ_MENU[cat]));
});

test("remembering is per app and survives unreadable storage", () => {
  const mem = new Map();
  const s = { setItem: (k, v) => mem.set(k, v), getItem: (k) => mem.get(k) ?? null };
  rememberParent("singz", "SkillZ", s);
  assert.equal(recalledParent("singz", s), "SkillZ");
  assert.equal(recalledParent("rapz", s), null);
  const broken = { setItem() { throw new Error("x"); }, getItem() { throw new Error("x"); } };
  rememberParent("singz", "SkillZ", broken);
  assert.equal(recalledParent("singz", broken), null);
});

test("the shell draws the button above the app's intro card, and the menu takes the handed-over parent", async () => {
  const { readFileSync } = await import("node:fs");
  const app = readFileSync(new URL("./App.jsx", import.meta.url), "utf8");
  assert.ok(app.indexOf("<ParentButton tab={tab} />") > 0 && app.indexOf("<ParentButton tab={tab} />") < app.indexOf("<AppIntro tab={tab}"));
  const menu = readFileSync(new URL("./components/ToolZMenu.jsx", import.meta.url), "utf8");
  assert.match(menu, /onHandoff\('toolz'/);
});

import fs from "node:fs";

test("the parent button wears the parent's own icon, read from the same list the menu draws", () => {
  const btn = fs.readFileSync(new URL("./components/ParentButton.jsx", import.meta.url), "utf8");
  assert.match(btn, /CATEGORY_ICON_KEY\[parent\]/);
  assert.match(btn, /from "\.\.\/toolzMenuData\.js"/);
  const data = fs.readFileSync(new URL("./toolzMenuData.js", import.meta.url), "utf8");
  for (const cat of ["SkillZ", "StudioZ", "ToolZ", "BodieZ"]) assert.match(data, new RegExp(`${cat}: "[a-z_.]+\\.png"`));
  const menu = fs.readFileSync(new URL("./components/ToolZMenu.jsx", import.meta.url), "utf8");
  assert.doesNotMatch(menu, /const CATEGORY_ICON_KEY/);
});

test("the header bubble shows the member's own photo and falls back, never to a stranger", () => {
  const app = fs.readFileSync(new URL("./App.jsx", import.meta.url), "utf8");
  assert.match(app, /useMyAvatar\(\)/);
  assert.match(app, /\[uploaded, user\?\.avatar_url\]/);
  assert.match(app, /resetMyAvatar\(\)/);
  const prof = fs.readFileSync(new URL("./apps/ProfileZ.jsx", import.meta.url), "utf8");
  assert.equal((prof.match(/setMyAvatar\(/g) || []).length, 3);
});

import { historyReach, noteMove, resetReach } from "./navReach.js";

test("back and forward are enabled only where the history has somewhere to go", () => {
  resetReach();
  assert.deepEqual(historyReach({ idx: 0 }, noteMove(0, "POP")), { canBack: false, canForward: false });
  assert.deepEqual(historyReach({ idx: 2 }, noteMove(2, "PUSH")), { canBack: true, canForward: false });
  // going back leaves the entry ahead; a fresh push ends it
  assert.deepEqual(historyReach({ idx: 1 }, noteMove(1, "POP")), { canBack: true, canForward: true });
  assert.deepEqual(historyReach({ idx: 2 }, noteMove(2, "POP")), { canBack: true, canForward: false });
  noteMove(2, "POP"); noteMove(1, "POP");
  assert.equal(historyReach({ idx: 2 }, noteMove(2, "PUSH")).canForward, false);
  assert.deepEqual(historyReach(null, 0), { canBack: false, canForward: false });
  resetReach();
});

test("the nav row is the browser's own history and sits above the app, never inside a standalone shell", () => {
  const btn = fs.readFileSync(new URL("./components/ParentButton.jsx", import.meta.url), "utf8");
  assert.match(btn, /navigate\(-1\)/);
  assert.match(btn, /navigate\(1\)/);
  assert.match(btn, /if \(IN_SHELL\) return null/);
});

test("an app that is also its own category has the homepage as its parent, drawn as the logo", async () => {
  const { isSelfParent } = await import("./parents.js");
  assert.equal(isSelfParent("bodiez", "BodieZ"), true);
  assert.equal(isSelfParent("singz", "SkillZ"), false);
  assert.equal(isSelfParent("", "BodieZ"), false);
  const fs = (await import("node:fs")).default;
  const btn = fs.readFileSync(new URL("./components/ParentButton.jsx", import.meta.url), "utf8");
  assert.match(btn, /data-parent-button="home"/);
  assert.match(btn, /src=\{LOGO\}/);
});

test("GuideZ is the top-right button on every public page and the signed-in header, and the logo is the way home", async () => {
  const fs = (await import("node:fs")).default;
  const read = (f) => fs.readFileSync(new URL(f, import.meta.url), "utf8");
  for (const f of ["./GuidePage.jsx", "./Landing.jsx", "./auth/AuthShell.jsx", "./apps/TrialTake.jsx", "./apps/PublicPost.jsx",
    "./apps/PublicProfile.jsx", "./apps/PublicBattle.jsx", "./apps/PublicLesson.jsx", "./apps/PublicPlaylist.jsx", "./apps/PublicOffer.jsx",
    "./apps/PublicShared.jsx", "./apps/ScoreCard.jsx", "./apps/PersonalityTest.jsx", "./apps/BodieZTrial.jsx", "./App.jsx"]) {
    assert.match(read(f), /<GuideZLink/, f);
  }
  for (const f of ["./apps/Explore.jsx", "./apps/RateInvite.jsx", "./apps/LookSample.jsx"]) assert.match(read(f), /<SiteBar/, f);
  const app = read("./App.jsx");
  assert.match(app, /data-home-logo/);
  assert.match(app, /flex shrink-0 items-center gap-2"\s+title="Music ConnectZ — home"/);
  const g = read("./components/GuideZLink.jsx");
  assert.doesNotMatch(g, /App\.jsx|api\.js/, "the trial door renders this without the app shell");
});
