// Addresses for the apps that live inside CollabZ and BattleZ. Each opens its
// parent tab; a battle kind also arrives as a handoff so the form opens on it.
// Pure so a test can hold it against the real tabs.
export const CHILD_ROUTES = [
  { path: "/coverz", tab: "postz" },
  { path: "/remixez", tab: "postz" },
  { path: "/freestyle", tab: "battlez", kind: "freestyle" },
  { path: "/1v1", tab: "battlez", kind: "1v1" },
  { path: "/cypher", tab: "battlez", kind: "cypher" },
];
