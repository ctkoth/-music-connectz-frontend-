// Sonday automations: the request body for a new rule, and what it still needs.
// Pure, so it is tested under node. The lists of triggers and actions, and what each
// needs, are the server's (`needs` on each row); this only reads them.

export const EMPTY_RULE = { trigger: "", trigger_column: "", action: "", action_column: "", action_user: "", action_value: "" };

const needOf = (list, key) => (list || []).find((x) => x.key === key)?.needs || "";

// What the form is still missing, as a sentence, or "" when it can be sent.
export function ruleMissing(f, triggers, actions) {
  if (!f.trigger) return "Pick when the rule runs.";
  if (needOf(triggers, f.trigger) === "column" && !f.trigger_column) return "Pick the column.";
  if (!f.action) return "Pick what it does.";
  const n = needOf(actions, f.action);
  if (n === "column" && !f.action_column) return "Pick the column to move it to.";
  if (n === "color" && !f.action_value) return "Pick a colour.";
  if (n === "days" && (f.action_value === "" || !/^\d+$/.test(String(f.action_value)))) return "Say how many days.";
  if (f.trigger === "moved_to" && f.action === "move_to" && f.trigger_column && f.trigger_column === f.action_column)
    return "That would move a card into the column it just landed in.";
  return "";
}

// Only the fields the chosen trigger and action use; ids as numbers.
export function ruleBody(f, triggers, actions) {
  const body = { trigger: f.trigger, action: f.action };
  const tn = needOf(triggers, f.trigger);
  if ((tn === "column" || tn === "column_optional") && f.trigger_column) body.trigger_column = Number(f.trigger_column);
  const an = needOf(actions, f.action);
  if (an === "column") body.action_column = Number(f.action_column);
  if (an === "person_optional" && f.action_user) body.action_user = f.action_user;
  if (an === "color" || an === "days") body.action_value = String(f.action_value);
  return body;
}
