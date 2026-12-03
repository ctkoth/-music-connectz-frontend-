import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BUILDS } from "./downloadBuilds.js";

const member = readFileSync(new URL("./apps/MembershipZ.jsx", import.meta.url), "utf8");

test("every member on an Android phone is offered the .apk, from the one shared list, and nobody on a computer (Corey: take the apk off desktop)", () => {
  assert.ok(BUILDS.some((b) => b.key === "android" && b.href.endsWith("MusicConnectZ.apk")));
  assert.ok(member.includes('{ANDROID_BUILD && detectPlatform() === "android" && ('), "only where it installs");
  assert.ok(!member.includes('mine === "statz" && ANDROID_BUILD'), "not gated to StatZ");
  assert.ok(!member.includes("on this computer"), "no longer worded for a computer");
  assert.ok(member.includes("ANDROID_BUILD.href"), "the address is read from downloadBuilds.js, never retyped");
});

test("the offer does not claim the file is a paid perk: it says free, and that it is in SpecZ for everyone", () => {
  const block = member.slice(member.indexOf("ANDROID_BUILD &&"), member.indexOf("ANDROID_BUILD &&") + 1500);
  assert.ok(block.includes("Free"));
  assert.ok(block.includes("SpecZ for every member"));
});
