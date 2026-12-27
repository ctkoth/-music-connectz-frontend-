// A tab's address, derived from its key. Out of App.jsx so a screen can link to a tab without importing the shell.
export const slugFor = (key) =>
  key.endsWith("z") && key.length > 2 ? key.slice(0, -1) : key;
// The address a tab lives at, in one format for every tab: /<slug>. ToolZ is /tool like the rest (Corey's call). The bare
// domain still opens: visitors get the landing page there, and a member is moved on to /tool.
export const pathFor = (key) => `/${slugFor(key)}`;
export const goTo = (navigate, key, opts) => navigate(pathFor(key), opts);
