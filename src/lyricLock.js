// Lines a member holds still in "Fix my lyrics", and the direction they give the writer. Pure, so it runs under node.
// The server decides what a lock means (it puts a changed line back, or refuses the run); this only keeps the list straight.

const norm = (x) => String(x || "").split(/\s+/).filter(Boolean).join(" ").toLowerCase();

/** The non-empty lines of the lyrics, in order, each with a stable key (its words, normalised). */
export function lyricLines(text) {
  const seen = new Set();
  const out = [];
  for (const raw of String(text || "").split("\n")) {
    const line = raw.trim();
    const key = norm(line);
    if (!line || seen.has(key)) continue;       // a repeated line (a chorus) is one lock: it holds every copy
    seen.add(key);
    out.push({ key, line });
  }
  return out;
}

/** Only locks whose line is still in the lyrics survive an edit of the lyrics. */
export function stillThere(locked, text) {
  const here = new Set(lyricLines(text).map((l) => l.key));
  return (Array.isArray(locked) ? locked : []).filter((k) => here.has(String(k)));
}

export function toggle(locked, key) {
  const list = Array.isArray(locked) ? locked : [];
  return list.includes(key) ? list.filter((k) => k !== key) : [...list, key];
}

/** What goes in the request: the lines as the member wrote them, for every lock still in the lyrics. */
export function lockedBody(locked, text) {
  const held = new Set(stillThere(locked, text));
  return lyricLines(text).filter((l) => held.has(l.key)).map((l) => l.line);
}

export function lockLine(n, max) {
  if (!n) return "Nothing locked: the writer may change any line it was asked to fix.";
  return `${n} line${n === 1 ? "" : "s"} locked${max ? ` (up to ${max})` : ""}: the writer will copy ${n === 1 ? "it" : "them"} back word for word. If it cannot, the run is refused and nothing is charged.`;
}

export const feedbackLine = (n, max) => `${n} of ${max} characters`;
