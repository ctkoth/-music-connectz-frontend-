// The pure half of memberStep.js (no api import, so node can test it).
// downloadBuilds.js keys -> the server's closed list of files.
const FILE = { win: "exe", "win-portable": "exe-portable", android: "apk", "android-aab": "aab" };

// The server's closed list of file types (memberpath.py TYPES). Anything else is only "a file".
const TYPES = ["wav", "mp3", "m4a", "ogg", "flac", "webm", "mp4", "mov", "png", "jpg", "jpeg", "webp", "gif", "svg", "pdf", "txt", "md",
  "csv", "json", "mid", "zip", "docx", "imagez"];
const MADE = /^[a-z0-9][a-z0-9_-]{1,28}\.[a-z0-9]{2,6}$/;
const ending = (s) => /\.([a-z0-9]{2,8})$/i.exec(String(s || "").split(/[?#]/)[0])?.[1]?.toLowerCase() || "";

/** "<app>.<type>" for a download, or "" for an app installer, which DownloadTile already reports itself. Never the file's name. */
export function downloadKey(app, name, href = "") {
  const type = ending(name) || (/^(blob|data):/.test(href) ? "" : ending(href));
  if (["apk", "exe", "aab"].includes(type)) return "";
  const from = String(app || "").toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 29);
  return `${from.length > 1 ? from : "site"}.${TYPES.includes(type) ? type : "file"}`;
}

export function stepBody(kind, key = "") {
  const k = kind === "download" ? (MADE.test(key) ? key : FILE[key]) : String(key || "").trim().toLowerCase().slice(0, 24);
  if (kind === "download" && !k) return null;
  if (kind !== "join" && kind !== "tab" && kind !== "download") return null;
  return { kind, key: k || "" };
}
