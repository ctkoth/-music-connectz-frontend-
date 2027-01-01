// Where each part of ProfileZ is, by the key the server's profile checklist uses: one map, so the checklist, OnboardZ's steps and the
// books buttons cannot point at different places. Every target is a data-tour anchor that exists (profileSpots.test.mjs).
export const SPOT = {
  photo: ["profilez", "avatar"], bio: ["profilez", "bio"], details: ["profilez", "profile-details"], links: ["profilez", "portfolio-links"],
  seeking: ["profilez", "what-i-need"], personality: ["profilez", "personalitiez"], languages: ["profilez", "languagez"],
  nationalities: ["profilez", "nationalities"], sign: ["profilez", "birthday"], religion: ["profilez", "religionz"], politics: ["profilez", "politicz"],
  preferences: ["profilez", "preferencez"], substances: ["profilez", "substancez"], health: ["healthz", "healthz-conditions"],
};

// The BookZ shelf (or picker subject) for each part. By subject only: what a member declared is never read to choose a book.
export const BOOKS = {
  personas: [["Music business books", { genre: "Music business" }]],
  details: [["Music books", { genre: "Music" }]],
  bio: [["Writing books", { genre: "Writing" }]],
  seeking: [["Career books", { genre: "Careers and work" }]],
  sign: [["Astrology books", { genre: "Astrology" }]],
  personality: [["Personality books", { genre: "Personality types" }]],
  languages: [["Language books", { genre: "Languages" }]],
  nationalities: [["Books from around the world", { genre: "Nations and cultures" }]],
  religion: [["Religion books", { genre: "Religion" }], ["Sacred texts and Kabbalah", { genre: "Spirituality and sacred texts" }]],
  politics: [["Politics books", { genre: "Politics" }]],
  preferences: [["Attraction and gender", { genre: "Attraction and gender" }], ["Relationship books", { genre: "Relationships" }]],
  substances: [["Books by substance", { persona: "substancez" }], ["Recovery books", { genre: "Substances and recovery" }]],
  health: [["Body books", { genre: "Physical health" }], ["Mind books", { genre: "Mental health" }]],
};

/** OnboardZ already has its own step for these, under another key. */
const OWN_STEP = new Set(["personality", "nationalities", "sign"]);
const SENSITIVE = new Set(["religion", "politics", "preferences", "substances"]);

/** The checklist rows OnboardZ adds as steps, minus what this build does not show. */
export const profileSteps = (items, { sensitive = true, health = true } = {}) => (items || [])
  .filter((i) => SPOT[i.key] && !OWN_STEP.has(i.key) && (sensitive || !SENSITIVE.has(i.key)) && (health || i.key !== "health"));
