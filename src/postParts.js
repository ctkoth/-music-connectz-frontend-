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

/** "0:00 – 1:00", "from 1:00", or "" when the author gave no times. */
export function span(p) {
  const a = clock(p.start_s), b = clock(p.end_s);
  return a && b ? `${a} – ${b}` : a ? `from ${a}` : b ? `until ${b}` : "";
}

export const emptyPart = (author) => ({ name: "", start_s: "", end_s: "", credits: author ? [author] : [] });

/** The editor's rows from what the server sent. */
export const rowsFrom = (parts) => (parts || []).map((p) => ({
  name: p.name, start_s: p.start_s ?? "", end_s: p.end_s ?? "", credits: [...(p.credits || [])],
}));

/** The PUT body. A blank time is null, never 0 (a part with no times is paid an equal share, and the server says so). */
export const toBody = (rows) => ({
  parts: rows.map((r) => ({
    name: String(r.name || "").trim().slice(0, MAX_NAME),
    start_s: r.start_s === "" || r.start_s == null ? null : Number(r.start_s),
    end_s: r.end_s === "" || r.end_s == null ? null : Number(r.end_s),
    credits: r.credits || [],
  })),
});

/** What rating this part does to what it pays, in words the rater and the maker can both check. */
export function payLine(p) {
  const counted = p.counted ?? p.raters;
  if (p.median == null || counted < p.needed) {
    return `${counted} of ${p.needed} raters so far \u2014 it follows the whole track's rating until then.`;
  }
  const coach = p.coach ? ` and the AI coach (${p.coach.median}/10, counts as ${p.coach.votes}, for the whole take)` : "";
  return `Pays ${p.pays_pct}% of its share \u2014 ${p.raters} outside ratings${coach}, median ${p.median}/10.`;
}

export const toggleCredit = (row, name) => ({
  ...row, credits: row.credits.includes(name) ? row.credits.filter((c) => c !== name) : [...row.credits, name],
});

/** An empty credit list is the author's by the server's rule; the editor says so rather than leaving it blank. */
export const creditText = (credits, author) => (credits && credits.length ? credits.map((c) => `@${c}`).join(", ") : `@${author}`);
