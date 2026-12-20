// A day (YYYY-MM-DD) out of a date or an ISO time; "" for anything that is not a real date. A full time names the LOCAL day.
export function dayOnly(v) {
  // A full time ("...T23:30:00Z") names the member's LOCAL day, not the UTC one.
  if (/^\d{4}-\d{2}-\d{2}T/.test(String(v))) {
    const t = new Date(v);
    if (!Number.isNaN(t.getTime())) v = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
  }
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || ""));
  if (!m) return "";
  const d = new Date(`${m[1]}-${m[2]}-${m[3]}T12:00:00`);
  return Number.isNaN(d.getTime()) || d.getMonth() + 1 !== +m[2] ? "" : `${m[1]}-${m[2]}-${m[3]}`;
}

