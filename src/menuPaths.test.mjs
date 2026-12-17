import test from "node:test";
import assert from "node:assert/strict";
import { menuRoutes, nestedPath } from "./menuPaths.js";

test("parent first, then child", () => {
  assert.equal(nestedPath("battlez"), "/battle");
  assert.equal(nestedPath("singz"), "/skill/sing");
  const routes = menuRoutes(["battlez", "postz", "singz", "toolz"]);
  const at = (p) => routes.find((r) => r.path === p);
  assert.equal(at("/battle/cypher").kind, "cypher");
  assert.equal(at("/battle/apps").category, "BattleZ");
  assert.equal(at("/collab/cover").tab, "postz");
  assert.equal(at("/skill").category, "SkillZ");
});
