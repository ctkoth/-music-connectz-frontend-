// /guide — what every app on Music ConnectZ does, for somebody who has never seen it.
//
// A public page, so a stranger who lands on the trial, the landing page or a shared link can read it before making an account.
// The descriptions are written from what each app does (the same one-line text AppIntro draws for members). Prices are never
// typed here: each line says where the cost is shown.
import { useEffect } from "react";
import { Link } from "react-router-dom";
import { LOGO } from "./logo.js";
import { track } from "./track.js";
import { usePageTitle } from "./pageTitle.js";

export const GUIDE = [
  { heading: "🎬 Video and pictures", apps: [
    ["🎬", "Video ConnectZ", "Makes a new AI video from an idea, your song or your face. Costs PromptZ, shown before you press."],
    ["✂️", "VideoZ", "A free editor that runs on your device. It edits video you already have; it doesn't make video from an idea."],
    ["🖼️", "ImageZ", "A layered picture editor on your device, with text, brushes, masks and filters."],
    ["🎨", "Image ConnectZ", "AI pictures for a job, like a profile picture, cover or wallpaper."],
    ["📚", "MangaZ", "AI manga pages from your characters and an idea. Writes the script first, then draws it."],
    ["🎞️", "AnimeZ", "An anime studio on your device that joins pages and clips into one episode."],
    ["🌸", "Anime ConnectZ", "AI anime from your characters. Plans the shots, then renders each one."],
    ["🎭", "DirectZ", "Collaborative video projects, with the length band shown in each option."],
    ["🖌️", "DesignZ", "Where designers post their work to be rated and discussed."],
  ] },
  { heading: "🎚️ Music studio and sound", apps: [
    ["🎚️", "Mix ConnectZ", "Masters a song's loudness and tone, and exports WAV or MP3."],
    ["🎹", "Instrumental ConnectZ", "AI-written MIDI loops. Pick a key, mood and instruments, then download a .mid file."],
    ["👂", "MixEZ", "Ear training for mixing. Find boosted frequencies and match EQ curves by ear, scored by measurement."],
    ["🎛️", "DawZ", "Recording and mixing studios on your device, with eight workflows: Arsenal (Pro Tools style), Fruity Möbius (FL style), Witchcraft (loop-first), Azrael (Reaper style), Trump Toupee (Bitwig style), Studio Dragon (one window with drag and drop), FormulaWon (GarageBand style) and Intuition (Logic style)."],
    ["🔊", "SoundZ", "Pick the sounds for earning, spending and levelling up. The default set is free."],
  ] },
  { heading: "🎤 Coaches and listening", apps: [
    ["🎤", "SingZ, RapZ, GuitarZ, BassZ, KeyZ, DrumZ and ViolinZ", "Each coach scores your take part by part, with the reason behind every number, what worked, what to fix, and a drill."],
    ["📊", "StatsZ", "Your takes and scores across every coach, side by side."],
    ["📈", "ViewZ", "Who's looking at your posts and what they did, plus how often each share link was opened."],
    ["⭐", "RateZ", "Every rating in the app, labelled for what it measures, and the queue to give them."],
  ] },
  { heading: "🧰 Tools", apps: [
    ["🥁", "MetZ", "A metronome with any tempo, time signature and subdivisions."],
    ["🎤", "TunerZ", "Listens through your mic and says if you're sharp or flat."],
    ["🎹", "ChordZ", "Plays chords and scales in any key and shows the notes."],
    ["🫁", "BreathZ", "Guided breathing for singers and rappers."],
    ["✍️", "Sentence ConnectZ", "An AI writer for lyrics, captions, posts, bios and résumés, in the voice you choose. It says whose voice it is before you press Write."],
    ["🔤", "SentenceZ", "A text editor that scores your lyrics on the same dimensions as the voice coach, with a reason and one fix for each."],
    ["⌨️", "KeyConnectZ", "A keyboard that translates what you type, speaks what you want to say, and reads a translation aloud."],
    ["📁", "FileZ", "Every file you've uploaded or kept. Open, play or send it to another app."],
    ["🙂", "FaceZ", "Saved faces you can use in Video ConnectZ and Image ConnectZ."],
    ["🧹", "CleanConnectZ", "Frees space on your device. You review exactly which files would go before anything is deleted."],
    ["🛠️", "OCC", "An AI that builds with you: chat, a task list, and a sandbox to make things."],
  ] },
  { heading: "📣 Release and promote", apps: [
    ["📝", "PostZ", "Where your work goes up: a track, video, cover or script. Members rate, like and comment."],
    ["💿", "DistributeZ", "Fill in a release from a post or collab, see what's missing, and submit it to the Music ConnectZ team for release."],
    ["💸", "RoyaltieZ", "Your earnings, your balance, how each track is rated, and your cashout schedule."],
    ["📣", "Parcel Primate", "A newsletter to people who follow you, sent as a post, a message and, for those who opted in, an email."],
    ["🎧", "SoundCloud Engagement", "Earn 🍥 by really listening to and commenting on tracks others are promoting, and promote your own post with a budget."],
    ["🧭", "Discover", "What members are making now, filtered by hot, new or top rated."],
    ["🎶", "PlaylistZ", "One running order that mixes Music ConnectZ tracks with Spotify, YouTube, SoundCloud and Bandcamp links."],
    ["🛒", "MerchZ", "A creator marketplace for apparel, art, beats, sample packs and digital goods."],
    ["🥁", "BeatZ", "Producers list beats and artists license them for real money."],
  ] },
  { heading: "🤝 Community and people", apps: [
    ["🪪", "ProfileZ", "Your page, with your personas and skills (each with a start date), links, and what you show or hide."],
    ["🧑", "PersonaZ", "Pick what you are, add the skills you have, and say when you started."],
    ["💬", "MessageZ", "Direct messages. Each member decides who can message and call them."],
    ["🤝", "CollabZ", "Make something with other members and split what it earns. Money is held until the work is delivered."],
    ["⚔️", "BattleZ", "Challenge a member 1v1, or enter a freestyle or cypher battle. Ratings decide the winner."],
    ["🏟️", "VenueZ", "Rooms and gigs. Host one, or ask for a seat."],
    ["🌐", "Social ConnectZ", "Find people to work with, filtered by skill, rating, price, age, distance and RankZ."],
    ["🔍", "VybeZ", "Find a person by region, gender, star sign and PersonalitieZ letters. Adults 18 and over only."],
    ["👥", "GroupZ", "Your own lists of friends, fans, partners and blocked people. Nobody is told they were added."],
    ["🎼", "GenreZ", "Find talent by the genre they declared on their profile or a skill."],
    ["📋", "Opportunities", "A feed of what musicians are looking for, so collaborators can match."],
    ["🎓", "CoachZ", "Your coaching studio: invite students, rate their takes and build a portfolio."],
    ["🎓", "LessonZ", "Publish or book a live lesson or a recorded one for a skill. Live one-to-one teaching is for verified adults."],
    ["📞", "CallZ", "A live one-to-one call, with the per-minute rate shown before it connects."],
    ["🏷️", "LabelZ", "Start a label or sign with one. Contracts are for adults, and every signature is logged."],
    ["🚀", "OnboardZ", "A short guided start: get your first score, post it, and rate others' work."],
    ["🎯", "PreferenceZ, SubstanceZ and ZodiacZ", "What members have said they're into, what they've declared, and star sign and animal counts. Adults-only lists are kept separate, and each member controls what they show."],
  ] },
  { heading: "🗂️ Planning, health and money", apps: [
    ["🗂️", "Sonday", "Boards for work in progress, with Board, Table, Timeline and Calendar views, custom fields, a form link, a dashboard and automations."],
    ["🌙", "Lilith", "A planner for tasks and routines with streaks. She ticks some for you from what you actually did in the app."],
    ["📓", "JournalZ", "A private journal, sorted into journals, starred, tagged and shown on a calendar."],
    ["💰", "BudgetZ", "Money in and out, limits per category, and a bank CSV import, always previewed first."],
    ["🏋️", "BodieZ", "A workout log with routines, a live session and a rest timer. Each lift gets a Brolic rating from what you trained."],
    ["🔁", "HabitZ", "Notice something you do, tally it, and see which repeats matter."],
    ["😴", "HealthZ", "Your own sleep log and conditions. It records only and never scores anything."],
    ["🧾", "LogZ", "Every 🍥, ⚡, PromptZ and money change, with the reason and a link to what it bought."],
    ["💳", "MembershipZ", "The plans, what each holds, and what you used in your last 30 days."],
    ["📺", "AdZ", "Watch a rewarded ad and earn 🍥. The ad plays in the Android app."],
    ["🎁", "OfferZ", "An offer wall: finish a sign-up or survey and 🍥 lands in your wallet."],
    ["🏆", "QuestZ", "Small real tasks that pay out before you have an audience."],
    ["🧍", "LookZMaxZ", "An AI reading of your own photo on parts you can change, with how to improve each. Adults only."],
    ["🗣️", "VoiceZ", "How the app talks to you (plain, slang, emoji, or explicit for adults) and your voices."],
    ["🎭", "CharacterZ", "Your cast of characters for MangaZ and Anime ConnectZ, with a name, look, personality and voice."],
  ] },
];

export default function GuidePage() {
  useEffect(() => { track("landing_view"); }, []);
  usePageTitle(
    "What's on Music ConnectZ: every app, what it does",
    "A plain-language guide to every app on Music ConnectZ, grouped by purpose, with what each one costs before you use it.",
  );
  return (
    <div className="mx-auto min-h-screen max-w-3xl px-4 py-8">
      <header className="mb-6 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <img src={LOGO} alt="Music ConnectZ" className="h-9 w-9 rounded-xl shadow-neon" />
          <span className="font-display text-lg font-extrabold tracking-tight">Music ConnectZ</span>
        </Link>
        <Link to="/login" className="text-sm text-white/60 hover:text-white">Sign in</Link>
      </header>

      <h1 className="mb-1 font-display text-2xl font-extrabold tracking-tight text-white">🎵 What's on Music ConnectZ</h1>
      <p className="mb-6 text-sm text-white/65">
        Every app, grouped by what you use it for. Each app shows what it does and what it costs before you use it.
      </p>

      {GUIDE.map((group) => (
        <section key={group.heading} className="mb-8">
          <h2 className="mb-2 border-t border-white/10 pt-4 font-display text-lg font-bold text-white">{group.heading}</h2>
          <ul className="divide-y divide-white/10">
            {group.apps.map(([icon, name, does]) => (
              <li key={name} className="py-2 text-sm text-white/80">
                <span aria-hidden="true">{icon} </span>
                <span className="font-semibold text-white">{name}:</span> {does}
              </li>
            ))}
          </ul>
        </section>
      ))}

      <div className="mt-8 rounded-xl border border-mcz-ember/25 bg-mcz-ember/[0.07] p-4 text-center">
        <p className="mb-3 text-sm text-white/80">Try a coach for free, no account needed.</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Link to="/try" className="re-btn !w-auto px-5">Get a take scored</Link>
          <Link to="/register" className="re-btn re-btn-cyan !w-auto px-5">Create a free account</Link>
        </div>
      </div>
    </div>
  );
}
