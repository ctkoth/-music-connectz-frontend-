import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PERSONA_LABELS, PERSONA_SKILLS } from "./personaSkills.js";
import { appsFor } from "./beginnerApps.js";
import { FOCUS_COACHES } from "./focus.js";
import { COACH_BOOKS, SKILL_BOOKS, booksForSkill, coachShelves, personaKeyFor, personaShelves, topicShelves } from "./bookSkills.js";

test("every skill of every persona has a book", () => {
  const bare = [];
  for (const [p, cats] of Object.entries(PERSONA_SKILLS)) {
    for (const [c, skills] of Object.entries(cats)) for (const s of Object.keys(skills)) if (!booksForSkill(p, c, s).length) bare.push(`${p} / ${c} / ${s}`);
  }
  assert.deepEqual(bare, [], "add a book to SKILL_BOOKS (and to the server's shelves)");
  assert.deepEqual(Object.keys(PERSONA_LABELS).filter((p) => !SKILL_BOOKS[p]), []);
});

test("no entry names a skill or a category that does not exist", () => {
  for (const [p, cats] of Object.entries(SKILL_BOOKS)) {
    for (const [c, map] of Object.entries(cats)) {
      assert.ok(PERSONA_SKILLS[p]?.[c], `${p} / ${c}`);
      assert.ok(map["*"]?.length, `${p} / ${c} has nothing to fall back to`);
      for (const s of Object.keys(map)) assert.ok(s === "*" || PERSONA_SKILLS[p][c][s], `${p} / ${c} / ${s}`);
    }
  }
});

test("a book for several skills is listed once and names them, and a book the server did not send is skipped", () => {
  const rap = personaShelves("indieartist", [{ key: "third-coast", title: "Third Coast" }]);
  assert.deepEqual(rap, [{ category: "Rapping", books: [{ book: { key: "third-coast", title: "Third Coast" }, skills: ["Crunk 🔥", "Snap 🫰"] }] }]);
  assert.deepEqual(personaShelves("nobody", []), []);
});

test("every SkillZ coach has books, and an unknown one has none", () => {
  assert.deepEqual(FOCUS_COACHES.filter((k) => !COACH_BOOKS[k]?.[1].length), []);
  assert.deepEqual(coachShelves("drumz", [{ key: "stick-control" }]), [{ category: "🥁 DrumZ", books: [{ book: { key: "stick-control" }, skills: [] }] }]);
  assert.deepEqual(coachShelves("nobody", []), []);
});

test("a persona's saved name finds its key, and every persona gets its own apps", () => {
  const starter = appsFor([]);
  for (const [k, label] of Object.entries(PERSONA_LABELS)) {
    assert.equal(personaKeyFor(label), k, label);
    assert.equal(personaKeyFor(k), k);
    assert.notDeepEqual(appsFor([label]), starter, `${label} only gets the starter apps`);
  }
  assert.equal(personaKeyFor("GhostWriter"), "ghostwriter");
  assert.equal(personaKeyFor("Producer"), "producer");
  assert.equal(personaKeyFor("Something else"), null);
});

test("a topic shows its rows in the server's order and leaves out a row with nothing on the shelves", () => {
  const t = { rows: [{ label: "Jain", books: ["the-jains"] }, { label: "Gone", books: ["not-here"] }] };
  assert.deepEqual(topicShelves(t, [{ key: "the-jains" }]), [{ category: "Jain", books: [{ book: { key: "the-jains" }, skills: [] }] }]);
});

// What LessonZ teaches is the server's list (apps/lessonz/skills.py), mirrored here. The ones that aren't a coach's name borrow one's books.
const TAUGHT = ["singz", "rapz", "guitarz", "bassz", "keyz", "drumz", "violinz", "saxz", "trumpetz", "flutez", "clarinetz", "producez", "songz", "dj",
  "mixing", "designz", "shotz", "directz", "dance", "mimez"];
const LESSON_AS = { mimez: "mime", directz: "director", designz: "designer", shotz: "videographer", mixing: "mixengineer", dance: "dancer" };
test("everything LessonZ teaches has a book", () => {
  assert.deepEqual(TAUGHT.filter((s) => { const k = LESSON_AS[s] || s; return !COACH_BOOKS[k] && !SKILL_BOOKS[k]; }), []);
});
