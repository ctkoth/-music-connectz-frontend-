// PersonaZ skill taxonomy.
//
// Shape follows musicconnectz_code_2.2: persona → category → { key: "Label 🎛️" }.
// Two things carried over deliberately from 2.2:
//   * every skill carries an emoji, so the picker reads at a glance;
//   * categories split TOOLS from TECHNIQUE — "which DAW" and "can you mix"
//     are different questions, and a collaborator filters on different ones.
//   * each category opens with an "Any …" wildcard, so a member can claim the
//     category without itemising it.
//
// What 2.2 did not have: a start date per skill. The backend derives a member's
// experience from the earliest date on their skills (profile_max_experience),
// so the date is the part that turns a claimed skill into years served.

const DAWS = {
  any_daw: "Any DAW 🎛️",
  ableton: "Ableton Live 🎵",
  audition: "Adobe Audition 🎙️",
  audacity: "Audacity 🎧",
  bitwig: "Bitwig Studio 🎚️",
  cakewalk: "Cakewalk 🎼",
  cubase: "Cubase 🎛️",
  flstudio: "FL Studio 🎚️",
  garageband: "GarageBand 🎵",
  logic: "Logic Pro 🎵",
  luna: "Luna ☁️",
  mixcraft: "Mixcraft 🎚️",
  studioone: "Studio One 🎛️",
  protools: "Pro Tools 🎙️",
  reason: "Reason 🎛️",
  reaper: "Reaper 🔧",
  waveform: "Waveform Pro 📊",
};

const VIDEO_SOFTWARE = {
  any_video_software: "Any Video Software 🎬",
  premiere: "Adobe Premiere 🎬",
  resolve: "DaVinci Resolve 🎞️",
  finalcut: "Final Cut Pro 🎥",
  vegas: "Sony Vegas 📹",
  filmora: "Filmora 🎬",
  aftereffects: "After Effects ✨",
  obs: "OBS Studio 🔴",
};

// ---- The `artist` tree from musicconnectz_code_2.2, carried over whole.
// It was missing entirely: no instruments, no rap styles, no vocal ranges —
// 50 skills, and the reason an instrumentalist had nothing true to claim.
// Keys stay stable; labels carry 2.2's emoji.

const STRINGS = {
  any_string: "Any String 🎸",
  acoustic_guitar: "Acoustic Guitar 🎸",
  electric_guitar: "Electric Guitar 🎸",
  bass_guitar: "Bass Guitar 🎸",
  ukulele: "Ukulele 🎸",
  banjo: "Banjo 🎸",
  mandolin: "Mandolin 🎸",
  violin: "Violin 🎻",
  viola: "Viola 🎻",
  cello: "Cello 🎻",
  double_bass: "Double Bass 🎻",
  harp: "Harp 🎵",
};

const KEYBOARDS = {
  any_keyboard: "Any Keyboard 🎹",
  acoustic_piano: "Acoustic Piano 🎹",
  digital_piano: "Digital Piano 🎹",
  synthesizer: "Synthesizer 🎹",
  organ: "Organ 🎹",
  harpsichord: "Harpsichord 🎹",
  accordion: "Accordion 🎹",
};

const PERCUSSION = {
  any_percussion: "Any Percussion 🥁",
  drums_snare: "Drums (Snare) 🥁",
  drums_bass: "Drums (Bass) 🥁",
  drums_bongo: "Drums (Bongo) 🥁",
  cymbals: "Cymbals 🥁",
};

// The blueprint's rap style tracks — the 16 RapZ is built around, plus Club and Pop (Corey; the keys say rap so both
// still make a member a Rapper).
const RAPPING = {
  any_rapping: "Any Rapping 🎤",
  alternative_rap: "Alternative Rap 🎸",
  boom_bap: "Boom Bap 🥁",
  chopper: "Chopper 🚁",
  cloud_rap: "Cloud Rap ☁️",
  club_rap: "Club 🪩",
  conscious_rap: "Conscious Rap 🧠",
  crunk: "Crunk 🔥",
  drill: "Drill ⚔️",
  emo_rap: "Emo Rap 🖤",
  g_funk: "G-Funk 🌴",
  gangsta_rap: "Gangsta Rap ⛓️",
  hardcore_hip_hop: "Hardcore Hip Hop 🎤",
  jazz_rap: "Jazz Rap 🎷",
  mumble_rap: "Mumble Rap 💤",
  old_school: "Old School 📻",
  pop_rap: "Pop 🍭",
  snap: "Snap 🫰",
  trap: "Trap 🏚️",
};

// The eight range classes, matching the blueprint's Gamified Vocal Range Logic
// and the target-range picker in the SingZ Boss Take.
const SINGING = {
  any_singing: "Any Singing 🎶",
  bass: "Bass 🧔‍♂️",
  baritone: "Baritone 🎙️",
  tenor: "Tenor 🎤",
  countertenor: "Countertenor 🕊️",
  contralto: "Contralto 🎻",
  alto: "Alto 🎶",
  mezzo_soprano: "Mezzo-Soprano 🌊",
  soprano: "Soprano ☀️",
};

export const PERSONA_SKILLS = {
  indieartist: {
    "String Instruments": STRINGS,
    "Keyboard Instruments": KEYBOARDS,
    "Percussion Instruments": PERCUSSION,
    "Rapping": RAPPING,
    "Singing": SINGING,
    "Performance": {
      any_performance: "Any Performance 🎤",
      songwriting: "Songwriting ✍️",
      vocals: "Vocals 🎤",
      freestyle: "Freestyle 🔥",
      stage_presence: "Stage Presence 🌟",
      touring: "Touring 🚐",
    },
    "Release Craft": {
      any_release: "Any Release Craft 💿",
      self_release: "Self-Release 💿",
      cover_art: "Cover Art Direction 🖼️",
      playlist_pitching: "Playlist Pitching 📈",
      fan_building: "Fan Building 💞",
    },
  },

  producer: {
    "Music DAWs": DAWS,
    "Production Techniques": {
      any_production: "Any Production 🎚️",
      beat_making: "Beat Making 🎚️",
      sampling: "Sampling 🎵",
      sound_design: "Sound Design 🎛️",
      arrangement: "Arrangement 🎼",
      synthesis: "Synthesis 🎹",
      drum_programming: "Drum Programming 🥁",
    },
  },

  mixengineer: {
    "Music DAWs": DAWS,
    "Engineering Skills": {
      any_engineering: "Any Engineering 🎛️",
      mixing: "Mixing 🎛️",
      mastering: "Mastering 🎙️",
      eq: "EQ 📊",
      compression: "Compression 🔧",
      reverb_fx: "Reverb / Effects ✨",
      vocal_tuning: "Vocal Tuning 🎯",
      stem_prep: "Stem Prep 📦",
    },
  },

  ghostwriter: {
    "Writing": {
      any_writing: "Any Writing ✍️",
      bars: "Bars ✍️",
      hooks: "Hooks 🪝",
      toplines: "Toplines 🎼",
      storytelling: "Storytelling 📖",
      concept_development: "Concept Development 💡",
      punch_ins: "Punch-Ins 🥊",
    },
  },

  designer: {
    "Design Software": {
      any_design_software: "Any Design Software 🎨",
      photoshop: "Adobe Photoshop 🎨",
      illustrator: "Adobe Illustrator 🖌️",
      indesign: "Adobe InDesign 📄",
      figma: "Figma 🎯",
      canva: "Canva 🌈",
      affinity: "Affinity Designer ✨",
      coreldraw: "CorelDRAW 🎨",
      sketch: "Sketch 📐",
      blender: "Blender 🧊",
      after_effects_design: "After Effects ✨",
    },
    "Design Skills": {
      any_design_skill: "Any Design Skill 🎨",
      graphic_design: "Graphic Design 🖌️",
      cover_art_design: "Cover Art Design 💿",
      composition: "Composition & Layout 📐",
      color_theory: "Color Theory 🌈",
      typography: "Typography 🔤",
      brand_identity: "Brand Identity 🏷️",
      ui_ux: "UI/UX Prototyping 🎯",
      visual_storytelling: "Visual Storytelling 📖",
      asset_production: "Asset Production 📦",
      icon_design: "Icon Design 🎭",
    },
  },

  videographer: {
    "Video Software": VIDEO_SOFTWARE,
    "Video Skills": {
      any_video_skill: "Any Video Skill 🎬",
      filming: "Filming 🎥",
      cinematography: "Cinematography 🎥",
      camera_operation: "Camera Operation 📷",
      lighting: "Lighting Techniques 💡",
      audio_capture: "Audio Capture 🎙️",
      editing: "Video Editing 🎬",
      color_grading: "Color Grading 🎨",
      motion_graphics: "Motion Graphics ✨",
      storyboarding: "Storyboarding 🗂️",
      music_video: "Music Video Production 🎞️",
      social_optimization: "Social Optimization 📱",
      drone: "Drone Footage 🚁",
    },
  },

  developer: {
    "Languages": {
      any_language: "Any Language 💻",
      python: "Python 🐍",
      javascript: "JavaScript 🟨",
      typescript: "TypeScript 🔷",
      java: "Java ☕",
      csharp: "C# 💜",
      cpp: "C++ ⚙️",
      go: "Go 🐹",
      ruby: "Ruby 💎",
      rust: "Rust 🦀",
      swift: "Swift 🦅",
      kotlin: "Kotlin 🟣",
    },
    "Build Skills": {
      any_build: "Any Build Skill 🛠️",
      frontend: "Frontend 🖥️",
      backend: "Backend 🗄️",
      mobile: "Mobile 📱",
      audio_dsp: "Audio / DSP 🎚️",
      apis: "APIs 🔌",
      devops: "DevOps 🚀",
    },
  },

  actor: {
    "Acting": {
      any_acting: "Any Acting Skill 🎭",
      scene_work: "Scene Work 🎬",
      character_development: "Character Development 🎭",
      monologues: "Monologues 🗣️",
      improv: "Improv 😂",
      stage_acting: "Stage Acting 🎪",
      screen_acting: "Screen Acting 🎥",
      emotional_range: "Emotional Range 💫",
    },
    "TV/Film Genres": {
      any_genre: "Any Genre 🎬",
      drama: "Drama 🎭",
      comedy: "Comedy 😂",
      action: "Action 💥",
      thriller: "Thriller 🔪",
      scifi: "Sci-Fi 🚀",
      fantasy: "Fantasy 🧙",
      horror: "Horror 👻",
      romance: "Romance 💕",
      indie: "Indie Film 🎞️",
    },
    "Content": {
      any_content: "Any Content 📱",
      selfies: "Selfies 🤳",
      tiktok: "TikTok Videos 🎵",
      instagram_reels: "Instagram Reels 📸",
      youtube_shorts: "YouTube Shorts 📹",
    },
  },

  actress: {
    "Acting": {
      any_acting: "Any Acting Skill 🎭",
      scene_work: "Scene Work 🎬",
      character_development: "Character Development 🎭",
      monologues: "Monologues 🗣️",
      improv: "Improv 😂",
      stage_acting: "Stage Acting 🎪",
      screen_acting: "Screen Acting 🎥",
      emotional_range: "Emotional Range 💫",
    },
    "TV/Film Genres": {
      any_genre: "Any Genre 🎬",
      drama: "Drama 🎭",
      comedy: "Comedy 😂",
      action: "Action 💥",
      thriller: "Thriller 🔪",
      scifi: "Sci-Fi 🚀",
      fantasy: "Fantasy 🧙",
      horror: "Horror 👻",
      romance: "Romance 💕",
      indie: "Indie Film 🎞️",
    },
    "Content": {
      any_content: "Any Content 📱",
      selfies: "Selfies 🤳",
      tiktok: "TikTok Videos 🎵",
      instagram_reels: "Instagram Reels 📸",
      youtube_shorts: "YouTube Shorts 📹",
    },
  },

  dancer: {
    "Dance Styles": {
      any_dance: "Any Dance Style 💃",
      hip_hop: "Hip Hop 🎤",
      ballet: "Ballet 🩰",
      contemporary: "Contemporary 🎭",
      jazz: "Jazz 🎷",
      latin: "Latin 💃",
      street_jazz: "Street Jazz 🔥",
      popping: "Popping 🎪",
      locking: "Locking 🔐",
      freestyle: "Freestyle 🕺",
      tap: "Tap 🎩",
    },
    "Performance": {
      any_performance: "Any Performance 🎪",
      choreography: "Choreography 📋",
      video_dance: "Video Dance 📹",
      live_performance: "Live Performance 🎭",
      backup_dancer: "Backup Dancer 🕺",
      soloist: "Soloist ⭐",
      teaching: "Teaching Dance 👨‍🏫",
    },
  },

  // One account speaking for a whole band. The line-up is who the band has, or the seats it is filling.
  band: {
    "Band Line-Up": {
      any_band_role: "Any Band Role 🎸",
      lead_vocals: "Lead Vocals 🎤",
      backing_vocals: "Backing Vocals 🎶",
      lead_guitar: "Lead Guitar 🎸",
      rhythm_guitar: "Rhythm Guitar 🎸",
      band_bass: "Bass 🎸",
      band_keys: "Keys 🎹",
      band_drums: "Drums 🥁",
      horn_section: "Horn Section 🎺",
      string_section: "String Section 🎻",
    },
    "Band Craft": {
      any_band_craft: "Any Band Craft 🤝",
      band_originals: "Original Songs ✍️",
      band_covers: "Cover Songs 🔁",
      band_arranging: "Arranging Parts 🎼",
      tight_rehearsals: "Tight Rehearsals ⏱️",
      jamming: "Jamming / Improv 🌀",
      live_tracking: "Recording Live Together 🎙️",
    },
    "Band Shows": {
      any_band_show: "Any Band Show 🎪",
      club_gigs: "Club Gigs 🍻",
      festival_gigs: "Festivals 🎪",
      wedding_gigs: "Weddings & Parties 💒",
      opening_act: "Opening Act 🎟️",
      band_touring: "Touring 🚐",
      livestream_gigs: "Livestream Shows 🔴",
    },
    "Band Business": {
      any_band_business: "Any Band Business 💼",
      gig_booking: "Booking Gigs 🗓️",
      band_agreement: "Band Agreement & Splits 🤝",
      band_merch: "Band Merch 👕",
      band_releases: "Music Releases 💿",
      band_fans: "Building a Fan Base 💞",
    },
  },

  deejay: {
    "DJ Craft": {
      any_deejay: "Any DJ Skill 🎧",
      beatmatching: "Beatmatching 🎧",
      harmonic_mixing: "Harmonic Mixing 🎼",
      scratching: "Scratching 💿",
      beat_juggling: "Beat Juggling 🤹",
      crate_digging: "Crate Digging 📦",
      set_planning: "Set Planning 🗒️",
      crowd_reading: "Crowd Reading 👀",
      live_remixes: "Live Remixes 🔁",
      deejay_hosting: "Hosting / Hype 📣",
    },
    "DJ Gear": {
      any_deejay_gear: "Any DJ Gear 🎚️",
      turntables: "Turntables / Vinyl 💿",
      cdjs: "CDJs 💽",
      dj_controller: "DJ Controller 🎛️",
      serato: "Serato DJ 🟦",
      rekordbox: "rekordbox 🎚️",
      traktor: "Traktor 🎛️",
      virtualdj: "VirtualDJ 💻",
    },
    "DJ Sets": {
      any_deejay_set: "Any DJ Set 🪩",
      club_sets: "Club Sets 🪩",
      wedding_sets: "Weddings & Parties 💒",
      festival_sets: "Festival Sets 🎪",
      radio_sets: "Radio Shows 📻",
      livestream_sets: "Livestream Sets 🔴",
    },
  },

  mime: {
    "Performance": {
      any_mime: "Any Mime Skill 🤫",
      lipsync: "LipSync 👄",
      selfie: "Selfie 🤳",
      dance: "Dance 💃",
      drama: "Drama 🎭",
      comedy: "Comedy 😂",
      pantomime: "Pantomime 🎭",
      character_movement: "Character Movement 🎪",
    },
  },

  director: {
    "Direction": {
      any_direction: "Any Direction 🎬",
      shot_calling: "Shot Calling 🎬",
      talent_direction: "Talent Direction 🗣️",
      scene_blocking: "Scene Blocking 📐",
      treatment_writing: "Treatment Writing 📝",
      set_management: "Set Management 🎪",
    },
  },

  manager: {
    "Leadership": {
      any_leadership: "Any Leadership 🧭",
      strategic_planning: "Strategic Planning 🗺️",
      team_leadership: "Team Leadership 🧭",
      communication: "Communication 🗣️",
      conflict_resolution: "Conflict Resolution 🤝",
      decision_making: "Decision-Making ⚖️",
    },
    "Operations": {
      any_operations: "Any Operations 📋",
      project_management: "Project Management 📋",
      performance_tracking: "Performance Tracking 📈",
      resource_management: "Resource Management 💰",
      release_planning: "Release Planning 🗓️",
    },
  },

  arscout: {
    "Scouting": {
      any_scouting: "Any Scouting 🔭",
      talent_spotting: "Talent Spotting 🔭",
      market_analysis: "Market Analysis 📊",
      deal_structuring: "Deal Structuring 📜",
      roster_building: "Roster Building 👥",
      trend_reading: "Trend Reading 📈",
    },
  },

  // Priced like any other persona, so a VenueZ training room charges a visitor
  // at the lifter's own rates — Gym Space is the room itself, for a host who
  // provides the place rather than the coaching.
  weightlifter: {
    "Training": {
      any_training: "Any Training 🔥",
      bodybuilding: "Bodybuilding 🏆",
      strength_training: "Strength Training 🦍",
      calisthenics: "Calisthenics 🤸",
      strongman: "Strongman 🪨",
      crossfit: "CrossFit ⏱️",
      conditioning: "Conditioning ❤️‍🔥",
    },
    "Coaching": {
      any_coaching: "Any Lift Coaching 🏋️",
      personal_training: "Personal Training 🏋️",
      form_coaching: "Form Coaching 🎯",
      program_design: "Program Design 📋",
      spotting: "Spotting 🤝",
      powerlifting: "Powerlifting 💪",
      olympic_lifting: "Olympic Lifting 🥇",
      mobility: "Mobility / Warm-ups 🧘",
    },
    "Space": {
      gym_space: "Gym Space 🏟️",
      home_gym: "Home Gym Access 🏠",
      equipment_share: "Equipment Share 🔩",
    },
  },
};

/** Flat {key: label} for one persona, across all its categories. */
export function skillsFor(personaKey) {
  const cats = PERSONA_SKILLS[personaKey] || {};
  return Object.assign({}, ...Object.values(cats));
}

/** Human label for a skill key, falling back to the key itself. */
export function skillLabel(personaKey, skillKey) {
  return skillsFor(personaKey)[skillKey] || skillKey;
}

/** "Ableton Live 🎵" → { name: "Ableton Live", emoji: "🎵" }. No emoji on the end → a star. */
export function splitLabel(label) {
  const m = /^(.*\S)\s+(\S+)$/u.exec(String(label || ""));
  return m && /\p{Extended_Pictographic}/u.test(m[2]) ? { name: m[1], emoji: m[2] } : { name: String(label || ""), emoji: "⭐" };
}

/** One entry per skill. ProfileZ stores a skill under its LABEL ("Trap 🏚️") and PersonaZ under its KEY
 *  ("trap"), so the same skill could sit on a persona twice, a date on one and a price on the other. The
 *  two are joined, and the name it was first stored under is kept because ratings are joined on it. */
export function mergeSkills(personaKey, skills) {
  const byLabel = new Map();
  for (const s of skills || []) {
    if (!s?.name) continue;
    const label = skillLabel(personaKey, s.name);
    const had = byLabel.get(label);
    byLabel.set(label, had ? { ...s, ...had } : s);
  }
  return [...byLabel.values()];
}

/** The member's entry for one skill, whichever name it was stored under. */
export const findSkill = (personaKey, skills, k) =>
  (skills || []).find((s) => skillLabel(personaKey, s.name) === skillLabel(personaKey, k));

/** Whole years from a YYYY-MM-DD start date — mirrors the server's _skill_years. */
// ---- Experience is time SERVED, not time elapsed.
//
// A skill carries stints: [{start, end}], where end omitted means "still doing
// it". Experience is the SUM of them. The old rule was `today - start`, so
// someone who played 1999-2013 and stopped read 26 years instead of 14 — a
// number nobody could have earned, printed next to their name.
//
// Back-compat: a skill with a bare `start` and no `periods` is one open stint,
// so nothing anyone already saved changes meaning until they add an end date.
// Mirrors _periods_of / _skill_years / skill_activity in apps/economy/social.py.

export function periodsOf(skill) {
  if (!skill || typeof skill !== "object") return [];
  if (Array.isArray(skill.periods) && skill.periods.length) {
    return skill.periods.filter((p) => p && p.start);
  }
  return skill.start ? [{ start: skill.start }] : [];
}

const asDate = (v) => {
  const [y, m, d] = String(v || "").split("-").map(Number);
  if (!y || !m || !d) return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return Number.isNaN(dt.getTime()) ? null : dt;
};

/** Whole calendar years from a to b, plus leftover days. Day-count division
 *  under-reports an exact anniversary — nine years can be 3287 days, and
 *  3287 / 365.2425 is 8.9995, so someone hitting nine today would read eight. */
function yearsAndDays(a, b) {
  let years = b.getUTCFullYear() - a.getUTCFullYear();
  const bmd = (b.getUTCMonth() + 1) * 100 + b.getUTCDate();
  const amd = (a.getUTCMonth() + 1) * 100 + a.getUTCDate();
  if (bmd < amd) years -= 1;
  const anniv = new Date(Date.UTC(a.getUTCFullYear() + years, a.getUTCMonth(), a.getUTCDate()));
  return [years, Math.round((b - anniv) / 86400000)];
}

/** Total years served on a skill — the sum of its stints. null if undated. */
export function skillYears(skill, at = Date.now()) {
  // Tolerate a bare date string, which is how this used to be called.
  const sk = typeof skill === "string" ? { start: skill } : skill;
  const today = new Date(at);
  const now = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
  let years = 0, days = 0, counted = false;
  for (const p of periodsOf(sk)) {
    const a = asDate(p.start);
    if (!a) continue;
    let b = asDate(p.end) || now;
    if (b > now) b = now;
    if (b <= a) continue;
    const [y, d] = yearsAndDays(a, b);
    years += y; days += d; counted = true;
  }
  if (!counted) return null;
  return years + Math.floor(days / 365);
}

/** { active, lastPlayed } — 14 years still going is not 14 years that stopped
 *  in 2013, and a collaborator is choosing between those two. */
export function skillActivity(skill) {
  const periods = periodsOf(typeof skill === "string" ? { start: skill } : skill);
  if (!periods.length) return { active: false, lastPlayed: null };
  if (periods.some((p) => !p.end)) return { active: true, lastPlayed: null };
  return { active: false, lastPlayed: periods.map((p) => p.end).sort().pop() };
}

/** Persona key → the label a member reads. 2.2 rendered these with an emoji on
 *  the button ("🎤 Independent Artist"), so they carry one here too. */
export const PERSONA_LABELS = {
  indieartist: "🎤 Independent Artist",
  producer: "🎚️ Beat Producer",
  mixengineer: "🎛️ Mix / Master Engineer",
  ghostwriter: "✍️ Ghost Writer",
  designer: "🎨 Designer",
  videographer: "🎬 Videographer",
  developer: "💻 Developer",
  actor: "🎭 Actor",
  actress: "🎭 Actress",
  dancer: "💃 Dancer",
  band: "🎸 Band",
  deejay: "🎧 DeeJay",
  mime: "🤡 Mime",
  director: "🎬 Director",
  manager: "📋 Manager",
  arscout: "🔎 A&R Scout",
  weightlifter: "🏋️ Weightlifter",
};

/** A skill KEY as the member reads it — "any_daw" → "Any DAW 🎛️".
 *
 * The picker stores keys and the server echoes keys back, so every screen that
 * renders a skill it got from the API — a price line, a refusal, a booking
 * summary — was showing `any_daw` where the member had picked "Any DAW 🎛️".
 * PostZ's composer had done it since it was written.
 *
 * One lookup rather than one per screen: five components each walking the tree
 * is five chances for the same key to read five ways. An unknown key comes back
 * as itself, because a key on screen beats an empty cell.
 */
let _skillLabels = null;
export const labelForSkill = (key) => {
  if (!_skillLabels) {
    _skillLabels = {};
    for (const cats of Object.values(PERSONA_SKILLS)) {
      for (const skills of Object.values(cats)) {
        Object.assign(_skillLabels, skills);
      }
    }
  }
  return _skillLabels[key] || key;
};

/** How long a skill has been practised, in the unit that reads naturally:
 *  "12 days", "5 weeks", "8 months", "3 years 2 months". Sums every stint,
 *  never counts past today, and returns null for an undated skill — an
 *  undated skill has no length, it does not have a length of zero. */
export function skillDuration(skill) {
  const today = new Date();
  const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  let days = 0, counted = false;
  for (const p of periodsOf(typeof skill === "string" ? { start: skill } : skill)) {
    const a = asDate(p.start);
    if (!a) continue;
    const b = Math.min(asDate(p.end)?.getTime() ?? now, now);
    if (b < a.getTime()) continue;
    days += Math.round((b - a.getTime()) / 86400000); counted = true;
  }
  if (!counted) return null;
  const n = (v, unit) => `${v} ${unit}${v === 1 ? "" : "s"}`;
  if (days < 14) return n(days, "day");
  if (days < 63) return n(Math.floor(days / 7), "week");
  const months = Math.floor(days / 30.4375);
  if (months < 24) return n(months, "month");
  const y = Math.floor(months / 12), m = months % 12;
  return m ? `${n(y, "year")} ${n(m, "month")}` : n(y, "year");
}

// ---- Year-only start dates.
//
// Members know the YEAR they started ("I started rapping at 16"), not the month or the day, so a start
// can be given as a year alone. It is stored as that year's 1 January plus `precision: "year"` on the
// stint: every date parser keeps working, and the flag says the month and day are a convention, not a
// claim. Calendar years since 1 January is exactly the whole years served, so the arithmetic is unchanged.

/** The stored start for a year-only answer. */
export const yearOnlyStart = (year) => `${year}-01-01`;

/** The stored END for a year-only answer: that year's 1 July. A stop can fall anywhere in the year, so
 *  the middle is the unbiased point; 1 January would drop a start and stop in one year to zero days,
 *  and 31 December would overstate every stint. */
export const yearOnlyEnd = (year) => `${year}-07-01`;

/** 1900..this year from a string of exactly four digits, else null. */
export function parseYear(v) {
  const t = String(v ?? "").trim();
  if (!/^\d{4}$/.test(t)) return null;
  const y = Number(t);
  return y >= 1900 && y <= new Date().getFullYear() ? y : null;
}

/** True when the skill's first stint was dated by year alone. */
export function startIsYearOnly(skill) {
  const p = periodsOf(typeof skill === "string" ? { start: skill } : skill)[0];
  return !!p && p.precision === "year" && String(p.start).endsWith("-01-01");
}

/** True when a stint's END was given as a year only (and so is a 1 July). */
export const endIsYearOnly = (period) =>
  !!period && period.end_precision === "year" && String(period.end || "").endsWith("-07-01");

/** True when ANY date on the skill, start or stop, is a year only: its length is then an estimate. */
export function hasYearOnlyDates(skill) {
  const ps = periodsOf(typeof skill === "string" ? { start: skill } : skill);
  return ps.some((p) => (p.precision === "year" && String(p.start).endsWith("-01-01")) || endIsYearOnly(p));
}

/** Years served with ONE decimal ("21.4"; .5 is six months), summed over every stint and never
 *  past today. null when undated. */
export function skillYearsDecimal(skill, now = Date.now()) {
  const t = new Date(now);
  const today = Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate());
  let days = 0, counted = false;
  for (const p of periodsOf(typeof skill === "string" ? { start: skill } : skill)) {
    const a = asDate(p.start);
    if (!a) continue;
    const b = Math.min(asDate(p.end)?.getTime() ?? today, today);
    if (b < a.getTime()) continue;
    days += (b - a.getTime()) / 86400000; counted = true;
  }
  return counted ? Math.round((days / 365.2425) * 10) / 10 : null;
}

/** How long a skill has been practised: years with a decimal ("13.4 years"), not months. With any
 *  year-only date it says "about", because the day it counts from is a convention, not a claim. */
export function skillDurationShown(skill, now = Date.now()) {
  const y = skillYearsDecimal(skill, now);
  if (y == null) return null;
  const about = hasYearOnlyDates(skill) ? "about " : "";
  return y < 0.1 ? "less than 0.1 years" : `${about}${y.toFixed(1)} years`;
}

// What a skill's price is PER. The server stores "hour" (the default, never written) or "work".
// Studio time is hourly — producing, recording, mixing, mastering, engineering — and that is
// what CollabZ-style work is bought by; a finished piece (a verse, a cover, a hook) is per work.
// This only SUGGESTS the unit when a price is first set: the member's choice is what is stored,
// and a price that already exists keeps the unit it has (no unit means hourly).
const HOURLY_PERSONAS = new Set(["producer", "mixengineer"]);
const HOURLY_SKILL = /mix|master|record|engineer|produc/i;
export function suggestedRateUnit(personaKey, skillKey) {
  return HOURLY_PERSONAS.has(personaKey) || HOURLY_SKILL.test(String(skillKey || "")) ? "hour" : "work";
}
export const rateUnitOf = (skill) => (skill && skill.rate_unit === "work" ? "work" : "hour");
export const rateUnitWord = (unit) => (unit === "work" ? "per work" : "per hour");
// "Mixing 50 · per hour": the unit beside a quoted skill price, never assumed.
export function skillQuoteLine(l, label) {
  return `${label} ${l.cents}${l.unit ? ` (${rateUnitWord(l.unit)})` : ""}`;
}
