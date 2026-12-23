// "Who made this part": the labels a member puts on a DAW track or clip, and what they say before anyone has agreed.
//
// A label is a DECLARATION by the session's owner — { u: "sam", role: "made" } — kept in the session. It proves nothing on its own, the same as naming a member on a
// collab deal proves nothing: the member named confirms or declines it on the server (apps/economy/partcredit.py), and anything that decides who did what
// (CollabZ, BattleZ, the coach) reads only the confirmed ones. Pure; the session imports the cleaners, the screen the ops. The roles mirror the server's closed list.

export const ROLES = { made: "made it", played: "played it", wrote: "wrote it", produced: "produced it", mixed: "mixed it", sang: "sang it", rapped: "rapped it" };
export const MAX_BY = 8;                        // per part, the server's MAX_PER_PART
const NAME = /^[A-Za-z0-9_]{3,20}$/;

/** A list of labels, repaired: known roles only, real-looking handles, one entry per (handle), at most MAX_BY. Returns undefined when empty so a part with none carries no key. */
export function cleanBy(raw) {
  if (!Array.isArray(raw)) return undefined;
  const seen = new Set(); const out = [];
  for (const x of raw) {
    const u = String(x?.u ?? "").replace(/^@/, "").trim();
    if (!NAME.test(u) || seen.has(u.toLowerCase())) continue;
    seen.add(u.toLowerCase());
    out.push({ u, role: ROLES[x?.role] ? x.role : "made" });
    if (out.length >= MAX_BY) break;
  }
  return out.length ? out : undefined;
}

/** The key a part is known by on the server: a track or a clip. */
export const partKey = (kind, id) => `${kind === "clip" ? "clip" : "track"}:${id}`;

/** Add or change one label on a part's list. Never changes the input. Returns the new list (or the same list when nothing changed). */
export function withLabel(list, u, role = "made") {
  const cleaned = cleanBy([...(list || []).filter((x) => x.u.toLowerCase() !== String(u).replace(/^@/, "").trim().toLowerCase()), { u, role }]);
  return cleaned || list || [];
}
export const withoutLabel = (list, u) => (list || []).filter((x) => x.u.toLowerCase() !== String(u).replace(/^@/, "").trim().toLowerCase());

/** How a label reads before it is confirmed: the owner's word, waiting, confirmed or declined. `status` is the server's answer for that member, or undefined when not asked yet. */
export function labelState(status) {
  if (status === "accepted") return { key: "accepted", word: "confirmed", tone: "text-emerald-300" };
  if (status === "declined") return { key: "declined", word: "declined", tone: "text-mcz-ember" };
  if (status === "pending") return { key: "pending", word: "waiting for them", tone: "text-amber-300" };
  return { key: "unsent", word: "not sent yet", tone: "text-white/55" };
}

/** Every label in a session as server rows: [{ part, part_name, u, role }]. Tracks first, then clips, in lane order. */
export function labelsOf(session) {
  const rows = [];
  for (const t of session?.tracks || []) {
    for (const x of t.by || []) rows.push({ part: partKey("track", t.id), part_name: t.name, u: x.u, role: x.role });
    for (const p of t.playlists || []) for (const r of p.regions || []) for (const x of r.by || []) rows.push({ part: partKey("clip", r.id), part_name: r.name || t.name, u: x.u, role: x.role });
  }
  return rows;
}

/** Which of a session's labels the server has no credit for yet, given its credits ({part, credited, ...}). */
export function unsent(session, credits) {
  const have = new Set((credits || []).map((c) => `${c.part}|${String(c.credited).toLowerCase()}`));
  return labelsOf(session).filter((l) => !have.has(`${l.part}|${l.u.toLowerCase()}`));
}

/** The label with the server's answer joined on, for drawing: [{u, role, status, state}]. */
export function withStatus(list, part, credits) {
  const by = new Map((credits || []).filter((c) => c.part === part).map((c) => [String(c.credited).toLowerCase(), c.status]));
  return (list || []).map((x) => ({ ...x, status: by.get(x.u.toLowerCase()), state: labelState(by.get(x.u.toLowerCase())) }));
}

/** The members a work's CONFIRMED labels name, once each: what CollabZ or BattleZ may treat as "who made this". Declared and waiting ones are not people yet. */
export function confirmedPeople(credits) {
  return [...new Set((credits || []).filter((c) => c.status === "accepted").map((c) => c.credited))];
}
