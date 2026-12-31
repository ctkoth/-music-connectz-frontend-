// Which picture (and which emoji, if the picture will not load) stands for an app. One list, read by the menu, the row of apps
// inside a tab and the next move, so an app wears the same art wherever it is offered. Pure, so node can test it.
export const ICON_KEY = {
  singz: "singz.png", rapz: "rapz.png", guitarz: "guitarz.png", bassz: "bassz.png",
  keyz: "keyz.png", drumz: "drumz.png", producez: "producez.png", songz: "songz.png", dancez: "dancez.png", actz: "actz.png", mimez: "mimez.png", violinz: "violinz.png",
  flutez: "flutez.png", saxz: "saxz.png", clarinetz: "clarinetz.png", trumpetz: "trumpetz.png",
  coverz: "collabz.coverz.png", remixez: "collabz.remixez.png", freestyle: "battlez.freestyle.png", "1v1": "battlez.1v1.png", cypher: "battlez.cypher.png",
  battlez: "battlez.png", collabz: "collabz.png", infernoz: "infernoz.png",
  socialiZeZ: "social_connectz.png", social: "social_connectz.png", vybez: "vybez.png", boardz: "boardz.png", calendarz: "calendarz.png", postz: "postz.png",
  messagez: "messagez.png", skillz: "skillz.png", occ: "occ.png", bosttake: "bosstake.png",
  onboardz: "onboardz.png", logz: "logz.png", profilez: "profilez.png", voicez: "voicez.png",
  widgetz: "widgetz.png", personalitiez: "personalitiez.png", keyconnectz: "keyconnectz.png", venuez: "venuez.png",
  directz: "directz.png", statez: "statsz.png", funnelz: "funnelz.png", groupz: "groupz.png",
  budgetz: "budgetz.jpg", merchz: "merchz.png", beatz: "beatz.png", lilith: "lilithz.png", bodiez: "bodiez.png", healthz: "healthz.jpg", lookmaxz: "lookmaxz.png",
  journalz: "journalz.jpg", metz: "metz.jpg", tunerz: "tunerz.jpg", chordz: "chordz.jpg", breathz: "breathz.png", bookz: "bookz.jpg", viewz: "viewz.png",
  intelligencez: "intelligencez.png", mixconnectz: "mixconnectz.png", imageconnectz: "imageconnectz.png", videoconnectz: "videoconnectz.png",
  instrumentalconnectz: "instrumentalconnectz.png", sentenceconnectz: "sentencez.png",
  membershipz: "membershipz.png", preferencez: "preferencez.png", substancez: "substancez.png", zodiacz: "zodiacz.png", facez: "facez.png", personaz: "personaz.png", distributez: "distributez.png", ratez: "ratez.png", sonday: "sonday.png", parcel: "parcel.png", royaltiez: "royaltiez.png",
  reelz: "reelz.png", episodez: "episodez.png", moviez: "moviez.png",
  mangaz: "mangaz.png", designz: "designz.png", mixez: "mixez.png", animez: "animez.png", animeconnectz: "animeconnectz.png", characterz: "characterz.png", voicezstylez: "voicezstylez.png",
  sentencez: "sentencez_editor.png", videoz: "videoz.png", imagez: "imagez.png", arsenal: "arsenal.png", witchcraft: "witchcraft.png", azrael: "azrael.png", dawz: "dawz.png", gamez: "gamez.png", lookmaxz: "lookmaxz.png",
  // FileZ had art registered in App.jsx's ICONS and no entry here, so its home tile fell back to a
  // music note and the raw key — the registry knowing a picture is not this menu knowing it.
  filez: "filez.png",
};
export const EMOJI = {
  singz: "🎤", rapz: "🎙️", guitarz: "🎸", bassz: "🎸", keyz: "🎹", drumz: "🥁", producez: "🎚️", songz: "🧠", dancez: "💃", actz: "🎭", mimez: "🤫", violinz: "🎻", flutez: "🪈", saxz: "🎷", clarinetz: "🎼", trumpetz: "🎺",
  battlez: "⚔️", collabz: "🤝", infernoz: "🔥", socialiZeZ: "👥", vybez: "💫", boardz: "🪧", calendarz: "📅", postz: "📝",
  messagez: "💬", skillz: "⭐", occ: "👨‍🏫", bosttake: "🎬", onboardz: "🚀", logz: "📊",
  profilez: "👤", voicez: "🎙️", widgetz: "🔗", personalitiez: "🧭", keyconnectz: "🔑", venuez: "🎪", directz: "🎥", statez: "📈",
  budgetz: "💰", funnelz: "📉", groupz: "👫", merchz: "🛍️", beatz: "🎹", lilith: "💃", bodiez: "💪", healthz: "💚", lookmaxz: "✨", journalz: "📔",
  membershipz: "💳", metz: "🎚️", tunerz: "🎯", chordz: "🎼", breathz: "🫁", bookz: "📖", viewz: "👁️",
  intelligencez: "🧠", mixconnectz: "🎛️", imageconnectz: "🖼️", videoconnectz: "🎬", instrumentalconnectz: "🎹", sentenceconnectz: "✍️",
  preferencez: "💞", substancez: "🧠", zodiacz: "♈", reelz: "🎞️", episodez: "📺", moviez: "🎥",
  mangaz: "📚", designz: "🎨", mixez: "🎚️", animez: "🌸", animeconnectz: "🌸", characterz: "🦁", voicezstylez: "🗣️", sentencez: "✍️", videoz: "🎞️", imagez: "🖼️", arsenal: "⚔️", witchcraft: "🔮", azrael: "☠️", dawz: "🎛️", gamez: "🎮",
  filez: "🗂️",
};

/** The registry file for an app. Every app in the menu has one; `<key>.png` is the name the registry uses for the rest. */
export const iconFor = (key) => ICON_KEY[key] || `${key}.png`;

/** "Progress 📈" -> { text: "Progress", mark: "📈" }: a label's trailing emoji is drawn as the picture of a page with no art. */
export function splitMark(label) {
  const m = /^(.*?)\s+(\p{Extended_Pictographic}\S*)$/u.exec(String(label || ""));
  return m ? { text: m[1], mark: m[2] } : { text: String(label || ""), mark: "" };
}

// Apps whose picture already spells their name (every icon looked at, Dec 29 2026). Their title is not written again beside a
// picture big enough to read. An allow-list: a new app keeps its written name until somebody has seen that its art carries it.
const NAMED = new Set([
  "1v1", "BattleZ", "BodieZ", "BugZ", "CallZ", "CollabZ", "DawZ", "DesignZ", "DistributeZ", "GroupZ", "IntelligenceZ",
  "LabelZ", "Lilith", "MercheZ", "MessageZ", "ProfileZ", "RoyaltieZ", "SkillZ", "SocialiZeZ", "ToolZ", "VenueZ", "adz",
  "animeconnectz", "animez", "arsenal", "azrael", "bassz", "battlez", "beatz", "boardz", "bodiez", "bookz", "breathz",
  "budgetz", "bugz", "calendarz", "callz", "characterz", "chordz", "clarinetz", "cleanconnectz", "coachz", "collabz",
  "coverz", "dawz", "designz", "directz", "distributez", "drumz", "dupez", "episodez", "facez", "filez", "flutez",
  "formulawon", "freestyle", "fruitymobius", "funnelz", "gamez", "genrez", "groupz", "guitarz", "habitz", "healthz",
  "imageconnectz", "imagez", "infernoz", "instrumentalconnectz", "intelligencez", "intuition", "journalz", "keyconnectz",
  "keyz", "labelz", "lessonz", "lilith", "logz", "lookmaxz", "mangaz", "merchz", "messagez", "metz", "mimez", "mixconnectz",
  "mixez", "moviez", "occ", "offerz", "onboardz", "opportunitiez", "parcel", "personalitiez", "personaz", "playlistz",
  "postz", "preferencez", "producez", "profilez", "rapz", "reelz", "remixez", "royaltiez", "saxz", "sentenceconnectz",
  "sentencez", "singz", "social", "socialiZeZ", "sonday", "songz", "soundcloudengagementz", "soundz", "specz", "statsz",
  "substancez", "trumpetz", "trumptoupee", "tunerz", "venuez", "videoconnectz", "videoz", "viewz", "violinz", "voicez",
  "voicezstylez", "vybez", "witchcraft", "zodiacz",
  "bosttake", "connect", "cypher", "actz", "dancez", "discover", "iconz", "membershipz", "ratez", "settingz", "studiodragon", "widgetz",
]);
export const nameInArt = (key) => NAMED.has(key);
