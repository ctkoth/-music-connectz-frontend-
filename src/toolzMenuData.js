// The apps under each ToolZ category: one list, read by the menu AND by the "back to parent" button
// (parents.js), so the two can never disagree about what a parent holds. Pure data, no JSX.

// One app, several doors: CharacterZ and VoiceZ StyleZ sit under DesignZ AND
// DirectZ (and VoiceZ StyleZ under MangaZ's group), because a character is
// drawn in one place and directed in another. Same key, same app — listing it
// twice is a second door, never a second copy.
export const IMAGEZ = { key: 'imagez', label: 'ImageZ', color: 'cyan', desc: 'Layered image editor like Photoshop — layers, blend modes, adjustments, brush & crop, pen pressure for Wacom; free' };
const CHARACTERZ = { key: 'characterz', label: 'CharacterZ', color: 'cyan', desc: 'FaceZ with PersonalitieZ, and a voice' };
const VOICEZ_STYLEZ = { key: 'voicezstylez', label: 'VoiceZ StyleZ', color: 'magenta', desc: 'Your characters\' voices, side by side' };

// Flatten apps from grouped structure
export const flattenApps = (categoryData) => {
  if (!Array.isArray(categoryData)) return [];

  const result = [];
  categoryData.forEach(item => {
    if (item.group && item.apps) {
      result.push(...item.apps);
    } else if (item.key) {
      result.push(item);
    }
  });
  return result;
};
// App categories and configuration
// The instrument coaches live under BOTH ToolZ and SkillZ — one list, so
// the two menus can never disagree about what a coach is.
export const COACH_GROUPS = [
    {
      group: 'Vocal Instruments',
      apps: [
        { key: 'singz', label: 'SingZ', color: 'cyan', desc: 'Reach your voice' },
        { key: 'rapz', label: 'RapZ', color: 'magenta', desc: 'Flow with purpose' },
      ]
    },
    {
      group: 'String & Keys',
      apps: [
        { key: 'guitarz', label: 'GuitarZ', color: 'yellow', desc: 'Guitar coaching' },
        { key: 'bassz', label: 'BassZ', color: 'green', desc: 'Bass coaching' },
        { key: 'keyz', label: 'KeyZ', color: 'cyan', desc: 'Keyboard coaching' },
        { key: 'violinz', label: 'ViolinZ', color: 'yellow', desc: 'String instrument coaching' },
        { key: 'flutez', label: 'FluteZ', color: 'cyan', desc: 'Flute coaching — breath and tone scored' },
        { key: 'saxz', label: 'SaxZ', color: 'orange', desc: 'Saxophone coaching — breath and tone scored' },
        { key: 'clarinetz', label: 'ClarinetZ', color: 'purple', desc: 'Clarinet coaching — breath and tone scored' },
        { key: 'trumpetz', label: 'TrumpetZ', color: 'orange', desc: 'Trumpet coaching — breath and tone scored' },
      ]
    },
    {
      group: 'Percussion',
      apps: [
        { key: 'drumz', label: 'DrumZ', color: 'magenta', desc: 'Drums coaching' },
        { key: 'producez', label: 'ProduceZ', color: 'magenta', desc: 'Producer coaching' },
      ]
    },
];

export const TOOLZ_MENU = {
  'SocialiZeZ': [
    {
      group: 'Discovery',
      apps: [
        { key: 'socialiZeZ', tab: 'social', label: 'SocialiZeZ', color: 'magenta', desc: 'Connect & find your level' },
        { key: 'vybez', label: 'VybeZ', color: 'cyan', desc: 'Find your frequency' },
        { key: 'calendarz', label: 'CalendarZ', color: 'cyan', desc: 'Every date you have, from every app' },
        { key: 'boardz', label: 'BoardZ', color: 'purple', desc: 'Message boards, by topic and by service' },
        { key: 'ratez', label: 'Rate ConnectZ', color: 'gold', desc: 'Rate work and earn ⚡ — and see every rating you have, by kind' },
      ]
    },
    {
      group: 'Quick Connect',
      apps: [
        { key: 'infernoz', label: 'InfernoZ', color: 'orange', desc: 'Swipe for a one-time date or a short-term collab (verified 18+)' },
      ]
    },
    {
      group: 'Share & Communicate',
      apps: [
        { key: 'postz', label: 'PostZ', color: 'green', desc: 'Share & connect' },
        { key: 'messagez', label: 'MessageZ', color: 'yellow', desc: 'Connect meaningfully' },
        { key: 'parcel', label: 'Parcel Primate', color: 'orange', desc: 'A newsletter to your followers — post, DM, and email for whoever wants it' },
      ]
    },
  ],
  'CollabZ': [
    { key: 'collabz', label: 'CollabZ', color: 'cyan', desc: 'Build together, get better' },
    { key: 'coverz', tab: 'postz', label: 'CoverZ 🫴🏼', color: 'cyan', desc: 'Covers of songs and redraws of existing art — press "Cover this" on a public post' },
    { key: 'remixez', tab: 'postz', label: 'RemixeZ 🔄', color: 'cyan', desc: 'Remix posts and songz — press "Remix this" on a public post' },
  ],
  'BattleZ': [
    { key: 'battlez', label: 'BattleZ', color: 'red', desc: 'Face off & level up' },
    { key: 'freestyle', tab: 'battlez', battleKind: 'freestyle', label: 'Freestyle 🆓', color: 'red', desc: 'Live sporadic battles' },
    { key: '1v1', tab: 'battlez', battleKind: '1v1', label: '1v1 1⃣', color: 'red', desc: 'One artist versus one artist' },
    { key: 'cypher', tab: 'battlez', battleKind: 'cypher', label: 'Battle Cypher 🧑‍🤝‍🧑', color: 'red', desc: 'More than one artist versus more than one artist' },
  ],
  'GroupZ': [
    { key: 'groupz', label: 'GroupZ', color: 'cyan', desc: 'Belong & grow together' },
  ],
  'ToolZ': [
    // The coaches live in SkillZ (Corey: "SkillZ has the coaches"); ToolZ is the tools around them.
    {
      group: 'Practice Tools',
      apps: [
        { key: 'metz', label: 'MetZ', color: 'gold', desc: 'Metronome — tempo, time signature, subdivisions' },
        { key: 'tunerz', label: 'TunerZ', color: 'cyan', desc: 'Tune any instrument by ear' },
        { key: 'chordz', label: 'ChordZ', color: 'magenta', desc: 'Chords, progressions & voicings' },
        { key: 'breathz', label: 'BreathZ', color: 'cyan', desc: 'Free breath training — box, long exhale, bar breathing' },
        { key: 'journalz', label: 'JournalZ', color: 'yellow', desc: 'A private practice diary' },
        { key: 'budgetz', label: 'BudgetZ', color: 'green', desc: 'Planner for finances — free by hand, StatZ links your bank' },
      ]
    },
    {
      group: 'Editors',
      apps: [
        { key: 'sentencez', label: 'SentenceZ', color: 'cyan', desc: 'Notes with Word-style formatting, plus the writing coach' },
        { key: 'videoz', label: 'VideoZ', color: 'magenta', desc: 'Multitrack video editor like Sony Vegas — your videos, photos & audio in order, filters, FX, titles, free; lip-sync is StatZ' },
        IMAGEZ,
        IMAGEZ,
        { key: 'arsenal', label: 'Arsenal', color: 'yellow', desc: 'Multitrack DAW like Pro Tools — record takes, playlists, edit, mix with built-in effects, bounce a WAV; free' },
        { key: 'dawz', label: 'DawZ', color: 'cyan', desc: 'Every DAW we are building — open one, vote for the next' },
      ]
    },
    {
      group: 'DirectZ',
      apps: [
        { key: 'directz', label: 'DirectZ', color: 'cyan', desc: 'Post a video into its length band' },
        // DirectZ's children BY LENGTH — the three bands the server enforces.
        { key: 'reelz', tab: 'directz', preset: 'reelz', label: 'ReelZ', color: 'magenta', desc: '30 seconds to 30 minutes' },
        { key: 'episodez', tab: 'directz', preset: 'episodez', label: 'EpisodeZ', color: 'cyan', desc: '30 to 60 minutes' },
        { key: 'moviez', tab: 'directz', preset: 'moviez', label: 'MovieZ', color: 'magenta', desc: '1 to 3 hours' },
        CHARACTERZ,
        VOICEZ_STYLEZ,
      ]
    },
    {
      group: 'Release & Earn',
      apps: [
        { key: 'beatz', label: 'BeatZ', color: 'purple', desc: 'License beats from producers, or sell your own' },
        { key: 'distributez', label: 'DistributeZ', color: 'cyan', desc: 'Your posts and collabs become releases — Free sends 1 a month' },
        { key: 'royaltiez', label: 'RoyaltieZ', color: 'gold', desc: 'What your releases earn, and cashing it out' },
      ]
    },
    {
      group: 'Progress & Analytics',
      apps: [
        { key: 'logz', label: 'LogZ', color: 'yellow', desc: 'Transaction history & ledger' },
        { key: 'viewz', label: 'ViewZ', color: 'cyan', desc: 'Who viewed your posts & profile — a DAW timeline (StatZ)' },
      ]
    },
    {
      group: 'Utilities',
      apps: [
        { key: 'widgetz', tab: 'profilez', label: 'WidgetZ', color: 'magenta', desc: 'Your links open on screen — add them in ProfileZ' },
        { key: 'keyconnectz', label: 'KeyConnectZ', color: 'green', desc: 'Transcribe & read-aloud' },
      ]
    },
    {
      group: 'Plan & train',
      apps: [
        { key: 'lilith', label: 'Lilith', color: 'magenta', desc: 'Apple Things-style productivity with XP-based streaks' },
        { key: 'bodiez', label: 'BodieZ', color: 'orange', desc: 'Strength training, body transformation & workout planning' },
        { key: 'sonday', label: 'Sonday', color: 'gold', desc: 'Boards for your projects — drafts to released, shared with your team' },
      ],
    },
  ],
  'SkillZ': [
    ...COACH_GROUPS,
    {
      // Designers' skill is shown by the work: DesignZ is where it is put up to be rated, reacted to and commented on.
      group: 'Designers',
      apps: [
        { key: 'designz', label: 'DesignZ', color: 'magenta', desc: 'Post your design work — members rate it, react and comment' },
      ]
    },
    {
      group: 'Progression',
      apps: [
        { key: 'skillz', category: 'SkillZ', label: 'SkillZ', color: 'gold', desc: 'Every coach and its skill tree' },
      ]
    },
  ],
  'IntelligenceZ': [
    {
      // `soon` replaces the Open buttons with a label: an app is listed when it
      // is not built so the suite is visible, never as a door that opens onto
      // nothing. Mix ConnectZ was here as `soon` until its screen existed; it
      // does now, so it is a door like the rest.
      group: 'AI Creation',
      apps: [
        // The hub reads what each app costs, and whether it is switched on,
        // from the server — so it comes first, where the question starts.
        { key: 'intelligencez', label: 'IntelligenceZ', color: 'magenta', desc: 'Every IntelligenceZ app in one place — what each costs before you open it, and your newest pieces from all of them' },
        { key: 'sentenceconnectz', label: 'Sentence ConnectZ', color: 'magenta', desc: 'Resumes, cover letters, lyrics, poems, bios, posts & essays' },
        { key: 'instrumentalconnectz', label: 'Instrumental ConnectZ', color: 'yellow', desc: 'MIDI loops by genre, instruments, BPM & key — StatZ searches keys by mood' },
        { key: 'mixconnectz', label: 'Mix ConnectZ', color: 'cyan', desc: 'Master a finished song on your device — measured loudness, tone and peaks, free' },
        { key: 'imageconnectz', label: 'Image ConnectZ', color: 'magenta', desc: 'Covers, profile & promo pictures, banners and backgrounds from your FaceZ' },
        { key: 'facez', label: 'FaceZ', color: 'cyan', desc: 'The faces Video ConnectZ can star' },
        { key: 'videoconnectz', label: 'Video ConnectZ', color: 'cyan', desc: 'Music, bio & promo videos, starring your FaceZ' },
        { key: 'animeconnectz', label: 'Anime ConnectZ', color: 'magenta', desc: 'AI anime from your CharacterZ: PromptZ, ReelZ, EpisodeZ chapters and MovieZ scenes' },
      ]
    },
    {
      group: 'AI Coaching',
      apps: [
        { key: 'occ', label: 'Ocular Code ConnectZ', color: 'magenta', desc: 'OCC — chat with Claude about what you are building; you pick the engine and see its price first' },
        { key: 'bosttake', tab: 'singz', label: 'BossTake', color: 'cyan', desc: 'Record & submit takes to a coach' },
      ]
    },
    {
      group: 'Getting Started',
      apps: [
        { key: 'onboardz', label: 'OnboardZ', color: 'green', desc: 'Get started guide' },
      ]
    },
  ],
  'ProfileZ': [
    {
      group: 'Your Profile',
      apps: [
        { key: 'profilez', label: 'ProfileZ', color: 'cyan', desc: 'Edit your profile' },
        { key: 'voicez', label: 'VoiceZ', color: 'magenta', desc: 'Your voices — and which one the coach, the writer and OCC speak in' },
        // LookZMaxZ had a route and no door — reachable only by typing its address. Corey's
        // art files it under ProfileZ (profilez.lookzmaxz.jpg). Adults only: the screen
        // refuses an unverified member with the server's sentence.
        { key: 'lookmaxz', label: 'LookZMaxZ', color: 'magenta', desc: '18+: hair, skin, teeth and styling rated 1-10 from a photo, with what to do about each' },
      ]
    },
    {
      group: 'Members by metric',
      apps: [
        { key: 'preferencez', label: 'PreferenceZ', color: 'magenta', desc: 'Who members are attracted to (18+)' },
        { key: 'substancez', label: 'SubstanceZ', color: 'green', desc: 'What members use, and how often (18+)' },
        { key: 'personaz', label: 'PersonaZ', color: 'magenta', desc: 'Every persona and skill — yours with start dates, or find who else has them' },
        { key: 'facez', label: 'FaceZ', color: 'cyan', desc: 'Faces for your AI videos — and rate others (18+)' },
        { key: 'zodiacz', label: 'ZodiacZ', color: 'yellow', desc: 'Every sign, its members, and today\'s horoscope' },
        { key: 'nationalitiez', label: 'NationalitieZ', color: 'cyan', desc: 'Where members say their family comes from — every heritage, its count, and who is behind it' },
      ]
    },
    {
      group: 'What you want and what you own',
      apps: [
        { key: 'wishlistz', label: 'WishlistZ', color: 'magenta', desc: 'The gear, software and clothes you want — your own buy links free, shop links on Premium, private to you' },
        { key: 'equipmentz', label: 'EquipmentZ', color: 'cyan', desc: 'The music gear you own and where you bought it — bring in a wish you got or a reward you claimed' },
      ]
    },
  ],
  'DesignZ': [
    {
      group: 'Draw & create',
      apps: [
        IMAGEZ,
        { key: 'mangaz', label: 'MangaZ', color: 'magenta', desc: 'Manga pages from your CharacterZ and your idea' },
        { key: 'mixez', label: 'MixEZ', color: 'yellow', desc: 'Mix-engineer ear training — find the boosted frequency, match a hidden EQ; free, on your device' },
    { key: 'animez', label: 'AnimeZ', color: 'cyan', desc: 'Episodes from your manga pages and anime pieces — subtitles, camera moves, cut in VideoZ' },
        CHARACTERZ,
        VOICEZ_STYLEZ,
      ]
    },
  ],
  'VenueZ': [
    { key: 'venuez', label: 'VenueZ', color: 'orange', desc: 'Discover venues' },
  ],
  'MercheZ': [
    { key: 'merchz', label: 'MercheZ', color: 'magenta', desc: 'Sell and buy from other creators — and design your own towels, shirts, hoodies, bandanas, wave caps, durags, baseball caps, mugs, phone cases, stickers, posters, tote bags, hats, beanies, tank tops, skirts, dresses, backpacks, crewnecks, long sleeves, sweatpants, socks, fanny packs, crop tops, shorts, pillows and blankets' },
  ],
  'Lilith': [
    { key: 'lilith', label: 'Lilith', color: 'magenta', desc: 'Apple Things-style productivity with XP-based streaks' },
    { key: 'rewardz', label: 'ReWardZ', color: 'yellow', desc: 'A treat you promise yourself for finishing tasks — you set it, Premium gets the goal suggested, StatZ has Lilith make it' },
  ],
  // Corey: DawZ, MangaZ and AnimeZ on one screen — make music, draw it, animate it.
  'StudioZ': [
    { key: 'dawz', label: 'DawZ', color: 'cyan', desc: 'Every DAW on one engine — tap an icon to open it as a tab, split window or new window' },
    { key: 'mangaz', label: 'MangaZ', color: 'magenta', desc: 'Manga pages from your CharacterZ and your idea' },
    { key: 'animez', label: 'AnimeZ', color: 'cyan', desc: 'Episodes from your manga pages and anime pieces — subtitles, camera moves, cut in VideoZ' },
  ],
  'BodieZ': [
    { key: 'bodiez', label: 'BodieZ', color: 'orange', desc: 'Strength training, body transformation & workout planning' },
    { key: 'healthz', label: 'HealthZ', color: 'green', desc: 'Your own sleep log and conditions — private, typed by you, never a diagnosis' },
  ],
};

// The picture each category wears, here so a screen that only needs to NAME a category (the parent button
// above an app) can draw its icon without importing the menu.
export const CATEGORY_ICON_KEY = {
  SocialiZeZ: "social_connectz.png", CollabZ: "collabz.png", BattleZ: "battlez.png",
  GroupZ: "groupz.png", SkillZ: "skillz.png", ToolZ: "toolz.png", IntelligenceZ: "intelligencez.png",
  ProfileZ: "profilez.png", DesignZ: "designz.png", VenueZ: "venuez.png", MercheZ: "merchz.png",
  Lilith: "lilithz.png", BodieZ: "bodiez.png", StudioZ: "dawz.png",
};
