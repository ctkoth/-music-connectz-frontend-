// A tab's address, derived from its key. Out of App.jsx so a screen can link to a tab without importing the shell.
export const slugFor = (key) =>
  key.endsWith("z") && key.length > 2 ? key.slice(0, -1) : key;
// The address a tab lives at. The home menu (tab key `toolz`, a name from before it was split) is the home page, and the
// only screen on the bare domain; /tool is the ToolZ group (categoryPaths.js). Everything else is /<slug>.
export const pathFor = (key) => (key === "toolz" ? "/" : `/${slugFor(key)}`);
// "/" also decides where a member who has not finished OnboardZ goes, so going HOME on purpose has to say so.
export const goTo = (navigate, key, opts = {}) =>
  navigate(pathFor(key), key === "toolz" ? { ...opts, state: { tab: "toolz" } } : opts);
