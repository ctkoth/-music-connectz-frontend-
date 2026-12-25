// A 9:16 picture for a song clip: the cover (or none), the title and who it is by. Drawn on the device; the video is made from it in VideoZ.
import { wrap } from "./songReportImage.js";

export const CARD = { w: 1080, h: 1920 };
const FONT = "Poppins, system-ui, sans-serif", PAD = 80;

const loadPicture = (file) => new Promise((ok, no) => {
  const url = URL.createObjectURL(file), img = new Image();
  img.onload = () => ok({ img, done: () => URL.revokeObjectURL(url) });
  img.onerror = () => { URL.revokeObjectURL(url); no(new Error("That picture couldn't be opened. PNG, JPEG and WebP work.")); };
  img.src = url;
});

/** -> a PNG Blob */
export async function songCard({ title, artist, cover }) {
  const cv = Object.assign(document.createElement("canvas"), { width: CARD.w, height: CARD.h }), c = cv.getContext("2d");
  const pic = cover ? await loadPicture(cover) : null;
  const bg = c.createLinearGradient(0, 0, CARD.w, CARD.h);
  bg.addColorStop(0, "#2a0f4a"); bg.addColorStop(0.55, "#150a26"); bg.addColorStop(1, "#07202b");
  c.fillStyle = bg; c.fillRect(0, 0, CARD.w, CARD.h);
  let y = 620;
  if (pic) {
    // Behind: the cover shrunk to a few pixels and stretched back, which is a blur every browser can do.
    const tiny = Object.assign(document.createElement("canvas"), { width: 18, height: 32 }), k = Math.max(18 / pic.img.width, 32 / pic.img.height);
    tiny.getContext("2d").drawImage(pic.img, (18 - pic.img.width * k) / 2, (32 - pic.img.height * k) / 2, pic.img.width * k, pic.img.height * k);
    c.imageSmoothingQuality = "high"; c.drawImage(tiny, -60, -60, CARD.w + 120, CARD.h + 120);
    c.fillStyle = "rgba(5,2,14,0.55)"; c.fillRect(0, 0, CARD.w, CARD.h);
    // In front: the whole cover, never cropped.
    const box = CARD.w - PAD * 2, s = Math.min(box / pic.img.width, box / pic.img.height), w = pic.img.width * s, h = pic.img.height * s, x = (CARD.w - w) / 2, top = 330 + (box - h) / 2;
    c.save(); c.beginPath(); if (c.roundRect) c.roundRect(x, top, w, h, 36); else c.rect(x, top, w, h); c.clip(); c.drawImage(pic.img, x, top, w, h); c.restore();
    pic.done();
    y = 330 + box + 70;
  }
  c.textAlign = "center"; c.textBaseline = "top";
  const write = (text, size, weight, color, lines) => {
    c.font = `${weight} ${size}px ${FONT}`; c.fillStyle = color;
    for (const l of wrap(text, CARD.w - PAD * 2, (t) => c.measureText(t).width).slice(0, lines)) { c.fillText(l, CARD.w / 2, y); y += size * 1.2; }
  };
  write(title || "My song", pic ? 84 : 128, 800, "#ffffff", 3);
  y += 14;
  if (artist) write(artist, 48, 600, "#d8d2e8", 1);
  return new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error("The picture couldn't be made in this browser."))), "image/png"));
}
