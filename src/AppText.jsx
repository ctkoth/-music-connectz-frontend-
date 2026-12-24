// Text that names an app shows that app's icon beside the name. In the signed-in shell the icon also opens the app
// (IconLinks), unless it already sits inside a button or a link.
import { useContext } from "react";
import { IconImg, IconLinks, iconSources } from "./IconImg.jsx";

let icons = new Map(); // app name -> icon file
let names = null; // RegExp matching any of them

// App.jsx hands over its tab list, so a new app is picked up with no second list to keep. Only names that cannot be an
// ordinary word: "Connect" is a tab too, and a sentence that says connect is not naming it.
export function registerAppNames(tabs) {
  icons = new Map(tabs.filter((t) => t.key !== "toolz" && /Z$|^(Lilith|OCC)$/.test(t.label) && iconSources(t.icon).length)
    .map((t) => [t.label, t.icon]));
  const alt = [...icons.keys()].sort((a, b) => b.length - a.length).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  names = alt.length ? new RegExp(`(?<![\\w])(${alt.join("|")})(?![\\w])`, "g") : null;
}

// What sits between two names when the sentence is listing them.
const JOIN = /^\s*(,|and|or|·|, and|, or)\s*$/;

// In the signed-in app the icon stands for the name, because the art carries it (the name stays for a screen reader
// and on hover). A public page keeps both, where the art is not yet known.
export default function AppText({ text }) {
  const inApp = !!useContext(IconLinks);
  if (!names || typeof text !== "string") return text ?? null;
  // split() with one capture group alternates: other text, name, other text...
  const parts = text.split(names);
  return parts.map((part, i) => {
    // The commas and "and" of a list go with the names they separated.
    if (i % 2 === 0) return inApp && i > 0 && i < parts.length - 1 && JOIN.test(part) ? " " : part;
    return (
      <span key={i} className="whitespace-nowrap" title={part}>
        <IconImg icon={icons.get(part)} alt={inApp ? part : ""} fallback={<>{inApp ? part : ""}</>}
                 className={inApp ? "mx-0.5 inline-block h-10 w-10 rounded-lg object-cover align-middle"
                                  : "mr-1 inline-block h-[1.4em] w-[1.4em] rounded object-cover align-[-0.35em]"} />
        {inApp ? null : part}
      </span>
    );
  });
}
