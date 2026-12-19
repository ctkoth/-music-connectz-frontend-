// What each declared PersonalitieZ type tends to look like in a music collaboration, shown under the type.
// Written for collaboration, not a theory about anybody: it is shown only to people who may see the member's
// personality, never moves a rating or a skill level, and neither side of any axis is better.
export const WRITEUPS = {
  "INTJ": {
    "about": "Plans the whole release before the first take. Strategic, exacting, quietly ambitious.",
    "shines": "Producers, arrangers, concept-album builders.",
    "watch": "Can over-plan; needs a collaborator who pulls them into the room."
  },
  "INTP": {
    "about": "Obsessed with how sound works: synthesis, theory, odd tunings and clever structures.",
    "shines": "Sound designers, theory nerds, experimental artists.",
    "watch": "Starts more ideas than they finish."
  },
  "ENTJ": {
    "about": "Takes charge of the project, sets the deadline and drives the team to ship.",
    "shines": "Band leaders, label founders, tour managers.",
    "watch": "Can steamroll quieter voices."
  },
  "ENTP": {
    "about": "Quick, playful and contrarian; breaks genre rules for fun and loves a freestyle cipher.",
    "shines": "Battle rappers, genre-benders, hook writers.",
    "watch": "Restless once the novelty fades."
  },
  "INFJ": {
    "about": "Writes with purpose; lyrics carry a message and a vision for what the music should mean.",
    "shines": "Conscious rappers, songwriters, ghostwriters.",
    "watch": "Intense about meaning; slow to share rough drafts."
  },
  "INFP": {
    "about": "Deeply personal, emotional writing; the diary-to-song artist.",
    "shines": "Singer-songwriters, emo and indie vocalists.",
    "watch": "Sensitive to harsh feedback."
  },
  "ENFJ": {
    "about": "A natural frontperson who lifts the room and brings collaborators together.",
    "shines": "Frontmen/women, coaches, community builders.",
    "watch": "May put the group ahead of their own part."
  },
  "ENFP": {
    "about": "Enthusiastic idea machine with huge stage energy who makes friends everywhere.",
    "shines": "Performers, hype artists, fan-builders.",
    "watch": "Scatters focus across too many projects."
  },
  "ISTJ": {
    "about": "Reliable and disciplined; shows up prepared, on time, and finishes the job.",
    "shines": "Session musicians, mix engineers, drummers.",
    "watch": "Slow to embrace sudden changes of plan."
  },
  "ISFJ": {
    "about": "Supportive, careful and loyal; the dependable teammate who protects the band's sound.",
    "shines": "Backing vocalists, accompanists, engineers.",
    "watch": "Under-sells their own contribution."
  },
  "ESTJ": {
    "about": "Organised and direct; runs rehearsals, budgets and schedules.",
    "shines": "Managers, bandleaders, booking leads.",
    "watch": "Can be rigid about 'the way it's done'."
  },
  "ESFJ": {
    "about": "Warm, social and attentive; keeps everyone comfortable and the crowd engaged.",
    "shines": "Hosts, vocalists, session coordinators.",
    "watch": "Avoids conflict over creative disagreements."
  },
  "ISTP": {
    "about": "Hands-on and cool under pressure; learns by playing and tinkering with gear.",
    "shines": "Guitarists, beatmakers, live-sound techs.",
    "watch": "Quiet; may not say what they need."
  },
  "ISFP": {
    "about": "Gentle, artistic and in the moment; feels the groove before explaining it.",
    "shines": "Melodic vocalists, visual artists, cover-art designers.",
    "watch": "Avoids self-promotion."
  },
  "ESTP": {
    "about": "Bold and action-first; thrives on stage, in a cipher, or hustling a gig.",
    "shines": "Rappers, DJs, live performers.",
    "watch": "Impatient with long planning."
  },
  "ESFP": {
    "about": "Magnetic, spontaneous showperson who makes every take a performance.",
    "shines": "Pop vocalists, dancers, stage performers.",
    "watch": "Practice discipline can slip."
  }
};

/** The write-up for a four-letter code, or null (unknown code, partial code, blank). */
export function writeupFor(code) {
  const c = String(code || "").toUpperCase();
  return Object.prototype.hasOwnProperty.call(WRITEUPS, c) ? WRITEUPS[c] : null;
}

/** The code a badge stands for: the server's `personality`, else the code in its key (personality_intj). */
export function badgeCode(b) {
  if (!b) return "";
  if (b.personality) return String(b.personality).toUpperCase();
  const m = /^personality_([a-z]{4})$/.exec(b.key || "");
  return m ? m[1].toUpperCase() : "";
}
