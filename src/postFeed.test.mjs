import test from "node:test";
import assert from "node:assert/strict";
import { addOlder, agoText, feedUrl, firstTime, fromDraft, postBody, refreshTop, threads, toLocalInput } from "./postFeed.js";

const ids = (l) => l.map((x) => x.id);

test("the address carries only what was asked, and the server's own marker", () => {
  assert.equal(feedUrl({ sort: "new" }), "/api/economy/postz/?sort=new&limit=30");
  assert.equal(feedUrl({ q: " a & b ", feed: "saved" }, { w: 1, offset: 0 }), "/api/economy/postz/?sort=hot&limit=30&feed=saved&q=a+%26+b&w=1&offset=0");
});

test("older posts go below, each once, and a refresh keeps what was opened", () => {
  assert.deepEqual(ids(addOlder([{ id: 3 }, { id: 2 }], [{ id: 2 }, { id: 1 }])), [3, 2, 1]);
  assert.deepEqual(ids(refreshTop([{ id: 3 }, { id: 2 }, { id: 1 }], [{ id: 4 }, { id: 3 }])), [4, 3, 2, 1]);
  assert.equal(refreshTop([{ id: 3, title: "old" }], [{ id: 3, title: "new" }])[0].title, "new");
});

test("a post's age is said in the unit it needs", () => {
  assert.equal(agoText(5), "5s ago");
  assert.equal(agoText(119), "1m ago");
  assert.equal(agoText(7200), "2h ago");
  assert.equal(agoText(3 * 86400), "3d ago");
  assert.match(agoText(30 * 86400, Date.parse("2027-03-20T12:00:00")), /Feb 18/);
  assert.match(agoText(400 * 86400, Date.parse("2027-03-20T12:00:00")), /2026/);
});

test("answers sit under their comment, oldest first, and one left alone still shows", () => {
  const t = threads([{ id: 5, parent: 1 }, { id: 4, parent: 99 }, { id: 3, parent: 1 }, { id: 2 }, { id: 1 }]);
  assert.deepEqual(ids(t), [4, 2, 1]);
  assert.deepEqual(ids(t[2].answers), [3, 5]);
  assert.deepEqual(threads(null), []);
});

test("a draft comes back exactly as it was", () => {
  const f = { title: " Song ", description: "w", genre: "Trap", freestyle: true, visibility: "restricted", moods: ["cozy"], notMine: true,
              gates: { a: 1 }, skills: ["any_daw"], derived: { id: 4, kind: "cover", title: "O" }, poll: { options: ["A", "B"], days: 3 } };
  const items = [{ url: "/a.mp3", type: "audio" }, { url: "", type: "text", lyrics: "la" }, { url: "/1.jpg", type: "image", title: "1" }, { url: "/2.jpg", type: "image" }];
  const body = postBody(f, items, { media_type: "audio", media_url: "/a.mp3" });
  assert.equal(body.is_album, true);
  const back = fromDraft({ id: 9, payload: body });
  assert.deepEqual(back.work, { audio_url: "/a.mp3", lyrics: "la" });
  assert.deepEqual(back.pictures.map((p) => p.url), ["/1.jpg", "/2.jpg"]);
  for (const k of ["freestyle", "visibility", "moods", "notMine", "gates", "skills", "derived", "poll", "genre"]) assert.deepEqual(back[k], f[k], k);
  assert.equal(postBody({ ...f, visibility: "public" }, []).is_album, undefined);
  assert.deepEqual(postBody({ ...f, visibility: "public" }, []).gates, {});
  assert.equal(fromDraft({ id: 1, payload: {} }).visibility, "public");
});

test("the first time offered is a full hour and never nearly gone", () => {
  assert.equal(firstTime(new Date(2027, 0, 5, 14, 20).getTime()), "2027-01-05T16:00");
  assert.equal(firstTime(new Date(2027, 0, 5, 23, 30).getTime()), "2027-01-06T01:00");
  assert.equal(firstTime(new Date(2027, 0, 5, 14, 0).getTime()), "2027-01-05T15:00");
  assert.equal(toLocalInput("nope"), "");
});
