import test from "node:test";
import assert from "node:assert/strict";
import { PERSONA_LABELS, PERSONA_SKILLS } from "./personaSkills.js";
import { SKILL_BOOKS, booksForSkill, personaShelves } from "./bookSkills.js";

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
