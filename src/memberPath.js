// Pure words for the owner's per-member path (FunnelZ). The server decides everything; this only phrases it.
const FILE = { apk: "Android (.apk)", exe: "Windows (.exe)", "exe-portable": "Windows portable (.exe)", aab: "Play bundle (.aab)" };

export const fileLabel = (k) => FILE[k] || k;
const WORD = { wav: "audio", mp3: "audio", m4a: "audio", ogg: "audio", flac: "audio", webm: "video or audio", mp4: "video", mov: "video",
  png: "picture", jpg: "picture", jpeg: "picture", webp: "picture", gif: "picture", svg: "picture", mid: "MIDI", csv: "spreadsheet",
  json: "data", txt: "text", md: "text", pdf: "document", docx: "document", zip: "zip", imagez: "ImageZ project" };
/** "songz.png" in words; an installer keeps its own name. */
export function fileName(k) {
  const [app, type] = String(k || "").split(".");
  return !type ? fileLabel(k) : `${app}: ${WORD[type] ? `${WORD[type]} (.${type})` : "a file"}`;
}
export const fromLabel = (m) => (m?.recorded ? (m.joined_from === "direct" ? "joined with no tagged link" : `joined from ${m.joined_from}`)
  : "joined before this was recorded");
export function tabsLine(m) {
  const t = m?.tabs || [];
  if (!t.length) return "has not opened a tab in this window";
  return t.slice(0, 4).map((x) => `${x.app} ×${x.opens}`).join(" · ") + (t.length > 4 ? ` · +${t.length - 4} more` : "");
}
/** One row of the log, in words. */
export const stepLine = (s) => (s?.kind === "tab" ? `opened ${s.key}` : s?.kind === "join" ? `joined (${s.key})` : `downloaded ${fileName(s?.key)}`);
const DEVICE = { phone: "📱 phone", tablet: "📲 tablet", desktop: "💻 computer" };
/** The screens a member was on, most used first. Empty for a member with nothing recorded, never a guess. */
export const devicesLine = (m) => (m?.devices || []).map((d) => DEVICE[d]).filter(Boolean).join(" · ");
export const deviceMark = (s) => (DEVICE[s?.device] || "").split(" ")[0];
export const downloadsLine = (m) => (m?.downloads || []).map((d) => `${fileName(d.file)}${d.times > 1 ? ` ×${d.times}` : ""}`).join(", ");
/** Members who joined and then opened nothing: the ones who did not know what to do. */
export const lost = (members) => (members || []).filter((m) => m.recorded && m.tier !== "owner" && m.tabs_total === 0);
