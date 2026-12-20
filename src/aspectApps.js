// Suggestions from the NON-sensitive profile aspects a member declared: languages, birthday (ZodiacZ), nationalities. Each is a way in with
// its reason, from something they said, never inferred. **Religion, politics, preferences, substances and health get no suggestions on
// purpose**: steering somebody toward apps because of those would use the most sensitive things they told us to sell them things, which is
// not what the member agreed to when they declared them (they filter and they are shown, nothing more). Every key is a real tab.
export function aspectApps(p = {}) {
  const out = [];
  const has = (v) => (Array.isArray(v) ? v.length > 0 : !!v && String(v).replace(/[-\s]/g, "") !== "");
  if (has(p.languages)) out.push({ tab: "keyconnectz", why: "You speak more than one thing at home: translate, and hear it read aloud, free at every plan", aspect: "languages" });
  if (has(p.sign)) out.push({ tab: "zodiacz", why: "Your sign has a bonus 🍥 waiting on an action you already do", aspect: "sign" });
  if (has(p.nationalities)) out.push({ tab: "collabz", why: "Find collaborators by where they are from: it is a filter in the member search", aspect: "nationalities" });
  return out;
}
export const ASPECT_TABS = ["keyconnectz", "zodiacz", "collabz"];
