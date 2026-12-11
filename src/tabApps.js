// The apps that live INSIDE a tab (Corey's "+" lines), drawn as icons on the tab's own page. Pressing an icon opens a
// modal that says what the app is in Corey's voice, and — only if the app can actually be opened — a button that goes there.
//
// Pure data and two helpers, so node can test it (no JSX, no import.meta.env).
//
// THE RULE THIS FILE HOLDS: `status` says what is true, and the modal says it.
//   live     the app has its own tab, or a control we can land on. The modal has an Open button.
//   partial  part of it exists. The modal says which part, and Open goes to the part that does.
//   soon     there is art and a name and no screen. The modal says so and offers NO Open button: a door to a tab that
//            cannot do the thing is worse than no door (the same rule LogicZ and appAbout's PENDING already follow).
// A description that sells something that is not built is the substance rule with an icon on it, so a line below that
// describes a thing which does not exist yet says "not built yet" in its own words instead of borrowing a live app's.
//
// Lines are Corey's: one long sentence, a short one, a long one, emoji. They add no price and no promise; the price of
// anything is the server's and sits on the control that spends it, never in here.

export const LIVE = "live", PARTIAL = "partial", SOON = "soon";

const app = (key, name, emoji, icon, status, line, opens = {}) => ({ key, name, emoji, icon, status, line, ...opens });

export const TAB_APPS = {
  collabz: [
    app("coverz", "CoverZ", "🫴🏼", "coverz.png", SOON,
      "Somebody else's song in your voice, or somebody else's art redrawn by your hand, and every cover credits the original so the money follows the work. Not built yet. 🫴🏼"),
    app("remixez", "RemixeZ", "🔄", "collabz.remixez.png", SOON,
      "Take a post or a song somebody put up and turn it into something new, with the original author still on the credits. The idea is simple and the split is where it gets real. Not built yet. 🔄"),
  ],
  battlez: [
    app("freestyle", "Freestyle", "🆓", "battlez.freestyle.png", LIVE,
      "Live, sporadic, off the top of the head, no pen. It's the one where somebody calls you out and you're either ready or you're a story. 🆓", { tab: "battlez", target: "battlez-opponent" }),
    app("1v1", "1v1", "1️⃣", "battlez.1v1.png", LIVE,
      "One artist against one artist, and it doesn't matter who helped each of them behind the scenes. The two of you, the judges, a median. That's it. 1️⃣", { tab: "battlez", target: "battlez-opponent" }),
    app("cypher", "Battle Cypher", "🧑‍🤝‍🧑", "battlez.cypher.png", LIVE,
      "More than one artist against more than one artist, helpers and all. A crew shows up with a crew, and the room decides whose crew was better. 🔥", { tab: "battlez", target: "battlez-opponent" }),
  ],
  social: [
    app("vibez", "VibeZ", "♥️", "vybez.png", LIVE,
      "A search-first way to find people, with what each of you is actually looking for printed up front: romance, or a collab, or a partnership. Nobody has to guess what a message means. ♥️", { tab: "vybez" }),
    app("inferno", "Inferno", "❤️‍🔥", "infernoz.png", SOON,
      "The swipe-fast version of finding someone: romance, or a quick collab, with the intent shown before you swipe. Not built yet, and when it is, it won't open to anyone under 18. ❤️‍🔥"),
    app("boardz", "BoardZ", "🪧", "boardz.png", SOON,
      "Message boards: pin a thing up, let strangers answer it, come back to the thread. Not built yet. 🪧"),
    app("personalitiez", "PersonalitieZ", "😶", "personalitiez.png", LIVE,
      "Four declared axes, simple or complex, and nothing here scores you. Neither side of an axis is the good one, so you just say which way you lean and the member search can use it. 😶", { tab: "profilez", target: "personalitiez" }),
  ],
  messagez: [
    app("inbox", "Inbox", "📥", "inbox.png", PARTIAL,
      "Everything people have sent you. Right now it's one list of conversations rather than a separate inbox, and the newest comes first. 📥", { tab: "messagez" }),
    app("outbox", "Outbox", "📤", "messagez_outbox.png", PARTIAL,
      "What you sent. It's inside each conversation for now, with no list of its own yet. 📤", { tab: "messagez", target: "messagez-compose" }),
  ],
  callz: [
    app("ai", "AI", "🤖", "callz_ai.png", SOON,
      "Call an AI, with the model you picked, and see what that costs before it rings. Not built yet. 🤖"),
    app("user", "User", "🗣️", "callz_user.png", LIVE,
      "Call a person. They set what an hour of their skill costs, you see it and your balance before anything rings, and the cost runs on screen while you talk. 🗣️", { tab: "callz", target: "callz-who" }),
  ],
  toolz: [
    app("keyconnectz", "Key ConnectZ", "⌨️", "keyconnectz.png", LIVE,
      "A keyboard that is yours: type, talk and have it written down, or say it in your language and get it back in theirs. ⌨️", { tab: "keyconnectz" }),
    app("sentencez", "SentenceZ", "📃", "sentencez_editor.png", LIVE,
      "The word processor, where every piece of text you make ends up open and editable. 📃", { tab: "sentencez" }),
    app("imagez", "ImageZ", "🖼️", "imagez.png", LIVE,
      "Layers, masks, text and erasers for any picture, all on your own device until you save. 🖼️", { tab: "imagez" }),
    app("videoz", "VideoZ", "📹", "videoz.png", LIVE,
      "The editor: tracks, cuts, fades and crossfades for the video you already have. It edits what exists and doesn't make new footage. 📹", { tab: "videoz" }),
    app("lilith", "Lilith", "💃🏽", "lilithz.png", LIVE,
      "A planner that keeps what you said you'd do: Inbox, Today, Upcoming, Anytime, Someday, Logbook and Trash, and the habits she can verify she ticks herself. 💃🏽", { tab: "lilith" }),
    app("singz", "SingZ", "👩🏼‍🎤", "singz.png", LIVE,
      "Sing and a coach that really listens scores pitch, timing and tone, with the reason for every number. 👩🏼‍🎤", { tab: "singz" }),
    app("rapz", "RapZ", "👨🏼‍🎤", "rapz.png", LIVE,
      "Rap and get Flow, Timing, Breath, Clarity and Delivery scored, plus how close you got to the style you picked. 👨🏼‍🎤", { tab: "rapz" }),
    app("bodiez", "BodieZ", "💪🏽", "bodiez.png", LIVE,
      "Routines, a live set logger with a rest clock, BodyMap and progress, built so a lift you did is a lift on the record. 💪🏽", { tab: "bodiez" }),
    app("parcel", "Parcel Primate", "🐵", "parcel.png", LIVE,
      "Write once, send to your followers by DM, email or a public post, and see how many people clicked. 🐵", { tab: "parcel" }),
    app("builder", "Builder", "🏗️", "builder.png", SOON,
      "Plan and queue posts so you're not posting by hand every day. Not built yet. 🏗️"),
    app("sonday", "Sonday", "🌞", "sonday.png", LIVE,
      "Boards for work: columns, cards, dates, fields, forms and automations for a team of one or more. 🌞", { tab: "sonday" }),
    app("cleanconnectz", "Clean ConnectZ", "🧹", "cleanconnectz.png", LIVE,
      "Tidy a device: find the biggest, least-used files and see exactly what would go before anything does. 🧹", { tab: "cleanconnectz" }),
  ],
  intelligencez: [
    app("sentenceconnectz", "Sentence ConnectZ", "📃", "sentencez.png", LIVE,
      "The AI writer: lyrics, essays, contracts and more, in the voice you pick, with the price on the button. 📃", { tab: "sentenceconnectz" }),
    app("imageconnectz", "Image ConnectZ", "👨🏽‍🎨", "imageconnectz.png", LIVE,
      "Covers, portraits and promo pictures made by the model, and labelled as made by it. 👨🏽‍🎨", { tab: "imageconnectz" }),
    app("instrumentalconnectz", "Instrumental ConnectZ", "🎹", "instrumentalconnectz.png", LIVE,
      "An instrumental to rap or sing over, made from what you describe. 🎹", { tab: "instrumentalconnectz" }),
    app("mixconnectz", "Mix ConnectZ", "🎚️", "mixconnectz.png", LIVE,
      "Mix and master a song on your own device: balance, tone, loudness, and an AI that listens and says why. 🎚️", { tab: "mixconnectz" }),
    app("videoconnectz", "Video ConnectZ", "📺", "videoconnectz.png", LIVE,
      "Generates new video from an idea, which is the opposite of VideoZ, and it costs PromptZ and says so first. 📺", { tab: "videoconnectz" }),
    app("occ", "Ocular Code ConnectZ", "👁️‍🗨️", "occ.png", LIVE,
      "Chat with a coder that can read and change a project. Part of it is built; the task runner that works on its own is not. 👁️‍🗨️", { tab: "occ" }),
  ],
  dawz: [
    app("fruitymobius", "Fruity Möbius", "🍑", "fruity_mobius.png", LIVE, "The FL Studio-inspired one: if you build a track in patterns and a playlist, start here, and it shares one engine with every other DAW so a session opens in any of them. 🍑", { tab: "fruitymobius" }),
    app("arsenal", "Arsenal", "⚔️", "arsenal.png", LIVE, "The Pro Tools-inspired one, for recording and editing like a studio: takes and comping, Slip and Grid, crossfades, and the edit tools the others don't carry yet. ⚔️", { tab: "arsenal" }),
    app("witchcraft", "Witchcraft", "🔮", "witchcraft.png", LIVE, "The Mixcraft-inspired one: a friendly multitrack for getting a song down without learning a studio first, on the same engine as the rest. 🔮", { tab: "witchcraft" }),
    app("trumptoupee", "Trump Toupee", "🤵🏼‍♂️", "trump_toupee.png", LIVE, "The Bitwig-inspired one, clip-first and built for trying ideas fast, and it opens the same sessions the other DAWs do. 🤵🏼‍♂️", { tab: "trumptoupee" }),
    app("azrael", "Azrael", "☠️", "azrael.png", LIVE, "The Reaper-inspired one: lean, quick, and for people who would rather have every knob than a pretty window. ☠️", { tab: "azrael" }),
    app("intuition", "Intuition", "🤔", "intuition.png", LIVE, "The Logic-inspired one, with loops, a step sequencer and a layout that starts from the song instead of the tracks. 🤔", { tab: "intuition" }),
    app("formulawon", "FormulaWon", "🚦", "dawz_formulawon.png", LIVE, "The GarageBand-inspired one, the simple door in: pick a loop, record on top of it, and you have a song. 🚦", { tab: "formulawon" }),
  ],
  settingz: [
    app("language", "Default Language", "🗺️", "languagez.png", LIVE,
      "Pick the language the site speaks to you in, with the region and flag, and the screens and posts follow. 🗺️", { tab: "settingz" }),
    app("incognito", "Incognito", "🕵️‍♂️", "incognito.png", SOON,
      "Browse and post without your name on it, switchable per post, per tab or everywhere. Not built yet. 🕵️‍♂️"),
    app("2fa", "2FA / Security", "🔒", "security.png", SOON,
      "A second step when you sign in. Not built yet, and this says so rather than showing you a switch that does nothing. 🔒"),
  ],
};

/** The apps inside a tab, or []. */
export const appsFor = (tabKey) => TAB_APPS[tabKey] || [];

/** Where an app's Open button goes, or null when there is nowhere honest to go. A `soon` app never has one. */
export function openPlan(a) {
  if (!a || a.status === SOON || !a.tab) return null;
  return { tab: a.tab, target: a.target || "" };
}

/** What the badge on the icon says. Plain words, never a percentage. */
export const STATUS_LABEL = { [LIVE]: "Live", [PARTIAL]: "Part built", [SOON]: "Not built yet" };
