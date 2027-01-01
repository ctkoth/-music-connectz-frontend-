# Music ConnectZ frontend — working notes

## What we build, and for whom (Corey's rules, January 2027)

- **Improve what is here before building anything new.** MCZ has enough apps. An idea starts as a better version of an app it already fits; a new app, tab or brand name needs Corey to ask for one.
- **Services that charge elsewhere are rebuilt here for members, and StatZ always has full use.** Free and Premium may have less of it where it costs money to run; something that costs nothing to run is given whole to everyone (the PoliticZ test, whose rivals sell the result).

## The cost/gain paradigm (Corey's rule — applies to every surface)

**Every action that moves a resource states its cost and its gain UP FRONT,
before the member commits to it.** Never after, never only in the result.

Format: a red minus for what leaves, a green plus for what arrives, each with
its resource emoji.

```
−1 🏷️   +8 ⚡
```

- **Red / minus** — what it costs you → `text-mcz-ember`
- **Green / plus** — what you get → `text-emerald-300`
- Always the **resource emoji**, never a bare number
- **Up front.** A price discovered by paying it is not a price, it's a bill.

### Resource emoji — import from `src/resources.js`, never retype the character

| Resource | Emoji | Notes |
|---|---|---|
| Energy | ⚡ | mana; regenerates hourly at reach ÷ tier |
| SpinaZ | 🍥 | coin; earned by rating, referring, AdZ/OfferZ |
| PromptZ | 🏷️ | prepaid AI credits; the daily free allowance is separate |
| Money | 💵 | real cash balance |
| XP | ⭐ | SkillZ progression |

### In practice

- The cost goes **on the button or immediately beside it**, not in the result
  panel. If the member has to press it to learn the price, it's wrong.
- Free actions that *earn* still show the gain — `+1 ⚡` on a rating is the
  whole reason anyone rates.
- Say whether a **failed** attempt is charged. Usually it should not be.
- Two-sided rewards show both sides (a referral is `+300 🍥` / `+100 🍥`).

### Known violations, not yet fixed

- *(none open on this list.)* CallZ was here for the whole life of this file —
  no live 1:1 surface existed, LessonZ's "CallZ" was a delivery method on a
  booking priced the same as remote or in-person, so there was no per-minute
  rate to state because there was no call. It ships now: `apps/economy/callz.py`
  publishes the callee's rate, the caller's balance and the minutes they can
  afford BEFORE anything rings, the running cost is on screen during the call,
  and the receipt matches the quote. The rate is snapshot at ring so it cannot
  move under a call in progress.

Previously listed here and since fixed — BossTake's "Send it to the coach"
(`Cost` component, price beside the button), OCC chat, DirectZ craft, and
KeyConnectZ translate all state cost before the control that spends it now.
Don't take this list as exhaustive — a surface not named here was never
audited, not cleared. Check the actual button before assuming.

---

## The plan numbers as they are now (Dec 25, 2026) — a number quoted lower down is what it was when that section was written

Corey raised the ladders in December. **Read the constant, or `/api/economy/ladders/`, before quoting any of these.** Most
sections below still say "Free 3, Premium 6, StatZ 12"; the RULES in them stand, the figures are history.

- **6 / 12 / 24**: journals, journal templates, note folders, note links, note versions, Parcel templates and groups, budget
  goals, category rules, breath patterns, widgets open, embeds a post, custom groups.
- **6 / 12 / unlimited**: DAW tracks and ImageZ layers (`imagez_layers`), fonts, PaneZ opens, BodieZ on screen and auto-trim, Pro
  Tools edits, pitch changes, duplicate scans.
- **Still 3 / 6 / 12**: daily free prompts, releases a month, FaceZ faces, saved tones, characters, Sonday boards, fields and forms,
  Lilith routines and what follows them (repeating tasks, reminders, projects, areas).
- **Their own**: dock 5 / 10 / 20, EQ bands 5 / 10 / unlimited, glow colours 5 / 8 / unlimited, album songs 12 / 16 / unlimited, anime
  shots 3 / 6 / unlimited, BookZ minutes 5 / 10 / 15, characters in a post 1,000 / 3,000 / unlimited, one upload 300 MB / 1 GB / 10 GB, storage
  2 / 10 / 100 GB.

---

---

## Cross-pollination (Corey's crux — applies to everything)

**Nothing is a dead end.** Something created, recorded or noticed in one app
opens in another to edit or analyse. A member should never hit a screen that
shows them a fact and gives them nowhere to take it.

In practice, anything that stores a thing also stores WHERE it came from:

```python
Observation(kind=..., key=..., app_key="singz", target="singz:coach")
```

and every row it serves carries `open_in` so the client can offer the jump.
`goto.js` (`goToSpot(tab, target)`) already lands on the exact control, so the
handoff is one call — not a tab switch that dumps you at the top of an app.

Existing examples to follow:

- OnboardZ steps link to the control that completes them, not just the tab.
- A Boss Take is scored in SingZ and its dimensions come from that app's
  profile, so the same recorder serves RapZ without inventing scores.
- LogZ rows carry the reason a resource moved, so a balance leads back to
  the action that changed it.
- A post carries `destinations` — every app that can do something with it, what
  each still needs, and what it costs before it is spent. `apps/economy/crosspost.py`
  is the one list; SingZ and RapZ take the post itself as a Boss Take, so a
  finished track can be coached without being uploaded a second time.

When adding a screen, ask what a member would want to DO with each row, and
give them the link. A read-only surface is usually an unfinished one.


## The escrow window was never on the screen, and PartnerZ is what put it there

`auto_release_days` has been in every deal `CollabZ.jsx` renders since the tab
was written, and **no screen ever read it.** So a member funded a deal — the
most expensive button in the app — told the amount and not the days: not how
long their money sits, and not when their own last chance to dispute it shuts.
The cost of funding is the amount AND the window, and only half of it was on
the control.

`EscrowWindow` states both, before the Fund button rather than after.

It is also the only place being somebody's **PartnerZ** is visible.
`auto_release_partnerz` says whether the window was shortened because the
payers and payees have finished work together before; without the sentence, a
deal releasing four days sooner than the card beside it reads as a bug rather
than a reward. The backend's CLAUDE.md has the rule and why it is a benefit
rather than a payout — the short version is that a 🍥 stipend for holding a
status is farmable and a faster escrow between two people is not, because a
faker owns both wallets.


## WidgetZ: a link opens ON the screen, and the tier buys where, not whether

`<a target="_blank">` on a member's links was the dead end the cross-pollination
rule exists to close — the member leaves, the screen they were reading is behind
a tab, and comparing three of somebody's links meant three trips out of the app.
`WidgetBoard.jsx` tiles them instead, as many as the screen holds.

The server decides how each one opens (`apps/economy/widgetz.py`), and the
difference is **who wrote the URL being framed**:

- **player** — the id is read out of the link and the PROVIDER'S own embed URL
  is built server-side. Nothing a member puts in a link reaches the frame, which
  is why players need no tier gate.
- **internal** — one of our own addresses. Never framed; the real screen opens.
- **page** — an arbitrary site framed whole. **StatZ, and only for a URL the
  malware scan cleared** (Corey's call, both halves). A framed page borrows this
  app's chrome, which is what makes a framed login form worth building for
  somebody who wants one.
- **outside** — everything else, in a new tab, which is what every link does
  today. **This is the part that keeps the ladder rule intact:** no member loses
  a link, the tier decides where it opens.

Two things not to soften:

- **An unscanned link cleared nothing.** With no `SAFE_BROWSING_API_KEY` a page
  widget is refused for everyone, StatZ included, and says why.
- **A refused frame and a slow one look identical from JavaScript.** There is no
  detecting `X-Frame-Options`, so the widget never pretends: `may_refuse` puts
  "if this stays blank, open it in a tab" under the frame rather than leaving
  somebody staring at white.

`widgetz.js` classifies by host and by nothing else — it exists so a button can
say what it will do before it is pressed, and must never grow past labelling.
If it drifts from the server list the worst case is an honest "opens in a tab"
tile, which is what the member would have got anyway.

### The screen decides the layout, not a breakpoint

`useScreenShape.js` measures width, height, orientation and `pointer: coarse`
— never the user agent, which lies by design. An 844px landscape phone and an
844px laptop window are the same width and different screens: the phone gets
shorter tiles (it has 390px of height to spend) and one fewer lane than it
technically fits, because a widget a thumb has to aim at needs to be bigger
than one a mouse does. One lane is a stack, so only the focused widget expands
there and the rest collapse to their title bars.

### The +5 ⚡ link reward finally has an honest signal

`/api/economy/link/click/` has paid **+5 ⚡** for a genuine 30-second visit to
another member's link since it was written, and **no live screen ever called
it** — `src/mcz2/` did, and `src/mcz2/` is not mounted. A `target="_blank"`
hands the member to a tab we learn nothing about, so there was nothing honest
to send. A widget is on our screen, so the seconds are counted here (only while
the tab is visible), and the gain is stated on the control **before** it is
pressed. The line afterwards reports what the server ACTUALLY paid, never what
the client hoped — the daily cap and the once-per-link-per-day rule are still
the server's.

## ZodiacZ bonuses: the gain, before the thing that earns it

`SignBonus.jsx` sits under the birthday field in ProfileZ, because the sign is
set there and that is where somebody finds out what it's worth. It is the
**gain** half of the cost/gain rule, and the half that gets forgotten: a price
found out by paying it is a bill, and a reward found out by accident is a
coincidence — and a coincidence changes nobody's behaviour, which is the entire
point of a nudge.

It computes nothing. The sign, both amounts, what each half asks for and WHICH
TAB you go to are all `/api/economy/signbonus/`. A client that knew Leo was
worth 20 🍥 would be the second place that number lives, and the "20 free
prompts" paragraph above says how that ends.

Three deliberate choices:

- **All twelve are shown**, behind one toggle. A member can only check their
  birthday isn't earning them less than somebody else's by seeing the rest, and
  "trust us, it's fair" is not an answer to that.
- **No birthday renders a door, not an error.** No sign means no bonus, and the
  panel says so with the control that fixes it — `spotlight("birthday")` lands
  on the field one line up.
- **A failed fetch renders nothing at all.** An empty bonus panel reads as a
  broken feature; absent, it reads as one that isn't switched on — which is
  what a 500 on that endpoint actually means.

### Two zodiacs, one card component

A birthday gives a member **two** bonuses — a star sign (the month) and a
Chinese animal (the year) — so `MineCard` and `AllGrid` each render either,
and the two cards sit in an equal two-column grid. That is a design decision
rather than a shortcut: the whole claim this feature makes is that all
twenty-four are worth the same, and a layout that made one the headline would
be arguing the opposite underneath copy that says otherwise. Two renderers
would also be two places the design can drift.

`EMOJI` holds all twenty-four marks in one map, which works for the same
reason the server's single `sign` column does: the two zodiacs share no name.

`mine_animal` is a key the server grew AFTER this screen shipped, so an older
API answers `undefined` and the panel renders one card instead of two. That is
the correct degradation and it is why the animal half is read defensively
while the star-sign half is not.


## One person, one account, and the rule is read not retyped

**Every member gets one account. Duplicate accounts are not accepted.**

`rulez.js` reads the rule from `/api/economy/rulez/` and `RuleNote.jsx` renders
it — on the signup form, which is the one screen where somebody is about to
make a second one, and above DupeZ, which is the thing that enforces it. The
copy is never typed into a screen, for the same reason a tier number never is:
one stated in three places reads three ways within a year, and a rule people
are held to has to be one they were actually told. **If the rule can't be
loaded, nothing renders** — a half-stated rule is worse than an unmentioned
one, because the half somebody read is the half they'll hold you to.

`DupeZ.jsx` is one file for two views because they are two views of one thing.
A member sees only accounts strongly tied to theirs and can close one; the
owner sees every group and decides. The server draws that line — the client
renders whichever answer it was given, and never decides who is an owner.

**Every account shows what a delete would destroy before the button that
destroys it** — posts, uploads, journal entries, 🍥, ⚡ and, in ember when it
isn't zero, 💵. That is the cost/gain rule applied to the most expensive action
in the app: the price of pressing it is that whole list. Money is the one thing
a delete may never destroy, and the server refuses rather than trusting the
screen to have shown it.

The signals are rendered as words — "Same email on a linked sign-in", strong or
weak — never folded into a percentage. A number nobody can check, behind an
action nobody can undo, is the substance rule's failure case at its worst.

### Closing a duplicate you have not signed in to: proof, or sign in and come back

Corey asked for "more than 90% probability" before a duplicate could be deleted
without signing in to it. There is no probability to show — nothing is calibrated, and
a made-up 92% behind a deletion is the failure case above — so the screen states the
bar the server enforces instead: **the provider confirmed the same address on both
accounts**. `proof_rule` comes from `/api/economy/dupez/` and is rendered unreworded.

- **Short of proof, the claim is finished by signing in to the other account.** The 202
  carries `confirm_by_sign_in`; the button stashes the main account's tokens and signs in
  as the other (`auth/returnTo.js`), where `DupeZVerifyView` is the confirm.
- **`ReturnBar` is the way back, and it is on every screen while the stash exists.** One
  slot only (`stashReturn` refuses a second, so a chain of switches cannot bury the first
  account), 12 hours, tokens only. It is a convenience on the device that made it and
  holds no more than the signed-in session already did; `clearReturn` runs on any real
  sign-out so a shared machine does not keep it.
- **Accounts not proven tied to the member arrive redacted** (handle and reasons, no
  email, balance or posts). Render whatever fields came; never go looking for more.

## FunnelZ offers: the panel decides nothing

`OfferPanel.jsx` sits above the feed in PostZ — where every member lands after
signing in, because an offer nobody scrolls to is an offer nobody got. It
renders **nothing** when the server has nothing true to say, so on most visits
it costs zero pixels.

It is small because it decides nothing. Who sees which offer is entirely
`/api/economy/offerz/funnel/`. A client that knew a free member should be
shown the Premium ladder would be the second place that targeting rule lives,
and the two would disagree within a year — the same reason a tier number is
never typed into a screen, applied to WHO rather than HOW MUCH.

Three things it does do, each one of the server's rules made visible:

- **The price sits on the button**, in ember, beside the CTA, before it is
  pressed. A promotion is where it is most tempting to lead with the gain.
- **The X is real.** Dismissing posts to the server and the offer never comes
  back. It is optimistic locally, because the alternative is an X that appears
  not to work for as long as the round trip takes, on the one control whose
  whole job is making the thing go away — and a failed write leaves it hidden
  for the session rather than punishing the member for our outage.
- **The CTA lands on the CONTROL** via `goToSpot(tab, target)`, never a plain
  tab switch.

A failed fetch renders nothing and says nothing. An offers panel is the one
surface where a visible error is strictly worse than silence: the member did
not ask for it, so telling them it failed is an interruption about an
interruption.

An amount of `0` in a gain line means "there is a gain but it is not a number"
— a streak kept, a price that is a percentage. The emoji still renders so the
member can see which resource is involved; inventing a figure to fill the slot
would be the substance rule's failure case with a promotion attached.

### The owner's half lives in FunnelZ, and a failure there IS worth saying

`OfferCatalog.jsx` is the other end of the same feature, mounted under the
join funnel in `FunnelZ.jsx`. The member panel is capped at three and shows
only what is true for the person looking; this shows **every** offer including
the ones that never fire, each with the `why` the server now sends.

The two sit on one screen on purpose. Measurement says where people stop; the
catalogue says what the platform does about it — and split across two tabs
nobody ever looks at both, which is the only way either number means anything.

One deliberate inversion of the member panel's rule: **a failed fetch here
says so out loud.** The owner went looking for this, so silence would read as
"there are no offers" rather than "the request failed". The member never asked
for their panel, which is why that one stays quiet.

This also closed a gap worth remembering: the offer engine shipped with its
only surface inside PostZ, so the feature had no tab of its own and there was
nothing for the owner to pin.

### The icon registry can name a file that was never drawn

`soundcloudengagementz.png` was registered in `ICONS` pointing at a neon SVG
that **did not exist**, so it 404'd and fell back to the MCZ logo — silently,
which is by design (`IconImg` falls back rather than showing a broken image)
and is therefore the kind of thing nobody reports. If a tile looks like the
logo, check `public/icons/` before assuming the registry is wrong.

It now uses Corey's own art (`soundcloudengagementz.jpg`, Oct 22) rather than a
generated glyph. The rule that shaped the glyph still holds for any redraw: a
cloud of waveform bars says which service the tab talks to, which is ordinary
nominative use, but a pixel-accurate copy of SoundCloud's logo would imply a
partnership we do not have.


## A call to a helper nobody imported is a dead button, and nothing here caught it

`src/apps/BossTake.jsx` called `track(...)` in four places and imported it in
none. `startRec` fires it BEFORE `getUserMedia`, so pressing **Record** threw
`ReferenceError: track is not defined` and stopped — no mic prompt, no message,
nothing moved. `submit` fires it one line after `setBusy(true)`, so **Send it
to the coach** was a spinner that never ended. That is the whole trial: a
visitor could neither record nor send, on the one screen a stranger ever sees.

It shipped in the commit added to *measure* why that screen wasn't converting,
and it stood for four days. The funnel read 13 people opening the trial and 1
getting a score, and the missing line is a large part of the answer.

**Nothing in this repo could have caught it.** There is no ESLint config, and
Vite builds with esbuild, which does not resolve free identifiers — an
undefined global is a runtime error by design, so the bundle is valid and the
button is not. `npm run build` was green the entire time.

`src/imports.test.mjs` is the check that would have. It is deliberately not a
linter: it takes the names each shared helper module EXPORTS, and for every
source file that CALLS one of those names, asserts the file imports it or
declares it. Comments are stripped first — half the comments in this codebase
name the helper they explain, and a test that cries wolf is a test somebody
deletes. It runs in `npm test`.

It found a second one immediately: **`BattleZ.jsx` called `uploadWork()`,
`hasBlobs()` and `primaryMedia()` and imported none of them**, so entering a
battle threw at the same point. Both are fixed. If you add a helper module
whose exports move between files, add it to `HELPERS` there.

Two things worth taking from it beyond the fix:

- **A tracking call is not free.** These four sat outside the `try` blocks
  around them, so an analytics line took the feature down with it. Measurement
  goes inside the guard, or after the thing it measures.
- **A silent dead button is the worst failure this app can ship.** No error, no
  console message a member would report, and a screen that looks fine. It is
  found by somebody trying the product, or by a test, and nobody was trying the
  product.

## Eleven funnel kinds were being fired at a closed set that rejects them

The recorder story above ("a client typo measures zero instead of measuring
wrong") happened again, and the audit that found it found **eleven** at once.

`track()` POSTs to `/api/auth/funnel/`, which checks the kind against the
server's `FUNNEL_KINDS` and answers **400** to anything else. That is the right
design. But `track()` is fire-and-forget with a `.catch(() => {})`, so from
inside this app a rejected kind is indistinguishable from a recorded one:
nothing red, nothing in the console, and the number the owner reads is a
confident zero.

The eleven, and what happened to each:

- **Five were wanted and were added to `FUNNEL_KINDS`** — `onboard_habit`,
  `onboard_skip`, `onboard_prefs`, `oauth_linked`, `oauth_link_fail`. The
  funnel ended at "account created", and an account that never finishes
  onboarding is a row rather than a member; the OAuth pair is the only way
  anybody would learn the "I already have one" link had broken *again*, since
  the client deliberately swallows that failure so a member is never blocked
  by it.
- **Six were deleted at the call site** — three in `NotificationsPanel.jsx`,
  three in `SoundzPanel.jsx`. Engagement telemetry from a signed-in member on
  a table whose whole promise is that it is a browser with no account and is
  never joined against Users. They cost a 400 per press and measured nothing.

Three things came out of it that are worth more than the fix:

- **`src/funnelkinds.test.mjs` mirrors the server's list** and scans `src/` for
  `track("x")` / `step("x")`. It also mirrors the `why` slug lists — a `why`
  outside `_WHY` / `_MIC` / `_BLOCKED` is dropped the same silent way, leaving
  a row that says a take failed and cannot say why.
- **`npm test` named each test file, so a new one did not run.** `funnelkinds`
  passed locally and was absent from the suite; the count stayed at 34 while a
  third test was added. It is a glob now (`"src/**/*.test.mjs"`), because the
  list was the same trap one level up — and a test that does not run is not a
  test, which is the exact subject of the section above it.
- **`FunnelEvent.kind` is `varchar(20)`.** Four of the five new names arrived
  longer (`onboarding_preferences_confirmed` is 32), so they are terse now to
  match the rest of the list. Django's system check refuses the model outright,
  which means that one would have failed the build rather than shipped quietly
  — the loud failure, for once.

A closed set catches a typo and **cannot catch an omission**: a kind the server
has never heard of and a kind it simply has not been told about look identical
from the client. That is what the mirror test is for.

## The trial door: five coaches nobody could find, and a recorder that led with a permission prompt

`TrialTake.jsx` hardcoded `{ singz: "SingZ", rapz: "RapZ" }`. The backend
mounts **seven** — GuitarZ, BassZ, KeyZ, DrumZ and ViolinZ each had a working,
scored, no-account coach that nothing linked to. Five doors, built, that no
visitor could find and that the funnel could not show as a drop-off, because a
step nobody can reach never appears as one. The list comes from
`GET /api/economy/trialdoorz/` now, which reads it off the mounted routes; the
two-door `FALLBACK` is for a failed fetch, not a second list.

On the trial only, **Upload a clip is the primary control and the mic sits
beside it.** A visitor's first move was a browser permission prompt, from a
site they had never heard of, usually on a phone, before being given anything
— and a file they already have skips the one step nobody has to say yes to. A
member's recorder keeps the order it had; they are already past that.

A failed take renders a **card with the next move**, not only a red line. It
never invents a partial score: a made-up number at the exact moment somebody is
deciding whether any of this is real is the substance rule's worst case.

`BossTake`'s `step()` fires the funnel's own kinds (`try_record`,
`try_mic_denied`, `try_attach`, `try_send`, `try_failed`, `try_scored`) and
**only on the trial** — a member's recorder is not a step on the way to having
an account, and counting both would put K-Oth's own takes in the number that
says whether strangers get a score.

## A number that only goes up is not progress

A member sent a 3:05 take and watched **"Scoring your take… 853s"** on a
spinner that could not end. The backend's CLAUDE.md has the full arithmetic —
the short version is that one request could legally run for 39 minutes, and
853s is the ACTIVE-poll loop one tick from the end of its own worst case.

The client's share of that was two things:

**`api.js` had no timeout of any kind.** No `AbortController`, no `signal`.
`fetch` with no signal waits exactly as long as the other end is willing to,
which was forever. It is bounded now, and deliberately bounded LONGER than the
server's own `COACH_BUDGET_SECONDS`, so a server that answers in time is
always the one that decides and this only fires when nothing answered at all.

**The panel showed a rising second count**, which cannot distinguish "working"
from "hung" — the single thing the person watching needs to know. It is two
phases now, told apart because they fail differently and only one of them can
honestly show a percentage.

### Uploading is measurable, so it gets a bar, a percent and an ETA

`fetch` **cannot report upload progress.** It has no equivalent of
`xhr.upload.onprogress`, and a streaming request body needs HTTP/2 plus duplex
support that is not dependable — so a screen built on `fetch` can show a
spinner and literally nothing else while 40MB goes up. That is most of what
853 seconds felt like from the member's side: the thing they were watching had
no idea whether anything was moving.

So the multipart path is XHR. It is the older API and it is the one that can
answer *how far, how fast, how much longer*. Pass `onProgress` to `api()` and
the request switches transport.

Three things in that meter are load-bearing:

- **The rate is measured over a trailing window**, not since the start. A link
  that begins fast and dies would otherwise keep reporting its opening average
  and count down to an arrival that is not coming. There is a test that stalls
  a connection and asserts the estimate gets WORSE.
- **`etaSeconds` is null until there is a real sample.** A number computed
  from the first 200ms is wrong by an order of magnitude, and **a wrong ETA is
  worse than none, because people plan around it.**
- **The bound is STALL, not total.** Getting this wrong would have replaced
  one bug with another: the free tier allows a 100MB take, and 100MB on a
  2 Mbps phone link is **six and a half minutes of entirely healthy
  transfer**. Any total generous enough for that cannot catch a dead
  connection; any total tight enough to catch one kills real uploads from
  exactly the members most likely to be on a phone. So while bytes move it has
  all the time it needs, and it gives up when nothing has moved for 45s —
  which is also the only thing the member can tell apart from outside.

### Scoring is NOT measurable, so it gets no fake bar

The model takes as long as it takes and reports nothing on the way. Inventing
a percentage there would be the substance rule with a progress bar attached.
It shows the **ceiling** instead — `coach_budget_seconds`, from the server —
so the line reads `01:02 of up to 01:40`. A wait with a stated end is one
somebody sits through; an open-ended one is one they abandon, which is exactly
what 853 seconds was.

A timed-out request carries `timedOut`, which `failReason` maps to the
`timeout` funnel slug — counted apart from `network`, because a dropped
connection is the member's link and an unanswered request is ours, and those
need opposite fixes.

## The trial door said no to the wrong people, and boasted about the wrong number

A second audit, asking what stops a stranger getting a score rather than what
stops us measuring one. Three things, and all three cost real visitors.

**1. The free take was counted per IP ADDRESS, not per person.** Mobile
carriers run CGNAT — thousands of subscribers behind one address — so the
first person on that carrier spent the take for all of them, and the rest were
told *"You've already had a free take"* about one they never had. Most
visitors arrive on a phone. It is counted per BROWSER now, so `BossTake` sends
`anonId()` on the trial GET **and** the POST — the same id `track.js` already
keeps, because a second id generated here would be a second visitor. The GET
matters as much as the POST: a door that reports availability it will not
honour a moment later is worse than one that says no up front.

**2. `address_busy` is a fourth "no", and it gets its own sentence.** The copy
never phrases it as something the visitor did, because they did not do it and
cannot fix it — it names the connection, says it is common on mobile data, and
offers the account, which genuinely is the answer. It is also its own
`try_blocked` slug, so the funnel can stop counting it as `already_used`.

**3. An unscorable take used to burn the free take.** Silence, the wrong file,
room noise — the coach listens, finds no performance, and that still spent the
one take they came for. Server-side fix (`TrialTake.scored`), but worth knowing
here: the retry a member makes after "no performance here" is now a retry that
works.

### The stats panel was showing strangers our conversion rate

`TrialTake.jsx` rendered `/api/trial/public/stats/` under the heading **"What
members do"** as three percentages. Those percentages were the JOIN FUNNEL'S —
landing → trial → scored → account. At the numbers that produced it, a visitor
deciding whether to try would have read *"Tried → Scored 5%"* and *"Scored →
Registered 0%"*, presented as a reason to sign up.

It never actually rendered, which is the only reason that never shipped in
front of anybody: the path is `/api/economy/trial/public/stats/`, so the call
404'd, and the `.catch(() => {})` meant nothing said so. The endpoint behind it
was a 500 anyway.

Both are fixed, and what it renders changed: **counts, never rates** — takes
scored, and how many instruments have a coach. A conversion rate is a fact
about our door, and it belongs in FunnelZ where the owner reads it. `enough` is
the SERVER's call, and below it the panel renders nothing at all, because "3
takes scored" is worse than silence — the same rule `pct: null` follows one
section down.

## FunnelZ shows the three rates first, and who was on the other end

The server has computed a per-channel breakdown since `?src=` shipped and
**FunnelZ never rendered it** — the data existed and the screen did not. It
does now, beside three more things:

- **The headline.** Landing → trial, trial → scored, scored → account, pinned
  above the eleven step rows. Which of the three doors is shut is the whole
  decision; reading it off the rows means arithmetic every time, which is how a
  funnel gets looked at once and never again. Each carries BOTH counts — 100%
  of two people is not a working funnel, and a bare percentage cannot say so.
  A `pct` of `null` renders as `—`: nobody reached the top of that step, which
  is an empty measurement and not a 0%.
- **The screen.** Phone, tablet or desktop, from `deviceShape()` in
  `useScreenShape.js` — measured from width and `pointer: coarse`, never the
  user agent, same as everything else in that file. The trial opens with a mic
  dialog, and a permission cliff on a handset is not one on a laptop.
- **Who joined.** Genders and age bands off `Profile`, deliberately NOT part of
  the funnel rows: a funnel row is a browser with no account, so it has no age
  and no gender, and attaching either would break the promise that nothing
  there is joined back to a person. `unset` is a row rather than a rounding
  error, and the account total travels with the split.

## The signup form found out the username was taken by submitting

`check-username/` has existed the whole time, behind `IsAuthenticated`, and
therefore unreachable from the only screen that needs it — so the way you
learned a handle was taken was to fill in the entire form and press the
button. It is open logged-out now, for the same reason `rulez` and
`trialdoorz` are, and `Register.jsx` asks **on blur**: one request when they
move to the next field, no debounce to get wrong.

Two things it renders, and both are the server's:

- **The rule, before a handle is picked.** The response carries `rule` whether
  the answer is yes or no, so the field states "3-20 characters: letters,
  numbers, and underscores only" up front rather than only after somebody
  breaks it. It is seeded by one blank check on mount.
- **The refusal, unreworded.** It is the same `username_problem` the register
  endpoint refuses with, so the inline note and the submit can never disagree
  about why.

A failed check renders nothing and blocks nothing — they press the button and
the server decides, exactly as before this existed.

## Every number on the signup screen was typed into it

`Register.jsx` had **"3 scored takes/day"**, **"5 scored takes/day"**, **"2x
faster Energy"** and both referral amounts in its copy: the tenth place a tier
number lived, on the screen where being wrong costs the most. They come from
`/api/economy/tiers/` now, which grew `daily_prompts`, `energy_per_hour` and a
`join` block because it served upload and storage limits and not the allowance
the screen was actually selling on.

Three things worth keeping:

- **The "2x" was already wrong.** Energy is `reach ÷ divisor` with a floor,
  and reach is 0 until an external account is verified — so everybody reading
  a SIGNUP page is on the floor, where it is 2 and 6 ⚡/hour. 3x. The copy
  understated the thing it was selling, to the one audience that is by
  definition on the other number.
- **"Advanced analytics" and "Priority support" were on the Premium card and
  neither exists anywhere in the codebase.** A signup page selling two
  features that were never built. Gone, replaced by what the ladder actually
  ladders.
- **The welcome bonus is finally stated.** `SIGNUP_WELCOME_SPINAZ` is paid on
  every registration and was named on no screen — the gain half of the
  cost/gain rule, which is the half that gets forgotten. A reward found out by
  accident is a coincidence, and a coincidence changes nobody's behaviour.

The cards render **only** when the fetch succeeded. No tiers means no card,
never an invented figure — same rule the offers panel follows.

## VybeZ searched on every keystroke, and wore another tab's icon

Two things, and the first is the expensive one.

**`useEffect(() => search(), [search])` with `search` a `useCallback` over the
filter values** — and three of those filters are TEXT INPUTS. So typing "25"
into age-min fired two full member searches, and filling age-min, age-max and
max-km fired seven or eight. That search is the heaviest read on the platform,
and it was measured at **8.3 queries per member** (322 for a 39-member search)
before the backend fix, so a single number typed into a box was ~650 queries.

Debounced at 300ms, with ONE delay for every filter rather than a special case
for the text ones: a toggle answering 300ms later is imperceptible, and two
code paths into one search is how the two come to disagree about what was
asked.

**And it rendered `social_connectz.png`** — the identical heart the Social
ConnectZ tab four rows above it carries — in the tab strip AND in its own
header. Two tabs wearing one mark, neither saying which was which.

They are different things and the glyph has to say so: Social ConnectZ is the
ROOM (who is here), VybeZ is LOOKING (regions, genders, both zodiacs, sober,
substances, five range gates and distance). So `vybez` is a lens with a heart
inside it, cyan-to-pink against Social ConnectZ's pink-to-cyan — a pair that
belongs together and can never be confused. At tab-strip size the
circle-and-handle silhouette is unmistakable against a plain heart, which is
the only test a 24px icon has to pass. Verified in a browser at 150px and
32px, not reasoned about.

Glyph in `tools/make-neon-icons.mjs` like every other one — **edit it there,
never the generated SVG.**

## LogicZ told members four live features did not exist

The modal renders `built: false` as a gold **"not built yet"**. So a stale
flag does not merely fail to advertise something — it actively tells people
not to go looking for a feature that is right there. That is the
five-trial-coaches failure with a label on it.

Four were wrong: **VybeZ** (listed as "VibeZ", and a mounted tab with its own
route), **PersonalitieZ** (live in ProfileZ, with its own `/test` route), and
**Freestyle** and **Battle Cypher** (the server accepts all three battle
kinds, BattleZ offers them in a picker, and both have drawn icons).

**`tab` had been in the payload since `_app` was written and this screen never
read it.** So the modal listed apps and gave a member nowhere to go — the
cross-pollination rule broken on the one screen whose entire job is telling
somebody what this app has. A built row with a tab is a button now. An unbuilt
one never gets a link, because a door to a tab that cannot do the thing is
worse than no door.

## VybeZ gives the member search its first caller, and PersonalitieZ is one filter

`GET /api/economy/members/` — regions, genders, both zodiacs, sober,
substances, five range gates and distance — **had no caller anywhere in this
app.** Implemented, working, reachable only by typing a URL. Same shape as the
five trial coaches nothing linked to: built, and invisible.

`VybeZ.jsx` is its surface. It is a screen before it is a feature.

`PersonalitieZ.jsx` is four declared axes (I/E, N/S, T/F, J/P), set in ProfileZ
and filtered from that one search — which is why it is a shared component and
not part of VybeZ. `MembersView` is THE member search, so a filter added there
is one CollabZ, BattleZ, VenueZ and MessageZ get for free; a personality field
that only worked in the dating screen would be the fourth copy of a profile
filter within a year.

Four things not to soften:

- **Every axis is a THREE-state control.** Pressing the side you are already
  on clears it. "Hasn't said" has to be reachable, and a member who taps the
  wrong one and cannot get back to blank has been given a personality by the
  interface.
- **The axes, labels and slot order come from `/api/economy/personalityz/`.**
  Nothing about them is typed into a screen — a client splitting the letters
  itself would be the second place the slot order lives.
- **Neither side is better, and the copy says so.** It is a declaration, not a score, and it never moves a rating or a
  skill level. Corey's call: each type's write-up (`personalityWriteups.js`, shown under the type in BadgeZ and on a worn
  badge, and on `public/personalitiez.html`) is published; the earlier "no type descriptions" rule is withdrawn.
- **The "nobody matched" line is the SERVER'S**, rendered unreworded. An empty
  grid means either nobody matches or nobody has said, and only the server
  knows which — on a field this new it is nearly always the second.

Cards hand off through `MemberName`, which already opens the profile modal and
prefills a MessageZ compose. A second implementation of "open this member" is
the one that drifts.

## The recorder audit: five ways a take dies, and what each one used to say

The trial recorder was audited end to end after a camera take and a mic take
both failed on the same screen. Five separate defects, and the common thread
is that every one of them reported a cause that was not the cause.

**1. Every `getUserMedia` failure was "access was refused."** The catch
discarded the error. `mediaError()` names them now, because they need
opposite answers:

| `err.name` | What is actually wrong |
|---|---|
| `NotAllowedError` / `SecurityError` | genuinely blocked |
| `NotFoundError` | there is no mic/camera on this device |
| `NotReadableError` / `TrackStartError` | **another app is holding it** — Zoom, Teams, OBS, another tab |
| `OverconstrainedError` | OUR constraints are impossible here |
| — | no `mediaDevices` at all → usually a non-https origin, not the browser |

The two that mattered most were `NotReadableError` and `NotFoundError`: both
sent somebody off to re-grant a permission they had already granted, forever,
while the real cause went unmentioned. `OverconstrainedError` is ours to fix
rather than report, so it retries once with plain settings before saying
anything.

**2. A recording that captured nothing became a take.** `onstop` attached
whatever it had, including an empty Blob, and the send then uploaded zero
bytes — which on the trial door cost the visitor the one free take they came
for, to learn nothing. Empty is refused at the recorder now, and `submit`
refuses a zero-byte blob from the file picker too.

**3. The player said `0:00 / 0:00` on a good take.** A MediaRecorder WebM
carries no Duration in its header — it was written as a live stream — so the
element has nothing to read. Somebody staring at 0:00 cannot tell that from a
recording that genuinely captured nothing, which is the difference between
"send it" and "this is broken". The real length and size, which the recorder
already counts, are printed under the player with a line saying the 0:00 is
the file's header rather than their take.

**4. Chromium changed what it records, and nobody noticed.** `bestMime` put
`audio/mp4` second, from a time when no Chromium build could record it and
the entry existed for Safari. Chromium can now, so it won the list — and
asking for bare `audio/mp4` lets the browser choose the codec, which it does:
`audio/mp4;codecs=opus`. Opus inside MP4 is legal, unusual, and not a pairing
this pipeline had ever been fed. The order now puts `audio/webm;codecs=opus`
first and names Safari's codec explicitly instead of leaving it open.

**5. No `onerror` on the MediaRecorder at all**, so a recorder that died
mid-take said nothing.

### It was verified in a browser, not reasoned about

Headless Chromium with `--use-fake-device-for-media-stream` records real
audio and video through the exact `bestMime` order that ships. That is how
the `audio/mp4;codecs=opus` switch was found — it is not visible in the
source. The takes it produced are committed in the backend as
`apps/economy/testdata_takes/` and its `RealBrowserRecordingTests` posts all
three at the live trial endpoint, so a future browser change fails a test
instead of a member.

That run also corrected a belief: Django's multipart parser strips
`;codecs=…` into `content_type_extra` before a view sees it, which
`gemini_mime`'s docstring had claimed it did not.

## The trial says NO before you perform, not after

`available`, `already_used`, `configured` and `cap_reached` have been in
`GET /api/<key>/trial/` from the start and **nothing ever read them**. So the
door showed a stranger a recorder, let them do a take, and refused it on Send.
That is the cost/gain rule broken in the most expensive way available, because
the thing they spent was a performance.

`blocked` renders the specific reason above the recorder and hides the
controls. A null `price` is a failed fetch, not a refusal, and blocks nothing.

The failure card underneath leads with the **server's** sentence now. Its
first version mapped every 5xx to "the coach is down at our end, send the same
take again" — wrong advice for a 502 "the audio was silent" and a flat
contradiction of a 503 "free takes are all spoken for today", while a 429 got
"try a shorter clip" when the real answer was that an account lifts the cap.
The server already knows which it is; the card's job is the next move, not a
second opinion about the cause.

## BodieZ on Play: the BodieZ-only shell is the product, so keep the music platform out of it

`standalone/bodiez/` is BodieZ with sign-in and nothing else, on its own host, wrapped
by the `bodiez` Android flavor in the backend. The listing says "a workout log", and
the shell has to be one — that is the whole reason it is not `/bodie` on the main site.
Everything in `src/auth/` is SHARED with the main site, which is how this went wrong:
the BodieZ build's signup screen still said "post your work... and get paid for it",
promised +15 🍥, showed a Free/Premium ladder for an app with nothing to buy, and then
asked a new member how often they practise singing. `VITE_STANDALONE` turns each of
those off (`Register.jsx`). **Anything added to a shared auth screen needs a `STANDALONE`
answer**, or it ships inside a fitness app.

- **Deleting an account has to be possible from inside the app.** Play requires it for
  anything that lets you sign up. The main site does it in ProfileZ; this shell has no
  ProfileZ, so `DeleteAccount.jsx` is its own control (same `DELETE /api/auth/me/`),
  with what goes stated before the button. It says the awkward part first: ONE account,
  so it deletes the Music ConnectZ account behind it. `public/delete-account.html` is the
  web page Play also asks for.
- **The privacy policy now names BodieZ and its health information**, and every sentence
  in it about BodieZ was checked against the code by independent agents trying to refute
  it before it was published. The first draft did not survive: it said "three" movement
  answers (the screen asks five), omitted soreness and free-text notes, said "we do not
  show it to other members" with no exception for the workout summary a member posts or
  sends themselves (and a PostZ post is public by default), and — worst — promised
  "limited records (for example, transaction records)" were kept after deletion, when
  every money table cascades with the member. **A privacy sentence is a claim about the
  code; check it like one.** The checks that earned their keep: grep every reader of the
  data, grep every `on_delete`, and ask what the delete path leaves behind.
- **Deleting an account has to take the files, and has to say what it does NOT do.**
  The rows cascaded and the bytes did not (`apps/accounts/erasure.py` now removes them
  after the delete commits), and `apps/economy/stripe_cancel.py` cancels Premium, StatZ and
  auto top-up billing at Stripe FIRST, refusing the delete if it can't (the account is
  not deleted, the member is told, and the BodieZ screen shows the server's sentence).
  The screen, `delete-account.html` and the policy all state that, and that the rest of a
  paid period is not refunded — change one and change all three. The main site says it too:
  ProfileZ's danger zone and confirm, and every DupeZ control that deletes an account
  (`BILLING_NOTE`, beside the owner's Approve and in both confirms). It is stated
  unconditionally rather than read from the account, because the cancel is a no-op when
  there is nothing to cancel and a per-card field would be one more query on a screen
  that lists every duplicate.
- **Listing numbers are quoted, not read.** `play/bodiez/listing/full-description.txt`
  carries "60 of 90" and "37 of 90 have a demo clip". They are right today. The backend's
  `tools/count_adaptive_exercises.py` recounts them.
- **The same `/login` serves both** the main site and, through `VITE_STANDALONE`, the
  BodieZ build. On the MAIN site, a logged-out `/login` still shows "Download for Android
  (.apk) — sideload build" inside the Play-installed Music ConnectZ app. That is a
  separate Play-review risk for the main listing (an app promoting an off-Play install of
  itself) and is not fixed here.

## ChallengeZ: a Challenge button on the post, filters for whoever is challenged, one list in BattleZ

`ChallengeZ.jsx` holds all three and decides nothing: the price (`callout_cost_energy`), the refund on a decline, what a
filter turned away and who an auto-accept covers are all the server's (`apps/economy/callouts.py`).

- **`ChallengeButton`** is on every post that is not yours and not private or restricted. The price is on the button and
  beside Send, in ember, and the line under it says the other two things a member needs first: a decline refunds it and a
  filter's refusal is free. The server's sentence for a refusal is shown unreworded.
- **Same beat, two tracks** is two optional fields (title, link). Blank means each side brings their own; the screen says
  it asks for a shared beat and does not check one was used.
- **BattleZ has no betting, in SpinaZ or money** (Corey, January 2027): no stake box, no pot, no poll. Ratings decide who wins and
  nobody is paid for guessing. SpinaZ buys a membership, so a store can read winnings as gambling. Do not bring a stake back.
- **`ChallengeZ`** mounts at the top of BattleZ: Incoming, Sent, and a Filters form. Accept says `free`, Decline
  says what it refunds the challenger, and every row carries `open_in` to the post it came from.
- **The cost is read once per page load** and shared by every post card, so a feed of forty posts is one request.
- The red and green are the repo's tokens (`text-mcz-ember`, `text-emerald-300`), not Tailwind's red and green.

## Hashtags for the platform the post is going to

The hashtag control (`HashtagCount`) shows a **For** row of the server's platforms when a screen passes `platforms`:
the writer's GET (`hashtag_platforms`), a coach's progress and a workout's writer. Picking one states that platform's
advice beside the row, lowers the count box's maximum to the platform's own limit where it has one, and sets what a
blank box means on it. All of those numbers come from the server; `src/hashtags.js` only works out what to say about
them.

On the wire a platform travels as `hashtag_platform` beside the count (`hashtagBody`). A blank count and no platform
send nothing, so the writer's own default applies, as before. A written piece's `hashtags.note` (the limit a platform
held the count to) is shown under the text. `hashtags.test.mjs` pins the wire shape, the lookup and the wording. The
numbers and their sources are in the backend's CLAUDE.md. They come from secondary sources, not the platforms' own
help pages, so check them there before changing one anywhere.

## PersonalitieZ BadgeZ: sixteen figures, drawn as one section, never as a goal

Corey's sixteen neon figures are `public/icons/badge_personality_<code>.jpg` (512px), registered in `IconImg.jsx` as
`badge_personality_<code>.png`; the server's badge key is `personality_<code>`. The art is square with the type spelled in
the corner, so `Medal` draws it whole (`SIGN_ART`) instead of cropping it round, which cut the name.

- **BadgeZ shows them as ONE section** (`PersonalityBadges`, `data-tour="badgez-personalities"`), not fifteen identical
  "Not yours yet" rows. The member's own is lit, the other fifteen are dimmed but not "locked": nothing here is something to
  chase, neither side of an axis is better. The rule sentence is the server's, read off the catalogue (`personalityBadges.js`
  is the pure half, tested); a server without them renders nothing.
- **The link lands on the control**: `goToSpot("profilez", "personalitiez")`, and `PersonalitieZ` carries that anchor.
- A held one reads "follows what you say" (the server's `declared`) instead of "while you hold it". It has no title and
  appears on a card only to people who may see the member's personality; the screen decides none of that.
- Driven in a 412px browser as `corey`: declare INTJ through the API, the section lit INTJ in purple, the other three colour
  groups right, no sideways scroll, the link landing on the toggles. **Merge the backend first**: an older server sends no
  such badges and the section is simply absent.

## The finished test shows the badge, and the CTA is the join

`PersonalityTest.jsx` shows the type's badge at the result (`keepOffer`, `personalityBadges.js`; the art, name and
"pays nothing" sentence are the server's `result.badge`) with **Keep your badge, discover others' PersonalitieZ**, which is
`JoinLink`, so the signup reward is stated beside it before it is pressed. The result already rides into signup
(`keepQuizResult`), and the backend's profile save then grants exactly that badge. A member who just took it is told they
hold it, with no button. No badge from the server (partial result, older server) renders nothing. Driven at 412px logged out.
Merge the backend first.

## The site is a game: one next move, tap to pick, result right away (Corey, Dec 2026)

"The whole site should be like a game. Should be fun and easy. Not feel like work." And: there is too much to do
with no direction. So, on every screen touched from here on:

- **Say what to do now.** One obvious button. The home screen leads with `NextMove` (`nextMove.js`), one move at a
  time, ticked off only by what the server holds.
- **Tap to pick.** One question at a time, big targets, no form to fill where taps will do.
- **Show the result the moment it is done**, and save it without asking for a second press.
- **Few words.** `PersonalitieZ.jsx` is the model: four rounds, one tap each, the badge at the end.

### The picture is the title, and the next move becomes today's quests (Corey, Dec 29 2026)

"The title is included in the icon, so you don't need both." Where an app's art is drawn big enough to read (about 56px up), its name
is not written beside it. The name stays for screen readers (`sr-only`, `aria-label`).

- **`nameInArt(key)` (`appIcons.js`) is the allow-list**: every icon was looked at. A NEW app keeps its written name until somebody has
  seen that its art spells it, then goes on the list. Off it: WidgetZ, MembershipZ, Studio Dragon, BossTake (borrowed art), Rate
  ConnectZ (its art says RateZ), Battle Cypher (too small to read).
- Small pictures (search rows, the dock, GuideZ lines) keep the name: art is a blur at 24px.
- **`NextMove` turns into today's quests once the four starters are done.** They are Lilith's own daily rewards, so every 🍥 named is one
  the server pays; one that no longer fits under the day's ceiling is not offered. "🎉 Done" shows only when the server's answer changed.
- **PersonaZ is a character roster** (`personaRoster.js`, `PersonaCard.jsx`): Yours / Not yet / Members. `+N` is skills, `yrs` the longest-held
  skill, the stars the median of ratings the skills already have, the red dot one thing to add. **There is no level on it**: a level nobody
  earned is the substance rule's failure case. Unrated says so.
- **Skill groups have art** (`skillGroupArt.js`, `public/skill-icons/`, all 31): one picture a group.
  A group without a file keeps its emoji and name. Add the 384px file and its slug together; a test holds the two and the real groups equal.
- **Single skills have art too, as Corey makes it** (`skillArt.js`, `public/skill-art/<skill key>.jpg`). It spells
  the skill, so the name is not written beside it. One without a file keeps its emoji and name. A key two personas use differently is `<persona>.<key>`.
- **FunnelZ names the screen each member was on** (`MemberStep.device`, phone / tablet / computer, measured by `deviceShape()`); blank before
  Dec 29 2026. The privacy policy says so.

## A feed post is free (Corey, Dec 2026)

No ⚡ to post to PostZ or to publish a private post, so those buttons just say Free. A battle or collab entry still
costs the price of its skills (`/api/economy/postz/cost/`, which BattleZ and CollabZ quote). The daily post count is what bounds posting.

## Conventions

- Tier numbers (char limits, prompts, storage) come from the server via
  `limits.js` → `/api/economy/limits/`. **Never hardcode one in copy** — that
  is how the "20 free prompts" figure ended up in nine places and drifted.
- `data-tour="…"` anchors are shared by the guided tour (`Tour.jsx`) and the
  OnboardZ step links (`goto.js`). One anchor serves both so they can't drift.
- Save handlers must report the **real** error. A `catch` that answers "saved"
  on failure is the worst bug class in this app and has shipped twice.
- `src/mcz2/` is the 2.2 reference app and is **not mounted** — changing it
  changes nothing.


### Corey's fixed numbers — do not change without him saying so

- **StatZ character limit: UNLIMITED.** Never a number. It was set to 5,000
  for a day and Corey reversed it with "never change statz char limit from
  unlimited". `test_limits.test_statz_is_unlimited` and the two
  `test_bio` no-ceiling tests pin it.
- **Premium: $7/mo, $60/yr.** "dont change premiums price from 7/60".
  `test_pricing.test_the_published_numbers` pins it.

A tidier ladder, a margin argument or a "consistency" pass is not a reason
to move either. Ask him first.

## Profile JSON arrives repaired — don't re-implement the repair

`personas` and `links` come off the server already normalized
(`apps/economy/personaz.py` cleans them on write AND on read), so a component
renders `persona.name` and `link.url` without defending against a shape.

One exception, deliberately: `socialData.js`'s `personaName` also recovers a
persona stored as the **printed form of a dict** —
`"{'name': 'Independent Artist', 'emoji': '🎤', 'skills': []}"` — because that
one ran against whatever a browser had cached and whatever is in localStorage,
which no server deploy can reach. It is the same "repair on read" the file
already does for the object form, and for the same reason.

If a persona ever renders as machine noise again, it is a caching or a
localStorage row, not a live API response.

## A deploy breaks every tab that is already open, and lazy loading is why

Every route is `lazy(() => import(...))` and Vite hashes each chunk by its
contents (`InstrumentZ-B8NXpgMc.js`). **A deploy rewrites every one of those
hashes.** A tab opened before the deploy is still holding the old `index.js`,
which names chunks the server no longer has — so the next tab the member opens
requests a file that is gone.

It does not arrive as a 404. `vercel.json` ends with
`{ "source": "/(.*)", "destination": "/index.html" }` (and `public/_redirects`
does the same for the Pages host), so an unmatched path answers **200 with
`index.html`**, and the browser refuses it:

    Failed to load module script: Expected a JavaScript-or-Wasm module script
    but the server responded with a MIME type of "text/html"

surfacing as `TypeError: Failed to fetch dynamically imported module`.

**Code-splitting is what made this reachable.** One bundle could be stale, but
never *partially* stale — everything the session would ever need was already in
memory. Now every tab switch is a fresh request against a server that may have
moved on, and the failure lands on whichever app was opened next. It reads as
"SingZ is broken" when nothing is wrong with SingZ.

`src/chunkError.js` handles it:

- **`lazyRoute(loader)`** wraps every `lazy()` in `App.jsx`. It retries the
  import once — the identical error is what a dropped connection produces, and
  a blip deserves a second attempt — then reloads, returning a promise that
  deliberately never settles so nothing renders in the half-second before the
  page goes.
- **Reload at most once per 30s**, recorded in `sessionStorage`. A permanent
  failure must not spin; a member still here for the *next* deploy still gets
  recovered from that one.
- **Never reload when `navigator.onLine === false`.** Offline produces this
  exact error, and reloading there lands the member on the browser's own error
  page — strictly worse than the app saying the connection dropped.
- **Unreadable storage counts as "already tried."** A browser with site data
  blocked gets the message, not a loop.

And in `ErrorBoundary`: **`setState({ error: null })` can never fix a stale
chunk.** React caches the rejected `lazy()` promise, so "Try again" re-threw
the identical error instantly, forever — the button was a dead end for the one
failure a member is most likely to hit. It reloads for a chunk error now, and
the copy says *"A new version shipped"* rather than blaming the app.

Still worth doing host-side, untested from here so not shipped: make a missing
`/assets/*` **404 instead of falling through to the SPA shell**. A 200
`text/html` for a `.js` URL is also something a CDN can cache, which turns one
member's stale tab into everybody's.

## Where things live follows the blueprint, and only the home page has the bare domain

Corey: "not everything belongs in ToolZ; follow [the blueprint] only for organization" — so it decides grouping and addresses, never a
price, a limit or a feature. The home menu is `/` and nothing else is. Each main tab is its own address (`/battle`, `/collab`, `/royaltie`)
and opens the app itself, with the apps inside it in a row at its top (`InsideTab.jsx`). ToolZ (`/tool`) and SkillZ (`/skill`)
have no app of their own, so they are menu pages. `categoryPaths.js` holds it, tested.
The pages inside an app are nested under it, because two apps
have a Today: `/lilith/today`, `/bodie/progress`, `/group/fans`, `/message/inbox`, `/sing/streak` (`innerPages.js`, `useInnerPage.js`; a page
is listed only if the app has it). The 16 rap styles are a menu above RapZ's
Record button (`rapStyles.js`), not tabs, and there is one quest board, narrowed by `/mime?for=rapz` (`questFilter.js`). ToolZ is creative and productivity tools only. `appLinks.test.mjs` fails on a hard-coded link to a route that does not exist.

## Deploys

**Both repos auto-deploy from `main`, so merging to `main` IS the deploy.**
Develop on a branch; the merge is the deliberate act, not a button afterwards.

The two deploy independently, so a frontend change can still go live before the
API it needs. When a screen depends on a new endpoint, **merge the backend
first** — an endpoint may exist before anything calls it, but never the reverse.

Render runs `migrate` on every backend deploy, so a backend merge migrates
production unattended. Worth knowing when you're waiting on one.

**Corey's standing instruction: merge without asking.** Don't stop at a green
branch to request permission — verify it (the repo's own checks, and for the
backend the full suite plus a column-width check on any new migration), then
merge and push. The merge is still the deliberate act; the deliberation is the
verification, not a question. Backend first whenever a screen needs a new
endpoint.

**Corey's second standing instruction: apply your recommendation, don't ask.**
When you have weighed something and have a view, take it — the recommendation
IS the decision. It does not license skipping the weighing, and it does not
cover a choice that is genuinely not the code's to make (a price, a name,
whether a real credential gets stored). Decide, ship, and say plainly what you
decided and what it cost, so somebody who disagrees can reverse it.

---

## RapZ renders what the backend sends; it doesn't invent dimensions

RapZ is a rapper's coach, and the five dimensions it scores are **Flow 🌊, Timing ⏱️, Breath 🫁, Clarity 🔍, and Delivery 🔥**. A rapper can opt in to lyricism scoring too. All of these dimensions come from `apps/economy/instruments.py` on the backend, served by the coach endpoint.

**The labels come FROM THE BACKEND.** `src/apps/BossTake.jsx` and the coach display do not know what "Flow" means — they ask the endpoint. The endpoint sends back: `{ flow: "Flow 🌊", timing: "Timing ⏱️", ... }`. If a new dimension is added to the coach without updating that dictionary, the frontend renders a blank label and a number with no meaning. That is a silent failure, which is why `test_instrument_routes` on the backend guards both directions: every key the coach produces, the dictionary declares.

**The caveat is also from the backend.** `GET /api/rapz/coach/` or whichever instrument returns a `caveat` field that says what one take can show and what it cannot. RapZ's caveat is: "Flow, timing, breath, clarity and delivery are what one take can show. Consistency, health and goal match come from your history, not a single clip — they're on your progress screen."

A take score without that caveat is misleading. A member seeing "Consistency — 7/10" after their first verse believes they are inconsistent, which is false — consistency is a week's worth of takes, not one clip. The caveat is what stops that misreading.

### Style Match rides alongside the five dimensions

The model scores Style Match at the same time it scores Flow and Timing — it is what the model already hears when it listens, not an extra call. The response includes both a **number** (0-100, so it can trend and be recommended) and **prose** ("your delivery is methodical, which is closer to old-school than Trap").

Neither alone is enough. The number without prose is decoration; the prose without a number cannot be trended or recommended on. Both together answer what the take does *right now* rather than inventing a fixed rating.

### Register is finally on the screen

A rap take arrives with a detected register: Bass, Baritone, Tenor, etc. RapZ's profile in `instruments.py` now declares `range_label: "Your register"` and `ranges: VOCAL_RANGES`, the same eight-class system SingZ uses. A member who took both apps gets told the same range by the same model — because pitch is pitch — and can see whether their singing register and rapping register match.

This was always detected. It was just invisible because the screen had nowhere to show it. Now it goes somewhere.

---

## Every score must have a description served alongside it — this is a frontend rule too

The backend sends dimension labels and a caveat. The frontend's job is simple: **render them visibly, not in a distant help page or a tooltip that appears on hover.** A number with no description beside it is a number with no meaning.

When rendering scores:

- **The label is beside or above the number.** "Flow 🌊 — 7/10" is complete; "7/10" alone is noise.
- **The caveat is visible on the same screen.** A member should not have to search to find out whether a score is from one take or many. The cost/gain rule applies: the description is part of the score's price, and it must be up front.
- **Prose explanations (like Style Match's insight) stay with the number.** A score that says "good" with no reason why teaches nothing. A score that says "good because you're hitting the beat tight" teaches the member what to keep doing.
- **If a dimension goes missing (blank label from the backend), render nothing or render an error.** Don't invent a label, don't show a bare number. A blank label means the frontend and backend disagree about what dimensions exist, which is a test failure, not something to hide.

The substance rule applies to the screen too: *could a member improve their performance without seeing these descriptions?* No. They would not know what improved. So the descriptions are not optional, not tucked away, not a nice-to-have. They are the other half of the score.

### Why the score response stays keyed, never free-form prose

A coach endpoint that returns free-form text — "Your flow is great, your timing is tight, your breath control needs work" — looks good on the surface. But that prose cannot be:
- **Trended** — no way to compare "great" to last week's "improving"
- **Recommended** — no way to say "members with high Delivery get 50% more plays"
- **Stored in history** — no way to show a member's Delivery progression
- **Surfaced at a glance** — no way to sort or filter by dimension

The keyed response with one number per dimension is what makes scores useful. The prose rides alongside (Style Match includes it), but it never *replaces* the number.

When building a new coach or scorer:

1. **Define the dimensions in `instruments.py`** — `_RAP`, `_DRUMS`, whatever. One dictionary, one source of truth.
2. **Return a keyed response** — one key per dimension, always a number, always present.
3. **Include prose explanations** as a separate field if they add insight (Style Match), but never as the dimension itself.
4. **Serve a caveat** that says what one clip can and cannot show.
5. **Test that every key in the dictionary is scored and every key scored is declared** — `test_instrument_routes` does this on the backend.

A score with no description is a broken feature. A description with no number is a broken feature. Both together are the feature.

## Sign-in works differently on every build, and `appShell()` is where that starts

`src/externalAuth.js` names the build: `web`, `inapp` (Instagram / TikTok /
Facebook / Snapchat / LinkedIn browsers), `android` / `android-old` (APK with
or without the Browser+App plugins) and `desktop` / `desktop-old` (the .exe,
told apart by the `MCZDesktop/2` UA marker `desktop/main.cjs` adds).

- **Google and Apple never run as popups inside an app.** Google refuses
  embedded browsers (`disallowed_useragent`, Electron included) and Apple's
  popup has nothing to return to. In `android`/`desktop` they go to the
  device's real browser with `ID_TOKEN_AUTH` (identity token in the URL
  fragment — no client secret), and come back through the app's deep link:
  `intent://…` for Android, `net.musicconnectz.app://` for Windows, chosen by
  the `app.` / `desk.` state prefix. `callbackParams()` reads the fragment so
  the token survives the handoff.
- **On the Windows app every provider goes out to the system browser** — one
  path is easier to keep right than a list.
- **`inapp` and the `-old` builds get a sentence, not a dead button**: open in
  Chrome/Safari (with a copy-link), or update the app.
- Setup this needs: Google's OAuth client must list
  `https://musicconnectz.net/oauth/callback` under **Authorized redirect URIs**
  (the popup only needed the JavaScript origin), and Apple's Services ID needs
  the same URL as a return URL.

## The APK draws its own address bar

The APK's WebView has no address bar and no `navigator.share`. `AppAddressBar.jsx` (both Android shells only) shows the
page's link (path only, never the query) with Copy, and Share where the app has a share sheet. `appShare.js` supplies
`navigator.share` from `@capacitor/share`, so every existing share button works in an APK built with it; an older APK
copies. **Anything new that is sticky or fixed at the top sits at `top: var(--mcz-addr, 0px)`**, or it hides under the bar.
A tab link opened signed out on a cold load is remembered (`setLanding`) and opened after sign-in.

## RetakeRemind: the trial's way back

`components/RetakeRemind.jsx` sits under the trial score: "email me this",
with the server's schedule sentence (score now, day 3, day 7, then nothing)
on the control before it is pressed. It renders nothing unless the trial
response carried `remind.ready` — no mail configured server-side means no
field, never a fake "sent". Fires `try_email`; returns from the emails arrive
as `?src=retake_d3` / `retake_d7`. Backend CLAUDE.md has the rules.

The "Already happening here" stats panel on the trial waited for a `headline`
key the server never sends, so it could not render even past the threshold.
It reads `enough` now.

## Focus mode: the coach is the product, for now

`src/focus.js` is one list — the seven coaches plus what surrounds them
(PostZ, ProfileZ, MessageZ, BattleZ, the practice tools, MembershipZ,
OnboardZ, LogZ, and BodieZ because Corey uses it). The ToolZ home leads with
those and puts the thirteen categories behind "More apps"; the ⊞ drawer does
the same. **Hidden, never removed:** every tab still routes, search in the
drawer looks through all of them, and a member's own pins and most-used apps
still land in their dock. Most of what is hidden is a two-sided room that is
empty until there are people in it, and an empty room tells a newcomer
nobody's here. `FOCUS_MODE = false` restores the old menus exactly.
`focus.test.mjs` fails if a focus key is not a real tab.

## Big media lives in `ctkoth/mcz-media`, not here

The 30 BodieZ demo clips made this repo a 130MB checkout that a slow
connection could not finish cloning. They are served from
https://ctkoth.github.io/mcz-media/ now (re-encoded to ~20MB total), and
`src/media.js` is the one place that maps the backend's stored
`/exercise-demos/<file>.mp4` onto that host. `vercel.json` and
`public/_redirects` send the old path there too, for tabs on an older bundle.
**A new video goes in mcz-media, never in `public/`** — `media.test.mjs`
fails if `public/exercise-demos/` comes back.

## BodieZ: weight before reps, no spinner on the digits, and the server says what is possible

- Weight comes first, then reps (and sets), on the logger and the routine
  designer. A number box here is typed into: `.neon-input[type=number]` hides
  the browser spinner, which was drawn on top of the digits ("17" read as "1").
- `AccessPanel` asks three things (can't stand/walk, can't use arms, can't use
  legs). It **decides nothing**: every exercise arrives flagged `accessible`,
  pickers get the filtered list, and names for old sessions use the full one.
  Never re-derive the rule client-side.
- Every rating is the **Thorough** rating, 1-10 (Corey's word, literal and slang —
  COREY_VOICE.txt PART 8b): BodyMap muscles, each lift under them, and each routine
  card show `Thorough N/10` with the server's `coach_why`, and the muscle card carries
  `rating_caveat`. Days, sets a week and up/held/down are the server's arithmetic;
  never relabel it "Coach" or "good" and never compute one here. `null` renders
  "Thorough: not rated yet", never a 0.

## SubstanceZ: pick how often for every substance, and read the list rather than retype it

ProfileZ used to carry its own substance list and a hidden tap-cycle (once =
sometimes, twice = often, again to clear — nothing said so, and "daily" could not
be said at all). Each substance is now a row with an explicit Rarely / Sometimes /
Often / Daily choice and the scale's meaning printed once above it. The
substances and the scale come from `/api/economy/substancez/` via
`src/substancez.js`; a failed fetch says so and leaves what the member already
declared untouched (it is held in state, not derived from the list).

- A `yes` (picked before frequency existed) shows an amber "choose how often"
  and is never rounded to a frequency. On a member card it reads "frequency not
  said", not the raw word.
- The SubstanceZ app shows the split per substance ("1 rarely · 2 daily · …"),
  a frequency filter on the member list, and each card's frequency for the
  searched substance only.
- VybeZ's "steer clear of people who use…" sends `substances=` and
  `substance_max=`; the server decides who that hides. Members who haven't said
  how often can't be counted under a limit, and the screen says so.
- **Reset dependent state in the handler that changes the thing it depends on,
  never in an effect that follows it.** `MetricZ` reset its frequency filter in an
  effect, which fired every member search twice (the first with the previous
  substance's filter) and let a stale reply overwrite the right list.

- **Open to members by default, and said before anything is declared.** The
  SubstanceZ block in ProfileZ states who can see it (the server's own level for
  that member, from `me.visibility`, with a link to change it) above the picker.
  A default that is not stated is a disclosure by accident. Never assume the
  level here; read it.
- **Sober by choice is a tile in the SubstanceZ app** (`key: "sober"`, served in
  `options`), with a count and a member list like any substance. It has no
  frequency, so the per-substance split, the frequency chips and "how often not
  set" must be skipped for it — keyed off `"my_frequency" in o` and
  `by_frequency`, never off the key name alone.

## BodieZ supersets: link by hand for free, the Coach's choosing is StatZ's

`src/supersets.js` is the whole client-side model: a superset is a `group` label
on two ADJACENT routine rows, and `linkWithNext`, `unlink`, `normalize` and
`blocks` are the only code that makes or reads one. `valid_groups` on the server
is the rule; this mirrors it, so a pair the screen draws is a pair the server
keeps. Any edit that could pull two rows apart (reorder, delete, add in between)
goes through `normalize`, which drops a label that no longer has its partner —
never guess at a pairing.

- **Linking by hand is in the designer's own rows and gated by nothing.**
  `PairWithCoach.jsx` is what is gated, and it says so on the control before
  anything is pressed, with the free way beside it. The modes, what each means
  and the example all come from `/api/economy/bodiez/pair/`; the screen decides
  nothing about who is paired with whom. Nothing is saved until Save routine, and
  Undo restores the rows from before.
- **In a session, a pair is one block.** Every set still starts the rest clock,
  the first half of a pair included; the card just says which lift is next ("rest now, then the Fly is next"). The "next" marker only appears in a
  pair that is under way: three untouched pairs would each say it, and a marker on
  three rows at once marks nothing.
- **Rest alerts (`useRestAlertPrefs`) are the sample's or StatZ's.** The
  preference is the member's and survives the sample ending; `allowed` gates the
  effect, so a lapse locks the control without erasing what they chose. The
  notification only fires while the page is hidden — on screen, the beep is
  enough. **A locked phone pauses a page, and the copy says that**; "keep my screen
  on" is the one thing here that keeps the clock running.

### A countdown reaching 0:00 is not the sample being over

`useStatzTrial` floors the seconds left, so the display reads 0:00 for the last
second while the server still has it. The first version refetched the moment the
display reached zero, was told the sample was still active, and — with nothing to
ask again — left the banner up and every feature unlocked until somebody navigated
away. Found by expiring a real sample in a browser, not by reading the code. The
sample is OVER when the clock passes the server's end time; the screen locks on
that moment without waiting for a fetch to agree, then asks the server to confirm
and asks again (a few times, two seconds apart) if its clock has not caught up. A
lock that depends on a response arriving at the right millisecond is a lock that
sometimes does not lock.

## RoutineZ: every routine is editable, and so is every logged workout

The RoutineZ tab in `BodieZ.jsx` holds the Coach builders (moved out of the
Coach tab so a built routine lands, open to edit, right under them), every
routine with its server `source` label, and the logged workouts. The designer
renames and re-notes too, so a Coach-built routine becomes fully the member's.
`PastWorkout` doubles as the editor of a logged workout (`editing` prop); a
repeated set drops its `id`, or an edit reads it as the same row twice. The
muscle builder's "Fit in N min" trims round-robin across muscles and says how
many it left out — never a silently shorter routine.

## Sentence ConnectZ on its own: the writer is the whole app, so nothing in it may point elsewhere

`standalone/sentencez/` is `SentenceConnectZ.jsx` with sign-in and nothing else
(`VITE_STANDALONE="sentencez"`, README beside it). It is the same screen the main site
mounts, not a copy, so the file answers to both: every control that would go to a
ProfileZ, PostZ, DistributeZ or MembershipZ the standalone does not have is simply not
rendered there, because a door to a screen that is not there is the dead button this
repo already knows. The persona-gated agreements are dropped for the same reason (the
persona is set in ProfileZ), and **nothing offers a purchase** — out of free writes it
says they renew tomorrow, because Play would not allow selling from inside the app and
a price with no way to pay it is not a price.

- **Whose voice is said BEFORE the button.** `voice` is served per kind (`koth`,
  `academic`, `plain`) and `VoiceNote` states it. The same button writes a lyric in
  K-Oth's register and a resume in nobody's, and a screen that did not say would let
  somebody believe their resume had a house style.
- **The brief's limit is its own** (`brief_limit`, served), stated while they type.
  400 characters is a post; a resume cannot be written from one. The next tier's number
  is `brief_ladder`, never typed here, and the standalone shows no upgrade at all.
- **A kind the screen does not know is shown by what the server sent** — `hint` and
  `style_label` are served per kind, so a kind added server-side is a usable chip and a
  right-labelled field without a client release.
- **Report this output** is the in-app flag Play asks for on AI-generated content. It
  posts to `/api/economy/report/` as `sentence:<id>`; the owner's queue is where it lands.
- `src/sentencez.js` holds the pure decisions (which kinds to list, which to land on,
  what the next tier takes) and is tested under plain node, which is why it does not
  import `limits.js` — that pulls in `api.js`, which reads `import.meta.env`.

## The portfolio had a reader on three screens and no editor on any

A member's `links` are shown on the member card's full profile, the public profile and
the widget board — and **nothing mounted could make one.** The writer was
`POST /api/economy/profile/`, and the only editor lived in `src/mcz2/`, which is not
mounted. So the portfolio side of the platform, widgets included, had nothing to show
unless somebody typed an API call. Same shape as the member search with no caller and the
five coaches nothing linked to: built, and invisible.

`PortfolioLinks.jsx` is the editor, in ProfileZ. It decides nothing:

- **The ceiling is stated BEFORE anything is added**, in a unit a member can check
  ("12 / 25 links"), with what the next tier holds beside it near the top
  (`tiers[next].profile_links`, never typed here) — the cost/gain rule for a limit.
- **Past a ceiling the server REFUSES with its own sentence** and the screen shows it
  unreworded. The old flat 50 cut the list silently and answered 200; the client did not
  know either.
- **What the server dropped is said** ("Saved 24. 1 weren't kept — only web and email
  links are"): the save returns the cleaned list, and a shorter one than was sent is
  reported rather than shown as a clean save.
- **Pasting a dozen is the case that matters** (`portfolio.js`): lines become rows, `Label |
  url` keeps the label, and the summary names everything that did not go in — duplicates,
  not-links, and the ones the ceiling left out (the first pasted are the ones kept).
- **Somebody over a ceiling is told they keep everything** and can still reorder and
  remove; it is never worded as a loss.
- `portfolio.js` imports nothing that reads `import.meta.env` so it runs under plain node;
  the helper is named `moveRow` because `imports.test.mjs` matches by NAME and a plain
  `move` collided with a local one in `WidgetBoard.jsx`.

## SoundCloud on a post card: a link back, and a play count that is a fact

`PostEmbeds.jsx` shows, under an imported SoundCloud player, "Listen / follow on
SoundCloud" (only from a public `permalink`; `soundcloudPlay.js scFollowLink`
refuses private tracks, anything carrying a secret/token and non-soundcloud.com
hosts; older imports with no permalink get nothing) with where it opens stated
beside it, hidden in every standalone shell. "N plays on Music ConnectZ" shows
only above 0. The client only reports wall-clock seconds while the widget plays
and the tab is visible; the server decides. SoundCloud's player frame alone gets
`allow-same-origin` (its Widget API's postMessage is ignored from an opaque
"null" origin); api.js is loaded lazily from w.soundcloud.com. Unverified in a
browser.

## Remembered choices (Corey's rule — applies to every dropdown)

**A field opens on what the member last picked there — unless one value is their
habit.** If ONE value carries at least 65% of their uses (and there are at least 5)
it opens instead of a one-off last choice: nine Drill takes and one Trap, Trap
last, opens on Drill. Below that bar the last choice wins, and the "You usually
pick X (70% of 20) — use it" button shows whenever the field is on something
other than their habit. 3 of 5 is not a habit.

It is a paradigm, so it is not wired per form: `autoMemo.js` runs at the document
level (started in `main.jsx`) and covers every `<select>`. It deliberately
does NOT touch:

- a select with an empty-value option ("All skillz", "Pick a post…", "Any") —
  that is a filter or an item picker; pre-filtering a list to last week's choice
  hides things, and ids don't carry across lists;
- who-can-see-this / privacy selects (defaulting to Public because the last post
  was public is an accident);
- selects that save or send on change — mark them `data-nomemo="true"` (settings,
  report reasons: an autofill would fire the save);
- selects a screen wires itself — `data-memo="own"` (BossTake, which also reads
  the member's history from the server: `price.usual` and `price.usual_top`).

**A new `<select>` is covered automatically. If its onChange writes anywhere,
add `data-nomemo`.** `remember.js` holds the rule and is tested; keys are the
field's label plus its option set, per device. Hand-wired fields use
`useRemembered` / `seed` / `<UsualHint>`.

## Credits buy outcomes, and a rating has one layout (Corey's rules)

**Every credit spent buys something tangible, shareable, understandable, lucrative,
braggable or learnable** — and says which. The server holds the list
(`apps/economy/credit_outcomes.py`, served at `/api/economy/creditz/`) and a test
fails if any module spends a resource without being on it, so a new way to spend
cannot ship without saying what it buys and where the free way to the same thing
is. On this side that means a spend is never a dead end: **LogZ rows open onto the
rating, the report and the file** (`Transaction.ref`, `logz_outcomes.py`), and the
file is shown when it was kept and said plainly ("scored, not kept") when it was
not. Never a dead link, never a made-up one.

**Every rating is drawn the same way: a LARGE number, its label, and the detail
beside it** — `components/Rating.jsx`, with the colours and the one-decimal rule in
`rating.js`. The coach result, LogZ, the history, the coaching board, a post's read
card and the progress findings all use it, so a 6 is the same colour everywhere and
no number ever stands alone. `rating.test.mjs` fails if a screen defines its own
thresholds. A new screen that shows a score uses `RatingRow`/`RatingGrid`.

## Growth intuition: what worked elsewhere, as rules for here

Written down so it is a rule and not a mood. Each is an observation about a product
that spread, and what it means for this one. They are from general knowledge of those
products, not measurements of ours — ours are the funnel numbers in FunnelZ.

- **Wordle** spread because the thing shared was a small, self-explanatory RESULT
  that revealed no content, and everyone played the same puzzle so results were
  comparable. → A shared score card shows the result and the reason, never the work;
  and "beat my score" only means something when the challenge is the same. A weekly
  shared prompt (same genre, same tempo) is what makes scores comparable.
- **Strava** made effort a social object: real people, real effort, one-tap kudos,
  segments to compare on. → A personal best (🏆) and a measured climb are the
  shareable moments, not only a high score — a beginner can have both.
- **Spotify Wrapped** is shared because it is about the person, built from their own
  data, in a story-sized format. → The recap of a month of takes belongs in the
  1080×1920 card the platform already draws.
- **Duolingo** retains with a streak and loses people the day it breaks. → The streak
  is a reason to come back and a card to share; never a guilt notification.
- **Smule** builds the second person into the product: you sing WITH someone. → A
  battle or collab link a non-member can answer at the free door is an invite that
  does not feel like one.
- **Genius** is "the reason behind it", written by people. → The AI's reasons carry
  the score; human reasons from real listeners (rate with a reason) are what make it
  trusted. Human credit is the differentiator: **the card says who made it, as THEY
  declared it** (`DeclareHuman`) — a declaration, never a detection — and AI-generated
  output is always labelled as such.
- **Clubhouse** spiked on scarcity and invites and faded without retention. → Gating
  something people already shared is a trap: keep the card public forever, make the
  DEPTH (the full read) the members' side, and change defaults for NEW shares only —
  never retroactively, never on a timer.
- **Cara** (an artists' network) grew on being human-made while the big platforms
  turned toward AI. → "Human-made, AI-scored" is a position; protect it by never
  promoting AI-generated performances.

The shape every shared thing here should have: self-explanatory without an account,
flattering to the person who made it, about a result not a secret, comparable, and one
tap from "get yours" for the person who opens it — with the sharer's handle as the
referral code. A share that does not do all five is a poster.

## Keep this take: opt-in, per take, and the shells never offer it

A take recorded in the coach is scored and **not stored** unless the member ticks
**Keep this take** (`BossTake`, member recorder only). Default off, remembered once
chosen: what is kept is somebody's voice. Keeping sends the ORIGINAL (the smaller copy
is for scoring only), counts against their storage, costs no credits, and the file then
opens from the history and LogZ. A take that does not fit is still scored, and the
screen says why it was not kept.

**Every standalone shell hides it** (`IN_SHELL_COACH`), because the Play listing and
`play/skillz/data-safety.md` say a take is never stored there and that is still true. The
main-site privacy policy says "by default we do not store the recording" and names the
option; **a privacy sentence is a claim about the code**, so if keep ever becomes a
default, `privacy.html`, both Play documents, `ReportTake.jsx` and `LogZ` change together.

Also here: the weekly challenge (`WeeklyChallenge.jsx`, the server derives it from the ISO
week), "beat my score" at the free door (`challenge.js`), the monthly recap, and listener
reasons (one line with a rating, shown only to the performer — never on a public card).
Adults and under-18s do not find or contact each other: member search, DMs and calls are
age-grouped on the server (`may_contact`), unknown ages count as adults.

### The coach's copy, and the two size limits (`coachCopy.js`)

A take is shrunk on the device from the moment it is picked (540p, 15 pictures a second, sound carried over; songs become stereo Opus), and any
failure sends the original. What is SENT must fit the server's `max_mb`; what may be PICKED is the plan's own upload size (Free 300MB, Premium
1GB, StatZ 10GB, from `/limits/`), Corey's call for StatZ. Over `max_mb` there is no original to fall back to, so Send waits for the copy. With
Keep this take on, the original is saved AFTER the score (`/take/<id>/keep/`).

## Promo post from a past take

`RecentTakes` offers **Write a promo post** second, right after Share (`e.kind === "promo"`). It
asks the server for the share link (free), sends the "I made this myself" declaration, then
runs the paid writer — the price (`Cost`) sits on the control before it is pressed — and shows
the text in `PromoPost.jsx`: an editable box with Copy, the card link and the royalty line. The
brief is built server-side; nothing the screen sends reaches it. A failed run says "Nothing was
charged." and no standalone shell offers it. `SpinaZ` is worth 1¢ (Corey's valuation); a
members-only join pays its author the server's `RESTRICTED_JOIN_REWARD_SPINAZ`, read from
`/api/economy/earn/`, never typed here.

## A coach result can be written up in Sentence ConnectZ, from the take's own facts

A scored coach result has a **Take it further** section under the score (`components/TakeItFurther.jsx`, in BossTake), and a
history row offers the same door through the shared door list (`RecentTakes`). Both draw the server's `exports`: the door is
`sentencez`, built by `takescorez.writer_door`, with its price beside the button before the press. A reference listen gets none.

- **The screen shows the facts; the server reads them again.** The hand-off carries `facts` (the lines the writer will be given),
  so `TakeFacts` in Sentence ConnectZ can show them before Write is pressed. The request names only the take (`take_id`), the kind
  (`post` or `caption`, from `take_kinds`) and the member's angle (`takeBody` in `sentencez.js`). The score, verdict and strengths
  come from the stored take on the server, so a client cannot make a take read better than the coach scored it.
- **The angle is the member's own words.** It is collapsed and cut to `take_angle_max` (400) with the count shown, and it is the
  only thing the member adds. Clear returns the screen to an ordinary piece.
- **Open the take lands on the control.** The anchor is `${appKey}-progress`, with a hyphen, which `ProgressPanel` draws for every
  coach. A colon matches nothing, so `goToSpot` would switch tabs and never spotlight. BreathZ's "See my Breath history" had the
  colon and now uses the hyphen. A piece carries `open_in` only when it was written from a take (`take_app` in its inputs).
- **Tested** in `src/sentencez.test.mjs` (the request shape, the id guard, the kind, the angle cut) and server-side in
  `test_takescorez` (`WriterFromACoachResultTests`). Driven in a browser: history door → Sentence ConnectZ in take mode → Write
  (the request body is checked; the server's refusal is shown, nothing charged) → a written piece's Open the take link spotlights
  the coach's progress section. The coach's own POST was answered from the real writer door, because Gemini is not reached locally.

## ViewZ results: DAW tracks for StatZ, numbers for everyone, and the sample says when it ends

`ViewZ.jsx` has three tabs. **Timeline** is the existing every-viewer-a-track view. **My posts**
lists the member's posts with views, stayed %, came-back % and who is here now, and opens one
post (`/api/economy/views/post/<id>/`): the numbers, the views by day, what the people who
visited DID (rated, commented, liked, messaged), and — for StatZ — every viewer as a track with
each visit as a clip showing its date, time and length. **My links** is every share link with its
opens. `DawLanes.jsx` is the one lane/clock component both the timeline and the post view draw
with. Open pages re-ask every 15 s (the screen is "real time"; the past is the same data, kept),
and a promo post's LogZ row shows its link's opens read now.

- **Numbers are every tier's; names and tracks are StatZ's or the free sample's.** Without it the
  tracks area is `StatzSample` (try free / upgrade) and the server's `viewers_locked` sentence.
- **The words are defined on the screen** (`definitions` from the server): "stayed" and "came back"
  are not video retention, and nothing blends them into one score. A percentage of nobody is `—`.
- **Link opens are the public page's counter; who opened is not recorded**, so none is claimed, and
  "joined from your invites" is not split by link for the same reason.
- **The sample says how long is left**: the banner shows the end CLOCK time as well as the countdown,
  and `statzWarn.js` fires a notification (only if already permitted) at the server's
  `warn_at_seconds` (10 min, 1 min), once each per sample. The end-of-sample notice and the
  "also in StatZ, and why the hour doesn't cover it" list (`also_in_statz`) are the server's too.

## Recent takes: all of them, in any order, and out as files

`RecentTakes` lists the newest ten, says how many older ones are not listed and loads the rest
(`?takes=all`). **Sort** (date, overall score by its exact decimal, or any single dimension) and
**filter** (personal bests, a genre) are in `takeSort.js`; anything but newest-first needs every take,
so choosing one loads the rest first — the ten newest sorted by score are not the member's best ten.
A take with no value for the sorted field sorts last in both directions, never as 0. Each take has a
free **Download** door (text, JSON, and the recording when it was kept) and the list has **download
all** (.csv with a BOM so Excel reads the emoji headers, or .json) — `download.js` makes the file from
the server's text. **Write an Instagram caption** sits beside the promo post, and **See how its link is
doing** opens ViewZ's links tab. A post's ViewZ page also shows where the visits came from (`sources`,
`devices`) and **ActionZ**: who rated, commented, liked, shared, joined or messaged — by name for
StatZ (sample or paid), counts for everybody.

## The StatZ sample is a first hour, then fifteen minutes a day

`statz_trial.state()` now says `minutes` (the window on offer: 60 the first time ever, then 15),
`last_minutes` (the one just used, so "your free hour is used" never says fifteen), `first`,
`daily_minutes`, and — once a window is spent — `next_at` / `seconds_until_next`. A new window opens
24 hours after the last one STARTED (not at the server's midnight, which is evening in New York).
When it runs out the control locks and says when more opens, with the upgrade as the primary button;
`StatzTimerBanner` also shows a dismissible "Your free StatZ N minutes are up" banner with the
upgrade, because a notification the member blocked is not a lock they were told about. The end
notice and the 5-min / 1-min warnings are keyed on the window's end time, so each day's window says
its own. **ViewZ has an ActionZ tab** (all posts, `views/mine/`): counts for everybody, the named log
for StatZ, and where all the views came from; a row opens that post's own results.

## Dating is 18+, collabs are open at any age (Corey's calls)

VybeZ — the find-a-person screen — names itself with `?vybez=1` and the server refuses a minor (403,
`adult_only`, its own sentence) which the screen shows as it came, with a button to CollabZ. Nothing in
the client works out an age. The plain member search stays open to minors (age-grouped) because
CollabZ, BattleZ and MessageZ pick people with it: choosing a collaborator your own age is not dating.
InfernoZ ("projects & dating") is unbuilt; **when it is built its dating half must refuse minors the same
way.** Collabs and battles stay open across ages, but a direct message or call between an adult and a
minor does not (`may_contact`).

## Collab consent and the ID check say what happened

- `CollabZ.jsx`: a member put on a deal by someone else sees **Accept** (and **Withdraw** once
  accepted) with the age-group consequence stated up front. The server's `NO_CROSS_AGE_MESSAGE` /
  `NO_CROSS_AGE_CALL` are rendered unreworded wherever a DM or call is refused. Naming is not consent.
- `Verify18Card` (ProfileZ) leads with **Success** or **Failure** and the server's reason, polls after
  the Stripe return (`?verify=done`) until the check ends, disables the button once verified (no
  re-scan) and states the daily limit. It decides nothing: `last`, `can_start` and
  `attempts_left_today` are the server's.

## Hashtags: the member picks how many, most relevant first

`HashtagCount.jsx` is one number box on the promo-post / caption control (RecentTakes) and on
Sentence ConnectZ's post and caption kinds (the server marks those with `hashtags: true`, and serves
`hashtag_max`). **Blank is "writer's choice" and 0 is "none"** — kept apart on screen and on the wire
(`hashtagBody` sends nothing when blank). The choice is remembered. If the writer miscounts, the screen
says "you asked for N, it gave M" rather than showing a number the text does not have.

## Ratings and royalties: said before the payout

`RatingsRoyalty.jsx` (in RoyaltieZ) renders the server's rule, each of the member's posts with the share
of the base per-play rate it earns ((median − 5) × 10%) and why ("5 outside ratings, median 3/10", or "2 of 5 so far — full
rate until then"), and the **opt-in to let the AI coach count toward skill ratings**, with the server's
note stating that it can lower a rating as well as raise it. Nothing is typed here: the rule, floor,
factors and the toggle's wording come from `/royalty/ratings/` and `/skillz-coach/`. A failed fetch
renders nothing.

## Lilith: call-to-action routines, starters and suggestions

`components/LilithCTA.jsx`. A routine or task marked `verified` is **never ticked here** — Lilith keeps it
from the platform's own records, the row shows "✅ 2 of 3 this week" and "Lilith keeps it", and the old
Keep/Done buttons are absent for it (the server would answer 409 anyway). Routines are grouped 🌅 Daily /
📅 Weekly / 🗓️ Monthly, each with its streak in its own unit (`7d`, `4w`, `3mo`) and the next rung. "Lilith
suggests" shows the server's ranked routines WITH THE REASON; nothing is added until tapped, and adding sends
only `kind` + `key` (+ the coach for an instrument-aware one) — never a title or an action. "Build a
call-to-action" picks from `board.actions`, the server's list of verifiable things. `board.swept` is what
Lilith closed since the last look, announced with the server's sentence.

`personaLabel(p)` (`socialData.js`) is the DISPLAY string for a persona — "Independent Artist · 🎤 Rapper,
🎶 Singer" from the server's derived `roles` — used on the profile pill, the public profile, the member
card and the member search text. Identity and filtering keep using `personaName(p)`, which never carries roles.

## LookZMaxZ: for adults, factors explained before a photo, and a shop the model cannot write into

`LookmaxZ.jsx` (key and API stay `lookmaxz`; the member-facing name is LookZMaxZ, as Corey's art spells it) is
AttractivenessZ grown into sectors — face, skin, teeth, styling, and body. It decides nothing: the sectors, factors,
the **what / why / how** for every factor, the rating scale, the price, the products and the marketplaces all come
from `/api/economy/lookmaxz/`.

- **Adults only, the whole screen.** Unverified members get the server's sentence and a button that lands on
  `data-tour="verify-18"` in ProfileZ; no shop, no body card, no markets. A shop framed as looksmaxing is the same
  push for a minor as the rating.
- **Every factor is explained BEFORE the photo is sent** (`HowItsRated`, from `factor_info`), with the scale and the
  server's one-sentence rule for the arithmetic. The prompt the model sees is built from the same `what` text.
- **Price on the button, free parts named.** One price per reading however many sectors; unreadable is "Not charged."
- **Body is BodieZ's measured progress, never a photo**, and sessions are shown but never scored.
- **A factor the photo did not show is "Not visible in this photo — not guessed."**, never a number.
- **Links are the marketplace's own search, new tab, `nofollow sponsored`, no affiliate tag** — the screen says we
  earn nothing. StatZ edits their own list; everyone else sees Amazon, eBay, Walmart and a door to StatZ.
- The tile is Corey's original LookZMaxZ art (the golden-ratio face, Oct 18) — he lost his copy and chose it over a later
  neon-sign version (Oct 28) — filed under ProfileZ as `public/icons/profilez.lookzmaxz.jpg` (512px; only this size was ever
  committed) and mapped to `lookmaxz.png` by `tools/build-icon-manifest.mjs`; `lookzmaxz.jpg` is the same art as the registry fallback. The
  menu lists it in ProfileZ → Your Profile — before that it had a route and no door.

## Lilith: move any entry anywhere, Trash, and recommendations from profile and activity

`MoveMenu` (⇄ Move) is on every task and routine row; it posts to `/api/economy/lilith/move/` and renders whatever the
server says happened, including that a routine moved to another cadence restarts its run (`streak_reset`). Delete moves to
Trash first; Trash restores, and "Empty the Trash now" is the only hard delete besides the server's 30-day purge.
`Suggested` shows "Recommended for you" — tasks and routines, each with the server's `because` and `why` — and decides
nothing about who is shown what.

## Inclusive principles, exclusive standards — set by the member (Corey's principle)

**Freedom of choice; discourage bureaucracy; the platform's principles are inclusive and the standards are the
members' own.** In practice: nobody is refused by the platform for who they are, and every member may set the
bar for who they see, work with and hear from — a range on skill rating, price, attractiveness, age or distance
(`RangeGates`, one spec, `gatesQuery.js` for the search). VybeZ and Social ConnectZ now carry the same ranges
every gated deal and door already had. Two things keep it a choice rather than a trap: a range says out loud that
it is **exclusive** (no value, or a hidden value, is out), and a member can **hide their own community
attractiveness number** — the server honours it everywhere (`attractiveness_shown_medians`), so the standard is the
searcher's and the number is the rated member's to show. Do not add an approval step, a queue or a "pending
review" in front of a thing a member can simply set for themselves. The hard lines that remain are about harm,
not preference: 18+ for anything that rates or sells looks, self-only photos, nothing stored, never weight or body fat.

## A take can be posted and heard, and FeelZ says what, why and how

`PostTake.jsx` (the "Post it — score & feedback" door on every take row, hidden in the standalone shells) posts a take
through `/api/<key>/take/<id>/post/`: the member ticks the score, the coach's feedback and the recording, and the
server builds the post from what it stored. **A take is only playable by link if it was kept** — scored takes are not
stored unless "Keep this take" was ticked — and the control says so before it is pressed rather than letting a post
promise audio that is not there. Free, and counted against the day's submissions, with the real numbers shown.

Each row also shows **HookZ 🪝 and FeelZ 💗** as labelled ratings with the coach's reason, the emotion heard, and whether
each is inside the overall or beside it (`extras`, `extras_note`). **A low FeelZ comes with specific tips** (`FeelTips.jsx`:
delivery, phrasing, dynamics, pacing, intention, mic & gear, room — each as what / why / how, a gear tip pointing at the
priced gear advice) and **mix suggestions** when the vocal is hard to make out because of the mix. All of it is the
server's: a high FeelZ carries no tips, and nothing is invented to fill the space.

## A shared rating carries every metric the coach gave

The public card (`ScoreCard.jsx`, `/s/<token>`), a post's coach read (`CoachReadCard.jsx`), the card picture and the share
sentence all show **HookZ 🪝 and FeelZ 💗** beside the score — each with its reason, the emotion heard, whether it counts in the
score above, and (for a low FeelZ) the coach's **what / why / how** and the mix suggestions (`FeelTips.jsx`, shared with the take
rows). `extras` / `mix_tips` come from the server already cleaned; the screen filters nothing and invents nothing, and a metric the
coach did not give is absent, never a 0. `shareText({extras})` adds "(HookZ 8 · FeelZ 6)" to the sentence only when they exist.
The picture carries the numbers and the emotion only — the fixes stay on the page, because a card is a result and a fix is for the
person who made it.

## Mix ConnectZ: DynamicZ, a loudness you set, and delivery as WAV or MP3

The eMastered comparison, done: Mix ConnectZ already had reference matching (Inspiration), level-matched A/B,
styles, intensity, width and EQ trims. What it lacked is in now, all on the member's device and free at every tier.

- **DynamicZ** is the section for how hits and loud moments behave. **Punch** (`applyPunch`, −50..+50%) is a
  transient shaper: a 1 ms and a 25 ms envelope differ only while a hit starts, so only the attack moves; under 1 dB
  apart is a sustained note breathing and is ignored (without that deadband a 200 Hz tone moved 1.7 dB).
  **Multiband** splits at 120 Hz and 4 kHz with LR4 crossovers and compresses each band on its own; the low band gets
  the upper split's phase turn too, so at rest the bands sum flat (a test holds five frequencies within 0.6 dB). Every
  move still states its `why`, and the result lists the most each band took off.
- **Custom loudness** (`target: "custom"`, −20..−7 LUFS) beside the presets, with the "services turn this down" line
  when it is louder than −14.
- **Export** (`export.js`): WAV or MP3, at the mix's own rate or converted to 44.1 / 48 kHz. Converting
  (`resample.js`, Kaiser-windowed sinc, ~90 dB stopband) re-measures the true peak afterwards and trims any excess,
  and says so. MP3 is LAME via `@breezystack/lamejs` (LGPL-3.0), loaded unmodified as its own chunk on first use,
  never bundled into app code; `public/licenses/lamejs.txt` carries the licence and the screen links it. Workers build
  as ES modules (`worker: { format: "es" }` in every vite config) because the worker imports it dynamically.
- **Revise**: a saved master's settings go back on the controls (`reviseFrom`). The server keeps `lufs`, `punch`,
  `multiband`, `format`, `kbps` and `exportRate` for that (`mixz.clean_settings`); the Inspiration track itself is never
  kept, and the screen says to add it again.
- **The WAV ladder** (Corey's call): StatZ exports 24-bit WAV, Premium 16-bit, Free MP3. It is `wav_bits` on
  `catalog.MASTERING`, served in `allowed` / `ladder`; the screen clamps what it exports (`fmt`, `depth`) to it and
  locks the rest with the tier that has it. No ladder (a failed fetch) offers MP3 only, never a guess upward.
- Album mastering is done — see "Album mastering" below.

## The weight box opens on the last weight entered

All three BodieZ weight boxes (a planned lift in the live logger, "add an unplanned exercise",
and "log a past session") start on the weight the member last entered for THAT lift done THAT
way — `lastWeight.js`, in this order: the latest set of it in the session being logged, else the
last set of the last finished session (`/exercises/<id>/history/`), else the routine's target,
else blank. It is a default, not a suggestion: every figure is a row they logged or a target they
set, and a lift with no history opens empty (the substance rule — nothing invented). The box
says where the number came from ("last set" / "last time" / "target").

- **Side is part of the match.** A one-arm set never fills the two-arm box.
- **The latest set decides, even with no weight** — a bodyweight set after a loaded one stays
  bodyweight rather than silently logging the loaded number again.
- **No effect, no stale copy.** The value is derived each render; a typed number is keyed to
  (lift, side, sets logged), so logging a set hands the box back to the auto-fill. A unit flip
  re-expresses it for the same reason. This replaced a `useEffect` that only re-expressed the plan.
- **A routine target now loses to what the member actually lifted.** Reversible in `lastWeightKg`
  by swapping the order of the first and last fallbacks.

## The rest timer counts DOWN, and the beep has to be unlocked before it is needed

`RestTimer` shows the time LEFT (`1:12 left of 1:30`), then `rest over` / `over by 0:08`; the bar
still fills. It used to count up toward a target, which left the member subtracting.

The beep was silent on most phones and nothing said so: it made its `AudioContext` at the moment rest
ended, with no tap behind it, and browsers start such a context suspended. `restBeep.js` makes and
resumes one context on the member's own taps while the timer is on screen (`primeRestBeep`), plays
three ramped beeps into it (one blip is lost under music), and has a **Test beep** pill so the volume
can be checked before the first set rather than discovered after. It is a different file from
`sound.js` on purpose — that one is decoration and starts off; this is the timer's one job.

- **It beeps only when rest ends while the member is here** (`shouldBeep`, 15 s of grace). A page loaded
  long after the last set is a finished rest, not one that just ended, and a beep on every reload is how
  a feature gets muted. The set is still marked alerted, so it cannot fire later.
- **Every set is a rest, the first half of a superset included (Corey's call).** Logging any set starts the full rest and it beeps at
  0:00. A pair only adds a hint above the clock ("Superset — rest now, then Fly is next"). This replaces the earlier rule that held the
  rest until the second lift and gave the gap its own short beep; both are gone (`SUPERSET_GAP_SECONDS`, the gap card, the gap beep).
- **The beep is booked on the audio clock when the set is logged** (`scheduleBeep`), not fired from the one-second UI tick, which a
  locked phone or a hidden tab throttles — a rest could end in silence. Where sound is still locked it cannot be booked and the tick
  beeps as before (`booked` stops the two doubling up). **The rest counts from when Log was pressed on this device**: a set's
  `created_at` is the server's clock, so `logSet` measures the gap (`clockSkew`) as the answer arrives and `sinceLogged` applies it;
  without it a phone a minute behind never started the rest and one ahead showed it over with the beep judged stale. A full reload
  has no measurement and trusts the two clocks, as before. Not checked on a real phone.
- **A locked phone still pauses the page** and no audio unlocks that; the screen-on and notification
  options beside the timer are the answer, and the copy there says so.

- **Cross-browser, as far as a web page can go.** The unlock listens on `pointerup`, `touchend`, `click`
  and `keydown` (`UNLOCK_EVENTS`) — activation differs by browser (Chrome counts a touch on release, Safari
  wants touchend/click), and the first one accepted wins. iOS also needs a silent buffer played inside the
  gesture and treats `interrupted` like `suspended`; both are handled. Checked in headless Chromium with
  touch emulation and `--autoplay-policy=document-user-activation-required`: locked until a tap, ready
  after. **Not checked on a real phone, Safari or Firefox** (no device here) — iOS's silent-mode switch
  mutes Web Audio and nothing in a page can override it.
- **The screen says what state the sound is in** ("Sound on" / "Sound is off until you tap once" / "This
  browser can't play the beep") instead of failing quietly, and a hidden tab's title becomes "Rest over —
  go" until it is shown again. Vibration is Android/Firefox only; iPhones get neither buzz nor, in a
  locked state, the beep.

## A finished session says it ended, how much was lifted, and what changed

`SessionSummary` leads with **✓ Session ended**, scrolls itself into view (ending happens at the bottom
of a long screen and the card is at the top, so "did that work?" was the next thought) and announces
itself (`role="status"`). Under the totals it states the change since last time, from the server's `vs_last`:
`▲ +100 kg (+25%) vs last Push day (date)`, then what that session was, any lifts not repeated, and per
exercise a `top ▲ +5 kg` or `volume …`. `sessionChange.js` only words and orients what the server computed.

- **It says what it compared against** (`againstWhat`): last Push day when it was a routine, "your last
  session" when it was not — never an implied like-for-like it did not have.
- **A drop is not coloured as a failure** and carries "a lighter session isn't a worse one". Only records get
  the 🏆, with their own count ("3 new records").
- No earlier session reads "First session logged — this is your starting mark", not a 0% or a blank.
- The share/post text carries the same change line.

## Inspiration can use a post, a FileZ file or a famous example

`Inspiration.jsx` has two `Source` controls: **File**, **A post** (searchable; "My posts" / "Everyone's" —
the reference defaults to everyone's, the take to yours) and **My files** (FileZ audio/video). A post
is sent by id (`take_post_id` / `reference_post_id`), never by address, and what is pickable is only a
filter for the picker (`inspirationSources.js`: has a recording, not known gone); whether the member may
use it is the server's answer, shown unreworded.

- **The ⚡ price is beside the button before it is pressed** ("−N ⚡ for using a post", once however many
  sides are posts) with the server's `post_note`; files and FileZ cost none. The result names what was
  compared ("Compared "My verse" against "Famous" by @artist") and what it cost.
- The same post on both sides is caught before the press. A failed fetch of the lists leaves only the file
  door, and says nothing.
- Not offered: a journal entry (the server accepts it as a take; it was left off the picker).

## The home screen's parents

"Around the coach" now starts with the ToolZ and IntelligenceZ PARENTS (`FOCUS_PARENTS`, the same category
cards "More apps" draws, lifted to the front — one tap opens everything under them) and SkillZ ends the coach
grid (`FOCUS_COACH_PARENTS`). There is **no `skillz` tab**: SkillZ exists only as a category, so its tile opens
that category. Lilith joined BodieZ in the list (Corey uses it).

FileZ's tile showed a music note and the raw key `filez`: it had art in App.jsx's registry and no entry in
ToolZMenu's own `ICON_KEY` / `EMOJI` / `FOCUS_LABEL`. `focus.test.mjs` now fails when any focus tile lacks all three.

### Inspiration: paste a link, and be told before pressing whether it can be heard

Each side has **A link** beside File / A post / From my apps ("My files" is FileZ, which is where Mix,
Instrumental and Video ConnectZ put what they make). As the link is typed the control says what will happen,
using the server's own sentences (`link_sources`, `link_note`) and a host-only guess (`linkProvider`, the same
labelling-only rule as `widgetz.js`): YouTube → "works, reads the first 4:00 or from ?t=", **Spotify / SoundCloud →
the server's reason (a player, never the audio), and Use stays disabled**. The server still decides on press.
A link costs no ⚡; the result names it ("a YouTube video from 1:15").

## SessionZ: see and fix every past log

BodieZ has a **SessionZ** tab (after Today) listing every finished session, not the newest few: `SessionZView`, fed by
`sessions/log/` (the server pages, searches, bounds by date, totals and flags; `sessionLog.js` builds the query and keeps
the list straight). RoutineZ's "Logged workouts" list moved here — one list, and RoutineZ keeps a door to it. A session
finished on Today still jumps to SessionZ's editor via "Edit this workout" (fetched by id if it is not on the page).

- **Each row** is date, routine, length (blank, never 0:00, when it was typed in afterwards), sets, reps and weight lifted,
  and its lifts. **Edit** opens the same `PastWorkout` editor, inline under the row; **Details** opens the session summary
  with the change vs last time and records; **Routine**, **Write about it** and delete are the ones RoutineZ had.
- **"Only ones that need a look"** is the server's `check`: an empty session, or one left open for hours, each with its
  reason in amber. A drop in weight is never flagged — only facts about the row are.
- **One debounced request per pause** for every filter (search, from, to), and a ticket so a slow old answer cannot
  overwrite a newer one. A reload after an edit re-asks for as many rows as the member had paged to (up to the server's 100)
  instead of throwing them back to the top.
- Driven in a real browser against the local stack (62 sessions): paging 25 → 50, search, the filter finding exactly the
  two broken sessions, an edit moving a row's total by the expected amount, and a delete dropping the count and the flagged
  list. The skill's chromium path was stale (`chrome-linux64` now, not `chrome-linux`).

## Starting from SessionZ, saving a custom session, and fitting a routine to your equipment

**SessionZ opens with "Start a session".** A session already open shows "Continue it" (the server allows one at a
time). Otherwise: **Start a custom session** (an ad-hoc one — log lift by lift on Today) or a routine from the list
(title, how many lifts, and the equipment they use), each with **Start** and **Fit to equipment**. The same fit is on
every RoutineZ card.

- **Save to RoutineZ when a custom session ends.** The ended-session card (and a past session's Details) offers it for a
  session with sets and no routine behind it: a name box, "Save to RoutineZ", then "Open RoutineZ". It is the server's
  `routine_from_session` — one row per lift, sets = how many were done, target = the TOP set, never an average — and the
  workout stays as logged. Free.
- **The equipment fit is the Planner's, not the AI's** (`equipmentFit.js`, `EquipmentFit.jsx`): free, no 🏷️, and nothing is
  saved until a button is pressed. The member picks equipment (any of several; none means "any" and nothing changes). Each
  lift that needs other gear gets same-muscle candidates that use only what was picked, ranked by how much of the
  movement's NAME they share once the gear words are dropped ("Bench Press" → "Dumbbell Bench Press" before "Dumbbell Fly"),
  then by the library's curated order. Every swap shows its reason and a dropdown to change it, keep the lift or remove it.
  "Just show me everything I can do with…" lists the equipment's lifts by muscle. Then **Edit this routine** (in place) or
  **Save as a new routine** (the original is kept).
- **A swap clears the weight.** 60 kg on a barbell is not 60 kg in a dumbbell; sets, reps and order are kept and the logger
  fills in the member's own last weight for the NEW lift. A lift with no same-muscle option in that equipment is said to be
  kept and is never replaced with an invention; removing it is the member's call. A lift already in the routine is not offered
  twice, and candidates come from `pickable`, so a movement setting that rules a lift out still does.
- Superset pairs survive a swap (the label stays on the row); removing half a pair drops the label (`normalize`).
- Driven in a real browser (barbell routine → Dumbbell → edited; custom session → logged → ended → saved → in RoutineZ) and the
  saved rows read back from the database. Verified there that weights cleared and the top set became the target.

## The Plan rating on routine cards: a coach-made routine is built to its checks, and an edit says why the score moved

Every routine card shows **Plan N/10** (`PlanRating.jsx`, drawn with `RatingRow`) beside the Thorough line, with "What the Plan
checks" (each check ✓/✗/– and the lift that decided it) and the server's caveat that it is NOT Thorough. Corey asked for a flat 10 on
anything the coach makes or edits; that would be a number nothing measured, so what the Planner makes is **built to the checks**
(which is why it reads 10) and an edit shows the move. The backend CLAUDE.md has the reasoning and the five checks.

- **"Let the Planner fix this"** appears when a fixable check fails (order, reps, sets — `planRating.js` `FIXABLE`). It asks
  `routines/plan/` with `polish: true` and SHOWS the proposal first: "Plan 4 → 10 if the Planner fixes it", each change in plain words
  ("Moved Barbell Row from 2 to 1 — big lifts first."), and "Still yours to fix" for access and repeats. Nothing saves until Apply.
- **Fit to equipment previews the Plan** under the swaps ("Plan stays 10 — 4 of 4 checks after the swaps", or "7.5 → 10" with which check moved
  and which lift moved it) and saves the Planner's list, so what was previewed is what is saved. A failed preview says so and saves only the swaps.
- The client decides nothing: scores, checks, wording of reasons and the fix are the server's. `planRating.js` only words them.
- Fixed with it: the Thorough line on routine cards had always read "not rated yet" (the board feeding the cards never carried it).
- Driven in a real browser: a routine failing three checks reads 4/10 with each reason, the fix previews 4 → 10 and applies to 10/10, a trained
  routine shows Thorough and Plan side by side, and Fit to equipment shows the Plan before saving.

### "Improve this routine": the ended-session card lands on the routine's coach controls

When a session started from a routine ends, the card (Today, and a past session's Details in SessionZ) says where that routine stands BEFORE
anything is pressed — "Push day — Plan 4/10 — 3 checks the Planner can fix." (`improveCta`, from the board's `plan`) — with the price beside
the button ("Free · you see every change before anything is saved"). **Improve this routine** jumps to RoutineZ and LANDS on that routine's card
(`jumpToImprove` → `focusRoutine`: filter cleared, card scrolled into view and marked for a few seconds), with its Plan checks already open and,
when the Planner can fix something, its proposal already on screen (`PlanRating autoOpen`). Arriving saves nothing; Apply does.
- A routine already at 10 (or with only member-owned checks failing) reads **Open this routine**, not "Improve": a button that promises to
  improve and has nothing to do is the dead-end this repo keeps relearning. A routine deleted since offers no CTA at all.
- A custom session saved to RoutineZ from the same card lands on the NEW routine ("Open it in RoutineZ").
- `autoOpen` is read once at mount, so `landed` is initialised from the focus rather than set in an effect after the cards first render.

## Supersets while logging, a report at the end, and pairing as an option

- **Link any two lifts, in a session as in a routine.** The past-workout editor (SessionZ → Edit) and the live logger both have **Superset with…** on every lift
  (`SupersetPick`): any other lift of the workout, planned or added on the day. A live pair is saved on the session as it is made (optimistic; a refusal puts the
  old pairs back and says why) and is drawn as the same Superset block a routine's pair is — the rest clock says which lift is next — even when the two lifts were not
  neighbours (`applySessionPairs`; a pair already side by side is grouped in place so dragging never flips it). Saving the session to RoutineZ carries the pairs.
- **The ended-session card**: "✓ Session ended" → totals → the **report** ("Done 38% of the plan — 3 of 8 sets · 1 of 2 lifts", rest against the goal's target, "last
  time 50% (+25 points)", and "this routine was edited since last time" when it was) → vs last time → records → the **coach block**: Improve / Open this routine,
  **Update the routine from this session** (what it does is said before it is pressed; the answer says how the Plan moved), Save to RoutineZ for a custom session, and
  the AI coach's read — all above the exercise list, not at the foot of the card. The report says it is effort, not a rating.
- **Supersets are an OPTION where routines are made and improved** (`PairMode`, modes read from `bodiez/pair/`, never retyped): one shared control above the Planner's
  builders, in the Plan's "Add supersets with the Planner" and its proposal, and in Fit to equipment. Without StatZ (or the free hour) it says so, offers the sample and
  names the free way ("link two lifts by hand"); the routine is still built.
- Driven in a real browser as a StatZ member: a live pair of non-adjacent lifts, the report, saving to RoutineZ (read back: Bench + Curl adjacent as group A, the Row single),
  updating a routine (skipped lift kept), re-pairing in the SessionZ editor, and the Planner's push + pull preview and Apply.

## Thorough 💯: the mark beside a name, and the group at the top of GroupZ

`ThoroughMark.jsx` renders the server's mark (💯 Thorough 6, 🥈 Decent 7, 🥇 Legendary 8, 🌟 Supreme 9, 💎 Perfect 10 — Corey's
placeholder emoji) beside the author on a PostZ card, the starter and each participant of a CollabZ deal, and a VenueZ host;
the member card already shows it as a worn badge. Its tooltip says what it is (how completely they train, not strength, pays
nothing) and a tap lands on the group. `ThoroughGroup.jsx` is the first section of GroupZ (`data-tour="thorough"`): posts on
top, then members by rung, and the member's own rating, rung and next rung. Both decide nothing; a hidden badge has no mark.

## InventoryZ: rate a member's gear and clothes, piece by piece and in total

`components/InventoryZ.jsx` (🎒 placeholder icon) sits in ProfileZ under the portfolio and in the member profile modal. The
pieces are the existing `inventory` profile field — edited in profile fields (`data-tour="profile-fields"`), which gained
👕 Clothes and a 📷 photo per piece. This component only shows them with their ratings: 1-10 buttons for other members, the
+N ⚡ rater reward stated before the press, each piece's median and count, and a Total that stays "not rated yet" until the
server's minimum. It decides nothing; `RATING_NOTE` (taste, not a measure of you) is shown as served. A failed fetch renders
nothing — the pieces still show in the profile fields.

## BadgeZ on the page: title, how it's earned, what it does — and a tap shows who else wears it

Corey: a badge shows its effect without a click, and tapping it shows the others with the same badge. `BadgeWearList`
(member profile, public profile and now your own ProfileZ) renders every worn badge as title, description, **Earned:**
and **Does:**; the BadgeZ catalogue labels the same and marks a penalty so "Not yours yet" never reads as one to chase.
Any medal opens `BadgeHolders.jsx` (who wears it, from `/badgez/holders/`), except on the logged-out public profile
(`holders={false}`). Badge art: `tools/make-neon-badges.mjs` draws a neon hexagon around Corey's emoji
(`public/icons/badge_<key>-neon.svg`, registered in App.jsx); his `badgez.<name>.jpg`, once committed and the manifest
rebuilt, replaces it (`build-icon-manifest.mjs` KEYS). Edit a medal in the generator, never the SVG.

## SuperfanZ 🫶 on the profile, and their comments first

`components/SuperfanZ.jsx` sits in ProfileZ and the member profile: the artist's top three with what earned it (plays,
ratings, comments, shares — a count of acts, never a rating of a person), the rule, and on somebody else's profile where
you stand and how many points to go. Comments from an artist's superfans arrive first (the server orders them) and carry
🫶 beside the name in PostZ. Whether you appear on lists is the "On artists' SuperfanZ 🫶 lists" row in VisibilitieZ.
Decides nothing; a failed fetch renders nothing.

## VocalZ: Mix ConnectZ raises a vocal that sits too low

A finished stereo mix cannot be un-mixed on the device (no stem separation), so the master offers two honest moves, both
in `src/mastering/master.js`, both stated on screen as what they are:

- **Vocal lift, Auto by default.** The lead vocal almost always sits dead centre, so the lift raises the MID channel with a
  wide bell at 2 kHz (about 900 Hz–4.5 kHz) and leaves the sides alone (`applyVocalLift`). **Auto** measures the centre
  spectrum across 1–4 kHz (`VOCAL_BANDS`) against the same target the EQ uses — the mix's own trend, or the Inspiration
  track — AFTER the EQ's own moves, so the two never boost one dip twice; past `VOCAL_AUTO_MIN` (1 dB) it lifts
  `VOCAL_AUTO_SHARE` (75%) of the gap up to `VOCAL_AUTO_MAX` (+4 dB). Every master states what Auto measured, including
  when it left the centre alone. Limit, said on screen: it measures the centre, not the voice, so a beat that fills the
  same range reads as full. Manual: 0 to +6 dB.
- **The vocal as its own file** — the real fix for members who recorded over a beat. `mixVocal` lays it on the beat at
  `vocalLevel` (±12 dB), resampled to the beat's rate, as long as the longer of the two, BEFORE the chain — a mix, then
  the master. It never leaves the device and a saved master remembers only that one was used.
- `src/mastering/vocal.test.mjs` pins the centre moving by what was asked, the sides and the low end staying put, Auto
  lifting a scooped centre and leaving a full one alone, and Auto measuring after the EQ. Driven in a browser on a track
  scooped 10 dB at 2 kHz: the EQ took part, Auto measured −2.6 dB left and lifted +2 dB.

## VideoZ: a multitrack editor on the member's device (Sony Vegas, the parts that matter)

`src/apps/VideoZ.jsx` is wiring and words; `src/videoedit/project.js` is the model and every edit
(pure, tested), `look.js` the filters and framing, `render.js` the engine, `lipsync.js` the voice.

- **Tracks top to bottom; an upper video track plays OVER the lower ones** (picture-in-picture is a
  smaller clip on an upper track, a title sits on the top one). Clips go anywhere; two that OVERLAP on
  one track crossfade (the incoming rises over a solid outgoing, sound fades both ways). Mute and
  solo are per kind, so soloing an audio track never blacks out the picture.
- **Preview and export are one loop** (`createEngine().play`, recorder on or off) on the AudioContext
  clock, so what was approved is what is written. Export is a canvas recording, so it runs at playback
  speed and a hidden tab stutters — both said beside the button, and a hidden stretch is reported after.
  MP4 where the browser records it, WebM otherwise, named before the press.
- **Free, and said so up front**: nothing leaves the device until Save to FileZ, which states the MB it
  uses. Library imports (FileZ, finished Video ConnectZ renders) are fetched into the tab, because a
  canvas that draws a cross-origin file cannot be recorded.
- **Lip-sync is StatZ (or the sample)**: a photo's mouth, boxed by the member, opens with the voice's
  loudness and widens/rounds with its tone, following everything audible or one named clip. It follows
  the SOUND, not the words, and `lipsync.NOTE` says that on the control. Real AI lip-matching would
  need a provider and a price — not built.
- Video ConnectZ points at VideoZ for editing what exists, and a finished render's Edit door hands the
  file over (`handOff("videoz", …)`).
- **Driven in a browser** with generated clips (see the commit). Not checked on a phone or in Safari.

## InVenTorieZ: what a member's gear and wardrobe are worth, and how it rates

`components/InventoryZ.jsx` (Corey's name and art, `public/icons/inventoriez.jpg`; the key and API stay
`inventoryz`). The pieces are still the `inventory` profile field. Each piece's WORTH is an exact price or
a 1-10 $ level (1 the member's least expensive thing, 10 the most); `inventoriez.js` words it and never
turns a level into dollars, so the total adds prices and counts levels beside them. Who sees the worth is
the VisibilitieZ "What my InVenTorieZ is worth" field (members by default; the server strips it, never this
screen). Members rate pieces as before; the owner can also run an **AI rating** from the photos — piece by
piece and the kit together — with the price on the button, nothing charged when no photo is read, and each
reading hidden until they press Show. A piece with no photo is never AI-rated.

## Video ConnectZ Direct: each shot planned to the song (StatZ)

`components/ShotDirector.jsx` sits inside "Music video with your track" (`StitchedMusicVideo`). The coach LISTENS to the
member's own track and, for each shot's slot of it, says what it hears and offers three shots tied to the lyric, the mood or
the beat, each with why — `/api/economy/videoz/develop/`. **Direct** is the feature's name (Corey renamed it from Develop; the
endpoint and keys keep `develop` so nothing stored moves). Two ways to pick: **I pick** (`develop`) and **The coach picks**
(`direct`), the coach's own pick for every shot, marked "🎬 Coach's pick" with its reason. One paid plan serves both; picks land in the
ordinary shot fields and stay editable, and the render is the stitch's, priced per shot as before.

- The slot times are the server's (the stitch's own clock: track start + 8 s per shot), never the model's.
- StatZ or the daily sample (`statz_trial` feature `video_develop`); locked shows the server's sentence and `StatzSample`.
  Writing shots by hand is open to everyone.
- Price beside the button before it is pressed, "not charged if it fails"; `unplannable` (silence, not music) says so free.
- The privacy policy names it: the track, lyrics and mood go to Google for the plan, and the plan is not stored.

## Radar read: coaching somebody else's post

A post that is not yours offers "📡 Radar read in X" (the server's `radar` door; `PostZ` carries `radar` in the
handoff). BossTake says so before the press ("the coach's read of their work, for you … not counted as your take,
earns no XP, nothing written on their post"), the button reads **Get the Radar read**, and the result is headed
"📡 Radar read — what @them's track shows" with the reference-listen layout (no fixes, no share, no history).

## Coaches score reels: a YouTube link, or the reel's own file

BossTake has "Or paste your reel" under Attach (member recorder only; hidden in every standalone shell and on the trial).
`coachLinks.js` labels the host before the press, with the server's sentences (`links` from GET `/api/<key>/coach/`):
**YouTube videos and Shorts** are watched by the model at their address (`?t=` honoured, first 4 minutes) — **Score my
reel**, price beside it; **Instagram, Facebook, TikTok, Snapchat, Threads** cannot be fetched by anyone else, so the line
says to save your own reel from the app and attach the file, which the coach already watches. In My take a link is
declared yours like an attached file; somebody else's video goes through "Listen to someone else's track" (a reference
listen). A private or removed video answers "it has to be public", and is not charged.

## LookZMaxZ: a photo by its image address, and Look Inspiration for anybody's photo

`PhotoPick` in `LookmaxZ.jsx` takes a file OR a pasted image address. The server fetches only the social apps' own
IMAGE hosts (`imagelinks.py` — fbcdn, cdninstagram, twimg, tiktokcdn, sc-cdn, licdn, pinimg, googleusercontent),
https, no redirects, size-capped, kept nowhere. A post or profile PAGE link (`instagram.com/p/…`) is said BEFORE the press
(`page_hosts`, served) with how to copy the image address instead. The reading stays **self-only** — Corey asked for others'
photos too, and scoring a stranger's face is the harm line the feature was built on, so it is not built. **Look Inspiration**
(`/lookmaxz/inspire/`) is the answer for anybody's photo: it describes the cut, facial hair, brows and styling and how to get
them — no number, nothing about the person, no names — priced like a reading, not charged when there is no look to describe.

## Inspiration on every maker: one picker, the server's rule

`components/InspirationRef.jsx` is the one "start from a sound or a picture" control, on Sentence ConnectZ (the kinds in
`reference.writer_kinds` — every kind but a legal draft), Instrumental, Video ConnectZ, the stitched music video (one file for
the Direct plan and every shot) and MangaZ's script. The ceiling, the accepted types and the sentence beside it ("feel only,
never kept, same price") are `/api/economy/priorities/` → `reference`; a failed fetch renders nothing and the maker still works.
The file rides inside the one request as a data URL and nothing keeps it. A video render reads it into words server-side
first (Veo would use a picture as the first frame and copy it). Image ConnectZ, the coaches and LookZMaxZ have their own.

### Inspiration rates and compares both takes (Corey's ask)

The result leads with **two RatingRows** — your take and the reference, each with the coach's one-sentence reason — then
every dimension as `you N · ref N` with who leads by how much, and one line from the server's `compare` ("You lead in 2
of 5 · the widest gap is Breath"). Both are on one scale so they compare; the subtraction is the server's. Nothing here is
saved as the member's score, and the screen says so.

### Inspiration: better / worse, drills, and the lyric rewrite priced on its door

Under the two ratings, `BetterWorse` lists "Where yours is better" and "Where the reference is ahead" from the
server's `compare.better` / `worse`, each with the coach's reason. **Drills to sound more like the reference** show
name, the dimension trained, minutes and steps (free; the next take's score is the measure). The Sentence ConnectZ
button reads the server's `lyrics_door` — label, what it carries, and the writer's price beside it before it is
pressed ("when you press Write"); an older server without it falls back to the old hand-off. Trial: no door.

### Inspiration: which track is which is never left to guess

`TRACK` in `Inspiration.jsx` is one name, letter and colour per side: 🎤 Your track (A, cyan) and ✨ Inspiration (B,
pink). It is used on the pickers, the two track cards, the ratings, the per-dimension rows and the better/worse lists,
and the trial reads it too. Each track card shows what it was and the server's `heard` sentence ("The coach heard: …")
under a line asking the member to check the two are the right way round. The letters match the ones the model is sent.

### Inspiration: every lyric factor scored for both tracks, and a writer per factor

`LyricFactors` sits above the lyric direction: one row per factor (rhyme, punchlines, story, imagery, freshness,
HookZ, FeelZ), "you N · inspiration N" with the gap ("inspiration +3") and the coach's reason. **Improve yours —
open Sentence ConnectZ** hands off that factor's own fixer with the scores and reason already in the brief, and the
writer's price sits beside it. Rows, doors and the note are all the server's (`lyric_scores`, `lyric_doors`,
`lyric_compare_note`), and nothing renders without them. Trial: rows, no door.

### Inspiration: delivery, factor by factor

`FactorTable` draws both families with one component, delivery first and then lyrics. Delivery rows (SingZ and RapZ) add
the coach's `how` in green, and their door is free to open: a new take in the coach's recorder, or breath training for
projection. A door with no `cost` shows its note, never a price.

### Inspiration: mix diagnosis first, and the door arrives with the song loaded

"Mix diagnosis, factor by factor" is the first `FactorTable`: seven mix factors for both tracks, with the server's
`how`. Its door, **Fix it in Mix ConnectZ**, lands on the control (`mixz-vocalz`, `mixz-dynamicz`, `mixz-settings`)
and hands over the member's own track (`mixCarry`: a local file as a blob address, a post or FileZ upload by its
address, a link not at all), so the song is already open. Reverb opens Arsenal. Clean signal has no door.

### Fix my lyrics: pick the factors, keep the song

Inspiration's lyric table has a checkbox per factor, pre-ticked by the server where the inspiration leads (`revise_door`),
and one **🩹 Fix my lyrics — only what I pick (N)** button with the writer's price beside it. It hands Sentence ConnectZ
`kind: "revise"` with only the ticked factors and their notes. There, `FixPicker` shows the same factors (the server's
list, with what each means) above the lyrics box, and Write stays disabled with none picked. The result leads with
`RevisionChanges`: "Kept N of M of your lines word for word", each change as before (struck) → after with its factor
and why, and the server's note. The draft is the whole fixed song, and its royalty line reads "% of the song is the
writer's fixes", worked out by the server.

### Mix my song like the inspiration: both tracks arrive in Mix ConnectZ

Above the mix table, **🎚️ Mix my song like the inspiration** (free, on device) and every mix factor's door hand Mix
ConnectZ the member's track AND the inspiration (`mixBoth` → `{url, title, reference: {url, title}}`; a link side
has no audio, so only the track goes, as the server's note says). Mix ConnectZ's hand-off now loads the reference
exactly as if it had been picked there (Match reference becomes the target), each half reporting its own failure,
and the Fine-tune section (`data-tour="mixz-match"`) opens itself once a reference is loaded.

### Inspiration: writing, factor by factor

A "Writing, factor by factor" `FactorTable` sits between delivery and lyrics: how each track is written (riff, chord
choices, signature beat, cadence switches, melody…), worded by the server per coach, with the coach's `how` and a free
door to a new take. Rows, wording and doors are the server's (`writing_scores`, `writing_doors`, `writing_compare_note`).

## LookZMaxZ invites: she gets her own reading and chooses to show it

Corey asked to score a woman who asked whether she was a 10/10. Scoring a photo somebody else uploads stays out (the app
cannot tell whether she agreed), so it works the other way round. `InviteRate` (in LookZMaxZ) copies `/rate/<handle>`;
`RateInvite.jsx` is that public page — the server's rule, an explicit `?ref=` credit, and `landing.js` so a visitor who
signs up or signs in lands on `/lookmaxz?for=<handle>` (RequireAuth drops the address otherwise). After her own reading,
`ShareReading` sends the SERVER-SIGNED `share.reading` with `@who` pre-filled from `for`; `SharesPanel` shows "Shared with
you", `?look=<token>`, and her own shares with "Take it down". The share carries numbers and words, never the photo, and
leaves out Body and the opt-in sectors. The header and the privacy policy say a score is kept only if she shares it.

### Asking someone to approve a reading of them, and posting results

`AskForReading` (LookmaxZ.jsx) sends `/lookmaxz/ask/` a member's handle and a photo of them. The person in the photo sees
it in the same screen ("See the photo" first — Approve stays disabled until they have), ticks "this is a photo of me", and
approves or declines; nothing is read before that, the requester pays only for a reading that came back (price on the
button), and the photo is deleted whatever happens. Approval becomes THEIR share to the requester. `PostIt` on a reading
you own posts it to PostZ (Everyone / Members / Only me, `data-nomemo` because it is a privacy choice) — the post text is
built by the server from the stored snapshot. Only the person in a reading can post it.

### Every AI coach result can show what it read — LookZMaxZ included, no exception (Corey's rule)

The material behind a result can be shown, by the person it belongs to, when they choose. Coach takes: Keep this take.
LookZMaxZ: **Keep my photo** (opt-in per reading, `keep_note` served) keeps the photo as one of their uploads; the result
shows the photo that was read either way; **Show my photo** on a share and **with my photo** on Post my results show it to
others. An approval request has **Show the photo with the reading**, which keeps it as HER upload. Inspiration's result
shows both sides it compared (`SideMedia`: a file plays from the device, a link opens where it lives).

## Your apps lead; everything else stays one search away (Corey: few apps per member, kept easy to reach)

`yourApps.js` ranks a member's own apps — pins first, then apps opened at least `OWN_MIN_OPENS` (2) times, by frecency:
opens halved every `HALF_LIFE_DAYS` (14) since the last open (`mcz_app_last`, written by `usePickConnectZ` beside the
existing count). On device only, never sent. The home screen (`ToolZMenu`) leads with **Your apps**; once a member has
`OWN_MIN_APPS` (3) of their own, the coach grid and "Around the coach" fold behind **All coaches & tools**, so other apps
stop getting in the way. A new member, with no history, still sees the coaches first. The dock's AI picks use the same
frecency, so the two agree. Nothing is hidden from search or routing, and a pin always wins. `yourApps.test.mjs` pins it.
Not checked in a browser yet.

### A new member's first apps are the ones they told us about, and joining lands them back where they came in

`yourApps.js` **seeds** (`mcz_app_seed`, `addSeeds`, at most `SEED_MAX` 6) fill "Your apps" and the dock's starters until real
use takes over: the coach a visitor tried (`TrialTake`), the role picked in OnboardZ's "I'm here for…" (`IntentPicker`: the scored
take first, then the role's other doors), and LookZMaxZ for somebody who came through an invite. Seeds are never counted as use
(`hasOwnApps` ignores them), so the coach grid still shows until a member has three apps of their own. A visitor who joins from a
trial door lands back on that coach (`setLanding` → `RootRoute`'s `LandOnce`, which clears the slot as it is used — before this
only LookZMaxZ cleared it, so a slot could keep redirecting home for its full 30 minutes), and the habit onboarding asks about
the coach they came through instead of always SingZ.

## The trial shows what an account adds, and a second take shows the number move

Under a trial score, `TrialToUpgradePrompt` puts three things. First, the change since this browser's first take (`previous`, from the server). Second, the free take still left (`takes_left`), with **Take it again**, which remounts BossTake through a `key`, so the recorder is fresh. Third, Free / Premium / StatZ side by side. Every number and feature in that comparison comes from `/api/economy/tiers/`: `daily_prompts`, storage, `wav_bits`, `profile_links`, the ⚡ ratio, `statz_features` and `statz_sample`. A failed fetch shows no ladder.

The old card made three claims that were not true, and all three are gone:
- "2x faster Energy". At the rate a new member is on, it is 3x.
- "AI vocal coach feedback" listed as a Premium perk. Every tier has it.
- "Advanced analytics". It was never built.

Value shown to a visitor is only what the server actually gates. Somebody who joins on a false claim stops believing the true ones.

## SessionZ is a list of finished workouts first (Jefit-simple)

The top is one compact start bar: **Start a custom session**, then a routine select with **Start** and **Fit to equipment**. It used to be a tall card per routine, which pushed the history off the first screen. A routine with no lifts has Start disabled and says why.

Each finished session is one row:
- **Left:** the date.
- **Middle:** title, time, sets and reps, and the lifts.
- **Right:** the weight lifted, large.
- **Score line:** "Done N% of the plan" (the server's `done_pct`; absent for a custom session, never 0) and "Routine Thorough N/10" drawn with `RatingNumber`, labelled as the routine's rating now.
- **Buttons:** **Begin**, **Edit**, **More**. Details, Save as routine, Write about it, the AI read and Delete live under More.

**Begin** runs the session's routine again. A custom session has no routine, so its button reads **Save & begin** and says beside it that it keeps the workout as a routine first. A button must never save something it does not say it saves.

Filters: search stays visible; the date range and "needs a look" sit behind "Filter by date".

**Adding a lift is by muscle AND equipment everywhere.** `ExercisePicker` now has equipment toggles (the shared `EquipmentPicker`, none = any) beside the muscle select. Because Today's "add an exercise", the past-workout editor and the swap control all use that picker, they gained it at once. The routine designer already had both filters.

## The live logger says WHICH lift, and a wrong set is undone on the spot

A member logged sets against the wrong exercise: every planned lift is its own card with its own Log button, and nothing said which one a tap would log. Three changes, all in `LoggerRow`:
- **The button names the lift:** "Log set for Dumbbell Fly". The lift you are on carries a green ring and "next".
- **What was logged is said back:** "✓ Logged Dumbbell Fly — 12 @ 20 lb", with **Wrong lift? Undo** beside it. Undo calls the server's single-set delete, so nothing stays half-removed.
- **Every logged set chip has an ✕** (with a confirm that names the lift and the set), for a slip noticed later in the same session.

A past session is still edited from SessionZ → Edit; the point is that the common slip no longer needs it.

## FileZ: a lost file is drawn as lost, never as a corrupt player

`FileZ.jsx` used to render a player for every row, so recordings the server had lost sat at
0:00 / 0:00 and read as corrupt. The server now marks them (`missing`, set only by something that went and
looked) and the row says so: "no longer on the server… it isn't corrupt — the recording was lost",
with **Upload it again** (lands on the PostZ composer) and no Post/Doors/avatar buttons, because a door
to a file that is not there is a dead end. **Check my files** (free, stated on the button) asks
`/api/economy/uploads/check/`, which looks in storage and says what it found and that nothing was
deleted (`fileStatus.js`, tested). A player `onError` only suggests the check — "it would not play" is not
"it is not there" — and never marks anything itself.

## One bar of five on everything anybody makes: Karma · Rate · Comment · Share · Open in…

`components/SocialBar.jsx` is the one bar, in that order, wherever UGC is shown (takes, battles, playlists
today). It used to carry only vote, rate and comment; Share lived in `ShareSheet` (PostZ only) and the doors in
`Doors` (FileZ and the coaches), so a battle or a playlist had no way to be linked or opened elsewhere. Each
control states what it costs or earns BESIDE it before it is pressed (`socialBar.js`): Rate shows the +⚡ a first
rating pays, Comment shows free-and-how-many-left or −⚡, Share and Open are free. The address to share and the
apps an item opens in are the server's (`share`, `opens` on `/economy/social/`), never typed here, and a
switched-off control says why on itself (`whyOff`) instead of sitting dead. Share records nothing and pays
nothing for these kinds; the +5 ⚡ for sharing somebody's post is still PostZ's own.

**Not yet on the bar:** PostZ keeps its own richer row (priced doors from `crosspost.destinations_for`), and
collab deals, lessons, venues, FileZ files, inventory pieces, Sentence pieces, instrumentals, mixes and videos have
no registered kind, so no bar. Adding one is a `ITEM_KINDS` entry plus a `SHARE_PATHS` entry on the backend.

### Karma has a mood beside the vote

The Karma control is ▲ ▼ (the vote) plus a **React** picker of moods: ❤️ Love, 😂 Funny, 😲 Shocked, 🤔 Curious,
😢 Sad, 😡 Hate. The list, the counts and your own come from the server (`moods` on `/economy/social/`, set by
`POST social/mood/`) and `socialBar.js` only joins them; nothing retypes an emoji. Only moods somebody chose are
drawn in the row, the picker shows all. One mood each, press yours again to clear. It is free, **pays nothing and
never changes a rating** — the picker says so. "Like" is not a mood: it is the ▲.

## DawZ: one DAW engine, a workflow per DAW, and Arsenal ⚔️ is the first one built

Corey named six DAWs (Azrael ☠️ Reaper, Trump Toupee 🤵🏼‍♂️ Bitwig, Intuition 💭 Logic, FormulaWon 🚦
GarageBand, Studio Dragon 🐉 Studio One, Arsenal ⚔️ Pro Tools) beside the two already in the catalogue
(Fruity Möbius, Witchcraft). They are **one engine with a workflow each, never eight codebases**:
`src/daw/` is the engine and a DAW app is a `workflow` object handed to `Workspace.jsx`
(`src/apps/Arsenal.jsx` is twenty lines). A session made in one opens in another.

- `session.js` — the model and every edit, pure and tested (`session.test.mjs`): tracks, **playlists**
  (takes per track; one plays), regions over sources, Slip / Grid / Shuffle, nudge, split, trim (never
  past the source), fades, and `recordInto` — a take recorded over existing audio cuts it on a **new
  playlist**, so the previous take is one switch away rather than gone. Time is seconds; bars|beats is a
  view over them.
- `plugins.js` — the built-in effects (EQ, compressor, delay with tempo sync, reverb, filter, gain): a
  pure spec (ranges, defaults, `cleanInsert`) and one Web Audio builder. The reverb room is made from a
  seeded noise so the preview and the bounce are the same room.
- `engine.js` — ONE graph builder for the speakers and the bounce (`buildGraph` on an AudioContext or an
  OfflineAudioContext), so what was approved by ear is what the WAV holds. Recording is captured INSIDE
  the AudioContext (AudioWorklet from a Blob URL, ScriptProcessor fallback), so every sample sits on the
  playback clock — a MediaRecorder starts whenever the browser gets to it and takes flam. The device's own
  delay (`outputLatency` + `baseLatency` + the mic track's `latency`) is taken off and the screen says by
  how much. The mic is never monitored through the page (it would feed back on a phone speaker).
- `store.js` — sessions and their audio in **IndexedDB on this device**; nothing reaches the server
  until Save to FileZ, and the screen says so first. Imports are kept as their original file, recordings
  as 24-bit WAV. Every call is guarded: a private window gets a sentence, not a broken DAW.
- **The bounce is free, 24-bit WAV, at every tier**: a mixdown made on the member's device costs us
  nothing. Mastering's WAV ladder (Mix ConnectZ) is untouched, and the bounce hands over to it
  ("Master it in Mix ConnectZ") once saved; Doors gives Post / Share / Coach it.
- **VST, said plainly** (`plugin_note`, served by `/api/economy/dawz/`): a VST is a native desktop
  program and no web page or the Android app can load one. Web Audio Modules exist, but third-party plugin
  code would run with the member's sign-in, so outside plugins wait for the Windows app. Not built.
- **What is built is the server's** (`BUILT` in `dawz.py`): DawZ shows "Open Arsenal" for a built DAW
  and a vote for the rest. A DAW joins `BUILT` when its workflow ships, never before.
- Driven in headless Chromium with a fake mic: import → play (counter moves) → arm a second track →
  record 2 s → drag the region 2 s in Slip → add an EQ in the Mix window → bounce (10.00 s, the beat's
  RMS exactly 0.4/√2, a silent tail) → reload restores both regions → 390 px wide with no sideways
  scroll. **Not checked on a real phone, in Safari or with a real interface's latency.**
- Not yet: MIDI and instruments, automation, a region on top silencing the one under it (overlapping
  regions on one track both play), and the other seven workflows.

## "Skills used on this" is the member's own learned skills, with proof beside each

`SkillsUsed.jsx` (PostZ, BattleZ, CollabZ, VenueZ "What you're bringing") lists only skills on the
member's profile, from `/api/economy/ratez/skills/`. Each row shows the median (`RatingNumber`, the
house rating drawing), how many ratings stand behind it, and links to the posts that gave it (new tab,
so a half-written post survives checking the evidence). Unrated reads "not rated yet", never 0. An empty
list offers a jump to PersonaZ rather than the whole catalogue. `skillsUsed.js` only words what the
server sent.

`source="catalogue"` keeps the old tree for the one place that is NOT naming the member's own skills:
a venue host's "What's on offer here" (what visitors should bring). Any new picker of the member's own
skills takes the default. A failed fetch says so with Try again; it never falls back to the catalogue.
The server does not yet reject a skill that isn't on the profile (see the backend CLAUDE.md).

## Skill dates: a full date, or just the year, for the start and for the stop

`SkillDateInput.jsx` is the one date input for a skill's START or STOP, used by PersonaZ (the start) and by
ProfileZ's stint editor (both). Members mostly know the year ("I started rapping at 16", "I stopped in
2013"), so "Just the year" is a first-class answer, not a guessed date: it commits only once it is four digits
inside 1900..this year (and, for a stop, not before the year it started), and is stored with a flag on the
stint. A year-only START is that year's 1 January (`precision: "year"`); a year-only STOP is that year's
1 JULY (`end_precision: "year"`) — a stop can fall anywhere in the year, so the middle is the unbiased point,
and 1 January would have dropped a start and stop in one year to zero days while 31 December would overstate
every stint. The server keeps each flag only on its own day. Wording then claims only what was given:
`skillDurationShown` / `experienceLine` say "about 13 years" or "less than a year" when ANY date on the skill
is year-only, never a month or a day, and ProfileZ's total reads "about N yrs". Switching back to "I know the
date" keeps the stored day as a plain date to adjust. Pure helpers (`parseYear`, `yearOnlyStart`,
`yearOnlyEnd`, `startIsYearOnly`, `endIsYearOnly`, `hasYearOnlyDates`) are in `personaSkills.js` and tested
in `skillStart.test.mjs`.

## What a month of FunnelZ taught: the trial's buttons were below the first screen, and the headline divided two different crowds

30 days read 397 landed, 156 opened a trial, 1 pressed anything, 0 scored. Four things came out of it.

- **On a phone, Upload a clip sat at 773px on a 664px screen.** A six-line intro, three rows of door pills, an example
  card and a beat picker came first. The trial now puts the three controls on the first screen (398px): the intro is two
  lines, the door pills are one sideways-scrolling row on a phone, and the example and the beat sit AFTER the controls.
  Measured in a phone-sized browser before and after. **Anything added above the trial's controls goes below them.**
- **`try_engage`** is one row the first time a real tap, scroll or key touches the trial (`isTrusted`, once per visit). A
  person who looked and left and a page load nobody was behind used to be the same row.
- **`shell` rides every funnel event** (`appShell()`: web, inapp, android, desktop). In an app's built-in browser the
  trial says so under the controls, with a copy-link, because recording and the file picker often fail there and the page
  cannot tell from inside. Not checked inside a real Instagram or TikTok browser.
- **`track()` sends nothing for a program that says it is one** (`navigator.webdriver`, or a crawler naming itself in
  its user agent). Each crawl has empty storage, so each was a new "person". Nothing is guessed: an unannounced bot is
  still counted, and `try_engage` is what separates it. **A browser test that needs funnel events must launch with
  `--disable-blink-features=AutomationControlled`.**
- **The headline rates are same-browser now** (server). "Landing -> trial 39.3%" divided phones that arrived on a trial
  link by desktops that landed. `direct_trial` is the group the landing rate cannot see. FunnelZ also has "Make a tagged
  link", which builds a `?src=` link by the server's slug rule.
- **One automatic resend on the trial** for a dropped connection (`network` only, never a timeout or a refusal, never
  offline). Cost: if the first send did arrive, it is a second model call and the visitor's second free take.
- Not explained: "Register screen opened" read 0 beside one signup refused and one account created. The call is in
  `Register.jsx` and the server stores it in a test; no cause found.

## ImageZ: a layered editor on the device, with three things laddered

`src/apps/ImageZ.jsx` is wiring and words; `src/imageedit/` is the model (`layers.js`), the drawing
(`render.js`), the pixel tools (`pixels.js`, `selection.js`) — all pure and tested except the renderer.
Everything runs on the member's device; nothing is uploaded until Save to FileZ.

- **Layers and fonts per picture are the tier's** (`imagez_layers`, `imagez_fonts` from `/limits/`:
  Free 3, Premium 6, StatZ unlimited — Corey's numbers). The model never caps anything, so `null`
  really is unlimited. StatZ can also type any font installed on their device.
- **The magic and background erasers are StatZ's** (or the daily sample, `imagez_erasers`). The plain
  eraser, masks and selections stay free, so nobody loses a way to cut something out.
- **Pen pressure is Premium's** (Corey left it to me). A pen works at every tier and its eraser end
  erases; Free draws at full size like a mouse. Premium because the pressure costs us nothing to
  serve, is a capability on top of one everybody has, and gives Premium a reason of its own in an app
  where StatZ already holds the erasers — and the people with a Wacom are the members most likely to pay.
- **Every list ladders by the same numbers (Corey's call):** filters, blend modes and adjustment
  presets give a tier the first `imagez_layers` entries (Free 3, Premium 6, StatZ all), so each list
  keeps its everyday entries first. The paint bucket and layer styles are Premium (Corey: bucket; mine:
  styles, as decoration). Fill inside a selection stays free. A style or blend already on a layer keeps
  showing after a lapse; only choosing it again locks.
- **AI background removal is StatZ-only** (Corey's call) and is not built: it needs a provider and a price.
- Driven in headless Chromium: text with a drop shadow, a brush stroke, moving a layer, grouping,
  a marquee, zoom and history, no console errors. Not checked with a real pen, on a phone or in Safari.

## VST3 in the Windows app: a native host beside the shell, and only our site may drive it

`desktop/vsthost/mcz_vsthost.cpp` is a small native program built on Steinberg's VST3 SDK (MIT licence,
3.8.1, pinned by commit in `windows-exe.yml`; its LICENSE ships as `LICENSE-VST3-SDK.txt`). The Electron
shell starts it (`desktop/vst.cjs`) and talks to it one line per command: scan, params, render, editor.
`desktop/preload.cjs` gives `window.mczVst` to musicconnectz.net and to nothing else — a plugin host is
native code on the member's PC. Every DAW has a **VST** tab (`src/daw/VstRack.jsx`): pick a track and an
installed VST3 effect, set it in the plugin's own window or its settings list, render the track through it;
the result is a new take, the original one switch away. Outside the app the tab says why and links the
installer. Plugins per track ladder 3 / 6 / unlimited.

- **A host must send the processor every parameter's current value at the start.** Steinberg's own AGain
  starts its gain at 0 and rendered silence until the host did. Found by measuring, not reading.
- **Tested for real:** `desktop/vsthost/test_host.py` renders a tone through AGain (default, and gain 0.25 →
  exactly a quarter) and reloads saved settings; it runs on Linux here and in CI on Windows before the
  installer is packaged, so a broken host fails the build. The page side was driven end to end against the
  same host. The plugin's own window (Win32) has only ever been compiled, never seen — check it on a PC.
- **Not yet:** VST instruments (need MIDI in), live playback through a plugin (needs the host to run audio in
  real time), VST2 (Steinberg no longer licenses it). Never use the VST logo without Steinberg's guidelines.

## TrackZ: Mix ConnectZ mixes several tracks before it masters them

`components/TrackMixer.jsx` (in Mix ConnectZ, `data-tour="mixz-tracks"`) takes the song as track 1 plus stems,
each with gain (−24..+12 dB), pan, mute and solo, heard live while the faders move. `src/mastering/multitrack.js`
is the engine: `mixTracks` sums them BEFORE the master, and the result lists every track's gain and pan.

- **The pan is the StereoPannerNode's own law** (`panStereo`), applied sample by sample to a stereo copy of every
  track, because the live preview IS a StereoPannerNode. What was set by ear is what gets mastered. A different pan
  law in the render would make the two disagree.
- **Suggest a balance is a starting point with its reasons on screen**, never a verdict. It measures each track's
  BS.1770 loudness, tonal centre and width and applies `ROLES` (level under the lead, centre or spread, each with its
  why). Bass, drums, the beat and the lead stay centred; backing vocals and instruments alternate sides, brightest
  widest. A track already wide in stereo is left centred. A silent one is left alone.
- **Check the stereo image** reports correlation, low-end correlation, width and which side the LOW END leans to.
  Correlation alone can't see a bass panned hard: it is "perfectly correlated" with the silence on the other side.
- **Tracks per mix are the tier's shared count** (`imagez_layers`: Free 3, Premium 6, StatZ unlimited, the song
  included). Mixing costs the platform nothing and is free at every tier; the tier says how many, never whether.
- One untouched song skips the mix (`needsMix`), so a plain master is byte-for-byte what it was.
- The A/B "original" is the mix before mastering (`premix`), not the song alone.
- **Fixed with it:** since Oct 29 every finished master crashed the screen (`fmt2 is not a function`). The export
  format was a second `const fmt` shadowing the number formatter. The format is `outFmt` now.

## Automation in every DAW, and stems out to Mix ConnectZ

`src/daw/automation.js` gives every DawZ workflow volume and pan automation at once (one engine, so the six DAWs
gain it evenly). A lane is points `{t, v}` plus Read on/off; while it reads and has points it IS the fader or pan
knob, and the static value is used only when it is off or empty — the Pro Tools / Logic / Reaper rule.

- **Drawn = heard = bounced.** The engine lays a lane as `linearRampToValueAtTime` steps (`schedule`) and the screen
  draws it with `valueAt`, which interpolates volume in linear GAIN, exactly as a GainNode ramps. The bounce is the
  same graph on an OfflineAudioContext. Measured: a fade drawn −60 dB at 1 s → −6 dB at 3 s bounced as silence
  before 1 s, quarter gain at 2 s and −6 dB after 3 s, to three decimals.
- **Draw it in Tracks** (`AutoLane.jsx`): a track's lane view is Clips, Volume or Pan. Tap adds a point and drags it
  straight away, drag moves one (it cannot pass a neighbour), double-tap removes one; Read and Clear sit in the header.
- **Write it in Mix** (latch): with ✍️ Write automation on, a fader or pan moved while playing is recorded at the
  playhead, that param follows the hand (not its lane) until Stop, and the pass replaces the lane under it
  (`writePass`, thinned to the points the line needs). Start and Stop both commit any pass, so a seek never loses one.
- **Automation is StatZ's** (Corey's call; `statz_trial` feature `daw_automation`, so the daily sample opens it too).
  Without it, choosing a Volume/Pan lane shows `StatzSample` and the Mix window's Write control is replaced by it. A
  lane drawn while it was allowed keeps playing and bouncing after a lapse; only drawing and writing lock.
- **Stems** (`sendStems`, beside Bounce): every audible track with clips is rendered solo, exactly as it sounds in the
  mix (effects, fader, pan, automation), so summed at 0 dB and centre the stems ARE the bounce. They hand over to Mix
  ConnectZ as blob addresses: the first becomes the song, the rest TrackZ tracks, up to the same tier count (said on
  the button before it is pressed). A tab that reloaded in between has lost the blobs, and Mix ConnectZ says to send again.
- Not yet: automating effect parameters, and touch mode (the hand lets go and the lane takes over mid-pass).

## ToneZ: a member's own tone presets, on every channel strip

Every DAW's Mix window strip has a **🎛️ Tone…** menu and **Save this tone** (`src/daw/TonePresets.jsx`). A preset is
the track's effect chain under a name ("My vocal"), saved to `/api/economy/tonez/`, so it is in every DAW on every
device. Applying one replaces the track's effects (Undo brings them back); saving under a name you already have
updates it.

- **How many is the tier's** (`tone_presets`: Free 3, Premium 6, StatZ 12), shown as "2 of 3 saved" beside
  the button before it is pressed, refused by the server with its own sentence past the ceiling. Nobody loses one
  when it moves: over the ceiling every preset stays usable, updatable and deletable; only a NEW one is refused.
- **Five voice starters are built in** (`STARTERS` in `tonePresets.js`: clean, rap upfront, warm R&B, radio/phone,
  ad-libs wide and far), free and not counted, each with what it does. They are made of the built-in effects only,
  and a test holds every value inside its effect's range.
- **The server keeps the SHAPE** (known effect, on/off, finite numbers under that effect's own names); the RANGES
  stay with the effects (`cleanInserts` clamps as a preset is applied), so there is one copy of each range.
- Free: nothing is rendered or charged. Not yet: sharing a preset with another member.

## Tracks per DAW session are the tier's (Corey: Free 3, Premium 6, StatZ unlimited)

`addTrack(s, name, cap)` is the one way a track is made, so the add button, the keyboard shortcut and every import
(files, the drummer, songwriter, rack and loop sends) all stop at the same count (`imagez_layers` from `/limits/`).
The Tracks header says "2 of 3". At the count, an import goes onto an empty track if there is one, else the last
track, and the screen says where it went. A session already over the count keeps every track. `MAX_TRACKS` (128)
is the engine's own bound, which is what StatZ's "unlimited" runs to.

## The DAWs are free; their features ladder (Corey's rule)

Every DAW opens at every tier; a tier buys how MUCH of a feature, never the DAW. Tracks per session, VST effects
per track and stems sent to Mix ConnectZ are Free 3 / Premium 6 / StatZ unlimited (one shared count, `imagez_layers`,
so a StatZ session never runs out of tracks); tone presets are Free 3 / Premium 6 / StatZ 12; automation is
StatZ's. Releases a month in DistributeZ are 3 / 6 / 12 (server `releasez.PER_MONTH`; `QuotaLine` names the next plan's count and says "as many as you like" only where `next_unlimited` is set). LabelGrid is the planned distributor API.

## Presets: each kind has its own 3 / 6 / 12 (Corey's rule)

`/api/economy/tonez/` keeps presets by KIND — `tone` and `fx` (a DAW track's effect chain, saved from the strip's
"Save as a preset" with a Track tone / Track FX choice) and `master` (Mix ConnectZ's settings, `MasterPresets.jsx`).
Each kind counts on its own against the tier's `tone_presets`, so saving FX never uses up room for tones; the save
panel says "1 of 3 saved — each kind has its own room". A preset keeps its kind (the server refuses a kind change, so
nobody dodges a ceiling by relabelling). A mastering preset keeps the SOUND, never the export choices.

## Automations are StatZ's, on every app (Corey's rule — as OCC suggestions are Premium's)

Anything that acts FOR the member is StatZ (or the daily sample): DAW automation, ImageZ Actions, OCC AutomationZ,
and BattleZ challenge auto-accept (`auto_accept_allowed`, read when a challenge arrives; a lapsed member's setting is
kept and rests, and they can still save their other filters). Lilith's auto-schedule and automation rules are
StatZ-only in the server's limits and are not on the screen at all until they are built.

## LilithAuto: the switch, and what she added

`components/LilithAuto.jsx` sits above "Lilith suggests": on StatZ, the 🤖 on/off switch, the server's sentence
(`auto.what`) and everything she added in the last 24 hours with its reason (`auto.added`, read from the rows so it
shows on any open — the board loads twice on mount and a one-request announcement was never seen). Below StatZ,
`StatzSample` and the server's `locked` sentence. A task she added carries "🤖 Lilith added this" on its row.

## AnimeZ and Anime ConnectZ: the studio and the AI, and lengths that are honest

Corey's art: `public/icons/designz.animez.jpg` (AnimeZ, under DesignZ beside MangaZ) and
`public/icons/intelligencez.animeconnectz.jpg` (Anime ConnectZ, under IntelligenceZ beside Video ConnectZ), mapped in
`tools/build-icon-manifest.mjs`.

- **Anime ConnectZ** (`apps/AnimeConnectZ.jsx`, `/api/economy/animez/`): PLAN then RENDER, each priced on its button.
  The writer turns the idea and the member's CharacterZ cast into shots (camera, setting, action, lines in each
  character's voice), all editable; then every shot renders as a Video ConnectZ clip of kind "anime" at the clip price,
  a few at a time, and the server joins them with the dialogue the model voiced. A failed shot is refunded and said.
- **Lengths carry DirectZ's names, honestly** (the server's `formats`): PromptZ 1 shot, ReelZ up to ~1 min, an EpisodeZ
  CHAPTER up to ~3 min, a MovieZ SCENE up to 8 min — one AI render is one ~8 s shot. Full episodes and films are made by
  joining pieces in AnimeZ; nothing claims a 30-minute render. Shots per piece are the tier's (`anime_shots`, 3 / 6 /
  unlimited), so a format below the tier's minimum is shown locked with the reason, never hidden.
- **AnimeZ** (`apps/AnimeZ.jsx`, `src/anime/scenes.js`): free, on the device (localStorage). A MangaZ page becomes one
  subtitled beat per line (VideoZ draws one caption per clip, 80 characters, so two lines are two beats on the same
  picture), alternating slow zooms, timed to be readable; Anime ConnectZ pieces join as scenes. "Make the episode in
  VideoZ" hands the scenes over with timing, move and subtitle (VideoZ's hand-off now carries `seconds`, `motion`,
  `text`), up to VideoZ's 80 clips, and VideoZ cuts and exports — one engine, so what is approved is the file.
- **Doors**: MangaZ → "Make it a motion comic in AnimeZ" and "Animate it with AI" (Anime ConnectZ with the page's idea
  and cast); Anime ConnectZ → "Open in AnimeZ" / "Edit in VideoZ" / Doors; Video ConnectZ gained an "Anime" kind.
- Driven in a browser: formats locked for a Free member with the reason; a MangaZ page to 3 beats in AnimeZ; VideoZ
  received them with the subtitle on the frame. **Not run against Veo** (no key here): the plan and render paths are
  pinned by tests with stubs, like the rest of Video ConnectZ.

## What each plan holds is the server's list (`LadderTable.jsx`)

MembershipZ draws `/api/economy/ladders/` (backend `ladders.py`): every gate, read off the constant that gates it,
grouped, searchable, the member's column marked, and each row opening the app it gates. It replaced the typed rows of
`TIER_MATRIX` that the server covers — that table still said DistributeZ was "1 / month" a day after it became
3 / 6 / 12. Two sold claims went with it: SingZ / RapZ's StatZ line promised "auto weekly plans, smart song
breakdown, fine-grain accuracy analytics" (never built), and SpecZ's StatZ line still sold the analytics catalogue the
backend removed because nothing produced it. **A benefit line is a claim about the code; check it like one.**

## Sonday boards and Lilith routines are 3 / 6 / 12

Sonday's `QuotaLine` reads the server's `per_tier`, `next_tier` and `next_per_tier` (never typed here) and tells a
member over the count that every board stays. Lilith already renders `limits.routines` and treats null as unlimited.

## TrackZ channel strips: EQ and a compressor on every track, and the preview IS the render

Every TrackZ track has an **EQ** button (`StripPanel` in `TrackMixer.jsx`): a high-pass (20–400 Hz, off by default), a
100 Hz low shelf, a sweepable mid bell (200 Hz–8 kHz) and an 8 kHz high shelf (±12 dB each), then a stereo-linked
compressor (threshold, ratio, make-up, and Fast / Medium / Slow with what each does). `src/mastering/strip.js` is the
whole thing, pure and tested (`strip.test.mjs`); `mixTracks` runs it before each track's gain and pan.

- **The live preview plays strip.js's own output** (worker op `strip`, 250 ms after the last move), not BiquadFilter /
  DynamicsCompressor nodes: the browser's compressor is its own algorithm, so a node-based preview would be a different
  sound from the mix. Until the render lands the previous sound keeps playing and the panel says "Updating what you hear".
  Only the current buffer per track is kept (a four-minute stereo buffer is ~85 MB). The cache key includes the audio
  itself, because the song keeps the id "song" when a new file replaces it.
- **The compressor says what it did**: "took off up to N dB", or "never reached the threshold — lower it", never silence.
- **Suggest a balance adds a low cut by role** (`HP_BY_ROLE`: lead 90, backing 150, instrument 100, other 80; bass, drums
  and a beat keep their lows), with the reason, and never lowers a cut the member already set higher.
- **Free on every plan**; the tier still sets only how many tracks. The strip is not saved with a master (tracks are not).
- Driven in a browser: beat + vocal, −6 dB at 1.3 kHz and a 3:1 compressor on the vocal (took off 10.7 dB), the suggestion's
  90 Hz cut, and the master's result naming every move.

## EQ bands are the tier numbers, in TrackZ and every DAW's EQ (Corey, Nov 2026)

`src/eqbands.js` is the one band model (low shelf / bell / high shelf, frequency, gain, width) and
`components/EqBands.jsx` the one editor, used by TrackZ's channel strip and the DAW EQ effect (`compact` in a Mix
window strip, which widens while its EQ is open). How many is `eq_bands` from /limits/ — Free 3, Premium 6, StatZ
12 (the engine's bound is `MAX_BANDS`, 32) — applied where a band is ADDED: the button says "(N left)", and at the count it locks
with the next plan's number. An EQ over the count keeps playing every band and can still change or remove them.
Every EQ starts as three bands (lows, one bell, highs), so Free has a whole EQ. TrackZ's low cut is a filter and
never counts. A strip or DAW EQ saved before bands opens as the three bands it was (`legacyBands`, `legacyEqBands`),
the voice starters are three bands each, and a saved tone keeps all its bands (server `tonez.clean_bands`).
Driven in a browser: Free locked at 3 of 3 and freed a slot on remove; Premium reached 6 in TrackZ and in Arsenal's EQ;
the master's result named the band moved.

## Album mastering and saved channel strips: Mix ConnectZ against eMastered

**Album mastering** (`components/AlbumMaster.jsx`, `data-tour="mixz-album"`; the work is `src/mastering/album.js`, tested):
several songs to ONE loudness and ONE tone, with the settings above. Every song is measured; the album's tone is the mean of
their band SHAPES (each level-matched over 100 Hz–8 kHz first, so a loud song does not outvote a quiet one), or the
Inspiration track's when the member ticks that; it goes to each master as the reference, so the EQ moves through the
master's own reference matching rather than a second EQ. Every song gets the same loudness plus its own trim (0 to −6 dB,
"sits 3 dB under the rest"). The result says, from the mastered audio, each song's LUFS and peak, how far its tone sits from
the album's before → after, and how far apart the loudness ended with the trims taken back out.

- **How many songs is the plan's** (`album_songs` from /limits/: Free 8, Premium 11, StatZ unlimited, to `MAX_ALBUM` 40),
  applied where a song is added. Mastering one song at a time stays every plan's. Free, on the device.
- **One song in memory at a time.** Each is decoded to measure and dropped, decoded again to master, and only the finished
  file (a Blob) is kept. A twelve-song album must not hold twelve songs of float audio.
- **Files follow the plan's WAV ladder**, picked in the album's own row (the single master's export controls live in its
  result). Download one, download all (numbered `01-…`), or Save to Your masters (uploads + `/mixz/`, storage stated).
- With no single song loaded the settings panel is hidden, so the album says it uses the defaults and names them.
- Driven in a browser: two songs, one trimmed −3 dB, mastered to −14 / −17 LUFS, both moved toward the album's tone, a file
  downloaded. Not checked on a phone or with a real album's worth of songs.

**Saved channel strips** (`StripPresets` in `TrackMixer.jsx`): every TrackZ EQ panel has "Use a saved strip…" and "Save this
strip" — kind `strip` on `/api/economy/tonez/`, its own 3 / 6 / 12 room beside tones, FX and masters. Applying one
replaces the track's low cut, EQ bands and compressor (`cleanStrip` clamps it). Driven in a browser: saved, reset, applied.

## Mix ConnectZ AI mastering, songs per album +5, Premium voices, and lip-sync doors (Corey, Nov 2026)

- **`components/MixAI.jsx`** (top of the settings panel, `data-tour="mixz-ai"`): "Let the AI listen and set it" makes a
  90-second MP3 from the MIDDLE of the song on the device (`run("export")`), posts it to `/api/economy/mixz/ai/`, and puts
  the answer on the controls through `applyPreset` with the genre, what it heard and every move with its reason. The price
  (daily prompt or −🏷️, plus the ⚡) is beside the button and "not charged if it can't hear it". The **genre presets** under
  it are free and come from the same GET. An intensity the plan lacks is said ("the master uses Medium"), never silently
  swapped. Nothing is mastered until Master it. Driven in a browser: Drill preset → multiband on with its reason.
- **Songs per album** are the server's `album_songs`, now Free 8, Premium 11, StatZ unlimited (Corey: the tier numbers + 5).
- **VoiceZ**: Premium can write in its own voices (6), StatZ 12; the copy reads the server's `premium_voices` /
  `statz_voices`, and `voices: null` prints "unlimited".
- **Lip-sync from Image ConnectZ and Video ConnectZ**: "👄 Lip-sync it to your track" on any picture of you (likeness
  kinds) and "👄 Lip-sync this face to your track" on a picked FaceZ photo hand the picture to VideoZ with `lip: true`;
  VideoZ adds it with lip-sync on (mouth box at `DEFAULT_BOX`, following everything audible) and says what to do next, or
  that it is StatZ's / the sample's. It follows the SOUND, not the words — there is no AI lip-matching provider, and the
  doors say so. A rendered video is not re-lip-synced; the photo is.

## VoiceZ shows what the four letters do

The voice form lists, under the PersonalitieZ toggles, what each picked letter makes the voice do (`letter_styles` from
`/api/economy/voicez/`, never typed here). Lilith and Leemy are built-in character voices served in `presets` and on
every surface's options; nothing about them is typed into this repo.

## A live BodieZ session stays on screen over other apps

`KeepOnScreen.jsx` (on Today's session card) → `sessionHold.js` / `useSessionHold.js` → `SessionBar.jsx` in the shell. It is
`recordingHold` for a workout: while a session the member chose to keep is running, the shell keeps BodieZ **mounted, hidden**
when another app is in front (so the rest clock and the beep keep running), and a sticky bar shows the rest left, the next lift
and how long the session has run, with **Back to BodieZ** and ✕ to stop keeping it.

- **The price is on the control before it is pressed**: "−1 of today's 3 · 2 left after this one · Costs no ⚡ 🍥 🏷️". The number
  (Free 3, Premium 6, StatZ 12 a day), the refusal sentence and the next plan's number are the server's
  (`/economy/bodiez/float/`); `floatPrice` only words them. A tier buys how OFTEN — a refused press leaves the session running
  and says nothing was charged. Turning it off and on again for the same session is free and not counted twice.
- **The timer publishes its own clock** (`setRest` from `RestTimer`), kept apart from the hold because the timer is a CHILD and
  its effect runs first. Where BodieZ is on a sub-tab with no timer the bar says only "Session running." — never an invented clock.
- **A reload keeps it**: Home reads `float/` once and, for a kept session, *seeds* the hold so BodieZ mounts hidden, loads and takes
  over. `useSessionHold` never clears a seed, and waits for `settled` before clearing anything — React's dev double-mount ran the
  cleanup straight after mount and wiped it (found by reloading in a real browser, not by reading).
- **Only inside a shell tab.** Minis, SplitZ panes and every standalone shell have no tab slot, so the control is not offered there.
- **Same again, from the bar.** The last set logged (`lastLogged`, by the server's clock, not list order) is repeated exactly
  — lift, reps, weight sent in kg as stored so no unit round trip moves it, and side — and the button NAMES it before it is
  pressed ("Same again: Bench Press · 10 × 60 kg · free"); logging pays and costs nothing. After it: "✓ Logged …" with
  **Wrong? Undo**, which is BodieZ's own single-set delete. The label wraps rather than truncates, because the weight is
  the part to check. Only the last set: a different lift still means going back to BodieZ.
- **The rest clock runs on every BodieZ sub-tab.** Today's logger stays MOUNTED, hidden, while a session is open
  (`hidden={tab !== "today"}`), so the one `RestTimer` keeps its beep and keeps publishing to the bar from SessionZ,
  RoutineZ or anywhere else. Not a second timer: two clocks would disagree. Anything typed into the logger survives too.
- Driven in a browser: press → leave to PostZ → bar with a counting-down rest → reload → bar returns → ✕ removes it; and
  BodieZ on SessionZ → PostZ → the rest counts → Same again (1 → 2 sets on the server) → Undo (2 → 1). The bar first
  shipped cut off at 390px (its buttons could not wrap) — the audit's own lesson; it fits at 320, 360 @125% and 390 now.
  Not checked on a phone. A locked phone still pauses the page; this does not change that.

## Nothing scrolls sideways on a phone — and when it does, check the browser's desktop switch first

A member sent BodieZ screenshots cut off on the right, panned sideways. The width audit
(`.claude/skills/run/width-audit.mjs`, every tab at 320 / 360 / 412 / 740 / 768 / 1280, plus 125% and 150% text) found
that card fitting at every size. The screenshots showed the header's ‹ › arrows, which only render at 640px and up. Their
browser had laid the page out at desktop width ("Desktop version" in Samsung Internet, "Desktop site" in Chrome) and they
had zoomed in on a slice. An overflowing element never does that: it widens what scrolls but never flips a breakpoint
(measured). That switch ignores our viewport tag and no page can override it, so `DesktopSiteHint.jsx` notices it
(`screenFit.js`: a touch pointer, a phone-sized screen, a layout 1.5 screens wide; never the user agent, which desktop mode
replaces) and names the switch. It is shown on the main site and in every standalone shell, and stays closed once closed.

The audit did find real overflows on small phones and with large text, and they came from five shapes. The first four are
fixed globally in `index.css`; check for the fifth when adding a screen:

- **An `<input>` in a flex row** will not shrink below its built-in ~20 characters. `.neon-input` is `min-w-0 max-w-full`,
  and a STRETCHING one (`.neon-input.flex-1`) has a floor of `min(100%, 8rem)`, so a wrapping row wraps before squeezing it
  (with no floor, FaceZ's Name box went to three letters). The floor is not on every input: a min-width beats a box's own
  width, and putting it there forced RapZ's 5rem number field out to 8rem.
- **A grid with no base column size** (`grid gap-3 sm:grid-cols-2`, 99 of them) gets one `auto` column that grows to its
  widest item. `.grid` defaults to `minmax(0, 1fr)`; every `grid-cols-*` utility still wins, because utilities are emitted
  after components (checked in the built CSS).
- **A `<fieldset>`** defaults to `min-inline-size: min-content`. Reset to 0.
- **A one-word app title** at `text-3xl` beside a 64px icon (28 headers). Display headings get `overflow-wrap: anywhere`,
  which breaks the word only when it cannot fit, and lets the column shrink.
- **A row of buttons or pills without `flex-wrap`**, or a `flex-1` text column without `min-w-0`. These are per screen
  (ViewZ's tabs, VideoZ's export size, ChallengeZ's header, OnboardZ's steps, the PersonalitieZ toggles).

**The audit reaches past the first screen now.** `width-audit.mjs` opens every closed `<details>` and presses every
disclosure (`aria-expanded`), tab (`role="tab"`) and reveal-worded button ("More", "Show…", "What…", "Details"…), never
one whose words read like delete, send, pay, post, log, save or start, and undoes any tap that navigates; each line says
how many things it revealed. `width-flows.mjs` makes the screens only an action makes — BodieZ's routine "Session ended"
card and every sub-tab — and WRITES as `corey` locally to get there. A new screen that only appears after an action gets
a flow there.

`overflow-x: clip` on the page was considered and rejected. It would hide the overflow instead of fixing it, and a
button cut off at the edge is worse than one you can scroll to.

## The coach says which Claude answers, and the member picks it

`EnginePick.jsx`, beside every "Send it to the coach": "Answered by 🎹 Opus ▾". Gemini listens; Claude writes the answer, on the
member's own engine, capped by their plan (Free: Haiku or Sonnet; Premium: up to Opus; StatZ: up to Fable). The list, the
member's engine, the locked rows and their plans, and the sentence are the server's (`think` on GET `/api/<key>/coach/`).
Higher engines are shown locked with the plan that has them. A change saves the same choice the OCC picker uses
(`PATCH /api/economy/ai/models/`) and asks the coach again, so the price beside the button is the price of the engine shown:
the ⚡ (`<AiEnergy engine=…>`) and whether a free prompt covers it. **A free prompt left but the take not free means the
engine isn't covered (Fable)**: the price line says so and how to use a free one, and the out-of-takes upsell does not show.
Radar reads, reference listens, the trial and the standalone shells get no picker and are priced without an engine, because
no Claude pass runs for them. Driven in a browser at Free, Premium and StatZ (default engine, locked rows, switch re-prices).

## Chrome's translate rewrites our text, and React must survive it (`domGuard.js`)

A member reading the app in Portuguese got "Failed to execute 'insertBefore' on 'Node'" and Arsenal went down. Page
translators replace React's text nodes with `<font>` wrappers (React issue #11538). `guardDomForTranslators()` runs in
`main.jsx` before React and makes `insertBefore` / `removeChild` aim at the wrapper instead of throwing; normal calls are
untouched. Also: a one-word product name ending in a capital Z is never sent to our own translator (`uiLang.worth`) —
"STATZ" came back "ESTADO". The translator shows a status line when a screen is still half English.

## DAW: copies, clipping, ticking tracks, and the StatZ checks

- **Copies of one recording on several tracks sound like static** (they comb and cancel). `dupes.js` compares each
  track's loudness envelope; only a near-exact match at the same level counts, so different stems are never called
  copies. A banner offers Mute / Remove the copies (free). On StatZ, copies that arrive WITH an import are removed by
  themselves; the watch ends 1.5 s after the import so an Undo sticks.
- **Clipping is said while it plays**: the master's loudest peak since Play; over 0 dBFS a red line offers one free,
  undoable "turn every fader down N dB". There is no master limiter, on purpose (drawn = heard = bounced).
- **Ticking tracks is free; "Select all tracks" is StatZ** (SelectAllBar, Corey's select-all rule). Mute / unmute /
  solo / unsolo / remove apply to the ticked set; remove always leaves one track.
- **Import stems** lands each file on its own track at 0:00 with a guessed role. **Mix check** (headroom, frequency-clash
  EQ dips, ducking), **timing & polarity** and **gain staging from a prompt** are StatZ (or the sample), measured on the
  device; the prompt one sends numbers only. All three work on one of each recording (copies skipped). Every strip has
  a free Ø polarity button. A session can be copied in from another DAW (the original is untouched).

## The home screen and the first session

- `focus.js` `HOME_PARENTS` / `HOME_APPS` are Corey's set, always shown at the top whatever folds below. There is no
  StudioZ (Corey dropped it): DawZ is the DAW, and MangaZ, AnimeZ and DirectZ are in DesignZ. The grid uses
  `auto-fill` so one tile never stretches into a giant box, and Poppins, not Courier New.
- OnboardZ leads with ONE step, "Get your first score", on the coach they tried (else picked, else SingZ), then one
  next step at a time; profile fields come after posting and rating. The bonus needs a score, a post and 3 ratings and
  the server checks it (`onboard/complete/` GET has `progress`). FunnelZ shows "Joined → first scored take within 24h".
- Logged-out visitors get `/explore` (public posts) and a Join bar with one-tap OAuth on every public page; sign-up and
  log-in lead with OAuth.
- The trial recorder says why the mic did not open right under the button, and says when the browser is still
  deciding (Chrome's quiet permission prompt left the button looking dead), with Upload instead.

## The coach's two big controls, and skill experience in decimal years

`BossTake` leads with two equal tiles: a round **Record** button and **Upload a clip** (on the trial Upload goes
first, as before); camera and discard sit smaller beneath, and while recording it is one large red Stop with the
clock. Same handlers and `data-tour` anchors as before. Checked in a 390px browser: both tiles are on the first
screen.

A skill's experience is **years with one decimal** (`skillsUsed.decimalYears`, `personaSkills.skillYearsDecimal`):
`.5` is six months, so nobody does the sum. The line says when it STARTED (full date, or just the year when that
is all the member gave, then "about") — never months. Who rated a skill, and on which post, is StatZ's (or the
sample's): the server sends `raters` only then and `raters_locked` otherwise; the median and count stay everybody's.

## The Grok mockups: what was matched, and what was deliberately not

Matched app-wide through shared pieces: every rating row carries a progress bar under its number and stars
(`RatingRow`), the coach's headline score is a ring (`RatingRing`, same `ratingTone` colours, no ring fill for a
missing score), and `.re-card` is rounder. Big Record/Upload tiles: coach, composer recorder; larger primary
controls on tuner, DAW record, interest voice and calls.
NOT changed: the neon-tube button language, Corey's own icons, and the PickConnectZ dock / menu layout — the
mockups are flat purple and the app's identity is the neon art he drew. Matching the flat look everywhere would be
a redesign of every screen, which is his call.

## SplitZ sits side by side wherever each pane keeps its width (`splitLayout`)

The split was `lg:grid-cols-2` (1024px), so a tablet in portrait, a landscape phone and any 700-1000px window stacked
the two apps and left half the screen empty. `splitLayout({w,h})` in `useScreenShape.js` decides from the measured screen:
side by side once each pane keeps 340px (and the screen is at least 360px tall), else stacked. Each pane scrolls inside
itself (`paneMax`), so the app being worked in is never pushed a full screen away. Driven in a browser at 390x844 (stacked),
844x390 and 768x1024 (side by side), no sideways scroll at any. 1024 and 1280 were not driven: the day's free split opens
ran out on the test account.

## PaneZ, the tuner's verdict, ScaleZ, and the whole kit on one page

- **The split is called PaneZ everywhere a member reads it** (it was SplitZ on the pane header and the dock). Opens a day are the
  server's `split_opens` (Free 3, Premium 6, StatZ 12); mini panes are not counted. No time-of-day windows were added:
  a per-day count is the one number `/panez/` serves and a second rule would be a second place the limit lives.
- **TunerZ had the flat/sharp words backwards.** Cents are positive when the note is ABOVE the pitch, i.e. sharp, and the screen
  printed "cents flat" for them, so somebody following the arrow tuned the wrong way. `tuning.js` `tuneVerdict` is the one
  wording (positive = sharp, "bring it down"; negative = flat, "bring it up"; within 5 cents in tune), tested. The screen names the
  note being played above it.
- **ScaleZ lives in ChordZ** (`scales.js`, pure and tested): seven scales from the chord's own root, the notes as tappable chips
  (tap to hear, or play the whole scale rising), and the chords of the key for major and natural minor. Sine-wave audio on the
  same context as the chord player.
- **"Whole kit on one page"** (DAW header) fires `mcz-kit`: MetZ, TunerZ, ChordZ and Sentence ConnectZ open as mini panes beside
  the DAW; again closes them. Minis already existed (`MAX_MINIS` 4, zoomed to 0.72, free at every tier).

## Songs say their key — estimated, on the device, and it opens ChordZ

`songKey.js` reads a recording's key (Goertzel energy per pitch class over C2..B6, Krumhansl-Kessler major/minor
profiles in 12 rotations) with no upload and no charge; silence or no tonal content is `null`, never a guess, and every
answer names its relative key because relative keys share every note and are how it goes wrong. `components/KeyBadge.jsx`
sits under the audio in PostZ cards ("Find the key", on demand — a feed of forty cards must not decode forty songs),
the coach's take player and result (automatic), a DAW bounce (automatic) and Mix ConnectZ's masters. The label says
"estimated"; "Notes & chords in this key" hands the key to ChordZ, which shows it in letters at the very top with its
notes, and sets the root, scale and chord type to it. Tested on synthesised tunes (C major, A minor, D major) and
driven in a browser; **not tested on real mixes**, where drums and vocals blur the picture more than a test tone does.

**DAW tracks too.** Every track header with clips has a small 🎹 (`KeyChip`, in `KeyBadge.jsx`): it reads the key of that track
as the DAW renders it solo (`measureTrackAudio`, the same render Mix check and Autotune use, so other tracks never muddy it),
then shows "Am" / "C" and opens ChordZ on it. It resets when the track's clips change. Driven in a browser with an A-minor
tune imported into Arsenal: the chip read "🎹 Am", no console errors, header fits without crowding.

## A track keeps playing while somebody designs

PostZ audio plays in the app-wide `NowPlayingBar`, which already survived a tab change (verified: a track started on PostZ
kept advancing after the shell switched to ImageZ, no console errors). What it got wrong for DESIGN screens: the bar sat over
the bottom of the editor. Now `<main>` adds bottom room while a track plays (`pb-64`, `pb-52` compact), and the bar has a small
mode (⤡ / ⤢, kept on this device as `mcz_np_compact`): a round play/pause and the title, bottom-left, with the track
playing either way. Beside each other, PostZ and ImageZ also work in PaneZ. Video posts (`ListenedMedia`) are the element
in the card and still stop with it; only audio plays in the bar.

## SkillZ is the featured tile on the home screen; the coaches live inside it

SkillZ was one small tile among fifteen (and SingZ, RapZ, GuitarZ and DrumZ were repeated beside it), so Corey's art
read as buried. `FeaturedSkillZ` (`ToolZMenu.jsx`, `HOME_FEATURED` in `focus.js`) is now a wide tile above the grid with the art
large, a line on what it is and the coaches it holds. SingZ, RapZ, GuitarZ and DrumZ are no longer tiles on the home grid (Corey:
they belong in SkillZ); they are still in the SkillZ screen, still routed, and a coach opened often still lands in "Your apps".
The art itself was never lost: `skillz.png` is his image (committed at 480px by the size pass) and the `SkillZ.<coach>.png` files
are byte-for-byte the same art as the root coach icons. Driven in a 412px browser: icon left, title and coaches right.

## DesignZ is in SkillZ: designers put work up to be rated, and ImageZ's coach notes open there

`apps/DesignZ.jsx` (tab `designz`, listed in the SkillZ category under "Designers") is a gallery of design work from PostZ's own feed
(`/api/economy/postz/?sort=hot|new|top`; `designz.js` keeps a post that carries a picture or names a design skill and pads nothing in).
Under every design is the one `SocialBar` on `post:<id>` — Karma (vote + mood), Rate, Comment, Share, Open — the same item PostZ rates,
so a design has one number wherever it is seen. Posting is PostZ's composer (one tap, its price shown there). It decides nothing.

**ImageZ's coach notes open in DesignZ.** `ImageScore` (ImageZ's "Score it") scores the picture's CRAFT with why and how; after a score it
offers "Read the full coach notes in DesignZ · free" (`handOff("designz", …, {notes, image})`), and DesignZ shows them in full — the ring,
every dimension's why and how, Next — with doors back to ImageZ and on to PostZ. `notesFromHandoff` refuses a payload with a missing label
and only shows a data-URL picture. **It never rates anybody's looks**, which is Corey's repeated ask and stays refused (a number on a kid's
looks on a platform with strangers is harm; LookZMaxZ is verified adults, own photo); the notes panel says so. Driven in a 412px browser:
the tab loads, the handed-over notes render, no console errors, no sideways scroll. The gallery was empty in the local seed (no design
posts), so the SocialBar under a real design card was not seen.

**A looks-rating door, for verified adults only (`LooksDoor.jsx`).** AI feedback on a member's own looks (LookZMaxZ / AttractivenessZ) and
other members rating them (the attractiveness rating on a profile) already exist, 18+ verified and own photo only. Corey asked for it to be here
so nobody leaves for another app; the answer is a door, not a widening. `LooksDoor` sits under ImageZ's score and DesignZ's coach notes and renders
ONLY when `/economy/identity/` says `verified_18plus` — nothing at all for anyone else, because inviting a minor (or someone who may be one) to
have their face scored is the harm the feature is built around, and a locked door is still an invitation. Not widened to minors or to other
people's photos (Corey has asked more than once; refused each time for the same reason). Not driven in a browser: it needs a verified account.

## The ID check could say "still checking" for weeks, and a profile photo gets photo feedback with no overall

**ID verification (`Verify18Card`).** A member's check read "reading your ID" for weeks. Server cause (backend `identity.py`): `refresh` only re-asked
Stripe about checks younger than two days, so one that ended while no webhook listened stayed open for ever, and a "processing" row also made
`POST` answer "pending" instead of starting a new check. Screen cause: the button was disabled for ANY pending result. Now pending is three
states: **Stripe really is checking** (spinner, button waits), **`needs_you`** (started, not finished: amber, "Open the check again") and
**`stale`** (Stripe has had it for hours/days: says how long, "Start a new check"). Only the first holds the button, and only it keeps polling.
A check Stripe no longer knows is closed; a link unfinished after 48h is closed as abandoned. Any old check is re-read on the next visit, so
someone whose pass was never recorded gets it applied. Tested server-side (six cases); not driven against real Stripe.

**Profile photo, as a photograph.** ImageZ's "Check my profile photo" (`purpose: "profile"` on `/imagez/rate/`) scores framing, lighting,
background, sharpness and colour — what the maker can change in a minute — and judges NOTHING about the person (no face, body, age,
expression, looks). There is **no overall number** (one number beside a face reads as a score on the face), the caveat says so, and any age may
use it for that reason. The notes open in DesignZ like the craft score, without the ring and without `LooksDoor`. This is the safe version of
"feedback on my profile photo" for teens: it was offered in place of rating their looks, which stays refused.

## Steps from a phone and watch: StepZ's second card, and where it cannot work

`components/WatchSteps.jsx`, the top of BodieZ's StepZ tab. A web page and a Trusted Web Activity cannot read Health Connect, so
the card does only what a page can: it asks the server for a pairing code (`/api/economy/health/pair/`), shows it, and on
Android opens the native Link steps screen in the installed app with an `intent://` link (`healthSteps.js`; the BodieZ shell
opens the BodieZ package, everything else the main one). Anywhere but Android it says to use an Android phone rather than
offering a button that does nothing. The days, the note ("your device's count, pays nothing") and whether a phone is linked are the
server's; a failed fetch renders nothing.

- **Kept apart from the steps a member types.** A device's count and a typed one are different things; they are never summed.
- **Unlink says what it deletes on the button** (every day held here) and asks first; the phone's own Health Connect data is untouched.
- **Nothing is invented for a day with no record**, and the card never turns a step count into a score, level or reward.
- The privacy policy and `play/bodiez/data-safety.md` name step data and Health Connect. **Not done:** the Play Console Health Connect
  declaration, and none of the native side has been built or run (no Android SDK here) — build `assembleBodiezDebug` in CI and
  try it on a phone with Health Connect and a watch writing to it. Merge the backend first.
### DesignZ driven against real design posts

Two seeded image posts rendered in the gallery, each with the whole SocialBar on `post:<id>` (Karma, React, Rate with its
+1 ⚡ stated, Comment, Share, Open in…) and no console errors. One trap when seeding: a post's `visibility` is `"public"`;
the empty string is only the *score* visibility's public, and a post saved with `""` is silently absent from every feed.

## The Casino look: the lights without the odds

Sound already had the casino half (`PACKS.casino` and `PACKS.highroller` in `sound.js`) and rewards already had a chip and a burst
(`celebrate.js`, `CelebrationLayer.jsx`). What was missing was the screen and a bigger payoff, so `casinoLook.js` adds them: an opt-in
**Casino look** (SoundZ → Casino look, `html[data-casino]`, off by default, remembered on the device) that paints marquee bulbs round
`.re-card`, gold and ruby accents and a gold primary button, plus a **coin shower** on any `celebrate(..., { big: true })` gain (12 coins,
28 with the look on).

- **Paint, never odds.** The shower fires only from a celebration the SERVER confirmed, every amount is the server's, and there is no spin,
  no near-miss, no fake jackpot and no random draw (`coinSpec` is deterministic and a test fails if `Math.random` appears). A platform
  with 13-year-olds does not borrow a casino's mechanics, only its lighting.
- **Movement stops for `prefers-reduced-motion`**; the colours stay. Driven in a 412px browser: gold button, bulb ring on a card, 28 coins
  and a gold "+50 🍥 Level up!" chip, no console errors. Not checked on a real phone, and only `.re-card` and the primary button are restyled —
  other surfaces (the top status card, tab strips) keep the neon look, so "app-wide" is a start, not a full retheme.

### Reward reels: a neon slot-style reveal of a reward that is already decided

`reelReveal.js` + `components/RewardReels.jsx`, shown under a big gain's chip when the Casino look is on. Neon-tube reels (cyan frame, pink glow) spin
through the resource emoji and each digit and **land on exactly the amount the server paid** (`1,250` reads 🍥 1 , 2 5 0); commas and `$` do not spin. Each
strip is deterministic and its last symbol is the true one (`reelReveal.test.mjs`), the reels stop left to right, and `prefers-reduced-motion` shows the
landed number with no spin.

**What was deliberately NOT built** when "slot-style reward mechanics" was asked for: random prizes, a spin the member triggers, a stake, a second spin,
a near-miss, or any reward that depends on the animation. Variable payouts of 🍥 (a cent each) to a platform with 13-year-olds is gambling mechanics,
and Play treats simulated gambling in a family app as a policy problem. The reels *show* a result; they never *decide* one. A test fails if the reveal
gains a random source or a button. If randomized rewards are ever wanted, that is an owner and legal decision (adults verified, nothing purchasable, odds
published), not a styling one. The big-win layer now stays up 3.2 s so the last reel is seen landing.

## DAW: name and save a session, and key + BPM from the instrumental

Arsenal (every DAW, `Workspace.jsx`) kept sessions on the device as you worked but never said so, and an untouched "Untitled session" looked unsaved.
- **💾 Name & save** beside the session name (it reads **Save** once named): asks for a name when it is still "Untitled session", saves to the
  device at once (cancel changes nothing) and the line beside it says "Saved on this device · 9:47 PM". It is the device only; the tooltip says a copy
  of the sound is bounce → Save to FileZ.
- **🎹 Detect key & BPM** listens to the audio and sets the project key and tempo, and **says what it heard in a sentence** under the toolbar. Free, on the device.
  - **Key** listens to the *instrumental*: every track that is not a lead vocal, backing vocal or drums (`instrumentalKey.js`, roles from import or `guessRole`).
    Drums have no pitch and a lead vocal follows the tune rather than the harmony. It names the relative key too, because they share every note.
  - **Tempo** (`tempo.js`) listens to everything but the vocals, **drums included**, because they carry the pulse. It counts how often the loudness jumps repeat
    (60–180 BPM), names the half/double-time twin instead of hiding it ("if it feels twice as fast, 186 BPM"), and says when the pulse is weak.
  - **Honesty:** `null` and a sentence ("I couldn't find a clear key / a steady beat") rather than a number, for drums-only, a held pad, silence or free time.
    With no instrumental track it falls back to the whole mix and says so. A song that changes tempo will not read well.
  - Driven in a browser: an A-minor tune read A minor / 120; a 93 BPM drum beat moved the project from 120 to 93 and, correctly, reported no key.
    Unit tests cover 70–160 BPM, hats between the beats not doubling the tempo, and a steady tone or silence reading as nothing. **Not tested on real mixes**, where
    a swung or live-drummer track will be less exact than a click.

### A picked tone made the FX button vanish, and the FX panel now says "FX chains"

Picking a tone put its confirmation sentence under the compact Tone menu in the track header. That grew the block, and the FX button beside it (`items-center`)
was centred in the taller row and slid out of the track's visible height — so the only way into the FX panel was gone. Fixed in two places: the row is
`items-start` so FX stays level with the menu, and in the compact header the message is one trimmed line (`truncate`, full text in the tooltip) that clears itself
after 7 s. Driven in a browser: FX and the Tone menu stay at the same y before and after picking, and the message is gone after 7.5 s.
The FX panel's chain menu is now labelled **FX chains** ("🎛️ Pick an FX chain…", with a sentence saying it replaces the track's effects and Undo brings them back);
it lists all 130 chains (voice, guitar, bass, keys, drums, mix, StatZ and the member's own) and applying one fills the panel's effect list ("FX 2").

## Studio Dragon 🐉: one window, drag and drop, and a song map that moves the music

`src/apps/StudioDragon.jsx` is a workflow on the shared DAW engine, not a codebase: `oneWindow` puts the mixer under the arrangement
instead of behind a tab, `browser` shows `DragonBrowser.jsx`, `arranger` shows the section track. The three flags are the whole of
what makes it Studio Dragon; any other DAW can switch them on. It has no art of its own yet and wears the DawZ mark (`studiodragon.png`
is mapped to `dawz.png` in `App.jsx`) until Corey draws one.

- **The arranger is a map, and moving a section moves its music** (`arranger.js`, pure, 9 tests). Sections are named spans on the
  session; a gap between two belongs to the one before, so nothing is left behind. `arrange(session, plan)` lays the song out as a list
  of section ids: audio is split at the edges, markers and automation points go along, and **every take lane moves together** so takes
  stay lined up. A section id twice is a copy, left out is a cut. Fades stay at the true start and end of a take, not at the cuts.
  Audio before the first section stays; audio after the last follows the new end. "Remove label" and "Cut with its music" are different
  buttons and the cut says so (and confirms) because it deletes music.
- **A drop is only taken if it decodes to something the browser offers** (`dragPayload.js`): a known effect, a known loop, a tone by
  key, or a saved tone the member really has. Anything else, including text dragged from another page, is not a drop.
  Audio and video files from the desktop can be dropped on a track too; other files are counted and said.
- **Every drag also has a button** (the + beside each item) for a phone or a keyboard: HTML5 drag and drop does not work on touch.
- **Tiers stay where they were**: StatZ effects and loops past the plan's count show locked in the browser and refuse on a drop, with
  the same sentence the track menus use. Nothing here is charged; loops are made on the device.
- **Driven in a real browser** (Playwright): sections added and dragged into a new order, an effect dragged from the browser onto a
  track, a stray text drop ignored. **Not checked:** dropping a real audio file from the desktop (the file path is the same `bring()`
  the Import button uses), loops dropped on a lane at a time, touch, or Safari.

## Comping: the takes are never touched, and the comp remembers where every piece came from

Cycle and punch recording leave a take lane per pass; comping is how they become one finished take. `✂ Comp` on a track with more
than one take opens its takes as rows under it. Dragging across a take's row takes that stretch into the **comp**, one more lane
(`comp: true`) that is the one that plays. `comp.js` is pure and tested (9 tests); the screen only draws it.

- **The take lanes are never edited**, so any swipe can be redone from the originals, and "Use all" restarts the comp as a copy of
  one whole take. Clearing the comp takes the one lane away and leaves every take.
- **Every piece in the comp carries `from`** (the lane it came from), which is how each take row lights up green where it is being
  used (`compSpans`). `cleanSession` keeps both `comp` and `from`; a session saved and reopened still shows what came from where.
- **A join is a true crossfade** (`XFADE`, 20 ms): the incoming piece starts half a fade early and the outgoing one keeps playing half a
  fade late, so both sound while one rises and the other falls. The engine plays every region on its own with its own fades, so overlapping
  regions in the comp lane ARE the crossfade; no engine change. It replaced a fade-out then fade-in that dipped about 5 dB over the join
  (measured by bouncing two identical sine takes through the real engine: 0.1189 against a nominal 0.2099; with the crossfade every join
  reads 0.2099, level to four places). A piece only reaches as far past a cut as its own take has audio, and the very start of a take is
  never faded. Overlap in the comp lane is therefore normal and bounded by `XFADE`; `compSpans` reads overlapping same-lane pieces as one stretch.
- **A track holding the most lanes has no room for a comp** and the swipe is refused with a sentence, rather than overwriting a take.
- Swipes snap to the grid when Snap is on. Driven in a real browser: three takes, a swipe across take 2, the comp row reading
  take 1 | take 2 | take 1, the green markers, Clear. **Not checked:** by ear (the audio is assembled from the same regions the
  engine already plays), on a phone, or with a swipe that crosses a take's own fades.

## FX chains are searchable, and the ones that suit the track come first

The FX panel's chain picker was a 130-option dropdown. `FxChainBrowser.jsx` replaces it with a search box (every word must
match a chain's name, group or what it does) and a list that puts chains written for the track's role first (`chainSearch.js`:
role from import or `guessRole`, mapped to chain groups). The role only ORDERS; nothing is hidden. Applying replaces the track's
effects and says Undo brings them back; StatZ chains show 🔒 and refuse with the way to try them. The member's saved presets stay
in the `TonePicker` beneath, labelled "Your saved presets". "Do best ft" (a cut-off message) was read as "make FX chains easy to
find"; reversible by restoring the old picker in `EditWindow.jsx`.

## MixEZ: mix-engineer ear training, scored by measurement (first slice)

`src/apps/MixEZ.jsx` (DesignZ, `public/icons/studioz.mixez.jpg` is Corey's logo at 512px) with three drills (the third, **Balance the mix**, plays rendered drums and chords on separate gains and scores the dB gap between your chord level and the hidden target; within 1 dB is matched) — the first two on a rendered chord loop
through real peaking filters: **Find the frequency** (name the boosted band) and **Match the EQ** (five sliders against a hidden
curve; score = RMS dB between the two RBJ responses, under 1.5 dB is "matched"). `src/mixez.js` is pure and tested. Free, on the
device, no AI, nothing charged, and a wrong answer costs nothing. Progress is a practice count kept in localStorage, never a rating,
and the screen says "no certificates" because we cannot issue one. Not built: a course library, compression/level drills,
anything graded by opinion. Driven in headless Chromium (both drills, no console errors); not heard by ear or on a phone.

## Tapping a CoachZ best score opens the work and the coach's feedback

`CoachBest.jsx` (member profile modal and CreatorProfile) rows are buttons when given a `username`: a tap opens, under the
row, the take that scored highest (`/api/economy/coachbest/<user>/<app>/`) — the post it scored with its player and a link
to it, or the YouTube video, or "recorded in the coach and not posted" — and the coach's read drawn by `CoachReadCard`.
The server picks the take and decides what work this viewer may open; the screen picks nothing. Driven at 412px.

`chunkError.isChunkError` also recognises Vite's **"Unable to preload CSS for /assets/…"** — a phone showed it on the
error card instead of reloading, because only the JS forms of the stale-deploy error were listed (`chunkError.test.mjs`).

## A lift's target sets can change mid-session

Tap the "3/5 sets ✎" pill on a live lift: −/+ set today's target (1-20), "Make it 3/3" stops at what is done. Today only,
kept per session on the device (`mcz_bodiez_sets_<id>`, like the drag order). "Also save N sets to the routine · free"
PATCHes the routine. The screen says the end-of-session report counts against the ROUTINE (server `completion_pct`), so a
today-only change still reads as part of the plan undone — saving it is how the report agrees. Driven at 412px.

## Auto-trim: a lift you moved on from reads done — Free 3, Premium 6, StatZ 12 a day

`src/autoTrim.js` (pure, tested) decides WHEN: logging a set on one lift trims any lift left part-done to the sets done
(3/5 → 3/3) — never between superset partners (routine `group` or session pair), never over a target the member set by hand,
never a lift not started; a trimmed lift the member returns to grows with them. The server decides HOW MANY
(`/api/economy/bodiez/autotrim/`, the tier numbers): `logAndTrim` (in the log HANDLER, never an effect) posts the candidates and
applies only `granted` (`keepGranted`); a refusal shows the server's sentence and the lift reads as planned. `AutoTrimControl`
beside Rest alerts states "N of M left today" and the next plan's number before any set is logged, and renders nothing (and trims
nothing) if that number could not be read. On by default, switchable. Tapping a lift's sets by hand is free and uncounted. Today
only; the routine is untouched and the end-of-session report still counts its plan. Driven at 412px as Free: 4 part-done lifts →
3 trimmed, the 4th refused with the sentence.

## The tier numbers are four rungs: non-member 2, Free 3, Premium 6, StatZ 12 or unlimited (Corey, Nov 2026)

A logged-out visitor's rung (2) exists only where a visitor can do the thing: the free trial takes. Every other limit starts at Free 3,
then Premium 6, and StatZ 12 or unlimited, as the served count says, and the numbers come from the server (`/api/economy/tiers/`, `/limits/`, `/ladders/`), never typed
into a screen. Keep the rungs strictly increasing: the trial's "what an account adds" panel reads them from the server, and a non-member
number at or above Free's would make the signup a wall in front of nothing. The backend CLAUDE.md has the list of limits on 3 / 6 / None.

## The trial's way out of an app's built-in browser is a button on Android

FunnelZ, 30 days: 157 opened the trial, 5 touched it, and 128 of the opens were phones that arrived by a link
straight to the trial door. A link posted in Instagram or TikTok opens in that app's own browser, where recording
and the file picker often fail and the page cannot tell. The trial already said so (below the controls, per the
rule that nothing goes above them) but the only way out was "copy the link". On Android the notice now has
**Open in Chrome** (`openInBrowser.js`: an `intent://` address with the original https address as its fallback, so a
phone without Chrome lands where it was). iOS has no equivalent a page can rely on, so it keeps the sentence and the copy
button — a button that sometimes does nothing is worse than none. Not checked inside a real Instagram or TikTok browser.

## A track's pitch sits beside its volume, covers what is recorded later, and allows parts of a semitone

`daw/TrackPitch.jsx` is on EVERY track at every height, in the same row as the volume: 🎵 ▼ [number] ▲ and a step mode (Semitones, Major, Minor). It used to be a small "♮ 0" dropdown in the playlist row, which the compact heights hide, so a member who wanted to change a stem's key never saw it. It is only the control: the engine is the existing `transposeTrack` / `pitch.js` (key moved, tempo kept, made from the original each time, so 0 gives it back).

- **It is the TRACK's pitch, not a one-off.** The clips already on the track are shifted, and so is anything recorded or dropped on it afterwards (`keepPitch` in the Workspace, run after a take is kept and after an import lands). A voice track set once to +0.9 comes out shifted every take, with no stem-by-stem work. Setting it on an EMPTY track is allowed for exactly that reason. The unshifted recording is kept, so 0 gives it back.
- **Parts of a semitone are allowed** (0.9, to a hundredth). Arrows move 1; Shift+arrow moves 0.1. Scale modes only step whole notes, because a scale has no notes between its notes. `session.js` keeps a track's `semis` to a hundredth and inside ±12 through a reload; a track with none carries no key at all.
- **Major and Minor step from note to note of a scale built on the track's OWN key** (`pitchSteps.js`: 0, +2, +4, +5, +7, +9, +11, +12 / 0, +2, +3, +5, +7, +8, +10, +12). Nothing there knows the project key. A scale step that would pass the range stays put instead of clamping onto a note outside the scale.
- **Arrows and typing settle for 0.7 s and then ask for the final number once**, so going 0 → +5 is one pass over the audio, and the control disables while it runs so two renders can never overlap on a track. Clips already at the track's pitch are skipped, so a new take never re-shifts the old ones.
- **The range is the tier's and is stated before it is hit** (the box's min/max and the tooltip); a typed number past it is clamped and says "Your tier moves ±N". Free, on this device, said on the control.
- Driven in a browser with a generated tone: +0.9 set on an empty track, a file dropped on it came out shifted, two ▲ presses applied once, Major stepped +2 → +4, Shift+▲ moved 0.1, 40 clamped to the tier's 12.
- Still one pitch for the whole track; a single clip has its own pitch edit in the clip editor (semitones and cents). Not in the Mix window's channel strips yet.

## Arsenal ⚔️ and Pro Tools: the audit, and the first batch of what was missing

Arsenal is the Pro Tools workflow on the shared DAW engine. The audit against Pro Tools' core set found these ALREADY there: Slip / Grid / Shuffle, split, trim, nudge, Repeat, Strip Silence, playlists and comping, mix groups, buses and sends, markers, loop and punch, automation (Latch / Touch), normalize, tempo match, input monitoring and delay compensation. **Missing, and built in the first batch** (`session.js`, `transients.js`, all pure and tested):

- **Heal Separation** (`healRegions`, 🩹 Heal, Ctrl+Shift+H): rejoin a clip with the pieces it was cut from. It joins two clips only when nothing changes by doing so (same recording and key, the second picking up exactly where the first stops in the source AND on the timeline, same gain), so it is the exact undo of a split and never merges two takes that merely sit side by side. The first piece's fade-in and the last piece's fade-out survive.
- **Separate at hits** (`findTransients` + `splitAtTimes`, ✂ Cut at hits) and **hit-to-hit navigation** (⇤ Hit / Hit ⇥, Alt+← / Alt+→): the detector is the plain loudness-rise kind (finds drums, plucks, the start of a word; does not pretend to find the beat of a pad), with Few / Normal / Many. It reads the clip's own audio each time, so it is never stale after an edit. Pro Tools uses Tab for this; Tab stays focus navigation here.
- **Rec Safe and Solo Safe** (🔒 Rec / 🔒 Solo on each track): Rec Safe cannot be armed (and marking a track safe disarms it); a Solo Safe track stays audible when something else is soloed unless it is muted itself. They are per track and do not ride along with a mix group; a track without them carries no key at all.
- **Spot** by bars|beats, minutes:seconds or seconds (`parseSpot`): type where a clip starts. A bad entry says what is accepted.

Since built: crossfades, ripple delete, and the wave below (Beat Detective's Conform, VCA masters, AFL / PFL). Still not: a **tempo and meter map**, Beat Detective's groove templates and multi-track (one clip at a time today), and a clip on top silencing the one under it.

## StatZ members get the Android file on a desktop, and it says it is free

Landing and Register show a visitor ONE download chosen by their device, so a computer sees only the Windows installer. `MembershipZ` now shows a StatZ member the Android `.apk` link too (read from `downloadBuilds.js`, hidden on iOS where it cannot install), so the file can be downloaded on the machine they are sitting at and moved to a phone. It is deliberately NOT worded as a paid perk: the same file is free in SpecZ for every member, and presenting a public download as a StatZ benefit would be a claim the code does not back. If StatZ-only access is ever wanted, the release asset itself would have to be gated; this is a convenience, not a lock.

## Consolidate and Freeze / Commit: one offline render, the same graph the bounce uses

`Workspace.printTrack` renders ONE track through `daw.bounce`, so what is printed is exactly what was heard. Both features are free and on the device, and the size is on the button before it is pressed (`≈ 1.9 MB`, estimated at 48 kHz, 24-bit stereo; the message afterwards gives the real figure).

- **▣ Consolidate** (clip panel, `consolidateSpan` + `consolidateRegions`): the take's clips become ONE new clip, with their gain, fades and pitch in it and no effects. With a loop set it merges the clips that touch the loop; otherwise the whole take. The clips it replaces leave the take (the recordings nothing points at are pruned); Undo brings them back.
- **❄ Freeze** (`freezeTrack`): the track, effects included, is printed to a new **"Frozen" take**, and its effects are set aside in `track.frozen` so nothing is processed twice. **Fader, pan and automation are NOT printed and stay live**, and so does polarity (`invert`), because the track still carries it. **Unfreeze** (`unfreezeTrack`) is exact: the original take and effects come back untouched and the printed copy is dropped; an effect added while frozen is kept after them. It uses a take slot, so a track already at the take limit is told to delete one first.
- **Commit** (`commitTrack`): the freeze made permanent. Effects are off the track, Unfreeze is gone, and the take it was printed from is kept as **"Before commit"**, so the notes survive. It asks first and says what changes. On a live track it is freeze-and-commit in one press.
- **A frozen track cannot be armed** (a take recorded onto the printed copy would not come back with Unfreeze), and its pitch control is disabled with the reason. `cleanSession` keeps the frozen marker only while BOTH takes it names still exist, so deleting a take by hand never leaves a track that claims to be frozen with nothing to thaw.
- Driven in a browser with a generated clip cut into five pieces: Consolidate gave one clip (1.0 MB) and Undo restored the pieces; Freeze, Unfreeze and Commit each did what they say, and "Before commit" appeared in the take menu.
- Not yet: Pro Tools' Freeze/Commit of a whole selection of tracks at once, and printing the fader and automation (Commit with automation).

## Arsenal's Pro Tools edits are a few times a day, and pitch has its own count (Corey, Nov 2026)

Consolidate, Freeze, Commit, Crossfade and Cut at hits share one daily number (Free 3 / Premium 6 / StatZ 12, rolling 24 h);
member-initiated pitch changes have their own. Both come from `/api/economy/dawz/pro/` and are stated ON the button ("1 of 3 left
today") before it is pressed. The Workspace asks first (`proOk`) and records AFTER the edit finished (`proRecord`), so a failed edit costs
nothing. If the numbers can't be fetched nothing is blocked. **Never counted:** Unfreeze, Heal, Undo, Rec/Solo Safe, Spot, hit navigation,
setting a pitch back to 0, and the automatic shift of a take recorded onto a track that already has a pitch (`keepPitch`).
Parts of a semitone are capped separately by tier (`daw_pitch_tenths`: ±0.3 / ±0.6 / ±1.2; `pitchSteps.fineOk`); whole semitones never are.

## Crossfade: the join is opened out, and the curve keeps the level

`crossfadeRegions` (session.js) takes a clip and the one it touches and fades across the join (Pro Tools' Crossfade). Where the two only
touch, each is extended past the cut by half the length wanted, as far as its own recording goes, so there is real audio to fade across;
where they already overlap the whole overlap is used. **Equal power** (`fades.js`, a quarter sine in and its mirror out) keeps the level
steady between two different sounds; straight lines dip about 3 dB. **Linear** is for two copies of one sound. The clips carry `curve:
"power"` and the engine schedules it as short ramps on the audio clock, so the preview and the bounce are the same. Slip or Grid only
(Shuffle packs clips end to end). Counts toward the daily Pro Tools edits like the others; Undo reverses it.

## Ripple delete: take a stretch out and close the gap

`rippleDelete` (session.js): the loop (if set) or the selected clip's span is removed on every track or only the selected one, on every take
so takes stay lined up; clips across an edge are trimmed, later clips move earlier, and markers, song sections, the loop and the affected
tracks' automation points go with it. Works in any edit mode (Shuffle already closes gaps within a track; this does it across tracks and
for a range). Counted with the daily Pro Tools edits (`ripple`); Undo reverses it all.

## The DAW's reliability audit (Nov 2026): what was lost, and what still can be

Read from the code, then one fix driven in a browser. Found and fixed:
- **An edit in the last 800 ms was dropped when the member left the screen** (the autosave timer's own cleanup cancelled it). The save
  now also runs at once on `pagehide`, when the tab is hidden, and when the workspace unmounts (`flushNow`, `dirty`). Driven: an edit
  and a `pagehide` 150 ms apart reached IndexedDB.
- **Closing a tab mid-take or before the device had the last edit left without a word.** `beforeunload` now asks in both cases (it only
  asked for an unsent account copy before).
- **Nothing ever asked the browser to keep a session** (`askToKeep` was only called for stems), so a phone short on space could clear it.
  It is asked once after the first save, and if the browser declines the screen says so and points at Bounce / Save to FileZ.

Still true, and worth knowing (not fixed):
- **A take is now written to the device as it records** (`takeJournal.js`, IndexedDB `takeMeta` / `takeChunks`, about a second a row). Stop removes
  it once the take is kept; what a crash leaves is offered back on the next open ("A take was interrupted": Recover / Discard, 7 days),
  rebuilt with the device's own delay taken off like a finished take. It recovers the whole capture, not a punch window or cycle passes,
  and stops at the last second written. Driven in a browser with a fake mic: tab killed at 4.5 s, 3.96 s recovered; a normal Stop left no rows.
  A failed journal write is swallowed (a journal must never break a recording), so recovery is a safety net, not a promise.
- **Audio is written to the device AFTER the edit that uses it** (`putSource` follows `commit`), so a tab killed in between reopens with
  that sound reported missing (`missing`, said on screen as silence). Writing first would close it.
- **Two tabs on one session overwrite each other** (last save wins); there is no check.
- Latency, Safari, Firefox and phones remain unverified on a real device.

## The plan can include Opus takes, and the price line says so

`/api/<key>/coach/` and the posts' `coach_price` carry `opus_included` ({limit, used, left, unlimited, window_days}) when the member's own engine is
Opus, and `free_today` is true while some are left. `CoachCost.jsx` states it beside the price before the press ("Free — no PromptZ (your plan
includes it)", "N of M left · rolling 30 days") and, once they are used, that the take is paid. The numbers (Premium 5, StatZ 12) are the
server's; nothing here types them. It covers the PromptZ price only — the run's ⚡ is still taken.

## Keep this take starts ticked on Premium and StatZ (Corey, Nov 2026)

`BossTake` reads `keeps_by_default` from the coach GET (never the plan name): Premium and StatZ open with Keep this take ticked, Free opens unticked, and a
choice made on this device (`mcz_keep_take`, `keepChoice`) always wins over the plan. The line under the box says which it is. Shells, the trial and
reference listens never keep. This CHANGED what the privacy policy promised, so `public/privacy.html`, `play/apple-review-notes.md`, `ReportTake.jsx`'s
comment and `RecentTakes.jsx`'s sentence changed with it; the two standalone Play documents stay true (a shell never keeps a take). Driven in a browser:
Premium ticked, Free unticked, unticking remembered across a reload.

## "Your last 30 days on this plan" (MembershipZ, `PlanMonth.jsx`)

States, before a member hits a wall, what the plan did for them: takes scored, included Opus takes used, Pro Tools edits and pitch changes, storage in use
— all counts the server read off existing rows (`/api/economy/planmonth/`), none estimated. It points at the per-coach month card (`CoachingBoard`'s
`Recap`, which already existed) for the coaches that have the three takes it needs, rather than rebuilding it. Renders nothing for a member with no
activity, and nothing on a failed or partial answer. **Built and compiled, not driven in a browser:** the MembershipZ screen needs several other endpoints
mocked and the mock kept breaking on them, so this one card is untested on screen.

## ImageZ text & shadow, and lines handed in from MangaZ and Image ConnectZ

- **The text colour and the shadow colour are picked separately**, in one "Text & shadow" block. A preset (None, Soft, Hard, Long, Glow) sets only the shape of the shadow — how far, how soft, how strong — never its colour, so a chosen red survives a switch to a soft shadow.
- **`shadowAlpha` is the shadow's strength**, separate from its colour. `rgbaOf` (layers.js) turns the colour and strength into the canvas colour; both the editor and the export use `drawText`.
- **An outline casts the shadow**; without one, the fill does. Arc text now keeps its shadow when it has an outline (it lost it before, and the straight outline was also drawn under the arc).
- **`textLinesLayers` (layers.js)** turns handed-over lines into text layers in the lower third, white with a soft shadow. MangaZ's "Add its lines as shadowed text in ImageZ" and Image ConnectZ's "Set the words in ImageZ" send them through the ImageZ handoff as `texts`. Lines that do not fit the tier's layer room are said, not cut silently.
- **Nothing is placed for the member**: handed-over lines are editable text they position and retype. AI-drawn lettering is often misspelt, so the words are set by the member in ImageZ, not trusted from the picture.
- **Hooks in `ImageScore` must come before its early return** (it crashed ImageZ whenever a picture was selected).

## "What would raise Thorough?" on a routine card

`components/ThoroughForecast.jsx`, under the Thorough line. Adding lifts can't raise Thorough (an unlogged lift counts as 1),
so it shows the routine's rating after 1, 2, 3, 4, 6, 8, 12 more sessions, with the same weights and with every lift going up,
the change from now, the pace (twice a week) and what reaches 10. The server does the arithmetic
(`bodiez/routines/<id>/thorough/`); `thoroughForecast.js` only words it. Free, fetched on open, nothing saved. Needs the backend
merged first. Built and tested under node; not yet driven in a browser.

## BodieZ's rating is called Brolic; Thorough is the title you earn at 6.9 (Corey)

The 1-10 rating on a lift, a routine and a muscle is **Brolic** on every BodieZ screen now (card, BodyMap, session list, AI
read). **Thorough 💯 is only the title** (`coach_title`, from `thoroughz.TIERS`, read off the exact mean): it appears beside the
number from 6.9 up, and below that the card says "Thorough 💯 starts at 6.9" so the word is never worn by a 4. The badge,
group, marks and score card keep the name Thorough. Only the label moved; keys and endpoints (`coach_rating`, `thorough`) did not.

`components/AddLifts.jsx` ("Add exercises with the Coach"): options of 1, 2, 3, 4 and 6 lifts, each with the lifts it adds, the
Brolic and Plan score it gives and how far each moves, before anything is saved (`bodiez/routines/<id>/add-lifts/`).
Add saves the option's own list through the ordinary routine save, so what is previewed is what is saved. A never-logged lift
counts as 1 in Brolic, so it can lower it; the Coach picks lifts you already train first (they carry their own rating), within
the muscles the routine already works, fewest-covered first. `ThoroughForecast.jsx` (more sessions) stays beside it.
Not driven in a browser; merge the backend first.

## Rate a track by part, and be paid for your part

`components/PostParts.jsx` on every PostZ card (`post.parts_n`; the author also sees "Split into parts"). The author names parts
(Verse, Chorus...), gives optional start/end seconds and ticks who made each; listeners rate each part 1-10 through the ordinary
rating path as `part:<id>`. Before anything is pressed it says what the part is worth (its share of the track, who is credited,
what its rating does to its pay: `payLine`) and the rating gain (`+N ⚡`, the server's `rating_reward`). The server decides who may
rate (not anyone credited), the pay and the lock (parts freeze once one is rated); `postParts.js` only builds the rows and words.
Backend first. Not driven in a browser.

## Anyone on a computer can download the Android file (Corey)

The Android `.apk` now rides beside the main download tile, drawn as a full tile like the .exe (`components/DownloadTile.jsx`), for every visitor on a computer (Windows, Mac, Linux or an
unidentified device) on the landing and signup pages, saying "Want it on your phone? Download the Android (.apk) here and move it
over" (`downloadBuilds.alternateFor` / `alternateLine`, pure and tested). An Android visitor already has it as their one tile and an
iPhone cannot install an `.apk`, so neither is shown it. MembershipZ offers it to every member on every plan, no longer only StatZ.
It is the same file SpecZ lists, free, and not a paid perk. Not clicked through in a browser.

## Arsenal's next wave: Conform to grid, VCA masters, AFL / PFL (Dec 2026)

Three Pro Tools features, all on the shared engine so every DAW has them. Model in `session.js`, tested in `src/daw/conform.test.mjs`.

- **🎯 Conform to grid** (Beat Detective, clip panel beside Cut at hits; `conformRegion`): cut the clip at its hits and pull each toward the
  nearest grid line at a Strength (100 / 75 / 50 / 25%). The clip's own start stays put. Edit smoothing: each piece starts 5 ms (`CONFORM_XF`)
  BEFORE its hit and fades in over exactly that, so the attack is never faded; the piece before runs on to meet it. A piece never plays past the
  next hit in its recording, so a widened gap is left as a short silence rather than filled with a flam. A hit is never moved across the one
  before it. Hits already on the grid are "nothing to do" and not counted. Slip or Grid only. Counts as a Pro Tools edit (`conform`, backend
  `dawpro.KINDS`). Rendered offline: hits at 0.512 / 1.024 / 1.461 s came out at 0.501 / 1.003 / 1.504 (detector resolution ~10 ms).
- **VCA masters** (`vca`, `setVca`, `faderDb`): one amber fader per track group that has tracks (A-D) in the Mix window. It carries no sound
  and has no meter; it adds its dB to every track in the group and scales their volume automation by the same amount. A track strip shows
  "VCA A +4.0 → plays at". Measurement renders (print, mix check, timing) drop the group so they stay at unity.
- **Solo modes** (`soloMode`, `listening`): In place (the old behaviour), **AFL** (soloed tracks alone after fader and pan, no buses or master
  effects) and **PFL** (after their effects, before the fader, centred). Live only: `buildGraph` adds the listen taps only when `live`, so a
  bounce, freeze or stems are always the mix — measured: PFL −9.0 dB at the speakers while the bounce of the same session stayed −21.0.
  While AFL/PFL is on with something soloed the Mix window says the mix is off the speakers.

## Each DAW against its inspiration (`src/daw/compare.js`, `DawCompare.jsx`)

Every DAW has a closed "⚖️ Arsenal vs Pro Tools — 20 built · 5 in part · 4 not yet" panel under its title, and DawZ shows the same
panel on each built DAW's card. The rows are each inspiration's best-known features, chosen by us (said on the panel, with a line that
we are not affiliated with any of them). It shows counts and never a percentage: a percentage of a list we picked would read as a score.

- **Every "built" and "in part" row carries a `proof`, and `compare.test.mjs` checks it against the code**: a module export, a window
  the DAW really opens (its own `windows` plus MIDI / Synth / VST, which every DAW has), or a workflow flag. A "not yet" row may carry
  no proof. When something is built, its row moves to "yes" with its proof in the same change; a claim with nothing behind it fails the test.
- Rows marked "all DAWs" come from the shared engine, so they are the same on every panel.
- Two gaps were only a window flag away and were closed with the comparison: **Intuition** has the Loops window and the step sequencer
  (named "Step Sequencer" there, as in Logic), and **FormulaWon** has Loops (GarageBand has Apple Loops).
- Found while checking: the window tab row clipped on a phone (Intuition's tabs were 587px in a 356px row, so the last few could not be
  reached). It wraps now.

## Send to the coach sits beside Bounce the mix

`components/SendToCoach.jsx`, under "Bounce the mix" in every DAW (`data-tour="daw-send-coach"`). One press bounces the mix (or reuses
the bounce on screen if nothing was edited since: sessions are replaced on every edit, so `bounced.session === sRef.current` is the
test), saves it to FileZ (the coach reads a take by its upload id), and opens the chosen coach with it loaded. ProduceZ, which rates
the mix, is first; the others come from `/trialdoorz/`. Before the press it states the storage (`≈` while it is an estimate at
48 kHz, the real size once bounced, nothing if already saved) and the coach's own price (`Cost` + `AiEnergy`), charged only on
Send in the coach. A failed step stops the rest and says nothing was sent or charged. `sendToCoach.js` is the tested pure half.
The older "Get the coach's rating" (CoachMix) still appears after a manual Save to FileZ.

## The all-apps sweep (Dec 2026): every screen holds up; the front door was where the loss was

`.claude/skills/run/` has no crash sweep, so one was run by hand: all 101 tabs as `corey` at 412px, recording page errors,
console errors, failed requests and near-empty screens. **No tab crashed, hit the error card or threw.** The failed requests were
all expected (a plan-gated 403, a 404 for "no saved draft yet") or local-only: `StorageNotice` fetches `${API_ORIGIN}/`, which
locally is the Vite server (404) and live is the API (200). The five near-empty screens (BeatZ, StatsZ, Explore, CallZ, BugZ) are
honest empty states that each carry the next step.

The live trial, read on a 390px phone over throttled 4G, is where the fixes were:

- **The Join bar covered the trial's Send button.** `JoinBar` (every logged-out page) sat over the bottom of the trial's first screen,
  on top of Send. It no longer shows on `/try` or `/try/*`: a visitor there has one job, and the trial offers the account after the
  score (`TrialToUpgradePrompt`), when it is worth something to them. Every other public page keeps the bar.
- **The logo was 296 KB of a 784 KB first visit**, drawn at 36-72px. `src/logo.js` serves `/logo-160.png` (36 KB) on the main site.
  Each standalone overlays its OWN `/logo.png`, so a shell keeps that file; `/logo.png` stays 512px for the structured data. Use
  `LOGO`, never a typed `/logo.png`, in a new screen.
- **The trial's plan badges were 85 KB each, drawn at 32px**; they are 64px copies now (`tier_<key>-64.png`, ~9 KB). `loading="lazy"`
  alone did not help: Chrome fetches lazy images within about a screen and a half, which on a phone is the whole trial.
- Not code: `musicconnectz.net` answers every shared link with a 307 to `www.`, one extra round trip on the visit that matters most.
  Making `www` redirect to the bare domain (or serving both) is a host setting.

## The .apk is off desktop, and the one Play bundle is the backend's (Corey, Dec 2026)

Corey: take the .apk off desktop. `buildsFor(platform)` (downloadBuilds.js) offers the `.apk` only on an Android phone, where it
installs, so the landing and signup pages, SpecZ and MembershipZ show it nowhere else. This reverses "Anyone on a computer can
download the Android file" above.

The `.aab` link stays on a computer (`aabOnDesktop()` → `AabLink`) **until Corey says he has it; then remove it.** It points at
`music-connectz-backend`'s `aab-latest` release, which the backend's Android workflow fills only with SIGNED bundles from main, so the
link answers 404 until the upload key is set as secrets (backend `GOOGLE_PLAY.md` section 4) and a build has run. This repo's
Capacitor workflow no longer builds an `.aab`: it was signed with the debug key and targeted API 34, and Play refuses both.

## The trial door loads without the app shell (`Root.jsx`)

`main.jsx` renders `Root`, which serves `/try` and `/try/<coach>` (`leanPaths.js`, never `/try/bodiez`) WITHOUT importing
App.jsx, and lazy-loads App for every other path. Measured on a 390px phone build: the trial's first load went from 190 KB to
138 KB of brotli script (700 KB → 490 KB raw), because App.jsx (the tab list, the dock, the widget board) no longer rides along.

- **The icon registry and `<IconImg>` live in `src/IconImg.jsx`; `slugFor` / `pathFor` / `goTo` in `src/tabPaths.js`.** App.jsx
  re-exports them, but import from the small modules: one static `import … from "../App.jsx"` on the trial's path puts the whole
  shell back on a stranger's first visit, and `leanPaths.test.mjs` fails if TrialTake, BossTake, SendTo, Root or main does it.
  The icon tools and `icons.test.mjs` read the registry from IconImg.jsx.
- **SendTo loads the tab list when it is opened** (`import("../App.jsx")`), not when its button is drawn.
- **App must be rendered at the top level, never under a `<Route>`**: under "/try/bodiez" its own Routes matched what was left of
  the path and drew the landing page. Root picks by `LEAN_PATH.test(pathname)` for that reason.
- **What it cost:** App is its own request. `vite.config.js` (`preloadApp`) puts a small inline script in index.html that adds
  `modulepreload` links for App's chunks on every path except the trial, so a member's cold load fetches both at once instead of
  one after the other. Dev mode has no chunks and skips it.

## DAW wave 1: tempo map, warp markers, effect automation and Trim, and the clip on top

Four gaps every DawZ DAW shared, built once in the engine (`src/daw/`) so all eight gained them. Measured after:
Arsenal 86% (in part counted as half), FormulaWon 83%, Intuition, Studio Dragon and Fruity Möbius 75%, Witchcraft 71%,
Azrael 70%, Trump Toupee 67%. The rows and their proofs are in `compare.js`.

- **Tempo map** (`tempoMap.js`, `TempoMapEditor.jsx`, "🎼 Tempo map" beside Beats/bar). Bar 1 is the session's own BPM and
  meter; `s.tempos` lists changes at later bars, each stepped or **gliding** (a ramp, linear in beats, solved exactly with a
  log). Time stays in seconds everywhere: the ruler, the bars|beats counter, Snap, Grid mode, the click, the count-in, the punch
  pre-roll, Spot and Conform read the map, and **recordings never move** when it changes. Loops, the drummer, the rack and
  the songwriter are made at the tempo where the playhead is. The ruler marks each change (♩140, ↗140 for a glide).
- **A clip on top hides the one under it** (`overlap.js`, "🗂 Top clip hides" beside the edit modes). The clip that STARTS
  later is on top (equal starts: the later in the list), the stretch it covers is dimmed on screen and silent in the engine,
  and the clip underneath keeps playing through the top clip's fade-in, so crossfades, comp joins and Conform edits blend as
  before. **A session saved before this setting opens in "both play"**, which is how it always sounded; new sessions hide. A
  muted clip hides nothing. The engine (live, bounce, freeze, stems — one graph) and the screen both read `hiddenSpans`.
- **Effect automation** (`automation.js`): any effect setting that can move without rebuilding the effect gets a lane
  (`fx:<type>:<insertId>:<param>`; a reverb's decay or type, a filter's mode and a tempo sync are left out). The Tracks lane
  picker lists them under each effect. The engine steps them every `FX_STEP` (25 ms) — live by a timer, in a bounce by pausing
  the offline render at the same instants — so drawn = heard = bounced to within one step (measured in the browser: a Gain
  lane from −24 to 0 dB matched the line one step behind). A lane is dropped when its effect is. **Turning an effect knob while
  it plays no longer restarts playback** (`onlySettingsChanged`): the setting reaches the running effect through its own
  `update`, which is also what lets Write record it.
- **Trim mode** beside Latch and Touch (`trimPass`): a volume move shifts the lane already there by how far the fader went,
  keeping its shape; outside the pass nothing moves. Pan and effect settings write as Latch in Trim. Still not built: Write
  mode and Write-to-selection.
- **Warp markers** (`warp.js`, `WarpEditor.jsx`, in the clip panel): tap the strip to pin a moment, drag the pin, and the audio
  either side stretches (WSOLA, pitch kept, half to double). **Warp to grid** pins every hit and pulls it toward the grid by a
  strength — Conform, but stretching instead of cutting. The two ends are pinned, so a warped clip keeps its length, trims and
  fades. It is rendered once on Apply from `warp.base`, the recording it was made from, and **Unwarp** gives that back. Each
  stretch starts a few ms before its pin and fades over the end of the one before, so a hit lands on its pin at full level
  (tested to within 2 ms). A pitched clip must go back to 0 before it is warped (a warp would lose the pitch). Applying counts as
  a Pro Tools edit (`warp`, backend `dawpro.KINDS`); Unwarp, Reset and dragging pins are free. **A pin pushed to a limit must
  survive the cleaner**: the first version rejected a pin moved exactly to the 20 ms edge, so Warp to grid pinned one hit of
  eight — found by driving it, fixed with an inclusive edge and a test.

Not checked: by ear on real music, on a phone with touch dragging, Safari or Firefox.

## BodieZ: lift progress, an estimated max, plates and tape measurements (against Jefit)

BodieZ's Progress tab leads with **📈 Lift progress** (`LiftProgress.jsx`): pick a lift you have logged, chart it by estimated 1-rep
max, top set or volume (reps for a bodyweight lift), with the bests and the server's sentence saying the max is an estimate from a formula
beside the heaviest set actually lifted. Under it, a % of the estimated max table (95%…50%, rounded down to what plates can load) and the
**🏋️ Plate calculator** (`PlateCalc.jsx`, kg or lb bars and plates, says how far short standard plates fall). The same panel opens from
any lift in the live logger ("📈 Progress (& plates)"), its calculator starting on the weight in the box. The arithmetic for plates, the
table and inches is `src/liftMath.js` (tested); the progress numbers are the server's.

**📏 Measurements** (`Measurements.jsx`): eight tape spots, logged and deleted by the member, shown in the member's unit, the change since
the first, and a history. Private, never rated, never turned into body fat. Progress photos are not built, on purpose (the backend's
CLAUDE.md says why). Free; nothing is charged. Driven at 412px with six seeded sessions: chart, table, calculator and two measurements.

## Warm-up, drop and to-failure sets on the logger

Every lift card in the live logger has a **Next set:** row (Working · W Warm-up · D Drop set · F To failure, labels from GET
`bodiez/exercises/`'s `set_kinds`). The log button says what it will log ("Log warm-up for Bench Press") and the choice goes
back to Working after every log, because a forgotten "warm-up" would quietly take working sets out of the records. Each logged set's
chip carries a badge (○ working, W, D, F); tapping it relabels that set (PATCH, the label only). SessionZ's editor has the same badge
per row. `src/setKinds.js` (tested) is the rule on this side: a warm-up never fills a lift's "3/5 sets", never moves "next" or
auto-trim, and never becomes the weight the box opens on (`lastWeight.js` skips it); the end-of-session line says how many warm-ups
were not counted. Drop sets and sets to failure count as working sets. Driven at 412px: warm-up 0/3, working 1/3, relabel back to 0/3,
the box returning to last time's weight after the warm-up.

## Shared routines in RoutineZ

`SharedRoutines.jsx` (under Import, `data-tour="bodiez-shared-routines"`): routines members in your age group published, searchable
(one request per pause, ticketed), Most copied / Newest, each lift with sets × reps and a flag on any you said you can't do, "copied
by N", the author's own lifts named as not copied, **Copy to my routines · free** (lands on the new card, labelled "From a member")
and **Report**. Each routine card has **Publish** beside **Share code**: the server's note (what is shown — never weights) is
confirmed before anything is listed, and it reads "Published · take down" after. `load()` in BodieZ returns its promise now, so its
mount effect calls it inside braces — an effect returning a promise is "destroy is not a function" and blanks the whole tab (found
by driving it). Driven at 412px: browse, copy, land, publish.

## The rhyme pad: rhymes marked, syllables counted, a rhyme finder — on the device, free

`components/RhymePad.jsx` sits under Sentence ConnectZ's writer (and in its standalone), and every written piece has
**🎤 Check the rhymes · free**, which hands the draft to the pad (replacing what is there is asked first). `src/rhymes.js`
is pure and tested; it reads `public/rhymes/words.txt`, built by `tools/build-rhyme-dict.mjs` from the CMU Pronouncing
Dictionary (how words are SAID) and SCOWL (how common they are). Notices: `public/licenses/rhymes.txt`. ~2.5 MB, ~0.8 MB
gzipped, fetched once when the pad is opened. No AI runs and nothing is sent; the draft stays in localStorage.

- **Three kinds of rhyme, each with its rule on screen**: perfect (same sounds from the last stressed vowel), near (same
  vowels, a close ending), multi (same vowels over the last 2-3 syllables, consonants free — "lyrical / miracle").
  Unstressed AH/IH/EH/UH count as one lazy vowel, which is how they are said.
- **A word the dictionary lacks is a GUESS from spelling and says so**: italic, its line's count marked "~", and a guessed
  word only rhymes with other guesses. Never presented as a reading.
- **Families are an underline plus a letter, never colour alone**, eight colours from the dataviz palette's dark steps,
  validated against this surface; a ninth family is dotted, never a reused colour.
- Short words ("the", "me") only count at the end of a line. Driven at 412px with no sideways scroll.

## Parcel Primate wave 1: drafts, scheduled sends, templates, a preview, and clicks by people

`ParcelPrimate.jsx` decides nothing; the rules and every sentence are the server's (`parcel.py`). **Save as draft**
holds nothing in the week's count; **Schedule** holds its place from the moment it is scheduled and goes out at the
hourly check after its time (the server's `schedule_note`, shown under the control); scheduled sends list with Edit /
Back to drafts / Cancel, drafts with Open / Delete and the note if a scheduled send failed. **Preview** is the server's
own text for each door (`parcel/preview/`). **Templates** are the plan's count (`template_limit`, 3 / 6 / 12), stated as
"N of M saved"; over it the save button locks and says how to save over one. **Sent** shows how many PEOPLE clicked a
link in the DMs and emails, per link, with the server's `clicks_note` (no open rate: that needs a tracking image; links
in the public post are not counted). The privacy policy names the click record. Driven at 412px as a Free member.

## Parcel Primate wave 2: segments and an A/B subject line

The "Who" chips come from the server's `audience_info` (followers, fans, friends, new followers, commenters, collaborators —
each a slice of your followers) with its sentence beside them; `AUD` is only a fallback for an older server. "Test a second
subject line (A/B) · free" opens subject B with the server's `ab_note`, warns when B equals A or when no DM/email door is
ticked, and the preview shows both DMs. A sent A/B campaign lists both subjects with sent / clicked / % and the server's
verdict unreworded — green only when it says one is ahead. Driven at 412px with 81 followers: B 21/42 against A 4/39 read
"Subject B is ahead"; no sideways scroll.

## Sonday wave 2: Board, Table, Timeline and Calendar views of one board's cards

A board has four views (`data-tour="sonday-views"`). They are listed by the server (`views` on `sonday/meta/`). The last one used is remembered on this device. All four show the same cards and none of them writes: every row, bar and calendar entry opens the card editor, and a linked card keeps its "open" door. `src/sondayViews.js` is the pure half and is tested. `components/SondayViews.jsx` draws it.

- **Table**: sort by title, column (in the board's own column order), start, due or last changed. A missing value sorts last in either direction, never as a zero. Overdue due dates are shown in ember.
- **Timeline**: one bar per card, from start to due, with month ticks and today as a red line. A due date with no start is one day (◆). A start with no due date has a dashed end. It is never stretched to a date nobody gave it.
- **Calendar**: Monday-first months. A card sits on its due date. A start-only card is marked ▸ on its start date.
- **No date is listed, never placed.** Under the timeline and the calendar, cards with no date are a "No date" list. They are not put on today or on the day they were created. The server's `views_note` says this.
- Filters (words, column, colour, overdue / this week / no date) apply to the three new views and say how many cards they hid. The card editor gained **Start** beside **Due**. A start after the due date is flagged before Save, and the server refuses it with its own sentence.

## Sonday automations: the panel draws the server's rules and sends a choice

`components/SondayAutomations.jsx`, behind **⚡ Automations** on a board (`data-tour="sonday-automations"`), reads
`/api/economy/sonday/<id>/automations/`. The triggers, actions, what each needs, the people who can be told, every rule's
sentence, whether it is resting and why, the StatZ gate and the note are all the server's; `sondayAutomations.js` only says what the
form is still missing and builds the body (only the fields the chosen trigger and action use). "Free — nothing spent or earned" is on
the panel and on the Add button. Not StatZ: the server's `locked` sentence plus `StatzSample`, and existing rules still list, resting.
Pause and delete are free; restarting is disabled without StatZ and says so. A rule that would move a card into the column it
landed in is stopped before the press. Driven at 412px as StatZ (add, list, pause; no sideways scroll) and as non-StatZ (locked).

## Sonday fields and notes: the panel draws the server's board and says what it covers

`components/SondayFields.jsx`: **🧩 Fields** on a board (`FieldManager`, `data-tour="sonday-fields"`), one input per field in the card
editor (`FieldInputs`), and the card's notes (`CardNotes`). The kinds, options, who is on the board, the plan's count, the summaries and
every refusal are the server's; `sondayFields.js` words values and builds what is sent. A missing value is a dash, never 0 or No.

- **Only changed fields are sent** (`valuesBody`), with "" to clear, so editing one value can't overwrite another a teammate set meanwhile.
- **The Table has a column per field and a footer from the server's summary**, each saying how many cards it covers.
- **The plan's count is stated before Add** ("3 of 12 on this board's plan · Free"), and at the ceiling the button is replaced by the
  sentence that every field stays.
- **@mentions suggest only people on the board** (`mentionQuery` / `suggestPeople` / `completeMention`); after a note the screen shows who
  was told and the server's one sentence for the rest, unreworded. Driven at 412px as StatZ: three fields added, a card's values set, a
  note with a suggestion and an unreachable name, the table columns; no sideways scroll.

## Sonday forms and the dashboard: the panel draws the server's rules and says the price first

`components/SondayForms.jsx` (`FormManager`, `FormFill`), `components/SondayDashboard.jsx`, `src/sondayForms.js` (pure,
tested). Buttons on a board: **📊 Dashboard** (everyone who can see it) and **📝 Forms** (owner and editors; a viewer
never sees the tokens). Everything that decides is the server's (`sonday_forms.py`): what a question may fill, the plan's
count, the daily ceilings, the one sentence for a closed link.

- **A form is a link** (`/sonday?form=<token>`). `Sonday()` reads it once, shows the form INSTEAD of the board list, and
  drops the query when closed so a reload does not put it back. Opened signed out, `TrialOrApp` stores the address in the
  landing slot (`setLanding`) before sending to /login, so joining or signing in lands back on the form, not the home screen.
  A token that could not be one (`readFormToken`: 8-32 of `[\w-]`) is ignored.
- **The fill screen states the audience and the price before Send**: whose board, where it lands, "Free — nothing is
  spent or earned. Your username goes with what you send." and "An answer that is refused sends nothing", then how many of
  today's few are left. Send is disabled while something required is missing, and the missing thing is named. A closed
  link shows the server's sentence unreworded (unknown, off, blocked and age-gated all read the same).
- **The manager** lists each form's link with a copy button, answers today and in all, what it asks (`*` required), and a
  note when a deleted field took a question with it. Turn off, **New link** (confirms: the old one stops at once) and
  delete (the cards it made stay). The title is always asked; a person field is never offered as a question.
- **The dashboard is counts, never a score.** Each bar carries its own number and share (no number depends on colour or on
  hover), the date buckets add up to the card total (the heading says so), the server's sentence says what "overdue" and
  "finished" mean, and a share of nothing is hidden rather than shown as 0%. Per-day bars are one hue; there is no
  categorical colour, so no palette to validate. A visitor to a public board sees counts and never a person-field breakdown.
- Driven at 412px against the real stack: a form made with a field question, opened signed out (landing slot set), filled by
  another member (card landed in Drafts with their username), a dead link, and the dashboard counting it. No sideways
  scroll. Not checked on a phone or in Safari.

## Parcel Primate wave 3: sequences — a welcome to each new follower, drawn from the server

`components/ParcelSequences.jsx` (above the compose form, `data-tour="parcel-sequences"`, opens by itself once there is one),
`src/parcelSequences.js` (pure, tested). It decides nothing: the triggers, the limits (`max_steps`, `max_day`), the channels,
whether a sequence is resting and why, the StatZ gate, the note and every count are `/api/economy/parcel/sequences/`.

- **The price is stated before anything is pressed**: "Free — spends nothing and doesn't use your weekly campaigns", on the
  heading and on Save. A new sequence saves OFF and says so; turning it on (▶) is its own press, and the screen says it reaches only
  people who follow from then on. The note, unreworded, says every step is rechecked and stoppable by the person who gets it.
- **StatZ's, because it acts for you**: without it the panel shows the server's `locked` sentence and `StatzSample`; Pause, Edit and
  Delete stay free, and ▶ is disabled with the reason. A sequence the sample made reads "Resting — it runs again when you have StatZ".
- **Counts only.** "5 people on it · 2 still waiting · 2 finished · 1 stopped", then how many each step actually went to (a step nobody
  got reads 0) and, in small print, why people stopped (they unfollowed, a block, the age rule, a step too late, they pressed stop).
  Never who. Links in a sequence are not counted, and the note says so.
- **Preview is the server's own text** (`parcel/sequences/preview/`), with the stop link shown as a placeholder.
- Driven in a 412px browser against the real stack: made one with a second step, preview, saved (paused), turned on, a follower
  arrived, the hourly command sent step 1, the panel read "1 person on it · 1 still waiting · Step 1 went to 1"; no sideways scroll.
  **Merge the backend first**: an older server answers 404 and the panel simply renders nothing.

## Parcel Primate wave 4: merge fields at the cursor, and groups as an audience chip

`components/ParcelGroups.jsx` (under Sequences, `data-tour="parcel-groups"`), `src/parcelContent.js` (pure, tested). The fields, the groups,
their counts and every refusal are the server's (`parcel.py`); this inserts and draws.

- **Fill-in buttons sit under the body** (`parcel-merge`), one per `merge_fields` row, and put the token where the cursor was in whichever of
  the subject or the body was typed in last (`insertAt`; a missing selection appends, nothing is ever lost). The server's `merge_note`
  says beside them which three fields exist and that a public post has no reader. The client does not check fields itself: the preview's
  `problem` (ember) and the send's refusal are the server's sentences.
- **The preview says who it was filled in for** (`readerLine`): a real reader of the audience, or "an example reader (@sam)" when there is nobody
  to show.
- **Groups join the audience chips** as `group:<id>` with a 👥, counted by what they REACH now. The hint under the chips and the manager both
  say held AND reachable (`heldLine`), and a member who stopped following reads amber in the group's list rather than disappearing.
- **Only followers are offered** by the picker (`parcel/followers/`), searched with a debounce and a ticket so a slow old answer cannot
  overwrite a newer one. What could not be added is said (`refusedLine`). The plan's count is stated before "Make group" (`groupsFull`).
- Driven in a 412px browser: a group made, a follower found and added, `{username}` inserted into the subject at the cursor, the group chip
  reading 1, the preview filled in for @hostie, the public-post refusal shown, and the DM sent (the stored message read "Hey hostie…" with the month).
  No sideways scroll. Not checked in Safari or on a phone. **Merge the backend first**: an older server sends no `groups` or `merge_fields` and the
  screen simply shows neither.

## Parcel Primate wave 5: results over a window, and a file of them

`components/ParcelReports.jsx` (under Groups, `data-tour="parcel-reports"`, closed until opened and fetched only then),
`src/parcelReports.js` (pure, tested). It decides nothing: the windows, every count, the buckets, the best campaign and every note are
`/api/economy/parcel/report/` (backend `parcel.py`), the file is `/parcel/export/`.

- **Counts of people, never who, and no open rate** — the server's note is shown unreworded at the top. A rate the server sent as null is a
  dash (`pctText`), with the reason beside it (`clickLine`: "No link to count" / "Nobody reached"), never "0%". A link nobody clicked is a real 0.
- **"Clicked most" is a fact, with its own caveat under it**: it is which campaign was clicked most, not which was best written, and one send is
  not a trend. Rendered only when the server names one (30+ people reached and a link).
- **Bars carry their numbers** ("36 · 4 clicked") and are `aria-hidden`: nothing depends on colour or on seeing the bar. Scaled to the busiest
  bucket; a quiet week is a visible zero.
- **Followers gained, no net claim**: the server's note says leavers are not recorded, and the screen shows it under the figure.
- **Download is free and says so on both buttons**; the screen makes the file (`saveText`, BOM on CSV). The query is `file=csv|json`, never
  `format=` (the server's framework answers 404 to a renderer it lacks). The screen lists fifty and says how many more the file has.
- **"Write another →" scrolls to the composer** on the same screen. A tab switch would leave and come back to the top.
- Driven in a 412px browser with four seeded campaigns: 30 days, 7 days and all time, a formula-looking subject exported as a literal, no sideways
  scroll. Not checked in Safari or on a phone. **Merge the backend first**: an older server answers 404 and the panel shows the error only after it
  is opened.

## BudgetZ wave 1: fix a line, import a bank's CSV, take it out, and this month against last

`BudgetZ.jsx`, `src/budgetImport.js` (pure, tested). Every rule and sentence is the server's (`budgetz.py`); free everywhere and each
control says so ("· free"). Merge the backend first: an older server answers 404 to compare / import / export and the screen simply shows
no compare card.

- **A pencil on every line.** A typed line changes in full; a line that came from a bank, a CSV or Music ConnectZ shows the sentence that its
  amount, date and direction stay as they arrived and offers category and note only (`isArrived`, `editBody`). Only the fields that changed
  are sent, so editing one cannot overwrite another.
- **Import is preview-then-press.** Pick a file (read on the device) or paste, press Preview, see how many lines were read, how many are new
  and already here, the money in and out, the first eight as parsed, every row that could not be read with why, and which way the signs were
  read, with a one-press switch for a bank that writes spending as positive. **Import N lines is disabled until a preview found something
  new**, and a preview body cannot add (`importBody` sends `dry` explicitly both ways). Importing the same file again reads "0 new".
- **Export is CSV or JSON of the month on screen**, made on the device from the server's text (`saveText`, BOM on CSV so Excel reads it).
- **This month against last** is plain subtraction in words ("Out $15.00 less than 2026-11"), the four biggest category moves, and the
  server's note that higher is not good or bad. With nothing last month it says so — never a comparison against zero.
- **Search and the category filter narrow the lines only**; the screen says "Showing 1 of 2 lines. In, Out and Left above are the whole
  month." The search is debounced 300 ms (one request per pause), like VybeZ.
- Driven at 412px against the real stack: edit, the arrived-line sentence, preview, import (2 added), re-import (0 new, button disabled), CSV
  download, search; no sideways scroll. Not checked on a phone or in Safari.

## The coach asks whose file it is, so somebody else's track can't touch your best score

`BossTake` already had a "Listen to someone else's track" pill row, but it sat above the recorder and a member who
picked a file never met it — their friend's song went in as "my take" and into their history and best score. Now a
file **picked with Upload a clip** is asked about, right where it lands (`data-tour="bosstake-whose"`): **My take** or
**Someone else's**, with the consequence in a sentence beside the choice and again beside Send ("Counts in your history,
your progress and your best score." / "Read for a feel, then forgotten. It can't touch your best score or your history.").

- **It is the server's reference listen, not a new rule** (`vocalcoach._reference`): no take in the history, no XP, no best
  score, no share, nothing written, and a failed read is not charged. The screen only says so; the old pill row is kept.
- **Answering keeps the file.** `switchMode` discards what is attached, so the question uses `pickWhose`, which only flips
  the mode. The answer can be changed until Send; after a result it goes away.
- **Only a picked file is asked.** A take recorded here (mic or camera) is theirs by construction, so it is not asked
  (`uploaded` is set by `attach(..., recorded)`). The trial, every standalone shell and an older server with no `reference`
  door never see it (`whoseTake.js` `askWhose`, tested).
- **It is a declaration, as an attached file always was.** Nothing can tell whose voice is on a file, and the screen does not
  pretend to; the point is that a member who says "someone else's" is never scored as themselves.
- Driven at 412px as StatZ: upload a WAV, the question appears, Someone else's flips the line and Send to "Listen to this
  track" with the file still attached, My take flips back; no sideways scroll. No backend change, so nothing to merge first.

## BudgetZ wave 2: bills and pay that repeat — the panel draws the server's occurrences and posts one press at a time

`components/BudgetRules.jsx` (above "This month against last", `data-tour="budgetz-rules"`), `src/budgetRules.js` (pure, tested). It
decides nothing: which dates a rule falls on, whether each is pending / later / posted / skipped, what is still due, the left-if-posted
figure, whether auto-posting runs and every refusal come from `/api/economy/budgetz/rules/` (backend `budgetz_rules.py`).

- **A rule makes no line by itself, and the panel says so.** Each occurrence is a chip: due ones carry **Post · free** and **Skip**; later
  ones are only labelled ("later this month") because a line for money not yet spent would make Left read lower than it is. **Post all due
  (N) · free** appears only when something is due.
- **"Still due" and "Left if each is posted" are arithmetic of declared amounts**, with the server's caveat beside them: a rule's amount is
  never the real bill, so a posted line (🔁) is editable in full like a typed one (`isArrived` excludes source `rule`).
- **A rule starts when it is declared.** The form's "from" defaults to today, so a rent rule made on the 4th has no 1st in this month and the
  chip row says "Doesn't fall in this month" rather than inventing a past due date. Set an earlier "from" to catch up a month.
- **Deleting a rule keeps its lines, and the confirm says so.** Deleting a posted line keeps it deleted (the server's ledger), so auto-posting
  never brings it back.
- **Auto-posting is StatZ's** (it acts for the member): the checkbox is on the panel with "· StatZ", locked with the server's sentence below
  StatZ, and "resting" (amber) when a lapse has paused it. It runs when BudgetZ opens; the panel asks the screen to reload the month once if the
  server says it posted.
- Driven in a 412px browser as StatZ against the real stack: declared a monthly and a weekly rule, posted one occurrence, skipped one, Post all
  due, paused / resumed, edited, deleted; two 🔁 lines landed in the list and no sideways scroll. **Merge the backend first**: an older server
  answers 404 and the panel renders only its error.

## "Post it" is on the fresh coach result, not only in the history

`TakeItFurther` (the section under a scored result) now leads with the server's `post_take` door when the result carries one: a button
"Post it — score & feedback · free" that opens the same `PostTake` panel the history row opens (the member ticks the score, the coach's feedback and,
when it was kept, the recording; who sees it; Post). It needs the take's id and the coach (`appKey`, passed from `BossTake`), and renders nothing
without them. The server's note under it says before the press whether the recording plays by link — a take that was not kept posts the score and
read only. A reference listen ("Someone else's") has no take row, so it has no door. Merge the backend first: an older server sends no such door and the
section looks as before. Driven at 412px with the coach's answer stubbed (Gemini is not reached locally) and the real post endpoint: the door, the panel,
Post, "Posted.", no sideways scroll.

## "Not me": a past take can be put down as not yours, so it never touches your scores

The history row's doors and the fresh result's "Take it further" both carry the server's `not_mine` door: **Not me — leave it out of my scores · free**.
Pressing it asks first, with the server's own sentence (`confirmText`, from `door.note`), then POSTs `/api/<key>/take/<id>/mine/`. The take leaves
the history, best score, progress, ratings and badges; **nothing is deleted**. `LeftOutTakes.jsx` ("Left out of my scores (N)", under Recent takes) lists
them with **It's mine — count it again · free**, and the fresh result's door flips to the same words in place. XP / 🍥 / ⚡ already paid for the take stay paid,
posts already made from it stay, and its public card stays up but stops naming the member — all said before the press, none retyped here (`notMine.js` only
builds the request and the line). It is a declaration like "Whose is this file?": nothing can tell whose voice is on a file. Driven at 412px: the row
left the list (4 → 3), appeared under Left out with its score, came back (3 → 4); on a fresh result the door flipped and flipped back; no sideways
scroll. Merge the backend first: an older server sends no such door and no `left_out`, and the screen looks as before.

## "Is this you?": a take in a far-off range asks, and the take counts until you answer

When the coach hears a range two or more classes from the member's usual (their declared range, or the class most of their recent takes showed), the
server sends `range_check` — on a fresh result and on the history row. `RangeAsk.jsx` draws it: the server's question with its reason, **Yes, it's me · free**
and **No — leave it out of my scores · free**, and the server's note ("a guess, not proof … until you answer, it counts"). Yes is `mine: true` (and stops it being
asked again for that take), No is the same `mine: false` as the Not me door; a history row with a pending question wears a gold **Different range — is this you?**
badge. Nothing is excluded on a guess — Corey's "assume it's not them" is answered by asking first, because a real high day dropped silently from a history
is worse than one tap. `askable()` requires an id and a sentence, so an older server renders nothing. Driven at 412px: the badge, the row's question, Yes
(badge gone, row kept), and a fresh result's question answered No ("Left out of your scores"); no sideways scroll. Merge the backend first.

## BudgetZ wave 3: month by month, and carry-unspent on a limit

`components/BudgetTrends.jsx` (**Month by month · free**, `data-tour="budgetz-trends"`, closed until opened and fetched only then) and a **Carry unspent to next month · free**
checkbox under every category that has a limit (`setRollover` in `BudgetZ.jsx`), words in `src/budgetTrends.js` (pure, tested). Every number is the server's
(`budgetz/trends/`, and `carried_cents` / `available_cents` on the month's category rows): this lays them out.

- **Trends are plain addition.** Last 3 / 6 / 12 months; each month's in, out and left with a bar scaled to the biggest month's spending, and each category's spending per
  month with "about $X a month across the N months with lines". A month with nothing entered says so and is not averaged in (`averageOf` is null, never 0, when no month had lines).
  The server's note says more or less is not good or bad. No score, no verdict.
- **Rollover is stated before it is ticked**: the checkbox says "free", its tooltip and the line under the categories carry the server's `rollover_note` — starts from the month
  it is turned on, overspending is NOT taken off, past months are measured against today's limit, at most 12 months. A ticked category reads "$60.00 carried in → $160.00 available"
  and the row's "of $N" is what is AVAILABLE, so it is not shown red for spending money it carried in. The box flips when the server answers, not before.
- Driven at 412px against the real stack: a 6 / 3 month window (a quiet month reads "nothing entered"), ticking rollover (a new one carries nothing in yet), then with the start backdated
  Oct unspent $60 + Nov overspent (not deducted) → "$60.00 carried in → $160.00 available", and off again → "of $100.00"; no sideways scroll. **Merge the backend first**: an older server answers
  404 to trends and sends no rollover fields, so the panel shows its error only when opened and the checkbox sends a body the server ignores.

## Sentence ConnectZ results are copyable: the piece, one suggested line, and every recent piece

`components/CopyButton.jsx` (`CopyBlock`) + `src/copyText.js` are the one copy control, and **every block of text on the screen wears a Copy
at its top right** (Corey's call): the written piece, each fixer suggestion (just that line), the "Fix my lyrics" changes (the fixed lines),
the "Written from this take" facts, and every row of "Your recent pieces" (the whole piece, so an old one can be copied without opening it; a revision copies the whole fixed song, not only the changed lines — `pieceText`). Free, on the device,
nothing is sent, and the tooltip says so.

- **It is an icon, not a text button, as in Grok's code blocks** (Corey's call): a 32px copy glyph at the top right, the words in a
  tooltip on hover and keyboard focus. A press shows "Copied" or the failure sentence in that same bubble for a moment, so a phone, which
  has no hover, sees the outcome too. A block reserves `pt-10` for it; a card with a button across its width reserves `pr-12`.
- **It reports what happened.** "Copied" only when it did: the async Clipboard API first, then the old select-and-copy command on a hidden
  textarea (in-app browsers and older phones lack the first), and when both refuse the button says to select the text by hand rather than
  flashing "Copied" over nothing. Empty text disables it.
- **Driven at 412px** against the real stack with the clipboard read back: the piece and a recent piece copied exactly, no sideways
  scroll, no console errors. The suggestion "Copy line" shares the component but was not driven: suggestions only exist right after a
  fixer run, which needs Gemini (not reachable here).

## JournalZ wave 1: several journals, and stars

`components/JournalShelves.jsx` (above the filters, `data-tour="journalz-journals"`), `src/journalShelves.js` (pure, tested). It decides nothing:
whose journal is whose, the plan's count and what a delete does are the server's (`journalz.py`).

- **A journal is a shelf, not a lock, and the screen says so** (the server's `note`, shown unreworded under "Manage journals"). Who can read an
  entry is still the entry's own Who-can-read select; a new entry is private whichever journal it goes in. The composer's Journal select is
  `data-nomemo` (it must not be remembered into a filing the member did not choose) and opens on the shelf being looked at.
- **The count is stated before Make it** ("2 of 3 journals beside your main one · Premium keeps 6, StatZ keeps 12"), from the server. At the
  count the form is replaced by one sentence saying every journal stays and only a new one is held; Rename and Delete stay.
- **Delete says what happens first**: "its N entries will move to your main journal — nothing you wrote is deleted". The main journal is not a
  row; an entry with no journal is in it, so `journal` is always sent ("" = main) and an edit can move an entry back.
- **Stars** are one button on each of your own entries (`starBody` sends only the star, so a toggle cannot overwrite an edit), and a Starred
  filter with its count. Nothing reads a star but the filter and the export; it is a way to find something again, not a rating.
- **Shelves and stars never ride the tagged-in view** (`listParams`): somebody an entry was shared with sees neither, so the filter has
  nothing to filter there.
- **Found on the way: Export had never worked.** The button sent `?format=md`; DRF reads `?format=` itself and answers 404 to a renderer it
  does not have, so a Premium member who pressed Export got a refusal for a feature they had paid for. It sends `?file=md` now.

## Post this read: a read of somebody else's track, and a "not me" take, can be posted

Reference listens, Radar reads and linked videos carry a `post_read` door in `exports` (`TakeItFurther`, now rendered for reference results too).
`components/PostRead.jsx` + `src/readPost.js` (pure, tested): the door's signed `token` goes to `/api/<key>/read/post/`, the GET previews the exact title
and text the post will have ("A read of somebody else's track — scored by the AI coach. Not my own performance.") and the POST makes it. Nothing here
can send a score; the server builds the post from the token. Free, one of today's submissions (the real numbers are shown), and no recording, no tag.

A take marked **Not me** can be posted as well: `PostTake` shows the server's `not_mine_note` first, and "Post with the coach's read" attaches the card
that was detached from the member's handle. Before this, both said "Not found." / "Something went wrong" for a take the member had just paid to coach.

## Posting a take: the cap is said before the press, and a left-out take has its own door

`PostTake` now reads `/api/economy/submissions/` itself, so when today's posts are used up the **Post it** button is
disabled and the sentence (nothing posted or charged; renews tomorrow) and the **+5 posts today −30 ⚡** door sit beside it
BEFORE it is pressed — the same numbers the composer uses. The panel scrolls itself to the middle of the screen when it opens
(it used to open under the floating dock) and keeps room under the button. Takes put down as "Not me" leave the history, so
`LeftOutTakes` rows carry **Post it as a read of their track · free**, opening the same panel; before this the only door to
post one was the fresh result, which is gone once the member leaves it. Driven at 412px against the real stack: a not-me take
posted (201, "Posted."), and at 50 of 50 the button is disabled with the add-more door.

## Other's work: a take put down as "not me" is still openable, labelled, and never counts

Corey: show other people's scores in the history so they can be opened again, labelled "other's work", and don't affect the score. The server
serves them as `other_takes` on progress: full history rows (score, every part, the coach's read, doors) with `other: true`, `other_label`
and `other_note`, kept OUT of `takes`, the total, the personal best and every rating (those still read the member's own takes only).
`OtherWork` (in `RecentTakes.jsx`) draws them in their own closed section under the history, each row wearing **Other's work · not in your
scores**; its doors are the ones that make sense for somebody else's work (draft a post, message, journal, **Post it**, download) plus
**It's mine — count it again**. Share-as-mine, the promo writers and the lyric fixers are not offered. An older server with no `other_takes` falls
back to the old `LeftOutTakes` list. Driven at 412px: the section, the badge, the open row and its two doors.

## Google and Apple are the two big bars on every sign-in screen (Corey, Dec 2026)

`OAuthButtons.jsx` leads with "Continue with Google" and "Continue with Apple" as full-width bars (the card's width, capped at 400px, 40px tall
because Google's own button cannot be taller; the Google one is Google's rendered button given the card's measured width, the Apple one and the
Android/Windows-app Google one share `BAR`). Spotify and SoundCloud stay as the small tiles under them and the rest stay behind "More sign-in options".
Apple was hidden behind `APPLE_ENABLED = false` until Corey asked for it; it is on, and **still only renders when the server's `oauth-config` reports a
Services ID** (`hasApple`), so a deploy without one shows no bar instead of one that fails. In Instagram's and TikTok's own browsers and in an app too old
to hand a sign-in back, neither bar is drawn and the existing sentence says why. Driven at 412px with the config and Google's script stubbed: both bars fill
the card, no sideways scroll. **Not run against real Google or Apple** here.

## JournalZ wave 2: calendar, counts and a tag manager (Day One's, built from rows that exist)

`components/JournalInsight.jsx` (one closed section under the shelves, `data-tour="journalz-insight"`, three tabs; each fetches only when
opened), `src/journalInsight.js` (pure, tested). Everything that counts is the server's (`journalz_insight.py`); this draws it. Free, and it says so.

- **Calendar.** A month grid, Monday first at the server's `first_weekday`. A day with an entry is filled (a number when it has more than one, a star
  when any is starred) and pressing it filters the list to that day (`?day=`, a chip "Only 2026-12-03 ✕" clears it). A plain PAST day offers to
  write about it — it sets the composer's date and scrolls to it — and a future day does nothing (a diary records what happened). The arrows jump to
  the nearest other month that has entries, not just the next calendar month. A dot is "you wrote something", never a verdict, and the server's note says so.
- **Counts.** Entries, days kept, the current and longest streak, entries a month for the last twelve (a quiet month reads "nothing entered", not a
  bar), which weekdays you write, the moods you PICKED (an entry with none is counted apart, never as OK) and the tags you use most. **No word
  count, on purpose** — `journalInsight.test.mjs` fails if the screen's logic grows one. It would reward padding.
- **Tags.** Every tag with its count, uncapped (the chips on the list stay the top few). Rename / merge and Remove are two presses: **See what it
  would change** shows the server's sentence ("#gig becomes #gigs on 4 entries, 1 of them shared"), and only then does the red button name the
  number it will touch. `tagBody` sends `dry` explicitly both ways, so a preview cannot apply. Pressing a tag name filters the list to it.
- Driven at 412px against the real stack: the calendar (4 filled days, a star, a count on a two-entry day), a day filter and its chip, the counts, a
  rename preview and apply (`#gig` → `#gigs`, 4 entries), no sideways scroll, no console errors. **Merge the backend first**: an older server answers
  404 and the panel shows its error only once a tab is opened.

## RequirementZ: the poster's side of the range gates (Corey's name)

`RangeGates` has two voices. With `requirements` it is what a POSTER asks of whoever joins (PostZ's members-only join, CollabZ, VenueZ,
BattleZ's host form and call-out, LessonZ, a restricted stats share): headed **RequirementZ** with the screen's own question beside it, one
line saying every requirement narrows who can join, and, beside the ranges, a minimum RankZ (`RankMinimum`, each rung as the floor), gender,
PersonalitieZ letters and a skill type. Without it the same control is a member's own STANDARDS (Social ConnectZ, VybeZ, ChallengeZ filters,
reach): ranges, classes and the RankZ minimum only. Search carries the rank as `rank_min`.

- **Letters are a mix.** Letters on different axes combine (`E and J`), "+ Or another mix" is an or, pressing a letter again clears the axis,
  and four letters are a whole type. A blank mix is held in state and asks nothing (`gatesSet` does not count it; the server drops it).
- **Skill type is a cascading pick** (persona → group → skill) from `PERSONA_SKILLS`, several at once. A persona is "all its skillz", a group
  is sent with the skill keys it covers (the server has no tree), a skill is one skill. Labels in chips are the catalogue's.
- **Nothing is typed here that the server owns.** Genders, the rules under each picker and where the member stands come from
  `/api/economy/requirementz/`, the rungs from `/classz/`, the axes from `/personalityz/`. `genderKeyOf` only picks which chip shows as on.
- **Gender is declared in the profile fields** (chips, optional) with the server's sentence about what saying nothing or hiding it costs, and
  ProfileZ shows "RequirementZ — where you stand" beside the class lines.
- `requirementz.js` is pure and tested (`requirementz.test.mjs`); the pickers are `components/RequirementPickers.jsx`. Driven in a 412px
  browser on BattleZ's host form: gender, two mixes, a group and a persona, and a RankZ minimum, no sideways scroll. Not driven: a posted
  requirement refusing a real joiner in the browser (the server tests do that).

## What each app IS: one list, a card at the top, and a test that keeps it honest

A newcomer was offered a hundred-odd tiles that read as product names. The first thing a professional asked about two of them was "is it
for editing or generating video?" and the answer was nowhere on the screen. `src/appAbout.js` is the one list (`does`, `gets`, `cost`,
`next`, optional `note`), `components/AppIntro.jsx` draws it above whichever app is open (the shell mounts it beside the app slots), and
`appAbout.test.mjs` fails if an app a newcomer is offered up front has neither a description nor a place on `PENDING`.

- **Plain words, written from what the app does**, not from its name; each is a claim about the code. A cost line never types a number
  (prices and limits are the server's) and says "Free." only where it is.
- **Nothing is a dead end:** every entry names where it leads, and the test checks each target is a real tab.
- **Video is the model entry:** VideoZ EDITS what you have (free, on the device), Video ConnectZ GENERATES a new video (costs PromptZ,
  held while it renders, handed back if it fails). Each says so and points at the other.
- **It gets out of the way:** "Got it" folds it to one line ("What is VideoZ?") and that is remembered per app on the device
  (`mcz_about_seen`). An app with no entry shows nothing.
- **Every tab has a card now** (101 of 101; `appAboutRest.js` holds the sixty that were missing, `appAboutRestVoices.js` their slang line and one line each
  for Corey, Lilith, Leemy and Polly, merged into `VOICES` and `CHARACTERS`). A cost line there says "Free." only where the app's own code says so and
  otherwise points at the one thing always true, that a price is beside the button before it is pressed. `appAboutVoice.test.mjs` fails if a card lands
  without its voices (`PLAIN_ONLY_CEILING`, now 0) or half-voiced. A new tab with no entry shows no card, which is the gap this closed.
- Driven in a 412px browser as a new member: both video cards, dismiss, reload, re-open, and the Next link. No sideways scroll.

## App guides: the "what is this app" card in Corey, Lilith, Leemy, Polly, or a voice you made

`AppIntro` has a **Read it in:** row. The choice is the server's (VoiceZ surface `guide`, `guideVoice.js`), so it follows the member
to every device and is also set in VoiceZ. It is Standard (the member's slang / emoji / explicit switches through `say()`), one of
the four characters they have added, or one of their own voices.

- **The four are written by hand** — `appAboutCharacters.js`, one line per app per voice, free, instant. Corey is intuitive (the
  pattern, where it is going; the only one with an explicit line, and only for a member the server cleared). **Lilith** is emotionally
  intelligent (names how it might feel first) and intuitive, **Leemy** is observant (says what can be seen and counted, "Here's what I
  see"), **Polly** is a twelve-year-old INFP polar bear (tentative "maybe… what if", shy, imaginative, tender; short words; a child
  character, so never explicit and never romantic). None claims to treat or diagnose anything. A line says what the plain card says and
  adds no fact; `appAboutVoice.test.mjs` holds the digits equal, the cost line untouched, no swear without the server's explicit, and
  that every app has a line in every voice.
- **Members pick which of the four they have**, in VoiceZ ("Your voices from us"). The picker on a card offers only those, then their
  own voices. Taking one out sends the places that used it back to default and says so.
- **An own voice is reworded by AI, one card at a time, on a button that states its price first** (free today / −1 🏷️, "written once
  and kept, not charged if it fails or would change what the card says"). The kept text is shown only while the plain card still says what
  it was written from (`rewriteFits`); otherwise the card is plain and the button is offered again. When the server has no model key the
  button is off and says so.
- `say()` and `stripOrnament` moved to `src/say.js` (pure, no `import.meta.env`) so node can test them; `voice.js` re-exports them.
- Driven in a browser as a Premium member: all four options, unticking two, the picker narrowing, an own voice's write row. Not driven
  against a real model (none here), so the rewrite itself is pinned by backend tests with a stub.

### Corey first, and the four in CharacterZ with their art (Corey, Dec 2026)

`guideVoice.js` assumes **Corey** until the server says otherwise, and the server defaults the App guides surface to him, so a card
reads in Corey's voice from the first open and the picker lists him first. Corey, Lilith, Leemy and Polly are every member's:
`voiceArt.js` maps each to its neon portrait (`public/icons/voice_<key>.jpg`, 512px, with the type the art prints: ENTJ, INFJ, ESTJ,
INFP) and the same art is on the picker chips, VoiceZ's "Your voices from us" cards and CharacterZ's **From us** section (the server's
`from_us`, not rows, never counted against the plan's characters). A voice with no art (Standard, a member's own) gets none rather than
a borrowed face. `voiceArt.test.mjs` fails if a file is missing. Driven in a browser: a fresh member reads Corey, four art cards in
VoiceZ and in CharacterZ, no console errors.

## Free writes voices in place of ours: four places in all (Corey, Dec 2026)

VoiceZ draws the server's `limits.shared` ({slots, kept, own, room}), `shared_note` and `give_up`; the screen decides nothing. On Free the
four from us and the voices a member writes share four places, so **New voice** reads "uses one of your four places" before it is pressed, and with
no place free it is disabled and says to leave one of ours out (the checkbox above it). An unticked character cannot be put back while the places
are full, and the tooltip says to delete one of your own first. Premium and StatZ have no `shared` and see the old count. The "what is VoiceZ" card
and its five voices say the same (`appAboutRest.js`, `appAboutRestVoices.js`). Merge the backend first: an older server sends no `shared` and the
screen reads as before. Driven in a 900px browser as a Free member: all four ticked → give up Polly → "3 of ours, 0 of yours, 1 place free".

## Promote a post: the price and the gain are on the control (Corey, Dec 2026)

`components/PromoteButton.jsx` (owner, beside Boost, public posts only), `components/PromoLine.jsx` (the "📣 Promoted — +1 🍥 for
listening 30 seconds, +2 🍥 for a comment of 20+ characters" line under a post's title, before play is pressed) and
`components/PromoOpen.jsx` (the Earn list, on the SoundCloudEngagementZ page, with a jump to each post and the member's own
campaigns). The words are `src/promoz.js` (pure, tested in `promoz.test.mjs`); every number, range and refusal is the server's
(`apps/economy/promoz.py`), so none is typed here. The start button reads `Start for −N 🍥` in ember and the stop button
`+N 🍥` in green; a member who may not earn is told why in the server's own sentence. A failed fetch of the Earn list says so,
because the member went there looking. **Ratings are not paid** and the popover says so. Merge the backend first: an older
server sends no `promo` and answers 404 to the endpoints, so the card shows no line and the popover shows its error.
Driven at 412px against the real stack (corey promotes, hostie earns): the popover states the pays line, the budget range, the balance and
`Start for −200 🍥` before the press; the card showed the "📣 Promoted +1 🍥 … +2 🍥 …" line; a real comment by hostie paid +2 🍥 and took the
campaign from 200 to 198; Stop and take back refunded +198 🍥 (balance 998). Two things the drive found and fixed: the popover was anchored to the
button and ran off the LEFT edge of a phone (it is a fixed full-width panel under `sm` now), and the Earn list showed the PROMOTER's sentence ("a budget you
put in…") to the person earning (the server serves `earn_note`, worded for the earner) with its rows crammed into one line (stacked now). No sideways
scroll, no console errors of ours (the 404s are `StorageNotice` asking the Vite origin for `/`, local only). Not seen: a listen paying (needs a real
30 s of audio), and the comment answer now carries `promo_paid` (what the server ACTUALLY paid, absent when nothing), which the screen shows as a flash and a `+2 🍥 for the comment` toast (`promoPaidLine`; driven at 412px). The listen heartbeat carries the same key, not yet shown.

### A comment's 🍥 are held ten minutes, and the promoter may decline one that isn't a comment

Corey asked how to stop people typing nonsense to farm. No AI judge (the backend CLAUDE.md says why); a comment pays **after a hold, if it
still stands**. The card says so before the press (`+2 🍥 for a comment of 20+ characters, held 10 min`), the answer after a comment says
`+2 🍥 held for 10 min, paid if your comment stands` (`promoHeldLine`; **no celebration**, nothing has arrived) or, when the server refused
it as filler, its sentence (`promo_why`: "…No 🍥 were reserved for it."). The promoter's popover lists **Comments waiting to be paid** with
who, what they said and **Decline · +2 🍥 back to you** (the comment stays on the post; the server's `hold_note` says so), and the card shows
"The promoter declined N of M comments" once any were, so declining everything to take the budget back is visible before somebody comments.
The receipt says what is held and declined (`statusLine`). Driven at 412px: nonsense reserved nothing, a real comment was held (flash text
read), the promoter saw it and declined another (budget back, comment still on the post, "1 comment declined"), no sideways scroll, no
errors. Not seen: a hold actually ending in the browser (unit-tested with the clock moved; ten real minutes were not waited). Merge the backend first.



## Pay for a membership with SpinaZ, at 100 🍥 = $1 (Corey, Dec 2026)

`components/SpinazPlans.jsx` in MembershipZ (`data-tour="membershipz-spinaz"`), words in `src/spinazPlans.js` (pure, tested). It decides
nothing: every price, period, discount, seat count and refusal is `GET/POST /api/economy/membership/spinaz/` (backend `spinaz_membership.py`).

- **The cost is on the button in ember and what it buys beside it in green, before the press** ("−1,050 🍥" / "+ StatZ until Jan 7, 2027"). A plan
  that can't be bought says why on its own row (a card plan, a lifetime seat, a downgrade) or how far short the member is, never a dead button.
  A confirm repeats the exact price and gain and says it is not refunded, because a spent 🍥 has no charge to return.
- **A 🍥 purchase is a fixed period** (30 days a month, 365 a year), not a subscription, and renewing the same plan adds to the end. Going up says
  how many days of the lower plan are not credited; going down is refused.
- **The Founding 50 discount is payable in 🍥** while a seat is left (30% off StatZ, the seat claimed by the purchase), and a member who already
  holds a seat sees the founding price on every StatZ plan. The seat banner is hidden once you hold one.
- **A failed fetch renders nothing** (an older server): the card plans above it still work. Play builds hide MembershipZ entirely (`HIDE_PURCHASES`).
- **Merge the backend first.** Driven at 412px as a free member with 2,000 🍥: the founding month took 1,050, the member became StatZ until the date
  shown, the balance read 950, no sideways scroll, no console errors.

## FunnelZ: after the account

`AfterAccount` (FunnelZ, under the activation line): median minutes from joining to the first scored take (with how many are still waiting), who was
still around a week after joining, who came on a member's invite, and who is on a paid plan today. All server counts of accounts, each with the
server's note saying what the figure IS ("seen" is the last time the app was open; "paid" is where they are now, not when they upgraded; invites SENT
are not recorded, so it is a share of joins and not a viral coefficient). `pct` null renders "—". Merge the backend first: an older server sends no
`after_account` and the block is simply absent.

## A manager, a videographer and a director are offered the free video editor

An organic join (a manager of a human-directed, generative-AI music project) asked whether VideoZ edits or generates, and came to "see if there's any way
to get a little support for our tracks". The intent chips for Manager had only Write and Collab, and Videographer and Director had no editor. Manager now
offers Promo and VideoZ, Videographer and Director offer VideoZ. The "what is this app" card for VideoZ already says it edits and does not generate.

## Owner tools: give resources from a profile, and a report queue that can act (Corey, Dec 2026)

Rendered only for the owner, and the server (`owner/grant/`, `owner/moderate/`) is the lock; the screens decide nothing and show its refusals unreworded.
`src/ownerTools.js` is the pure half (tested): request bodies, the "+500 🍥 +$2.50 💵" summary, the labels.

- **`OwnerPanel`** at the top of another member's profile modal: **Give resources** (⚡ 🍥 🏷️ and money typed in dollars, a 160-character message) with the
  gain in green on the button before it is pressed, "Costs you nothing", what the member holds now, and the server's sentence on why XP is not on the list.
  Under it, **Edit this profile's text** (name, headline, bio, location), where Save needs a reason because the member is told it. Never shown on your own profile.
- **`ModerationQueue`** in ProfileZ's support area (owner only): every open report with what it points at, and Edit, Remove or Dismiss. Edit and Remove require a
  reason; a private message appears only because somebody reported it, and one the server has locked offers only Dismiss. The log of what the owner did is one
  tap away. **A failed load says so**: the owner went looking for it, so silence would read as "no reports".
- **`OwnerCommentFix`** on every comment in PostZ for the owner: Edit as owner / Remove as owner, at any age. An owner edit reads "edited by the platform
  owner" (`editedLabel`, the server's `edited_by_owner`), here and on a message, never as the author's own edit.
- Driven at 412px as the owner against the real stack: a gift of 500 🍥 and $2.50 with a message (confirm text, balances moved), a bio edit with a reason, the queue
  showing a reported comment and a reported private message, removing the comment and editing the message, and the log listing all three; no sideways scroll, no console
  errors. **Merge the backend first**: an older server answers 404 and the queue shows its error.

## VideoZ wave 2: keyframes, ripple delete, markers, copy / paste and split-all (Vegas's Pan/Crop and edit tools)

All on the member's device and free, in `src/videoedit/` (pure and tested in `project.test.mjs`); no backend change, so nothing to merge first.

- **Keyframes (`keys.js`) animate Size, Left/right, Up/down and Opacity.** A key is `{t, scale, x, y, opacity}` with `t` seconds from the START OF THE CLIP, so moving a clip moves its animation. Between keys a value changes in a straight line; before the first key and after the last it HOLDS. A clip with no keys is exactly what it was (its own static values), so no old project changes. Up to `MAX_KEYS` (24); keys closer than 0.05 s are one key (the later wins).
- **The sliders auto-key.** Once a clip has keys, the Size / place / Opacity sliders show the picture AT the playhead and a move sets a key there (an existing key is edited; otherwise a new one holds what it looks like now with the change on top). The FIRST key on a clip plants one at its start holding the static look, so the animation begins where the clip began rather than jumping. "Stop animating — keep this look" freezes the playhead's values into the static ones.
- **A cut or a trim keeps the animation on the same frames** (`splitKeys`, `rebaseKeys`): both halves of a split meet at the same value (no jump), a start-trim plants a key at the new start holding what the picture showed there, and giving the start back shifts keys later. Sound has no picture, so audio clips never carry keys. `activeAt` hands the renderer the animated values as `anim`, and the alpha follows the opacity key; `render.js` draws with `L.anim`, so preview and export are one schedule as ever.
- **Ripple delete** (`rippleDelete`, Shift+Del or "Ripple ✂") takes the clip out and slides later clips on THAT track earlier by its length. Other tracks are not touched: rippling across tracks would cut and slide clips the member never selected (a title over the removed shot stays where it was). A clip that began before the gap never moves.
- **Markers** (`addMarker`, M or the bookmark button; `[` and `]` jump): named moments on the ruler, one per spot, snapped to by drags (`snap` reads them), editable and deletable in the chip row under the timeline, up to 50. They are stored on the project as `markers`; a project without them works.
- **Copy / paste** (Ctrl+C / Ctrl+V, "Copy" and the paste button): a new clip at the playhead on the same track (or the selected clip's track when it is the same kind), look and keyframes kept. The clipboard lives in the tab. **S with nothing selected cuts every clip the playhead crosses** (`splitAll`), as Vegas's S does.
- **Found on the way, a real dead-key bug:** the key handler ignored every `<input>`, and `startDrag` calls `preventDefault`, so after dragging ANY slider (Size, volume, fades) a click on a clip left focus in the slider and S, M, Delete and Ctrl+Z did nothing until the member clicked somewhere else. It now ignores only text fields, selects and textareas (a slider or tick box does not keep keys). Found by driving it, not reading it.
- Driven in a 412px and a 320px browser against the real stack: two photos added, a keyframe started and a second set by moving Size with the playhead on the clip (list, diamonds on the clip, "3.0s Size 150%"), M made a marker, Shift+Del closed the gap (2 clips → 1), Ctrl+Z restored it, Ctrl+C / Ctrl+V pasted (2 → 3); no sideways scroll, no console errors. **Not checked:** by eye that an exported file's animation matches the preview over a long run, on a real phone (touch-dragging the playhead), or in Safari. The playhead outside the selected clip clamps a new key to the clip's end and the button says which second it will use.
- A tester's screenshot showed VideoZ in a narrow side pane (PaneZ) with the preview empty until a clip is added; that is the empty state, not a layout fault, and the screen holds at 320px.

## JournalZ wave 3: start from a prompt or a template, and nothing already written is overwritten

`components/JournalStart.jsx` (a closed "Stuck? Start from a prompt or a template · free" section at the top of the composer, `data-tour="journalz-start"`,
hidden while an entry is being edited), `src/journalStart.js` (pure, tested). It decides nothing: today's prompt, the categories, the starters, the plan's
count and every refusal are `/api/economy/journalz/prompts/` and `/templates/`.

- **A prompt is added to the body, never replaces it** (`withPrompt`): into an empty entry it is the first line; after words already there it goes under
  them; pressing the same prompt twice does not stack it. It is not stored or counted, and the server's note says so on the panel.
- **A template fills what is blank and keeps what is typed** (`withTemplate`): a title already typed stays, a body already typed keeps its words and the
  skeleton goes after it (once), tags merge without repeats up to the plan's tag count and never take away one already there. The flash says the entry
  "stays private until you share it", because a template carries no people, place or visibility.
- **Save the entry as a template** states "free" and the count ("0 of 3 templates of your own") before it is pressed; a NEW name at the count disables the
  button and says why and what the next plans keep, while a name you already have stays enabled (saving over it is always allowed). Starters are marked free
  and not counted. Delete confirms and says entries made from it are untouched.
- Driven at 412px against the real stack as StatZ and as Free: the prompt added after typed words and not stacked twice, category and Another, a starter
  used over a typed body (words kept, skeleton added, title set), four saves (Free: the fourth disabled with the plan sentence), a delete; no sideways scroll,
  no console errors of ours. **Merge the backend first**: an older server answers 404 and the section shows its error only once opened.

## Every count is the server's, and now every count is 3 / 6 / 12 (Corey, Dec 2026)

JournalZ's tags, people, attachments and entries a day, the widgets open at once, your own groups, embeds per post, characters,
OCC projects and the daily submissions are Free 3 / Premium 6 / StatZ 12. Nothing here types any of them: each screen reads the
server's number (`limits.tags`, `limits.people`, `embed_limit`, `widgets_open`…) and says it beside the control. A member whose
old entry holds more than the new number keeps all of it (the server's `held_cap`), so the composer shows the entry's own tags
and people in full and only refuses ADDING past the number. Merge the backend first: until it is live the old numbers are still
served and the screens simply show them.

## Witchcraft's Performance panel: pads launch loops in time, and a performance goes on the timeline

`src/daw/PerformancePanel.jsx` (window `perform`, beside Loops) is Mixcraft's Performance Panel on the shared engine; `src/daw/launch.js` is the whole of
its logic (pure, `launch.test.mjs`). Twelve pads each hold a loop from the library in the session's key and tempo.

- **A press books, never fires.** It starts (or stops) on the next bar, 2 beats, beat or right away (the member's choice), so everything lands on the grid.
  Pressing a booked pad cancels the booking; a loop replaces the other loop of its family on the same line. The pad shows queued / playing / stopping and says
  "starts next bar" before anything sounds. Everything is a list of `{pad, at, on}` events in beats; the pads, the sound and the timeline read that one list.
- **Pads are the tier's shared count** (`imagez_layers`: Free 3, Premium 6, StatZ all 12), and the loops follow the library's own ladder. Locked pads say so.
  Free, on the device; nothing is uploaded and nothing is charged, so there is no daily count to state.
- **Record performance** keeps what is launched from the next bar line; **Put N clips on the timeline** tiles each pad's own 4-bar buffer to the length it played,
  so the timeline is the loop that was HEARD, not a second render, at the playhead plus the clip's offset, one track per pad. Each clip is its own Undo step.
- **The clock keeps its tempo.** If the session tempo changes while it runs, the pads stay at the running tempo until Reset clock, and the panel says so.
- Not built (the compare row says "in part"): scenes (a row of pads launching together), and launching from a MIDI controller or the computer keyboard.
- Driven in headless Chromium: pad press booked for the next bar, playing, a second pad queued, stop recording, two clips placed (the bass starting at bar 3) on two tracks,
  no page errors. **Not heard by ear**; timing is booked on the AudioContext clock.

## Fruity Möbius's Slicer, and opening a session in another DAW

**Slicer** (`src/daw/SlicerPanel.jsx`, window `slicer`; the logic is `slicer.js`, tested): Fruity Slicer's idea. A file, or the clip selected in the Playlist, is cut into up to
`MAX_SLICES` (16) slices, by equal parts or at its hits (the hit detector is `transients.js`; more hits than 16 widen the minimum gap until it fits, and none is one whole slice,
never an invented cut). A 16-step grid plays the slices in any order (click a step to cycle slices, right-click backwards), with Original order, Reverse, a seeded Shuffle, swing and
"Cut each slice at the next step" (a drum loop behaves; off, slices ring out and overlap). Every slice edge is faded (1 ms in, 4 ms out), so a cut is never a click. "Fit to N bars"
changes playback SPEED, so pitch follows, and the screen says so beside it. Send to the Playlist renders 1, 2, 4 or 8 bars to a WAV on its own track.
- Free at every tier and on the device: the recording is never uploaded and the original is never changed. The 16-slice and 60-second bounds are the engine's, not a tier's.
- Driven in headless Chromium: a generated loop sliced into 4, reversed, played (step highlight moved), sent, and the clip landed on the Playlist. Not heard by ear; the compare row says "in part" (no keyboard-mapped sampler, no time-stretch).

**Open this session in another DAW** (Workspace header, beside "Copy in from another DAW…"): saves the session now, then hands `{sessionId, copy: true}` to the chosen DAW, which opens it as a NEW session named
"… (from X)". The original is never moved or changed, and the audio is shared by id, so nothing is duplicated. What travels is the session (tracks, clips, effects, automation, markers, tempo map); a DAW's
own extras (the Channel Rack's patterns, the Slicer) are kept in that DAW and do not. Disabled on a blank session and while recording.

## Live patterns: a Playlist clip that stays linked to its Channel Rack pattern (Fruity Möbius)

"Place on the Playlist · live" (Channel Rack) puts a pattern at the playhead as a clip that FOLLOWS the pattern; "Send as audio" is still the plain recording. The engine still plays regions over
audio, so a live clip is a region over a render of its pattern with a link, `region.pat = {id, bars, bpm, hash}`, and the session carries a snapshot of each pattern it uses
(`session.patterns`, up to 16, `patlink.js`). `livepat.js` (pure, tested) decides when a render is stale: the pattern's notes or swing changed (`patHash`: a rename is not a change), or the tempo
where the clip sits moved. `Workspace` re-renders after 700 ms of quiet, once per (pattern, bars, tempo) however many clips share it, and swaps every clip's audio.

- **Housekeeping is not an edit.** The snapshot update and the swap use `put`, not `commit`, so they add no Undo step (a step would just be put back by the next pass). Placing a clip, "Make it audio" and
  every other change are ordinary Undo steps. It waits while playing or recording, and a render that failed is remembered and not retried in a loop (the clips keep their last sound and say so).
- **The rack wins for a pattern it holds** (same stable id; racks gained ids, older ones get them on load, a copy gets a new one). A session opened in another DAW or on another device carries its snapshots, so
  "Edit pattern" on a clip brings the pattern into that rack (`adoptPattern`; a full rack of 8 says so and changes nothing).
- **A link only lives while its snapshot does** (`cleanSession` drops a `pat` whose pattern is gone: still audio, never broken). A trimmed clip keeps its trim, clamped to the new length. "Make it audio" keeps the sound and cuts the link.
- Free and on the device; nothing is uploaded. Driven in headless Chromium: placed live, toggled a step, the clip's audio was re-rendered by itself (new source, old one pruned, one clip), Edit pattern returned to the rack.
  **Not heard by ear.** Not built: a clip longer than its pattern render (place again or Repeat), per-clip variations, FL's song/pattern mode switch (still "not yet" on the compare list).
- **Razor edits (engine only, not on a screen yet):** `session.js` also has `cleanRazor`, `razorSplit`, `razorCut`, `razorRipple` and `razorTouches` (Reaper's area edit across tracks and time), tested in `razor.test.mjs`
  and called by nothing, because the drag-to-draw UI is not built. Azrael's compare row stays "not yet" until it is.

## Who made what: part labels on any work, confirmed by the member named

Backend first (`apps/economy/partcredit.py`; its CLAUDE.md has the rules). `src/daw/partby.js` (pure, tested) is the label model: `track.by` / `region.by` = `[{u, role}]`, up to 8 a part, kept in the session
(`session.js` cleans them; a part with none carries no key), roles from the server's closed list. **A label is the owner's declaration and says "not sent yet" until asked, "waiting for them" until the member
answers, "confirmed" or "declined" after** (`labelState`), so a screen never shows a name as the maker on the owner's word alone; `confirmedPeople` is what an app may treat as people.

- **`components/PartLabels.jsx` is generic** (`app`, `work`, `parts: [{key, name, by, onChange}]`): the DAWs mount it first (every track and the selected clip, in "Who made what" beside Project details), and
  CollabZ, BattleZ or any other app can hand it its own parts. It decides nothing: the 8-a-part, waiting and daily bounds, the age wall and every refusal are the server's and shown unreworded
  (driven: an unknown username came back "No member has that username." beside the one that was sent). Sending is one press ("Ask N to confirm · free"), says nothing is charged, and is disabled until
  the work is saved on this device (a blank session has nothing to point at).
- **`components/CreditsWaiting.jsx`** is the other half: credits waiting on ME with **Yes, that's me / No**, and the ones I confirmed with **Take it back**. It sits at the top of every DAW, CollabZ and BattleZ, renders
  nothing when nothing waits or the fetch fails (the member did not ask for it), and says the server's note: naming is not consent, a credit changes no rating, royalty or price.
- A copy of a session keeps its labels but has a new session id, so its credits must be asked again; the statuses belong to the work they were sent for.
- Driven in headless Chromium against a mock of the endpoints: named two members, sent (one accepted by the mock, one refused with the server's sentence), answered a waiting credit, no page errors.
  **Merge the backend first.** Not built: CollabZ filling a deal from confirmed credits, BattleZ and the coach reading them (`accepted_for` is the seam).

## Azrael's razor: draw one area across tracks and time, then do one of four things to exactly it

`workflow.razor: true` (Azrael) adds **🪒 Razor** beside the edit modes. With it on, a transparent capture layer sits over the lanes (so it works over clips
and automation too) and a drag marks ONE rectangle: its time range is where the pointer went, its tracks are every lane the drag crossed
(`razorIds`, read off the lanes' own rectangles, so comp rows and automation lanes never confuse it). The area is cleaned and snapped by the screen
(`cleanRazor`, `snapIf`) and shown as an amber band on each track it covers. **Nothing moves until a button is pressed**, and the bar says first how
many clips are inside and how many an edge cuts.

- **✂ Cut at edges** (`razorSplit`), **🗑 Take out** (`razorCut`: leaves the gap, clips across an edge keep their outside part) and **🔁 Set as loop**
  are free. **⌫ Ripple out** (`razorRipple`) closes the gap on THOSE tracks only and counts as a ripple against the day's Pro Tools edits, stated on the
  button (`proOk` before, `proRecord` after, so a refused one costs nothing).
- Every one is an ordinary Undo step. Cut at edges keeps the area so the next button can use it; the other three clear it.
- The engine was already merged and tested (`razor.test.mjs`); this is its screen. Azrael's compare row is "yes", proved by the workflow flag.
- Driven in headless Chromium: two clips, a drag across both tracks marked two bands, the bar read "2 clips, 2 cut by an edge", Take out cleared the
  area, no page errors. **Not checked:** by ear, touch dragging on a phone, Safari, or a razor on a session with comp lanes open.

## Trump Toupee's clip launcher: the Performance panel with scenes, and honest about what it launches

`workflow.launcher: true` opens the Performance panel as **Launcher**: three scene rows by four columns of pads. Each column is a track that plays ONE
clip at a time (a pad replaces whatever else plays in its column), and **▶ Scene N** (`launchScene`, pure and tested) books every pad in its row on the
chosen line (next bar, 2 beats, beat or now). A pad already playing keeps playing, so a scene never stops anything by being pressed again; Stop all does.
Everything else is the Performance panel's: pads are the tier's shared count, loops are made on the device in the session's key and tempo, a recorded
performance goes to the timeline one track a pad, free.

- **What it launches is loops the engine makes, not the member's own recorded clips**, so the compare row is "part" and says so. Launching your own takes
  needs a per-clip loop region and a slot model on tracks; not built.
- Not built: modulators, the Grid, nested device chains (Trump Toupee's other "no" rows).
- Driven in headless Chromium: Launcher tab, three scene buttons, Scene 1 booked all four pads, no page errors. Not heard by ear.

## Intuition's Session Players: a bass and a keys player that follow the Songwriter's chords

`src/daw/players.js` (pure, `players.test.mjs`) and `SessionPlayers.jsx` (window `players`, shown as "Session Players"). Pick Bass or Keys, a style, and
**Busy** and **Hard** (three steps each); the player plays the progression the Songwriter has saved (`mcz_song_<app>`, read each render, so a change
there is followed), hear it looped, and **Send to Tracks** renders it, times through, to its own track at the playhead. Free, made on the device.

- **Deterministic, like the Smart Drummer**: the same settings always give the same part, so what is heard is what is sent.
- **Nothing outside the key.** Every note is one of the chord's own notes; the walking bass's last beat steps ONE semitone into the next chord's root, from the
  side it is on. Busy only ever adds notes (a tested property), and the simplest setting still plays on every chord. A chord of 8 beats plays the bar twice, of 2 beats half.
- **Compare row is "part"**: bass and keys only (no strings or guitar), and they follow chords the member picked, not a song they recorded. The Songwriter's
  own synth plays them (`synthNote` is exported from chords.js for it).
- Driven in headless Chromium: the Session Players tab, Hear the bass playing, Keys sent to a track. Not heard by ear.

## Lilith wave 1: due dates, checklists and search on the task panel

`components/LilithTaskParts.jsx` (`DueField`, `Checklist`) sit in the opened task, `src/lilithTasks.js` (pure, tested) words them.
The server decides: what is late (`overdue`), the day (`due_day`), every ceiling (`limits.checklist_lines`) and every refusal, shown unreworded.

- **A due date shows what is late and pays nothing**, and the field says so. A row shows "Due tomorrow" / "Due 3 days ago" (ember only
  when the SERVER says `overdue`; a finished task is never red) and "☑ 2/5".
- **A checklist step pays nothing and finishing them does not tick the task**; the control says both before anything is added. The
  count ("2 of 12 lines") is the server's; at the ceiling it says what is there stays.
- **Search runs over every list** (title, note and checklist lines, every word, the Trash left out) and each hit says which list it is in.
  Upcoming reads soonest-due first, undated last.
- Driven at 412px as Free: a task, a past due date (ember "Due 2538 days ago"), two steps with one ticked (row shows ☑ 1/2), search; no
  sideways scroll, no console errors. **Merge the backend first**: an older server sends no `checklist`, so the panel shows an empty list
  and Add answers its 404 sentence.

## Lilith wave 2: When, and repeat, on the task panel

`WhenField` (`components/LilithTaskParts.jsx`, above the due field, `data-tour="lilith-when"`) is a When date and a Repeat select. `src/lilithTasks.js` only words them (`whenText`, `repeatLabel`,
`repeatHint`, `nextText`); every rule, the cadence list, the plan's count (`board.when`: `repeats`, `repeating`, `repeat_limit`) and every refusal is the server's.

- **It states what it costs and pays before it is touched**: "Free" and the server's sentence under each control. The repeat note says a copy pays XP and no 🍥, and the row's gain
  (`pays`) already shows no 🍥 on a copy.
- **A row shows `⏳ Starts in 3 days` and `🔁 Every week`.** Upcoming now sorts by the day a task comes up (its When date, else its due day, undated last).
- **Ticking a repeating task names the copy** ("Next one is in Upcoming for 2026-12-24") in the paid line, from the server's `next`.
- **The Repeat select is only offered for a task you wrote** (`source: self`, no action); a task that points at an action is a routine's job and the server refuses it anyway.
- Moving a task into Upcoming on or after its start day clears the start; the server's `start_cleared` sentence is shown under the control.
- Driven at 412px as a Free member: a When date three days out and Every week set on a task, the panel text and the "1 of 3 repeating tasks" count, the row chips in Upcoming, a tick naming the
  next one (start + 7 days) with `+10 ⭐` and no 🍥; no sideways scroll, no console errors. **Merge the backend first**: an older server sends no `when`, so the panel shows neither control.

## Lilith wave 3: Remind me, on the task panel

`RemindField` (`components/LilithTaskParts.jsx`, under the due date, `data-tour="lilith-remind"`), words in `src/lilithTasks.js` (`remindBody`, `hourBody`, `hourLabel`, `remindText`, `remindHint`). It decides
nothing: the modes (`when.reminds`), the plan's count (`reminding`, `remind_limit`), the note and every refusal are the server's.

- **The cost and gain are on the control before it is touched**: "Free." and the server's note (it only tells, pays nothing, goes from the hour you pick in your own time, never on a later day) and the count
  ("1 of 3 tasks with a reminder").
- **A reminder with no date shows why it is resting** ("needs a due date" / "needs a When date", amber) instead of a time that will never come; choosing a mode without its date shows the server's refusal unreworded.
- A row shows `🔔 2026-12-20` (or `🔔 needs a date`). At the ceiling the server's 402 sentence says every reminder keeps firing and one can be turned off to make room.
- The notification is labelled "Task Reminder" in the notifications panel. Merge the backend first: an older server sends no `when.reminds`, so the control is simply absent.

## Lilith wave 4: end a repeat, or count it from the tick

Under Repeat in the task panel (`WhenField`, `data-tour="lilith-repeat-refine"`): a checkbox "Count the next one from the day I tick it, not from the schedule" and an **Until** date. Words are `afterBody`, `untilBody` and
`untilText` in `src/lilithTasks.js`; validity, the "that was the last one" sentence (`repeat_ended`, shown beside the tick's pay line) and whether this tick is the last (`repeat_last`) are the server's. The line under the
controls says "Free" and that an end date never pays anything. The row warns BEFORE the press ("Ticking it is the last one…", amber). They appear only while a repeat is set. Merge the backend first: an older server ignores both fields.

## Lilith wave 5: projects

`ProjectBar` (filter chips above the list plus "Manage projects", `data-tour="lilith-projects"`) and `ProjectField` (a Project select on the task panel), both in `components/LilithProjects.jsx`; words in `src/lilithTasks.js`
(`projectBody`, `projectCounts`, `projectHint`, `inProject`). The plan's number, the note, the counts and every refusal are `board.projects` from the server. Progress is two counts ("3 of 7 done"), never a percentage. A task
added while a project is selected joins it; a row shows `📁 name`. Deleting one confirms and says its tasks stay. Merge the backend first: an older server sends no `projects` and the bar renders nothing.

## Lilith wave 6: a repeat can be counted

Beside the Until date in the repeat refinements (`data-tour="lilith-repeat-refine"`) is a "times" box (`timesBody`, sent on blur, so typing 10 is one request, not two). The sentence under it (`untilText`) says "Repeats 3 times in all, this one included" and, on the last one, "Ticking it is the last one" BEFORE the press. Validity (1-365, whole numbers) and every refusal are the server's. Free; pays nothing. Driven at 412px: a count of 1 read "this is the last time", 400 was refused with the server's sentence, no sideways scroll. Merge the backend first.

## FormulaWon's chord strips and Live Loops (GarageBand's Smart Instruments and Live Loops)

- **Chord strips** (`ChordStrips.jsx`, window `strips`; `strips.js` is pure and tested): seven strips, one per chord of the chosen key (it opens on the Songwriter's
  key and mode). Tap one and it sounds on the Songwriter's synth, with a root bass under it if ticked. **Record chords** keeps the taps: each snaps to the nearest beat,
  two taps on one beat are one chord (the later wins), a chord lasts until the next and the last to the end of its bar (`eventsFromTaps`, `withLengths`, `totalBeats`).
  **Send to Tracks** renders every chord through the Session Players' keys part (style, Busy, Hard) for exactly its own length (`renderEvents`) to its own track at the playhead.
  Free, on the device. **No click plays while recording yet**; the readout counts beats, and the screen says so.
- **Live Loops** is the Trump Toupee launcher on FormulaWon (`launcher: true`, window `perform` named "Live Loops"): scenes and one clip a column. Same limit as there: it launches
  loops the engine makes, not the member's own recorded cells, so both compare rows are "part".
- Not built: guitar, bass and drum strips (keys only), a metronome while recording, touch keyboard and on-screen drum pads, amp and pedal modelling.
- Driven in headless Chromium: seven strips, three chords tapped in time and sent (a track named for them), three scene buttons in Live Loops, no page errors. Not heard by ear.

## Studio Dragon's scratch pads: another arrangement of the same song, kept beside it

`workflow.scratch` (Studio Dragon) adds `ScratchPads.jsx` above the arrangement. A pad (`scratch.js`, pure, `scratch.test.mjs`) is a named copy of the
ARRANGEMENT only — tracks, sections, markers, loop — stored on the session as `pads` (at most `MAX_PADS` 8, the engine's bound, not a tier: each is a copy of
the tracks). The sound is shared by source id, so `pruneSources` also counts what pads use, or editing the live song would silently empty a pad.

- **Opening a pad swaps it in and keeps what it replaced** as its own "Before …" pad, unless a pad already holds that arrangement (looking never loses work).
  Both save and open are ordinary Undo steps. Free; nothing is charged, and the screen says so beside the buttons.
- Pad contents are kept by `cleanSession` only when well formed (a snapshot with tracks), so a hand-edited session cannot smuggle junk through a reload.
- Compare row "Scratch pads" is "yes", proof `{flag:"scratch"}`. Still not built for Studio Dragon: Melodyne-style note editing, the Show page.
- Driven in headless Chromium: saved two pads, opened the first (the live arrangement was already a pad, so none was added), no page errors. Not heard by ear.

## Lilith wave 7: headings inside a project

In "Manage projects" each project row has its headings (add, rename, delete; `Headings` in `components/LilithProjects.jsx`, `data-tour="lilith-headings"`), with the server's note and "N of 12 headings in this project" before anything is added. The task panel gets a **Heading** select beside Project once the project has any; a row reads `📁 Album › Mixing` (`whereText`). A heading is a label: free, pays nothing, and deleting one keeps its tasks (the confirm says so). Moving a task to another project drops its heading, which the server does; the screen only shows the answer. Driven at 412px: a heading added to a project, a task put under it, the row chip, no sideways scroll. Merge the backend first: an older server sends no `headings`, so the select and the headings list are simply absent.

## CollabZ reads confirmed credits: a name to pick, never an amount

`components/CrewPicker.jsx`, under the partner box on the new-deal form (`data-tour="collabz-crew"`), draws `GET /api/economy/partcredit/crew/` (backend
`partcredit.crew_for`): the members who CONFIRMED a credit on the caller's own work, newest first, one chip each with what they did. A tap fills the partner
box and nothing else.

- **It fills a field and decides nothing.** They still accept the deal (naming is not consent), and no credit sets what anyone is paid or who funds: money
  stays the members' agreement. The server's note says so beside the chips.
- **Only the owner's own credits, only confirmed ones, minus anybody they may not contact** (blocks, the age wall). A pending or declined credit is not offered.
  A work id is a string the client chose, so there is no reading anyone else's credits by guessing one.
- A failed fetch or an empty crew renders nothing. Merge the backend first: an older server answers 404 and the row is simply absent.
- Not built: BattleZ showing credits on an entry, the coach reading them (`accepted_for` is the seam).

## BattleZ shows who made an entry, as they confirmed it

`components/EntryCredits.jsx`, under each entry's work (`data-tour="battlez-credits"`). Everyone sees `entry.credits` (backend `partcredit.credits_for_items`: one query
for all the entries on a battle, confirmed credits only, never a member the viewer blocked or may not contact): "With @sam produced · confirmed by them". The entry's
owner also gets "Credit who helped · free": a username and a role, which only ASKS (`app: "battlez"`, `work: <entry id>`, `part: "entry"`). Nothing shows until the member
named confirms, and the line says so before the press; the same `CreditsWaiting` at the top of BattleZ is where they answer.

- **A credit changes no score and not the result.** Judging still reads the item's own ratings; the credit is a statement. The line says so.
- Renders nothing when nobody confirmed and the viewer is not the owner. Merge the backend first: an older server sends no `credits` and the owner's ask still works.
- Not built: the coach reading confirmed credits.

## Lilith wave 8: areas above projects

In "Manage projects" (`components/LilithProjects.jsx`, `data-tour="lilith-areas"`): add, rename and delete areas, and an **Area** select on each project row; chips read `Work › Album` (`projectLabel`). Words in `src/lilithTasks.js` (`areaBody`, `areaHint`). The plan's count, the note and every refusal are the server's (`projects.areas`, `areas_limit`, `areas_note`). An area is a label: free, pays nothing, moves nothing; deleting one keeps its projects and tasks (the confirm says so). Driven at 412px as StatZ: area added, a project filed under it, the chip, no sideways scroll. Merge the backend first: an older server sends no `areas`, so the controls are absent.

## Lilith wave 9: headings move up and down

Each heading in "Manage projects" has ▲ ▼ (`moveBody`, `PATCH lilith/headings/<id>/ {move}`); the first can't go up and the last can't go down (disabled, not hidden). The server renumbers and answers; the screen reloads the board. Free, pays nothing, reorders labels only. Merge the backend first: an older server ignores `move` and answers a 400 for the missing name, which the manager shows.

## Lilith wave 10: tasks move up and down inside a project

With a project picked in the filter bar (and not searching), each open row shows ▲ ▼ (`taskMoveBody`, `PATCH lilith/tasks/<id>/ {move}`). The list is drawn by `byPosition`, a stable sort on the server's `position`, so tasks never moved keep the order the server sent. The first row's ▲ and the last row's ▼ are disabled. Free, pays nothing, reorders only. Merge the backend first: an older server ignores `move`. Driven at 412px: Alpha up and Gamma down changed the order as expected, no sideways scroll, no errors.

## Lilith wave 11: a task straight in an area

The filter strip gains a `🗂 <area>` chip per area (`inProject` reads `area:<id>`: the server's effective `area`, so a project's tasks count too). The task panel gets **Area** (`AreaField`, `data-tour="lilith-task-area"`) for a task with no project; a task in a project says "In the area X, through its project" instead of offering a second place. A row shows `🗂 X` only when the task holds the area itself (`areaChipText`; a project's task already shows its project chip). Adding a task while an area chip is picked puts it in that area. Free, a label only, pays nothing. Merge the backend first: an older server sends no `area` on tasks and ignores it on save. Driven at 412px: area chip, task added into it, chip and select read back, no sideways scroll, no errors.

## Incognito, two-factor, the OCC tabs and StyleZ (Dec 2026)

- **Incognito** (`PostZ.jsx`): a "Post anonymously" box in the composer, its note and Premium gate from `/postz/cost/` (`incognito`), never typed. An anonymous
  card draws "Anonymous" with no profile link, the author's own comments read "Anonymous", and edit/boost/promote/pin are not offered on it (the server refuses
  them; delete is). The rules and why it fails closed are in the backend CLAUDE.md. Not driven in a browser.
- **Two-factor** (`TwoFactorCard.jsx` in ProfileZ, the code box in `Login.jsx`): the server's wording throughout; recovery codes shown once.
- **OCC** (`components/occ/OccTools.jsx`): editor, console, search, TellZ and GitZ. GitZ says there is no remote and no push.
- **VoiceZ StyleZ** (`apps/VoiceZStyleZ.jsx`): every character's tone settings side by side, read from `/characterz/` and `/voicez/`. Free; edits go through CharacterZ.

## Skill split on a CollabZ deal

`components/SkillSplit.jsx` on every deal card: the contract (skill, member, agreed %), whether everyone has signed (accepting the
deal signs), each row's rating and where it came from, the share it earns now and its floor — all the server's
(`/collab/<id>/split/`). The starter edits it; the draft must show 100% before Save, and the screen says a change asks everyone to
accept again. Each row carries a SocialBar on `skill:<post>:<skill>`, which is where listeners rate that skill on the song.

## Every child app has a button to its parent (SingZ → SkillZ)

`ParentButton.jsx` sits at the top of every app that lives under a ToolZ category, above the "what is this app" card: "← SkillZ" over
SingZ, "← DawZ" over Arsenal. It opens the parent's own screen, not Home, and it is free and leaves nothing behind. `parents.js` decides
which parent: it reads `toolzMenuData.js` (the menu's list, moved out of `ToolZMenu.jsx` so the shell can read it without the menu), so
the button and the menu cannot disagree. An app under several parents shows the one the member OPENED IT FROM (remembered per tab in
sessionStorage by the menu's open handler), else the narrowest; ToolZ and GroupZ hold nearly everything and are only the answer when
nothing narrower does. A category's own entry is not its child, an app under no category gets no button, and a standalone shell gets none
(it has no ToolZ). The press goes to the group's own address (`categoryPath`).
`parents.test.mjs` pins it; every coach's parent is SkillZ. Not driven in a browser here (no backend running).

## The dock is on every page, on a phone too, and holds the tier's number of apps

PickConnectZ's strip of the member's own apps used to exist only from 640px up: on a phone the dock was four fixed tabs, so a pinned app
showed on no page at all. `appsRow` now draws the same list in a strip above the four tabs (and in the wide dock), so the two cannot differ;
the `+` opens the app list, where the pin on each tile puts an app in the dock.

The dock holds the plan's number of apps (`dock_apps` from `/limits/`: Free 3, Premium 6, StatZ 12; the lowest plan's until the server
answers). `dockSlots.js` shares those spots between three kinds: **pins** (the member's own), **most used** (default 2) and **last used**
(default 1: the app opened most recently, other than the one on screen). Defaults never take the last spot, so Free's three are one pin,
one most-used and one last-used. **Premium and above choose both automatic numbers** (steppers in the app list, kept on the device in
`mcz_dock_auto`); Free sees the defaults and is told Premium can change them. A chosen number is the member's to spend, so Premium may give
every spot to automatic ones. The steppers cannot squeeze out pins already held. Nobody loses a pin when a number moves: only a NEW pin is
refused. The floating now-playing bar and the page's bottom padding grew to clear the taller phone dock. Merge the backend first (until
`dock_apps` is served, the dock holds three). Not driven in a browser here, so the phone layout is unseen.

### The top of an app: back, forward, and the parent's own icon; and the header bubble is the member's own photo

`ParentButton.jsx` is now a row: **Back** and **Forward** (the browser's history through react-router's `navigate(-1)` / `navigate(1)`, so they agree with the
browser's buttons and the phone's back gesture; dimmed rather than hidden when there is nowhere to go, so the row does not jump) and the parent drawn
as **its own icon plus its name** (`CATEGORY_ICON_KEY`, now in `toolzMenuData.js` so the menu and this button read one list). `navReach.js` decides
whether either arrow has anywhere to go (`history.state.idx`, and whether the browser holds entries after this one: exact for back, and forward is what this page load has seen). Standalone shells get none of it.

**Forward is exact, found by driving it.** The first cut guessed forward from `history.length`, which also counts earlier page loads, so it read "yes" on every
fresh page. `navReach.js` now remembers the furthest position reached in this page load (a push ends whatever was ahead, going back leaves it ahead); after a full
reload forward reads "no" until the member goes back again.

The header's round bubble (`App.jsx`) shows the member's uploaded photo (`myAvatar.js`, read once from `/api/economy/profile/`, shared, updated by ProfileZ on upload
and removal, cleared on sign-out), else the picture from a linked sign-in (`user.avatar_url`), else the placeholder; a URL that fails to load falls back to the
next rather than showing a broken image. Driven in a 412px browser as `corey`: the parent button showed the SkillZ icon over SingZ, Back and Forward moved between SingZ and the SkillZ screen and dimmed correctly,
and an uploaded photo replaced the placeholder in the bubble; no sideways scroll, no console errors.
## Lilith wave 12: areas and projects move up and down

In "Manage projects" every area and every OPEN project has ▲ ▼ (`moveBody`, the same body headings use); the first can't go up and the last can't go down (disabled, not hidden); a finished project shows none. The filter chips follow the server's order. Free, pays nothing, reorders labels only. Merge the backend first: an older server ignores `move`. Driven at 412px: an area moved above another, two project chips swapped, no sideways scroll, no errors.

## DAW wave 2: Azrael renders every clip to its own file (Reaper's region / batch render)

`workflow.batch` (Azrael) adds **💾 Render N clips to files · ≈ X MB · free** to the edit toolbar (`data-tour="daw-batch"`); `src/daw/batchRender.js` (pure, `batchRender.test.mjs`) lists what would be rendered and names the files.

- **It is Freeze's render per clip** (`printTrack` with `fx: true` and `only: [clip]`), so a file is the clip as it sounds in the mix: effects on, `TAIL` (3 s) of reverb/delay kept, fader, pan and automation NOT printed. Muted tracks are skipped; every clip on a playing take is included.
- **Files are numbered in timeline order** (`01-Vox-Hook.wav`), names are made safe and a repeated name stays two files. At most `MAX_BATCH` (64), the engine's bound and not a plan's number; past it the screen says how many were left out.
- **They go to the device's downloads, nothing is uploaded, and nothing is charged** (no daily Pro Tools count: it changes no session). The size is on the button before it is pressed, and the message says the browser may ask once to allow several downloads. A render that fails stops and says how many were already made.
- Compare row "Region / batch render" is "yes", proof `{flag:"batch"}`. Azrael still has JSFX, scripting, surround and video as "not yet".
- Driven at 412px: a generated clip imported, the button read "Render 1 clip · ≈ 1.9 MB", one file downloaded with the right name, no sideways scroll, no errors. **Not driven with several clips** (one pipeline, several in the unit test) and **not listened to**.

## DAW wave 3: Audio to MIDI — one melody line becomes notes in the piano roll (Witchcraft, Intuition)

`src/daw/audioToMidi.js` (pure, `audioToMidi.test.mjs`) reads the pitch track `autotune.js` already makes (YIN, every 5 ms) and turns it into
`[pitch, startBeat, lengthBeats, velocity]`; `AudioToMidiPanel.jsx` (`workflow.audioMidi`, `data-tour="daw-audio-midi"`) renders the track's audio
solo (`measureTrackAudio`) and opens the result in the MIDI window as a Piano part to fix and send to a track. Free and on the device; the track is untouched.

- **One line of melody, said before the press.** Pitches round to the nearest semitone, timing is as played (quantize in the piano roll), every note
  has the same velocity because loudness is not read, and chords and drums cannot be notes. Nothing found says so ("no pitched sound" vs "no steady note");
  it never invents notes.
- **A note is 80 ms or more** (`MIN_NOTE_MS`): shorter runs of one pitch are dropped, and the same pitch either side of a gap of up to 40 ms is one note.
  A five-reading median first, so one stray reading is not a note. At most 2000 notes per conversion (the engine's bound, not a tier's).
- Witchcraft's "Audio to MIDI" compare row moves "not yet" → "in part" (proof: the `audioMidi` flag). The panel is on Intuition too.
- Driven at 412px in Witchcraft: a generated tone → the MIDI window opened with "Audio 1 (as notes)", 1 note, no sideways scroll, no errors. **Not checked** on a real sung line,
  and not listened to.

## DAW wave 4: Trump Toupee's Modulator — an LFO written into a volume or pan lane

`src/daw/modulator.js` (pure, `modulator.test.mjs`) and `ModulatorPanel.jsx` (`workflow.modulators`, `data-tour="daw-modulator"`). Pick a track, volume or pan, a shape (sine,
triangle, square, saw), a cycle length (1/16 note to 2 bars), a depth and how many bars; **Write into the lane** puts the wave in as ordinary automation points from bar 1,
replacing what that lane held in that stretch (`writeInto`; points outside stay). One Undo step.

- **It is NOT a live modulator**, and the panel says so: the points are editable in Tracks and the bounce plays them (drawn = heard = bounced), but nothing is modulated in
  real time and there are no other sources (envelopes, notes). The compare row is "in part" (proof: the `modulators` flag).
- **It is StatZ's (or the sample's)** because writing a lane is automation, the same rule as drawing one; locked shows `StatzSample`. Free of credits; nothing leaves the device.
- Depth is bounded by the parameter's range (±24 dB volume, ±1 pan); values are clamped; a square keeps its two points 12 ms apart so the lane cleaner (10 ms) loses none. 16 points a
  cycle, at most the lane's 2000.
- Driven at 412px as StatZ in Trump Toupee: 4 bars of a 1-bar sine wrote 65 points into the volume lane, no sideways scroll, no errors. **Not heard by ear**; the shape
  was checked as points, not as sound.

## DAW wave 5: Fruity Möbius's song / pattern mode — Play pattern loops one pattern, Play song plays the Playlist

The Channel Rack now has **▶ Play song · free** beside **Play pattern** (`onSong` / `onStopSong` / `songPlaying` from `Workspace`, which just calls its own `startPlay(0)` / `stopPlay`).
Pattern mode loops the rack's pattern on its own context; song mode is the ordinary transport from the start of the Playlist (live pattern clips included). **The two never sound together**:
starting either stops the other, and the song button turns into **Stop song** while it runs. No new engine and no new state; the compare row moves "not yet" → "built" (proof: the `rack` window).
Not built: FL's per-pattern song markers on the Playlist, or switching the mode from the transport bar. Driven at 412px in Fruity Möbius: Play song → Stop song → Play song, no sideways scroll, no errors. Not listened to.

## DAW wave 6: Fruity Möbius's Edison — a wave editor that never touches the recording until you put it back

`src/daw/wave.js` (pure, `wave.test.mjs`) and `EdisonPanel.jsx` (window `edison`, beside the Slicer). Open the clip selected in the Playlist, or a file; drag across the
wave to select a stretch; then Reverse, Fade in / out, Normalize (to −1 dBFS), Silence, Cut out, Keep only this, Flip polarity or Gain (±24 dB).

- **Every edit makes a NEW copy** in a history (20 deep), so Undo is exact and the input is never changed in place (tested). A selection under 5 ms is the whole recording, and the screen says which it is before an edit.
- **Nothing is changed until "Put back in the clip"**, which swaps the clip's source for the edited one as one session Undo step (the stretch/warp path); "Send to its own track" makes a new clip instead. Both are free, on the device, 24-bit.
- **Gain and Normalize stop at full scale** and silence is left alone by Normalize. Each edit states in words what it did ("Cut out … 1.60 s comes out. Undo takes it back.").
- Compare row "Edison audio editor" is "part" (proof: the `edison` window): no spectral view, no recording into it, no batch processing.
- Driven at 412px in Fruity Möbius: selected 0.80–2.40 s, Reverse, Cut out (4.00 → 2.40 s), Undo (back to 4.00 s), Send to track; no sideways scroll, no errors. **Not listened to.** "Put back in the clip" was driven afterwards: a 4.00 s clip opened from the Playlist, a stretch cut (2.40 s), Put back, and the clip read "tone (edited)" with no errors.

## DAW wave 7: Studio Dragon's Show page — the song as a few big cues, and nothing else changes

`src/daw/show.js` (pure, `show.test.mjs`) and `ShowPage.jsx` (window `show`, "Show page" in Studio Dragon). The song's **sections** become the cues; with no sections the **markers** stand in
(and the screen says so). The current cue is named large, the time to the next is counted, and **Back / Play / Next** plus a tap on any cue jump the playhead (a tap keeps playing if the song is playing).

- **It only moves the playhead and starts / stops the transport** the other windows use, so nothing in the song changes and there is nothing to undo. Free, on the device, and the screen says so.
- **No invented end**: the last cue says "Last cue — nothing after it"; before the first cue it says so. Back inside a cue's first 2 s goes to the cue before, otherwise it restarts this one (`stepTo`).
- Compare row "Show page (live performance)" is "part" (proof: the `show` window): no setlist of separate songs, no live hardware, no video.
- Driven at 412px in Studio Dragon: two sections added to an imported clip, Next moved Intro → Verse ("Last cue"), Play read "Now playing", no sideways scroll, no errors. A cue beyond the end of the audio plays nothing (the sections add 8 bars each; a 4 s clip ends first) — that is the engine, not the page. **Not listened to**, not tried with markers in the browser or on a real phone.

## Buy Energy at 80%: the price and the gain are on each pack, and only Energy is sold (Corey, Dec 2026)

`BuyEnergy` in `components/occ/OccTools.jsx` (`data-tour="occ-buyenergy"`, OCC), over `/api/economy/energy/buy/`. Each pack button reads
`−$0.80 💵  +100 ⚡` before it is pressed; a pack the wallet cannot cover is disabled, and the server's refusal says nothing was charged.
Every number and the note are the server's. On Premium and StatZ the card says adding funds gives more ⚡ per dollar than buying
here (`topup.better`). **There is no way to buy SpinaZ cheaper, or at all, here** (Corey's call). A failed fetch renders no card.
Driven at 430px as a Free member with $3.00: $3.00 → $2.20, 48 → 148 ⚡. Merge the backend first.
## Font size, colour-coded parts and rhymes, bold and italic: the rhyme pad and SentenceZ (Corey, Dec 2026)

`src/lyricStyle.js` (pure, tested) is the one look; `components/LyricStylePanel.jsx` is the control (`useLyricLook` reads/writes it, one saved look on this device,
`mcz_lyric_style`) and both screens read it: Sentence ConnectZ's rhyme pad and SentenceZ's note editor. Corey asked for SentenceZ as well as Sentence ConnectZ.

- **The tier buys PICKING, never whether.** Everyone gets font size (12–28 px) and the default colours. Premium and StatZ (`canPickColors`) choose the colour of each part
  of the song (intro, verse, chorus, bridge, outro) and each of the eight rhyme families, and make any of them bold or italic. Free sees the swatches locked with the sentence. A pick
  is KEPT if the plan lapses and the defaults show until it is back (`effective`), so nothing is lost. Junk becomes the default for that one slot, never a refusal.
- **Parts are headers, never guessed.** A line like `[Verse 1]`, `(Chorus x2)`, `Bridge:` or a bare `Outro` (headings in SentenceZ, which its section buttons add) tints everything under it until the next
  header; lyrics that merely contain the word ("I walk the bridge") are not headers. `Hook` is coloured as a chorus (SentenceZ's own button writes Hook). Lines before any header stay plain. Header lines are left out of the rhyme and syllable reading.
- **SentenceZ is decorations only** (`lyricDecor.js`, a ProseMirror plugin): the note's html, text, saves and Word/PDF are untouched. Rhyme underlines in the page need the dictionary, so they are a switch
  ("Rhyme colours in the page", off by default, loads ~0.8 MB once). In the page the rhyme families have colour only; the pad also prints each family's letter, so there colour is never the only clue.
- Font size scales body text in SentenceZ; its H1–H3 keep their own sizes. SentenceZ's toolbar already had B and I for the selected text; this adds bold/italic per PART and per rhyme family.
- Driven at 412px as Free (pickers locked, size changed to 18 px, default colours) and as StatZ (green verse, italic verse, bold rhyme A). Not driven: the Sentence ConnectZ rhyme pad in a browser (build and unit tests only), Safari, a phone.
- Not built: colours that follow a note to other devices (they are per device), per-note looks, and colours in the Word/PDF export.

## SentenceZ: font family, text colour, and find & replace (Corey, Dec 2026)

`components/NoteFormatBar.jsx` (under the toolbar, `data-tour="sentencez-format"`), `src/noteFormat.js` (pure, tested) and `src/noteFormatExt.js` (one TipTap mark, `noteStyle`).
Free at every tier: they are ordinary writing tools, and a tier that said whether somebody may pick a font would be the ladder rule's counter-example. On the device.

- **Closed on the way in and out.** Fonts are five of ours (`FONTS`: sans, serif, mono, handwriting, display; each a web-safe stack, no download) and a colour is a plain `#rrggbb`
  (`cleanTextColor`; `rgb()` is accepted because that is what a browser reports, names, urls and anything else are refused). A pasted or reloaded note's `font-family` / `color`
  are read through the same two functions, so a foreign font or a style trick is dropped rather than kept, and the note's html (and its Word file) can only ever carry ours.
- **Applies to the selection, or to what is typed next** (a mark, not a block style); "Normal" and the font menu's first row take it off again. It is written as a `<span style>` that Word reads.
- **Find & replace is plain text, never a pattern** (`findMatches`: match case, whole words, no overlaps). Next/Previous select the match; Replace does one; **Replace all (N)** states the
  count on the button and says "Undo brings them all back" (it is one editor step). Replacements keep the style of the text they replace.
- Driven at 412px as Free: red + serif on a line, "night" found twice, Replace all gave "day after day" with the style kept, Ctrl+Z brought it back; no sideways scroll, no errors. Not driven: Word opening the file, Safari, a phone.
- Still missing against Word (said honestly): font size per selection, tables, images, links, spell check, page layout, comments, tracked changes, headers and footers.

## SentenceZ: Trash and earlier versions (Corey, Dec 2026)

Backend first (`worksaves.py`; its CLAUDE.md has the rules). `src/noteTrash.js` (pure, tested) words them; `components/TrashList.jsx` is on the note list and `components/NoteVersions.jsx` in the open note.

- **Delete is "Move to Trash"** and the confirm says it can be restored for 30 days. The Trash (closed until opened, fetched then) lists what is there with when it was moved and the server's `purge_at` ("Gone on Jan 18 unless you restore it"),
  **Restore · free** and **Delete for good** (a confirm that says it cannot be undone). The days, the purge and every refusal are the server's.
- **Earlier versions** (a closed section under the rhymes, `data-tour="sentencez-versions"`): the server's note says when one is made by itself (at most every 20 minutes while writing), what rolls off and that a hand-saved one never rolls off for
  an automatic one; the count is stated before any press ("1 of 3 kept · Premium keeps 6 versions, StatZ keeps 12 versions", both from the server). **Save a version now · free** takes an optional name. Each row has Look (a preview of the text),
  **Restore** (confirm: "What is there now is kept as a version first") and Delete. A restore puts the server's data in the page and in this device's copy at the server's stamp.
- Driven at 412px as Free against the real stack: a note, a named version, a second line, Look, Restore (the page went back to the first line), Move to Trash, the Trash listing it, Restore, and it was back in the list; no sideways scroll, no errors.
  Not driven: the 20-minute automatic version in a browser (unit-tested with the clock moved), a Premium or StatZ count, Safari.
- **Merge the backend first**: an older server answers 404 to versions (the section shows nothing) and hard-deletes a note on "Move to Trash", which the confirm text would then misstate.

## SentenceZ: pin, folders, tags and a search that reads inside the notes

Backend first (`worksaves.py`; its CLAUDE.md has the rules). `components/NoteShelves.jsx` (`Shelves` chips, `Organise` editor) and `src/noteOrganise.js`
(pure, tested) on the note list. It decides nothing: which notes match, the plan's number of folders and every refusal are the server's.

- **Search reads titles, tags and the words inside each note**, plain words and every one of them somewhere, one request per pause in typing (a ticket stops a
  slow old answer overwriting a newer one). A hit in a body shows the member's own words around it. A note only on this device still matches by title.
- **Chips narrow the list**: All, ★ Pinned, No folder, each folder with its count, each tag with its count; pressing a chip again clears it. Chips only appear
  once there is something to narrow by. Folder, tag and pin filters show account notes only (a device-only note has no folder to be in).
- **Organise is a small editor under a note, free, and states the number first** ("2 of 3 folders · Premium keeps 6 folders, StatZ keeps 12 folders"). A NEW
  folder name at the number disables Save and says every folder stays; picking one you already have is always allowed. Only changed fields are sent
  (`metaBody`), through their own endpoint, so organising can never overwrite the text and typing can never undo a folder.
- ★ pins to the top and is free. Driven at 412px as Free: a note filed under "Album" with two tags, pinned, a search for "midnight" showing the body snippet,
  the folder chip filtering the list, no sideways scroll, no errors. Not driven: Premium/StatZ numbers, Safari. **Merge the backend first**: an older server
  ignores the new query and has no `meta/`, so the chips never appear.

## SentenceZ: [[links]] between notes

Backend first (`worksaves.py`; its CLAUDE.md has the rules). `components/NoteLinks.jsx` (a closed "🔗 Links to other notes · free" section in the open note,
`data-tour="sentencez-links"`) and `src/noteLinks.js` (pure, tested). Write `[[Another note's title]]` in a note; the server resolves titles to the member's own notes.

- **The panel shows both ends**: where this note points (**Open**, or amber "no note has this title yet" with **Create it · free**) and which notes link here. A line
  under it says a link follows its note if the note is renamed — the server rewrites `[[old]]` in the other notes when the name changes.
- **Create makes an empty note with that title and opens it**; nothing is created until the press. **Add a link to…** inserts `[[Title]]` at the cursor from the member's own list.
- **Opening another note from inside one fetches its account copy first** (`goNote`), so a note made a second ago, or edited on another device, never opens as an empty page over words.
- The panel re-reads 1.6 s after the text stops changing while it is open (the server reads the autosaved copy). Driven at 412px as Free: a note linking to an existing and a missing
  title, Create opened the new note, its panel read "1 linking here · Linked from Verse", a rename on the account turned `[[Chorus]]` into `[[Hook]]` in the other note; no sideways
  scroll, no errors. Not driven: Premium/StatZ, Safari. **Merge the backend first**: an older server answers 404 and the panel shows its error once opened.

## SentenceZ: links, tables and pictures in the note

`components/NoteInsertBar.jsx` under the font bar (`data-tour="sentencez-insert"`), `src/noteInsert.js` (pure, tested). Free at every tier, on the device, nothing sent. No backend change.

- **A link is closed on the way in and out.** `cleanHref` accepts only http, https and mailto (a bare `example.com` becomes https, a bare address becomes mailto); `javascript:`, `data:`, `file:` and every other scheme are refused with a sentence. The editor's own link mark uses the same function (`isAllowedUri`), so a pasted or reloaded note cannot carry one either. Links open in a new tab with `noopener noreferrer nofollow`, and a click inside the editor edits rather than navigates.
- **Select words and press Link to link them; with nothing selected it inserts the address.** The bar shows the link under the cursor and **Remove link** (the words stay).
- **Tables** are 1-12 rows by 1-8 columns (`TABLE_MAX_*`, the page's bound, not a tier's), first row a header. + / − row and column, Tab moves between cells, and Delete table confirms and says Undo brings it back. A row or column button disables at the bound and the size is stated beside it.
- **Word / PDF carry both** (`noteDocument` gained table and link styles). The note's saved html is the editor's own, so a table is stored and synced like any text.
- **Pictures** (`NoteInsertBar`, `src/noteImageExt.js`; no backend change): **Add picture** uploads through the ordinary `/api/economy/uploads/`, so the plan's per-file and storage caps decide and the server's refusal is shown unreworded; the file is in FileZ and counts toward storage, and the line beside the control says so, and that anyone with a picture's address can open it (the media route is unauthenticated, as for every post). The note stores only the server's stable `/api/economy/media/<id>/<name>` address, never a storage URL (signed ones expire). **A note can only show our own uploads:** `cleanImageSrc` drops pasted outside addresses and `data:` URIs (a tracking pixel, or a note that balloons) on paste and on reload. PNG, JPEG, WebP and GIF only (no SVG). Alt text is the member's, up to 200 characters. Remove picture takes it out of the note and leaves the file in FileZ. A failed upload adds nothing and charges nothing.
- **Not built, said plainly:** merged cells, column resizing and table styling. (Picture width, side, captions, paste and drop: see "SentenceZ wave 2".)
- Driven at 412px as Free: a refused `javascript:` link, a link on selected words, a 3x3 table typed into and grown to 4x4, a PNG uploaded and shown with its alt text, an outside image pasted (dropped) and an SVG refused; no sideways scroll, no errors. Not driven: Word opening the export, Safari.

## SentenceZ: share a note as a link or a post, and the score change is on the improve button

Backend first (`notes_share.py`; its CLAUDE.md has the rules). `components/NoteShare.jsx` (a closed "📤 Share this note" section in the open note, `data-tour="sentencez-share"`), `apps/NoteShared.jsx` (the public `/n/<token>` page, readable logged out) and `src/noteShare.js` (pure, tested).

- **A link is a copy of the plain text, said before it is made**: open to anyone with the address, shows the author's handle, pictures and tables are not in it, and editing the note changes nothing until **Update the link** (the panel says the link "still shows the older words" once the note moved on, re-asked 2.5 s after typing stops). **Take it down** is always there; trashing or deleting the note ends the page.
- **The count is stated first** ("1 of 3 notes shared as links · Premium keeps 6 links, StatZ keeps 12 links", the server's); at the number only a NEW link is held, with the sentence that every link stays up.
- **Post the words** is the ordinary PostZ path, free, with the visibility picked beside it; the line under it says how many of the post's 4,000 characters the note uses, or, when it can't be posted, the server's reason with the number. Nothing the screen sends names the words.
- **Coaching is the writing coach already below the note**; the panel says so rather than adding a second door.
- **Improve shows the score change before anything is spent** (`changeLine`, on the "Export & improve in Sentence ConnectZ" button): "Now 6.2/10 → about 8.0/10 if the fixes land", the coach's own `potential`, labelled an estimate, never invented (absent when the coach did not estimate a gain). Beside it is Sentence ConnectZ's price (`GET /api/economy/sentencez/`: PromptZ or the free daily prompt, ⚡, "only when you press Write, not if it fails"). **The real change is measured, not predicted**: re-rating the fixed words says "+0.9 since your last read (6.2 → 7.1)" (`movedLine`, from the previous read on screen). A predicted number we did not measure would be decoration.
- Driven at 412px as Free: link made, the public page read logged-in context, edit shown as stale, posted, taken down (the page then says it isn't shared); no sideways scroll, no errors. Not driven: the improve line against a real coach read (Gemini is not reachable here), Premium/StatZ counts, Safari. **Merge the backend first.**

## Lilith rewards engagement automatically: nothing to set up, a popup says why

Backend first (`lilith_engage.py`; its CLAUDE.md has the rules and the cost exposure). `components/LilithEngage.jsx` (top of Lilith, `data-tour="lilith-engage"`) lists today's standing quests for EVERY member with the gain beside each (+5 🍥), progress, "Paid today" and a **Do it →** that lands on the control; the ceiling left is stated ("15 of 20 left to earn today"). `components/LilithEarned.jsx` (mounted in the shell, asks for notifications once a minute while the tab is visible and shows a `lilith_done` one) is the popup: "Lilith paid you +5 🍥 for what you did today: make a post.", **Open Lilith** and **Got it** (both mark it read). It renders nothing on a failed fetch, and an older server sends no `engage`, so the card is simply absent. The hourly sweep means a reward can arrive up to an hour after the action, and the card says "within the hour". Driven at 412px: a post, the sweep, the popup on login, Open Lilith landing on the card with the post paid; no sideways scroll, no errors. **Merge the backend first.**

## Autosave leaves nothing to a timer (`workSave.js`, Dec 2026)

A member lost a lot of SentenceZ work. Autosave already existed (the device copy on every change, the account copy after two quiet seconds), and four holes sat under it, each now closed:

- **A long run of typing never sent.** The two-second timer restarted on every keystroke, so somebody typing without a pause kept pushing the send back. It is now two quiet seconds but never more than ten behind (`MAX_WAIT_MS`). Driven: 13 s of nonstop typing reached the account once at the ten-second mark; before, not at all.
- **Leaving sent nothing at the moment of leaving.** Closing the tab, leaving the screen or a phone putting the page away now sends what is pending (`pagehide` and unmount), with `keepalive` so the request outlives the page (`api(..., {keepalive})`; the browser caps such a body at 64 KB, above which it goes as before and the device copy holds it). Driven: words typed an instant before navigating away were on the account.
- **"A newer copy is on your account" retried three times to no purpose.** Another device wrote later, so the same stamp can never win. It now fetches that copy and puts the Restore / Keep-this-device's choice on screen, and "Keep this device's" stamps itself later than the copy it replaces, so a clock that is behind cannot lose to its own account.
- The device copy was already there for a reload, and still is; none of this changes what is stored or what a member is told before they leave (the unsent-change prompt stays).

Still true: the account refuses a note over `MAX_JSON_BYTES` (413), and a failed send says so in the bar under the note. Not driven: a second device, a phone killing the tab, Safari.

**A Save button sits at the bottom of the note (Dec 2026):** "💾 Save now · free" under the note (`data-tour="sentencez-save"`), with the bar's own status beside it ("Kept on your account · 10:13 PM"). It is `useWorkSave().saveNow`: send exactly what is on the screen now, whatever the timers are doing, stamped later than anything still pending, and say "Saving…" until the account answers. The autosave stays; this is the press a member can see working. Driven at 412px: typed, pressed, the line read Kept on your account.

## Sentence ConnectZ: lock lines, and give the writer feedback (Dec 2026)

Backend first (`sentencez.py`; its CLAUDE.md has the rules). `components/LockLines.jsx` and `src/lyricLock.js` (pure, tested).

- **Lock lines the writer won't change** (Fix my lyrics, `data-tour="sentencez-lock"`): every non-empty line of the pasted lyrics gets a tick; a repeated line is one lock and holds every copy. The sentence says what a lock does and what a failure costs BEFORE the press ("the writer will copy it back word for word. If it cannot, the run is refused and nothing is charged."), free. A lock follows its WORDS, so editing the lyrics drops a lock whose line is gone (`stillThere`). The request carries the lines (`lockedBody`); **the server enforces it** (a changed locked line is put back, a missing one refuses the run), and the result says "N locked, untouched".
- **Your feedback for the writer** (`FeedbackBox`, every kind but a coach result, `data-tour="sentencez-feedback"`): free text up to the server's `feedback_max`, with the count beside it, sent as `feedback`. It says the writer follows it as far as its own rules allow and that locked lines always win — it is direction, not a way round the rules.
- Both are kept with the form (`kept.locked`, `kept.feedback`), so a reload does not lose them.
- Driven at 412px: the lock count updated as a line was ticked, no sideways scroll, and the request carried `feedback`. **Not driven:** a full revise run with a lock against the real model (no key here; the server tests pin the enforcement with replies in the three shapes), and the lock list with a very long song. **Merge the backend first**: an older server ignores both fields, so the screen would promise a lock nothing enforces.

## Sentence ConnectZ has a Save now button under Write it

`data-tour="sentenceconnectz-save"`: "💾 Save now · free" with the status line beside it, using the same `useWorkSave().saveNow` as SentenceZ. It sends what is on the screen (words, locks, feedback) to the account at once; autosave is unchanged. Hidden in standalone shells (they keep nothing on the account) and disabled while the form is empty. Not driven in a browser.

## The owner sees where each member goes, and a beginner's first apps come from their persona (Dec 2026)

Backend first (`memberpath.py`, `MemberStep`; its CLAUDE.md has the rules). `components/MemberPaths.jsx` in FunnelZ under "What members open", owner-only (the server is the lock).

- **Per member, navigation only.** Each member with where they joined from (`joined_from`: the `?src=` channel, "direct", or "joined before this was recorded"), the tabs they opened (counts, most first), the app files they pressed download on, and a step-by-step trail when the row is opened. Who downloaded the Android or Windows file is the one list at the top. Members who joined and opened nothing are named in amber ("the ones who did not know what to do"). The anonymous "What members open" counts are unchanged and stay anonymous.
- **Client half** (`memberStep.js`, `memberStepCore.js`): `memberStep(kind, key)` is fire-and-forget and silent when signed out. Called from `persist()` in AuthContext (a `join` with `channel()` on every sign-in: the server only takes it for an account under half an hour old), `reportTabOpen` (a `tab`), and every download link (`DownloadTile`, SpecZ, MembershipZ: a `download`). **A new download link must call it.**
- **Logged-out downloads are not recorded**: there is no member to name, and a new funnel kind would be a count, not a person.
- **The privacy policy names it** (Usage & device data): which apps you open, where you joined from and which file you downloaded, owner-only, 90 days, deleted with the account.
- **OnboardZ asks for the persona first** (`onboardOrder.ORDER`: profile, then score, post, rate…; the bonus still asks only for score, post and ratings). Once there is a persona, an "Apps to start with, for what you play" card (`beginnerApps.js`, declared personas only, each with its reason, every tab checked against App.jsx by a test) answers "what do I do here"; nobody with a persona gets the defaults. Nothing opens or costs anything until tapped.
- **A take opens and shares the post made from it** (`t.post_url`, set when `TakePostView` posts; "You posted this one · Open the post · Share the post"), on every row including Other's work.
- Not driven in a browser. **Merge the backend first**: an older server answers 404 and MemberPaths shows its error only to the owner.

## PoliticZ, reminders for new members, new-post notices, and a button on every notification (Dec 2026)

Backend first (`politicz.py`, `welcome_nudges.py`, `newpost_notify.py`; its CLAUDE.md has the rules).

- **PoliticZ** (`PoliticZ.jsx`, Corey's neon art at `public/icons/profilez.politicz.jpg`): a grouped dropdown in ProfileZ ("Where I sit", "My outlook", "Something else"; the list and note are `/api/economy/politicz/`) and a filter + card chip in VybeZ. It is ReligionZ's shape and the same rule, a declaration and never a score. **Unlike ReligionZ it is PRIVATE until the member chooses**, said above the dropdown before anything is picked, and a search cannot reveal it for anybody who has not shown it. ReligionZ now draws its own art beside its header (it had an icon file and no slot).
- **Notifications carry their target** (`notifTarget.js`): the server writes `item_id` (`post:<id>`, `welcome:<step>:<tab>`, `lilith:<id>`) and the bell draws a button from it ("Open the post", "Get my score"…), never a made-up one. The author of a post is told "Your post is live" with the same button.
- **New-member reminders** (kind `welcome`, hourly `send_welcome_nudges`): in a member's first two weeks, the next step they have not done, in OnboardZ's order, at most every 12 hours and twice per step; never to someone here now. **New-post notices** (kind `newpost`): every member's bell, push OFF by default, public posts only. Both are mutable in notification settings and pay and cost nothing.
- Not driven in a browser. **Merge the backend first.**

## OnboardZ asks for notifications first; the bell opens what a member made (Dec 2026)

- **Order for a new member: notifications, then persona, then score, post, ratings, then the rest** (`onboardOrder.ORDER`). The notifications step (`OnboardZ.jsx`, only where this browser can do push and has not been told no) asks the browser's own permission when the button is pressed, never on load, and says what it is for before; the welcome bonus still asks only for score, post and ratings.
- **`notifTarget.js`** reads `item_id` (`post:`, `battle:`, `venue:`, `collab:`, `playlist:`, `lilith:`, `welcome:<step>:<tab>`) into a button; the labels for the optional profile steps say "(optional)" where the topic is sensitive. Unknown ids get no button.
- Not driven in a browser. **Merge the backend first.**

## Welcoming new members earns 🍥, and a post comes before the score in OnboardZ (Dec 2026)

Backend first (`welcome_reward.py`). A "say hi" notice opens a compose to the new member (`notifTarget`: `member:<name>`, `dm:<name>`). The server pays the welcomer when the new member replies or the welcomer rates their post; the screen decides nothing. OnboardZ's order is now notifications, persona, **post**, score, ratings (`onboardOrder.ORDER`); the bonus still asks only for score, post and ratings.

## JournalZ wave 4: On this day — what you wrote on this date in earlier years

Backend first (`journalz_insight.JournalOnThisDayView`, `GET journalz/onthisday/[?day=][&journal=]`). A fourth tab in the Calendar, counts & tags section. Own entries only, earlier years only, newest first, each with years ago, title and a 160-character snippet; a day with none says so and invents nothing. A junk `day` or `journal` is a 400. Free, scores nothing. Merge the backend first: an older server answers 404 and the tab shows its error. Not driven in a browser.

## "Apps for you" on the home screen (Dec 2026)

`components/AppsForYou.jsx`, first card on the focus home: the apps that fit the PersonaZ the member DECLARED (`beginnerApps.appsFor`, six at most), each with its reason and a button that lands on the app via `goToSpot`; no persona gets the starter four and a "Choose your PersonaZ" button. Declared, never inferred; nothing opens or costs anything until tapped. Not driven in a browser.

## BudgetZ wave 4: savings goals screen

`components/BudgetGoals.jsx` above "Month by month": goals with saved / target, a bar, Put aside / Take back, Delete (confirms; nothing else changes), and Add goal · free. The plan's count, the note and every refusal are the server's; at the number the form is replaced by the sentence that every goal stays. Merge the backend first (done). Not driven in a browser.

## Profile checklist, and vote reminders (Dec 2026)

Backend first (`welcome_nudges.checklist`, `GET economy/profile/checklist/`). `components/ProfileChecklist.jsx` in ProfileZ lists the optional aspects (PersonalitieZ, LanguageZ, NationalitieZ, birthday/ZodiacZ, ReligionZ, PoliticZ, PreferenceZ, SubstanceZ, HealthZ) as ticked or not, each unticked one with its sentence and an "Add it" button that lands on the control. `done` is a fact read from the profile, nothing is required, none of it is a score; PreferenceZ and SubstanceZ are absent for a known minor. Vote reminders (`vote_nudges.py`, hourly in `send_welcome_nudges`) arrive as a bell entry opening the battle: "🗳 Vote on …: rate both sides — +1 ⚡ a rating, free." Not driven in a browser.

## "Post this score" sits under the numbers, and the recording rides with it when it was kept (Dec 2026)

`ScoreDetails` takes `postId` and draws **📮 Post this score · free** directly under the skill breakdown (the same `PostTake` panel as the history row, opened in place). On a fresh result the id is the server's `post_take` door's; on a history row it is the take's own (not for Other's work, not in a shell without PostZ). The recording is ticked by default when the take was kept, and the post then plays it. A take that was NOT kept has no file to play, and the panel now says how to fix it for the next one ("Keep this take" before sending). Keeping by default for everybody is a privacy-policy change and was not made here.

## The CTA audit (Dec 2026): which screens were dead ends, and what changed

Method: every `apps/*.jsx` over 80 lines was searched for any door out (`goToSpot`, `handOff`, `openDoor`, `goTo`, `navigate`, `<Doors>`, `SocialBar`, links). About 30 had none or one. Many are pieces of a bigger screen (PlanRating, ExercisePicker, EquipmentFit) and are right as they are. The ones that are real standalone screens with nowhere to go were the practice tools (MetZ, TunerZ, ChordZ, DrumZ, MixEZ), BudgetZ, HealthZ, KeyConnectZ, RateConnectZ, GenreZ, BoardZ, BugZ, SpecZ, GameZ, CallZ, PersonaZ, OfferZ, MerchZ and BeatZ.

Changes from it: (1) `NextBar` (`nextBar.js`, `components/NextBar.jsx`) puts a **What next →** row under exactly those screens, built from `appAbout.next`, which a test already holds to real tabs, so there is no second list to drift; (2) **Post this score** under the breakdown on every coach result and history row; (3) **Apps for you** on the home screen; (4) the vote, say-hi and profile-checklist doors above. **Not changed:** an app that already has its own doors (coaches, PostZ, BattleZ, CollabZ) does not get a second row, because two rows of next steps is the clutter this is meant to remove. **Not audited:** whether each existing CTA lands on the control rather than the top of a screen (that needs a browser pass app by app), and the standalone shells, which deliberately offer few doors.

## JournalZ wave 5: remind me to write

`components/JournalReminder.jsx` above the Calendar section: a checkbox, an hour picker once on, and the server's note (it only tells, pays nothing, free). The notice's button opens JournalZ (`notifTarget`: `journalz:write`). Merge the backend first (done). Not driven in a browser.

## Apps for you, from PersonalitieZ and other things a member declared

`personalityApps.js`: one suggestion per DECLARED letter (a way in with its reason; neither side is better, nothing inferred, "-" gets nothing). `aspectApps.js`: languages → KeyConnectZ, birthday → ZodiacZ, nationalities → CollabZ's member filter. **Religion, politics, preferences, substances and health deliberately get no suggestions**: using the most sensitive things somebody told us to steer them to apps is not what they agreed to (a test pins it). Both render under the persona list in `AppsForYou`, each with a button that lands on the app; with no PersonalitieZ set there is a "Set your PersonalitieZ for more" button. Not driven in a browser.

## The personality test is worded for the member's PersonaZ

The test asks for `?persona=` (a logged-in member's first declared persona, or `?persona=` in the URL for a visitor) and the server words the first four statements per axis for their work (`personalityz.PERSONA_BANK`: producer, designer, writer, video, developer, manager; every other persona keeps the music wording). Ids and the side at each position are unchanged, so scoring, balance and the advanced statements are identical and a code means the same whichever wording was asked; the screen says which wording it used. Backend first.

## Anything that lists something opens it (Corey, Dec 2026)

A row that states a fact and goes nowhere is the dead end this file keeps naming. The profile checklist showed ticked items with no way back to edit
them and unticked ones with a button only; **every row is one tap now** (the whole row, "Add it →" or "Edit →", landing on the control). Also done:
MembershipZ's "App by app" names open that app, CallZ's recent calls open the other member, JournalZ's On this day rows open that day's entries.
Closed on Dec 25, 2026: BugZ (reporter, day, app, full-size picture), FunnelZ's doors, SpecZ's old list (fills the form), BudgetZ months and
categories, SentenceZ's "Your reads", DupeZ handles, LogZ and BudgetZ dates. FunnelZ's step rows are counts of anonymous browsers and open nothing. Rule for new screens: a list row is a button to where its thing lives.

### Any date opens CalendarZ (Corey, Dec 2026)

`components/DateLink.jsx` is the one control: a date a screen shows becomes a dotted link that opens THAT day in CalendarZ, the screen that gathers every date a member
holds (starts, goals, due dates, birthdays). It hands the day over (`handOff("calendarz", ..., {day})`, read by `dayFromHandoff` in CalendarZ), a junk value stays plain text, a
full ISO time names the member's LOCAL day (`dayOnly.js`, tested), and the click stops propagating so a date inside a clickable card (Sonday) does not also open the card.
Wired so far: JournalZ (entry days, On this day), Sonday cards (start and due), VenueZ start, Lilith's due. **Never put the link inside another button** (a button in a button
is invalid and fires both): give the row its own "open" control beside the date.
**Also done in the same pass:** the profile checklist, MembershipZ's app names, CallZ's recent calls, journal tags and RatingsRoyalty posts, CoachZ students (backend now sends `username`)
and the owner's TabOpens list all open what they list. **Still plain text** (not yet audited for dates): BodieZ session dates, LogZ, Measurements, ParcelPrimate schedules, BudgetZ lines.

## CharacterZ sharing: the owner gates by tier, a member shares with their groups

`CharacterZ.jsx` has a **Share** block in the editor: the owner (`can_gate`) picks Private / Free and up / Premium and up / StatZ and up;
any member with GroupZ groups ticks which of THEIR groups may cast the character. Below the list, "You can cast these" shows owner-shared
characters ("from us"), group-shared ones ("shared by @maker", never the group) and, greyed with the tier that opens them, the ones above
the member's tier. Shared characters never count against the plan's number (the count is `min_tier` empty only) and MangaZ lists them to
cast. Everything — tiers, groups, who may cast what — is the server's. **Merge the backend first** (migrations 0321, 0322).

## One cast list, and a profile on every character

`/api/economy/characterz/` returns `cast`: the member's own characters, then the owner's tier-gated ones, then ones a group-mate shared. MangaZ,
VoiceZ StyleZ, Anime ConnectZ and Image ConnectZ (`character_ids`, up to `characters_max`; a character's look goes into the prompt as data) all
cast from it — never from `characters` (own only) or their own query. A character also carries `details` (biography, appearance, characteristics,
interests, dislikes, secrets, relationship, age, religion, politics, languages, substances), declared and never scored; the options are the
server's (`details_options`). `secrets` shape what the writer knows and hides and are never sent to the people a character is shared with.

and the owner's TabOpens list all open what they list. Later in the pass: BodieZ session rows and muscle "last trained", weight logs, Measurements, Parcel Primate sent and scheduled dates. **Still plain text:** any date typed into a sentence string (a `DateLink` is a button, so it cannot sit inside a template literal or inside another button).

## DAW wave 8: the Pitch Editor — Melodyne's idea for one voice, on Autotune's own pitch reader (Dec 2026)

`src/daw/pitchedit.js` (pure, `pitchedit.test.mjs`) and `PitchEditorPanel.jsx` (window `pitched` "Pitch Editor", in EVERY DAW beside MIDI / Synth / VST; `compare.test.mjs` lists it in `SHARED_WINDOWS`).
Open the clip selected in the Playlist (or a file); the pitch `autotune.detect` reads is cut into NOTES (`segment`: a note holds until the pitch stays more than 0.8 of a semitone
away for 3 readings, one stray reading is never a note, a blip under 80 ms is left as sung and not editable, up to 800 notes), each with its own pitch to a fraction. A note can be
dragged up or down (steps of 5 cents), nudged by buttons (−1 semitone, −10 ¢, +10 ¢, +1 semitone, for keyboards and phones where dragging is hard), have its **vibrato and drift** calmed
(0% dead straight) or exaggerated (200%), or be snapped to a key and scale at an amount. The edit is rendered with the SAME TD-PSOLA the Autotune uses, so **timing never moves**, and the
correction is averaged over 30 ms at a note's edges so a move eases in instead of clicking.

- **Looking is free at every tier; changing and rendering are StatZ's (or the sample's)**, the same `daw_autotune` feature as Autotune (the backend label now names both). A locked member still sees
  the notes and plays the original, and the panel says so with `StatzSample`. Nothing is uploaded and nothing is charged.
- **The recording is never changed in place.** "Put back in the clip" swaps the clip's source through the same path Edison uses (one Playlist Undo step), "Send to its own track" makes a new clip.
  Undo inside the editor is exact (30 deep), and Snap replaces a note's earlier move (it snaps from what was SUNG, so the result never depends on the order of presses).
- **Verified, not reasoned:** a 220 Hz sine edited +2 semitones is detected at 59.0 afterwards with the length unchanged (`pitchedit.test.mjs`); in a 412px browser two notes were found, +1 semitone read A3 → A#3, Snap and Hear ran and
  Send put the result on its own track, with no page error and no sideways scroll.
- **Honest limits, said on the screen:** one voice or one melody line (no chords, duets or drums); pitch only (no per-note timing or formant control, so big moves, more than about three semitones, sound less natural); no ARA hand-off from a host.
  Compare rows: "Pitch correction" is now yes, "Flex Pitch" and "Melodyne (ARA)" are part.
- Not checked: by ear on a real sung line, a very long clip (the detector is the slow part, so only the first 3 minutes are opened), Safari, a real phone.

## SentenceZ wave 1: text size per selection, checklists, an outline, and reporting a shared note (Corey, Dec 2026)

- **Text size** (`noteFormat.js` `SIZES`, the `size` attribute of the one `noteStyle` mark, `NoteFormatBar`): a **Size** menu and **A− / A+** beside Font. A closed list (10, 12, 14, 16, 18, 20, 24, 28, 32, 40, 48 px; 16 is the page's
  own), read on the way in and out through `cleanSize` (a pasted "19px" or "huge" is dropped, "12pt" becomes 16 px) and written as `font-size:Npx`, which Word keeps. It applies to the selection or to what is typed next, and
  **merges with font and colour on the same text** (driven: Georgia + 32 px in one span). It is separate from the page-wide size in the look panel (that one scales the whole note; this one overrides it for the words picked).
- **Checklists** (`☑ Tasks` in the toolbar; TipTap's `TaskList` / `TaskItem`, nested allowed). Ticking is the member's and pays nothing. The note's saved html carries `data-type="taskItem"` with `data-checked`; **Word and PDF get ☐ / ☑ in
  front of the words** (`notes.exportHtml`), not broken checkbox markup. `@tiptap/extension-list` is imported through StarterKit's own dependency and is NOT in `package.json` (adding it hit an npm peer conflict); if StarterKit ever stops
  pulling it in, add it then.
- **Outline** (`NoteOutline.jsx`, `noteOutline.js`): a closed section, drawn only with two or more headings, one tap jumps to each heading and indents relative to the shallowest one in use. Free; it changes nothing in the note.
- **Report a shared note** (`ReportNote.jsx` on `/n/<token>`): signed-in members report, a visitor is asked to sign in; the owner's queue reads the words and can take the link down (backend `note:<token>`). The queue offers Remove and
  Dismiss for a note and never Edit (`queueActions`).
- Driven at 412px: font then size on one selection, a two-item checklist with one ticked (saved as `data-checked="true" data-type="taskItem"`), two headings in the outline and the jump landing inside "Hook", no sideways scroll, no errors.
  **Not driven:** the Report button on the public page (the unit and backend tests cover it), Word opening a checklist export, Safari, a phone. Merge the backend first: an older server answers the report's owner view without a `note` kind.
- Still not built for SentenceZ: spell check beyond the browser's, comments and tracked changes, merged table cells.

## ImageZ wave 1: three more filters and four more shapes, on the device and free

Audit first: layers, masks, selections, curves, clone/heal, text styles, actions and AI cutout were already there. The real gaps were the filter list and the shape kinds.

- **Filters** (`filters.js`): **Motion blur** (Direction in degrees, distance in px), **Reduce noise** (a median, so edges stay where a blur would soften them) and **Find edges** (Sobel on brightness, strength by Amount). They are APPENDED after the original eight, so a plan's "first N filters" ladder never changes what a tier already had (`filters.test.mjs` pins the first eight). The slider takes an optional `amountLabel` / `amountUnit`, so Direction reads as degrees and not as an "Amount".
- **Shapes** (`layers.js` `SHAPES`, `shapePoints`, `render.js`): Rounded rectangle (Corners 0-50% of the short side), Triangle, Star, Hexagon beside the original Rectangle, Ellipse and Line. Junk kinds become a rectangle; polygons are tested to stay inside their box. A project saved before this has no `corner` and draws at 20%.
- Driven at 412px: the three filters in the list, a star dragged onto the canvas, no sideways scroll, no console errors. Not driven: applying each filter to a real photo, Safari (`roundRect` needs a current browser; older ones skip the rounded shape).
- Still not built: Liquify, skew / perspective transform, content-aware fill, rulers and a grid overlay.

## Lilith wave 13: This Evening

Backend first (`lilith_evening.py`; its CLAUDE.md has the rules). `EveningField` (task panel, `data-tour="lilith-evening"`) is a checkbox that says before it is touched that it is free and only groups; for a task outside Today it is disabled and says to move it to Today first. In Today, `eveningLast` puts the server's `evening` tasks after the rest (stable, each group keeps its order) under a "🌙 This evening" heading, and only when not searching. The client decides nothing: the flag is the server's, which is false outside Today. Driven at 412px: Morning email, the heading, then Evening call; no sideways scroll, no errors. Merge the backend first: an older server sends no `evening`, so nothing is grouped. Not driven: Premium/StatZ (no count to differ).

## BodieZ wave: lift notes in the logger, and a training calendar in SessionZ

Backend first (`bodiez_notes.py`; its CLAUDE.md has the rules). `components/LiftNote.jsx` sits on every logger card (`data-tour="bodiez-lift-note"`): a saved note shows in amber on the card, "+ Note for this lift" / "Edit note" opens a box with the server's sentence (private, never changes a score, free) and a count against the server's max; Remove clears it. One read feeds every card (a module cache kept fresh by the saves made here). `components/BodiezCalendar.jsx` is a closed section above SessionZ's search: a Monday-first month, days with a finished workout marked with how many sessions, the nearest other months behind the arrows, and pressing a marked day sets the list's From and To to it. Words and grid in `bodiezNotes.js` (tested). A failed fetch of the notes renders nothing; of the calendar says so. Driven at 412px: calendar marked the 19th and 21st under the right weekday, a press listed only that workout; a note saved, survived a reload and was removed; no sideways scroll, no errors. Merge the backend first. Not driven: Premium/StatZ (no tier difference here).

## JournalZ wave 6: Where & who

Backend first (`JournalWhereView`; its CLAUDE.md has the rules). A fifth tab in the Calendar, counts & tags section lists the places you typed and the people you tagged with how many entries each is on and the last day; pressing a row filters the entry list to it (`place` / `person` in `listParams`, an `@` dropped), with a removable chip ("📍 Bristol ✕", "@sam ✕"). Rows are buttons with plain date text inside, never a `DateLink` (a button in a button). The server's note (counts, never a ranking, no coordinates) is shown as sent. Driven at 412px: three seeded entries, pressing @sam listed exactly the two that name sam, no sideways scroll, no errors. Merge the backend first: an older server answers 404 and the tab shows its error. Not built: a map.

## VideoZ wave: detach a video's sound onto its own audio track

Audit first: speed, transitions, aspect ratios, keyframes, ripple, markers, copy/paste and a frame hand-off to ImageZ were already there. The gap against Vegas and CapCut was splitting a clip's sound from its picture. `detachAudio` / `detachProblem` (`project.js`, pure, tested) and a **🔊 Detach sound** button on a selected video clip.

- **Same file, same stretch, same moment**: the new audio clip copies the source, in / out, speed, volume, fades and start, so it stays in step with the picture; the video clip's volume goes to 0, so nothing is heard twice and nothing is lost. Undo is the editor's own (one step).
- **It goes on the first audio track with room** for that stretch, else a new audio track (`addTrack`, which stops at the project's track limit and then does nothing).
- **Refused with the reason** (`detachProblem`, shown as the button's tooltip and the button disabled): not a video clip, sound already off (volume 0), no clip, or the project's clip limit. An image or title has no sound to split.
- Free, on the device, nothing uploaded. The audio clip is an `<audio>` element over the video file; the browser plays a video file's sound there. Driven at 412px with a real 3 s WebM that has a tone: the sound clip appeared on Audio 1 beside the picture, the button disabled itself, no sideways scroll, no errors. Not checked: by ear, a long clip, Safari (its handling of a video file in an audio element).
- Not built: ducking music under a voice, reverse playback, and a freeze frame as a held still (the frame hand-off to ImageZ already exists for a snapshot).

## CalendarZ wave 1: your own events, a week view, and the calendar as a .ics file

Backend first (`calendarz_mine.py`; its CLAUDE.md has the rules). `CalendarZ.jsx` gained a **Month / Week** toggle, **+ Add an event · free**, **Download as .ics · free**, and an own event reads **Edit →** (not Open) and opens the same form. Pure half in `calendarz.js` (`weekOf`, `shiftDay`, `rangeFor`, `eventBody`, `eventProblem`, `formFrom`, tested).

- **Cost and gain are on the controls**: both buttons say "free", and the line beside them says own events are private (nobody is told or invited) and that the file holds what is shown now. The server decides every refusal (title, times, the 500-event ceiling) and it is shown unreworded; `eventProblem` only saves a round trip.
- **The week view changes the window, not the rules**: it asks the server for those seven days with the same filters, and the file follows the same window and filters as the screen.
- **No times means all day.** An end time needs a start. Times are the server's local time, as the rest of the calendar is.
- Driven at 412px against the real stack: add (timed), week view, edit, download (valid `BEGIN:VCALENDAR` with the edited title), delete, no sideways scroll, no console errors. Not checked: importing the file into Google or Apple Calendar, Safari, a phone. **Merge the backend first** (done): an older server answers 404 to the form.

## SingZ coach wave 1: sing the scale, and a range expander — on the device, measured, never a rating (against Yousician and Smule)

Audit first: the coach, the tuner (`TunerZ`), the pitch detector (`pitch.js`), the scale tables (`scales.js`), BreathZ and drills all existed; what was missing was a guided exercise where the app plays a target and the device measures whether the member hit it. `components/SingScale.jsx` (a card at the foot of TunerZ, `data-tour="tunerz-singscale"`) and `src/scaleTrainer.js` (pure, `scaleTrainer.test.mjs`) are that. No backend change.

- **A measurement of one run, never a rating.** It says "5 of 8 notes held, on average 18¢ from the note" and, per miss, "42¢ sharp" or "not heard". No XP, no level, no score, nothing stored on the server and nothing uploaded (the substance rule: a tuner is not a listener; a skill number comes from the coach hearing a take, and the card says to go there for one).
- **Sing the scale**: the scale up one octave and back to the root, from any key (major, minor, both pentatonics). A note counts when held within `TOLERANCE_CENTS` (50) for `HOLD_MS` (0.5 s) with no gap over `GAP_MS`, and **any octave counts as the note** (`foldedCents`), because a bass singing the tune an octave down is right.
- **Range expander**: from a start note the member picks, one semitone at a time up or down, at most an octave (`EXPAND_MAX`), **stopping at the first note that will not hold** so nobody is pushed past it. Here the octave has to be right (`fold = false`). It reports how far the unbroken run got ("You held 2 semitones above G3, as far as A3"), keeps the best per direction in localStorage only (`mcz_range_best_up` / `_down`, a note number) and compares the next run with it ("New best", "Matches", or "N short, which is normal: range moves with the day"). It is not a voice type: the server's `confirmed_range` and class are untouched. The card says to stop if anything strains.
- The notes shown in the run are marked ✓ with the median cents or ✗, and the live cents are on the note being sung. The played tone ends before listening starts (1.2 s) so the mic does not hear the app.
- **Cost and gain on the controls**: both Start buttons say "free", and the text says nothing is uploaded or stored.
- Driven at 412px against the real stack with Chromium's fake microphone: the scale run listed real cents ("F#: 138¢ sharp"), and the range run said "The first note was not held, so nothing was measured" (the fake device's beep is not a held note), with no sideways scroll and no console errors. **Not checked:** a real voice (the pitch detector is the tuner's, which is, but no sung scale was heard here), a phone, Safari. Hold time and tolerance are judgements; both are one constant.
- Not built: following a backing track, lyrics and a pitch trace of a whole song, duets (Smule), and saving runs to the server. Those would each need a decision about what is stored.

## BudgetZ wave 5: split a line across categories

Backend first (`budgetz_split.py`; its CLAUDE.md has the rules). A scissors button beside Edit on every line opens `components/BudgetSplit.jsx` in place of the row; words and arithmetic are `src/budgetSplit.js` (pure, tested). The server decides: the sum, the part limit and every refusal.

- **What is left is on the screen while you type** ("$40.00 goes to the last part", "$10.00 short of the line's $120.00", "$10.00 over"), green when it adds up and ember when it does not, and **Split · free** is disabled with that sentence as its title until it does. A blank amount on the LAST part means "the rest" (its placeholder says so).
- **The cost is stated before the press**: free, the month's In/Out/Left do not change, and afterwards the parts are your own lines you can edit. A split line wears ✂️ and `isArrived` no longer treats `split` as an arrived line, so its amount can be edited like a typed one.
- Two parts to start, up to eight (Add a part, ✕ to remove). Nothing is sent that names a total: the server checks the sum itself.
- Driven at 412px against the real stack: a $120 receipt split to Gear $80 and Food (the rest), the short state disabled the button, both lines landed with ✂️; no sideways scroll, no console errors. Not driven: a bank-sourced line (the backend tests cover the id handling), Safari, a phone. **Merge the backend first** (done): an older server answers 404 to the split.

## CalendarZ wave 2: events that repeat, and one day can be taken out

Backend first (`calendarz_mine.py`; its CLAUDE.md has the rules). The event form gained a **Repeat** select (the server's own list and `repeat_note`, fetched once from `calendarz/events/`; an older server sends none and the control is simply absent) and an **until** day. Pure half in `calendarz.js` (`repeatLine`, `skipBody`, `isOccurrenceForm`, tested).

- **A series is edited as a series.** Pressing one day of it opens the form on the series' own first day (`series_day`), never the day pressed, and says "This is 2026-12-15, one day of a series that starts 2026-12-01. Saving changes the whole series." Without that, saving would move every day to one Tuesday.
- **Two controls for two different things, both free and both stated**: **Skip {day} only** (`POST …/skip/`, the rest stay) and **Delete the series** (the confirm says every day, past and future, goes). A plain event keeps its plain **Delete**.
- A repeating row reads `7:00 PM · 🔁 Every week` using the server's labels. The server's note (a month on the 31st lands on the last day of a shorter month, a yearly 29 February on the 28th) is under the select as soon as a repeat is chosen.
- Driven at 412px against the real stack: a weekly event made, two rows in December with 🔁, the second opened (form on the series' day, the series line), **Skip** took one day out (2 rows → 1), **Delete the series** cleared it; no sideways scroll, no console errors. Not driven: a monthly series on the 31st in a browser (the server tests pin it), Safari, a phone. **Merge the backend first** (done): an older server sends no `repeats`.

## The header's member counter opens the members list (Corey, Dec 2026)

"Clicking anything in the header should open something": the `👥 N / ● online` counter was the one header control that stated a fact and opened nothing, while the homepage's "👥 N members" pill beside the same number opened the list. It is a button now (`HeaderCounts`, `data-tour="header-members"`), and both it and the homepage pill open **one** component, `components/MembersModal.jsx`, so the two cannot show different people. It fetches `/api/auth/stats/all/` when opened (not on mount: the header is on every page), shows "Online now" first from the stats poll the header already holds, marks online members in the list, closes on Escape, ✕, the backdrop or after a name is tapped (which opens that member's profile through `openMember`). A failed fetch says so in the modal; it never reads as an empty platform.

- **It is portaled to `<body>`, and that is load-bearing.** The header has `backdrop-blur`, and a `backdrop-filter` makes its element the containing block of every `position: fixed` descendant. The first version rendered inside the header and the overlay was laid out in the header's own box: clipped, off-centre, the page showing through, and the names reported "outside of the viewport" by the browser. Any overlay opened from the header must portal out. The homepage pill never hit this because it sits in the main content.
- Driven at 412px and 1280px as `corey`: counter is a button, list opens centred with 102 members and "Online now (1)", Escape closes it, tapping a name closes it and opens the profile, no sideways scroll, no console errors; the homepage pill still opens the same dialog. Not driven: Safari, a real phone.
- The rest of the header already opened something (logo → apps, tab name → what this tab is, photo → ProfileZ, bell, sound panel, mute, language, guide, settings, log out, ‹ ›).

## ImageZ wave 2: Canvas size with a nine-point anchor, and a grid with snap (Photoshop's Canvas Size and View → Snap to Grid)

Audit first: Image size (percent), 90° canvas rotation, crop, smart guides (edges, centre, other layers) and a canvas resize on first import were already there. The gaps were **no way to make the canvas bigger or smaller on purpose** (`resizeCanvas` existed in the model and was called only when a first picture arrived) and **no grid**. Both are free, on the device, and nothing is uploaded or charged. Rulers and skew / perspective are still not built.

- **Canvas size** (`data-tour="imagez-canvas-size"`, in the Image card): width × height (1–4096, `MAX_SIDE`) and a 3×3 anchor. The picture stays pinned where the lit square is; growing opens room on the OTHER sides, shrinking cuts from them. `resizeCanvas(doc, w, h, anchor)` takes one of `ANCHORS` (`tl t tr l c r bl b br`); the two older names (`center`, `topleft`) still work and an unknown one centres, so the import path did not change. Layers are shifted, never resampled; a Background fill layer simply covers the new room, and a transparent picture stays transparent there. **Resize canvas is disabled until a size actually changes**, the card says it is free and that Undo takes it back, and the fields go back to the picture's own size afterwards.
- **It is an Actions step** (`kind: "canvas"`, `w`, `h`, `anchor`; `describeStep` reads "Canvas 1200×630"), so a recorded action can set a size. Cost, said plainly: an action replays an ABSOLUTE size, so on a differently sized picture it makes the canvas exactly that, not the same proportion (Image size is the proportional one).
- **Grid** (a checkbox in the zoom bar, spacing 8–256 px from `GRID_STEPS`, remembered on the device as `mcz_imagez_grid`): drawn over the SCREEN canvas only. Export builds its own canvas, so the grid can never be in the saved file; it is the same reason the crop shade and the handles are not. **Snap to it** pulls a moving layer's left / centre / right and top / middle / bottom onto the nearest line within about 8 screen pixels (`snapToGrid`, pure and tested), whichever edge is nearest, and shows the pink guide. On an axis where the grid is in reach it wins over the smart guides; elsewhere the smart guides still work. **Ctrl while moving turns both off**, as before.
- Driven at 412px and 1280px as `corey`: the grid's pixels tinted on a line and white off it; Resize canvas to 1400×700 pinned top-left, then to 500×500 pinned bottom-right; a drawn shape dragged with snap on landed with its right edge on the 512 line and its middle on 320 (the nearest edges, not the left edge), and with snap off moved exactly the distance dragged; no sideways scroll, no console errors. **Not checked:** touch dragging on a phone, Safari, a canvas near 4096 px.
- Found on the way, in the test and not in the app: a shape's selection handles are drawn ON the canvas, so a pixel scan for the shape's edge finds the handles. Measure along a line that misses the corners and the rotate handle.

## CalendarZ wave 3: Remind me on your own events, and the notification opens that day

Backend first (`calendarz_remind.py`; its CLAUDE.md has the rules). The event form gained a **🔔 Remind me** select (`data-tour="calendarz-remind"`), words and checks in `src/calendarz.js` (`remindProblem`, `remindChoices`, `remindHint`, `remindLine`; tested).

- **The choices, the note and the plan's count are the server's** (`reminds`, `remind_note`, `reminding`, `remind_limit` on `calendarz/events/`); an older server sends none and the control is simply absent. The count ("1 of 12 events with a reminder") and the rule ("checked once an hour, so within the hour, never once the event
  has begun, free, pays nothing") are on the control BEFORE anything is saved; at the number the hint says every one keeps firing. The meta is read again after every save, delete or skip, so the count is the count now.
- **A choice that cannot work for this start time is disabled with its reason beside it** ("1 hour before (needs a start time)", "Morning of the day (needs a start after 9:00)") and a gold line says it when a saved choice no longer fits. `remindProblem` mirrors the server's two rules so a refusal needs no round trip; the server still decides.
- **A row says it** (`🔔 1 hour before`), and an occurrence of a repeating event reopens with its series' reminder like everything else about the series.
- **The notification opens CalendarZ on that day** (`notifTarget`: `calendarz:<id>:<day>` -> "Open that day", `handOff("calendarz", …, {day})`, the same hand-off `DateLink` uses), and its kind is labelled "Event Reminder".
- **Found on the way: the header overflowed on every page.** At 412px the row held 11 controls in about 420px, so the page scrolled sideways by 24px (320px: 76px; 430px: 6px). It predates this wave, but the member-counter button added 8px of it, so it was fixed here: the header row now wraps (`flex-wrap`) instead of escaping the screen, with
  tighter gaps and side padding under 430px so it stays ONE row at 412px and wraps cleanly (a second row of icons) below that. Measured at 320, 360, 390, 412, 430 and 768px: no sideways scroll at any.
- Driven at 412px against the real stack as StatZ: an all-day event greys out the hour choices with the reason, a 08:00 start with "morning of" shows the gold line, a saved event shows `🔔 1 hour before`, the real `sweep()` fired at 18:30 in the member's zone made the notification ("starts today at 7:00 PM"), and "Open that day" landed on December 2026; no sideways
  scroll, no console errors. The 24 December event was fired with the real sweep at a chosen time, not by waiting. Not driven: a push on a real device, Safari, a Premium or Free count in the browser (the backend tests pin 3 / 6 / 12).

## VideoZ wave: ducking — the music lowers under a voice, from where the clips are

`project.js` (`duckGain`, `cleanDuck`, `setDuck`, `DUCK_DB`, `DUCK_EASE`; pure, tested in `project.test.mjs`), `videoedit/Duck.jsx` (a closed "🎚 Lower the music under a voice (ducking) · free" panel under the timeline, `data-tour="videoz-duck"`) and a `↓12` tag on a ducked track's header. No backend change.

- **It is part of the one schedule.** `activeAt` multiplies an audio track's clips by `duckGain`, so preview, live playback and export are the same dip (drawn = heard = exported, as everywhere in VideoZ).
- **A setting on an AUDIO track**: `track.duck = {by: [track ids], db 3-24 (default 12), ease 0.1-2 s (default 0.4)}`. Ticking a track in the panel turns it on; ticking nothing, or "Turn off", removes it. Sources can be audio tracks or video tracks (a video clip with sound is a voice).
- **It follows where the clips ARE, never what is said inside them**, and the panel says so before anything is ticked: there is no speech detection, and a quiet stretch of a clip still ducks. Cost of that honesty: a voice clip with long pauses keeps the music down through them; trim the clip or split it at the pauses.
- **Eased on both sides.** The music is already down when the voice starts (the dip begins `ease` before the clip) and comes back `ease` after it ends. With several voice clips the dip is the deepest of them, so a gap under two eases never pumps the music back up.
- **A muted or soloed-out source track, and a video whose volume is 0, do not duck.** A source track that is removed stops ducking (the setting is cleaned on read: unknown tracks and the track itself are dropped, numbers clamped).
- Free at every tier, on the device, nothing uploaded; it changes no clip. Driven at 412px with a music WAV and a webm with sound: tick Video 2, the sentence and the tag appear, no sideways scroll, no console errors. **Not heard by ear and not exported in the browser**: the dip is pinned as numbers (`duckGain` against `activeAt`), not as audio.
- Not built: auto-detecting speech, ducking by another track's actual loudness (would need to decode and analyse every source), a duck lane drawn on the timeline, and per-clip duck.

## The owner's charts: purple is Corey, gray Free, blue Premium, green StatZ

FunnelZ shows apps used, downloads and purchases by username (`MemberChart.jsx`, colours only in `tierColor.js`). The purple is light on
purpose: a darker one and the blue look alike to some colour-blind people, and the plan's name is always printed too. `downloadWatch.js` is
the one place downloads are noticed (every `<a download>`, on the page or not), and it sends the app and file type, never a name. It runs on
the main site only. **`ChartSharing` picks who may open `/charts`; it can never show them names.** That page gets totals from the server,
because members were told in `privacy.html` that only the owner reads what they open. Change one and change both.

## ImageZ wave 3: rulers, and guides dragged out of them

`components/ImageRulers.jsx` (the two rulers, `data-tour="imagez-rulers"`, and the dragging), `src/imageedit/rulers.js` (the tick maths, pure) and the guides model in `layers.js` (`addGuide`, `moveGuide`, `removeGuide`, `clearGuides`, `cleanGuides`, `guidesOf`, `MAX_GUIDES`), tested in `rulers.test.mjs`. A **Rulers** checkbox sits beside Grid. No backend change.

- **Guides are part of the DOCUMENT** (`doc.guides = {v: [x…], h: [y…]}`), not screen state, so every guide change is an ordinary Undo step ("Guides" in the history panel) and a **project file keeps them** (`toProject` writes them, `fromProject` cleans them: whole pixels, inside the canvas, no repeats, at most `MAX_GUIDES` 20 — the screen's bound, not a plan's). A doc with none carries no key.
- **They follow the picture.** Crop, canvas size (with its anchor), image size and a quarter turn all carry the lines with them; a quarter turn swaps the axes (a vertical line becomes a horizontal one), and a guide cropped off the canvas is gone. Turning back returns every line (tested).
- **Dragging out of the TOP ruler makes a horizontal guide, out of the LEFT ruler a vertical one**, as in Photoshop. Each guide has a small mark on the ruler: drag it to move the guide, and let go past the canvas on that guide's own axis (above or below for a horizontal one) to remove it. A bare click on a ruler makes nothing. Every guide is also a number box in the row above the picture, for an exact pixel, a keyboard or a thumb; **Clear guides** is there too. Touch dragging of a thin line is hard, which is why the number boxes exist.
- **A moving layer snaps to them** (`snap()` reads `doc.guides` beside the canvas edges, centre and other layers, and shows the pink smart guide), and **Ctrl turns it off**, as for every snap. **Guides only snap while Rulers is on**: a hidden line that pulls your layers is a surprise, so with rulers off the lines are kept but neither drawn nor snapped to.
- **Screen only.** Guides are drawn in the editor's own canvas and the ruler strips; export builds its own canvas, so none of it is ever in the saved picture. The row says so before anything is dragged, and says Free.
- The rulers lay out from the canvas's real rectangle (re-measured on scroll, zoom, resize and when the canvas changes size), so they stay true when zoomed and scrolled. Labels are canvas pixels; the step is the smallest round one whose labels sit 56 screen pixels apart, with minor ticks a fifth of a step wherever that is a whole pixel.
- Driven at 412px against the real stack: a horizontal guide from the top ruler and a vertical one from the left ruler (the row listed both with their pixels), a bare click made nothing, typing 500 moved one, dragging a mark moved the other, dragging a horizontal mark above the canvas removed it, Undo brought it back, Clear took them all; a pixel on the guide row read bluish. A shape dragged toward a guide at x=700 held its edge on the line across 8 px of dragging where unsnapped it would have moved 8. No sideways scroll at 320, 360 and 412, no console errors. **Not checked:** touch dragging on a real phone, Safari, a very large canvas, and the guide line's colour on a dark picture (it is one light blue).
- Found on the way, in the test and not the app: the fixed bottom dock covers the lower part of a tall page, so a pointer test aimed at a ruler's lower half hit the dock. Scroll the canvas near the top first.
- Not built: skew / perspective, Liquify, content-aware fill, locking guides, and snapping the crop box or a selection to the guides (only a moving layer snaps).

## JournalZ wave 7: the Trash

Backend first (`journalz_trash.py`; its CLAUDE.md has the rules). `components/JournalTrash.jsx` (a closed "🗑 Trash (N) · restoring is free" section under the calendar and counts, `data-tour="journalz-trash"`, drawn only while `trash_n` is above 0, fetched only when opened) and `src/journalTrash.js` (pure, tested).

- **The delete says what it is before it happens**: the confirm now reads "Move the entry for 2026-12-24 to the Trash? You can restore it for 30 days." and adds "The post you published from it stays up." when there is one. The bin icon's tooltip is "Move to the Trash". Nothing in the screen says "can't be undone" except the two things that really cannot be: **Delete for good** and **Empty the Trash**, each of which confirms with the number.
- **The window, the cap and every sentence are the server's** (`note`, `purge_at`, `days`); `goneLine` only turns the date into "Gone for good in 12 days / tomorrow / today" and says nothing when the date is missing. Restore is free and the answer's sentence is shown as sent.
- Rows are plain text beside real buttons (never a button in a button). A restore or a removal reloads the diary so its counts and the section's own count are the count now.
- Driven at 412px against the real stack: three entries written, one deleted (the confirm text read, the section appeared with its count), the panel listing it with its date, Restore put it back and the section went away, two more deleted and **Empty the Trash** removed both (the confirm named 2); the diary was left with the live entry, no sideways scroll, no console errors. **Not driven:** the 30-day sweep in a browser (the server tests move the clock), a Premium or StatZ difference (there is none: it is free everywhere), Safari. Merge the backend first: an older server hard-deletes on the same button, so the confirm would misstate it.

## CalendarZ wave 4: import an .ics file

Backend first (`calendarz_import.py`; its CLAUDE.md has the rules). `components/CalendarImport.jsx` beside "Download as .ics" (`data-tour="calendarz-import"`), words in `src/calendarImport.js` (pure, tested). The file is read on the device and sent to be PREVIEWED the moment it is chosen; nothing is added until the second press. Every count, reason and refusal is the server's.

- **The preview says what is in the file in plain lines**: how many will be added out of how many were read, what is already here, what came from this calendar's own file, what does not fit, and, in amber, everything the calendar cannot hold (a repeat every two weeks, an event over several days, a repeat moved to another time zone and what that costs). Reminders are said not to come in. A count of 0 says nothing.
- **The button names the number and is disabled with nothing new** ("Import 4 events · free" / "Nothing new to import"), so the same file twice reads 0 new. `importBody` sends `dry` explicitly both ways, so a preview body cannot add. Cancel throws the preview away.
- Imported events are your own: private, nobody told. A junk file is refused with the server's sentence.
- Driven at 412px and 320px against the real stack: a Google-style file (UTC gig with a reminder, a weekly series with a count and a day taken out, a fortnightly repeat, a four-day tour, an event from this calendar's own export) previewed, imported 4, the same file again read 0 new with the button disabled, a junk file refused; no sideways scroll, no console errors. **Not checked:** a file from Apple Calendar or Outlook, a very large file, Safari. **Merge the backend first**: an older server answers 404 and the control shows the error only after a file is chosen.

## ImageZ wave 4: skew and perspective, the two Free Transform moves the layer lacked

`src/imageedit/warp.js` (pure, `warp.test.mjs`), `skewX` / `skewY` / `perspH` / `perspV` on a layer (`makeLayer` keeps each only when non-zero, so a plain layer and an old project carry no new keys), the sliders in the layer panel under Rotate (`data-tour="imagez-skew"`, a closed "Skew & perspective · free" section that opens itself when any is set, with Reset). On the device, free at every tier, one Undo step per slider move like Rotate.

- **Skew is an exact shear, for every kind with a picture of its own** (image, text, shape, paint). It is applied about the layer's centre AFTER the flip and BEFORE the turn (`render.js body`), so a skewed picture then rotates as one piece. -60..60 degrees, one decimal.
- **Perspective is for IMAGE layers only, and the screen says so for the others.** A text layer's width is an estimate and a paint layer has no box, so a corner map on either would warp a guess. `makeLayer` drops `perspH` / `perspV` on any other kind, even from a hand-edited project file. -80..80 percent.
- **What the two numbers mean.** `perspH` above 0 turns the RIGHT edge away (it gets shorter, kept centred), below 0 the left; `perspV` above 0 turns the BOTTOM edge away (narrower), below 0 the top. The near side keeps its full size, so the picture never leaves its own box (a test sweeps the corners) and the plain box stays a fair guide.
- **Perspective is drawn the way a 2D canvas can**: the picture goes through a scratch canvas of its own pixels (at the layer's scale, between 1x and 2x, never past 4096), is cut into a 16 x 16 grid of triangles, and each is drawn with the affine map that carries it to where the true projective map (`squareToQuad`) puts it. The unit tests pin the maths without a canvas: corners land on corners, the destination triangles tile the quad exactly, each triangle's matrix carries its own corners.
- **The seams were found by looking, not by reading.** Two neighbouring antialiased clips do not add to full cover, so the first version showed faint diagonal hairlines through a solid colour. Each triangle's clip is scaled 1.25 about its own centre (`GROW`) so neighbours overlap by about a pixel; a rendered check of a red picture under 60% perspective is solid.
- **Cost, said on the control:** selection handles, move-picking and snapping still use the layer's plain box (they already ignore rotation), so a heavily skewed or warped layer is grabbed by where its box was. Not an Actions step (an action would replay an absolute shear on a differently sized picture).
- Driven at 412px in a real browser: a barred test picture under perspective 60 converged toward the shortened edge with widening near stripes (the projective rule, not a linear one), skew 40 moved the first red column from 7px near the top to 74px near the bottom, Reset appeared only while something was set, no sideways scroll, no console errors. **Not checked:** a very large picture (the 4096 cap), touch dragging, Safari, text or shape layers in the browser (skew on them is the same transform and is unit-covered by the model test only).
- Still not built for ImageZ: free corner-dragging of a quad (the sliders are the control), Liquify, content-aware fill, locking guides, snapping the crop box or a selection to guides.

## VideoZ wave: Freeze frame — hold one frame of a clip, spliced into the timeline

`project.js` (`freezeFrame`, `freezeProblem`, `FREEZE_SECONDS`, `cleanFreezeSeconds`; pure, tested in `project.test.mjs`), `render.js` `grabFrame`, a **🧊 Freeze frame** control with a length box under the selected video clip (`FreezeFrame` in `Inspector.jsx`, `data-tour="videoz-freeze"`), handler `freeze` in `VideoZ.jsx`. Free, on the device, nothing uploaded. Vegas and CapCut both have it; VideoZ had only "Frame → ImageZ", which takes the composed preview out and puts nothing back.

- **One project change, so Undo is the editor's own.** The clip is cut at the playhead, a still of 0.5-10 s (default 2) is laid in the gap, and the second half carries on from the frame the still was taken at. A test pins the exact result (video 0-4, still 4-6, video 6-12, next clip 12-18) and that the original project object is untouched.
- **The frame is the CLIP's own pixels** (`grabFrame` opens the clip's file, seeks to `in + (playhead - at) x speed`, draws it at its own size capped at 1920), never the composed preview, so a title or another track is not baked into the freeze. The clip's filter and adjustments are applied again when the still is drawn, so the still copies them rather than carrying them in its pixels.
- **The still takes the look of the clip at that moment**, including where an animation (keyframes) had got to (`animAt`), and carries no animation of its own.
- **What it moves, said on the control before the press:** later clips on THIS track move later by the hold; clips on other tracks do not (the rule ripple delete already has), so a title that sat over later footage now comes early by the hold. The clip's sound pauses for the hold: the still is silent, and nothing is faded.
- **It refuses, with the reason as the button's tooltip and the line under it**, when the playhead is not strictly inside a video clip, when there is not room for TWO more clips (it cuts and adds), or when the project would pass the length limit. The button is disabled, never a press that does nothing.
- Driven at 412px in a real browser with a recorded red-then-blue clip (blue from 1.5 s): frozen at 1.2 s for 2 s, the length went 2.9 to 4.9 s, the picture stayed red at 1.5, 2.5 and 3.2 s, resumed and turned blue at 3.6 s, the timeline showed video, frozen still, video, and Undo put back exactly the two original blocks; no sideways scroll, no console errors. **Not checked:** a long or high-resolution clip (the grab seeks and decodes one frame), a clip from a library import (it is fetched into the tab first, so the same path), sped-up clips in the browser (the source-time arithmetic is in the unit tests), Safari, touch.
- Not built: reverse playback, a freeze at the very start or end of a clip (the cut needs an interior point), auto speech detection for ducking, and loudness-based ducking.

## Lilith wave 14: snooze

Backend first (`lilith_remind.py`; its CLAUDE.md has the rules). Under Remind me in the task panel (`RemindField`, `data-tour="lilith-snooze"`): once the reminder has gone off the server sets `can_snooze`, and the panel says "This reminder has gone off. Put it off:" with the server's three lengths (`when.snoozes`: In 1 hour, In 3 hours, Tomorrow, at my hour). While snoozed it reads "Snoozed until 9:13 AM" (or the weekday for a later day) with **Cancel snooze**, and the server's note says it is free, pays nothing and tells you once. Nothing is offered before the reminder has fired, and nothing about the lengths or the rule is typed here (`snoozeBody` / `snoozeText` in `lilithTasks.js`, tested).

- Driven at 412px against the real stack: a reminder fired by the real sweep, the buttons appeared, "In 3 hours" read "Snoozed until …", survived a reload, **Cancel snooze** put the choices back; no sideways scroll, no console errors. The snooze FIRING (a notice when it runs out) is covered by the backend tests with the clock moved, not waited for in the browser. **Merge the backend first**: an older server sends no `can_snooze`, so nothing is offered.

## BookZ: any book in 5, 10 or 15 minutes, with its real cover, read to you

`src/apps/BookZ.jsx`, `src/bookPlayer.js` (pure, tested in `bookPlayer.test.mjs`), tab `bookz`, in ToolZ under Practice Tools. The server's CLAUDE.md has the rules; these are the screen's.

- **Every number is served**: lengths, which are open, the price, the caveat.
- **The player speaks one sentence at a time and pause is a stop**, resuming from the same sentence. `speechSynthesis.pause` is unreliable on Android, and Chrome cuts long utterances.
- **Opening a book scrolls BookZ into view, not the page**, and the sticky player sits under the app's header. Both were wrong at first and only a screenshot showed it: at 390px the book opened off screen.
- **A cover that fails, or comes back as Open Library's 1x1 blank, becomes a drawn tile** with the title on it.
- Finishing offers JournalZ with the book and its chapters filled in.
- Driven at 1280 and 390px against the real backend on Postgres with only the AI reply faked: tile, shelves, genre, search, locked length, write, play, pause, resume, finish, JournalZ; no page errors, no sideways scroll. **Not checked:** a real phone's voices, and speech with the screen locked (the browser decides).

## BodieZ wave: RPE on a set — optional, the member's own number, and nothing here reads it as a score

Backend first (`bodiez.py`, `bodiez_lifts.py`; its CLAUDE.md has the rules). `src/setRpe.js` (pure, tested) and four small controls in `BodieZ.jsx`. The steps (1 to 10 in halves) and the sentence beside them are the server's (`rpe_steps`, `rpe_note` on `GET bodiez/exercises/`, through the same `SetKindsCtx` the warm-up / drop / failure labels use); nothing here types the scale.

- **Four places, one control.** An **RPE (optional)** select beside Weight and Reps on every planned lift card and on the "pick a lift" add form; an **RPE** select on each logged set's chip (change it, or "RPE —" takes it back off); one per row in the SessionZ editor and the past-workout form. A set logged with none sends **no `rpe` key at all** (`rpeField`), so the server stores nothing rather than a blank someone chose.
- **Never carried over.** The select goes back to "—" after every log, and **Repeat last set** and **Repeat** in the editor do not copy it (`repeatSet` clears it): a number carried forward is one the member never gave for that set. Changing a chip is its own PATCH (`rpeSet`), so the reps, weight and rest of the set are untouched.
- **It lives in the progress screen as a fourth line, "Your RPE"**, drawn only when some session has one (`anyAvg`), with the server's average and how many sets it covers ("RPE 7 on average, from 1 set you rated"), and the sentence that it moves no record, rating or badge. It is a member's own average, never a score, a colour or a rank, and Brolic, records and the end-of-session report do not change with it.
- **Free, optional, no plan number**, said by the label and the server's note on the control's tooltip.
- Driven at 412px against the real stack as `corey`: a set logged at 8.5 (POST carried `rpe: 8.5`), the chip changed to 9, cleared (`rpe: null`) and set to 7, a second set and a Repeat last set both sent no `rpe`, the editor showed the stored 7, saved a 6.5 and sent every row's `rpe`, and the Progress tab drew "Your RPE · RPE 7 on average, from 1 set you rated"; scrollWidth stayed 412 and there were no console errors. Not checked: a real phone, Safari, a very long session. **Merge the backend first**: an older server sends no `rpe_steps`, so every control is simply absent.

## BudgetZ wave 6: category rules — the screen words them, the server decides every match

Backend first (`budgetz_catrules.py`; its CLAUDE.md has the rules). `components/BudgetCatRules.jsx` (a closed "Category rules · free" section under Savings goals, `data-tour="budgetz-catrules"`, open once a rule exists) and `src/budgetCatRules.js` (pure, tested). Which lines a rule would take, the plan's number, the note and every refusal are the server's; the client only stops a press that cannot work (`problem`: under 3 characters, or filing into Other) with the same sentence the server would give.

- **Each rule says what it would take right now** ("would file 2 lines now" or "no line in Other matches yet"), never a bare zero, and the section's summary says how many lines are sitting in Other, so the reason to make a rule is on screen before one exists.
- **Apply is preview-first and says so on both buttons.** **See what it would move · free** lists how many lines and where (`2 → Transport, 1 → Software`) with a sample of eight (date, note, destination); **Apply: move N lines** appears only after a preview that found something (`canApply`), and `applyBody` sends `dry` explicitly both ways so a preview can never move a line. The result is said as a fact ("Moved 3 lines. 1 still in Other.") and the month reloads.
- **The first rule that matches wins, so order is on screen**: ▲ ▼ per rule (first can't go up, last can't go down — disabled, not hidden), with a line saying why order matters.
- **The CSV import preview says how many lines the rules filed** ("3 read · 3 new · 2 filed by your rules"), only when some were, and its sample already shows the filed category.
- **At the plan's number the form is replaced by the sentence that every rule stays**; delete confirms and says lines already filed stay where they are.
- Driven at 412px against the real stack as `corey`: four lines imported into Other, a 2-character rule blocked with its reason, a `spotify` rule and a money-out-only `uber` rule added (the section read "would file 1 line / 2 lines now"), preview "Would move 3 of 4 lines out of Other: 2 → Transport, 1 → Software", Apply moved 3 and left 1, the requests carried `dry: true` then `dry: false`, scrollWidth stayed 412, no console errors. Not driven: the bank-sync path in a browser (the backend test stubs Stripe), Premium/Free counts, Safari, a phone. **Merge the backend first**: an older server answers 404 and the section shows its error.

Also: the comments in `api.js` that sized upload timeouts on "a 100MB take" now say 300MB (Free's ceiling since `4791cc1`; twenty minutes on a 2 Mbps link, which is why the bound is stall and not total).

## CalendarZ wave 5: where an event is, one more line on the form and the row

Backend first (`calendarz_mine.py`; its CLAUDE.md has the rules). The event form has a **Where (optional)** box between the title and the note, a row shows `📍 Club Nine` beside the time (`placeLine`, `src/calendarz.js`), and the body trims it to one line (`eventBody`). It is text only: no map, no lookup, nothing sent anywhere. The search box now finds an event by a word in its note or its place (the server's rule, `matches`), and the exported `.ics` carries `LOCATION`. An older server ignores the field and an event just has no place.

Driven at 412px against the real stack as `corey`: an event made with a place and a note (the POST carried `location`), the row read `📍 Club Nine, back room`, searching "nine" and "cables" showed it and "zzzz" did not, the exported file held `LOCATION:Club Nine\, back room`, scrollWidth stayed 412 and there were no console errors. Not driven: importing a file with a place in the browser (the backend test round-trips it), a very long place on a narrow phone, Safari. **Merge the backend first.**

## JournalZ wave 8: older entries, and an Attachment filter

Backend first (`journalz.py`; its CLAUDE.md has the rules). `src/journalPaging.js` (pure, tested), `listParams` gained `has` and `offset`, and `JournalZ.jsx` has an
**Any attachment** select in the filter row and a **Show older entries · free** button under the list.

- **The list stopped at 200 with no sign of more.** Now, when the server says `more`, the foot of the list says how many are showing ("Showing the newest 200 of
  205 entries.") and the server's own `older_note`, then one button. The total is quoted only when nothing is narrowing the list (`narrowed`); with a filter on it
  says "entries that match", because `entries_kept` is the whole diary and the wrong number for a filtered one.
- **The older page goes BELOW what is on screen** (`mergePage`, never repeating an entry); counts, streak and shelves come from the newest reply, and the same
  filters are sent so it is the same list further down. Changing any filter starts again at the top.
- **The Attachment options are the server's `has_kinds`** ("With a picture", "With a recording"…); an older server sends none and the select is absent.
  It is `data-nomemo`, because a remembered filter would hide entries on the next visit for no reason the member can see.
- **An empty page names why** (`emptyLine`): with a filter on it says to clear one, so a narrowed list never reads as an empty diary.
- Driven at 412px against the real stack with 205 entries: 200, the "of 205" line, one press made 205 with no repeats and the last was the oldest, the filter found the one
  recording that sits beyond the first page, a kind with none said so, no sideways scroll, no console errors. **Not checked:** a real phone, Safari, a very large diary
  (the scan reads until it has a page, so a rare kind in a huge diary is the slow case). **Merge the backend first**: an older server ignores both fields, so the button never appears.

## SentenceZ wave 2: picture width, side and caption, and pictures by paste or drop

`src/noteInsert.js` (pure, tested), `src/noteImageExt.js` (the node), `components/NotePicture.jsx` (the panel for the selected picture). No backend change; free at every tier.

- **Closed on the way in and out.** Width is 25 / 50 / 75 / 100%, the side is left / center / right, the caption is one line of 200 characters. A pasted or reloaded note is read through the same cleaners, and a
  `<figure>` around somebody else's address is dropped like a bare `<img>` was. A picture with nothing set is still saved as the plain `<img>` every older note holds; otherwise it is `<figure data-note-picture>`.
- **Paste and drop use the button's own upload** (`addRef` in `NoteEditor`): FileZ, the plan's storage, the server's refusal unreworded, at most `PICTURES_AT_ONCE` (6, the page's bound, not a tier's). **A paste that also carries
  words is a paste of words** (Word and web pages put both on the clipboard). What was left out is said.
- **A new note holding only a picture was never saved**: "empty" meant no title and no words, so its data was null and Word / PDF were disabled. `noteIsEmpty` counts a picture.
- **An added picture is never left selected** (`leavePicture`): it was when a note began with it, and the next letter typed replaced it. The panel also waits until the member has been in the page, or a note that opens with a picture opened it by itself.
- **The panel is pinned above the dock, portaled to `<body>`, never in the page's flow.** In the flow it moved the picture between press and release, so the tap missed, and it opened over a thousand pixels above the picture.
- **Attributes change with `tr.setNodeAttribute`**, which keeps the selection; `updateAttributes` replaces a leaf node and the panel would close after one press. A ProseMirror `attrs` object has no prototype, so spread it before handing it to `useEditorState`.
- **A caption is not part of the note's words**: it is not counted, coached, shared as text or found by the note search. Word gets an aligned `<div>` and a caption line, because it does not know `<figure>`.
- Driven at 412px against the real stack: a picture-only note saved and reloaded with its width, side, caption and description; paste, paste with words, drop with a PDF beside it, an outside address refused, a press, a tap and a zero-length click; no sideways
  scroll, no console errors. **Not checked:** Word opening the file (whether it honours a percentage width), Safari, a real phone's keyboard over the pinned panel. Not built: dragging a corner to resize, text wrapping around a picture.

## VideoZ wave: green screen (chroma key), on the clip's own pixels

`src/videoedit/chroma.js` (pure, `chroma.test.mjs`), `GreenScreen.jsx` (a section in the inspector for video and photo clips, `data-tour="videoz-chroma"`), and `keyed()` in `render.js`. No backend change.
Free at every tier: it runs on the device and costs us nothing. **A recommendation, Corey's to move** (Vegas and CapCut both have it).

- **It matches colour, not brightness**, measured in units of the picked colour's own strength (0 is that colour, 1 is plain grey), so an unevenly lit screen goes and greys, white and black always stay. A nearly grey pick takes
  out nothing and says why, rather than eating every grey in the picture.
- **It runs BEFORE the clip's filter and adjustments**, so the colour filmed is the colour matched and changing the look cannot break the key. Warmth and vignette are painted over the whole picture, so on a keyed clip the hole is
  cut LAST (`cutLast`); without that they tinted the background through the hole.
- **"Clean the glow" lowers the screen's channel no further than the larger of the other two**, which is why yellow and cyan keep their colour.
- **`chroma` is a key only a keyed clip carries.** Audio and titles never do; split, duplicate, paste and freeze frame keep it (the held still is keyed too).
- **Find the colour** reads the top and side edges and says so when no one strong colour fills them; it never guesses. **Tap it** averages a small patch. Both read the clip's own frame, not the preview.
- **With nothing behind the clip the hole is black, and the panel says so.** New clips land end to end on the bottom track, so the hint carries a button that moves this one up a track; dragging across tracks is hard on a phone.
- Pictures are keyed at up to 1280 px on the long side (2560 in a 2x export) to keep playback in time, so a keyed 1080p clip is slightly softer than an unkeyed one in a normal export.
- Driven at 412px with a recorded green-screen clip over a photo: the background read exactly its own colour with full warmth and vignette on, the exported file read the same, found and tapped colours worked, a grey tap was refused,
  no sideways scroll, no console errors. **Not checked:** real footage (hair, motion blur, a wrinkled screen), playback speed on a phone, several keyed clips at once, Safari.
- Not built: a crop for footage where the screen does not fill the frame, and a mask you can draw.

## ImageZ wave 5: Liquify, and quick retouch strokes no longer erase each other

`src/imageedit/liquify.js` (pure, `liquify.test.mjs`), the **Liquify (F)** tool in `ImageZ.jsx` (`data-tour="imagez-liquify"`): Push, Shrink, Grow, Twirl, Twirl back, Restore. On the device, free at every tier. No backend change.

- **A brush edits a MAP, never the pixels.** `out(p) = original(p + map(p))`, and every redraw starts from the untouched original, so thirty strokes are as sharp as one and Restore is the map going back to zero. The map has a node every
  2 to 4 px, so a 4096 px picture keeps a small one. Colours are weighted by alpha, so a cut-out's edge picks up no black; past the border it repeats the border, so no hole opens.
- **The map lives while the member stays on one layer** (`liquid`, matched by the layer's `src` and `isPixelPicture`). Undo, moving the layer or any other edit starts a new one from the picture as it now is, and the panel says Restore reaches only that far.
- **Everything but Push works while the brush is held still**, on a 40 ms timer cleared on release and on pointer cancel. A selection freezes what is outside it. One push is capped at half the brush radius so it cannot fold the picture.
- **The bug it found, in every retouch tool:** an edit reaches its layer asynchronously (`toBlob`, then a load), and a second stroke begun before that started from the OLD pixels and erased the first. Reproduced with two quick burns.
  `pixelTarget` now starts from the edit still on its way (`saving`), edits commit in order (`savingQueue`), and a finished stroke only drops its own working canvas (`letGo`). **A new pixel tool goes through `pixelTarget` / `finishPixels` and gets this free.**
- `commit` no longer adds the same picture to the history twice when React runs its updater twice (seen in development mode).
- **A new live stroke kind has to be named in `draw()`**, or the picture only changes on release. The first cut missed it, and checks made only after release did not notice.
- Driven at 412px and 320px: mid-stroke preview, two quick strokes both kept, undo exact to the pixel, Grow held still, Restore back to the start, a selection's far side unmoved, no sideways scroll, no console errors.
  **Not checked:** a finger or pen on a real phone, a very large picture on a phone, Safari.
- Not built: a freeze brush (use a selection), a face-aware mode, and seeing the map as a mesh.

### /book is a public page, because that is the address people share

`musicconnectz.net/book` posted as "book summaries" opened the sign-in form, and an AI reading the link said the site had nothing to do with books. Now:

- **Signed out, `/book` is `PublicBookZ.jsx`**: what each plan hears, what a summary costs, the caveat and all the shelves, from `GET bookz/public/`. Signed in it is the app, as before. `/bookz` redirects to it.
- **A pressed book survives sign-up**: `setLanding("/book?open=<key>")`, and BookZ opens it once.
- **What reads no JavaScript is told about books too.** `STATIC_PAGES["/book"]` in `seo/meta.mjs` sets the title, description and `og-bookz.jpg`, and is the one page that also replaces the shell's `<noscript>`, with the book list from the same endpoint. With the API down it still describes BookZ.
- Listed in the sitemap, the homepage footer and the homepage's `<noscript>`. **Merge the backend first.**

### BookZ Library: a saved summary is text to read or audio to hear, in the words it was saved in

**Library** sits beside **Browse** (`libraryOf`: Saved, Part way through, Finished; a book is in one list). Each row says how long and in whose voice, with **Read** (lands on the text, silent) and **Listen** (starts speaking) one press away. Both free.

- **The library keeps the very summary** (`summary` id sent with a save or a place). Changing voice later does not take it away: the page says it is the kept one and offers the new wording, price first.
- **Slang, emoji and explicit are VoiceZ's switches**, shown under the voice and changed there (`voicez-switches`). BookZ has no copy of them. The server decides all three; explicit is 18+.
- **Emoji are on the page and never spoken.** `spoken()` strips them before the device's voice gets a sentence, and the time estimate ignores them.
- Listen from the library speaks a blank first, inside the press, because an iPhone refuses speech that starts after a fetch. Not checked on a real phone.
## Lilith wave 15: the Logbook by day, and a tick you can take back

Backend first (`lilith_logbook.py`; its CLAUDE.md has the rules and the production bug it fixed: 500 finished tasks hid every open one). `src/lilithLogbook.js` is the pure half (tested).

- **The Logbook reads newest first under day headings** (Today, Yesterday, the date; each opens that day in CalendarZ), on the member's own clock. The board carries the newest page and the tab's number is the server's total; **Show older · free (50 of 122 shown)**
  asks for the next page from however many are on screen, so a task ticked or removed in between never leaves a gap (`joinLog` drops repeats).
- **↩ Reopen** is on every row the server marks `can_reopen`, and the line that says what a tick paid carries **Not done after all? Reopen it · free**, because a mis-tap is noticed at that moment. What it costs is said first: free, you keep what it paid, ticking it again pays nothing
  more. A reopened row reads "already paid" where the gain would be. Lilith's own ticks have no Reopen.
- **Search still covers every list; the Logbook part covers what is loaded, and says so with a button** ("Search all 122 finished tasks too · free") rather than implying it looked everywhere.
- **Adding a task with the Logbook or Trash tab open sends it to the Inbox**, said under the form (`addsTo`). The bin on a finished task works now, and the Trash puts it back in the Logbook.
- Driven at 412px against the real stack with 120 finished tasks: tick, reopen from the banner, second tick paid nothing, three pages, the oldest reopened, one binned, one typed on the Trash tab, a search of the whole Logbook; no sideways scroll, no console errors. Not checked: a real phone, Safari.
  **Merge the backend first**: an older server sends no `logbook` or `can_reopen`, so the tab looks as it did.

## BodieZ wave: a rest time that belongs to a lift, and −15 s / +15 s / Skip on the running rest

Backend first (`bodiez_rest.py`; its CLAUDE.md has the rules). `src/liftRest.js` (pure, tested), `components/LiftRest.jsx` (`useLiftRests`, one read shared by every card, the timer and the estimates).

- **Two places set it, both free and saying so**: **⏱ Rest after this lift** on every logger card (`data-tour="bodiez-lift-rest"`, `data-nomemo` because it saves), and **Always rest 1:15 after Band Curl · free** on the clock, which keeps the rest as it stands, nudges included. A lift with its own rest names
  it on the clock with **Use the workout's (1:30)**, and the goal and preset choices say they are for lifts without one. The steps, range and note are the server's; an older server sends none and neither control is drawn.
- **−15 s, +15 s and Skip rest move THIS rest only** (`nudge` belongs to one set) and are the device's. Skipping marks the set as alerted, so ending a rest early never beeps; changing the setting on a finished rest does not start its clock again. The booked beep, the hidden-tab title and the
  session bar follow the same `target`.
- **Every set is still a rest and a superset still never shortens one (Corey's call).** With no rest of its own a lift gets the workout's on every set, as before; only a number the member set, or a nudge they press, changes it (`restBeep.test.mjs` pins both).
- **A routine's estimated length uses each lift's own rest** and its note says so. The end-of-session line reads "the rests you set average 2:20" when any were the member's.
- Driven at 412px against the real stack: 3:00 on one lift and the workout's on the other, +15, −15 kept as always, skip, given back, a reload, the report; no sideways scroll, no console errors. Not checked: the beep by ear after a nudge, a real phone, Safari. **Merge the backend first.**

### BookZ: a book for every skill, held by a test

`src/bookSkills.js` maps every skill in `personaSkills.js` to book keys on the server's shelves, and **Books by skill or subject** in BookZ shows one persona's by category (a book for several skills is listed once and names them). `bookSkills.test.mjs` fails when a new skill or persona has no book. A key the server does not send is skipped, so **add the book to the backend's `bookz_catalog.py` first**.
## JournalZ wave 9: several pictures on an entry, and every picture on one page

Backend first (`journalz_media.py`; its CLAUDE.md has the rules). `src/journalMedia.js` is the pure half (tested).

- **The composer keeps a LIST** (`EntryAttachments`, `data-tour="journalz-attachments"`): several pictures at once, move, take off. On an edit it holds everything the entry already had, so an attachment can finally be removed; nothing comes off until Save, and the file stays in FileZ. The count is the server's (`limits.attachments`), and an entry already over it keeps everything. Pictures upload one at a time and each keeps its address as it lands, so a save that fails halfway never sends one twice.
- `MediaFields` takes `pictures={false}` there (its one-picture slot would be a second control for the same thing); recordings, videos and scripts are still one per save.
- **`MediaGallery` draws ALL of an entry's attachments** (one picture whole, several as a grid that opens `Lightbox`), scripts included. The card used to draw only the first of each kind. PostZ and the public post page had the same fault for albums and use it with `albumExtras`.
- **Pictures & recordings** is a tab in the calendar section (`JournalMedia`): month headings, counts per kind, older on a press, and each one opens its entry (which clears the other filters, or the entry could be hidden by one). A lost file says so.
- The publish panel says "All N attachments go with it, as an album" before the press.
- PostZ's own-post header wraps now: six controls in one row left the author's name a sliver on a phone.
- Driven at 412px: three pictures picked with a wrong file refused, reordered, saved, opened, one taken off, the page, its door back, published and drawn in PostZ. No sideways scroll. Not checked: a real phone's photo picker, HEIC files outside Safari, Safari.

## SentenceZ wave 3: import files (Word, Markdown, web page, text)

`src/noteImport.js` (pure, no imports, tested), `components/NoteImport.jsx` (**⤒ Import files · free** on the note list, `data-tour="sentencez-import"`), `src/noteExtensions.js`. No backend change; read on the device.

- **Each file becomes its own NEW note**, through the ordinary save, so nothing written is touched and the Trash takes one back. Up to `FILES_AT_ONCE` (10). The 50-note cap, the size cap and every refusal are the server's.
- **Whatever comes in goes through the page's own rules** (`noteExtensions()`, the one list the editor also uses): scripts, outside pictures and unsafe links are gone. A test page with a script, an `onerror` and a tracking picture ran and fetched nothing. **A new mark or node goes in that file**, or the import will strip it.
- **Word is read without a library**: `unzip` (with a limit on what one part may unpack to), a small XML reader that never expands a document's own entities, then headings by the style's NAME (ids are translated, names are not), nested lists, tables with merged columns, links, alignment, chosen colours. Black ink is dropped because the page is dark. Tracked deletions are out, additions are in.
- **What a note can't hold is counted and said** ("2 pictures and 1 footnote didn't come in"), never dropped quietly. Old `.doc`, PDF, RTF and locked files are refused with what to do instead. Our own Word export (`.doc` that is really a web page) comes back in.
- Markdown keeps single line breaks, because in a lyric they are lines.
- **No lookbehind in these patterns**: it is a syntax error on older iPhones and would take the module down.
- Driven at 412px with real files from pandoc and LibreOffice. **Not checked:** a file saved by Microsoft Word or Google Docs themselves, Safari, a phone. Not built: bringing a file's pictures in, footnotes.

## New features are announced (Corey, Dec 2026)

Backend `whatsnew.py`. **When you ship a new app or a big feature, add its row to `whatsnew.FEATURES` there**, with its line in all five voices. The bell shows it as "New" with a **Take a look** button (`notifTarget`, `new:<key>:<tab>`). The words arrive already in the voice the member picked in VoiceZ; this side writes none of them.

## VideoZ wave: captions and lyrics — SRT / VTT in and out, and tapped in to the song

`src/videoedit/captions.js` (pure, `captions.test.mjs`), `Captions.jsx` (the panel, `data-tour="videoz-captions"`, and the timeline's caption lane). On the device, free at every tier, no backend change.

- **Captions are not clips.** They are their own list on the project (`captions`, a key only a captioned project carries), because a project holds 80 clips and a song can have more lines. They follow the video's clock, so **moving a clip does not move them**; the panel
  says so and "Move them all" shifts the set (it stops at 0:00 with the spacing kept). At most `MAX_CUES` (1000), the page's bound, not a plan's.
- **One schedule**: `activeAt` returns `caption`, drawn last over everything and dimmed by the whole-video fade, so preview and export match. Unticking "Draw them on the video" exports clean, for uploading the .srt beside it.
- **Files are read as plain text**: tags, voices, styles and positions are dropped. A block whose times can't be read, a caption cut to three lines or 200 characters, and anything past the bound are counted and said.
- **Tap your lyrics in**: paste lines, play, tap as each starts; a line lasts until the next tap or **Clear the screen**, the last one 4 seconds. [Chorus]-style lines are left out. It replaces only the stretch it covers. Taps read the engine's clock, not a click time.
- A line with no spaces (Japanese) wraps between characters. VideoZ's older titles still wrap by word only.
- Driven at 412px and 320px: import with a broken block, both looks of the frame by pixel, a refused edit, shift, .srt out, tapping, undo, and an exported file with the caption in it. **Not checked:** YouTube accepting the files, tapping on a real phone, Safari.
- Not built: captions written by AI from the sound (it needs a provider run with timings and a price), word-by-word highlighting, captions in the VideoZ project after the tab closes (nothing in VideoZ outlives the tab).

## Clean ConnectZ wave: what is taking the space, music sessions kept whole, duplicates in the page (against CCleaner)

`src/cleanFilter.js` (pure, `cleanFilter.test.mjs`), `components/CleanSpace.jsx` (`data-tour="cleanconnectz-space"`), wired in `apps/CleanConnectZ.jsx`. Everything stays on the device.

- **Music sessions are kept whole, on by default** (`sessionPaths`). "Biggest first" picks a session's own audio first, and deleting it leaves a project with missing sounds. Kept: every session file, everything in its folder and below, everything inside a `.logicx` / `.band` / photo library
  folder. A session loose in the chosen folder keeps that folder's loose files and folders named like its sound (`SOUND_DIR`), not the whole scan. It is by folder, not by reading the session, so audio a project plays from ANOTHER folder is not protected. The member can untick it and is told the cost.
- **Space by kind and by top folder**: tap a kind to clean only that, tap a folder to keep it, and an age limit. The target is still a share of the whole folder; when the filters leave too little the screen says how much may go.
- **Duplicates work in Chrome and Edge now**, not only the Windows app, on the same daily count (`clean_dupe_runs`). Only same-size files are opened, read 4 MB at a time and split apart at the first piece that differs, so nothing large has to fit in memory.
- **Checked right before each delete (in a browser)**: a file saved over since the scan is kept, and a copy goes only while the one being kept is still there unchanged. The Windows app's bridge does not do this check yet; it uses the Recycle Bin.
- Fixed with it: the list stopped at 500 files while the button deleted them all (it says so now, with Show more); "Cleaned items" counted files that had failed to delete; the 50,000-file warning was never shown on the review; one unreadable file left the scan stuck.
- Driven at 412px and 320px on the browser's private file system: filters, a kept session, a file changed after the scan, duplicates removed with the originals left. **Not checked:** a real disk, the Windows app, a very large folder.
- Not built: empty folders, browser caches and cookies (a page cannot reach them), startup programs, similar-but-not-identical pictures.

The same menu lists the SkillZ coaches (`COACH_BOOKS`), DJ, which LessonZ teaches and SkillZ has no coach for, and the server's `topics` (faiths, politics, college courses). **Apps for you** has a button for every genre of every PersonaZ (`PersonaBooks.jsx`), the member's own first; each lands on that shelf's heading (`shelfSpot`), not the shelf, because a jump centres its target and a shelf is taller than a phone. A new coach or lesson skill without a book fails a test.

## Every icon asked for has art

An icon name nothing registers draws the MCZ logo, which looks deliberate. Actor, Actress, Dancer and JournalZ's header did that for weeks; `icons.test.mjs` now reads every `icon="…"` in `src`, and checks each PersonaZ has a picture, a read and skills. VideoZ wore a Video ConnectZ sign because the manifest adopts a file with the key's own name: when that file is the wrong picture, name the right one in `KEYS`. Server icons are not covered by that test (`badge_beat_makerz`, `badge_replay_valuez` and `thorough` were missing). OCC's own tabs show their emoji on purpose, and so does PromptZ, which has no art.

A new persona goes in `personaSkills.js` (skills and label), `personaVoice.js`, `bookSkills.js` (books and `NAMED`), `beginnerApps.js`, `IntentPicker.jsx`, the icon registry, and the backend's `personaz._ROLES` and `lilith_suggest.py`.

## SingZ wave 2: Sing along — the melody scrolls, your pitch is drawn on it (against Smule and Yousician)

`src/singAlong.js` (pure, `singAlong.test.mjs`), `components/SingAlong.jsx`, opened from `PracticeCard.jsx` on SingZ (`data-tour="singz-singalong"`), which loads it only when opened because every instrument shares that screen's code. On the device, free at every tier, no backend change.

- **It measures one run and never rates**: a note counts when it was on pitch (within 50¢, any octave) for at least half its length. A note under 0.18 s is drawn and not judged. No XP, nothing stored but the last whole run per tune and speed, on the device.
- **The melody is one of three old tunes, or the member's own file with ONE voice or instrument in it.** It is read by Audio to MIDI's own reader, a few seconds at a time so the page keeps moving (`trackInPieces`, tested equal to one long read), its first 3 minutes. A full mix is refused with what it needs. **A file's own tuning is measured** (`tuningOffset`) and the singer is held to that, not to a piano: an unaccompanied voice 45¢ sharp of A=440 is not wrong.
- **Guide:** the starting note only (the default, works without headphones), every note, or your own file. The last two need headphones, and it says so; a run exact to 3¢ on every note is the guide coming through a speaker (`heardTheGuide`), so it is said and not counted. The clock runs on what the singer hears (`outputLatency`), or Bluetooth would make everybody late.
- **"Sing just the hard part"** is the eight notes in a row with the most misses, trimmed to them with a note either side.
- **The take can be heard back or put in the coach's recorder** (a new `kind: "clip"` hand-off in `BossTake`, a blob address in this tab). That recorder sends a short clip to find the genre as soon as a file lands, so the line beside the door says so; a first draft said nothing was sent until Send, which was false.
- A hidden tab ends the run and says why (a browser slows a hidden page). Closing the card or leaving lets go of the microphone.
- Driven at 412px and 320px with a synthesised voice as the microphone: 5 notes sung wrong on purpose were the 5 it named, with their cents; own melody, two refused files, no microphone, the guide through a "speaker", Stop, a hidden tab, closing mid-run. **Not checked:** a real voice, a real phone's microphone, Bluetooth headphones, Safari.
- Not built: lyrics on the notes, duets, more tunes than the three, choosing the practise part by hand.

## RapZ wave: Ride the beat — rap over a beat, and where every syllable landed (against Rapchat, RapPad and Voloco)

`src/rapFlow.js` (the measuring) and `src/rapBeats.js` (beats, a member's own beat, freestyle words) are pure, `rapFlow.test.mjs`; `components/RideTheBeat.jsx`, opened from `PracticeCard.jsx` on RapZ (`data-tour="rapz-ridethebeat"`); `src/micCapture.js`. On the device, free at every tier, no backend change.

- **It measures one run and never rates.** Where a flow sits is the rapper's choice, so it finds the run's OWN pocket first (behind, on or ahead of the beat) and counts the syllables that landed in it. Triplets, double time and a swung feel are read as what they are, bar by bar.
- **It says what chance would give** ("talking over the beat would put about 34 of 85 there"), and a run no better than that is told it has no steady pocket (`SURE`, Rayleigh's test). A first cut called aimless speech steady one time in four; now 0 in 400.
- **A syllable is a peak in the vowel band**, timed where it reaches half its height. Checked on 2,355 synthesised syllables with known times: 98% found, four in five within 25 ms. The pocket reads 4 to 12 ms early, so it is said to the nearest 5 ms and the screen says nobody reads 0.
- **The device's delay is measured, not trusted**: "Measure it" plays eight ticks and listens for them (an earpiece held to the mic). Until then the browser's own figure is used and the sentence says so. Bluetooth makes that figure badly wrong.
- **A beat heard by the microphone is refused**, caught in the count-in (`beatLeaked`), because its drums would be counted as syllables.
- **The member's own beat** is lined up to a hundredth of a BPM (`fitBeat`, on `beatGrid.js`): a third of a BPM off is a sixteenth late by the end of a verse. Which beat is the "one" can't be heard for certain, so it can be moved and the preview ticks it.
- The opening tempo respects RapZ's "BPM comfort", which nothing used before. Freestyle words are hand-written families, checked against the dictionary, so nothing shown needs a filter.
- The take leaves with the beat in it for the coach (its timing can't be heard without one), or as two tracks for Mix ConnectZ (`about` on that hand-off words the note).
- `openPlainMic`, `micWords` and `holdScreen` in `recorder.js` are shared with Sing along.
- Driven at 412, 360 and 320px with a simulated device: known lateness read back, own beat, leak, stop early, loop the loosest bars, no microphone, both hand-offs. **Not checked:** a real rapper, a real phone, Bluetooth, Safari.
- Not built: autotune while you rap, beats with a hook section, rapping against somebody else's verse.

## BookZ in Corey's own voice: a second reader with the first one's shape

Backend first (`narrator.py`; its CLAUDE.md has the rules, including that no clip of a person may ever be committed: both repositories are public). A summary
in the Corey voice carries `narration`: `ready` (an MP3, and the second each line starts), `coming`, or nothing.

- **`useRecording` answers exactly what `useNarrator` does** ({at, on, err, play, pause, jump, speak, stop}), so the player never asks which one it has. A line of the
  summary is a place in the file (`lineAt`). Being an ordinary `<audio>`, it can keep going behind other apps, and the lock screen shows the book.
- **It opens in Corey's voice when there is one**, unless the member picked a device voice under Sound, which is remembered (`mcz_bookz_sound`). Changing Sound
  mid-sentence carries on from the same line. Times are the recording's own, not an estimate from words.
- **"Made by AI" is the server's sentence and stays on the screen while it plays.** `coming` says the device reads it until then.
- **Autoplay starts once** (`began`): `speak` is a different function after the Sound changes, and without the guard the book began again.
- `HouseVoice.jsx` is the owner's card at the foot of BookZ (give a clip, switch it off, remove everything read in it). It can't play or fetch the clip.
- Driven at 412 and 320px with a real reading: the shelf, play, skip, tap a line, 1.5x, to the device's voice and back from the same line, a reload, the end, a book with no reading.
  **Not checked:** a real phone's lock screen, Safari.

## SongZ wave: Song map — what comes back, the clip to post, and the song opened another way

`src/songMap.js` and `src/beatGrid.js` (pure, `songMap.test.mjs`, `beatGrid.test.mjs`), `src/songCard.js` (the picture), `components/SongMap.jsx`, opened from `PracticeCard.jsx` on SongZ (`data-tour="songz-songmap"`); the analysis runs in the mastering worker (op `songmap`). On the device, free at every tier, no backend change. The coach's plan has named "the clip to post, start at 0:48" since it was written and nothing could cut it.

- **It goes by sound and never says "your chorus".** Same letter, same part again; ★ is the part that comes back. Two parts played alike share a letter, and one played very differently is missed; the panel says so. On 17 generated songs with a known shape it found the returning part in all 17 and where it first arrives in 16, and claimed nothing in the one song where nothing returns.
- **"Cut this clip ✂️" on the marketing plan** (`onCut`, fresh result and history) opens the map at the coach's moment, with the song itself when this tab still has it (`handInPlace` / `whenHanded`: a hand-off inside the same screen, which opens the closed panel). Without the file it says to open it and keeps the moment.
- **A clip is whole bars, so it goes round without a hitch**, and lands on the bar nearest what was asked. WAV, MP3, or a 9:16 picture with the title and the clip under it in VideoZ (`aspect` on an `items` hand-off, used only by an empty project).
- **Other ways to open it** are cut from the member's own recording and can go straight into the coach's recorder. Whether one opens better is not claimed: the Opening score comes from a new listen, at its price.
- The gold line at 0:30 is where Spotify starts counting a play (its own help page, linked).
- **`beatGrid.js` finds the beat for this and for RapZ's own beats.** The tempo is where the kick and the snare each repeat a beat, two, a bar and two bars later; the beat is where the bar's strongest place is; then it is timed to the millisecond on the drums. On eleven generated drum patterns at twelve speeds it is right every time; the finder it replaced missed three in ten (trap, drill and boom bap an off-beat out, fast ones refused). It counts in four: **a waltz comes out wrong.** Change it only with that kind of sweep; three plausible fixes each broke something else.
- Cuts start 5 ms before the beat and a join is finished before the new piece starts, or the first drum hit is dulled.
- Driven at 412 and 320px: both doors from the coach, both kinds of video, the coach's recorder, WAV and MP3 out, a mono 22 kHz file, silence, 9 seconds, junk, an old recording with no steady beat. **Not checked:** a modern commercial song (none could be fetched here), a real phone, Safari.
- Not built: naming parts by hand, moving the part lines, several clips at once.

## DAW wave: Trump Toupee against Bitwig — launcher, modulators, chains, note clips (every DAW has the last three)

One engine, so all eight DAWs gained them. `compare.js` has the rows; the Grid is still "in part" (no oscillators, envelopes or feedback to patch).

- **The launcher** (`launcher.js`, `PerformancePanel.jsx`): a pad holds a loop, a clip from the tracks or a take recorded into it, plays through a track's strip, and starts on the song's own bar. It counts bars of four. The panel stays mounted while pads play.
- **Modulators** (`lfo.js`, `Modulators.jsx`): LFO, steps drawn, loudness of a track, every hit; up to 4 an effect, on nested, master and shared effects too. **What they hear (`ears.js`) is worked out from the timeline, never from live sound**, so live and bounce agree and pads are not heard. Settings in `STILL` (decay, mode, sync…) rebuild an effect and can't be moved; a saved LFO on one is dropped.
- **A moving setting is a ramp, never a jump** (`gliding` / `put` in `plugins.js`). Jumping 40 times a second put a buzz 24 dB under a tone; it is 51 to 89 dB down now. **Set a param inside an effect's `update` only through `put`**, or it jumps again. Steps sit on one grid (`FX_STEP`) for live and bounce, and a ramp that has begun is never cut into: Chrome's `cancelAndHoldAtTime` gives a wrong value now and then, heard as a 10 ms drop-out about once a second. Live matches the bounce to 0.07 dB.
- **Chains** (`SplitEditor.jsx`): 2-4 chains by the same sound, by band or by middle/sides, three deep. A chain is never dropped with effects in it (`splitProblem`). A chain's sends go through its track's fader and mute.
- **StatZ's effects are StatZ's inside a chain or a patch too**; they could be added there on any plan before. One already in keeps playing.
- **Note clips** (`noteClip.js`): a clip made from notes belongs to the bars. It moves with a tempo change (`followTempo`, inside `commit`, so one Undo) and is rendered again when things are quiet. **`midi.src` is what makes it one**: once its sound is edited as audio it is a recording and stays put. A clip from before this has no `src`, so it is left alone until its notes or sound are changed. A sound missing from this device is made again from the notes.
- **One press is one step of Undo** (`press.js`). Every value of a dragged slider was a step, and Free keeps 20.
- A change to `plugins.js` is worth cancelling against the old file (render both, subtract): all 18 effects came out identical, mono and stereo.
- Not checked: a real microphone, a real MIDI controller, a real phone, Safari, by ear on real music.

## VideoZ wave: videos kept on the device, a visualizer, voice-over and crop

`src/videoedit/store.js`, `Shelf.jsx`, `wave.js`, `VoiceOver.jsx`, `cleanProject` / `cleanCrop` in `project.js`. Free at every tier, no backend change.

- **Closing the tab used to lose the whole video.** Every file is kept once (IndexedDB `mcz_videoz`) and a project names its files; it saves 0.9 s after the last edit and when the tab is hidden, closed or left. The last video opens by itself, except when something was handed over (that gets a video of its own). A file that has gone is said, its clip stays, and it keeps its id. It is this device only; the shelf says so.
- **The visualizer reads the sound into a table once per file** (48 bands, 30 a second), never an analyser on live sound, so scrubbing, playing and exporting draw the same frame. Each band is measured against its own loudest, or a bass would hide everything else. It is a clip (`kind: "wave"`) and may be as long as a song. Code that means "has a picture file" must ask for video or image, not "not text".
- **Voice-over is captured on the audio clock** (`micCapture.js`), so it lands where the playhead was. Without headphones the video is silent while recording, or the microphone would record it too.
- A crop is taken before fitting, green screen included, and always leaves a tenth of the picture.
- One press is one Undo here too (`daw/press.js`).
- Driven at 1280 and 320px with a fake microphone: a reload, a second video, an exported file whose bars move on the beat. **Not checked:** a real voice or phone, Safari, a very large video, running out of space.
- Not built: reverse playback, loudness-based ducking, captions by AI, word-by-word highlighting, the same video on another device.

## BreathZ wave: a sound to follow, your own patterns, and a breath that is really measured (against Breathwrk)

Backend first (`breathz_mine.py`, migration 0343; its CLAUDE.md has the rules). `breathCues.js`, `breathTest.js`, `breathDays.js` are pure and tested; `components/BreathTest.jsx` is the measured part.

- **One clock** (`performance.now()` from Start) drives the circle, the count, the sound and the buzz. The old chain of timeouts drifted over a session. The sounds are booked for the whole session at the start. iPhones can't buzz from a page, so the box isn't shown there.
- **How long is your breath?** One long note or one long hiss, timed by the microphone: it listens to the room for 0.8 s first, and starts and stops by itself. Singing on the hiss, or hissing on the note, is said and not kept. The sound is dropped once read; only the length and how level it was are sent.
- **There is no breath-HOLDING test, on purpose** (people faint competing with themselves), and the test never moves a rating or earns XP.
- Driven at 412 and 320px with a synthesised voice as the microphone. **Not checked:** a real breath, a real phone, Safari, following the sound by ear.

## BeatZ: a store (against BeatStars)

Backend first (its CLAUDE.md has the rules, and what the old one gave away). `apps/BeatZ.jsx` is four tabs; the pieces are `components/beatz/`. `beatStore.js` (pure, tested) and `beatPrep.js` (the audio).

- **One file in, everything out, on the producer's device**: tempo and key read, the tagged preview (128k) and the MP3 made, a WAV or MP3 of theirs sent as it is. A file that already lost quality is never offered as a WAV. The tag is their voice, a file, or a bell, kept on the device.
- **It goes up as a draft and is put on sale last**, so a dropped connection leaves a draft in My beats that says what it still needs.
- **The clean files are only in Licensed.** No screen builds an address for one.
- **Rap over it** hands the preview (or the clean file once licensed) to Ride the beat through its own slot, `handInPlace("ridethebeat")`: "rapz" belongs to the coach's recorder on the same screen.
- `/beat` signed out is `PublicBeatZ.jsx`: `?b=12` one beat, `?by=name` a store. Joining from it lands back on the beat.
- **`AddMoney.jsx` is the only way to put money in a wallet in the live app** (there was none; PostZ and MerchZ said "top up in your wallet first" and pointed nowhere). It states the fee, what arrives and the ⚡ before the card page opens. Use it wherever somebody is short. Hidden on iOS with every other purchase.
- Driven at 1280 and 320px: listed from one WAV, tag recorded, bought, the buyer's WAV byte for byte the producer's, offer, agreed price, edit, public pages. **Not checked:** a real card payment, a real voice tag, a phone, Safari, a large stems file.

## Loose ends closed on Dec 25, 2026

- **BugZ asks which app** (optional), so a report opens the screen it is about, and the owner's **Fixed · pays @name** is what pays the bounty.
  Before it the bounty could not be paid from the app at all.
- **LogZ's date sits BESIDE the row's button** (a button in a button opens both). The same goes for any row that is itself a button.
- **The plan table sold two things that were not true**: unlimited dock pins, and "release as many as you make" on StatZ (12 a month). `TIER_MATRIX` is
  only for gates `/ladders/` does not carry; never add a count to it.
- **A session that loses an old modulator says so once** (`stillMods`), because settings in `STILL` stopped taking one.
- **"Take back" in FunnelZ** asks first, sends the exact figure on the button, and shows the server's new list whatever happened.

## The Android app can record, and every DAW opens on your recent sessions (Dec 26, 2026)

- **The APK never could record.** Capacitor's manifest asks Android for the internet only, and Android refuses a permission the manifest never named
  without asking anybody, so the mic, a mixer and the camera were all refused. The workflow adds them now and reads them back **from the built APK**.
  An app already installed can't fix itself: `androidApp()` tells an old one by its user agent (`MCZApp/2`, capacitor.config.json) and `OldAppNotice` says so.
- **Run the APK workflow by hand on a branch to try a change**: it builds, then opens the app on an emulated Android, answers Android's question and records
  through the page (`tools/apk_mic_check.mjs`). Only `main` publishes. **Not covered: a real mixer** (an emulator has no USB port) and stereo through one.
- **Open a microphone with `openInput` (`inputChoice.js`), never `getUserMedia` directly**, except a call. The rule is `inputPick.js`: what was asked for, then what this
  device was set to, then on Android a plugged-in USB input, then the system's. Names are blank until a mic has been allowed once, so the first open may be swapped.
  A plugged-in input is opened without voice processing, which on Android can send it back to the phone's own mic.
- **An input id means nothing on another device.** The choice lives in `mcz_input` on the device; a session that names an input that isn't here uses this device's.
- **`RecentSessions` is on top of every DAW and of DawZ**: all DAWs, every device, last used first. Opening is not an edit: `opened` is its own stamp, `asOpened` stops the
  autosave and the account copy from running because something was only opened. `noteSession` changes what is noted about a session without writing its arrangement
  back; the account copy used to do that at the end of an upload, over any edit made meanwhile.
- **Anything fixed at the bottom on a phone sits at `bottom-[136px] sm:bottom-24`** or it covers the dock. The app's address bar is `fixed` with a spacer: `#root` is one screen
  tall, so a sticky bar in it lets go after one screen.

## Bluetooth headsets and earbuds in the Android app, and the recording desk (Dec 26, 2026)

- **The app must load the address the site really answers on** (`server.url` is `https://www.musicconnectz.net`). Capacitor gives its native features only to that exact
  origin. From the day the bare domain redirected to www, sharing, the Google sign-in hand-off and every plugin were cut off in the APK and nothing said so. If the host ever
  redirects the other way, change it with it. `tools/apk_mic_check.mjs` looks for them on the page.
- **A Bluetooth mic needs Android's "Nearby devices" permission, and the web engine reads it once, when its audio starts** (seen in its log on the emulator). A page can't ask for it, so
  `android-overrides/BluetoothMicPlugin.java` does, and then opens the app again. `BluetoothMic.jsx` is the card on every screen while a headset is on and not usable yet, and the line in the
  DAWs' input settings. It names the real device and says when something on the USB port has no microphone.
- **Never picked for anybody who didn't ask.** Turning it on saves "use my headset"; a mixer plugged in still comes first; anything picked by name stays picked. Mixers, wired
  headsets and phone mics are untouched: people record with what they have.
- On Android a headset is opened as a call (`CALL` in inputChoice.js), because that is the path that leads to its mic, and `heard()` waits for it to connect so the start of a take isn't lost.
- **Delay is kept per kind of input** (`keptDelay` in micCapture.js: Bluetooth has its own). `tickTest.js` measures it, `TakeTiming.jsx` also takes a typed number, and the DAWs, RapZ,
  VideoZ's voice-over and the launcher all use it. The DAWs trusted the browser's guess alone before.
- **Not checked:** a real headset. The emulator has no Bluetooth.
- **The recording desk** (`RecordingDesk.jsx`, in every DAW and every coach's recorder): Tune, Tempo, Chords, Words, with the recorder's own button at the foot. The stations are the real TunerZ, MetZ and
  ChordZ; `desk.js` is what they tell each other. One microphone (a take makes the tuner let go), one clock (beside a song MetZ switches the song's own click on, and stops when
  it takes over; in a coach it keeps clicking), one key and tempo (the song's go to the tools, and each can be handed back). A tool added to it says what it holds through `tell` and stops on `quiet`.
- **Lyrics are a copy** (`session.lyrics`, or `mcz_read_<coach>`): recording never changes the note, an edited note comes in when the desk opens and lines still there keep their time.
  Picking them is no Undo step. Times are tapped in, never guessed.
- **A select whose words come from the device** (a mic, a speaker) needs `min-w-0` on itself and on the flex item holding it; `max-w-full` alone doesn't hold it. Check widths against `screen.width`
  with a microphone allowed: `innerWidth` grows with the page on a phone, so comparing with it always says 0.

## The studio somebody can try, the FX rack, and Sit the vocals (Dec 26, 2026)

Corey: this is one of the biggest things we have to show people. Let them try it with no account, and join to keep it.

- **`/studio` (`PublicStudio.jsx`, `studioTry.js`)** is the DAWs' own engine, chains and session with three calls to action, one at a time: Record, tap a sound, Join free to keep it. Nothing is uploaded there. The take is
  a real session saved on the device the moment it exists (`saveSession` + `putSource`), so joining or signing in opens it in Arsenal with the voice and the beat on their own tracks. StatZ's chains can be
  heard there and say whose they are. The join bar at the foot is the page's own; `JoinBar` stays off it. The landing page has a door to it above the coaches.
- **`FxRack.jsx`** is the one place a track's effects are edited, from Tracks and from the mixer: slots from IN to OUT, power lights, drag (pointer events, so it works on a phone; arrows beside the open slot for a
  keyboard), Bypass, Copy and Paste between tracks, Play in the window. `fxRack.js` `SHELVES` must hold every effect in `PLUGINS` (a test says so), so a new effect needs a shelf.
- **`sitVocals.js` / `SitVocals.jsx` (StatZ, `daw_sit`)**: one press sets every fader around the lead by what each part is, evens a jumpy lead, dips what covers the words and leaves headroom, each with its reason. Its
  effects have ids starting `sit-`, so running it again replaces them; a pan the member set, a volume line and a compressor of theirs are left alone. It is measurement, and the panel says the ear decides.
- Everything here is the web page, so it works in a phone's browser and in the app alike. Only a Bluetooth headset's permission differs: a browser asks for itself.

## No new apps, and the sweep that finds a dead one (Corey, Dec 26, 2026)

- **No new apps.** Corey: there are too many; make the ones that exist work. A wave finishes an app on the list, or adds to one; it never adds a tab.
- **Video ConnectZ crashed on every open for three days** (`s.characters` read before the first answer), green tests and a green build throughout. `node .claude/skills/run/crash-sweep.mjs`
  opens every app as a phone and lists what broke, in about a minute and a half. **Run it before every merge that touches a shared component or more than one screen.** State that starts
  `null` is read with `?.` or behind a `if (!s) return`.

## My plan, and going up for the difference (Dec 26, 2026)

Backend first (`planz.py`, `planupgrade.py`; its CLAUDE.md has the rules).

- **`MyPlan.jsx`** is the top of MembershipZ: what it costs, when it renews, change the card, cancel, or get the money back inside the ten days. Each way out says what it does before it is pressed.
- **`UpgradeOffer.jsx`** shows only when the server sends an offer. Its clock starts when the card is really on the screen (`IntersectionObserver`), never because the page loaded. When a clock runs out it asks again until the
  server's own clock has got there, or the old price stays up and is refused.
- While it shows, the founding and StatZ cards point at it instead of asking for a second, higher price.
- **DistributeZ sells one more release where the month's run out**: the price is on Send, StatZ with its own price is the bigger button (`quota.statz`), and the release waits free if neither is taken.

## "Make it smaller": shrinking a file before it goes up (Dec 26, 2026)

`shrink.js` (what and whether, pure, tested), `shrinkMedia.js` (the work), `components/ShrinkIt.jsx`, in `MediaFields` (posts, collabs, battles, journal). On the member's device, free on every plan (Corey), no server.

- **Always a press, or a box they ticked**; the original is one press away until they send. A track says to send the original if it is the master they'll release, because a release takes its audio from the post.
- **A file over the plan's upload size can be shrunk to fit** instead of only being refused.
- Pictures: 2560 px JPEG (WebP when see-through). Tracks: 256 kbps MP3. Video: 1080p MP4 through WebCodecs (`mediabunny`, its own chunk, MPL-2.0); a browser with no H.264 encoder writes WebM, one with no encoder at all says so.
- Every failure keeps the original and says so, and a copy that isn't a fifth smaller is thrown away. **A video that would come out silent is refused.**
- Driven in Chromium with real files of each kind. **Not checked:** a phone's own video (HEVC), Safari, a long video on a phone.

## BoardZ, and sending anything to any app (Dec 26, 2026)

Backend first (`boardz.py`, `itemcards.py`). `apps/BoardZ.jsx` (lists, search), `components/BoardThread.jsx`, `components/BoardCompose.jsx`, words in `boardz.js` (tested).

- Boards, orders, limits, votes, polls and every refusal are the server's. Files go up only when the post is sent, and each keeps its address, so a second try never sends one twice.
- The address is the thread's while it is open (`/board?t=12&r=34`), only on `/board` itself: beside another app the address belongs to that app.
- **`sendto.js` `TAKES` is what each app is handed.** "Opens with it" is said only when `payloadFor` returns something, so **a new receiver is a line there AND an `onHandoff` in the app that reads those names**.
- A thing with its own page (`item: "beat:12"`) goes on a thread as its card, never as a copied file.
- Driven at 390 and 320px with two members: a thread with a file and a poll, a vote, a reply, an answer to it, the pick, an edit, search, and a thread sent to SentenceZ. **Not checked:** Safari, a real phone.

**The sign-in screens refresh themselves** (`freshPage.js`, Login and Register): an app left open keeps the page it opened with, so the Google fix of Dec 26 never reached the phone that reported it. Only with nothing typed, and once a build.
**Google is sent `musicconnectz.net`, never `www`** (`oauthReturn.js`): that is the address on its list. To check sign-in as the app does it, give a page a fake `androidBridge` + `Capacitor.PluginHeaders`, press the button and open the
address it hands to `Browser.open`; Google says `redirect_uri_mismatch` without anybody signing in.

## A session that never left the laptop (Dec 26, 2026)

- **Only the open session was ever sent to the account.** `leftBehind` (cloudList.js) finds the rest and `RecentSessions` sends them one at a time on any DAW screen or DawZ, with a percentage. Not on mobile data, not one the member took off
  the account, and not when this device's kept sessions belong to somebody else's account. Each sound is noted as it lands, so a closed tab carries on.
- **A list that claims "every device" says where a missing one is** ("Missing one from another device?").
- **Every file upload goes through XHR now, watched or not** (`api.js`): `fetch` had a 150-second total, so a big file sent without a progress bar could never arrive.
- A session of several GB of sound may be more than a phone's memory can open. Not solved.

## Shared storage in CollabZ, and working on one session with somebody (Dec 26, 2026)

Backend first (`collabspace.py`; its CLAUDE.md has the rules). `components/CollabSpace.jsx` in the deal, `daw/SharedBar.jsx` + `useShared.js` + `shared.js` in every DAW, words in `collabSpace.js` (tested).

- **One plan covers everybody on the collab, and that is said as what Premium and StatZ BUY** (Corey: don't undersell Premium or oversell Free; and never force a collaborator to buy). Lead with the plan that covers it, not with "they needn't upgrade". The box on the new-deal form starts ticked on a paid plan and says what it sets aside.
- A shared session is an ordinary local row that also says `shared`; it stays off the member's own account, or it would be stored twice. Every reader of local sessions that sends or counts them must skip `shared`.
- **Work that hasn't been sent is never replaced** by the newest from the collab: `openShared` and `barState` both check.
- "The work" on a deal is the lasting record of what was delivered; this is where it is made. They are two lists on purpose.
- Driven with a StatZ member at 1280px and a Free one at 360px. **Not checked:** two real devices, a phone holding a session of several GB, Safari.
- `WhyPlans.jsx` is the one sentence on why plans cost money (files and AI runs cost us to provide). A reason, never guilt; use it rather than writing another.

## The Google Play app is this site, told where it is (Dec 27, 2026)

`src/playApp.js` (pure, tested) is the only file that decides. The Android app opens the site with `?app=play`; it is remembered for the TAB (`sessionStorage`), never `localStorage`, which the app shares with the phone's own Chrome.

- **`PLAY_TABS` is the first release** (coaches, Arsenal, Mix ConnectZ, practice tools, BookZ, notes and writer, posts, messages, profile). `TABS` in App.jsx is already filtered by it, so menus, search, dock and PaneZ follow; `ALL_TABS` is everything. Something pointing at a missing app says so in words. **Adding a tab to it changes the store listing and `play/data-safety.md` too.**
- **Nothing is sold in it**: `HIDE_PURCHASES`, plus `api.js` refusing the request itself (`sellsHere`). **A new endpoint that takes money goes in `SELLS`.** 🍥 are earned, so paying with them stays. MembershipZ is `PlayPlan.jsx` there.
- `HIDE_SENSITIVE` (beliefs, orientation, substances, looks, distance, casino look) and `HIDE_DOWNLOADS` (Google refuses an app that offers another way to install itself) are true there.
- **Premium and StatZ go on sale in it through Google Play billing before the public launch** (Corey). Backend `GOOGLE_PLAY.md` section 9.
- The service worker answers a page load with no internet, and still caches nothing.
- To see it: any local page with `?app=play`.

## MessageZ: group chats, files, voice messages, search (Dec 27, 2026)

Backend first (`chatz.py`, `msgparts.py`). `apps/MessageZ.jsx` (list, search, invites), `components/ChatThread.jsx` (one chat, a person or a group), `components/MessageBox.jsx` (writing), `components/GroupPeople.jsx`, words in `chat.js` (tested).

- **One screen draws both kinds of chat** because the server sends one shape. A chat is `{user}` or `{chat}` everywhere, and `/message?with=ann` or `?chat=3` opens it (what a phone notice does).
- **What another app hands over is a draft until a chat is picked.** `about` ("post:12") goes as a card, the member's own upload as a file, anything else as a link (`sendto.js`, `TAKES.messagez`). Use `payloadFor("messagez", thing)`, never a pasted address.
- `joinMessages` keeps every message once: the newest page moves on while somebody reads back.
- A link to `/economy/parcel/` in your OWN sent campaign is plain text: it counts for, or stops it for, the person it went to.
- Driven with two members at 320, 360 and 1280px. **Not checked:** a real phone's microphone or file picker, Safari, a long group with fifty people.

## PostZ: following, search, polls, scheduled posts, several pictures, answers (Dec 27, 2026)

Backend first (its CLAUDE.md has the rules). `postFeed.js` is the pure half (tested); `components/PostDrafts.jsx`, `PostComments.jsx`, `Poll.jsx` (BoardZ draws the same one).

- **A card asks for its ratings and comments when it is nearly on screen**, not when it mounts. Every card asking at once was two requests a post. A browser test has to scroll to a card before looking for its comments.
- The 30-second refresh replaces the first page and keeps older pages somebody opened. It rests while the tab is hidden.
- **Everything that goes with a post goes up first and keeps its address as it lands** (`readyBody`), for posting, keeping and scheduling alike, so a try that fails halfway never sends a file twice.
- More than one picture makes it an album; the composer used to take one.
- The composer promised +25% on "all earnings" from a public post, and an app that doesn't exist. The +25% is the RATER's, for rating in public. **A benefit line is a claim about the code.**
- `/p/<id>` gives a signed-in member the social bar, because a notice about a comment opens there. It used to ask them to create an account.

## VideoZ on a phone: the preview stays put, and a finger is not a mouse (Dec 28, 2026)

On a 390px phone the preview began 1,030px down the page and the timeline 2,038px, and **a finger could not scroll the timeline at all** (`touch-action: pan-y` on a sideways strip). `videoedit/touch.js` is the pure half (tested). No backend change.

- **The layout answers to the room it really has** (`room`, measured with a ResizeObserver; under 700px is `small`), so beside another app it is right too. Small: preview and transport pinned under the header, then the timeline, the clip's settings as tabs, adding, the rest.
  It is **one tree in a different `order`, never two trees**: the engine draws on that canvas, and a canvas taken down and put up again would leave it drawing on nothing.
- **Touch on the timeline** (`Timeline.jsx`): swipe scrolls, tap selects or moves the playhead, hold (`HOLD_MS`) picks a clip up, the picked clip wears a grip outside each end, two fingers zoom. The browser scrolls by itself; it is stopped (a non-passive
  `touchmove`) only while a clip is held or two fingers are down. **Every pointer that is followed must also listen for `pointercancel`**, which is what a browser sends when it takes a touch for scrolling; without it the next touch dragged the last clip.
- Held at the edge of the lanes, the lanes move along. The playhead is followed while it plays. Mouse and pen are as they were.
- Anything sticky inside the timeline sits in its own `isolate`, or the track names are drawn over the pinned preview.
- **"This file's sound couldn't be read" was said about videos that have no sound.** A browser refuses both with the same error, so `fileSound.js` (the visualizer and lip-sync both use it) asks the file whether it has a sound track: none is silence and not an error, and sound the plain
  reader can't open is read with mediabunny. An error names the file.
- The plan's numbers on this screen were typed ("Premium 6") and out of date. They are `planWords(lim, "imagez_layers")` now.
- Driven by touch at 390 and 320px and by mouse at 1280, plus 820 and 844x390; an exported file opened and checked. **Not checked:** a real phone, Safari, a phone's own video (HEVC).

## PlaylistZ: a playlist that plays (Dec 29, 2026)

It could not be played at all: pressing a track went to the top of the feed. Backend first (`playlistplay.py`). `playQueue.js` and `playlists.js` are the pure halves (tested).

- **The bar above the dock is the only player** (`nowPlaying.js`, `NowPlayingBar.jsx`): `playQueue(tracksOf(pl), at)` for a list, `playTrack` for one. Next, previous, shuffle, repeat, Up next, the lock screen's buttons. What didn't load is skipped and said. `/pl/<id>` draws the same bar with
  `dock={false}`, and counts no listens signed out.
- **Tracks elsewhere play in the provider's own player** (`PlayerFrame.jsx`), at an address the server built, always in view. YouTube and SoundCloud say when a song ends, so the list goes on; the others don't, and the bar says to press next. Links were read from all three on Dec 31, 2026; **none of the players has been heard here.**
- Adding: any post on the platform by search, or many links at once. The same track twice asks first.
- A notice, the player and a pasted `/pl/` link open THAT playlist (`handOff("playlistz", …, { playlist: id })`); its address is `/playlist?pl=<id>`.
- **`index.html` reloads the page when a script fails, and did it for OTHER sites' scripts too**, so an ad blocker stopping YouTube, SoundCloud or Google restarted the app mid-song. It looks at our own files only now.
- Driven at 320, 390 and 1280px with real files. **Not checked:** a real phone's lock screen, Safari, the providers' players.

## LessonZ: watch, book, teach (Dec 31, 2026)

Backend first (`apps/lessonz`; its CLAUDE.md has the rules). `apps/LessonZ.jsx` is four tabs; the pieces are `components/lessonz/`; words are `lessons.js` (tested).

- **Buttons on a booking are the server's `can` list.** Prices sent with a press are the ones on the button; a different one is refused.
- **A recorded lesson is a draft until it has a part and is put up.** It opens where the student stopped (kept on the device) and goes on to the next part by itself. Its links run out after six hours, so a player that fails asks for a new one once.
- Open times show on the reader's own clock. A second stretch of hours on one day is kept though the form draws one (`extraHours`).
- `onSpot(prefix, fn)` in `goto.js`: an app whose target is on a page that isn't open is told which one was asked for.
- `/l/<id>` is a live lesson, `/l/c<id>` a recorded one; joining from either lands on it (`/lesson?o=` / `?c=`).
- **A Leaflet popup given a string is HTML.** `OfferMap` put a teacher's title in one. Build it as text.
- Not in the Play app, and its two buying requests are in `SELLS`.

## The first screen asks for one thing (Jan 1, 2027)

FunnelZ, 30 days: 366 people landed, 3 pressed a trial button, and 288 of the 366 were in another app's browser on a phone, where the button was two screens down. Six people had joined.

- **The front page's first phone screen is the trial**: the headline and pictures to tap (`Start` in Landing.jsx). Anything new goes below them. The Join bar waits for a scroll there.
- **Inside Instagram and the like the trial films with the phone's own camera** (a file button with `capture`), because those browsers refuse a page the microphone. `filming` in BossTake.jsx. The layout and the send were driven with their user agents; **not checked inside a real one**.
- Once a trial take is ready, Send comes to the middle of the screen.
- **A new member is asked what they need** (`firstNeed.js`, `FirstAsk.jsx`): feedback, somebody to work with, or work, one or two taps to the control. Corey's six setup steps come after, in his order.
- Their next move everywhere is the thing they picked until the server says it is done.

## Do what successful apps do (Corey, Jan 1, 2027)

Before inventing how something works, ask what the apps people already use do, and do that: Enter and Shift+Enter, a draft kept per chat, a "New" line, pulling the
newest into reach, double tap for a heart. People arrive knowing it, and a surprise reads as a fault. Different only where this platform has a reason, and say the reason.

## MessageZ is instant (Jan 1, 2027)

Backend first (`chatpulse.py`). `usePulse.js` asks one small question about once a second while somebody is talking, and a chat is read only when the answer
changed. `chatLive.js` is the pure half (tested).

- **A message is on screen before the server has it** (`going`), and a refusal or a dropped connection puts the words back in the box. A reaction is the same.
- **Enter does what other chat apps do (Corey)**: it sends on a computer, with Shift+Enter for a new line, and is a new line on a phone. "Enter sends" switches it, per device.
- React: the face beside a message, a double tap for ❤️, or a tap on a reaction already there to add yours.
- **Add something you made** (`AttachPicker.jsx`) lists everything with a card (`itemcards.py`) and the member's own files. From other apps: `ShareLink`, Doors, SendTo.
- Also as elsewhere: drafts per chat on the device, paste and drop files, Forward (the words and the card; files stay with whoever sent them), a button to the newest.
- **A new kind of thing with a page is a reader in `itemcards.py`**; the picker, cards and boards then all have it.
- Driven with two members at 1280, 390 and 320px: typing seen, a message across in about a second, offline and back. **Not checked:** a real phone, Safari.

## OpportunitieZ: find work, post work, pick somebody (Jan 1, 2027)

Backend first (`opportunitiez.py`; its CLAUDE.md has the rules). `apps/OpportunitieZ.jsx`, the pieces in `components/opportunitiez/`, words in
`opportunities.js` (tested). Signed out, `/opportunitie` is `PublicOpportunitieZ.jsx` (`?o=12` is one posting) and joining lands back on it.

- Choosing somebody offers **Start the collab**, which opens CollabZ with the partner and title filled in.
- `job:<id>` is a posting everywhere: a notice, a card on a thread or in a message, a report.
- Driven at 1280, 390 and 320px as a poster, somebody answering and a stranger. **Not checked:** a real phone, Safari.

## A weak part says what to do and opens its drill; a strong one offers the same drill (Jan 2027)

Backend first (`scorecard.part_door`). `components/PartGuide.jsx` (`PartGuide`, `DoorButton`) draws it on the score rows,
`FlawDoors.jsx` + `flawDoors.js` put the door beside a coach sentence that names a weak part, and the score card, history panel,
coaching board and Inspiration drills use the same button. The screen never decides where a weakness leads.

- **Never build a `<app>-drills` link**: the coaches' SkillZ panel has no drills.
- `doors={!trial}`: `/try` loads without the app, so a button there goes nowhere. The trial shows the steps only.
- `goToSpot` opens a `<details>` it lands on (Ride the beat, Sing along, Song map).
- `partTools.test.mjs` fails if a drill target loses its `data-tour` anchor.

## Somebody answers (Jan 1, 2027)

Backend first (`unanswered.py`). `FirstAnswer.jsx` on Home and PostZ shows one member nobody has answered and what answering pays; ✕ passes on this device. It is empty
for somebody who hasn't done anything yet: they have one thing to do and this isn't it. `AnswersCard.jsx` in FunnelZ is the owner's: how many were answered within a day, and who is waiting.

- `openTarget.js` opens what `notifTarget.js` names. Use the pair for anything that carries an `item`.
- `useFirstTouch.js` is the one "was a person there" listener: `land_engage` on the front page, `try_engage` on the trial.
- Two siblings keyed by the same tab is a React warning on every screen; NextMove is `next-<tab>`.
- `.re-btn` is full width. Beside text it needs `!w-auto`, or it pushes what follows off a 320px screen.

## Books on every app, every ProfileZ section in OnboardZ, and the PoliticZ test

- **Every app has a "Books" button**, in `AppIntro` (the one card on every app), from `src/appBooks.js`. `appBooks.test.mjs` fails when a tab has no row. Sections of ProfileZ and HealthZ use `<BooksAbout about="…">` from `profileSpots.js`. Both are by subject: what a member declared is never read to pick a book.
  `openBooks()` hands BookZ a `genre` or a `persona` (a PersonaZ, coach or subject key); shelf names must match the server's.
- **`profileSpots.js` is the one map of where a profile part lives.** `ProfileChecklist` used to point religion, politics, languages and four others at anchors that did not exist, so its buttons landed at the top of the page. A test now checks each target is on a screen.
- **OnboardZ asks for every ProfileZ section** (from `GET profile/checklist/`), and **any step can be skipped and brought back**. Skips live in this browser (`mcz_onboard_skip_v1`), count as settled, never as done, and never earn the bonus. `settled()` in `nextMove.js` is the test every "what's next" reader uses.
- **PoliticZ asks before it lets you pick**: `PoliticZTest.jsx` first, the list under "Already know? Pick it yourself". No tracking call and no storage belongs in that file (tested).

## MerchZ: a shop for every member (Jan 1, 2027)

Backend first (`merch.py`, `merch_files.py`, `merch_orders.py`; its CLAUDE.md has the rules). `apps/MerchZ.jsx` is four tabs (Shop, Orders, My shop, Design);
the pieces are `components/merchz/`, words are `merchShop.js` (tested). Signed out, `/merch` is `PublicMerchZ.jsx` (`?i=12` one thing, `?by=name` a shop).

- **It took the money and nothing else happened**: no file, no address, no list of what you bought.
- Buttons on an order are the server's `can` list, and what each does to the money is said before the second press (`doLine`).
- A listing is a draft until it has what a buyer gets; each file keeps its place as it lands, so a second try never sends one twice.
- `order:<id>` opens that order, `merch:<id>` is a thing on sale everywhere else (cards, reports, messages).
- Design and the print-on-demand shops are as they were: no printer is connected, so their checkout is still closed and says so.
- Driven at 1280 and 320px as a seller, a buyer and a visitor. **Not checked:** a real phone, Safari, a large file, adding card money on the way.
