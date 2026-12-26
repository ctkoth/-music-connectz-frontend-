import test from "node:test";
import assert from "node:assert/strict";
import { googleReturn } from "./oauthReturn.js";

test("Google is sent the address it has on its list, and nobody else's address is touched", () => {
  assert.equal(googleReturn("https://www.musicconnectz.net/oauth/callback"), "https://musicconnectz.net/oauth/callback");
  assert.equal(googleReturn("https://musicconnectz.net/oauth/callback"), "https://musicconnectz.net/oauth/callback");
  assert.equal(googleReturn("http://localhost:5174/oauth/callback"), "http://localhost:5174/oauth/callback");
  assert.equal(googleReturn("https://bodiez.musicconnectz.net/oauth/callback"), "https://bodiez.musicconnectz.net/oauth/callback");
});
