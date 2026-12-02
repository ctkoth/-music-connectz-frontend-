// The pure half of components/SendToCoach.jsx (no JSX, no api.js), so it is tested under plain node.

// ProduceZ is the producer's coach — it scores the MIX (groove, sounds, arrangement, harmony, mix), so it leads. The others score a
// performance, which is still worth hearing on a bounce that is mostly one voice or one instrument.
export const MIX_COACH = "producez";

/** Orders the coaches with the mix coach first; with no list (a failed fetch) it is the mix coach alone. */
export function coachOptions(doors) {
  const list = Array.isArray(doors) ? doors.filter((d) => d?.app_key && d?.label) : [];
  const mix = list.find((d) => d.app_key === MIX_COACH) || { app_key: MIX_COACH, label: "ProduceZ" };
  return [mix, ...list.filter((d) => d.app_key !== MIX_COACH)];
}

/** The storage line: a bounce that still matches is its real size, otherwise an estimate of the bounce to come. */
export function storageLine({ reuse, savedAlready, mb }) {
  if (savedAlready) return "already in FileZ, uses no more storage";
  const n = Number.isFinite(mb) ? mb.toFixed(1) : "?";
  return reuse ? `−${n} MB of your storage` : `≈ −${n} MB of your storage`;
}
