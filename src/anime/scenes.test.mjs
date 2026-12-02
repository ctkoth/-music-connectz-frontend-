import test from "node:test";
import assert from "node:assert/strict";
import { CAPTION_MAX, MAX_SCENES, cleanScenes, fitCaption, moveScene, readSeconds, sceneFromVideo, scenesFromPage, toVideoItems, totalSeconds } from "./scenes.js";

const page = { title: "Roof", panels: [
  { n: 1, image: "/a.png", dialogue: [{ who: "Lou", line: "Not today." }, { who: "Kat", line: "Then when, exactly, if not now on this roof?" }] },
  { n: 2, image: "/b.png", dialogue: [] },
  { n: 3, image: "", dialogue: [{ who: "Lou", line: "undrawn" }] },
] };

test("a drawn panel is one beat per line, an undrawn one is left out, zoom alternates", () => {
  const s = scenesFromPage(page);
  assert.equal(s.length, 3);
  assert.deepEqual(s.map((x) => x.url), ["/a.png", "/a.png", "/b.png"]);
  assert.equal(s[0].caption, "Lou: Not today.");
  assert.deepEqual(s.map((x) => x.motion), ["in", "in", "out"]);
  assert.ok(s[1].seconds > s[0].seconds);                 // a longer line stays up longer
  assert.equal(s[2].caption, "");
});

test("a page drawn as one image becomes its own beats", () => {
  const s = scenesFromPage({ title: "P", page_image: "/page.png", panels: [{ n: 1, image: "", dialogue: [{ who: "A", line: "hi" }, { who: "B", line: "yo" }] }] });
  assert.deepEqual(s.map((x) => [x.url, x.caption]), [["/page.png", "A: hi"], ["/page.png", "B: yo"]]);
});

test("a caption never passes VideoZ's limit, and is cut at a word", () => {
  const long = "word ".repeat(40);
  const c = fitCaption(long);
  assert.ok(c.length <= CAPTION_MAX);
  assert.ok(c.endsWith("…"));
  assert.equal(fitCaption("short"), "short");
});

test("reading time stays between 2 and 8 seconds", () => {
  assert.equal(readSeconds("hi"), 2);
  assert.equal(readSeconds("word ".repeat(50)), 8);
});

test("storage junk is repaired, and the hand-off carries timing, move and subtitle", () => {
  const s = cleanScenes([{ kind: "image", url: "/a.png", seconds: 999, motion: "spin", caption: "x" }, { kind: "evil", url: "/x" }, null,
    sceneFromVideo({ url: "/v.mp4", name: "Piece", seconds: 24 })]);
  assert.equal(s.length, 2);
  assert.equal(s[0].seconds, 20);
  assert.equal(s[0].motion, "none");
  assert.equal(totalSeconds(s), 44);
  const items = toVideoItems(s);
  assert.deepEqual(items[0], { url: "/a.png", name: "", kind: "image", seconds: 20, motion: undefined, text: "x" });
  assert.deepEqual(items[1], { url: "/v.mp4", name: "Piece", kind: "video" });
  assert.equal(toVideoItems(Array.from({ length: 100 }, () => s[0])).length, MAX_SCENES);
  assert.deepEqual(moveScene([1, 2, 3], 0, 1), [2, 1, 3]);
  assert.deepEqual(moveScene([1, 2, 3], 0, -1), [1, 2, 3]);
});

// ── AnimeZ: copy, stills and the DirectZ format fit ────────────────────────────
import { SECONDS, duplicateScene, formatFit, setStills } from "./scenes.js";

test("a copied scene sits straight after the original and has its own id", () => {
  const a = { id: "a", kind: "image", url: "u", name: "n", seconds: 3, motion: "in", caption: "" };
  const b = { ...a, id: "b" };
  const out = duplicateScene([a, b], 0);
  assert.equal(out.length, 3);
  assert.equal(out[1].url, a.url);
  assert.notEqual(out[1].id, a.id);
  assert.equal(out[2].id, "b");
  assert.equal(duplicateScene([a], 5).length, 1, "a copy of a scene that is not there is no copy");
});

test("setStills changes pictures only, clamped to the still range, and leaves videos their own length", () => {
  const still = { id: "s", kind: "image", url: "u", seconds: 3 };
  const clip = { id: "v", kind: "video", url: "v", seconds: 12.5 };
  const out = setStills([still, clip], 99);
  assert.equal(out[0].seconds, SECONDS.max);
  assert.equal(out[1].seconds, 12.5);
  assert.equal(setStills([still], 0)[0].seconds, SECONDS.min);
});

test("formatFit reads the episode's length against the server's formats, in shots times one shot's seconds", () => {
  const formats = [
    { key: "promptz", label: "PromptZ", max: 1 },
    { key: "reelz", label: "ReelZ", max: 8 },
    { key: "episodez", label: "EpisodeZ", max: 24 },
    { key: "moviez", label: "MovieZ", max: 60 },
  ];
  assert.equal(formatFit(30, formats, 8).fits.key, "reelz", "30 s is the shortest format that holds it");
  assert.equal(formatFit(8, formats, 8).fits.key, "promptz");
  assert.equal(formatFit(400, formats, 8).fits.key, "moviez");
  const over = formatFit(600, formats, 8);
  assert.equal(over.fits, null);
  assert.equal(over.longest, 480);
  assert.equal(over.over, 120);
  assert.deepEqual(formatFit(10, [], 8), { fits: null, over: 0, longest: 0 }, "no formats served means no claim");
});

// ── Time pictures by their subtitles, and a picture from elsewhere ───────────
import { sceneFromImage, timeByReading } from "./scenes.js";

test("timing pictures by their subtitles leaves unsubtitled pictures and every video alone", () => {
  const long = { id: "a", kind: "image", url: "u", name: "n", seconds: 3, motion: "in", caption: "Ruby: We have to go now, before the rain starts and the stairs get slippery." };
  const bare = { id: "b", kind: "image", url: "u", name: "n", seconds: 3, motion: "in", caption: "" };
  const clip = { id: "c", kind: "video", url: "v", name: "v", seconds: 12.5, motion: "none", caption: "A caption" };
  const out = timeByReading([long, bare, clip]);
  assert.ok(out[0].seconds > 3 && out[0].seconds <= SECONDS.max, "a long subtitle is held longer");
  assert.equal(out[1].seconds, 3);
  assert.equal(out[2].seconds, 12.5);
});

test("a picture from elsewhere becomes a still scene that can be moved and captioned like any other", () => {
  const s = sceneFromImage({ url: "/x.png", name: "Cover" });
  assert.equal(s.kind, "image");
  assert.equal(s.url, "/x.png");
  assert.equal(s.seconds, SECONDS.still);
  assert.equal(s.caption, "");
  assert.ok(s.id);
});

// ── Undo for structural changes ───────────────────────────────────────────────
import { pushUndo, structureKey } from "./scenes.js";

test("a caption or length change keeps the same structure; adding, removing or moving a scene changes it", () => {
  const a = { id: "a", kind: "image", url: "u", name: "n", seconds: 3, motion: "in", caption: "" };
  const b = { ...a, id: "b" };
  assert.equal(structureKey([a, b]), structureKey([{ ...a, caption: "hi", seconds: 9 }, b]), "editing one scene is not structural");
  assert.notEqual(structureKey([a, b]), structureKey([b, a]), "moving is structural");
  assert.notEqual(structureKey([a, b]), structureKey([a]), "removing is structural");
});

test("the undo stack keeps the last steps, newest first, and never more than its limit", () => {
  let st = [];
  for (let i = 0; i < 35; i++) st = pushUndo(st, [{ id: String(i) }]);
  assert.equal(st.length, 30);
  assert.equal(st[0][0].id, "34", "the newest step is first");
});
