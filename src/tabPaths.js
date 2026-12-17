// A tab's address, derived from its key. Out of App.jsx so a screen can link to a tab without importing the shell.
import { nestedPath } from "./menuPaths.js";
export const slugFor = (key) =>
  key.endsWith("z") && key.length > 2 ? key.slice(0, -1) : key;
// The address a tab lives at. ToolZ is the HOME screen — "Music ConnectZ" — so
// its address is the bare domain, not /tool: a home page that says musicconnectz.net/tool
// reads as one tool among many, and it is the one address everybody types or
// shares. /tool still opens it (old links, bookmarks) and rewrites itself to "/".
export const pathFor = (key) => (key === "toolz" ? "/" : nestedPath(key));
// "/" is also the address of the default landing, which is OnboardZ for a member
// who hasn't finished it — so going HOME has to say so. The router remounts the
// shell when the route changes, and without this the logo would drop a
// not-yet-onboarded member on OnboardZ instead of the home screen they pressed.
export const goTo = (navigate, key, opts = {}) =>
  navigate(pathFor(key), key === "toolz" ? { ...opts, state: { tab: "toolz" } } : opts);
