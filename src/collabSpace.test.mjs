import test from "node:test";
import assert from "node:assert/strict";
import { barState, biggerLine, coverLine, coverMb, endsLine, offerLine, openDeals, others, size, turnLine } from "./collabSpace.js";

test("sizes read the way people say them", () => {
  assert.deepEqual([size(0.04), size(0.44), size(40.4), size(1607.6), size(10240)], ["under 0.1 MB", "0.4 MB", "40 MB", "1.6 GB", "10 GB"]);
});

test("only a collab still going, and that you said yes to, can be shared into", () => {
  const deals = [{ id: 1, status: "draft", mine: true }, { id: 2, status: "funded", participants: [{ username: "me", accepted_at: "x" }] },
    { id: 3, status: "funded", participants: [{ username: "me" }] }, { id: 4, status: "released", mine: true }];
  assert.deepEqual(openDeals(deals, "me").map((d) => d.id), [1, 2]);
  assert.deepEqual(others({ participants: [{ username: "me" }, { username: "sam" }] }, "me"), ["sam"]);
});

test("whose plan covers it is said, and what a bigger one would", () => {
  assert.match(coverLine({ username: "boss", plan: "StatZ", upload_mb: 10240, used_mb: 1607.6, limit_mb: 10240 }), /@boss's StatZ plan .* up to 10 GB, 1.6 GB of 10 GB/);
  assert.match(coverLine({ mine: true, plan: "StatZ", upload_mb: 1, used_mb: 1, limit_mb: 1 }), /^Your StatZ/);
  assert.match(offerLine({ plan: "Premium", free_mb: 2048, upload_mb: 1024 }, 1024), /^Your Premium plan covers everybody.*files up to 1 GB each.*up to 1 GB of your storage \(2 GB free\)/);
  assert.equal(biggerLine({ bigger: [{ plan: "StatZ", upload_mb: 10240, most_mb: 51200 }] }), "StatZ covers files up to 10 GB each, 50 GB in all.");
  assert.equal(biggerLine({ bigger: [] }), "");
});

test("whose turn", () => {
  assert.equal(turnLine({ holder: { username: "sam" } }), "@sam is working on it.");
  assert.match(turnLine({ holder: { mine: true }, wanted_by: "pro" }), /@pro would like a turn/);
  assert.match(turnLine({ holder: null }), /Free/);
});

test("the end is said in days", () => {
  const now = Date.UTC(2026, 0, 1);
  assert.match(endsLine(new Date(now + 30 * 86400000).toISOString(), now), /30 more days/);
  assert.match(endsLine(new Date(now + 3600000).toISOString(), now), /one more day/);
  assert.equal(endsLine(null), "");
});

test("the bar never offers the newest over work that hasn't been sent", () => {
  assert.equal(barState({ turn: { holder: null, rev: 5 }, rev: 4, unsent: false }), "newer");
  assert.equal(barState({ turn: { holder: null, rev: 5 }, rev: 4, unsent: true }), "free");
  assert.equal(barState({ turn: { holder: { mine: true }, rev: 5 }, rev: 4 }), "mine");
  assert.equal(barState({ turn: { holder: { username: "s" }, rev: 4 }, rev: 4 }), "theirs");
  assert.equal(barState({ turn: null, rev: 1 }), "offline");
});

test("the form says what the server will set aside", () => {
  assert.deepEqual([2048, 10240, 102400].map(coverMb), [1024, 5120, 10240]);        // test_collabspace holds the server to the same three
});
