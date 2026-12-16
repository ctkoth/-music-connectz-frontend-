// What each of the rest of the apps IS — the sixty tabs that had no card (see appAbout.js for the shape and the rules).
//
// Written from each app's own header and the server module behind it, not from its name. A cost line never types a
// number (prices and limits are the server's), says "Free." only where the app's own code says it is, and otherwise
// points at the one thing that is always true here: the price is beside the button before it is pressed.

const PRICE_ON_BUTTON = "Anything that costs something shows its price beside the button before you press it.";

export const ABOUT_REST = {
  // ---- The way in
  toolz: {
    does: "The home screen: every app on Music ConnectZ in one place. The apps you use most lead, the rest are grouped by what they are for, and search looks through all of them.",
    gets: "A way into any app in one tap, starting with the ones you already use.",
    cost: "Free. Opening an app costs nothing; each app says what its own buttons cost.",
    next: ["singz", "postz", "intelligencez"],
  },
  discover: {
    does: "Explore: what members are making right now, hot, new or top rated. Play a track, rate it, comment, share it, or open it in another app.",
    gets: "New work to listen to and people to follow, with every post ready to rate on the spot.",
    cost: "Free to browse. Rating pays you a little Energy, and the amount is beside the rating before you give it.",
    next: ["postz", "social", "ratez"],
  },
  connect: {
    does: "Every way to work with other people in one place: who is here (Social ConnectZ), deals with them (CollabZ), head-to-head contests (BattleZ) and shared rooms (VenueZ).",
    gets: "A door to the right app for what you want to do with other people, landing on its main control.",
    cost: "Free. It holds nothing of its own; each app it opens says what it costs.",
    next: ["social", "collabz", "battlez", "venuez"],
  },
  settingz: {
    does: "One door to every control that sets how the app behaves for you. It holds no settings itself: each card opens the control where it lives, and one not built yet is marked as coming.",
    gets: "The right control, opened on the setting you wanted, not at the top of a screen you then have to search.",
    cost: "Free.",
    next: ["voicez", "soundz", "profilez"],
  },
  iconz: {
    does: "The icon folder shown as a tree, with an audit of it: every app's art, its children, and whether the file exists and whether anything draws it.",
    gets: "A list of which icons are real, which are missing and which are never shown.",
    cost: "Free.",
    next: ["toolz", "settingz"],
    note: "This is a tool for whoever keeps the app's art, so most members will never need it.",
  },

  // ---- Say who you are, and how
  voicez: {
    does: "Sets how the app talks to you: plain, slang, emoji, and for adults who choose it, explicit. You also pick which of the four voices from us you keep (Corey, Lilith, Leemy, Polly) and write voices of your own.",
    gets: "The coach, the writer, OCC and every app's what-is-this card, all in the voice you picked.",
    cost: "Free to choose a voice and to write your own. On Free the four from us and yours share four places, so writing one means leaving one of ours out; Premium and StatZ keep all four and add theirs on top, and the plan page says how many.",
    next: ["characterz", "settingz", "membershipz"],
  },
  characterz: {
    does: "Your cast: characters with a name, a look (a drawing or your own face, never another real person), a personality and a voice. MangaZ and Anime ConnectZ draw and write them.",
    gets: "Characters that keep looking and sounding like themselves from one page or shot to the next.",
    cost: "Free to make and edit. How many you can keep depends on your plan, and a new one is refused with the number, never a character deleted.",
    next: ["mangaz", "animeconnectz", "facez"],
  },
  facez: {
    does: "The faces you have saved for Video ConnectZ and Image ConnectZ, so a video or picture can use your own. For verified adults it also shows other members' faces to rate.",
    gets: "Your saved faces, ready to drop into a video or picture, and the ability to rate others if you are an adult.",
    cost: "Free to save a face. Rating is adults only on both sides, and the server says why if it is not open to you.",
    next: ["videoconnectz", "imageconnectz", "characterz"],
  },
  preferencez: {
    does: "Every option members have said they are into, how many declared it, and the members behind each one. It is adults only, and shows only what each member chose to show.",
    gets: "A way to find people by what they said they are into, and where to say yours.",
    cost: "Free. Nothing is inferred about you: it only shows what members declared themselves.",
    next: ["vybez", "profilez", "social"],
  },
  substancez: {
    does: "Every substance members have declared, how often, and who is behind each count, including sober by choice. It is adults only and open to members by default, and each person can narrow who sees theirs.",
    gets: "A count and a list of members for each substance or for sober, and a place to declare yours and choose who sees it.",
    cost: "Free. Nothing is guessed: only what a member declared appears, and a hidden answer counts for nothing.",
    next: ["vybez", "profilez", "social"],
  },
  zodiacz: {
    does: "Your star sign and your Chinese animal, every sign's count of members, and the members behind each. Your birthday sets both, and each one has a small reward for doing a real thing in the app.",
    gets: "Where you stand in all twenty-four, what each one nudges you to do, and the members who share yours.",
    cost: "Free. Each bonus is paid only for an action you actually take, and the gain is shown before you take it.",
    next: ["profilez", "social", "vybez"],
  },
  groupz: {
    does: "Your own lists of people: friends, fans, partners, custom groups and blocked. A group is a note you made about somebody, so nobody is told they were added and nobody can see which list they are on.",
    gets: "Lists you can use to organise who you work with, and a blocked list that actually blocks.",
    cost: "Free.",
    next: ["social", "messagez", "collabz"],
  },

  // ---- Find people and work with them
  genrez: {
    does: "Find talent by the sound they make. Pick a genre and it searches the member list for people who declared it on their profile or on a skill. Nothing is guessed from their takes.",
    gets: "A grid of members in that scene; every card opens their profile and a message.",
    cost: "Free to search.",
    next: ["social", "collabz", "messagez"],
    note: "An empty grid can mean nobody matches or nobody has said, and the screen tells you which.",
  },
  opportunitiez: {
    does: "A feed of what other musicians are looking for, so collaborators and promoters can match with the people who need them.",
    gets: "Jobs and asks you can answer, and a place to say what you need yourself.",
    cost: PRICE_ON_BUTTON,
    next: ["collabz", "messagez", "profilez"],
  },
  coachz: {
    does: "Your coaching studio: invite students, rate their takes, and build a portfolio of the coaching you have done.",
    gets: "A record of the students you have helped, and 🍥 for rating their work.",
    cost: "Free to run your studio. What you earn is shown before you rate.",
    next: ["lessonz", "profilez", "singz"],
  },
  lessonz: {
    does: "Teach or learn. Publish a live lesson offer or a recorded lesson post for one of your skills, and book what others publish. Live one-to-one teaching is for verified adults; recorded lesson posts are open to all ages.",
    gets: "A listing you can edit, pull or share, and lessons you can book or buy.",
    cost: PRICE_ON_BUTTON,
    next: ["callz", "messagez", "profilez"],
  },
  callz: {
    does: "A live one-to-one call with another member, with their per-minute rate shown on screen before it connects.",
    gets: "A call that costs exactly what the rate said, with the running cost on screen and a receipt that matches the quote.",
    cost: "The other member's rate, your balance and the minutes you can afford are shown before anything rings.",
    next: ["lessonz", "messagez", "royaltiez"],
  },
  labelz: {
    does: "Start a label, or sign with one. Labels can offer an artist a contract, which lands here to read and sign. Contracts are for adults and every signature is logged.",
    gets: "A label page, and contracts you can read, sign or send.",
    cost: "Starting a label needs a paid plan or the A&R Scout or Manager persona, and the screen says which before you try.",
    next: ["profilez", "membershipz", "collabz"],
  },

  // ---- Put your work out, and get paid
  playlistz: {
    does: "One running order that mixes what is on Music ConnectZ with what is on Spotify, YouTube, SoundCloud or Bandcamp, so your set is a single list instead of a pick-one-platform link.",
    gets: "A shareable playlist where posts here open the post and outside tracks open the distributor.",
    cost: PRICE_ON_BUTTON,
    next: ["postz", "distributez", "profilez"],
  },
  distributez: {
    does: "Your releases: fill one from a post or a collab, see exactly what is still missing, and submit it to the Music ConnectZ team, who put it out and credit RoyaltieZ.",
    gets: "A release with its status, and a list of anything missing named before you press Submit.",
    cost: "The number of releases you can still send this month is shown before the Submit button. Submitting means the team puts it out; it does not mean it is on Spotify already.",
    next: ["royaltiez", "postz", "membershipz"],
  },
  royaltiez: {
    does: "The money your music made, and what it costs to take it out. It shows your balance, how each track is rated, and the cashout schedule for your plan.",
    gets: "A balance you can see and withdraw, and the rule for how ratings move what a track earns.",
    cost: "Cashout has a fee that depends on your plan, and the screen works out the exact amount for your balance before you press it.",
    next: ["distributez", "membershipz", "ratez"],
  },
  merchz: {
    does: "The creator marketplace: apparel, art, beats, sample packs, accessories, digital goods and routines. Legal goods only.",
    gets: "Something to buy or sell. The buy button is the price, and a seller sees what they will net before listing.",
    cost: "A seller's fee is taken at the buyer's plan rate, so the form states the range rather than one made-up figure.",
    next: ["beatz", "postz", "royaltiez"],
  },
  beatz: {
    does: "Producers list beats and artists license them, in real money. Every beat has a preview player above the Buy button, and one with no audio cannot be sold.",
    gets: "A licensed beat, or a place to sell yours, as non-exclusive (many artists) or exclusive (one artist, then off the market).",
    cost: "The price is on the button, and the confirm step shows your balance, the platform fee and the producer's cut before you pay.",
    next: ["merchz", "instrumentalconnectz", "royaltiez"],
  },
  specz: {
    does: "Metadata you write and attach to an app: a label and a value the server keeps for you. It is also where you find the download for the app on your device.",
    gets: "A saved label on an app, and the install file for your platform.",
    cost: "Saving a SpecZ is charged, and the price is on the control before you press it.",
    next: ["membershipz", "profilez"],
  },
  adz: {
    does: "Watch a rewarded video ad and earn 🍥. The ad plays in the Android app; on the web this tab shows your status and earnings and points you to the app.",
    gets: "🍥 paid when the ad finishes and Google confirms it.",
    cost: "Free. It costs you only your attention, and the reward is what the app says it is.",
    next: ["offerz", "membershipz"],
  },
  offerz: {
    does: "An offer wall: finish a sign-up, survey or install on the provider's page and 🍥 lands in your wallet. The wall opens in a new tab with your member id attached.",
    gets: "🍥 once the provider's server confirms the offer, which can take minutes, and this tab notices when it arrives.",
    cost: "Free. Offers are the provider's, and each says what it asks of you before you start.",
    next: ["adz", "logz", "membershipz"],
  },
  mimez: {
    does: "QuestZ: a quest board of small real tasks that pay out before you have an audience, and the SkillZ tree for mime. Energy refills from your reach, so a new member with no audience earns almost none, and quests are income that exists before reach does.",
    gets: "Energy and rewards for real things you do, each row saying what it pays before you start it and where to finish it.",
    cost: "Free. Every quest shows what it pays first.",
    next: ["postz", "onboardz", "logz"],
  },
  sonday: {
    does: "Boards for work in flight: columns, cards and who may touch them. See a board as Board, Table, Timeline or Calendar, add your own fields, take answers through a form link, count cards on a dashboard and set rules that move or tell people for you.",
    gets: "A board your team or collaborators can see, with every card opening its editor and a linked card opening where it came from.",
    cost: "How many boards your plan keeps is shown before New board. Automations are a StatZ feature (or the free sample), and everything else on a board is free.",
    next: ["collabz", "messagez", "membershipz"],
  },
  budgetz: {
    does: "Money in, money out, a limit per category and what is left. Type it in, or import a bank's CSV (always previewed first). On StatZ you can also link a bank and let it arrive on its own.",
    gets: "What you spent, against your limits, this month against last, and a file you can take out.",
    cost: "Free at every plan. Only the bank link is a StatZ feature, and the screen says who may link before you try. It adds things up and decides nothing: no score and no advice.",
    next: ["royaltiez", "logz", "membershipz"],
  },
  parcel: {
    does: "Parcel Primate: a newsletter to the people who follow you, sent as a post, a direct message and, to those who asked for it, an email. You can draft, schedule, preview, test two subject lines and send a welcome to each new follower.",
    gets: "A campaign that reached the people you chose, with a count of how many clicked a link in it (never who).",
    cost: "How many campaigns your plan has left this week and how many people each audience reaches are shown before the Send button.",
    next: ["postz", "viewz", "membershipz"],
  },
  soundcloudengagementz: {
    does: "Earn 🍥 on tracks other members are promoting by really listening or leaving a real comment, and put a budget behind your own post to get it heard. You can also report likes, reposts and comments from your own SoundCloud tracks for a little ⚡, with daily limits so it cannot be gamed.",
    gets: "Spendable 🍥 from listening, real listeners and comments for your own track, and a little Energy for the SoundCloud engagement you bring.",
    cost: "Earning is free. Promoting your own post spends 🍥 from your balance, and the budget is on the button before you press it; what is not spent comes back. The amounts are the server's, not typed on the screen.",
    next: ["postz", "profilez", "logz"],
  },

  // ---- Make a thing
  sentencez: {
    does: "A text editor with a writing coach. Write or paste lyrics and get them scored on the same lyric dimensions the voice coach uses, each with its reason and the one fix.",
    gets: "A score with a reason for every dimension, and a way into Sentence ConnectZ's fixer for any dimension that scores low, carrying your words.",
    cost: "The price is on the button before you ask for a score.",
    next: ["sentenceconnectz", "rapz", "postz"],
    note: "Want the AI to write for you? That is Sentence ConnectZ. This one scores what you wrote.",
  },
  keyconnectz: {
    does: "The keyboard: translate what you type, speak what you want to say, and read a translation aloud. A wallpaper behind the keys is a paid extra.",
    gets: "Text you can send in another language, and the way to say it out loud.",
    cost: "Translating is free on every plan. Voice input and read-aloud have a daily allowance by plan, shown before the button, and a failed run never uses it up.",
    next: ["messagez", "settingz", "membershipz"],
  },
  mangaz: {
    does: "AI manga pages from your CharacterZ cast and your idea. Step one writes the script (panels, shots and each character's lines in their own voice) and you can edit it. Step two draws it, panel by panel or the whole page at once.",
    gets: "A drawn page that is labelled AI-made, with each character looking like themselves.",
    cost: "Each step is priced on its own button before you press it, and a script is cheaper than a drawing.",
    next: ["animez", "characterz", "imagez"],
  },
  animez: {
    does: "The anime studio on your device: join your MangaZ pages and Anime ConnectZ pieces into an episode, in the order you set, with each line as a subtitled beat. It makes the episode; it does not draw anything new.",
    gets: "An episode ready to cut and export in VideoZ.",
    cost: "Free. It runs in this browser and nothing is uploaded until you save from VideoZ.",
    next: ["videoz", "mangaz", "animeconnectz"],
  },
  animeconnectz: {
    does: "An AI anime from your CharacterZ cast and your idea. Plan first (shots, camera, setting, lines), edit it, then render each shot as a clip and join them.",
    gets: "An anime piece you can open in AnimeZ and join into a full episode.",
    cost: "Planning and each rendered shot are priced on their own buttons before you press them. A shot that fails is refunded.",
    next: ["animez", "characterz", "videoz"],
    note: "One AI render is one short shot, so long episodes are made by joining pieces in AnimeZ.",
  },
  instrumentalconnectz: {
    does: "AI-composed MIDI loops. Pick a key, a mood and instruments and it writes a loop you can hear as a rough sketch and download as a .mid file.",
    gets: "A MIDI file you can drop into any DAW and play with your own sounds.",
    cost: "The price is beside the button before you run it, and a free daily allowance may cover it.",
    next: ["dawz", "mixconnectz", "beatz"],
  },
  imageconnectz: {
    does: "AI-made pictures for a job: profile picture, song cover, wallpaper and more. You pick what it is for and it frames the picture for that use. You can give it an inspiration picture for style, or your own photo to keep your face.",
    gets: "A picture sized and composed for where you will use it.",
    cost: "Pictures are priced on the button before you press it, and the daily free allowance does not cover them.",
    next: ["imagez", "postz", "mangaz"],
  },
  designz: {
    does: "Where designers put their work up to be rated, reacted to and talked about. A design is a post with a picture, or one that names a design skill.",
    gets: "Ratings and feedback on your work, and a gallery to browse, with every design's rating the same one PostZ shows.",
    cost: "Free to browse and rate. Posting is PostZ's composer, and its price is shown there.",
    next: ["imagez", "postz", "profilez"],
  },
  mixez: {
    does: "Ear training for mixing: find which frequency band was boosted, match an EQ curve by ear, and balance chords against drums. Every round is scored by measurement.",
    gets: "A practice count and a score per round that moves as your ear does. There are no certificates, because we cannot issue one.",
    cost: "Free. It runs on your device, uses no AI, and a wrong answer costs nothing.",
    next: ["mixconnectz", "dawz", "metz"],
  },
  directz: {
    does: "Collaborative video works: pick a format, genre and video type, list your contributors, and the length band is stated in the option. A model watches the finished video and scores framing, editing, lighting, sound and story.",
    gets: "A credited video work with a craft rating that comes from watching it, not from filling in a form.",
    cost: PRICE_ON_BUTTON,
    next: ["videoconnectz", "collabz", "postz"],
  },

  // ---- Watch it, understand it
  viewz: {
    does: "How your things are being looked at. A timeline of every viewer as a track and every visit as a clip, one post at a time, ActionZ (what people did) and every share link with how often it was opened.",
    gets: "Numbers on who stayed and who came back, where views came from, and what visitors did.",
    cost: "The numbers are free on every plan. Names and per-viewer tracks are StatZ, with a free sample you can start.",
    next: ["postz", "statsz", "membershipz"],
  },
  statsz: {
    does: "A dashboard of your takes and scores across every coach, side by side.",
    gets: "Your best score on each instrument and which takes have not been analysed yet.",
    cost: "Free.",
    next: ["singz", "rapz", "profilez"],
  },
  ratez: {
    does: "Every rating in the app, each labelled for what it measures (work, mixing, a part of a deal, a person), and the queue where you give them. A track you have not heard opens its player first.",
    gets: "A clear reading of every rating number, and a queue to rate work and earn for it.",
    cost: "Rating pays a small amount of Energy, stated before you rate, and it reads zero once today's cap is used.",
    next: ["postz", "logz", "discover"],
  },
  funnelz: {
    does: "The join funnel, measured: how many landed, tried the coach, got a score and made an account, plus the offers that reach members. It is owner-only because it is real visitor data.",
    gets: "Three headline rates, the steps behind them, and who joined, from real counts only.",
    cost: "Free. If you are not the owner it shows nothing.",
    next: ["dupez", "membershipz"],
    note: "This is for the platform's owner, so most members will never see anything here.",
  },
  dupez: {
    does: "One person, one account. It shows accounts strongly tied to yours so you can close a duplicate, and for the owner it lists every group and decides. Signals are shown in words, never as a percentage.",
    gets: "A way to close a duplicate account, with what the delete would destroy listed before the button.",
    cost: "Closing an account removes its posts, uploads and balances, and it cannot be undone. Money is never destroyed: the screen refuses until it is moved.",
    next: ["profilez", "settingz", "logz"],
  },
  habitz: {
    does: "HabitZ, CodeZ, PathZ and MistakeZ, four views of one table: notice something you do, tally it, and say which repeats matter. Nothing is watched until you switch it on.",
    gets: "A tally of the habits or mistakes you chose to track, with a door to the app where each one happens.",
    cost: "Free. Switching it off forgets what was collected.",
    next: ["lilith", "journalz", "singz"],
  },
  healthz: {
    does: "Your own sleep log and the conditions you say you have. It records and never concludes: nothing is scored and nothing is shown to anyone else.",
    gets: "A seven-day average from the nights you logged, and a private place to keep the rest.",
    cost: "Free, private and typed by you.",
    next: ["bodiez", "journalz"],
  },
  soundz: {
    does: "Pick what the app sounds like: the sound for earning, spending and levelling up. The default sound set is free for everyone.",
    gets: "A sound pack you can hear before you choose it.",
    cost: "The default sound is free. Choosing a different pack is a paid plan feature, and nothing you need is hidden behind it.",
    next: ["settingz", "membershipz"],
  },
  bugz: {
    does: "Report what broke, attach a screenshot or screen recording as proof, and get paid when it is squashed.",
    gets: "A report in the public queue so nobody files the same thing twice, and a bounty if it is fixed.",
    cost: "Free. The bounty is what the report says it pays.",
    next: ["logz", "settingz"],
  },

  // ---- Build with AI
  occ: {
    does: "OCC (Ocular Code ConnectZ): AI that builds with you. Chat with the model, keep a task list, and use a sandbox and a work area to make things. Tabs, tier gates and languages are read from the server.",
    gets: "Working code and projects built together, in the AI engine your plan reaches.",
    cost: "Each run shows its price beside the button, taken in Energy and PromptZ. A task list is a list: nothing picks a task up and runs it.",
    next: ["intelligencez", "gamez", "logz"],
  },
  cleanconnectz: {
    does: "Free up space on your own device. Pick a folder, say how much to free, choose how files are ranked and review exactly which files would go before anything is deleted.",
    gets: "Space back, with a count of what was scanned and what was freed.",
    cost: "Free, and it runs in your browser: nothing is uploaded, and nothing is deleted until you press the red button on the files you left ticked.",
    next: ["filez", "settingz"],
  },

  // ---- The eight DAWs: one engine, a different way in
  arsenal: {
    does: "A Pro Tools-style DAW: multitrack recording, precise editing and a mixer, with Slip, Grid and Shuffle edit modes and playlists for takes on every track.",
    gets: "A session you record, edit and mix, and a 24-bit WAV bounce.",
    cost: "Free to open and to bounce. Some edits and extras have a daily allowance by plan, shown on the button, and nothing leaves your device until you save to FileZ.",
    next: ["dawz", "mixconnectz", "filez"],
  },
  fruitymobius: {
    does: "An FL Studio-style DAW that starts from the pattern: a step sequencer with drum, 808 and pluck sounds, patterns you clone and vary, then arranged on a playlist.",
    gets: "A beat you tap in, loop and arrange, then mix and bounce.",
    cost: "Free to open and to bounce. Extras have a daily allowance by plan, and nothing leaves your device until you save to FileZ.",
    next: ["dawz", "mixconnectz", "beatz"],
  },
  witchcraft: {
    does: "A Mixcraft-style DAW that starts from a loop library: drums, chords, keys, bass and arps in your key and tempo, one tap to a track, then record over them.",
    gets: "A track built from loops in your key, recorded over and bounced.",
    cost: "Free to open and to bounce. Extras have a daily allowance by plan, and nothing leaves your device until you save to FileZ.",
    next: ["dawz", "mixconnectz", "filez"],
  },
  azrael: {
    does: "A Reaper-style DAW that bends to you: every shortcut is yours to set and the whole DAW wears the skin you pick. Lean by default: edit, mix, MIDI, nothing in the way.",
    gets: "A fast, customisable session to record, edit, mix and bounce.",
    cost: "Free to open and to bounce. Extras have a daily allowance by plan, and nothing leaves your device until you save to FileZ.",
    next: ["dawz", "mixconnectz", "filez"],
  },
  trumptoupee: {
    does: "A Bitwig-style DAW: record, edit, MIDI, mix and bounce, with automation lanes you draw on any track. A clip launcher and a modulation matrix are not built.",
    gets: "A session with automation you can draw, and a 24-bit WAV bounce.",
    cost: "Free to open and to bounce. Automation is a StatZ feature (or the free sample), and nothing leaves your device until you save to FileZ.",
    next: ["dawz", "mixconnectz", "filez"],
  },
  studiodragon: {
    does: "A Studio One-style DAW in one window: arrangement, mixer and a browser together, with drag and drop for sounds, effects, tones and loops. The song is a row of named sections you can drag into a new order and the music inside goes with them.",
    gets: "A song you can rearrange by dragging, then mix and bounce in the same room.",
    cost: "Free to open and to bounce. Some effects and loops are plan features and show locked with the plan that has them, and nothing leaves your device until you save to FileZ.",
    next: ["dawz", "mixconnectz", "filez"],
  },
  formulawon: {
    does: "A GarageBand-style DAW that starts with a drummer instead of a blank timeline: pick a style, set how busy and how hard, send it to a track, then press Record.",
    gets: "A track in minutes: a drummer that plays for you, then your own recording over it.",
    cost: "Free to open and to bounce. Extras have a daily allowance by plan, and nothing leaves your device until you save to FileZ.",
    next: ["dawz", "mixconnectz", "filez"],
  },
  intuition: {
    does: "A Logic-style DAW for songwriters: pick a key, a progression and instruments to get a chord bed, set the tempo by tapping, and a smart drummer plays under it.",
    gets: "A song sketch with chords, a drummer and loops, ready to record over.",
    cost: "Free to open and to bounce. Extras have a daily allowance by plan, and nothing leaves your device until you save to FileZ.",
    next: ["dawz", "mixconnectz", "filez"],
  },
  boardz: {
    does: "Message boards. Boards for the way people work together (introductions, finding collaborators, feedback, gear, battles, venues, learning) and a board for each big service a musician uses (SoundCloud, Spotify, YouTube, TikTok, Instagram, Apple Music, Bandcamp and the distributors). Start a thread, reply, report anything that is not right. Each board is shown only to members in your age group.",
    gets: "Answers from people who have done it, and a place to ask, share and find collaborators.",
    cost: "Free, and it pays nothing, so nobody posts for a reward. You can delete your own posts, and a daily limit stops spam.",
    next: ["social", "collabz", "venuez"],
  },
  calendarz: {
    does: "One calendar for every date you already have: Lilith tasks, collabs and when their escrow releases, battles closing, Sonday cards, training days, scheduled sends and the birthdays of people who let you see theirs. It stores nothing itself; each date is read from the app that owns it, and pressing it opens that app. Search it, or narrow it by kind, by a member, or by a group.",
    gets: "Everything that is coming up in one place, and a way into the app behind each date.",
    cost: "Free, and it pays nothing. A birthday shows only if its owner lets you see it, and never the year.",
    next: ["lilith", "collabz", "groupz"],
  },
  infernoz: {
    does: "Where sparks go looking for kindling. Swipe through members who want the same flame you do: a one-night fire of a date, or a short burn of a collab. Right feeds the spark, left lets it drift off. Only adults who passed the ID check can enter, you glow only if you light yourself up, a pass leaves no smoke, and a like stays an ember until the other person strikes one back. When both catch, a message opens.",
    gets: "Someone burning for the same thing, and a match you both lit.",
    cost: "Free, and it pays nothing. There is a daily limit on likes, shown on the screen; passing is not limited.",
    next: ["messagez", "collabz", "profilez"],
  },
  nationalitiez: {
    does: "Every heritage members have said their family comes from, how many declared it, and the members behind each. Each person decides who sees theirs, and a hidden one counts for nothing.",
    gets: "A way to find people who share your roots, and the place to say yours.",
    cost: "Free. Nothing is guessed about you: only what a member declared, and only to the people they chose, appears.",
    next: ["profilez", "social", "vybez"],
  },
  wishlistz: {
    does: "The music gear, stands, storage, software and clothes you want, in a list only you can see. Each wish can carry a price, your own buy link and, on Premium, a row of shop searches. Before you buy, BudgetZ checks the price against this month and your limit for its category, and when you get it you can log it there as spent.",
    gets: "One place for what you want next, a clear yes or no from your budget before you buy, and a way to turn a wish into something you earn.",
    cost: "Free, and it pays nothing. Your own buy links are free; the shop links are Premium. The budget check only reads. It cannot buy for you: no shop lets another app check out without your card and login.",
    next: ["rewardz", "equipmentz", "budgetz"],
  },
  equipmentz: {
    does: "Everything you own, with where you bought it: instruments, gear, stands, storage, software and clothes. It is the one list your profile has always held, under one name, so photos, worth and ratings are all there. You add a purchase link to a piece, and bring in a wish you got on WishlistZ or a reward you claimed on ReWardZ.",
    gets: "Your things in one list with a link to where each was bought, and a one-tap way to move a wish you got onto it.",
    cost: "Free, and it pays nothing. A link shows wherever the piece does, which your equipment visibility setting controls, and that is said before you save one.",
    next: ["wishlistz", "rewardz", "profilez"],
  },
  rewardz: {
    does: "A treat you promise yourself for finishing tasks in Lilith: pick the prize, usually a wish, and how many tasks earn it. Lilith counts the tasks you finish after you make it. On Premium she suggests the goal for each wish and says why; on StatZ she makes those rewards herself.",
    gets: "A prize you chose, and a count of the tasks between you and it.",
    cost: "Free, and it pays nothing: no coin, energy or XP comes with it, the prize is yours. Suggested goals are Premium and automatic ones are StatZ.",
    next: ["lilith", "wishlistz", "budgetz"],
  },
};
