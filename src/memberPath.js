// Pure words for the owner's per-member path (FunnelZ). The server decides everything; this only phrases it.
const FILE = { apk: "Android (.apk)", exe: "Windows (.exe)", "exe-portable": "Windows portable (.exe)", aab: "Play bundle (.aab)" };

export const fileLabel = (k) => FILE[k] || k;
export const fromLabel = (m) => (m?.recorded ? (m.joined_from === "direct" ? "joined with no tagged link" : `joined from ${m.joined_from}`)
  : "joined before this was recorded");
export function tabsLine(m) {
  const t = m?.tabs || [];
  if (!t.length) return "has not opened a tab in this window";
  return t.slice(0, 4).map((x) => `${x.app} ×${x.opens}`).join(" · ") + (t.length > 4 ? ` · +${t.length - 4} more` : "");
}
/** One row of the log, in words. */
export const stepLine = (s) => (s?.kind === "tab" ? `opened ${s.key}` : s?.kind === "join" ? `joined (${s.key})` : `downloaded ${fileLabel(s?.key)}`);
export const downloadsLine = (m) => (m?.downloads || []).map((d) => `${fileLabel(d.file)}${d.times > 1 ? ` ×${d.times}` : ""}`).join(", ");
/** Members who joined and then opened nothing: the ones who did not know what to do. */
export const lost = (members) => (members || []).filter((m) => m.recorded && m.tabs_total === 0);
