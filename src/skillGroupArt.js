// Corey's art for the skill groups (public/skill-icons/<name>.jpg, 384px). Every picture spells its group's name, so a group with one
// is not labelled again beside it. A group not listed has no art yet and keeps its emoji and name: add the file, then the slug here.
export const slugOf = (group) => String(group).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const DRAWN = new Set([
  "string-instruments", "keyboard-instruments", "percussion-instruments", "rapping", "singing", "performance", "release-craft",
  "music-daws", "production-techniques", "engineering-skills", "writing", "design-software", "design-skills", "video-software",
  "video-skills", "languages", "build-skills", "acting", "tv-film-genres", "content",
  "dance-styles", "dj-craft", "dj-gear", "dj-sets", "direction", "leadership", "operations", "scouting", "training", "coaching", "space",
]);
export const groupArt = (group) => (DRAWN.has(slugOf(group)) ? `/skill-icons/${slugOf(group)}.jpg` : null);
/** The group a skill sits in, for one persona, or null. */
export const groupOfSkill = (tree, key) => Object.keys(tree || {}).find((g) => key in tree[g]) || null;
