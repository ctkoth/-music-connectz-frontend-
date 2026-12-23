// The song report as one picture to keep: the preview on Free, the whole report once it is open. It draws only what the
// server put in `report`, so a preview can't show anything the screen couldn't. No React here; the painter runs twice, once
// on nothing to find out how tall the picture is.
import { ratingHex as tone, ratingText } from "./rating.js";

export const WIDTH = 1080;
const PAD = 60, FONT = "Poppins, system-ui, sans-serif";

/** Break text to a width, at ordinary spaces only (a no-break space holds a 🔒 to its label). `measure` is the canvas's own, so a line can never run off the edge. */
export function wrap(text, width, measure) {
  const out = [];
  let line = "";
  for (const word of String(text || "").split(/[ \t\n]+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(next) > width) { out.push(line); line = word; } else line = next;
  }
  return line ? [...out, line] : out;
}

export const fileName = (report) => `songz-${report.open ? "full-report" : "preview"}${report.take_id ? `-${report.take_id}` : ""}.png`;

function paint(c, report, song, icons, height) {
  let y = PAD;
  const text = (s, x, size, color, { weight = 400, width = WIDTH - PAD - x, gap = 1.4, after = 0 } = {}) => {
    c.font = `${weight} ${size}px ${FONT}`; c.fillStyle = color; c.textAlign = "left"; c.textBaseline = "top";
    for (const l of wrap(s, width, (t) => c.measureText(t).width)) { c.fillText(l, x, y); y += size * gap; }
    y += after;
  };
  const face = (img, x, top, d, ring) => {
    c.save(); c.beginPath(); c.arc(x + d / 2, top + d / 2, d / 2, 0, 7); c.fillStyle = "#1d0d33"; c.fill(); c.clip();
    if (img) c.drawImage(img, x, top, d, d);
    c.restore();
    if (ring == null) return;
    for (const [a, alpha] of [[1, 0.2], [ring / 10, 1]]) {
      c.globalAlpha = alpha; c.strokeStyle = tone(ring); c.lineWidth = 9; c.lineCap = "round";
      c.beginPath(); c.arc(x + d / 2, top + d / 2, d / 2 + 9, -Math.PI / 2, -Math.PI / 2 + a * 2 * Math.PI); c.stroke();
    }
    c.globalAlpha = 1;
  };
  const right = (s, top, size, color) => {
    c.font = `800 ${size}px ${FONT}`; c.fillStyle = color; c.textAlign = "right"; c.textBaseline = "top"; c.fillText(s, WIDTH - PAD, top);
  };

  const bg = c.createLinearGradient(0, 0, 0, height || 1);
  bg.addColorStop(0, "#150a26"); bg.addColorStop(0.5, "#1d0d33"); bg.addColorStop(1, "#0b0614");
  c.fillStyle = bg; c.fillRect(0, 0, WIDTH, height || 1);

  face(icons["songz.png"], PAD, y, 150);
  const top = y;
  if (typeof song.exact === "number") right(ratingText(song.exact), top + 14, 104, tone(song.exact));
  y += 16;
  text("SongZ", PAD + 180, 54, "#ffffff", { weight: 800, width: 480, gap: 1.15 });
  text(report.open ? "Full song report" : "Song report preview", PAD + 180, 32, "#f0abfc", { weight: 600, width: 480 });
  if (song.genre) text(song.genre, PAD + 180, 26, "#a5a1b5", { width: 480 });
  y = Math.max(y, top + 150) + 50;

  for (const p of report.parts) {
    c.fillStyle = "rgba(255,255,255,0.14)"; c.fillRect(PAD, y, WIDTH - PAD * 2, 2);
    y += 40;
    const start = y;
    face(icons[p.icon], PAD + 9, y + 9, 120, p.exact);
    right(ratingText(p.exact), y + 18, 84, tone(p.exact));
    const x = PAD + 175;
    y += 14;
    text(p.who, x, 42, "#ffffff", { weight: 800, width: 600, gap: 1.2 });
    text([p.label, p.who !== p.job && p.job, p.where].filter(Boolean).join(" · "), x, 26, "#a5a1b5", { width: 600 });
    y = Math.max(y, start + 145) + 22;
    if (p.strength) text(`What's working: ${p.strength}`, PAD, 30, "#a7f3d0", { after: 12 });
    if (p.dims) {
      for (const d of p.dims) {
        right(String(d.value), y - 4, 40, tone(d.value));
        text(d.label, PAD, 32, "#ffffff", { weight: 700, width: 700 });
        c.fillStyle = "rgba(255,255,255,0.12)"; c.fillRect(PAD, y + 4, WIDTH - PAD * 2, 12);
        c.fillStyle = tone(d.value); c.fillRect(PAD, y + 4, ((WIDTH - PAD * 2) * d.value) / 10, 12);
        y += 32;
        if (d.why) text(d.why, PAD, 27, "#d6d3e0");
        if (d.tip) text(`→ ${d.tip}`, PAD, 27, "#67e8f9");
        y += 18;
      }
      for (const r of p.card?.what_if?.rows || []) {
        if (r.overall != null) text(`What if ${r.label} went to ${r.to}? This part would be ${ratingText(r.overall)}.`, PAD, 27, "#fcd34d");
      }
    } else if (p.locked?.length) {
      text(`In the full report: ${p.locked.map((l) => `🔒 ${l}`.replace(/ /g, "\u00a0")).join("  ")}`, PAD, 27, "#fcd34d");
    }
    y += 34;
  }
  c.fillStyle = "rgba(255,255,255,0.14)"; c.fillRect(PAD, y, WIDTH - PAD * 2, 2);
  y += 30;
  text("musicconnectz.net · scored by an AI coach. It reads one song. It doesn't predict streams.", PAD, 24, "#a5a1b5");
  return Math.ceil(y + PAD);
}

const load = async (sources) => {
  for (const src of sources) {
    const img = new Image();
    img.src = src;
    try { await img.decode(); return img; } catch { /* the next source, or none */ }
  }
  return null;
};

/** A PNG of the report. `sources` is IconImg's own list for an icon. `song` is { exact, genre } when the report was scored a moment ago and doesn't carry them itself. */
export async function reportPng(report, sources, song = {}) {
  const names = [...new Set(["songz.png", ...report.parts.map((p) => p.icon)])];
  const [imgs] = await Promise.all([Promise.all(names.map((n) => load(sources(n)))), document.fonts?.ready]);
  const icons = Object.fromEntries(names.map((n, i) => [n, imgs[i]]));
  const s = { exact: song.exact ?? report.exact, genre: song.genre || report.genre };
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH; canvas.height = 1;
  const height = paint(canvas.getContext("2d"), report, s, icons, 0);
  canvas.height = height;
  paint(canvas.getContext("2d"), report, s, icons, height);
  return new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error("The picture couldn't be made."))), "image/png"));
}
