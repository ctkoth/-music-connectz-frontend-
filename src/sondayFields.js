// Sonday's custom fields and @mentions: pure, so they are tested under node.
// The kinds, the options, who is on the board, the summaries and every refusal are the
// server's (sonday_fields.py). This only words them and builds what is sent.

// A value as the table shows it. A missing value is a dash, never a 0 or "No".
export function valueLabel(field, v) {
  if (v === undefined || v === null || v === "") return "—";
  if (field.kind === "checkbox") return v === true ? "Yes" : "No";
  if (field.kind === "person") return `@${v}`;
  if (field.kind === "number") return Number(v).toLocaleString("en-US", { maximumFractionDigits: 6 });
  return String(v);
}

const same = (a, b) => (a === undefined || a === null || a === "" ? "" : a) === (b === undefined || b === null || b === "" ? "" : b);

// Only the fields that changed, with "" to clear one. Unchanged fields are not re-sent, so
// editing one value can never overwrite a value somebody else set on another field meanwhile.
export function valuesBody(fields, original = {}, draft = {}) {
  const out = {};
  for (const f of fields) {
    const k = String(f.id);
    if (same(original[k], draft[k])) continue;
    const v = draft[k];
    out[k] = v === undefined || v === null || v === "" ? "" : v;
  }
  return out;
}

// "12 of 30 cards have one · total 54" — says how many cards it covers, so a total of three
// numbers is never read as a total of the board.
export function summaryLine(field, row) {
  if (!row) return "";
  const cover = `${row.cards} of ${row.of} cards`;
  if (row.cards === 0) return `${cover}`;
  if (field.kind === "number") return `${cover} · total ${Number(row.sum).toLocaleString("en-US", { maximumFractionDigits: 6 })}`;
  if (field.kind === "checkbox") return `${cover} · ${row.checked} yes`;
  if (field.kind === "select") {
    const parts = Object.entries(row.counts || {}).filter(([, n]) => n > 0).map(([o, n]) => `${o} ${n}`);
    return `${cover}${parts.length ? ` · ${parts.join(", ")}` : ""}`;
  }
  return cover;
}

// The @name being typed at the end of a note, or null.
export function mentionQuery(text) {
  const m = /(?:^|[^\w.])@([A-Za-z0-9_]*)$/.exec(text || "");
  return m ? m[1] : null;
}

export function suggestPeople(people, q, limit = 5) {
  if (q === null || q === undefined) return [];
  const low = q.toLowerCase();
  return (people || []).filter((p) => p.toLowerCase().startsWith(low)).slice(0, limit);
}

// Finish the @name being typed, or add one at the end.
export function completeMention(text, name) {
  const t = text || "";
  const q = mentionQuery(t);
  if (q === null) return `${t}${t && !/\s$/.test(t) ? " " : ""}@${name} `;
  return `${t.slice(0, t.length - q.length)}${name} `;
}
