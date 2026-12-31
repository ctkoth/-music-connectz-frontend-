// What each app is FOR, in the words somebody would actually search.
//
// Straight out of ITS335's material: `Interaction Design` (Rogers, Sharp &
// Preece) puts LEARNABILITY among its six usability goals, and Nielsen's
// "recognition rather than recall" says the same thing from the other side —
// a system should not make you retrieve from memory what it could show you.
//
// The dock's drawer lists thirty apps as a grid of artwork with invented
// names: SpinaZ, PromptZ, OmviardZ, SpecZ, MimeZ. Finding one requires either
// remembering it exists or scanning thirty icons hoping to recognise the right
// picture. That is recall twice over — of the name AND of what the name means
// — and it is the single heaviest cognitive load in this app.
//
// The fix is not renaming anything. The invented vocabulary is the brand and
// members who stay will learn it. The fix is that you should be able to find
// the app by describing THE THING YOU WANT TO DO, in ordinary words, and be
// shown the one whose name you would never have guessed. Type "record" and get
// SingZ. Type "money" and get RoyaltieZ, MembershipZ and CallZ.
//
// So each entry is a plain-English purpose plus the words a stranger would
// reach for — not synonyms of the app's own name, which would only match
// people who already knew it.
export const APP_PURPOSE = {
  onboardz:    { does: "Set your profile up",            words: "start setup welcome begin first steps getting started" },
  postz:       { does: "Share a track or video",         words: "post upload share feed publish release song" },
  characterz:  { does: "Make characters with a voice",   words: "characters cast persona face voice personality oc" },
  mangaz:      { does: "Make manga pages with AI",       words: "manga comic page panels draw story characters ai" },
  animez:      { does: "Put anime episodes together",    words: "anime episode motion comic subtitles manga video edit" },
  animeconnectz: { does: "Make anime with AI",          words: "anime ai animate cartoon reel episode movie characters video" },
  sentencez:   { does: "Notes, with formatting",          words: "notes note taking word processor document text editor lyrics writing coach score rhyme punchline verse write notes" },
  filez:       { does: "Every file you've uploaded",      words: "files uploads gallery images storage avatar picture" },
  playlistz:   { does: "Make playlists and play them", words: "playlist collection album mixtape queue" },
  social:      { does: "Find and follow members",        words: "social follow friends people discover network community" },
  profilez:    { does: "Your identity and skills",       words: "profile persona skills bio avatar about me rates" },
  voicez:      { does: "Choose how the AI sounds",      words: "voice tone style character persona coach writer occ speak wording" },
  specz:       { does: "Attach custom metadata",         words: "metadata tags notes preferences bpm specs" },
  membershipz: { does: "Plans and what each buys",       words: "membership upgrade subscription plan price tier pay premium statz" },
  adz:         { does: "Watch ads to earn",              words: "ads earn free coin spinaz reward watch" },
  offerz:      { does: "Complete offers to earn",        words: "offers earn free coin spinaz rewards tasks" },
  mimez:       { does: "Film a mime and get scored",     words: "mime silent pantomime lip sync lipsync performance stage practice video score take coach questz quests" },
  directz:     { does: "Post and rate video work",       words: "video film director reel movie footage craft" },
  lessonz:     { does: "Watch, book or teach a lesson",  words: "lesson teach learn tutor booking coach hire class course video tutorial" },
  singz:       { does: "Record singing and get scored",  words: "sing vocal record voice pitch coach score take practice" },
  rapz:        { does: "Record rap and get scored",      words: "rap bars flow record freestyle score take practice" },
  messagez:    { does: "Direct messages",                words: "message dm chat inbox talk write contact" },
  keyconnectz: { does: "Translate and read aloud",       words: "translate language keyboard speak voice transcribe foreign" },
  occ:         { does: "Chat with Claude, keep the answers", words: "ai claude chat assistant ask code build project agent help workz engine" },
  // The IntelligenceZ apps. Missing from this map, "write a resume", "master my
  // song" and "make a beat" found nothing — every one of them only worked if you
  // already knew the invented name.
  intelligencez:        { does: "Every AI app and what each costs", words: "ai intelligence hub apps write chat compose master prompts cost price free allowance recent" },
  sentenceconnectz:     { does: "Write a resume, lyrics or a poem", words: "write writer resume cv cover letter lyrics poem bio caption essay post contract draft text words" },
  instrumentalconnectz: { does: "Compose a MIDI loop",              words: "midi loop beat instrumental compose bpm key chords bass drums melody generate" },
  mixconnectz:          { does: "Master a finished song",           words: "master mastering mix loudness lufs limiter eq compress true peak song track wav streaming normalize louder" },
  logz:        { does: "Where your balances moved",      words: "history ledger log transactions where did my money went activity" },
  journalz:    { does: "Private diary",                  words: "journal diary write notes private entries" },
  habitz:      { does: "Track habits and patterns",      words: "habit track streak routine daily notice pattern" },
  collabz:     { does: "Work with other members",        words: "collab collaborate together feature split deal partner" },
  battlez:     { does: "Compete head to head",           words: "battle compete versus contest challenge fight cypher" },
  labelz:      { does: "Label contracts and rosters",    words: "label contract roster sign artist deal advance" },
  groupz:      { does: "Manage who sees what",           words: "groups friends fans blocked circles privacy visibility" },
  bugz:        { does: "Report a bug and get paid",      words: "bug report broken problem issue fix error feedback" },
  funnelz:     { does: "Owner: join funnel numbers",     words: "funnel analytics conversion stats owner numbers growth" },
  royaltiez:   { does: "Your royalty balance and cashout", words: "royalties money earnings payout cashout withdraw paid revenue" },
  callz:       { does: "Call a member, by the minute",   words: "call phone talk voice ring hire consult minutes" },
  venuez:      { does: "Meet up and play in one room", words: "venue room gig session jam live in person meet studio space book host" },
  gamez:       { does: "Build and play games",           words: "game play build arcade web unity fun" },
  soundz:      { does: "Change what the app sounds like", words: "sound audio noise sfx effects volume mute pack" },
  // Missing from the day this file was written until an audit found VybeZ
  // unreachable by anything a stranger would actually type — "dating",
  // "match", "filter", "zodiac", "sober" all returned nothing, because this
  // map only worked if you already knew the invented name. Same gap as the
  // five trial coaches nothing once linked to: built, and invisible, this
  // time from the SEARCH rather than the nav.
  budgetz:     { does: "Plan your money",              words: "budget money finance expenses income spending savings bank limit planner" },
  genrez:      { does: "Find talent by genre",           words: "genre hip hop metal country scene talent find filter sound style" },
  vybez:       { does: "Find members by filters",        words: "dating match filter search browse region zodiac sober distance personality vibe" },
  healthz:     { does: "Sleep log and your own conditions",  words: "sleep health condition diagnosis wellness rest insomnia asthma log" },
  bodiez:      { does: "Log workouts and build routines", words: "workout exercise gym lift squat routine fitness strength train bodybuilding weights" },
  coachz:      { does: "Manage your teaching studio",    words: "coach teach studio students lessons tutor mentor" },
  statsz:      { does: "Your scores across every instrument", words: "stats scores dashboard history progress overview takes" },
  opportunitiez: { does: "See what musicians are looking for", words: "opportunity gig job looking for seeking wanted post" },
  guitarz:     { does: "Record guitar and get scored",   words: "guitar record score take practice coach chords" },
  bassz:       { does: "Record bass and get scored",     words: "bass record score take practice coach groove" },
  keyz:        { does: "Record keys and get scored",     words: "keys piano keyboard record score take practice coach" },
  violinz:     { does: "Record violin and get scored",   words: "violin strings bow record score take practice coach" },
  flutez:      { does: "Record flute and get scored",    words: "flute woodwind wind breath record score take practice coach band" },
  saxz:        { does: "Record sax and get scored",      words: "sax saxophone alto tenor woodwind breath record score take practice coach jazz band" },
  clarinetz:   { does: "Record clarinet and get scored", words: "clarinet woodwind reed breath record score take practice coach band" },
  trumpetz:    { does: "Record trumpet and get scored",  words: "trumpet brass horn breath record score take practice coach band" },
  producez:    { does: "Score your instrumental, learn to build one like a reference", words: "producer production beat instrumental song make mix arrangement sounds inspiration coach" },
  dancez:      { does: "Film a dance and get scored",    words: "dance dancer dancing choreography moves hip hop ballet popping locking tap video record score take practice coach" },
  actz:        { does: "Film a scene and get scored",    words: "acting actor actress scene monologue improv audition self tape film stage drama video record score take practice coach" },
  songz:       { does: "Hear how ready your song is to win listeners", words: "song songs marketability market marketable viral hit release single hook opening clip replay score coach" },
  drumz:       { does: "Record drums and get scored",    words: "drums drumming beat record score take practice coach" },
  metz:        { does: "Metronome",                      words: "metronome tempo bpm beat click time signature practice" },
  tunerz:      { does: "Tune an instrument",              words: "tuner tune pitch pegs string guitar bass in tune" },
  bookz:       { does: "Book summaries, read to you",     words: "book books audiobook audio summary summaries read reading listen blinkist author title genre learn" },
  breathz:     { does: "Breath training, free",         words: "breath breathing breathe lungs air support exhale hold box hiss practice warm up sing rap" },
  chordz:      { does: "Chords and progressions",         words: "chords progression voicing theory scale music" },
  dawz:        { does: "DAWs — open one, or vote for the next", words: "daw record produce mix beat maker software studio" },
  intuition:   { does: "Write a song from chords",          words: "daw logic pro songwriting chords progression key instruments pad bass arp tap tempo drummer write song" },
  formulawon:  { does: "Start a song with a drummer",      words: "daw garageband beginner easy smart drummer drums loop record first song starter simple" },
  fruitymobius: { does: "Make beats in a step sequencer",  words: "daw fl studio fruity loops beat maker step sequencer channel rack pattern drums 808 producer playlist mixer" },
  arsenal:     { does: "Record, edit and mix tracks",      words: "daw pro tools record multitrack edit mix mixer playlist take bounce wav studio produce engineer" },
  lilith:      { does: "Task manager",                    words: "tasks todo reminders manage organize checklist" },
  dupez:       { does: "Sort out a duplicate account",     words: "duplicate account merge second another mine claim" },
};

/** Does this app match what somebody typed? Matches the app's own name, its
 *  purpose, and the ordinary words for it — so "where did my money go" finds
 *  LogZ even though nothing in that phrase is the word "LogZ". */
export function matchesApp(app, query) {
  const q = (query || "").trim().toLowerCase();
  if (!q) return true;
  const p = APP_PURPOSE[app.key] || {};
  const hay = `${app.key} ${app.label} ${p.does || ""} ${p.words || ""}`.toLowerCase();
  // Every word has to appear SOMEWHERE, so "record rap" narrows to RapZ rather
  // than returning everything that mentions either.
  return q.split(/\s+/).every((word) => hay.includes(word));
}

export function purposeOf(key) {
  return APP_PURPOSE[key]?.does || "";
}
