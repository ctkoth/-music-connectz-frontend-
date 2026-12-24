// SongZ's part-by-part report: the arithmetic behind the What if sliders, and the "who's on it" list sent with a song.
// The overall is worked out exactly as the server does it (vocalcoach.strength_weighted_exact): best part first, weighted by
// squared rank. songReport.test.mjs pins it to numbers the server made, so a slider cannot promise a score the coach wouldn't give.

/** The overall to one decimal from { key: 1-10 }, or null with nothing scored. */
export function strengthWeighted(scores) {
  const vals = Object.values(scores || {}).filter((v) => typeof v === "number" && Number.isFinite(v)).sort((a, b) => b - a);
  const n = vals.length;
  if (!n) return null;
  let num = 0, den = 0;
  vals.forEach((v, i) => { const w = (n - i) ** 2; num += v * w; den += w; });
  return Math.max(1, Math.min(10, Number((num / den).toFixed(1))));
}

/** One part with some dimensions moved: the new number, how far it moved, and what was moved. */
export function whatIfPart(part, moved = {}) {
  const dims = (part?.dims || []).map((d) => ({ ...d, now: d.value, value: moved[d.key] ?? d.value }));
  const changed = dims.filter((d) => d.value !== d.now);
  // Nothing moved: the coach's own number, never our re-working of it.
  const exact = changed.length ? strengthWeighted(Object.fromEntries(dims.map((d) => [d.key, d.value]))) : part?.exact ?? null;
  return { dims, changed, exact, gain: exact == null ? 0 : Math.round((exact - part.exact) * 10) / 10 };
}

/** Which part opens first: the highest number, so the report starts on what the song does best. */
export const firstPart = (parts) => (parts || []).reduce((a, b) => (a && a.exact >= b.exact ? a : b), null)?.id ?? null;

/** Add somebody to the line-up. A blank name, an unknown job or a full list changes nothing. */
export function addArtist(list, { name, app_key: appKey, where }, offer) {
  const clean = String(name || "").trim().replace(/\s+/g, " ").slice(0, offer?.name_max || 40);
  if (!clean || !(offer?.apps || []).some((a) => a.key === appKey) || list.length >= (offer?.max_artists || 8)) return list;
  return [...list, { name: clean, app_key: appKey, where: where ? [where] : [] }];
}

/** The form field, or "" when nobody was named. */
export const artistsField = (list) => (list?.length ? JSON.stringify(list) : "");

/** "7h 59m 04s" until a moment, or "" once it has come. */
export function timeLeft(endsAt, now) {
  const s = Math.floor((new Date(endsAt).getTime() - now) / 1000);
  if (!(s > 0)) return "";
  const two = (n) => String(n).padStart(2, "0");
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
  return h ? `${h}h ${two(m)}m ${two(s % 60)}s` : `${m}m ${two(s % 60)}s`;
}

/** Server clock minus this device's, in ms. 0 when the server did not say. */
export function clockSkew(serverNow, deviceNow) {
  const t = Date.parse(serverNow || "");
  return Number.isFinite(t) ? t - deviceNow : 0;
}
