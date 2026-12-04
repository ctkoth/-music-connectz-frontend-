// Parcel Primate wave 5, the pure half: the words and the little arithmetic for a results panel. Every count, the
// windows, the best campaign and every note are the server's (parcel.py); this only says them. A rate the server
// sent as null stays a dash: nothing to divide is not 0%.

export const WINDOWS = [7, 30, 90, "all"];

export const windowLabel = (w) => (w === "all" ? "All time" : `Last ${w} days`);

// "25%" — or a dash when the server had nothing to divide. Never "0%" for null.
export const pctText = (pct) => (pct == null || Number.isNaN(Number(pct)) ? "—" : `${Number(pct)}%`);

// "10 of 40 people clicked" / "no link to count" / "nobody reached" — the reason a dash is a dash.
export function clickLine(row) {
  if (!row) return "";
  if (!row.reached) return "Nobody reached";
  if (!row.tracked) return "No link to count";
  return `${row.clicked} of ${row.reached} people clicked`;
}

// Bars scaled to the busiest bucket, 0..100, never invented: an empty bucket is 0 and a lone bucket is 100.
export function barWidths(buckets, key = "reached") {
  const vals = (buckets || []).map((b) => Math.max(0, Number(b?.[key]) || 0));
  const top = Math.max(0, ...vals);
  return vals.map((v) => (top ? Math.round((100 * v) / top) : 0));
}

// The label under a bucket: a day reads "Mon 4", a week reads "from 4 Dec". The server's start is a UTC date.
export function bucketLabel(b, unit) {
  const d = new Date(`${b?.start}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return "";
  const day = d.getUTCDate();
  if (unit === "day") return `${d.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" })} ${day}`;
  return `from ${day} ${d.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" })}`;
}

export const reportQuery = (w) => `?days=${w === "all" ? "all" : Number(w) || 30}`;
// `file`, not `format`: the server's framework reads ?format= itself.
export const exportQuery = (w, file) => `${reportQuery(w)}&file=${file === "json" ? "json" : "csv"}`;

// "3 more campaigns aren't listed here — the file has all of them."
export const moreLine = (n) => (n > 0 ? `${n} more campaign${n === 1 ? "" : "s"} ${n === 1 ? "isn't" : "aren't"} listed here — the file has ${n === 1 ? "it" : "all of them"}.` : "");

// "+4 followers in this window" / "no new followers in this window" / "" for all time (the server sends null).
export function gainedLine(f) {
  if (!f || f.gained == null) return "";
  return f.gained ? `+${f.gained} follower${f.gained === 1 ? "" : "s"} in this window` : "No new followers in this window";
}
