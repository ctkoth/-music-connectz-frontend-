// The books for every app: which BookZ shelf (or SkillZ coach, or picker subject) its "Books" button opens. Shown by AppIntro, which
// is on every app, so an app missing here is a dead end: appBooks.test.mjs fails when a tab has no row.
const shelf = (genre) => ({ genre });
const coach = (persona) => ({ persona });
export const APP_BOOKS = {
  toolz: shelf("Self-help"), onboardz: shelf("Self-help"), discover: shelf("Music"), connect: shelf("Community"),
  // making and showing work
  postz: shelf("Marketing"), filez: shelf("Time and planning"), playlistz: shelf("Music"), infernoz: shelf("Writing"), boardz: shelf("Community"), genrez: shelf("Music"),
  ratez: shelf("Music"), viewz: shelf("Marketing"), logz: shelf("Time and planning"), statsz: shelf("Psychology"),
  imagez: shelf("Photography"), imageconnectz: shelf("Photography"), videoz: shelf("Film and video"), videoconnectz: shelf("Film and video"), directz: shelf("Film and video"),
  mangaz: shelf("Manga and anime"), animez: shelf("Manga and anime"), animeconnectz: shelf("Manga and anime"), designz: shelf("Design"), iconz: shelf("Design"),
  characterz: shelf("Writing"), sentencez: shelf("Writing"), sentenceconnectz: shelf("Writing"), cleanconnectz: shelf("Writing"), journalz: shelf("Journaling"),
  // making sound
  singz: coach("singz"), rapz: coach("rapz"), guitarz: coach("guitarz"), bassz: coach("bassz"), keyz: coach("keyz"), drumz: coach("drumz"), violinz: coach("violinz"),
  flutez: coach("flutez"), saxz: coach("saxz"), clarinetz: coach("clarinetz"), trumpetz: coach("trumpetz"), producez: coach("producez"), songz: coach("songz"),
  dancez: coach("dancez"), actz: coach("actz"), mimez: coach("mimez"), coachz: shelf("Music"),
  voicez: shelf("Singing"), voicezstylez: shelf("Singing"), breathz: shelf("Singing"), soundz: shelf("Music production"), beatz: shelf("Music production"),
  metz: shelf("Music theory"), tunerz: shelf("Music theory"), chordz: shelf("Music theory"), keyconnectz: shelf("Music theory"),
  mixez: shelf("Music mixing"), mixconnectz: shelf("Music mixing"), instrumentalconnectz: shelf("Music production"), dawz: shelf("Music production"), arsenal: shelf("Music production"),
  fruitymobius: shelf("Music production"), witchcraft: shelf("Music production"), azrael: shelf("Music production"), trumptoupee: shelf("Music production"),
  studiodragon: shelf("Music production"), formulawon: shelf("Music mixing"), intuition: shelf("Music production"),
  // people
  social: shelf("Community"), groupz: shelf("Community"), messagez: shelf("Relationships"), callz: shelf("Relationships"), vybez: shelf("Relationships"), collabz: shelf("Leadership"),
  battlez: coach("rapz"), lessonz: shelf("Teaching"),
  // who you are
  profilez: shelf("Biography"), personaz: shelf("Music business"), personalitiez: shelf("Personality types"), zodiacz: shelf("Astrology"),
  preferencez: shelf("Attraction and gender"), substancez: coach("substancez"), facez: shelf("Style and looks"), lookmaxz: shelf("Style and looks"),
  bodiez: shelf("Weightlifting"), healthz: shelf("Physical health"),
  // plans, money and work
  calendarz: shelf("Time and planning"), lilith: shelf("Time and planning"), habitz: shelf("Self-help"), budgetz: shelf("Money"), opportunitiez: shelf("Careers and work"),
  sonday: shelf("Time and planning"), parcel: shelf("Business"), merchz: shelf("Business"), membershipz: shelf("Money"), offerz: shelf("Money"), adz: shelf("Marketing"),
  soundcloudengagementz: shelf("Marketing"), distributez: shelf("Music business"), labelz: shelf("Music business"), royaltiez: shelf("Music business"), venuez: shelf("Music business"),
  funnelz: shelf("Marketing"), dupez: shelf("Software development"), bugz: shelf("Software development"), specz: shelf("Software development"), settingz: shelf("Software development"),
  intelligencez: shelf("Artificial intelligence"), occ: shelf("Artificial intelligence"), gamez: shelf("Games"),
};
