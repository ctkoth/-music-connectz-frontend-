// GuideZ: the top-right button on every page. It is the existing /guide page (what every app does, and what each costs),
// drawn with Corey's GuideZ art. Deliberately tiny and dependency-light: the trial door (`/try`) renders this without the app shell
// (`leanPaths.test.mjs`), so it imports only the router's Link and the logo module.
//
// Not in a standalone shell: a shell has no /guide and no list of other apps to describe, so the button would be a dead end.
import { Link } from "react-router-dom";
import { LOGO } from "../logo.js";

export const GUIDEZ_ICON = "/icons/guidez-128.jpg";
export const IN_SHELL = !!import.meta.env?.VITE_STANDALONE;

export default function GuideZLink({ className = "" }) {
  if (IN_SHELL) return null;
  return (
    <Link to="/guide" data-guidez-link title="GuideZ — what every app does here" aria-label="GuideZ — what every app does here"
          className={`shrink-0 rounded-lg ${className}`}>
      <img src={GUIDEZ_ICON} alt="" width="36" height="36" className="h-9 w-9 rounded-lg object-cover shadow-neon" />
    </Link>
  );
}

// A header for a page that has none: the textless logo to the homepage on the left, GuideZ on the right.
export function SiteBar({ children }) {
  return (
    <header className="mb-4 flex items-center justify-between gap-3">
      <Link to="/" title="Music ConnectZ — home" className="shrink-0">
        <img src={LOGO} alt="Music ConnectZ" className="h-9 w-9 shrink-0 rounded-xl shadow-neon" />
      </Link>
      <div className="flex items-center gap-3">{children}<GuideZLink /></div>
    </header>
  );
}
