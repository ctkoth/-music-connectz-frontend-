import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { PERSONA_SKILLS } from "./personaSkills.js";

// The coach answers with a key and a label from skillheard.py on the server. One that isn't this app's own would show no picture and could
// not be added to a profile. Runs where the two repos sit side by side; skipped where only this one is checked out.
const py = new URL("../../music-connectz-backend/apps/economy/skillheard.py", import.meta.url);
test("every skill a coach can hear is one of ours, spelled the same", { skip: !existsSync(py) }, () => {
  const ours = Object.assign({}, ...Object.values(PERSONA_SKILLS).flatMap((t) => Object.values(t)));
  const heard = [...readFileSync(py, "utf8").matchAll(/"([a-z_]+)": "([^"]+ \S+)"/g)];
  assert.ok(heard.length > 40);
  for (const [, key, label] of heard) assert.equal(ours[key], label, key);
});
