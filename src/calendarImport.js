// CalendarZ wave 4 — bringing an .ics file in. The server reads the file and decides everything (what is new, what is already here,
// what the calendar cannot hold); this only builds the request and words what it counted, so a number the server adds is said without
// a client release.

/** The request. `dry` is sent explicitly BOTH ways, so a preview body can never add. */
export function importBody(text, { dry }) {
  return { text: String(text || ""), dry: dry !== false };
}

const n = (k, one, many) => (k === 1 ? `${k} ${one}` : `${k} ${many}`);

/**
 * Plain sentences for what the preview counted, most important first. A count of 0 says nothing.
 * Each is { tone: "ok" | "note" | "warn", text }. Nothing here is a score: they are counts of what the file held.
 */
export function summaryLines(p) {
  if (!p || typeof p !== "object") return [];
  const out = [];
  const add = (tone, text) => out.push({ tone, text });
  add(p.will_add > 0 ? "ok" : "note", `${n(p.will_add || 0, "event", "events")} will be added, out of ${n(p.read || 0, "event", "events")} in the file.`);
  if (p.already_here) add("note", `${n(p.already_here, "event is", "events are")} already on your calendar, so ${p.already_here === 1 ? "it is" : "they are"} not added twice.`);
  if (p.own_export) add("note", `${n(p.own_export, "event", "events")} came from this calendar's own file and ${p.own_export === 1 ? "is" : "are"} left out, so nothing is copied back.`);
  if (p.no_room) add("warn", `${n(p.no_room, "event does", "events do")} not fit: a calendar holds ${p.limit || 500} events and you have room for ${p.room}. Nothing you already keep is touched.`);
  if (p.repeats_kept) add("ok", `${n(p.repeats_kept, "repeating event comes", "repeating events come")} in with ${p.repeats_kept === 1 ? "its" : "their"} repeat.`);
  if (p.repeats_dropped) {
    const why = (p.repeats_dropped_why || []).map((w) => `${w.why} (${w.count})`).join(", ");
    add("warn", `${n(p.repeats_dropped, "repeat", "repeats")} this calendar cannot hold ${p.repeats_dropped === 1 ? "comes" : "come"} in as a single event on ${p.repeats_dropped === 1 ? "its" : "their"} first day${why ? `: ${why}` : ""}.`);
  }
  if (p.zoned_repeats) add("warn", `${n(p.zoned_repeats, "repeating event was", "repeating events were")} moved to your time zone. ${p.zoned_repeats === 1 ? "It keeps" : "They keep"} the time of the first day all year, so ${p.zoned_repeats === 1 ? "it is" : "they are"} an hour off for the weeks when the two zones have changed their clocks on different dates.`);
  if (p.trimmed) add("warn", `${n(p.trimmed, "event lasts", "events last")} more than a day or ${p.trimmed === 1 ? "runs" : "run"} past midnight, so ${p.trimmed === 1 ? "it keeps" : "they keep"} the first day and the start time.`);
  if (p.alarms_not_carried) add("note", `${n(p.alarms_not_carried, "event has a reminder", "events have reminders")}; reminders are not brought in. Add one on the event if you want it.`);
  if (p.changed_day) add("note", `${n(p.changed_day, "single changed day", "single changed days")} of a repeating event ${p.changed_day === 1 ? "is" : "are"} not carried; the series keeps its normal days.`);
  if (p.cancelled) add("note", `${n(p.cancelled, "cancelled event", "cancelled events")} left out.`);
  if (p.out_of_range) add("note", `${n(p.out_of_range, "event", "events")} before 2000 or after 2100 left out.`);
  if (p.unreadable) add("warn", `${n(p.unreadable, "event", "events")} could not be read and ${p.unreadable === 1 ? "was" : "were"} left out.`);
  if (p.shortened) add("note", `${n(p.shortened, "title or note", "titles or notes")} cut to fit the calendar's limits.`);
  if (p.unknown_zone) add("note", `${n(p.unknown_zone, "event uses", "events use")} a time zone this calendar does not know, so the time is taken as written.`);
  if (p.capped_read) add("warn", `Only the first ${p.max_read} events in the file were read. Export a shorter range to bring in the rest.`);
  return out;
}

/** The import button's label and whether it can be pressed. */
export function importButton(p) {
  const k = p?.will_add || 0;
  return { label: k ? `Import ${n(k, "event", "events")} · free` : "Nothing new to import", disabled: !k };
}

/** The line shown when the import is done. */
export function doneLine(r) {
  const k = r?.added || 0;
  return k ? `Imported ${n(k, "event", "events")}. They are your own events, private to you.` : "Nothing new was added.";
}
