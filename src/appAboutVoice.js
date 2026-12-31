// What each app IS, in the member's voice.
//
// `appAbout.js` is the plain list and the floor: every card works with every switch off. This file is the same cards
// said the way the member asked to be talked to (VoiceZ in Settings: slang, emoji, explicit), through the `say()`
// ladder in `voice.js` — explicit falls back to slang, slang falls back to plain, so an app with no slang line simply
// reads plain. Nothing here adds a fact: a variant says what the plain line says, in another register, and a test
// holds that the cost line (the one that must never be misread) has no variant at all.
//
// Explicit is a swear where one earns its spot, never a different claim, and it only ever reaches a member the server
// has cleared for it (`explicit_allowed`, 18+): `say()` is handed the server's `voice`, never a client guess.
import { say } from "./say.js";
import { aboutFor } from "./appAbout.js";
import { CHARACTERS } from "./appAboutCharacters.js";
import { REST_VOICES } from "./appAboutRestVoices.js";

const coach = (what, slang, explicit) => ({
  does: { slang, explicit },
  gets: {
    slang: "A score on every part of your take, the why behind each number, what hit, what to fix, a drill, and a RankZ rank you can flex.",
    explicit: "A score on every part of your take, the real why behind each number, what hit, what to fix, a drill, and a RankZ rank worth showing off.",
  },
});

export const VOICES = {
  videoconnectz: {
    does: {
      slang: "Makes you a brand-new video with AI from an idea, your song or your face (FaceZ): music videos, bio videos, promo videos.",
      explicit: "Makes you a brand-new fucking video with AI from an idea, your song or your face (FaceZ): music videos, bio videos, promo videos.",
    },
    gets: { slang: "A finished video to post, share, or keep cutting in VideoZ." },
    note: { slang: "Got footage already? Editing what you've got is VideoZ, and it's free." },
  },
  videoz: {
    does: {
      slang: "A video editor that lives on your device: stack videos, photos, titles and sound on tracks, trim, add filters, export. It cuts what you already have, it doesn't make video from an idea.",
      explicit: "A video editor that lives on your device: stack videos, photos, titles and sound on tracks, trim, add filters, export. It cuts what you already have. It doesn't make shit from an idea.",
    },
    gets: { slang: "A finished video file to save to FileZ and post." },
    note: { slang: "Want a video made from an idea? That's Video ConnectZ." },
  },
  singz: coach("", "Your AI vocal coach. Record or upload a take and it listens, then scores pitch, tone, breath and more.",
    "Your AI vocal coach. Record or upload a take and it listens, then scores pitch, tone, breath and more. It won't flatter you."),
  rapz: coach("", "Your AI rap coach. Drop a verse and it scores flow, timing, breath, clarity and delivery, and how close you are to the style you picked.",
    "Your AI rap coach. Drop a verse and it scores flow, timing, breath, clarity and delivery, and how close you are to the style you picked. No ass-kissing."),
  guitarz: coach("", "Your AI guitar coach. Send a take and it scores timing, tone, technique, dynamics and how clean it plays."),
  bassz: coach("", "Your AI bass coach. Send a take and it scores timing, tone, technique, dynamics and note length."),
  keyz: coach("", "Your AI keys coach. Send a take and it scores timing, tone, technique, dynamics and voicing."),
  drumz: coach("", "Your AI drum coach. Send a take and it scores timing, groove, dynamics, consistency and fills, plus a practice pad to warm up on."),
  violinz: coach("", "Your AI strings coach. Send a take and it scores intonation, tone, bowing, timing and vibrato."),
  flutez: coach("", "Your AI flute coach. Send a take and it scores intonation, tone, breath, articulation and timing."),
  saxz: coach("", "Your AI sax coach. Send a take and it scores intonation, tone, breath, articulation and timing."),
  clarinetz: coach("", "Your AI clarinet coach. Send a take and it scores intonation, tone, breath, articulation and timing."),
  trumpetz: coach("", "Your AI brass coach. Send a take and it scores intonation, tone, breath, articulation and timing."),
  dancez: coach("", "Your AI dance coach. Film a dance and it watches, then scores on beat, clean moves, control, musicality and presence. The moves, never your body."),
  actz: coach("", "Your AI acting coach. Film a scene and it watches, then scores believable, voice, face and body, timing and character. The acting, never your looks."),
  producez: {
    does: { slang: "Your AI beat coach. Send an instrumental and it scores groove, sounds, arrangement, melody and mix, and can stack it against a song you want to sound like." },
    gets: { slang: "A score on every part of your instrumental, the why behind each number, what to fix, and the steps to build it." },
  },
  songz: {
    does: { slang: "Your AI marketability coach. Drop your best finished song and it listens like a stranger with a thumb on skip, then scores the opening, replay, identity, clip moment and how release ready it sounds." },
    gets: { slang: "A score on every part, the why behind it, what's working, what to fix, and a What if that shows which fix moves the number most. It won't promise you streams." },
  },
  postz: {
    does: {
      slang: "Where your work goes live: a track, a video, a cover, a script. Other members rate it, like it and talk about it.",
      explicit: "Where your work goes live: a track, a video, a cover, a script. Other members rate it, like it and say what the fuck they think.",
    },
    gets: { slang: "Ratings and comments from real people, and a place to share it from." },
  },
  filez: {
    does: { slang: "Everything you've uploaded or kept: takes, tracks, videos, pictures. Open one, play it, send it on to another app." },
    gets: { slang: "Your own stash, with how much storage you're using." },
  },
  profilez: {
    does: { slang: "Your page: who you are, the personas and skills you claim (each with a start date), your links, and what you show or hide." },
    gets: { slang: "A profile people can actually find, with your rank and skill ratings on it." },
  },
  personaz: {
    does: { slang: "Pick what you are (Independent Artist, Producer, Designer…), then add the skills you've got and when you started. A year is enough." },
    gets: { slang: "Your experience counted in years you actually put in, with ratings on each skill from AI coaches and members who rate your work." },
  },
  messagez: {
    does: { slang: "DMs and group chats, with files and voice notes. Everybody decides who can message and call them, and nobody gets thrown in a group: you say yes first." },
    gets: { slang: "A way to open a convo about a collab, a lesson or a post." },
  },
  onboardz: {
    does: { slang: "A quick guided start: your ZodiacZ, your PersonaZ, your PersonalitieZ, your SkillZ, then your first post." },
    gets: { slang: "A finished profile, a first post, and the habit that makes everything else worth it." },
  },
  collabz: {
    does: {
      slang: "Make something with other members and split what it earns. You name who's on the deal and what each part is worth, and the money's held until the work lands.",
      explicit: "Make something with other members and split what it earns. You name who's on the deal and what each part is worth, and the money's held until the work lands, so nobody gets fucked over.",
    },
    gets: { slang: "A deal with a clear split, held safe until delivery." },
  },
  battlez: {
    does: { slang: "Call out a member 1v1, or open a freestyle or cypher battle anybody can jump in. Member ratings decide who wins." },
    gets: { slang: "A result in public, with ratings, and a spot on a board." },
  },
  venuez: {
    does: { slang: "Rooms and gigs: host one, or ask for a seat in one. The host picks who comes in." },
    gets: { slang: "A place to perform, rehearse or work with people." },
  },
  social: {
    does: { slang: "Find people to work with, filtered by skill, rating, price, age, distance and RankZ. Your standards decide who shows up." },
    gets: { slang: "A short list of members who fit what you're looking for." },
  },
  vybez: {
    does: { slang: "Find a person: filter by region, gender, star sign, PersonalitieZ letters and more. Adults 18+ only." },
    gets: { slang: "Members who match what you asked for." },
  },
  metz: {
    does: { slang: "A metronome: any tempo, any time signature, with subdivisions." },
    gets: { slang: "Steady time to practise against." },
  },
  tunerz: {
    does: { slang: "A tuner that listens through your mic and says if you're sharp or flat." },
    gets: { slang: "An instrument that's actually in tune." },
  },
  chordz: {
    does: { slang: "Hear chords and scales in any key and see the notes." },
    gets: { slang: "The notes and chords for a key, to write or practise with." },
  },
  breathz: {
    does: { slang: "Guided breathing for singers and rappers." },
    gets: { slang: "XP for showing up. It never moves a rating: only your coach's Breath score does that." },
  },
  sentenceconnectz: {
    does: { slang: "An AI writer for lyrics, captions, posts, bios and résumés, in a voice you pick. It tells you whose voice before you hit Write." },
    gets: { slang: "A piece of writing you can edit, copy or post." },
  },
  imagez: {
    does: { slang: "A layered picture editor on your device: text with shadows, brushes, masks and filters." },
    gets: { slang: "A finished picture to save to FileZ and post." },
  },
  mixconnectz: {
    does: { slang: "Masters your song: sets loudness and tone, can match a song you want to sound like, and exports a WAV or MP3." },
    gets: { slang: "A mastered file, with a note on every change it made." },
  },
  dawz: {
    does: { slang: "Studios for recording and mixing on your device: lay down tracks, edit them, bounce a finished mix." },
    gets: { slang: "A finished mix to save to FileZ or send to a coach." },
  },
  intelligencez: {
    does: { slang: "Every AI app in one spot, with what each costs before you open it." },
    gets: { slang: "A map of what the AI can make for you." },
  },
  logz: {
    does: { slang: "A record of every Energy, SpinaZ, PromptZ and money move, with the reason and a link back to what it bought." },
    gets: { slang: "A way to see where it all went." },
  },
  membershipz: {
    does: { slang: "The plans: what Free, Premium and StatZ each hold, and what you used in your last 30 days." },
    gets: { slang: "A straight picture of what an upgrade changes." },
  },
  bodiez: {
    does: { slang: "A workout log: build routines, log a live session with a rest timer, see your history and progress. Each lift gets a Brolic rating from what you actually trained." },
    gets: { slang: "Your sessions, records and routines in one spot." },
  },
  lilith: {
    does: { slang: "Your planner: tasks and routines (daily, weekly, monthly) with streaks. She ticks some for you from what you actually did in the app." },
    gets: { slang: "A short list of what's next, and streaks that count real actions." },
  },
  journalz: {
    does: { slang: "A journal. Entries stay private unless you say otherwise; sort them into journals, star them, tag them, find them on a calendar." },
    gets: { slang: "A private place to write and look back." },
  },
  lookmaxz: {
    does: { slang: "Adults only: an AI read on your own photo for the parts you can change, like hair, skin, teeth and styling, with how to level each up. Anyone can peek at an example first." },
    gets: { slang: "A score with a reason for each part, and where to shop for what would help." },
  },
  gamez: {
    does: { slang: "Games made from an OCC project, and the ones you can play." },
    gets: { slang: "Something to play and to share." },
  },
};

// The cards that were described later (appAboutRest.js) are voiced in appAboutRestVoices.js, one slang line each.
for (const [key, r] of Object.entries(REST_VOICES)) VOICES[key] = { does: { slang: r.s[0] }, gets: { slang: r.s[1] } };

const FIELDS = ["does", "gets", "note"];

/** The plain card's text, as it is sent to be reworded in a member's own voice (and compared against what came back). */
export function plainSource(key) {
  const a = aboutFor(key);
  if (!a) return null;
  return { does: a.does, gets: a.gets, ...(a.note ? { note: a.note } : {}) };
}

/** A kept rewrite is only shown while the plain card still says what it was written from: reworded copy
 *  that no longer matches the plain wording is shown plain and offered again, never served stale. */
export function rewriteFits(key, rewrite) {
  const src = plainSource(key);
  if (!src || !rewrite?.source || !rewrite?.text) return false;
  return ["does", "gets", "note"].every((f) => (src[f] || "") === (rewrite.source[f] || "")) && !!rewrite.text.does && !!rewrite.text.gets;
}

/** An app's card in this member's voice. `voice` is the server's (`useVoice()`); `guide` is the App guides voice they
 *  picked (standard, corey, lilith or leemy). The plain card is always the floor, and a character with no line for
 *  a field falls back to the standard voice for that field. Only Corey can be explicit, and only for a member the
 *  server cleared (`voice.explicit`): Lilith and Leemy have no explicit line at all. */
export function aboutInVoice(key, voice, guide = "standard", rewrite = null) {
  const plain = aboutFor(key);
  if (!plain) return null;
  // One of the member's OWN voices: the kept rewrite, when it still fits the plain card. The cost line is never theirs.
  if (String(guide).startsWith("custom:")) {
    if (!rewriteFits(key, rewrite)) return { ...plain };
    const out = { ...plain };
    for (const f of FIELDS) if (plain[f] && rewrite.text[f]) out[f] = say({ plain: rewrite.text[f] }, voice);
    return out;
  }
  const spoken = VOICES[key] || {};
  const character = guide !== "standard" ? CHARACTERS[guide]?.[key] : null;
  const out = { ...plain };
  for (const f of FIELDS) {
    if (!plain[f]) continue;
    if (character?.[f]) {
      const loud = guide === "corey" && f === "does" && character.explicit ? { explicit: character.explicit } : {};
      out[f] = say({ plain: character[f], ...loud }, voice);
    } else {
      out[f] = say({ plain: plain[f], ...(spoken[f] || {}) }, voice);
    }
  }
  // `cost` is deliberately never voiced: it is the line that must read the same to everyone.
  return out;
}
