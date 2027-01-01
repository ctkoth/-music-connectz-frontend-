// Which genres each PersonaZ is offered. A weightlifter has training styles, not rap: every persona
// used to get the music list from genres.js.
//
// Personas that make or work on music (artist, band, producer, engineer, writer, DeeJay, dancer, manager,
// A&R) keep the music list. The rest get their own.
import { GENRE_GROUPS, GENRE_EMOJI } from "./genres.js";

const group = (key, label, emoji, genres) => [{ key, label, emoji, genres }];

const SCREEN = [
  ["Drama", "🎭"], ["Comedy", "😂"], ["Action", "💥"], ["Horror", "👻"], ["Thriller", "🔪"],
  ["Romance", "❤️"], ["Sci-Fi", "🚀"], ["Fantasy", "🐉"], ["Animation", "✏️"], ["Documentary", "🎥"],
];

const OWN = {
  weightlifter: group("training", "Training styles", "🏋️", [
    ["Powerlifting", "🏋️"], ["Bodybuilding", "💪"], ["Olympic Weightlifting", "🥇"], ["Strength Training", "🦾"],
    ["Strongman", "🪨"], ["CrossFit", "🔥"], ["Calisthenics", "🤸"], ["HIIT", "⏱️"], ["Functional Fitness", "⚙️"],
    ["Cardio & Conditioning", "🏃"], ["Yoga & Mobility", "🧘"], ["Sports Performance", "🏅"],
    ["Rehab & Recovery", "🩹"], ["Beginner Friendly", "🌱"],
  ]),
  designer: group("design", "Design styles", "🎨", [
    ["Minimalist", "⬜"], ["Maximalist", "🌈"], ["Neon", "💡"], ["Retro / Vintage", "📼"], ["Y2K", "💿"],
    ["Street / Graffiti", "🧱"], ["Manga / Anime", "🗯️"], ["Illustrative", "🖌️"], ["3D", "🧊"],
    ["Photoreal", "📷"], ["Typographic", "🔤"], ["Collage", "✂️"], ["Corporate / Clean", "💼"],
  ]),
  videographer: group("video", "Video types", "🎬", [
    ["Music Video", "🎵"], ["Live Performance", "🎤"], ["Short Film", "🎞️"], ["Commercial", "📺"],
    ["Vlog", "🤳"], ["Wedding & Events", "💒"], ["Sports", "🏅"], ["Behind the Scenes", "👀"], ...SCREEN,
  ]),
  director: group("screen", "Screen genres", "🎬", [
    ["Music Video", "🎵"], ["Short Film", "🎞️"], ["Commercial", "📺"], ...SCREEN,
  ]),
  actor: group("acting", "Acting genres", "🎭", [
    ...SCREEN, ["Musical Theatre", "🎬"], ["Stage", "🎪"], ["Voiceover", "🎙️"], ["Commercial", "📺"],
  ]),
  developer: group("software", "What you build", "💻", [
    ["Web Apps", "🌐"], ["Mobile Apps", "📱"], ["Desktop Apps", "🖥️"], ["Games", "🎮"], ["Audio Plugins", "🎛️"],
    ["Music Tech", "🎵"], ["AI / Machine Learning", "🤖"], ["Data", "📊"], ["E-commerce", "🛒"],
    ["DevTools", "🧰"], ["Security", "🔒"],
  ]),
  mime: group("performance", "Performance styles", "🤡", [
    ["Lip Sync", "👄"], ["Pantomime", "🎭"], ["Physical Theatre", "🤸"], ["Comedy", "😂"],
    ["Silent Film", "📽️"], ["Street Performance", "🎪"], ["Children's Shows", "🎈"],
  ]),
};
OWN.actress = OWN.actor;

/** The groups a persona's genre picker shows. */
export const genreGroupsFor = (personaKey) => OWN[personaKey] || GENRE_GROUPS;

/** What the persona's picker is called: "Training styles" for a lifter, "Genres" for a musician. */
export const genreTitle = (personaKey) => (OWN[personaKey] ? OWN[personaKey][0].label : "Genres");

const EMOJI = {
  ...Object.fromEntries(Object.values(OWN).flatMap((gs) => gs.flatMap((g) => g.genres))),
  ...GENRE_EMOJI,
};

/** "Powerlifting 🏋️", for any persona's genre. */
export const personaGenreLabel = (name) => (EMOJI[name] ? `${name} ${EMOJI[name]}` : name);
