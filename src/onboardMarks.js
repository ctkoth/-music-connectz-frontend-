// Onboarding steps that leave nothing on the server to read back (looking through the settings, copying an invite link): this browser's own marks.
const OB_KEY = "mcz_onboard_v1";
export const loadDone = () => { try { return JSON.parse(localStorage.getItem(OB_KEY)) || {}; } catch { return {}; } };
export const markDone = (k) => {
  const d = { ...loadDone(), [k]: true };
  try { localStorage.setItem(OB_KEY, JSON.stringify(d)); } catch { /* storage blocked: it holds for this page */ }
  return d;
};
export const settingsSeen = () => !!loadDone().settings;
