// Clean ConnectZ: what is taking the space, what may go, and what is kept safe. Pure and tested; nothing here deletes.
// A "file" is {path, size, used}, as in cleanPlan.js.
import { sumBytes } from "./cleanPlan.js";

const DAY = 86400000;

// Files that ARE a music session (or a video edit): small, and worth more than anything around them.
const SESSION = new Set(["als", "flp", "ptx", "ptf", "pts", "rpp", "cpr", "npr", "song", "bwproject", "reason", "rns", "mmp", "mmpz", "ardour", "aup", "aup3", "sesx", "omf", "aaf", "mx9", "mx10", "cwp", "dawproject",
  "veg", "prproj", "drp", "aep", "kdenlive"]);
// A Mac session or photo library is a FOLDER with an ending like these; taking files out of one breaks it.
const PACKAGE = /\.(logicx|band|photoslibrary|fcpbundle|imovielibrary|app)$/i;

/** Kinds in the order they are looked up, so ".part" is a leftover and never "other". */
export const KINDS = {
  session: { label: "Music & edit sessions", emoji: "🎛️", ext: SESSION },
  leftover: { label: "Unfinished downloads & temp", emoji: "🧻", ext: new Set(["tmp", "temp", "crdownload", "part", "partial", "download", "dmp", "chk"]) },
  video: { label: "Video", emoji: "🎬", ext: new Set(["mp4", "mov", "mkv", "avi", "webm", "m4v", "wmv", "mpg", "mpeg", "flv", "mts", "m2ts", "3gp"]) },
  audio: { label: "Audio", emoji: "🎵", ext: new Set(["wav", "aif", "aiff", "flac", "mp3", "m4a", "aac", "ogg", "opus", "wma", "alac", "rex", "rx2"]) },
  image: { label: "Pictures", emoji: "🖼️", ext: new Set(["jpg", "jpeg", "png", "gif", "webp", "heic", "bmp", "tif", "tiff", "psd", "raw", "cr2", "nef", "arw", "dng", "svg"]) },
  archive: { label: "Zips & installers", emoji: "📦", ext: new Set(["zip", "rar", "7z", "gz", "tar", "bz2", "xz", "iso", "dmg", "exe", "msi", "pkg", "deb", "apk"]) },
  document: { label: "Documents", emoji: "📄", ext: new Set(["pdf", "doc", "docx", "odt", "rtf", "txt", "md", "xls", "xlsx", "csv", "ppt", "pptx", "pages", "numbers", "key", "epub"]) },
  other: { label: "Everything else", emoji: "🗂️", ext: new Set() },
};
const KIND_OF = new Map(Object.entries(KINDS).flatMap(([k, v]) => [...v.ext].map((e) => [e, k])));

const nameOf = (path) => path.slice(path.lastIndexOf("/") + 1);
const dirOf = (path) => { const i = path.lastIndexOf("/"); return i < 0 ? "" : path.slice(0, i); };

export function kindOf(path) {
  const name = nameOf(path), low = name.toLowerCase();
  if (low === "thumbs.db" || low === ".ds_store" || low.startsWith("~$")) return "leftover";
  const dot = name.lastIndexOf(".");
  return (dot > 0 && KIND_OF.get(low.slice(dot + 1))) || "other";
}

/** Space per kind and per top folder, biggest first. A folder's `path` is "" for files loose in the chosen folder. */
export function breakdown(files) {
  const kinds = new Map(), folders = new Map();
  const add = (m, k, f) => { const v = m.get(k) || { key: k, n: 0, bytes: 0 }; v.n++; v.bytes += f.size; m.set(k, v); };
  for (const f of files) {
    add(kinds, kindOf(f.path), f);
    add(folders, f.path.includes("/") ? f.path.split("/")[0] : "", f);
  }
  const big = (m) => [...m.values()].sort((a, b) => b.bytes - a.bytes || a.key.localeCompare(b.key));
  return { total: sumBytes(files), kinds: big(kinds), folders: big(folders) };
}

/**
 * The paths kept because a session needs them: every session file, everything in the folder it sits in (and below), and
 * everything inside a Mac session or library folder. A session loose in the chosen folder protects that folder's own loose
 * files and folders named like a session's sound (Samples, Audio Files…), not the whole scan.
 */
const SOUND_DIR = /^(samples?|audio( files)?|recorded|recordings?|media|bounces?|bounced files|session file backups|backup|fade files|pool|wavs?)$/i;
export function sessionPaths(files) {
  const dirs = new Set();
  let rootSession = false;
  for (const f of files) if (kindOf(f.path) === "session") { const d = dirOf(f.path); if (d) dirs.add(d); else rootSession = true; }
  const safe = new Set();
  for (const f of files) {
    const parts = f.path.split("/").slice(0, -1);
    let hit = kindOf(f.path) === "session" || (rootSession && (!parts.length || SOUND_DIR.test(parts[0])));
    for (let i = 0, d = ""; !hit && i < parts.length; i++) {
      d = d ? `${d}/${parts[i]}` : parts[i];
      hit = PACKAGE.test(parts[i]) || dirs.has(d);
    }
    if (hit) safe.add(f.path);
  }
  return safe;
}

export const AGES = [[0, "Any age"], [30, "Not used in a month"], [182, "Not used in 6 months"], [365, "Not used in a year"], [730, "Not used in 2 years"]];

/** The files that may go: the kinds asked for (none = all), old enough, not in a kept folder, not needed by a session. */
export function pool(files, { kinds = [], days = 0, keep = [], safe = null, now = Date.now() } = {}) {
  const want = new Set(kinds), kept = new Set(keep), before = now - days * DAY;
  return files.filter((f) => (!want.size || want.has(kindOf(f.path)))
    && (!days || f.used <= before)
    && !(kept.size && kept.has(f.path.includes("/") ? f.path.split("/")[0] : ""))
    && !safe?.has(f.path));
}

// ---- duplicates, in the page ----

const CHUNK = 4 * 1024 * 1024;
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

/**
 * Groups of byte-identical files, as the Windows app's finder answers them: [{ size, files: [path…] }].
 * Only files of the same size are opened. They are read a piece at a time and split apart at the first piece that
 * differs, so two long videos never have to fit in memory and most pairs are told apart by their first piece.
 * `blobOf(file)` gives the file to read; one that can't be read is left out, never called a copy. null when stopped.
 */
export async function findDuplicates(files, blobOf, { stopped = () => false, tick = () => {}, chunk = CHUNK, digest } = {}) {
  const hash = digest || (async (buf) => hex(await crypto.subtle.digest("SHA-256", buf)));
  const bySize = new Map();
  for (const f of files) if (f.size > 0) bySize.set(f.size, [...(bySize.get(f.size) || []), f]);
  const out = [];
  let read = 0;
  for (const [size, same] of bySize) {
    if (same.length < 2) continue;
    let groups = [same];
    for (let at = 0; at < size && groups.length; at += chunk) {
      const next = [];
      for (const g of groups) {
        const parts = new Map();
        for (const f of g) {
          if (stopped()) return null;
          try {
            const blob = await blobOf(f);
            if (blob.size !== size) continue;            // changed since the scan
            const h = await hash(await blob.slice(at, at + chunk).arrayBuffer());
            parts.set(h, [...(parts.get(h) || []), f]);
          } catch { /* unreadable: not a copy of anything */ }
          if (at === 0) tick(++read);
        }
        for (const p of parts.values()) if (p.length > 1) next.push(p);
      }
      groups = next;
    }
    for (const g of groups) out.push({ size, files: g.map((f) => f.path) });
  }
  return out;
}

/** Is this still the file that was reviewed? Asked right before it is deleted. */
export const unchanged = (f, now) => !!now && now.size === f.size && now.lastModified === f.used;
