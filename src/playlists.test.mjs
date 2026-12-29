import test from "node:test";
import assert from "node:assert/strict";
import { back, current, forward, frameHeight, frameSrc, makeQueue, markBad, nextRepeat, setShuffle, tracksOf, upNext } from "./playQueue.js";
import { addedLine, canHear, cantAdd, linksFrom, openFrom, silentLine } from "./playlists.js";

const T = (n) => Array.from({ length: n }, (_, i) => ({ key: `k${i}`, title: `t${i}` }));
const walk = (q, auto = true) => { const out = []; for (let i = 0; q && i < 50; i++) { out.push(current(q).key); q = forward(q, auto); } return out; };

test("rows become tracks: an album is several, a link nothing plays is none", () => {
  const pl = { id: 7, title: "Set", items: [
    { id: 1, post_id: 5, title: "Album", author: "ann", play: [{ kind: "audio", src: "1", title: "One" }, { kind: "audio", src: "2", title: "Two" }] },
    { id: 2, title: "Tidal", play: [] }, { id: 3, post_id: 6, title: "Song", play: [{ kind: "audio", src: "3", title: "" }] }, { id: 4 }] };
  const t = tracksOf(pl);
  assert.deepEqual(t.map((x) => [x.title, x.item, x.row]), [["One", "post:5", 1], ["Two", "post:5", 1], ["Song", "post:6", 3]]);
  assert.equal(new Set(t.map((x) => x.key)).size, 3);
  assert.deepEqual(tracksOf(null), []);
  assert.equal(makeQueue([]), null);
});

test("plays to the end and stops; repeat goes round; repeat one only by itself", () => {
  assert.deepEqual(walk(makeQueue(T(3), 1)), ["k1", "k2"]);
  assert.equal(walk(makeQueue(T(3), 0, { repeat: "all" })).slice(0, 5).join(), "k0,k1,k2,k0,k1");
  const one = makeQueue(T(3), 0, { repeat: "one" });
  assert.equal(current(forward(one, true)).key, "k0");
  assert.equal(current(forward(one)).key, "k1");
  assert.equal(nextRepeat("one"), "off");
});

test("shuffle plays every song once, keeps the one playing, and gives the order back", () => {
  let n = 0;
  const rnd = () => ((n = (n * 7 + 3) % 11) / 11);
  let q = setShuffle(makeQueue(T(9), 4), true, rnd);
  assert.equal(current(q).key, "k4");
  assert.equal(new Set(walk(q)).size, 9);
  assert.equal(upNext(q).length, 8);
  q = setShuffle(forward(q), false);
  const at = Number(current(q).key.slice(1));
  assert.deepEqual(walk(q), T(9).slice(at).map((t) => t.key));
});

test("a song that won't play is stepped over, both ways, and a broken queue stops", () => {
  let q = forward(markBad(makeQueue(T(3), 1)));
  assert.equal(current(q).key, "k2");
  assert.equal(current(back(q)).key, "k0");
  q = makeQueue(T(3), 0, { repeat: "all" });
  for (let i = 0; i < 3; i++) q = forward(markBad(q)) || null;
  assert.equal(q, null);
});

test("a provider's player opens at the server's address, started, at a size it allows", () => {
  const u = new URL(frameSrc({ provider: "youtube", src: "https://www.youtube-nocookie.com/embed/abc" }, "https://a.b"));
  assert.deepEqual([u.searchParams.get("enablejsapi"), u.searchParams.get("origin")], ["1", "https://a.b"]);
  assert.match(frameSrc({ provider: "soundcloud", src: "https://w.soundcloud.com/player/?url=x&auto_play=false" }), /auto_play=true/);
  assert.equal(frameSrc({ provider: "spotify", src: "https://open.spotify.com/embed/track/1" }), "https://open.spotify.com/embed/track/1");
  assert.equal(frameHeight({ aspect: "16/9" }), 200);
  assert.equal(frameHeight({ height: 380 }), 232);
});

test("pasted links keep their names, once each, and what isn't a link comes back", () => {
  const { links, bad } = linksFrom("My song | https://a.b/1\n\nhttps://a.b/2\nhttps://a.b/2\nhello\nBeat - https://a.b/3");
  assert.deepEqual(links, [{ url: "https://a.b/1", title: "My song" }, { url: "https://a.b/2" }, { url: "https://a.b/3", title: "Beat" }]);
  assert.deepEqual(bad, ["hello"]);
  assert.equal(addedLine({ added: 2, twice: 1, refused: [] }), "2 tracks added. 1 already in here, left as it was.");
  assert.equal(addedLine({ added: 0, twice: 0, refused: ["That link is flagged."] }), "1 didn't go in: That link is flagged.");
});

test("small rules", () => {
  assert.equal(openFrom("?pl=12"), 12);
  assert.equal(openFrom("?pl=x"), null);
  assert.ok(canHear({ items: [{ type: "audio" }] }) && !canHear({ media: { image: "x" } }));
  assert.equal(cantAdd({ mine: true, allow_in_playlists: false }), "");
  assert.ok(cantAdd({ allow_in_playlists: false }));
  assert.equal(silentLine([{ play: [1] }, { play: [] }]), "1 track opens on its own site and is skipped here.");
});
