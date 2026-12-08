// When a habit reminds the member. Pure: the server decides what is sent and
// when; this only words and edits the choice on the screen.
//
// weekdays: 0=Mon..6=Sun, [] means every day (the server's rule, not ours).
// times: local hours 0-23, each one a reminder on the days chosen.

export const MAX_TIMES = 6; // mirrors habits.MAX_TIMES on the server
export const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function hourLabel(h) {
  const hour = Number(h);
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) return "";
  if (hour === 0) return "12am";
  if (hour === 12) return "12pm";
  return hour < 12 ? `${hour}am` : `${hour - 12}pm`;
}

// Toggling a day. Ticking every day means the same as no days, so that
// collapses back to [] rather than storing a list that means the same thing.
export function toggleDay(weekdays, day) {
  const set = new Set(Array.isArray(weekdays) ? weekdays : []);
  if (set.has(day)) set.delete(day);
  else set.add(day);
  if (set.size === 7) return [];
  return [...set].sort((a, b) => a - b);
}

export function addTime(times, hour) {
  const list = Array.isArray(times) ? times : [];
  const h = Number(hour);
  if (!Number.isInteger(h) || h < 0 || h > 23) return list;
  if (list.includes(h) || list.length >= MAX_TIMES) return list;
  return [...list, h].sort((a, b) => a - b);
}

export function removeTime(times, hour) {
  return (Array.isArray(times) ? times : []).filter((h) => h !== hour);
}

// "Every day at 7am, 3pm and 11pm" / "Mon, Wed and Fri at 7am".
export function describeSchedule(weekdays, times) {
  const list = Array.isArray(times) ? times : [];
  if (!list.length) return "No reminder set";
  const hours = list.map(hourLabel);
  const at = hours.length === 1 ? hours[0]
    : `${hours.slice(0, -1).join(", ")} and ${hours[hours.length - 1]}`;
  const days = Array.isArray(weekdays) ? weekdays : [];
  if (!days.length) return `Every day at ${at}`;
  const names = days.map((d) => DAY_NAMES[d]);
  const named = names.length === 1 ? names[0]
    : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
  return `${named} at ${at}`;
}

// The request body for a schedule. Sends the lists as they are; the server
// validates and says what is wrong.
export function scheduleBody(weekdays, times) {
  return { weekdays: [...(weekdays || [])], reminder_times: [...(times || [])] };
}

// Count of reminders a day can carry, to say beside the Add button.
export function timesLeft(times) {
  return Math.max(0, MAX_TIMES - (Array.isArray(times) ? times.length : 0));
}
