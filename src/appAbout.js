// What each app IS, in plain words, for somebody who has never seen it.
//
// A newcomer is shown a hundred-odd tiles that are all named like a product and say nothing about what they do. The
// first question a professional asked about two of them was "is it for editing or generating video?": the answer was
// one tap away and nowhere on the screen. This is the one list that says it, read by `AppIntro` (the card at the top of
// an app) and by tests that fail when an app a newcomer is offered has no description.
//
// Each entry is four short answers, in the order a newcomer asks them:
//   does   what it is and what you do in it
//   gets   what you walk away with
//   cost   what it costs, said BEFORE you press anything (the repo's cost/gain rule). Never a number: prices and
//          limits are the server's and move, so the line says where to read them, and "Free" only where it is.
//   next   where it leads, as tab keys. An app that ends is the dead end the cross-pollination rule forbids.
//
// A description is a claim about the code, so each one was written from what the app does and checked against its own
// header, CLAUDE.md and the server, not from its name. Where an app is not described yet it simply shows no card; the
// test keeps that list from growing (`PENDING`).

const coach = (does, gets = "A score for every part of your take, the reason behind each number, what worked, what to fix next, a drill, and a RankZ rank you can share.") => ({
  does,
  gets,
  cost: "Free daily takes; the price of the take is beside the button before you send it, and a take the coach can't score is not charged.",
  next: ["postz", "profilez"],
});

import { ABOUT_REST } from "./appAboutRest.js";

export const ABOUT = {
  ...ABOUT_REST,
  // ---- Make a video: two different apps, said side by side
  videoconnectz: {
    does: "Makes a NEW video for you with AI, from a written idea, your song or your own photo (FaceZ): music videos, bio videos and promo videos.",
    gets: "A finished video you can post, share, or cut further in VideoZ.",
    cost: "Costs PromptZ. The price is on the button before you press it, it is held while the video renders, and it is handed back in full if the render fails.",
    next: ["videoz", "postz", "filez"],
    note: "Already have footage? Editing what you already have is VideoZ, and it is free.",
  },
  videoz: {
    does: "A video editor that runs on your own device: put videos, photos, titles and sound on tracks, trim, add filters, take out a green screen, and export. It edits what you already have; it does not make video from an idea.",
    gets: "A finished video file you can save to FileZ and post.",
    cost: "Free. Nothing leaves your device until you press Save to FileZ, which says how much storage it uses first.",
    next: ["videoconnectz", "filez", "postz"],
    note: "Want a video made from an idea? That is Video ConnectZ, which generates one.",
  },

  // ---- The coaches: the thing that works for one person on day one
  singz: coach("An AI coach for your voice. Record or upload a take and it listens, then scores pitch, tone, breath and more."),
  rapz: coach("An AI coach for rapping. Record or upload a verse and it scores flow, timing, breath, clarity and delivery, and how close you are to the style you picked."),
  guitarz: coach("An AI coach for guitar. Send a take and it scores timing, tone, technique, dynamics and cleanliness."),
  bassz: coach("An AI coach for bass. Send a take and it scores timing, tone, technique, dynamics and note length."),
  keyz: coach("An AI coach for keys and piano. Send a take and it scores timing, tone, technique, dynamics and voicing."),
  drumz: coach("An AI coach for drums. Send a take and it scores timing, groove, dynamics, consistency and fills, and there is a practice pad to warm up on."),
  violinz: coach("An AI coach for strings. Send a take and it scores intonation, tone, bowing, timing and vibrato."),
  flutez: coach("An AI coach for flute. Send a take and it scores intonation, tone, breath, articulation and timing."),
  saxz: coach("An AI coach for sax. Send a take and it scores intonation, tone, breath, articulation and timing."),
  clarinetz: coach("An AI coach for clarinet. Send a take and it scores intonation, tone, breath, articulation and timing."),
  trumpetz: coach("An AI coach for brass. Send a take and it scores intonation, tone, breath, articulation and timing."),
  producez: coach("An AI coach for your beats. Send an instrumental and it scores groove, sounds, arrangement, melody and mix, and can compare it to a song you want to sound like.",
    "A score for every part of your instrumental with the reason behind each number, what worked, what to fix and the steps to build it."),
  dancez: coach("An AI coach for dancing. Film yourself or upload a video and it scores on beat, clean moves, control, musicality and presence. It scores the dancing, never your body."),
  actz: coach("An AI coach for acting. Film a scene or upload one and it scores believable, voice, face and body, timing and character. It scores the acting, never your looks."),
  songz: coach("An AI coach for a finished song. Send your best one and it listens like somebody who has never heard of you, then scores the opening, replay, identity, clip moment and how release ready it sounds.",
    "A score for every part with the reason behind it, what worked, what to fix, and a What if: what the number would be with one part raised. It's a listener's read, not a prediction of streams."),

  // ---- Where the work goes, and who you are
  postz: {
    does: "Where your work goes up: a track, a video, a cover, a script. Other members rate it, like it and comment.",
    gets: "Ratings and comments from real people, and a place to share it from.",
    cost: "Posting uses one of your daily posts, and anything that costs something shows on the Post button before you press it.",
    next: ["filez", "profilez", "videoz"],
  },
  filez: {
    does: "Every file you have uploaded or kept: takes, tracks, videos, pictures. Open one, play it, and send it on to another app.",
    gets: "Your own library, with how much storage you are using.",
    cost: "Free to look at. Files count against your plan's storage.",
    next: ["postz", "videoz", "mixconnectz"],
  },
  profilez: {
    does: "Your page: who you are, the personas and skills you claim (each with a start date), your links, and what you choose to show or hide.",
    gets: "A profile other members can find, with your rank and skill ratings on it.",
    cost: "Free.",
    next: ["personaz", "postz", "onboardz"],
  },
  personaz: {
    does: "Pick what you are (Independent Artist, Producer, Designer…), then add the skills you have, each with when you started. A year is enough.",
    gets: "Experience counted in years actually served, and ratings on each skill from AI coaches and from other members who rate your work.",
    cost: "Free.",
    next: ["profilez", "singz", "postz"],
  },
  messagez: {
    does: "Messages with one member or a group, with files and voice messages. Each member decides who can message and call them, and you join a group only if you say yes.",
    gets: "A way to start a conversation about a collab, a lesson or a post.",
    cost: "Messages follow each member's own settings; anything that costs shows before you send.",
    next: ["collabz", "profilez"],
  },
  onboardz: {
    does: "A short guided start, in order: your ZodiacZ, your PersonaZ, your PersonalitieZ, your SkillZ, then your first post.",
    gets: "A finished profile, a first post, and the habit that makes the rest of the app useful.",
    cost: "Free.",
    next: ["profilez", "postz", "singz"],
  },

  // ---- Work with other people
  collabz: {
    does: "Make something with other members and split what it earns. You name who is on the deal and what each person's part is worth, and the money is held until the work is delivered. You can share files and music sessions on it, and one member's plan covers everybody.",
    gets: "A deal with a clear split, held safely until delivery.",
    cost: "Starting a deal costs a little Energy. Funding shows the amount and how many days your money is held, before the Fund button.",
    next: ["messagez", "postz", "profilez"],
  },
  battlez: {
    does: "Challenge a member 1v1, or open a freestyle or cypher battle anyone can enter. Other members' ratings decide who wins.",
    gets: "A result in public, with ratings, and a place on a board.",
    cost: "A call-out costs Energy and is refunded if it is declined. Any entry fee shows before you enter.",
    next: ["postz", "collabz", "profilez"],
  },
  venuez: {
    does: "Rooms and gigs: host one, or ask for a seat in one. The host accepts who they want.",
    gets: "A place to perform, rehearse or work with others.",
    cost: "Anything it costs shows before you ask.",
    next: ["messagez", "profilez"],
  },
  social: {
    does: "Find people to work with, filtered by skill, rating, price, age, distance and RankZ. Your standards decide who shows up.",
    gets: "A short list of members who fit what you are looking for.",
    cost: "Searching is free.",
    next: ["messagez", "collabz", "profilez"],
  },
  vybez: {
    does: "Find a person: filter by region, gender, star sign, PersonalitieZ letters and more. Adults 18 and over only.",
    gets: "Members who match what you asked for.",
    cost: "Searching is free.",
    next: ["messagez", "profilez"],
  },

  // ---- Everyday tools
  metz: {
    does: "A metronome: any tempo and time signature, with subdivisions.",
    gets: "Steady time to practise against.",
    cost: "Free, in your browser.",
    next: ["tunerz", "chordz", "breathz"],
  },
  tunerz: {
    does: "A tuner that listens through your mic and tells you whether you are sharp or flat.",
    gets: "An instrument in tune.",
    cost: "Free, in your browser.",
    next: ["metz", "chordz"],
  },
  chordz: {
    does: "Hear chords and scales in any key, and see the notes.",
    gets: "The notes and chords for a key, to write or practise with.",
    cost: "Free, in your browser.",
    next: ["metz", "tunerz"],
  },
  bookz: {
    does: "Summaries of books, read aloud to you. Search a title or browse by genre, and pick how long you have.",
    gets: "The main ideas or the whole story of a book in a few minutes, worded in the voice you picked in VoiceZ, with your place kept.",
    cost: "Free to hear once a summary is written. Writing a new one uses a prompt, and the price is on the screen before you press.",
    next: ["voicez", "journalz"],
  },
  breathz: {
    does: "Guided breathing patterns for singers and rappers, with a sound to follow, and a test of how long your breath lasts.",
    gets: "Experience points for turning up. It never changes a rating: only your coach's Breath score does that.",
    cost: "Free.",
    next: ["singz", "rapz"],
  },
  sentenceconnectz: {
    does: "An AI writer for lyrics, captions, posts, bios and résumés, in a voice you pick. It says whose voice it is before you press Write.",
    gets: "A piece of writing you can edit, copy, or post.",
    cost: "The price is beside the Write button, and a run that fails is not charged.",
    next: ["postz", "profilez"],
  },
  imagez: {
    does: "A layered picture editor on your device: text with shadows, brushes, masks, filters and Liquify.",
    gets: "A finished picture you can save to FileZ and post.",
    cost: "Free. Nothing leaves your device until you press Save.",
    next: ["filez", "postz"],
  },
  mixconnectz: {
    does: "Masters a song: sets its loudness and tone, optionally to match a song you want to sound like, and exports a WAV or MP3.",
    gets: "A mastered file, with a note on every change it made.",
    cost: "Free. It runs on your device.",
    next: ["filez", "postz"],
  },
  dawz: {
    does: "Studios for recording and mixing on your device: a DAW is where you lay down tracks, edit them and bounce a finished mix.",
    gets: "A finished mix you can save to FileZ or send to a coach.",
    cost: "Free. Your session stays on your device until you save a bounce.",
    next: ["filez", "producez", "mixconnectz"],
  },

  // ---- Your account, and the rest of your week
  intelligencez: {
    does: "Every AI app in one place, with what each costs before you open it.",
    gets: "A map of what the AI can make for you.",
    cost: "Opening is free; each app shows its price.",
    next: ["videoconnectz", "sentenceconnectz", "occ"],
  },
  logz: {
    does: "A record of every Energy, SpinaZ, PromptZ and money change, with the reason, and a link back to what it bought.",
    gets: "A way to see where everything went.",
    cost: "Free.",
    next: ["membershipz", "postz"],
  },
  membershipz: {
    does: "The plans: what Free, Premium and StatZ each hold, and what you used in your last 30 days.",
    gets: "A clear picture of what an upgrade changes.",
    cost: "Looking is free. Each plan shows its price before you choose.",
    next: ["logz", "profilez"],
  },
  bodiez: {
    does: "A workout log: build routines, log a live session with a rest timer, and see your history and progress. Each lift gets a Brolic rating from what you actually trained.",
    gets: "Your sessions, records and routines in one place.",
    cost: "Free.",
    next: ["lilith", "postz"],
  },
  lilith: {
    does: "Your planner: tasks and routines (daily, weekly, monthly) with streaks. Some she ticks for you from what you actually did in the app.",
    gets: "A short list of what to do next, and streaks that count real actions.",
    cost: "Free.",
    next: ["bodiez", "journalz"],
  },
  journalz: {
    does: "A journal. Entries are private unless you choose otherwise; sort them into journals, star them, tag them and find them on a calendar.",
    gets: "A private place to write and look back.",
    cost: "Free.",
    next: ["lilith", "postz"],
  },
  lookmaxz: {
    does: "Adults only: an AI reading of your own photo on parts you can change, like hair, skin, teeth and styling, with how to improve each. Anybody can look at an example first.",
    gets: "A score with a reason for each part, and where to shop for what would help.",
    cost: "The price is on the button before you send a photo, and a photo it can't read is not charged.",
    next: ["profilez"],
  },
  gamez: {
    does: "Games made from an OCC project, and the ones you can play.",
    gets: "Something to play, and to share.",
    cost: "Building costs Energy by the second, and the price shows before you build.",
    next: ["occ", "postz"],
  },
};

/** The apps a newcomer is offered that do not have a card yet. The test fails if a NEW focus app is missing from both
 *  ABOUT and this list, so the list only ever shrinks. */
export const PENDING = [];

/** The description for an app, or null. */
export const aboutFor = (key) => ABOUT[key] || null;

// ---- Once somebody has read it, it gets out of the way: a card on every open of every app is how a help line
// becomes something people learn to scroll past. It stays one tap away ("What is this?").
const STORE = "mcz_about_seen";

export function readSeen(storage) {
  try { const v = JSON.parse(storage?.getItem(STORE) || "[]"); return Array.isArray(v) ? v.filter((k) => typeof k === "string") : []; }
  catch { return []; }
}

export function markSeen(storage, key) {
  const seen = readSeen(storage);
  if (seen.includes(key)) return seen;
  const next = [...seen, key].slice(-200);
  try { storage?.setItem(STORE, JSON.stringify(next)); } catch { /* storage blocked: it shows again, which is harmless */ }
  return next;
}
