// The CTA audit (Dec 2026): screens that showed a fact or a tool and offered no way on. `appAbout.next` already names where each app leads
// (and a test holds each target to a real tab), so a closing "What next" row under these screens reuses it instead of a second list.
// Only apps with no door of their own are here: an app with its own doors (a coach, PostZ, BattleZ) must not grow a second row.
export const NEXT_BAR_TABS = [
  "metz", "tunerz", "chordz", "drumz", "mixez", "budgetz", "healthz", "keyconnectz", "ratez", "genrez", "boardz", "bugz",
  "specz", "gamez", "callz", "persona", "personaz", "offerz", "merchz", "beatz",
];
export function nextTabs(tab, about, hasTab = () => true) {
  if (!NEXT_BAR_TABS.includes(tab)) return [];
  return ((about && about.next) || []).filter((k) => k !== tab && hasTab(k));
}
