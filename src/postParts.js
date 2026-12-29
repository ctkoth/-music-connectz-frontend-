// Parts of a track, worded. Pure, so it runs under plain node. The server decides everything that matters (who may rate,
// what each part pays, whether the parts are locked: apps/economy/postparts.py); this builds the editor's rows and the
// request, and words what a part pays BEFORE anybody rates it. It never computes a rating or an amount.

export const MAX_NAME = 60;

/** m:ss, or "" for a time nobody gave. */
export function clock(s) {
  if (s == null || s === "" || !Number.isFinite(Number(s))) return "";
  const n = Math.max(0, Math.round(Number(s)));
  return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;
}

/** Seconds from what somebody typed: "1:16", "1.16" and ".20" are minutes and seconds, "76" is seconds. "" when blank, null when it is no time. */
export function parseClock(v) {
  const t = String(v ?? "").trim();
  if (!t) return "";
  if (/^\d+$/.test(t)) return Number(t);
  const m = /^(\d*)[:.](\d{1,2})$/.exec(t);
  return m && Number(m[2]) < 60 ? Number(m[1] || 0) * 60 + Number(m[2]) : null;
}

/** "0:00 – 1:00", "from 1:00", or "" when the author gave no times. */
export function span(p) {
  const a = clock(p.start_s), b = clock(p.end_s);
  return a && b ? `${a} – ${b}` : a ? `from ${a}` : b ? `until ${b}` : "";
}

export const emptyPart = (author) => ({ name: "", start_s: "", end_s: "", credits: author ? [author] : [], skills: {} });

/** The editor's rows from what the server sent. */
export const rowsFrom = (parts) => (parts || []).map((p) => ({
  name: p.name, start_s: clock(p.start_s), end_s: clock(p.end_s), credits: [...(p.credits || [])], skills: { ...(p.skills || {}) },
}));

/** The PUT body. A blank time is null, never 0 (a part with no times is paid an equal share, and the server says so). */
export const toBody = (rows) => ({
  parts: rows.map((r) => ({
    name: String(r.name || "").trim().slice(0, MAX_NAME),
    start_s: parseClock(r.start_s) === "" ? null : parseClock(r.start_s),
    end_s: parseClock(r.end_s) === "" ? null : parseClock(r.end_s),
    credits: r.credits || [],
    skills: Object.fromEntries((r.credits || []).filter((u) => r.skills?.[u]?.length).map((u) => [u, r.skills[u]])),
  })),
});

/** What rating this part does to what it pays, in words the rater and the maker can both check. */
export function payLine(p) {
  const counted = p.counted ?? p.raters;
  if (p.median == null || counted < p.needed) {
    return `${counted} of ${p.needed} raters so far \u2014 it follows the whole track's rating until then.`;
  }
  const coach = p.coach ? ` and the AI coach (${p.coach.median}/10, counts as ${p.coach.votes}${p.coach.whole_take === false ? ", for this part" : ", for the whole take"})` : "";
  return `Pays ${p.pays_pct}% of its share \u2014 ${p.raters} outside ratings${coach}, median ${p.median}/10.`;
}

export const toggleCredit = (row, name) => ({
  ...row, credits: row.credits.includes(name) ? row.credits.filter((c) => c !== name) : [...row.credits, name],
});

export const toggleSkill = (row, name, skill) => {
  const has = row.skills?.[name] || [];
  return { ...row, skills: { ...row.skills, [name]: has.includes(skill) ? has.filter((s) => s !== skill) : [...has, skill] } };
};

/** The first time in the editor that can't be read, or "". */
export const badTime = (rows) => rows.flatMap((r) => [r.start_s, r.end_s]).find((t) => parseClock(t) === null) || "";

/** The coach's rows, one entry per section in song order with everybody scored on it: a verse with a rapper, a drummer and the
 *  beat is one section and three numbers. */
export function sectionsOf(rows) {
  const out = [];
  for (const r of Array.isArray(rows) ? rows : []) {
    const exact = r?.exact ?? r?.score;
    if (!r?.label || typeof exact !== "number") continue;
    const key = r.part ?? `${r.label}|${r.from ?? ""}`;
    let s = out.find((x) => x.key === key);
    if (!s) out.push(s = { key, label: r.label, time: span({ start_s: r.from, end_s: r.to }), scores: [] });
    s.scores.push({ exact, who: (r.who || []).map((u) => String(u).replace(/^@/, "")), job: r.job || "", skills: r.skills || [], mine: !!r.mine, why: r.why || "" });
  }
  return out;
}

/** An empty credit list is the author's by the server's rule; the editor says so rather than leaving it blank. */
export const creditText = (credits, author) => (credits && credits.length ? credits.map((c) => `@${c}`).join(", ") : `@${author}`);
