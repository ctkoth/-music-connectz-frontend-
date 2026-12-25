// node --test seo/
//
// The two properties worth holding this file to:
//
//   Member text never becomes markup. A post title is written by a member and
//   lands inside an HTML attribute. If escaping slips, a title is a script tag.
//
//   Nothing ever breaks the page. Every failure path returns the shell as it
//   arrived — a missing preview is a disappointment, a blank page is an outage.
import { strict as assert } from "node:assert";
import { test } from "node:test";
import {
  MARK_END, MARK_START, absolute, clamp, escapeHtml, htmlFor, injectMeta,
  metaFor, STATIC_PAGES, routeFor,
} from "./meta.mjs";

const SHELL = `<!doctype html><html><head>${MARK_START}<title>Music ConnectZ</title>${MARK_END}</head><body><div id="root"></div></body></html>`;
const shell = async () => SHELL;

test("the three public routes are recognised, and nothing else is", () => {
  assert.equal(routeFor("/p/412").kind, "post");
  assert.equal(routeFor("/u/corey").kind, "profile");
  assert.equal(routeFor("/pl/9").kind, "playlist");
  assert.equal(routeFor("/p/412/").kind, "post");
  for (const p of ["/", "/singz", "/login", "/p/", "/p/abc", "/u/", "/pl/x",
                   "/p/1/extra", "/privacy.html"]) {
    assert.equal(routeFor(p), null, p);
  }
});

test("a username with a path separator cannot escape its route", () => {
  assert.equal(routeFor("/u/../../etc/passwd"), null);
  assert.equal(routeFor("/u/a%2Fb"), null);
});

test("member text is escaped, not rendered", () => {
  const nasty = `</title><script>alert(1)</script>`;
  const m = metaFor("post", { title: nasty, author: "x", description: nasty },
                    { path: "/p/1" });
  const html = injectMeta(SHELL, m);
  assert.ok(!html.includes("<script>alert(1)"), "a script tag survived escaping");
  assert.ok(!html.includes("</title><script"), "a title was closed early");
  assert.ok(html.includes("&lt;script&gt;"));
});

test("a quote in a title cannot open a new attribute", () => {
  const m = metaFor("post", { title: `" onload="steal()`, author: "x" }, { path: "/p/1" });
  const html = injectMeta(SHELL, m);
  assert.ok(!/content="[^"]*"\s+onload=/.test(html), "an attribute was injected");
  assert.ok(html.includes("&quot;"));
});

test("JSON-LD cannot close its own script element", () => {
  const m = metaFor("post", { title: "</script><script>x()</script>", author: "a" },
                    { path: "/p/1" });
  const html = injectMeta(SHELL, m);
  const block = html.slice(html.indexOf("application/ld+json"));
  assert.ok(!block.includes("</script><script>"), "the JSON-LD block was broken out of");
});

test("escapeHtml covers every character that changes parsing", () => {
  assert.equal(escapeHtml(`&<>"'`), "&amp;&lt;&gt;&quot;&#39;");
  assert.equal(escapeHtml(null), "");
});

test("a post quotes the member before it describes the post", () => {
  const said = metaFor("post", { title: "T", author: "a", description: "my own words" },
                       { path: "/p/1" });
  assert.equal(said.description, "my own words");
  const silent = metaFor("post", { title: "T", author: "a", media_type: "audio", rating: 8 },
                         { path: "/p/1" });
  assert.ok(silent.description.includes("Track by a"));
  assert.ok(silent.description.includes("8/10"));
});

test("each kind gets a title that says whose it is", () => {
  assert.ok(metaFor("post", { title: "Song", author: "kay" }, { path: "/p/1" })
    .title.includes("by kay"));
  assert.ok(metaFor("profile", { username: "kay", display_name: "Kay" }, { path: "/u/kay" })
    .title.includes("@kay"));
  assert.ok(metaFor("playlist", { title: "Set", owner: "kay", count: 3 }, { path: "/pl/1" })
    .title.includes("by kay"));
});

test("og:image is always absolute, and falls back to the site card", () => {
  const o = "https://musicconnectz.net";
  assert.equal(absolute("/a.png", o), o + "/a.png");
  assert.equal(absolute("https://cdn/x.png", o), "https://cdn/x.png");
  assert.equal(absolute("javascript:alert(1)", o), "");
  const m = metaFor("post", { title: "T", author: "a", media_type: "audio" }, { path: "/p/1" });
  assert.ok(m.image.startsWith("https://"));
});

test("long text is cut on a word boundary", () => {
  const out = clamp("word ".repeat(80), 40);
  assert.ok(out.length <= 40);
  assert.ok(out.endsWith("…"));
  assert.equal(clamp("short", 40), "short");
});

test("a shell with no markers comes back untouched", () => {
  const plain = "<html><head><title>x</title></head></html>";
  const m = metaFor("post", { title: "T", author: "a" }, { path: "/p/1" });
  assert.equal(injectMeta(plain, m), plain);
});

test("a route we don't handle is served the shell without a fetch", async () => {
  let called = false;
  const out = await htmlFor("/singz", {
    getShell: shell,
    fetchImpl: async () => { called = true; throw new Error("should not run"); },
  });
  assert.equal(out, SHELL);
  assert.equal(called, false);
});

test("a private post — 404 from the API — is given nothing extra", async () => {
  const out = await htmlFor("/p/7", {
    getShell: shell,
    fetchImpl: async () => ({ ok: false, status: 404, json: async () => ({}) }),
  });
  assert.equal(out, SHELL);
});

test("an API that is down, slow or lying never breaks the page", async () => {
  for (const bad of [
    async () => { throw new Error("network"); },
    async () => ({ ok: true, json: async () => { throw new Error("not json"); } }),
    async () => ({ ok: true, json: async () => null }),
    async () => ({ ok: true, json: async () => ({}) }),          // no title, no author
    async () => ({ ok: true, json: async () => "a string" }),
  ]) {
    assert.equal(await htmlFor("/p/7", { getShell: shell, fetchImpl: bad }), SHELL);
  }
});

test("a real post is injected end to end", async () => {
  const out = await htmlFor("/p/412", {
    getShell: shell,
    fetchImpl: async (url) => {
      assert.ok(url.endsWith("/api/postz/412/"), url);
      return { ok: true, json: async () => ({
        id: 412, title: "Midnight Take", author: "kay", media_type: "audio",
        description: "One take, no punch-ins.", rating: 8,
      }) };
    },
  });
  assert.ok(out.includes("<title>Midnight Take by kay — Music ConnectZ</title>"));
  assert.ok(out.includes('content="One take, no punch-ins."'));
  assert.ok(out.includes('property="og:type" content="music.song"'));
  assert.ok(out.includes('"@type":"MusicRecording"'));
  assert.ok(out.includes('href="https://musicconnectz.net/p/412"'));
  assert.ok(out.includes('<div id="root">'), "the app shell must still be there");
});

test("a score card previews the coach's score and its own image", () => {
  assert.equal(routeFor("/s/YVjgr2YDWUOppoP1").kind, "score");
  assert.equal(routeFor("/s/../x"), null);
  const m = metaFor("score", { score: 8, label: "RapZ", username: "corey", verdict: "Flow is locked.",
                               image: "/api/economy/scores/abc/card.png" },
                    { origin: "https://musicconnectz.net", path: "/s/abc" });
  assert.match(m.title, /^8\/10 on RapZ — @corey/);
  assert.equal(m.image, "https://musicconnectz.net/api/economy/scores/abc/card.png");
  assert.match(m.description, /Flow is locked/);
  assert.equal(metaFor("score", { score: null }), null);
});

// ---- the coach's read on a post: public reads sell the link, nothing else does ----

const READ = { score: 9, verdict: "Quartz-bright hook that lands. Breath runs out on the last bar.",
               strengths: ["Zinnia-clean entry"], fixes: ["Mulberry breath marks"], next_drill: "Saffron drill" };
const POST = { title: "Night Drive", author: "kay", media_type: "audio", description: "A first take." };
const publicRead = { state: "shown", public: true, read: READ,
                     card_image: "/api/economy/postz/7/coach-card.png" };

test("a public read puts the score in the title, the verdict's first sentence in the description, and its card in the image", () => {
  const m = metaFor("post", { ...POST, coach: publicRead }, { path: "/p/7" });
  assert.equal(m.title, "Night Drive — 9/10 from the Music ConnectZ coach");
  assert.equal(m.description, "Quartz-bright hook that lands.");
  assert.equal(m.image, "https://musicconnectz.net/api/economy/postz/7/coach-card.png");
  const html = injectMeta(SHELL, m);
  assert.ok(html.includes('og:title" content="Night Drive — 9/10 from the Music ConnectZ coach"'));
  assert.ok(html.includes('twitter:image" content="https://musicconnectz.net/api/economy/postz/7/coach-card.png"'));
});

test("a long title is cut, never the score", () => {
  const m = metaFor("post", { ...POST, title: "x".repeat(300), coach: publicRead }, { path: "/p/7" });
  assert.ok(m.title.endsWith(" — 9/10 from the Music ConnectZ coach"));
  assert.ok(m.title.length <= 100);
});

test("a read kept for members, a locked card and a private read put NOTHING about the score in any tag", () => {
  const cases = {
    // The server answered as a stranger: a members-only read is a locked card.
    locked: { state: "locked", reason: "The coach's read on this song is for members. It's free to join.", label: "SingZ" },
    none: { state: "none" },
    // And if this function were ever handed a member's copy, `public:false`
    // still keeps it out of the tags.
    memberCopy: { state: "shown", public: false, read: READ },
    memberCopyWithImage: { state: "shown", public: false, read: READ, card_image: "/api/economy/postz/7/coach-card.png" },
  };
  for (const [name, coach] of Object.entries(cases)) {
    const m = metaFor("post", { ...POST, coach, score: READ }, { path: "/p/7" });
    const html = injectMeta(SHELL, m);
    for (const secret of ["9/10", "Quartz-bright", "Zinnia", "Mulberry", "Saffron", "coach-card", "from the Music ConnectZ coach"]) {
      assert.ok(!html.includes(secret), `${name}: ${secret} leaked into the preview`);
    }
    assert.equal(m.title, "Night Drive by kay — Music ConnectZ", name);
    assert.equal(m.image, "https://musicconnectz.net/og-card.png", name);
  }
});

test("the JSON-LD never carries read content either way", () => {
  for (const coach of [publicRead, { state: "locked" }, { state: "none" }]) {
    const m = metaFor("post", { ...POST, coach }, { path: "/p/7" });
    const ld = JSON.stringify(m.jsonLd);
    for (const secret of ["Zinnia", "Mulberry", "Saffron", "reviewRating"]) assert.ok(!ld.includes(secret), secret);
  }
});

test("a read with a hostile verdict is escaped like any other member-visible text", () => {
  const nasty = { ...publicRead, read: { ...READ, verdict: `"><script>alert(1)</script>. Second.` } };
  const html = injectMeta(SHELL, metaFor("post", { ...POST, coach: nasty }, { path: "/p/7" }));
  assert.ok(!html.includes("<script>alert(1)"));
});

test("a post with no coach key at all is exactly what it was before reads existed", () => {
  const m = metaFor("post", { title: "T", author: "a", description: "my own words" }, { path: "/p/1" });
  assert.equal(m.description, "my own words");
  assert.equal(m.title, "T by a — Music ConnectZ");
});

test("static public pages get their own title and canonical, with no fetch", async () => {
  for (const p of ["/try/singz", "/try/rapz", "/try", "/explore", "/tool/metz", "/try/SINGZ/"]) {
    assert.equal(routeFor(p).kind, "static", p);
  }
  let fetched = false;
  const html = await htmlFor("/try/singz", {
    getShell: shell,
    fetchImpl: async () => { fetched = true; throw new Error("no fetch for a static page"); },
  });
  assert.equal(fetched, false);
  assert.match(html, /<title>Free AI Singing Coach/);
  assert.match(html, /rel="canonical" href="https:\/\/musicconnectz\.net\/try\/singz"/);
});

test("every static page has a distinct title, a title short enough to show and a description", () => {
  const titles = new Set();
  for (const p of ["/try", "/try/singz", "/try/rapz", "/try/guitarz", "/try/bodiez", "/explore", "/guide", "/test", "/tool/metz", "/book"]) {
    const m = metaFor("static", null, { path: p });
    assert.ok(m.title.length <= 70, `${p}: ${m.title.length}`);
    assert.ok(m.description.length > 40 && m.description.length <= 200, p);
    assert.ok(!/[\u{1F300}-\u{1FAFF}]/u.test(m.title + m.description), `${p} has an emoji`);
    assert.ok(!titles.has(m.title), `${p} repeats a title`);
    titles.add(m.title);
  }
});

test("an unknown /try/<key> is not given a made-up page", () => {
  assert.equal(routeFor("/try/nonsense"), null);
  assert.equal(metaFor("static", null, { path: "/try/nonsense" }), null);
});

test("/book tells a crawler with no JavaScript about books, lists them, and escapes them", async () => {
  const getShell = async () => "<head><!-- seo:start --><title>x</title><!-- seo:end --></head><noscript><h1>AI Vocal Coaching</h1></noscript>";
  const d = { genres: ["History"], caveat: "Can be wrong.", lengths: [{ minutes: 5, tier: "free" }, { minutes: 10, tier: "premium" }],
    books: [{ title: "SPQR", author: "Mary Beard", genre: "History" }, { title: "<script>alert(1)</script>", author: "", genre: "History" }] };
  const html = await htmlFor("/book", { getShell, fetchImpl: async () => ({ ok: true, json: async () => d }) });
  assert.match(html, /<title>BookZ/);
  assert.match(html, /og-bookz\.jpg/);
  assert.match(html, /<li>SPQR by Mary Beard<\/li>/);
  assert.match(html, /5 minutes on the free plan, 10 minutes with Premium/);
  assert.ok(!html.includes("AI Vocal Coaching") && !html.includes("<script>alert"));
  // The API down: still about books, never the coaching pitch and never an error.
  const down = await htmlFor("/book", { getShell, fetchImpl: async () => { throw new Error("down"); } });
  assert.match(down, /<h1>BookZ: book summaries/);
  assert.ok(!down.includes("AI Vocal Coaching"));
});

test("every page with its own title is let through the front door", async () => {
  const { readFileSync } = await import("node:fs");
  const list = readFileSync(new URL("../middleware.js", import.meta.url), "utf8");
  for (const p of Object.keys(STATIC_PAGES)) assert.ok(list.includes(`"${p}"`) || list.includes(`"${p.replace(/\/[^/]+$/, "/:key")}"`), `${p} is missing from middleware.js`);
});

test("both edge adapters reach /book", async () => {
  const { readFileSync } = await import("node:fs");
  assert.match(readFileSync(new URL("../middleware.js", import.meta.url), "utf8"), /"\/book"/);
  assert.equal(routeFor("/book").kind, "static");
});
