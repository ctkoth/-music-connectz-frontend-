// Which fields get the emoji button, and what a field holds after one goes in. Pure, so node can test it.

// Words that mark a box as an identifier or a code rather than writing: an emoji there only makes it fail.
const NOT_WRITING = /user ?name|handle|email|password|code|token|url|link|address|phone|promo|referr/i;

/** `f` is {tag, type, editable, readOnly, disabled, autocomplete, name, placeholder, label, inputMode, off}. */
export function takesEmoji(f) {
  if (!f || f.off || f.readOnly || f.disabled) return false;
  if (f.editable) return true;
  const tag = String(f.tag || "").toLowerCase();
  if (tag !== "textarea" && !(tag === "input" && ["", "text"].includes(String(f.type || "").toLowerCase()))) return false;
  if (f.inputMode && f.inputMode !== "text") return false;
  return !NOT_WRITING.test([f.autocomplete, f.name, f.placeholder, f.label].filter(Boolean).join(" "));
}

/** The value and caret after `emoji` replaces the selection, or null when the field's limit has no room for it. */
export function withEmoji(value, start, end, emoji, maxLength = -1) {
  const v = String(value ?? "");
  const a = Number.isInteger(start) ? start : v.length;
  const b = Number.isInteger(end) ? end : a;
  const next = v.slice(0, a) + emoji + v.slice(b);
  if (maxLength >= 0 && next.length > maxLength) return null;
  return { value: next, caret: a + emoji.length };
}
