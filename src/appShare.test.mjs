import test from "node:test";
import assert from "node:assert/strict";
import { installAppShare } from "./appShare.js";

const cap = (platform, plugin) => ({ getPlatform: () => platform, isPluginAvailable: (n) => plugin && n === "Share" });

test("an APK with the plugin gets navigator.share, and it passes the link on", async () => {
  const sent = [];
  const nav = {};
  const load = async () => ({ Share: { share: async (x) => sent.push(x) } });
  assert.equal(installAppShare({ cap: cap("android", true), nav, load }), true);
  await nav.share({ title: "T", text: "hi", url: "https://musicconnectz.net/sing" });
  assert.equal(sent[0].url, "https://musicconnectz.net/sing");
});

test("an older APK, a browser and iOS are left alone", () => {
  for (const c of [cap("android", false), cap("web", true), cap("ios", true)]) {
    const nav = {};
    assert.equal(installAppShare({ cap: c, nav }), false);
    assert.equal(nav.share, undefined);
  }
});
