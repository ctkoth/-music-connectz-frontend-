// Onboarding steps that leave nothing on the server to read back (looking through the settings, copying an invite link): this browser's own marks.
const OB_KEY = "mcz_onboard_v1";
export const loadDone = () => { try { return JSON.parse(localStorage.getItem(OB_KEY)) || {}; } catch { return {}; } };
export const markDone = (k) => {
  const d = { ...loadDone(), [k]: true };
  try { localStorage.setItem(OB_KEY, JSON.stringify(d)); } catch { /* storage blocked: it holds for this page */ }
  return d;
};
export const settingsSeen = () => !!loadDone().settings;

// A step somebody chose to skip, on this browser. It is not "done": it stops being asked for, and it can be brought back. Skipping never
// unlocks the bonus, which the server pays on the real score, post and ratings.
const SKIP_KEY = "mcz_onboard_skip_v1";
export const loadSkips = () => { try { return JSON.parse(localStorage.getItem(SKIP_KEY)) || {}; } catch { return {}; } };
export const setSkip = (k, on) => {
  const d = { ...loadSkips() };
  if (on) d[k] = true; else delete d[k];
  try { localStorage.setItem(SKIP_KEY, JSON.stringify(d)); } catch { /* storage blocked: it holds for this page */ }
  return d;
};
