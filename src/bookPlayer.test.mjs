import test from "node:test";
import assert from "node:assert/strict";
import { chapterAt, clampLine, coverUrl, filterBooks, journalNote, libraryOf, lineAt, nextPlace, secondsTo, sentences, spoken, startsRecorded } from "./bookPlayer.js";

const L = [{ h: true, t: "One" }, { h: false, t: "First here. Then this? Yes!" }, { h: true, t: "Two" }, { h: false, t: "Last." }];

test("a line is spoken a sentence at a time and no word is lost", () => {
  assert.deepEqual(sentences(L[1].t), ["First here.", "Then this?", "Yes!"]);
  const t = 'He paid $3.50 for it. "Why?" she said. It was v. good… Then 12 came.';
  assert.equal(sentences(t).join(" "), t);
  assert.deepEqual(sentences("no full stop"), ["no full stop"]);
  assert.deepEqual(sentences(" "), []);
});

test("following the places reads every sentence once, in order, and then stops", () => {
  const said = [];
  for (let at = { line: 0, part: 0 }; at; at = nextPlace(L, at)) said.push(sentences(L[at.line].t)[at.part]);
  assert.deepEqual(said, ["One", "First here.", "Then this?", "Yes!", "Two", "Last."]);
});

test("emoji are on the page and never said", () => {
  assert.equal(spoken("🔥 Chapter 5 is lit 👨‍👩‍👧, fam ✊🏽. 1️⃣ thing"), "Chapter 5 is lit, fam. thing");
  assert.equal(spoken("It's 1984, © 50% * fine"), "It's 1984, 50% * fine");
  assert.deepEqual(sentences("It lands. 🔥 Then it goes. ✊🏽 Next"), ["It lands.", "🔥 Then it goes.", "✊🏽 Next"]);
  assert.equal(secondsTo([{ h: false, t: "🔥 🔥 🔥" }]), 0);
});

test("a library lists each book once", () => {
  const m = (k, x) => ({ book: { key: k }, at: 0, saved: false, done: false, ...x });
  const l = libraryOf([m("a", { saved: true, at: 3, done: true }), m("b", { at: 2, done: true }), m("c", { done: true }), m("d", {})]);
  assert.deepEqual([l.saved, l.going, l.finished].map((x) => x.map((y) => y.book.key)), [["a"], ["b"], ["c"]]);
});

test("a jump stays inside the summary", () => {
  assert.deepEqual(clampLine(L, -4), { line: 0, part: 0 });
  assert.deepEqual(clampLine(L, 99), { line: 3, part: 0 });
  assert.deepEqual(clampLine(L, "x"), { line: 0, part: 0 });
});

test("time is estimated from the words and the speed", () => {
  const lines = [{ h: false, t: Array(150).fill("w").join(" ") }, { h: false, t: "w" }];
  assert.equal(secondsTo(lines, 1), 60);
  assert.equal(secondsTo(lines, 1, 1.5), 40);
  assert.equal(secondsTo(lines, 0), 0);
});

test("the chapter, the cover, the shelf and the journal note", () => {
  assert.equal(chapterAt(L, 1), "One");
  assert.equal(chapterAt(L, 3), "Two");
  assert.equal(coverUrl({ cover: 7 }, "L"), "https://covers.openlibrary.org/b/id/7-L.jpg");
  assert.equal(coverUrl({}), "");
  const books = [{ title: "Solitude", author: "García Márquez", genre: "Fiction" }, { title: "SPQR", author: "Mary Beard", genre: "History" }];
  assert.deepEqual(filterBooks(books, "", "garcia sol").map((b) => b.title), ["Solitude"]);
  assert.deepEqual(filterBooks(books, "History", "").map((b) => b.title), ["SPQR"]);
  assert.match(journalNote(books[1], L), /^SPQR by Mary Beard\n\n- One\n- Two\n/);
});

test("a second of a recording is a line of the summary", () => {
  const starts = [0, 2.5, 9, 9.8];
  assert.deepEqual([0, 2.4, 2.5, 8.9, 9.7, 9.8, 999].map((t) => lineAt(starts, t)), [0, 0, 1, 1, 2, 3, 3]);
  for (let i = 0; i < starts.length; i++) assert.equal(lineAt(starts, starts[i] - 0.0001), i);   // what a player answers after a jump
  assert.equal(lineAt([], 5), 0);
  assert.equal(lineAt(undefined, 5), 0);
});

test("the recorded voice opens when there is one, unless the device's was chosen", () => {
  assert.equal(startsRecorded({ state: "ready" }, ""), true);
  assert.equal(startsRecorded({ state: "ready" }, "device"), false);
  assert.equal(startsRecorded({ state: "coming" }, ""), false);
  assert.equal(startsRecorded(null, ""), false);
});
