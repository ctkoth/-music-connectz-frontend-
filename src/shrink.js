// What "make it smaller" does to a file, decided before any work. Pure, so it runs under plain node; shrinkMedia.js does the work, on the
// member's own device. It costs us nothing and is every plan's: a tier says how much may be stored, never whether it may be made smaller.
const MB = 1024 * 1024;
export const PICTURE_SIDE = 2560;        // sharp on any phone or laptop screen
export const MP3_KBPS = 256;
const SHORT_SIDE = 1080;
const WORTH = 0.8;                       // a copy over 80% of the original isn't worth the loss

export const sizeText = (n) => (n < MB ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / MB).toFixed(n < 10 * MB ? 1 : 0)} MB`);

/** Can this be made smaller at all, and what will be done? null when there is nothing worth doing. */
export function shrinkPlan(file, kind) {
  const type = String(file?.type || "").split(";")[0].toLowerCase();
  const name = String(file?.name || "").toLowerCase();
  const size = file?.size || 0;
  if (file?.shrunk) return null;          // made here already: a second pass only loses more
  if (kind === "image") {
    // An animated or drawn file would lose what it is.
    if (/gif|svg/.test(type) || /\.(gif|svg)$/.test(name) || size < 0.7 * MB) return null;
    return { kind, says: `At most ${PICTURE_SIDE} pixels across. Looks the same on a screen.` };
  }
  if (kind === "audio") {
    if (size < 4 * MB || /webm|ogg|opus/.test(type)) return null;
    return { kind, says: `A ${MP3_KBPS} kbps MP3. Send the original instead if this is the master you'll release.` };
  }
  if (kind === "video") return size < 8 * MB ? null : { kind, says: "Up to 1080p. It takes a while on a phone, and this screen has to stay open." };
  return null;
}

/** The size a picture is redrawn at. Never larger than it was. */
export function fitWithin(w, h, side = PICTURE_SIDE) {
  const k = Math.min(1, side / Math.max(w, h, 1));
  return { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) };
}

/** Size and bits a second for a video. Encoders want even sides; the short side is what "1080p" means either way up. */
export function videoTarget(w, h, fps = 30) {
  const k = Math.min(1, SHORT_SIDE / Math.max(1, Math.min(w, h)));
  const even = (n) => Math.max(2, Math.round((n * k) / 2) * 2);
  const width = even(w), height = even(h);
  const rate = Math.min(60, Math.max(1, fps || 30));
  // Twice the frames is not twice the work: neighbours are alike.
  const bitrate = Math.round(Math.max(600_000, width * height * 30 * 0.075 * Math.sqrt(rate / 30)));
  return { width, height, bitrate };
}

/** Roughly what comes out, to refuse early rather than make somebody wait for a file no smaller. */
export const videoBytes = (seconds, bitrate) => Math.round((seconds * (bitrate + 160_000)) / 8);
export const isWorth = (before, after) => after > 0 && after < before * WORTH;

/** song.wav -> song.mp3 */
export const renamed = (name, ext) => `${String(name || "file").replace(/\.[^.]+$/, "") || "file"}.${ext}`;

/** "84 MB → 11 MB, 87% smaller" */
export const savedLine = (before, after) => `${sizeText(before)} → ${sizeText(after)}, ${Math.round((1 - after / before) * 100)}% smaller`;
