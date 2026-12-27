// The rap styles of Corey's blueprint: what each one trains, four things to try, and when it has worked. The keys are the
// coach's own genre names (genres.js), so picking one here is picking what the take is scored as. Practice goals only: they
// pay nothing and never move a score.
export const RAP_STYLES = {
  "Alternative Rap": { emoji: "🎸", train: "original phrasing, broken structure and unexpected images", win: "It still sounds on purpose when the pattern changes.", tasks: [
    ["Pattern Break", "Set a rhyme pattern for 4 bars, then break it on the 5th."], ["Odd Bar Switch", "Drop in one bar with a different rhythm."],
    ["Surreal Line Drop", "Put one image nobody would expect in the verse."], ["Hook Twist", "Repeat the hook with one line changed."]] },
  "Boom Bap": { emoji: "🥁", train: "bar structure, internal rhymes, punchlines and the pocket", win: "Every word lands clearly and the rhymes hold up.", tasks: [
    ["16 Clean Bars", "Rap 16 bars with no stumble."], ["Punchline Chain", "Land a punchline at the end of 4 bars in a row."],
    ["Pocket Lock", "Sit every rhyme on the snare."], ["No-Rush Round", "Do 8 bars without getting ahead of the beat."]] },
  Chopper: { emoji: "🚁", train: "speed, diction, breath timing and double time", win: "People can still understand you at speed.", tasks: [
    ["Speed Ladder", "Rap the same 4 bars three times, faster each time."], ["Tongue-Twister Gauntlet", "Do 4 bars built on one repeated consonant."],
    ["Double-Time Survival", "Hold double time for 8 bars."], ["Clean at Tempo", "Go at your top speed and drop no words."]] },
  "Cloud Rap": { emoji: "☁️", train: "floaty cadence, late entries, melody and space", win: "It's hypnotic and never drifts off beat.", tasks: [
    ["Late Entry", "Start every line half a beat late."], ["Float Pocket", "Stretch your line endings over the beat."],
    ["Vibe Loop", "Repeat one phrase for 4 bars with a new feel each time."], ["Melody Drift", "Let the pitch slide between lines."]] },
  "Conscious Rap": { emoji: "🧠", train: "staying on topic, a clear message and a story that moves", win: "A listener can say what the verse was about.", tasks: [
    ["4-Bar Thesis", "Say your whole point in 4 bars."], ["Perspective Shift", "Tell 4 bars from somebody else's side."],
    ["Lesson Bar", "Write one line worth quoting."], ["Message Lock", "Do 16 bars that never leave the topic."]] },
  Crunk: { emoji: "🔥", train: "crowd energy, chants, ad-libs and call and response", win: "People can yell the hook back after one or two listens.", tasks: [
    ["Crowd Command", "Give the crowd one thing to do."], ["Hook Shout", "Write a hook of 5 words or fewer."],
    ["Ad-Lib Stack", "Answer every line with an ad-lib."], ["Stage Burst", "Do 8 bars at full energy."]] },
  Drill: { emoji: "⚔️", train: "cold delivery, pauses, dark tone and control", win: "It's menacing and controlled, not sloppy.", tasks: [
    ["Tension Build", "Start quiet and get heavier every 4 bars."], ["Dead-Eye Delivery", "Do 8 bars with no change in emotion."],
    ["Pause Strike", "Stop for a beat right before the hardest word."], ["Menace Pocket", "Ride the sliding 808 without rushing."]] },
  "Emo Rap": { emoji: "🖤", train: "vulnerable writing, melody and honest hooks", win: "It feels personal and believable.", tasks: [
    ["True Line", "Say one thing you haven't said out loud."], ["Pain Hook", "Sing a hook about one feeling."],
    ["Cracked Take", "Keep the take where your voice breaks a little."], ["Diary Bar", "Write 4 bars like a diary page."]] },
  "G-Funk": { emoji: "🌴", train: "smooth groove, relaxed confidence and charisma", win: "You ride the beat like it's no effort.", tasks: [
    ["Cruise Pocket", "Do 8 bars just behind the beat."], ["Smooth Entry", "Come in on the first line with no push."],
    ["Funk Glide", "Bend the last word of each line."], ["Cool Factor", "Do it again with half the effort."]] },
  "Gangsta Rap": { emoji: "⛓️", train: "scenes, authority and cinematic tension", win: "The verse plays like a real scene.", tasks: [
    ["Street Scene", "Set the place in 2 bars."], ["Pressure Bar", "Raise the stakes in one line."],
    ["Conflict Setup", "Bring in the other side."], ["Outcome Drop", "End on what happened."]] },
  "Hardcore Hip Hop": { emoji: "🎤", train: "projection, battle energy and presence", win: "It's forceful and every word is still clear.", tasks: [
    ["Mic Smash", "Do 4 bars at your loudest clean volume."], ["Dominance Round", "Do 8 bars aimed at one opponent."],
    ["Heavy Drum Attack", "Hit the kick with your stressed words."], ["No-Backdown Take", "One take, no restart."]] },
  "Jazz Rap": { emoji: "🎷", train: "conversational flow, imagery and soft swing", win: "It feels natural over live-sounding music.", tasks: [
    ["Swing Pocket", "Let your syllables swing with the ride cymbal."], ["Poet Bar", "Paint one picture in one bar."],
    ["Smooth Monologue", "Talk through 8 bars as if to a friend."], ["Internal Grace", "Hide a rhyme inside every line."]] },
  "Mumble Rap": { emoji: "💤", train: "cadence, repetition, ad-libs and catchy phrases", win: "A simple phrase stays in your head.", tasks: [
    ["Pocket Loop", "Loop one cadence for 8 bars."], ["Phrase Bounce", "Bounce one phrase off the hi-hats."],
    ["Ad-Lib Echo", "Echo your last word as an ad-lib."], ["Minimal Bar Test", "Make 4 bars work with 4 words each."]] },
  "Old School": { emoji: "📻", train: "clear words, simple patterns and crowd rhythm", win: "It would work live with just a beat.", tasks: [
    ["Classic Count", "Do 8 bars that rhyme in pairs."], ["Party Rock", "Get the party to say something back."],
    ["Callback Line", "Bring your first line back at the end."], ["Foundation Run", "Do 16 bars in one steady cadence."]] },
  Snap: { emoji: "🫰", train: "bounce, short hooks and phrases to dance to", win: "The hook can be repeated right away.", tasks: [
    ["Hook First", "Start with the hook, not the verse."], ["Short Phrase Sprint", "Do 8 lines of 4 words or fewer."],
    ["Bounce Loop", "Repeat one bounce until it feels easy."], ["Dance Cue", "Name a move people can do."]] },
  Trap: { emoji: "🏚️", train: "triplets, hi-hat pocket, ad-libs and 808 bounce", win: "You ride the beat and the ad-libs sound planned.", tasks: [
    ["Triplet Run", "Do 4 bars all in triplets."], ["Ad-Lib Slot", "Leave a gap in each line and fill it with an ad-lib."],
    ["808 Ride", "Hold your long words over the 808."], ["Hook Contrast", "Flat verse, melodic hook."]] },
};

const plain = (s) => String(s || "").toLowerCase().replace(/\b(rap|hip hop)\b/g, "").replace(/[^a-z]/g, "");
/** The coach's own style for a blueprint one ("Mumble 😶‍🌫️" for Mumble Rap), or "" when it keeps no such style. */
export const coachStyle = (name, served) => (served || []).find((v) => plain(v.label) === plain(name))?.label || "";
