import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { aiExcerpt, aiRef, aiWords, EXCERPT_MAX } from "./reportAi.js";

test("the AI's sentences are kept, and ids, links, numbers and file data are not", () => {
  const said = aiWords({ id: "x1", verdict: "Too loud", scores: { mix: { score: 4, why: "It clips", how: "Turn it down" } },
    image: "data:image/png;base64,AAAA", share_url: "https://a.b", tips: ["Too loud", "blob:zzz"] });
  assert.equal(said, "Too loud\nIt clips\nTurn it down");
});

test("the file's address survives the cap, and data held in the browser is not an address", () => {
  const long = aiExcerpt("b".repeat(9000), "https://x.y/clip.mp4");
  assert.equal(long.length, EXCERPT_MAX);
  assert.ok(long.endsWith("File: https://x.y/clip.mp4"));
  for (const bad of ["data:image/png;base64,AA", "blob:abc", "javascript:alert(1)", "//evil.example/x", null]) assert.equal(aiExcerpt("hi", bad), "hi");
});

test("an answer is named by its id, or by its words when it has none", () => {
  assert.equal(aiRef("bookz", 12, "x"), "ai:bookz:12");
  assert.equal(aiRef("keyz", null, "hello"), aiRef("keyz", "", "hello"));
  assert.notEqual(aiRef("keyz", null, "hello"), aiRef("keyz", null, "other"));
});

// (DirectZ rates a video but shows none of the words, so it has nothing to report.)
// Both stores ask that AI output can be reported where it is shown. A screen that loses its button fails here.
test("every screen that shows what the AI made has the report button", () => {
  const screens = ["apps/BookZ", "apps/VideoConnectZ", "apps/AnimeConnectZ", "apps/MangaZ", "apps/InstrumentalConnectZ", "apps/ImageConnectZ",
    "apps/ImageZ", "apps/LookmaxZ", "apps/SentenceZ", "apps/KeyConnectZ", "apps/VoiceZ", "apps/BodieZ", "apps/BossTake",
    "components/BodieZAI", "components/DesignCoach", "components/ImageScore", "components/InstrumentalInspiration", "components/SentenceInspiration",
    "components/MixAI", "components/ShotDirector", "components/StitchedMusicVideo", "components/Inspiration", "components/CoachUpgrades",
    "components/Horoscope", "components/InventoryZ", "components/LookShare", "daw/StagePanel"];
  for (const s of screens) assert.match(readFileSync(new URL(`./${s}.jsx`, import.meta.url), "utf8"), /<ReportAI\b/, s);
});
