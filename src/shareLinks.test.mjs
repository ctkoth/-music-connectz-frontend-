import test from "node:test";
import assert from "node:assert/strict";
import { CARD_FILE, CHANNELS, VIDEO_APPS, canShareFiles, cardPath, channelLinks, sharePayload, taggedUrl } from "./shareLinks.js";

const ORIGIN = "https://musicconnectz.net";

test("a card's address is stamped with the channel it goes out on, and only with a clean slug", () => {
  assert.equal(taggedUrl("/s/abc123", "share_x", ORIGIN), "https://musicconnectz.net/s/abc123?src=share_x");
  assert.equal(taggedUrl("/s/abc123", "", ORIGIN), "https://musicconnectz.net/s/abc123");
  assert.equal(taggedUrl("/s/abc123", "Share X!", ORIGIN), "https://musicconnectz.net/s/abc123", "a bad tag is dropped, the link still works");
  assert.equal(taggedUrl("/s/abc123", "x".repeat(25), ORIGIN), "https://musicconnectz.net/s/abc123", "longer than the server keeps");
  assert.equal(taggedUrl("https://musicconnectz.net/s/abc123", "share_tg"), "https://musicconnectz.net/s/abc123?src=share_tg");
});

test("an existing query survives, and an existing src is replaced rather than doubled", () => {
  assert.equal(taggedUrl("/s/abc?beat=1", "share_li", ORIGIN), "https://musicconnectz.net/s/abc?beat=1&src=share_li");
  assert.equal(taggedUrl("/s/abc?src=old", "share_fb", ORIGIN), "https://musicconnectz.net/s/abc?src=share_fb");
});

test("every channel's tag is a slug the server's funnel keeps", () => {
  const server = /^[a-z0-9][a-z0-9_-]{0,23}$/;
  for (const c of CHANNELS) assert.ok(server.test(c.src), c.src);
  assert.equal(new Set(CHANNELS.map((c) => c.src)).size, CHANNELS.length, "one tag per channel, or two channels read as one");
});

test("each channel's address carries its OWN tag and the text where the service reads one", () => {
  const links = channelLinks({ url: "/s/tok", text: "The AI coach gave my take 8.4/10", origin: ORIGIN });
  assert.deepEqual(links.map((l) => l.key), ["x", "linkedin", "facebook", "telegram", "whatsapp"]);
  const by = Object.fromEntries(links.map((l) => [l.key, l.href]));
  assert.ok(by.x.startsWith("https://twitter.com/intent/tweet?text="));
  assert.ok(by.x.includes(encodeURIComponent("https://musicconnectz.net/s/tok?src=share_x")));
  assert.ok(by.linkedin.includes(encodeURIComponent("src=share_li")));
  assert.ok(by.facebook.includes(encodeURIComponent("src=share_fb")));
  assert.ok(by.telegram.startsWith("https://t.me/share/url?"));
  assert.ok(by.telegram.includes(encodeURIComponent("src=share_tg")));
  assert.ok(by.whatsapp.startsWith("https://wa.me/?text="));
  assert.ok(by.whatsapp.includes(encodeURIComponent("src=share_wa")));
  assert.ok(by.x.includes(encodeURIComponent("8.4/10")), "the text is the score the member was shown");
});

test("the text is escaped, so a score line cannot break the address it rides in", () => {
  const [x] = channelLinks({ url: "/s/t", text: "a&b=c #1 ?", origin: ORIGIN });
  assert.ok(!/text=a&b/.test(x.href));
  assert.ok(x.href.includes("a%26b%3Dc%20%231%20%3F"));
});

test("the picture's address is the server's, for exactly two shapes", () => {
  assert.equal(cardPath("tok", "square"), "/api/economy/scores/tok/card.png?format=square");
  assert.equal(cardPath("tok", "story"), "/api/economy/scores/tok/card.png?format=story");
  assert.equal(cardPath("tok", "wide"), "/api/economy/scores/tok/card.png?format=square", "anything else is the square, never a new shape");
  assert.equal(cardPath("a/b", "story"), "/api/economy/scores/a%2Fb/card.png?format=story", "a token cannot walk the path");
  assert.ok(CARD_FILE.square.endsWith(".png") && CARD_FILE.story.endsWith(".png"));
});

test("files are only offered when the browser says it can share them", () => {
  const files = [{ name: "a.png" }];
  assert.equal(canShareFiles({ canShare: () => true }, files), true);
  assert.equal(canShareFiles({ canShare: () => false }, files), false);
  assert.equal(canShareFiles({}, files), false, "a desktop browser without canShare");
  assert.equal(canShareFiles(undefined, files), false);
  assert.equal(canShareFiles({ canShare: () => true }, []), false, "nothing to share is not a share");
  assert.equal(canShareFiles({ canShare: () => { throw new Error("nope"); } }, files), false, "a throwing browser is a no");
});

test("with a picture attached the link rides inside the text; without, it stays its own field", () => {
  const withFile = sharePayload({ text: "My score", url: "https://x/s/t", files: [{ name: "a.png" }] });
  assert.equal(withFile.text, "My score https://x/s/t");
  assert.equal(withFile.url, undefined);
  assert.equal(withFile.files.length, 1);
  const plain = sharePayload({ text: "My score", url: "https://x/s/t" });
  assert.equal(plain.url, "https://x/s/t");
  assert.equal(plain.text, "My score");
  assert.equal(plain.files, undefined);
});

test("the video apps are named, not given a button that cannot post", () => {
  assert.deepEqual(VIDEO_APPS, ["TikTok", "Instagram", "YouTube Shorts"]);
  assert.ok(!CHANNELS.some((c) => /tiktok|instagram|youtube/i.test(c.key + c.label)), "no fake direct-post channels");
});
