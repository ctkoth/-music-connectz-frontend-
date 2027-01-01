// Which books on BookZ's shelves are for which PersonaZ skill, so every persona and every skill in personaSkills.js has at
// least one. The books, covers and summaries are the server's (apps/economy/bookz_catalog.py); this only holds their keys,
// and a key the server does not send is skipped.
//
// `*` is a category's own books: what any skill in it falls back to. A skill is listed only when a book fits it better.
// Some software has no book worth a summary (Luna, Waveform, Affinity...), so it gets the craft's own guide.
import { PERSONA_LABELS, PERSONA_SKILLS } from "./personaSkills.js";

const DAWS = {
  "*": ["home-recording-for-musicians-for-dummies"], any_daw: ["home-recording-for-musicians-for-dummies", "modern-recording-techniques"],
  ableton: ["making-music"], bitwig: ["making-music", "dance-music-manual"], flstudio: ["fl-studio-cookbook"], reason: ["dance-music-manual"],
  audacity: ["the-book-of-audacity"], garageband: ["garageband-for-dummies"], logic: ["logic-pro-x-for-dummies"], protools: ["pro-tools-all-in-one-for-dummies"],
  audition: ["producing-great-sound-for-film-and-video"], reaper: ["mixing-secrets-for-the-small-studio"], cubase: ["modern-recording-techniques"],
  studioone: ["modern-recording-techniques"], waveform: ["mixing-secrets-for-the-small-studio"],
};
const ACTING = {
  "*": ["an-actor-prepares"], any_acting: ["an-actor-prepares", "respect-for-acting"], scene_work: ["sanford-meisner-on-acting"],
  character_development: ["the-power-of-the-actor", "respect-for-acting"], monologues: ["audition"], improv: ["impro", "truth-in-comedy"],
  stage_acting: ["respect-for-acting"], screen_acting: ["acting-in-film"], emotional_range: ["the-intent-to-live"],
};
const SCREEN = {
  "*": ["story"], any_genre: ["story", "save-the-cat"], drama: ["story"], comedy: ["the-comic-toolbox", "born-standing-up"], action: ["save-the-cat"],
  thriller: ["hitchcock"], scifi: ["dune", "neuromancer"], fantasy: ["the-hobbit"], horror: ["danse-macabre", "frankenstein"],
  romance: ["pride-and-prejudice"], indie: ["rebel-without-a-crew"],
};
const POSTING = {
  "*": ["crushing-it"], any_content: ["crushing-it", "show-your-work"], selfies: ["read-this-if-you-want-to-take-great-photographs"],
  tiktok: ["contagious"], instagram_reels: ["crushing-it"], youtube_shorts: ["youtube-secrets"],
};

export const SKILL_BOOKS = {
  indieartist: {
    "String Instruments": {
      "*": ["guitar-for-dummies"], any_string: ["guitar-for-dummies", "the-inner-game-of-music"], electric_guitar: ["fretboard-logic", "the-guitar-handbook"], bass_guitar: ["bass-guitar-for-dummies", "standing-in-the-shadows-of-motown"],
      ukulele: ["ukulele-for-dummies"], banjo: ["banjo-for-dummies"], mandolin: ["mandolin-for-dummies"], violin: ["violin-for-dummies", "principles-of-violin-playing-and-teaching"],
      viola: ["playing-the-viola"], cello: ["cello-technique"], double_bass: ["the-evolving-bassist"], harp: ["the-harp"],
    },
    "Keyboard Instruments": {
      "*": ["piano-for-dummies"], acoustic_piano: ["the-art-of-piano-playing", "playing-the-piano-for-pleasure"], synthesizer: ["analog-days", "how-to-make-a-noise"], organ: ["all-the-stops"],
      harpsichord: ["essay-on-the-true-art-of-playing-keyboard-instruments"], accordion: ["squeeze-this"],
    },
    "Percussion Instruments": { "*": ["drums-for-dummies"], any_percussion: ["drums-for-dummies", "the-drummer-s-bible"], drums_snare: ["stick-control"], drums_bass: ["bass-drum-control"], drums_bongo: ["conga-drumming"], cymbals: ["the-cymbal-book"] },
    "Rapping": {
      "*": ["the-rap-year-book"], any_rapping: ["how-to-rap", "book-of-rhymes"], alternative_rap: ["dilla-time"], boom_bap: ["check-the-technique"], chopper: ["how-to-rap"],
      conscious_rap: ["decoded"], crunk: ["third-coast"], snap: ["third-coast"], drill: ["ballad-of-the-bullet"], emo_rap: ["nothing-feels-good"], g_funk: ["original-gangstas"], gangsta_rap: ["original-gangstas"],
      hardcore_hip_hop: ["the-tao-of-wu"], jazz_rap: ["go-ahead-in-the-rain"], mumble_rap: ["rap-capital"], club_rap: ["rap-capital"], pop_rap: ["the-song-machine"], old_school: ["can-t-stop-won-t-stop"], trap: ["the-autobiography-of-gucci-mane"],
    },
    "Singing": {
      "*": ["singing-for-dummies"], any_singing: ["set-your-voice-free", "singing-for-dummies"], bass: ["the-structure-of-singing"], baritone: ["discover-your-voice"],
      tenor: ["the-structure-of-singing"], countertenor: ["the-naked-voice"], contralto: ["the-diagnosis-and-correction-of-vocal-faults"], alto: ["the-contemporary-singer"],
      mezzo_soprano: ["vocal-workouts-for-the-contemporary-singer"], soprano: ["the-naked-voice"],
    },
    "Performance": {
      "*": ["the-inner-game-of-music"], any_performance: ["effortless-mastery"], songwriting: ["writing-better-lyrics", "how-to-write-one-song"], vocals: ["the-contemporary-singer"],
      freestyle: ["how-to-rap"], stage_presence: ["tom-jackson-s-live-music-method"], touring: ["tour-smart"],
    },
    "Release Craft": {
      "*": ["how-to-make-it-in-the-new-music-business"], cover_art: ["100-best-album-covers"], playlist_pitching: ["hit-makers"], fan_building: ["superfans"],
    },
  },
  producer: {
    "Music DAWs": DAWS,
    "Production Techniques": {
      "*": ["the-music-producer-s-handbook"], any_production: ["the-music-producer-s-handbook", "behind-the-glass"], beat_making: ["dilla-time", "making-beats"], sampling: ["creative-license", "making-beats"],
      sound_design: ["sound-design"], arrangement: ["the-study-of-orchestration"], synthesis: ["how-to-make-a-noise"], drum_programming: ["dance-music-manual"],
    },
  },
  mixengineer: {
    "Music DAWs": DAWS,
    "Engineering Skills": {
      "*": ["the-mixing-engineer-s-handbook"], mixing: ["mixing-secrets-for-the-small-studio", "zen-and-the-art-of-mixing"], mastering: ["mastering-audio", "the-mastering-engineer-s-handbook"],
      eq: ["mixing-audio"], compression: ["mixing-audio", "sound-fx"], reverb_fx: ["sound-fx", "the-art-of-mixing"], vocal_tuning: ["mixing-secrets-for-the-small-studio"], stem_prep: ["modern-recording-techniques"],
    },
  },
  ghostwriter: {
    "Writing": {
      "*": ["writing-better-lyrics"], any_writing: ["on-writing", "bird-by-bird", "the-war-of-art"], bars: ["book-of-rhymes"], hooks: ["the-song-machine"], toplines: ["melody-in-songwriting"],
      storytelling: ["story"], concept_development: ["tunesmith"], punch_ins: ["how-to-rap"],
    },
  },
  designer: {
    "Design Software": {
      "*": ["the-non-designer-s-design-book"], photoshop: ["photoshop-compositing-secrets"], illustrator: ["vector-basic-training"], indesign: ["indesign-type"], figma: ["don-t-make-me-think"], canva: ["canva-for-dummies"],
      coreldraw: ["vector-basic-training"], affinity: ["vector-basic-training"], sketch: ["don-t-make-me-think"], blender: ["blender-for-dummies"], after_effects_design: ["creating-motion-graphics-with-after-effects"],
    },
    "Design Skills": {
      "*": ["universal-principles-of-design"], cover_art_design: ["100-best-album-covers"], composition: ["grid-systems-in-graphic-design"], color_theory: ["interaction-of-color"],
      typography: ["thinking-with-type", "the-elements-of-typographic-style"], brand_identity: ["designing-brand-identity", "logo-design-love"], ui_ux: ["the-design-of-everyday-things", "don-t-make-me-think"],
      visual_storytelling: ["understanding-comics"], icon_design: ["the-icon-handbook"],
    },
  },
  videographer: {
    "Video Software": { "*": ["the-technique-of-film-and-video-editing"], premiere: ["adobe-premiere-pro-for-dummies"], finalcut: ["final-cut-pro-for-dummies"], resolve: ["color-correction-handbook"], aftereffects: ["creating-motion-graphics-with-after-effects"], obs: ["youtube-secrets"] },
    "Video Skills": {
      "*": ["the-filmmaker-s-handbook"], filming: ["how-to-shoot-video-that-doesn-t-suck"], cinematography: ["the-five-c-s-of-cinematography", "cinematography-theory-and-practice"],
      camera_operation: ["cinematography-theory-and-practice"], lighting: ["set-lighting-technician-s-handbook", "light-science-and-magic"], audio_capture: ["producing-great-sound-for-film-and-video"],
      editing: ["in-the-blink-of-an-eye"], color_grading: ["color-correction-handbook"], motion_graphics: ["creating-motion-graphics-with-after-effects"], storyboarding: ["directing-the-story"],
      music_video: ["money-for-nothing"], social_optimization: ["youtube-secrets"], drone: ["the-complete-guide-to-drones"],
    },
  },
  developer: {
    "Languages": {
      "*": ["the-pragmatic-programmer"], python: ["automate-the-boring-stuff-with-python"], javascript: ["eloquent-javascript"], typescript: ["programming-typescript"], java: ["effective-java"],
      csharp: ["c-in-depth"], cpp: ["effective-modern-c"], go: ["the-go-programming-language"], rust: ["the-rust-programming-language"], swift: ["swift-programming"], kotlin: ["kotlin-in-action"],
    },
    "Build Skills": {
      "*": ["clean-code"], frontend: ["eloquent-javascript", "don-t-make-me-think"], backend: ["designing-data-intensive-applications"], mobile: ["kotlin-in-action", "swift-programming"],
      audio_dsp: ["designing-audio-effect-plug-ins-in-c"], apis: ["designing-data-intensive-applications"], devops: ["the-phoenix-project"],
    },
  },
  actor: { "Acting": ACTING, "TV/Film Genres": SCREEN, "Content": POSTING },
  actress: { "Acting": ACTING, "TV/Film Genres": SCREEN, "Content": POSTING },
  dancer: {
    "Dance Styles": {
      "*": ["foundation-b-boys-b-girls-and-hip-hop-culture-in-new-york"], any_dance: ["the-creative-habit"], ballet: ["apollo-s-angels"], contemporary: ["blood-memory"], jazz: ["jazz-dance"],
      street_jazz: ["jazz-dance"], latin: ["spinning-mambo-into-salsa"], tap: ["what-the-eye-hears"],
    },
    "Performance": {
      "*": ["life-in-motion"], any_performance: ["the-creative-habit"], choreography: ["the-intimate-act-of-choreography", "the-creative-habit"], video_dance: ["money-for-nothing"],
      teaching: ["dance-teaching-methods-and-curriculum-design"],
    },
  },
  band: {
    "Band Line-Up": {
      "*": ["our-band-could-be-your-life"], any_band_role: ["our-band-could-be-your-life", "life"], lead_guitar: ["guitar-for-dummies", "the-guitar-handbook"],
      rhythm_guitar: ["fretboard-logic"], band_bass: ["bass-guitar-for-dummies", "standing-in-the-shadows-of-motown"], band_keys: ["piano-for-dummies"],
      band_drums: ["drums-for-dummies", "the-drummer-s-bible"],
    },
    "Band Craft": {
      "*": ["our-band-could-be-your-life"], band_arranging: ["the-complete-musician"], tight_rehearsals: ["tom-jackson-s-live-music-method"],
      jamming: ["the-jazz-theory-book", "effortless-mastery"], live_tracking: ["modern-recording-techniques"],
    },
    "Band Shows": {
      "*": ["tom-jackson-s-live-music-method"], any_band_show: ["tom-jackson-s-live-music-method", "get-in-the-van"], band_touring: ["the-tour-book", "tour-smart", "get-in-the-van"],
      festival_gigs: ["the-tour-book"], opening_act: ["tour-smart"],
    },
    "Band Business": {
      "*": ["the-musician-s-handbook"], any_band_business: ["the-musician-s-handbook", "how-to-make-it-in-the-new-music-business"], gig_booking: ["tour-smart"],
      band_agreement: ["all-you-need-to-know-about-the-music-business"], band_releases: ["how-to-make-it-in-the-new-music-business"], band_fans: ["tribes"],
    },
  },
  deejay: {
    "DJ Craft": {
      "*": ["how-to-dj-right"], any_deejay: ["djing-for-dummies", "how-to-dj-right", "rock-the-dancefloor"], beatmatching: ["djing-for-dummies"], harmonic_mixing: ["music-theory-for-dummies"],
      scratching: ["groove-music"], beat_juggling: ["groove-music"], crate_digging: ["dust-grooves", "last-night-a-dj-saved-my-life"], set_planning: ["rock-the-dancefloor"],
      crowd_reading: ["last-night-a-dj-saved-my-life"], live_remixes: ["making-beats"], deejay_hosting: ["the-mobile-dj-handbook"],
    },
    "DJ Gear": { "*": ["djing-for-dummies"], turntables: ["groove-music", "dust-grooves"], cdjs: ["how-to-dj-right"], dj_controller: ["rock-the-dancefloor"] },
    "DJ Sets": {
      "*": ["rock-the-dancefloor"], any_deejay_set: ["how-to-dj-right"], club_sets: ["last-night-a-dj-saved-my-life"], wedding_sets: ["the-mobile-dj-handbook"],
    },
  },
  mime: {
    "Performance": {
      "*": ["mime-spoken-here"], lipsync: ["acting-in-film"], selfie: ["read-this-if-you-want-to-take-great-photographs"], dance: ["the-creative-habit"], drama: ["an-actor-prepares"],
      comedy: ["truth-in-comedy", "born-standing-up"], character_movement: ["the-moving-body"],
    },
  },
  director: {
    "Direction": {
      "*": ["making-movies"], any_direction: ["making-movies", "on-directing-film"], shot_calling: ["film-directing-shot-by-shot"], talent_direction: ["directing-actors"],
      scene_blocking: ["film-directing-shot-by-shot"], treatment_writing: ["save-the-cat"], set_management: ["making-movies", "the-checklist-manifesto"],
    },
  },
  manager: {
    "Leadership": {
      "*": ["the-making-of-a-manager"], any_leadership: ["the-making-of-a-manager", "artist-management-for-the-music-business"], strategic_planning: ["good-strategy-bad-strategy"],
      team_leadership: ["the-five-dysfunctions-of-a-team"], communication: ["crucial-conversations"], conflict_resolution: ["getting-to-yes"], decision_making: ["decisive"],
    },
    "Operations": {
      "*": ["artist-management-for-the-music-business"], project_management: ["getting-things-done"], performance_tracking: ["measure-what-matters"], resource_management: ["all-you-need-to-know-about-the-music-business"],
      release_planning: ["how-to-make-it-in-the-new-music-business"],
    },
  },
  arscout: {
    "Scouting": {
      "*": ["the-soundtrack-of-my-life"], any_scouting: ["the-soundtrack-of-my-life", "siren-song", "sing-to-me"], talent_spotting: ["the-producer", "siren-song", "moneyball"], market_analysis: ["hit-makers", "cowboys-and-indies"],
      deal_structuring: ["all-you-need-to-know-about-the-music-business", "music-money-and-success", "the-mansion-on-the-hill"], roster_building: ["the-last-sultan", "who"], trend_reading: ["the-tipping-point", "superforecasting"],
    },
  },
  weightlifter: {
    "Training": {
      "*": ["starting-strength"], any_training: ["strength-training-anatomy"], bodybuilding: ["the-new-encyclopedia-of-modern-bodybuilding", "bigger-leaner-stronger"],
      strength_training: ["starting-strength", "practical-programming-for-strength-training"], calisthenics: ["you-are-your-own-gym"], strongman: ["power-to-the-people"],
    },
    "Coaching": {
      "*": ["starting-strength"], any_coaching: ["the-new-encyclopedia-of-modern-bodybuilding", "strength-training-anatomy"], personal_training: ["bigger-leaner-stronger"], program_design: ["practical-programming-for-strength-training"],
      powerlifting: ["power-to-the-people"], olympic_lifting: ["olympic-weightlifting"], mobility: ["becoming-a-supple-leopard"],
    },
    "Space": { "*": ["gym-launch-secrets"], home_gym: ["you-are-your-own-gym"], equipment_share: ["what-s-mine-is-yours"] },
  },
};

// The SkillZ coaches' own books, instrument by instrument.
export const COACH_BOOKS = {
  singz: ["🎤 SingZ", ["set-your-voice-free", "singing-for-dummies", "the-contemporary-singer", "discover-your-voice", "the-naked-voice", "the-structure-of-singing"]],
  rapz: ["🎙️ RapZ", ["how-to-rap", "book-of-rhymes", "the-anthology-of-rap", "the-rap-year-book", "check-the-technique", "decoded"]],
  guitarz: ["🎸 GuitarZ", ["guitar-for-dummies", "fretboard-logic", "zen-guitar", "the-guitar-handbook", "ukulele-for-dummies", "banjo-for-dummies", "mandolin-for-dummies"]],
  bassz: ["🎵 BassZ", ["bass-guitar-for-dummies", "standing-in-the-shadows-of-motown", "the-evolving-bassist"]],
  keyz: ["🎹 KeyZ", ["piano-for-dummies", "the-art-of-piano-playing", "playing-the-piano-for-pleasure", "analog-days", "all-the-stops", "essay-on-the-true-art-of-playing-keyboard-instruments", "squeeze-this"]],
  drumz: ["🥁 DrumZ", ["drums-for-dummies", "stick-control", "the-drummer-s-bible", "bass-drum-control", "the-cymbal-book"]],
  violinz: ["🎻 ViolinZ", ["violin-for-dummies", "principles-of-violin-playing-and-teaching", "playing-the-viola", "cello-technique", "the-harp"]],
  flutez: ["🪈 FluteZ", ["the-flute-book", "on-playing-the-flute"]],
  saxz: ["🎷 SaxZ", ["the-art-of-saxophone-playing", "the-devil-s-horn"]],
  clarinetz: ["🎶 ClarinetZ", ["the-art-of-clarinet-playing", "the-clarinet"]],
  trumpetz: ["🎺 TrumpetZ", ["trumpet-for-dummies", "the-art-of-trumpet-playing"]],
  producez: ["🎚️ ProduceZ", ["the-music-producer-s-handbook", "making-beats", "dilla-time", "making-music", "mixing-secrets-for-the-small-studio", "mixing-audio"]],
  dancez: ["💃 DanceZ", ["the-intimate-act-of-choreography", "jazz-dance", "dance-teaching-methods-and-curriculum-design"]],
  actz: ["🎭 ActZ", ["respect-for-acting", "acting-in-film", "sanford-meisner-on-acting", "audition", "impro"]],
  mimez: ["🤫 MimeZ", ["mime-spoken-here", "an-actor-prepares"]],
  dj: ["🎧 DJ", ["djing-for-dummies", "how-to-dj-right", "rock-the-dancefloor", "last-night-a-dj-saved-my-life", "groove-music", "the-mobile-dj-handbook", "dust-grooves"]],
  songz: ["🎼 SongZ", ["writing-better-lyrics", "how-to-write-one-song", "tunesmith", "melody-in-songwriting", "the-song-machine"]],
};

/** Where a shelf of a persona's books sits on the screen, so a button elsewhere can land on it. */
export const shelfSpot = (category) => `bookz-for-${category.toLowerCase().replace(/[^a-z]+/g, "-")}`;

// A saved PersonaZ carries the NAME it had when it was picked ("Producer", "Beat Producer", "GhostWriter"), not the key.
const NAMED = [["indieartist", /artist|rapper|singer/], ["mixengineer", /mix|master/], ["producer", /producer|beat/], ["ghostwriter", /writer/], ["designer", /design/],
  ["videographer", /video/], ["developer", /develop|coder/], ["actress", /actress/], ["actor", /actor/], ["dancer", /danc/], ["deejay", /deejay|\bdj\b/], ["band", /\bband\b/], ["mime", /mime/], ["director", /director/],
  ["manager", /manager/], ["arscout", /scout|a&r/], ["weightlifter", /lift/]];
export function personaKeyFor(name) {
  const n = String(name || "").toLowerCase();
  return PERSONA_LABELS[n] ? n : NAMED.find(([, re]) => re.test(n))?.[0] || null;
}

/** The book keys for one skill. */
export function booksForSkill(persona, category, skill) {
  const c = SKILL_BOOKS[persona]?.[category];
  return c?.[skill] || c?.["*"] || [];
}

/** A coach's books, in the shape personaShelves gives. */
export function coachShelves(coach, books) {
  const [label, keys] = COACH_BOOKS[coach] || ["", []];
  const rows = keys.map((k) => books.find((b) => b.key === k)).filter(Boolean).map((book) => ({ book, skills: [] }));
  return rows.length ? [{ category: label, books: rows }] : [];
}

/** The server's `topics` (faiths, politics, college courses), in the same shape. */
export function topicShelves(topic, books) {
  const known = new Map(books.map((b) => [b.key, b]));
  return topic.rows.map((r) => ({ category: r.label, books: r.books.filter((k) => known.has(k)).map((k) => ({ book: known.get(k), skills: [] })) }))
    .filter((x) => x.books.length);
}

/** One persona's books by category: [{ category, books: [{ book, skills: [labels] }] }]. A book for several skills is listed
 *  once and names them. `books` is what the server sent. */
export function personaShelves(persona, books) {
  const known = new Map(books.map((b) => [b.key, b]));
  return Object.entries(PERSONA_SKILLS[persona] || {}).map(([category, skills]) => {
    const rows = new Map();
    for (const [skill, label] of Object.entries(skills)) {
      for (const k of booksForSkill(persona, category, skill)) {
        if (!known.has(k)) continue;
        if (!rows.has(k)) rows.set(k, { book: known.get(k), skills: [] });
        rows.get(k).skills.push(label);
      }
    }
    return { category, books: [...rows.values()] };
  }).filter((x) => x.books.length);
}
