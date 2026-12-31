// What each app IS, said by the platform's three voices: Corey, Lilith and Leemy.
//
// These are WRITTEN BY HAND, one line per app per voice, so choosing one costs nothing and no model runs (the backend's
// "App guides" surface has `custom: False` for the same reason: a member's own voice is a description for a model, and
// there is no model here to hand it to). Each line says what the plain card says, in that voice; none adds a fact, a
// price or a promise, and the cost line is never voiced (`appAboutVoice.js` holds that line and a test holds it).
//
//   corey   The founder voice: a long sentence, a short one, a long one; lived examples; emoji. Explicit swears are
//           allowed here, and only reach a member the server cleared (18+).
//   lilith  A teenage girl who notices what you meant: quiet, warm, idealistic, gently honest. EMOTIONALLY INTELLIGENT
//           (she names how it might feel before she says what it does) and INTUITIVE (she sees where it leads). Never
//           explicit, whatever the member's switch says: she is a teen character and the voice rules forbid it. She is
//           a planner, not a therapist, so none of her lines claims to treat or diagnose anything.
//   leemy   A ring-tailed lemur who runs a tight ship: organised, direct, practical, tail up. OBSERVANT (a sensing
//           voice): he says what can be seen and counted first, "here's what I see", before any opinion. Never
//           explicit either: his register is clipped, not crude.
//   corey   is INTUITIVE too: he reaches for the pattern and where it is going before the detail.
//   polly   A twelve-year-old polar bear cub, and an INFP: shy until she trusts you, idealistic (what it means and
//           whether it is true to the person who made it), imaginative (pictures from snow, ice and the northern
//           lights), tender, and open-ended ("maybe", "what if", a few ways to try rather than one order). Short
//           simple sentences. A child character: never explicit, never romantic, nothing frightening, and she is
//           not a therapist. Her lines say what the plain card says and add no fact.
//
// A coach's line is built from one table so twelve of them cannot drift apart.
import { REST_VOICES } from "./appAboutRestVoices.js";


const COACHES = {
  singz: ["voice", "pitch, tone, breath and more", "🎤"],
  rapz: ["rapping", "flow, timing, breath, clarity and delivery, and how close you are to the style you picked", "🎙️"],
  guitarz: ["guitar", "timing, tone, technique, dynamics and how clean it plays", "🎸"],
  bassz: ["bass", "timing, tone, technique, dynamics and note length", "🎸"],
  keyz: ["keys", "timing, tone, technique, dynamics and voicing", "🎹"],
  drumz: ["drums", "timing, groove, dynamics, consistency and fills, and there is a practice pad to warm up on", "🥁"],
  violinz: ["strings", "intonation, tone, bowing, timing and vibrato", "🎻"],
  flutez: ["flute", "intonation, tone, breath, articulation and timing", "🪈"],
  saxz: ["sax", "intonation, tone, breath, articulation and timing", "🎷"],
  clarinetz: ["clarinet", "intonation, tone, breath, articulation and timing", "🎶"],
  trumpetz: ["brass", "intonation, tone, breath, articulation and timing", "🎺"],
};

const coachLines = () => {
  const out = { corey: {}, lilith: {}, leemy: {}, polly: {} };
  for (const [key, [thing, scores, e]] of Object.entries(COACHES)) {
    out.corey[key] = {
      does: `${e} Send your ${thing} to a coach that really listens and it comes back with a score on ${scores}, because I spent years guessing how I sounded and what I wanted was somebody to show me the pattern in my own playing, and a number you can trust does that. Record it or upload it.`,
      gets: "A score on every part, the reason for each, what worked, what to fix, a drill, and a RankZ rank you can share. Take after take, the pattern in your own work starts to show. 🔥",
      explicit: `${e} Send your ${thing} to a coach that really listens and it comes back with a score on ${scores}, because I spent years guessing how I sounded and what I wanted was somebody to show me the pattern in my own playing, and a number you can trust beats guessing every goddamn time. Record it or upload it.`,
    };
    out.lilith[key] = {
      does: `A coach for your ${thing}. Sending a take can feel like a lot, and it's okay if it isn't finished. It listens closely, then tells you how it went on ${scores}. You can record it or upload one you already have.`,
      gets: "A score for each part and the reason behind it, what's already working, what to try next, a small drill, and a rank you can share when you're ready. Over time you'll see where you're heading.",
    };
    out.polly[key] = {
      does: `${e} A coach for your ${thing}. Maybe you're a little nervous to send a take? Me too, sometimes. It listens really carefully and tells you about ${scores}. You can record one or upload one you made.`,
      gets: "A score for each part, and why. What's already shining, and what you could try next, like a small drill. If you want, a rank to share. What if it shows you where your music wants to go? ❄️",
    };
    out.leemy[key] = {
      does: `${e} Here's what I see: a coach for your ${thing}. Record or upload a take. It scores ${scores}. One score per part, so count them. Tails up!`,
      gets: "Per part, you'll see a score, a reason, what worked, what to fix, one drill, a shareable RankZ rank. Check each number against its reason. Do the drill. 🐒",
    };
  }
  out.corey.producez = {
    does: "🎛️ Send an instrumental to a coach that listens the way a producer friend would, with no ego, and it scores groove, sounds, arrangement, melody and mix, and can hold it up against a song you want to sound like, so you see what the gap between them is really made of.",
    gets: "A score on every part of the beat, the reason for each number, what to fix, and the steps to build it. 🔥",
  };
  out.lilith.producez = {
    does: "A coach for your beats. Sharing an unfinished beat takes some courage, so start wherever you are. It listens for groove, sounds, arrangement, melody and mix, and it can set yours beside a song you love to see how they differ.",
    gets: "A score for each part with the reason, what to fix, and the steps to build it, one at a time, so you can see where the beat wants to go.",
  };
  out.polly.producez = {
    does: "🎛️ A coach for your beats. Sharing a beat you're still making can feel scary, so it's okay if it's not done. It listens for groove, sounds, arrangement, melody and mix. It can even put yours next to a song you love, to see how they're different.",
    gets: "A score for each part, and why, and small steps for what to try next. Maybe it shows you what your beat is dreaming of. ❄️",
  };
  out.leemy.producez = {
    does: "🎛️ Here's what I see: a beat coach. Send an instrumental. Five scores: groove, sounds, arrangement, melody, mix. Can compare against a reference song.",
    gets: "Score and reason per part, fixes, build steps. Read each reason, then work down the list. 🐒",
  };
  out.corey.dancez = {
    does: "💃 Film a dance and send it to a coach that watches every step, because a mirror only shows you the moment and what you want is the pattern, and it scores on beat, clean moves, control, musicality and presence. It scores the dancing and never your body.",
    gets: "A score on every part, the reason for each, the style it saw, what to fix and a drill. Dance after dance, you see what is moving. 🔥",
  };
  out.lilith.dancez = {
    does: "A coach for your dancing. Being watched can feel like a lot, so start wherever you are. It looks at on beat, clean moves, control, musicality and presence, and it never judges your body.",
    gets: "A score for each part with the reason, the style it saw, what's already working, and one small drill to try next.",
  };
  out.polly.dancez = {
    does: "💃 A coach for your dancing. Maybe you're shy about being filmed? Me too. It watches really carefully and tells you about on beat, clean moves, control, musicality and presence. It never judges your body.",
    gets: "A score for each part, and why. What's already shining, and what you could try next, like a small drill. ❄️",
  };
  out.leemy.dancez = {
    does: "💃 Here's what I see: a dance coach. Film a dance. Five scores: on beat, clean moves, control, musicality, presence. Moves only, never your body.",
    gets: "Score and reason per part, the style it saw, what to fix, one drill. Do the drill, film it again, compare. 🐒",
  };
  out.corey.actz = {
    does: "🎭 Film a scene and send it to a coach that watches your face and hears every word, because you can't see yourself while you're in it, and it scores believable, voice, face and body, timing and character. It scores the acting and never your looks.",
    gets: "A score on every part, the reason for each, the kind of acting it saw, what to fix and a drill. Scene after scene, you see what is moving. 🔥",
  };
  out.lilith.actz = {
    does: "A coach for your acting. Putting feelings on camera can feel exposing, so start small. It looks at believable, voice, face and body, timing and character, and it never judges your looks.",
    gets: "A score for each part with the reason, the kind of acting it saw, what's already working, and one small drill to try next.",
  };
  out.polly.actz = {
    does: "🎭 A coach for your acting. Maybe it feels silly to play a scene to a phone? Me too. It watches really carefully and tells you about believable, voice, face and body, timing and character. It never judges your looks.",
    gets: "A score for each part, and why. What's already shining, and what you could try next, like a small drill. ❄️",
  };
  out.leemy.actz = {
    does: "🎭 Here's what I see: an acting coach. Film a scene. Five scores: believable, voice, face and body, timing, character. The acting only, never your looks.",
    gets: "Score and reason per part, the kind of acting it saw, what to fix, one drill. Do the drill, film it again, compare. 🐒",
  };
  out.corey.songz = {
    does: "🧠 Send your best finished song to a coach that listens like somebody who has never heard of you and could skip at any second, and it scores the opening, replay, identity, clip moment and how release ready it sounds, against its own lane and not against pop.",
    gets: "A score for every part, the reason for each number, what's working, what to fix, and a What if that shows which change moves it most. It's a listener's read, not a promise of streams. 🔥",
  };
  out.lilith.songz = {
    does: "A coach for a finished song. Choosing your best one takes some honesty, so take your time. It listens as a new listener would, for the opening, replay, identity, clip moment and how release ready it sounds.",
    gets: "A score for each part with the reason, what already holds people, what to fix, and a What if that shows where one change would matter most. It describes the song you have; it can't foresee who will find it.",
  };
  out.polly.songz = {
    does: "🧠 A coach for a song you finished. Sharing your best one can feel scary, because it matters to you. It listens like a brand new listener, for the opening, replay, identity, clip moment and how release ready it sounds.",
    gets: "A score for each part, and why, what's already shining, and a little What if: what could happen to the number if one part grew? It can't see the future, but it can hear today. ❄️",
  };
  out.leemy.songz = {
    does: "🧠 Here's what I see: a song coach. Send one finished song. Five scores: opening, replay, identity, clip moment, release ready. Judged in its own genre.",
    gets: "Score and reason per part, fixes, and a What if: one part up, new number. Start with the top row. It does not predict streams. 🐒",
  };
  return out;
};

const coaches = coachLines();

export const CHARACTERS = {
  corey: {
    ...coaches.corey,
    videoconnectz: {
      does: "🎬 Tell it the idea, or hand it your song or your own face (FaceZ), and AI makes you a brand-new video, a music video or a bio video or a promo, the kind I used to pay a stranger and wait a month for.",
      gets: "A finished video to post, share, or keep cutting in VideoZ. ✨",
      note: "Got footage already? Cutting what you've got is VideoZ, and it's free.",
      explicit: "🎬 Tell it the idea, or hand it your song or your own face (FaceZ), and AI makes you a brand-new fucking video, a music video or a bio video or a promo, the kind I used to pay a stranger for and wait a month.",
    },
    videoz: {
      does: "✂️ This is the editor that lives on your device, so you stack videos and photos and titles and sound on tracks, trim, add filters and export, and it only works on what you already have. It won't invent a video from an idea.",
      gets: "A finished video file to save to FileZ and post. 🎞️",
      note: "Want one made from an idea? That's Video ConnectZ.",
    },
    postz: {
      does: "📣 This is where the work goes live, a track or a video or a cover or a script, and then real members rate it and like it and tell you what they heard, which is the part I couldn't get alone in my room.",
      gets: "Ratings and comments from real people, and a place to share it from. 🔥",
      explicit: "📣 This is where the work goes live, a track or a video or a cover or a script, and then real members rate it and like it and tell you what the hell they heard, which is the part I couldn't get alone in my room.",
    },
    filez: {
      does: "📁 Everything you've uploaded or kept, takes and tracks and videos and pictures, and you open one, play it, and send it on to another app.",
      gets: "Your own library, and how much storage you're using. 🗂️",
    },
    profilez: {
      does: "🪪 Your page: who you are, the personas and skills you claim with a start date on each, your links, and what you choose to show or hide, because it's yours.",
      gets: "A profile people can find, with your rank and skill ratings on it. ⭐",
    },
    personaz: {
      does: "🎭 Pick what you are, Independent Artist or Producer or Designer, then add the skills you have and when you started, and a year is enough, because you know the year you picked it up, and the years add up to a story about who you're becoming.",
      gets: "Experience counted in years you actually put in, and ratings on each skill from AI coaches and from members who rate your work. 📈",
    },
    messagez: {
      does: "💬 Message one person or the whole crew, with files and voice notes. Everybody decides who can message and call them, and you say yes before you're in a group, so nobody's ambushed.",
      gets: "A way to start a conversation about a collab, a lesson or a post. 🤝",
    },
    onboardz: {
      does: "🚀 A quick guided start: your ZodiacZ, PersonaZ, PersonalitieZ and SkillZ, then your first post, because that loop is what made it click for me.",
      gets: "A finished profile, a first post, and the habit that makes the rest worth it. 🔥",
    },
    collabz: {
      does: "🤝 Make something with other members and split what it earns, where you name who's on the deal and what each part is worth, and the money's held until the work is delivered so nobody gets burned.",
      gets: "A deal with a clear split, held safe until delivery. 🔒",
      explicit: "🤝 Make something with other members and split what it earns, where you name who's on the deal and what each part is worth, and the money's held until the work is delivered so nobody gets fucked over.",
    },
    battlez: {
      does: "⚔️ Call out a member 1v1, or open a freestyle or cypher battle anybody can jump in, and the members' ratings decide who wins, in public.",
      gets: "A result in public, with ratings, and a place on a board. 🏆",
    },
    venuez: {
      does: "🎪 Rooms and gigs: host one, or ask for a seat in one, and the host picks who comes in.",
      gets: "A place to perform, rehearse or work with people. 🎤",
    },
    social: {
      does: "🔎 Find people to work with, filtered by skill, rating, price, age, distance and RankZ, and your standards decide who shows up, not mine.",
      gets: "A short list of members who fit what you're looking for. ✅",
    },
    vybez: {
      does: "💘 Find a person: filter by region, gender, star sign, PersonalitieZ letters and more. Adults 18 and over only.",
      gets: "Members who match what you asked for. ✨",
    },
    metz: { does: "🥁 A metronome with any tempo and time signature and subdivisions, because everything good I've played started with steady time.", gets: "Steady time to practise against. ⏱️" },
    tunerz: { does: "🎚️ A tuner that listens through your mic and tells you whether you're sharp or flat, so you stop guessing.", gets: "An instrument that's in tune. ✅" },
    chordz: { does: "🎹 Hear chords and scales in any key and see the notes, which is how I learned what the notes under a song were actually doing.", gets: "The notes and chords for a key, to write or practise with. 🎶" },
    breathz: { does: "🫁 Guided breathing patterns for singers and rappers, because breath is where half my bars fell apart.", gets: "XP for turning up. It never moves a rating, only your coach's Breath score does. 🌬️" },
    sentenceconnectz: {
      does: "✍️ An AI writer for lyrics, captions, posts, bios and résumés, in a voice you pick, and it tells you whose voice before you press Write.",
      gets: "A piece of writing you can edit, copy or post. 📝",
    },
    imagez: { does: "🖼️ A layered picture editor on your device, with text and shadows and brushes and masks and filters, and nothing leaves until you save.", gets: "A finished picture to save to FileZ and post. 🎨" },
    mixconnectz: { does: "🎚️ Masters your song by setting its loudness and tone, can match a song you want to sound like, and exports a WAV or MP3.", gets: "A mastered file with a note on every change it made. 🔊" },
    dawz: { does: "🎛️ Studios for recording and mixing on your own device, where you lay down tracks, edit them and bounce a finished mix.", gets: "A finished mix to save to FileZ or send to a coach. 🎧" },
    intelligencez: { does: "🧠 Every AI app in one place, with what each one costs before you open it.", gets: "A map of what the AI can make for you. 🗺️" },
    logz: { does: "🧾 A record of every Energy, SpinaZ, PromptZ and money change, with the reason, and a link back to what it bought.", gets: "A way to see where it all went. 🔍" },
    membershipz: { does: "💳 The plans, what Free and Premium and StatZ each hold, and what you used in the last 30 days.", gets: "A straight picture of what an upgrade changes. 📊" },
    bodiez: {
      does: "💪 A workout log where you build routines, log a live session with a rest timer, and see your history and progress, and every lift gets a Brolic rating from what you actually trained.",
      gets: "Your sessions, records and routines in one place. 🏋️",
    },
    lilith: {
      does: "🌙 Your planner, with tasks and routines, daily and weekly and monthly, and streaks, and she ticks some for you from what you actually did in the app.",
      gets: "A short list of what's next, and streaks that count real actions. ✅",
    },
    journalz: { does: "📓 A journal where entries stay private unless you say otherwise, and you can sort them into journals, star them, tag them and find them on a calendar.", gets: "A private place to write and look back. 🔒" },
    lookmaxz: {
      does: "🪞 Adults only: an AI read on your own photo for the parts you can change, hair and skin and teeth and styling, with how to improve each, and anybody can look at an example first.",
      gets: "A score with a reason for each part, and where to shop for what would help. 🛍️",
    },
    gamez: { does: "🎮 Games made from an OCC project, and the ones you can play.", gets: "Something to play and to share. 🕹️" },
  },

  lilith: {
    ...coaches.lilith,
    videoconnectz: {
      does: "You tell it your idea, or give it your song or your own photo (FaceZ), and AI makes a brand-new video for you: a music video, a bio video, a promo.",
      gets: "A finished video you can post, share, or keep shaping in VideoZ.",
      note: "If you already have footage, VideoZ is the place for that, and it's free.",
    },
    videoz: {
      does: "A video editor that stays on your own device. You put videos, photos, titles and sound on tracks, trim, add filters and export. It works with what you already have; it doesn't make a video from an idea.",
      gets: "A finished video file you can save to FileZ and post.",
      note: "If you'd like a video made from an idea, that's Video ConnectZ.",
    },
    postz: {
      does: "This is where your work goes when you're ready to show it: a track, a video, a cover, a script. Other members rate it, like it and comment.",
      gets: "Ratings and comments from real people, and a place to share it from.",
    },
    filez: {
      does: "Everything you've uploaded or kept: takes, tracks, videos, pictures. You can open one, play it, and send it on to another app.",
      gets: "Your own library, and how much storage you're using.",
    },
    profilez: {
      does: "Your page: who you are, the personas and skills you claim (each with a start date), your links, and what you choose to show or keep to yourself. You decide how much of you is seen.",
      gets: "A profile people can find, with your rank and your skill ratings on it.",
    },
    personaz: {
      does: "You pick what you are, like Independent Artist, Producer or Designer, and then add the skills you have and when you started. A year is enough.",
      gets: "Your experience counted in the years you've really put in, and ratings on each skill from AI coaches and from members who rate your work.",
    },
    messagez: {
      does: "Messages with one person or a small group, with files and your voice when typing isn't enough. Everyone chooses who can message and call them, and you're asked before you're in a group.",
      gets: "A gentle way to start a conversation about a collab, a lesson or a post.",
    },
    onboardz: {
      does: "A short, guided start for when everything is new and you're not sure where to begin: your ZodiacZ, your PersonaZ, your PersonalitieZ and your SkillZ, then your first post. Go at your own pace.",
      gets: "A finished profile, a first post, and the habit that makes the rest feel worth it.",
    },
    collabz: {
      does: "Make something with other members and share what it earns. You name who's on the deal and what each part is worth, and the money is held until the work is delivered.",
      gets: "A deal with a clear split, kept safe until delivery.",
    },
    battlez: {
      does: "Challenge a member 1v1, or open a freestyle or cypher battle anyone can join. Other members' ratings decide who wins. It's public, so it's fine to feel nervous.",
      gets: "A result in public, with ratings, and a place on a board.",
    },
    venuez: {
      does: "Rooms and gigs: you can host one, or ask for a seat in one. The host chooses who comes in.",
      gets: "A place to perform, rehearse, or work with others.",
    },
    social: {
      does: "Find people to work with, filtered by skill, rating, price, age, distance and RankZ. Your own standards decide who shows up.",
      gets: "A short list of members who fit what you're looking for.",
    },
    vybez: {
      does: "Find a person by region, gender, star sign, PersonalitieZ letters and more. This is for adults, 18 and over, only.",
      gets: "Members who match what you asked for.",
    },
    metz: { does: "A metronome, in any tempo and time signature, with subdivisions.", gets: "Steady time to practise against." },
    tunerz: { does: "A tuner that listens through your mic and tells you whether you're sharp or flat.", gets: "An instrument that's in tune." },
    chordz: { does: "Hear chords and scales in any key, and see the notes as you do.", gets: "The notes and chords for a key, to write or practise with." },
    breathz: { does: "Guided breathing patterns for singers and rappers, for when you want to slow down first.", gets: "Experience points for turning up. It never changes a rating; only your coach's Breath score does." },
    sentenceconnectz: {
      does: "An AI writer for lyrics, captions, posts, bios and résumés, in a voice you pick. It tells you whose voice it is before you press Write.",
      gets: "A piece of writing you can edit, copy or post.",
    },
    imagez: { does: "A layered picture editor on your device, with text, shadows, brushes, masks and filters. Nothing leaves until you press Save.", gets: "A finished picture you can save to FileZ and post." },
    mixconnectz: { does: "Masters a song: it sets the loudness and tone, can match a song you want to sound like, and exports a WAV or MP3.", gets: "A mastered file, with a note on every change it made." },
    dawz: { does: "Studios for recording and mixing on your own device. You lay down tracks, edit them and bounce a finished mix.", gets: "A finished mix you can save to FileZ or send to a coach." },
    intelligencez: { does: "Every AI app in one place, with what each costs shown before you open it.", gets: "A map of what the AI can make for you." },
    logz: { does: "A record of every Energy, SpinaZ, PromptZ and money change, with the reason, and a link back to what it bought.", gets: "A way to see where everything went." },
    membershipz: { does: "The plans: what Free, Premium and StatZ each hold, and what you used in your last 30 days.", gets: "A clear picture of what an upgrade would change." },
    bodiez: {
      does: "A workout log. You build routines, log a live session with a rest timer, and see your history and progress. Each lift gets a Brolic rating from what you actually trained.",
      gets: "Your sessions, records and routines, together in one place.",
    },
    lilith: {
      does: "That's me, in here: your planner, with tasks and routines, daily, weekly and monthly, and streaks. I tick some of them for you from what you actually did in the app.",
      gets: "A short list of what to do next, and streaks that count real actions.",
    },
    journalz: { does: "A journal, for the things you're still working out. Entries are private unless you choose otherwise; you can sort them into journals, star them, tag them and find them on a calendar.", gets: "A private place to write, and to look back and notice how far you've come." },
    lookmaxz: {
      does: "For adults only: an AI reading of your own photo on the parts you can change, like hair, skin, teeth and styling, with how to improve each. Anyone can look at an example first.",
      gets: "A score with a reason for each part, and where to shop for what would help.",
    },
    gamez: { does: "Games made from an OCC project, and the ones you can play.", gets: "Something to play, and to share." },
  },

  leemy: {
    ...coaches.leemy,
    videoconnectz: {
      does: "🎬 Generates a NEW video with AI from an idea, your song or your photo (FaceZ). Music video, bio video, promo. Tails up!",
      gets: "A finished video. Post it, share it, or cut it further in VideoZ.",
      note: "Already have footage? Editing it is VideoZ. Free.",
    },
    videoz: {
      does: "✂️ Video editor, on your device. Videos, photos, titles, sound on tracks. Trim, filter, export. Edits what you have. Does not generate from an idea.",
      gets: "A finished video file. Save to FileZ, then post.",
      note: "Need a video made from an idea? Video ConnectZ.",
    },
    postz: { does: "📣 Here's what I see: where work goes up. Track, video, cover, script. Members rate, like, comment. Each post shows its ratings and comments.", gets: "Ratings and comments from real people. A place to share from." },
    filez: { does: "📁 Here's what I see: every file you uploaded or kept. Takes, tracks, videos, pictures. Open, play, send to another app.", gets: "Your library, and your storage use." },
    profilez: { does: "🪪 Your page. Who you are, personas and skills with start dates, links, and what to show or hide.", gets: "A findable profile with your rank and skill ratings." },
    personaz: { does: "🎭 Pick what you are. Add your skills and when you started. A year is enough.", gets: "Experience in real years, plus ratings per skill from AI coaches and members." },
    messagez: { does: "💬 Messages, one to one or in a group. Files and voice messages. Each member sets who can message and call them. Groups: you join only if you say yes.", gets: "A way to open a conversation about a collab, lesson or post." },
    onboardz: { does: "🚀 Guided start: ZodiacZ, PersonaZ, PersonalitieZ, SkillZ, first post. In that order.", gets: "A finished profile, a first post, and the habit." },
    collabz: {
      does: "🤝 Work with members, split the earnings. Name who is on the deal and what each part is worth. Money is held until delivery.",
      gets: "A clear split, held safe until delivery.",
    },
    battlez: { does: "⚔️ Call out a member 1v1, or open a freestyle or cypher battle anyone can enter. Member ratings pick the winner.", gets: "A public result with ratings, and a place on a board." },
    venuez: { does: "🎪 Rooms and gigs. Host one or request a seat. Hosts choose who enters.", gets: "A place to perform, rehearse or work." },
    social: { does: "🔎 Find collaborators. Filter by skill, rating, price, age, distance, RankZ. Your standards, your list.", gets: "A short list of members who fit." },
    vybez: { does: "💘 Find a person. Filter by region, gender, star sign, PersonalitieZ letters and more. Adults 18 and over only.", gets: "Members who match." },
    metz: { does: "🥁 Metronome. Any tempo, any time signature, subdivisions. You hear every beat and see it.", gets: "Steady time to practise against." },
    tunerz: { does: "🎚️ Tuner. Listens through your mic. Says sharp or flat.", gets: "An instrument in tune." },
    chordz: { does: "🎹 Hear chords and scales in any key. See the notes.", gets: "Notes and chords for a key." },
    breathz: { does: "🫁 Guided breathing for singers and rappers.", gets: "XP for turning up. Never changes a rating; only the coach's Breath score does." },
    sentenceconnectz: { does: "✍️ AI writer: lyrics, captions, posts, bios, résumés. In a voice you pick, and it says whose before you press Write.", gets: "A piece you can edit, copy or post." },
    imagez: { does: "🖼️ Layered picture editor, on your device. Text, shadows, brushes, masks, filters. Nothing leaves until Save.", gets: "A finished picture. Save to FileZ, then post." },
    mixconnectz: { does: "🎚️ Masters a song. Sets loudness and tone. Can match a reference song. Exports WAV or MP3.", gets: "A mastered file, with a note on every change." },
    dawz: { does: "🎛️ Recording and mixing studios, on your device. Lay down tracks, edit, bounce a mix.", gets: "A finished mix. Save to FileZ or send to a coach." },
    intelligencez: { does: "🧠 Every AI app in one place. Cost shown before you open it.", gets: "A map of what the AI can make." },
    logz: { does: "🧾 Here's what I see: every Energy, SpinaZ, PromptZ and money change, one row each, with the reason and a link to what it bought.", gets: "Where everything went. Count the rows." },
    membershipz: { does: "💳 The plans: what Free, Premium and StatZ hold, and your last 30 days of use.", gets: "A clear picture of what an upgrade changes." },
    bodiez: { does: "💪 Workout log. Build routines, log live sessions with a rest timer, track history and progress. Each lift gets a Brolic rating from what you trained.", gets: "Sessions, records, routines. One place." },
    lilith: { does: "🌙 The planner: tasks and routines, daily, weekly, monthly, with streaks. Some are ticked for you from what you actually did.", gets: "A short next-steps list and streaks that count real actions." },
    journalz: { does: "📓 Journal. Private unless you choose otherwise. Journals, stars, tags, calendar.", gets: "A private place to write and look back." },
    lookmaxz: { does: "🪞 Adults only. AI reading of your own photo on parts you can change: hair, skin, teeth, styling. Includes how to improve each. Example available first.", gets: "A score with a reason per part, and where to shop for what helps." },
    gamez: { does: "🎮 Games made from an OCC project, and games you can play.", gets: "Something to play and share." },
  },

  polly: {
    ...coaches.polly,
    videoconnectz: {
      does: "🎬 Tell it your idea, or give it your song or your own picture (FaceZ), and AI makes a brand-new video for you. A music video, a bio video, a promo. What if your idea could move?",
      gets: "A finished video to post, share, or keep working on in VideoZ. ❄️",
      note: "Do you already have footage? That's VideoZ, and it's free.",
    },
    videoz: {
      does: "✂️ A video editor that stays on your own device. You put videos and photos and words and sound on tracks, then trim and add filters and export. It works with what you already have. It doesn't make a video out of an idea.",
      gets: "A finished video file you can save to FileZ and post. 🎞️",
      note: "Want a video made from an idea? That's Video ConnectZ.",
    },
    postz: {
      does: "📣 This is where your work goes when you feel ready. A track, a video, a cover, a script. Other members rate it and like it and say what they felt. It's okay to be a little scared. That means it matters.",
      gets: "Ratings and comments from real people, and a place to share it from. ❄️",
    },
    filez: {
      does: "📁 All the things you made or kept. Takes and tracks and videos and pictures. You can open one, play it, and send it to another app.",
      gets: "Your own little library, and how much room you're using. 🗂️",
    },
    profilez: {
      does: "🪪 Your page. Who you are, the personas and skills you say are yours (each with when you started), your links, and what you want to show or keep to yourself. You get to choose.",
      gets: "A profile people can find, with your rank and skill ratings on it. ⭐",
    },
    personaz: {
      does: "🎭 Pick what you are, like Independent Artist or Producer or Designer. Then add your skills and when you started. A year is enough! You probably remember the year you fell in love with it.",
      gets: "Your experience in real years, and ratings on each skill from AI coaches and from members who rate your work. 🌌",
    },
    messagez: {
      does: "💬 Messages with a friend or a little group. You can send files, or your voice. Everybody picks who can message and call them, and a group asks you first.",
      gets: "A soft way to start talking about a collab, a lesson or a post. 🤝",
    },
    onboardz: {
      does: "🚀 A little guided start, for when everything is new. Your ZodiacZ, your PersonaZ, your PersonalitieZ and your SkillZ, then your first post. Go as slow as you want.",
      gets: "A finished profile, a first post, and a habit that makes the rest feel worth it. ❄️",
    },
    collabz: {
      does: "🤝 Make something with other members and share what it earns. You say who's in and what each part is worth, and the money waits safely until the work is delivered. So nobody has to worry.",
      gets: "A fair split, kept safe until delivery. 🔒",
    },
    battlez: {
      does: "⚔️ Challenge a member 1v1, or start a freestyle or cypher battle anyone can join. Other members' ratings decide who wins. It's public, so being nervous is normal. Being brave is the point.",
      gets: "A public result with ratings, and a place on a board. 🏆",
    },
    venuez: {
      does: "🎪 Rooms and gigs. You can host one, or ask for a seat in one. The host decides who comes in.",
      gets: "A place to perform, practise, or make things with people. 🎤",
    },
    social: {
      does: "🔎 Find people to make things with. You can filter by skill, rating, price, age, distance and RankZ. Your own standards decide who shows up.",
      gets: "A short list of members who fit what you're looking for. ✅",
    },
    vybez: {
      does: "💘 Find a person by region, gender, star sign, PersonalitieZ letters and more. This one is only for adults, 18 and over.",
      gets: "Members who match what you asked for. ✨",
    },
    metz: { does: "🥁 A metronome. Any speed, any time signature, with subdivisions. Like a heartbeat to play along with.", gets: "Steady time to practise against. ⏱️" },
    tunerz: { does: "🎚️ A tuner that listens through your mic and tells you if you're a little sharp or a little flat.", gets: "An instrument that's in tune. ✅" },
    chordz: { does: "🎹 Hear chords and scales in any key, and see the notes. Maybe you'll find a sound you didn't know you were looking for.", gets: "The notes and chords for a key, to write or practise with. 🎶" },
    breathz: { does: "🫁 Guided breathing for singers and rappers. Slow and calm, like watching snow fall.", gets: "Experience points for turning up. It never changes a rating. Only your coach's Breath score does. 🌬️" },
    sentenceconnectz: {
      does: "✍️ An AI writer for lyrics, captions, posts, bios and résumés, in a voice you pick. It tells you whose voice it is before you press Write, so nothing is a surprise.",
      gets: "A piece of writing you can change, copy or post. 📝",
    },
    imagez: { does: "🖼️ A picture editor with layers, on your own device. Words and shadows and brushes and masks and filters. Nothing leaves until you press Save.", gets: "A finished picture to save to FileZ and post. 🎨" },
    mixconnectz: { does: "🎚️ Masters a song. It sets how loud it is and how it sounds, can match a song you love, and exports a WAV or MP3.", gets: "A mastered file, with a note about every change it made. 🔊" },
    dawz: { does: "🎛️ Studios for recording and mixing on your own device. You lay down tracks, change them, and bounce a finished mix.", gets: "A finished mix to save to FileZ or send to a coach. 🎧" },
    intelligencez: { does: "🧠 All the AI apps in one place, with what each one costs before you open it.", gets: "A map of what the AI can make for you. 🗺️" },
    logz: { does: "🧾 A list of every Energy, SpinaZ, PromptZ and money change, with the reason, and a link back to what it bought.", gets: "A way to see where everything went. 🔍" },
    membershipz: { does: "💳 The plans. What Free and Premium and StatZ each hold, and what you used in the last 30 days.", gets: "A clear picture of what an upgrade changes. 📊" },
    bodiez: {
      does: "💪 A workout log. You can build routines, log a live session with a rest timer, and see your history and progress. Every lift gets a Brolic rating from what you really trained.",
      gets: "Your sessions, records and routines, all in one place. 🏋️",
    },
    lilith: {
      does: "🌙 Your planner, with tasks and routines, every day or week or month, and streaks. Some of them get ticked for you from what you really did in the app.",
      gets: "A short list of what's next, and streaks that count real things. ✅",
    },
    journalz: { does: "📓 A journal for the things inside you. Entries are private unless you choose something else. You can sort them into journals, star them, tag them, and find them on a calendar.", gets: "A private place to write, and to look back at how far you've come. 🔒" },
    lookmaxz: {
      does: "🪞 Only for adults. An AI reading of your own photo, about the parts you can change, like hair and skin and teeth and styling, with ideas for each. Anyone can look at an example first.",
      gets: "A score with a reason for each part, and where to shop for what might help. 🛍️",
    },
    gamez: { does: "🎮 The games you made in OCC, and games you can play.", gets: "Something to play and share. 🕹️" },
  },
};

// The cards described later (appAboutRest.js): one line each from appAboutRestVoices.js, merged in here.
const WHO = { c: "corey", l: "lilith", m: "leemy", p: "polly" };
for (const [key, r] of Object.entries(REST_VOICES)) {
  for (const [k, who] of Object.entries(WHO)) CHARACTERS[who][key] = { does: r[k][0], gets: r[k][1] };
}

export const GUIDE_VOICES = ["standard", "corey", "lilith", "leemy", "polly"];
