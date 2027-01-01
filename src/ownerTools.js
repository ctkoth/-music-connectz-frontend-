// The owner's tools: give a member resources, and edit or remove content. Words and request bodies only; every limit,
// refusal and rule is the server's (apps/economy/owner_grant.py, owner_moderate.py). It imports nothing that reads
// import.meta.env so it runs under plain node.
import { ENERGY, MONEY, PROMPTZ, SPINAZ } from "./resources.js";

const n = (v) => Number(v || 0).toLocaleString("en-US");

// The form's values -> the request body, or null when nothing is being given. Blank and 0 are "not giving this".
// Dollars are typed as dollars and sent as cents, the unit the wallet holds; the amount is rounded to the cent.
export function giveBody(values, message) {
  const give = {};
  const whole = (v) => {
    const x = Math.floor(Number(v));
    return Number.isFinite(x) && x > 0 ? x : 0;
  };
  if (whole(values?.energy)) give.energy = whole(values.energy);
  if (whole(values?.spinaz)) give.spinaz = whole(values.spinaz);
  if (whole(values?.promptz)) give.promptz = whole(values.promptz);
  const cents = Math.round(Number(values?.dollars) * 100);
  if (Number.isFinite(cents) && cents > 0) give.money_cents = cents;
  if (!Object.keys(give).length) return null;
  return { give, message: String(message || "").replace(/\s+/g, " ").trim().slice(0, 160) };
}

// "+500 🍥 +50 ⚡ +$2.50 💵": what is about to arrive, shown on the button BEFORE the press.
export function giveSummary(give) {
  if (!give) return "";
  const parts = [];
  if (give.energy) parts.push(`+${n(give.energy)} ${ENERGY}`);
  if (give.spinaz) parts.push(`+${n(give.spinaz)} ${SPINAZ}`);
  if (give.promptz) parts.push(`+${n(give.promptz)} ${PROMPTZ}`);
  if (give.money_cents) parts.push(`+$${(give.money_cents / 100).toFixed(2)} ${MONEY}`);
  return parts.join(" ");
}

export const REASON_MIN = 3;
export const reasonOk = (r) => String(r || "").trim().length >= REASON_MIN;

export function moderateBody(ref, action, { text, title, fields, reason } = {}) {
  const b = { ref, action };
  if (reason != null) b.reason = String(reason).replace(/\s+/g, " ").trim();
  if (text != null) b.text = text;
  if (title != null) b.title = title;
  if (fields) b.fields = fields;
  return b;
}

export const kindOf = (ref) => {
  const k = String(ref || "").split(":")[0].toLowerCase();
  return k === "user" ? "profile" : k;
};

const TITLES = { comment: "Comment", message: "Private message", post: "Post", profile: "Profile" };
export function refTitle(ref) {
  const k = kindOf(ref);
  const id = String(ref || "").slice(String(ref || "").indexOf(":") + 1);
  if (k === "ai") { const [app, ...rest] = id.split(":"); return `AI answer in ${app}${/^w/.test(rest.join(":")) ? "" : ` #${rest.join(":")}`}`; }
  if (!TITLES[k]) return String(ref || "");
  return k === "profile" ? `Profile @${id}` : `${TITLES[k]} #${id}`;
}

// The line under an edited comment or message: the owner's edit is never passed off as the author's own.
export const editedLabel = (item) => (item?.edited_by_owner ? "edited by the platform owner" : item?.edited_at ? "edited" : "");

// What a row in the queue offers. A message the server has locked (nobody has reported it) offers nothing, and an item
// of a kind handled elsewhere (a routine, a sentence) can only be dismissed here.
export function queueActions(row) {
  if (!row?.item || row.item.gone) return ["dismiss"];
  if (row.item.locked || !row.actionable) return ["dismiss"];
  // A shared note is the member's own writing: it is taken down (the public link goes, the note stays theirs), never edited.
  if (row.item.kind === "note") return ["delete", "dismiss"];
  return row.item.kind === "profile" ? ["edit", "dismiss"] : ["edit", "delete", "dismiss"];
}

export const actionLabel = { edit: "Edit", delete: "Remove", dismiss: "Dismiss report" };
