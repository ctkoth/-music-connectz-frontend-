// The pure half of memberStep.js (no api import, so node can test it).
// downloadBuilds.js keys -> the server's closed list of files.
const FILE = { win: "exe", "win-portable": "exe-portable", android: "apk", "android-aab": "aab" };

export function stepBody(kind, key = "") {
  const k = kind === "download" ? FILE[key] : String(key || "").trim().toLowerCase().slice(0, 24);
  if (kind === "download" && !k) return null;
  if (kind !== "join" && kind !== "tab" && kind !== "download") return null;
  return { kind, key: k || "" };
}
