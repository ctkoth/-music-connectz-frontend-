// Where a score card can go, as plain addresses and plain decisions.
//
// A share link is the card's own page (/s/<token>) with the CHANNEL it went out on stamped into `?src=`. That is the
// attribution the funnel already keeps: `track.js` reads `src` once on the first page of a visit and carries it to the
// trial, the register screen and the account, so FunnelZ's per-channel table finally shows which share channel
// produced scores and accounts, and not only arrivals. The slugs follow the server's rule (a-z, 0-9, _ and -, 24 at
// most) and nothing about the member is in them.
//
// What this file does NOT do is pretend a web page can post to a video app. X, LinkedIn, Facebook, Telegram and
// WhatsApp take a link from a web address; TikTok, Instagram Reels and Stories and YouTube Shorts take a picture or a
// video from the app itself, so for those the way out is the device's own share sheet with the picture attached
// (Web Share level 2), or saving the picture and posting it there. The screen says so rather than showing an icon
// that opens a blank page.
//
// Pure, so it runs under plain node: no React, no DOM and nothing from import.meta.env. `origin` is passed in.

const enc = encodeURIComponent;

/** The picture's own shapes: the square is the feed post, the story is 9:16 for Reels, TikTok and Shorts. */
export const FORMATS = { square: "square", story: "story" };

export const CARD_FILE = { square: "music-connectz-score.png", story: "music-connectz-score-story.png" };

/** Where the picture is served: the server draws it from the stored score, never from anything sent here. */
export const cardPath = (token, format = "square") =>
  `/api/economy/scores/${enc(token)}/card.png?format=${format === "story" ? "story" : "square"}`;

/** The card's page address, absolute, stamped with the channel it goes out on. A tag that is not a clean slug is
 *  dropped (the address still works, untagged), and a relative address with no origin is returned as given. */
export function taggedUrl(url, src, origin = "") {
  const full = /^https?:\/\//i.test(url) ? url : `${origin}${url}`;
  if (!src || !/^[a-z0-9][a-z0-9_-]{0,23}$/.test(src)) return full;
  try {
    const u = new URL(full);
    u.searchParams.set("src", src);
    return u.toString();
  } catch {
    return full;
  }
}

/** The channels that take a LINK from a web address. `text` is the line to go with it where the service reads one. */
export const CHANNELS = [
  { key: "x", label: "X", src: "share_x", href: (u, t) => `https://twitter.com/intent/tweet?text=${enc(t)}&url=${enc(u)}` },
  { key: "linkedin", label: "LinkedIn", src: "share_li", href: (u) => `https://www.linkedin.com/sharing/share-offsite/?url=${enc(u)}` },
  { key: "facebook", label: "Facebook", src: "share_fb", href: (u, t) => `https://www.facebook.com/sharer/sharer.php?u=${enc(u)}&quote=${enc(t)}` },
  { key: "telegram", label: "Telegram", src: "share_tg", href: (u, t) => `https://t.me/share/url?url=${enc(u)}&text=${enc(t)}` },
  { key: "whatsapp", label: "WhatsApp", src: "share_wa", href: (u, t) => `https://wa.me/?text=${enc(`${t} ${u}`)}` },
];

/** Every channel's share address, each carrying its own `?src=`: [{key, label, src, href}]. */
export function channelLinks({ url, text, origin = "" }) {
  return CHANNELS.map((c) => ({
    key: c.key, label: c.label, src: c.src,
    href: c.href(taggedUrl(url, c.src, origin), text || ""),
  }));
}

/** The apps that take a picture or video from their own app, named on screen so nobody looks for a button that
 *  cannot exist on a web page. */
export const VIDEO_APPS = ["TikTok", "Instagram", "YouTube Shorts"];

/** True only when the browser says it can share these files. Never assumed: a desktop browser, an in-app browser and
 *  an older phone all answer no, and the screen then offers the download instead of a button that fails. */
export function canShareFiles(nav, files) {
  try {
    return !!(nav && typeof nav.canShare === "function" && files?.length && nav.canShare({ files }));
  } catch {
    return false;
  }
}

/** What goes to navigator.share. With a picture attached the link rides INSIDE the text, because several share targets
 *  drop a separate `url` once there is a file, and a card with no way back is a poster. */
export function sharePayload({ text, url, files = [], title = "Music ConnectZ" }) {
  if (files.length) return { title, text: `${text} ${url}`.trim(), files };
  return { title, text, url };
}

/** The line under the buttons: which of them post straight from here and which hand the picture to an app. */
export const VIDEO_NOTE =
  "TikTok, Instagram and YouTube take a post from their own app, not from a web page: share to them from your phone's " +
  "sheet, or save the story card and upload it there.";
