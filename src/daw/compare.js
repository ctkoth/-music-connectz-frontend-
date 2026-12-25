// Each DawZ DAW against the program it is modelled on: what it has, what it has in part, and what it does not have yet.
//
// A row here is a claim about the code, so every "yes" and "part" row carries a `proof` that compare.test.mjs checks:
//   { mod, name }  — that module in src/daw/ exports that name
//   { window }     — this DAW opens that window (its own workflow's `windows`, or MIDI / Synth / VST, which every DAW has)
//   { flag }       — this DAW's workflow sets that flag (Studio Dragon's one window, browser, arranger)
// A "no" row carries no proof: it names something the inspiration has and we have not built. When one is built, the row moves to
// "yes" with its proof in the same change. The features chosen are each program's well-known headline ones, picked by us — this is
// not a full feature list of anybody's product, and nothing here is affiliated with or endorsed by the companies named.
//
// Pure data and two helpers; imports nothing, so it runs under node.

export const STATUS = {
  yes: { label: "Built", mark: "✓", tone: "text-emerald-300" },
  part: { label: "In part", mark: "◐", tone: "text-amber-300" },
  no: { label: "Not yet", mark: "✗", tone: "text-white/45" },
};

// What every DAW here has, because they share one engine. Referenced by key from the rows below.
const S = {
  multitrack: { f: "Multitrack recording", s: "yes", how: "Arm several tracks, each on its own input; takes are captured on the playback clock and the device's delay is taken off.", proof: { mod: "session", name: "armTrack" } },
  punch: { f: "Punch and cycle (loop) recording", s: "yes", how: "Punch in/out with pre-roll, and cycle recording that keeps every pass as a take.", proof: { mod: "session", name: "punchPlan" } },
  takes: { f: "Takes and comping", s: "yes", how: "Every pass is its own take lane; swipe the best parts into a comp with crossfades at the joins.", proof: { mod: "comp", name: "swipeComp" } },
  pianoroll: { f: "Piano roll and MIDI", s: "yes", how: "Draw, move and quantize notes (with swing), import a .mid and export one.", proof: { window: "midi" } },
  synth: { f: "Built-in synth", s: "yes", how: "A synth with its own patches you can play and record.", proof: { window: "synth" } },
  vst: { f: "Third-party plugins", s: "part", how: "VST3 effects in the Windows app only (no instruments, no live playback through them); a browser can't load a desktop plugin.", proof: { window: "vst" } },
  fx: { f: "Built-in effects", s: "yes", how: "EQ, compressor, delay, reverb, filter, gain and more on every track, plus searchable FX chains.", proof: { mod: "chainSearch", name: "searchChains" } },
  automation: { f: "Automation", s: "yes", how: "Volume, pan and every effect setting that can move without rebuilding the effect: draw it, or write it Latch / Touch / Trim while it plays (StatZ). An effect's settings glide along their line, the same in the bounce.", proof: { mod: "automation", name: "fxParamsAt" } },
  sends: { f: "Send buses", s: "yes", how: "Shared reverb and delay buses that tracks feed by an amount, post-fader.", proof: { mod: "session", name: "cleanBuses" } },
  groups: { f: "Track groups", s: "yes", how: "Groups A–D move faders, mute and solo together.", proof: { mod: "session", name: "setTrackGrouped" } },
  pitchfix: { f: "Pitch correction", s: "yes", how: "Autotune a voice to a key and scale, or open the Pitch Editor and fix it note by note: drag a note, calm or exaggerate its vibrato, snap to the key (looking is free, changing is StatZ).", proof: { window: "pitched" } },
  stretch: { f: "Time-stretch", s: "yes", how: "Stretch a whole clip to the tempo, or pin moments with warp markers and move them, pitch kept.", proof: { mod: "warp", name: "renderWarp" } },
  tempomap: { f: "Tempo and meter changes", s: "yes", how: "A change at any bar, stepped or gliding, with its own beats per bar; the grid, Snap, the click, the count-in and the counter follow it. Recordings stay where they were played.", proof: { mod: "tempoMap", name: "tempoSegments" } },
  keydetect: { f: "Key and tempo detection", s: "yes", how: "Listens to the instrumental for the key and to everything but vocals for the BPM, and says how sure it is.", proof: { mod: "instrumentalKey", name: "keySentence" } },
  bounce: { f: "Bounce to WAV", s: "yes", how: "A 24-bit WAV made by the same graph you hear, free; stems out to Mix ConnectZ.", proof: { mod: "session", name: "lengthOf" } },
  video: { f: "Video track", s: "part", how: "A Video window plays a picture along with the transport, with an offset for where the song starts. It is a reference only: not on the timeline and not in the bounce.", proof: { window: "video" } },
  scripting: { f: "Scripting", s: "no", how: "No scripts or macros." },
};
const shared = (...keys) => keys.map((k) => ({ ...S[k], shared: true }));

export const COMPARE = {
  arsenal: {
    name: "Arsenal", inspiration: "Pro Tools",
    rows: [
      { f: "Edit and Mix windows", s: "yes", how: "The timeline and a console with a strip per track.", proof: { window: "edit" } },
      { f: "Slip / Grid / Shuffle edit modes", s: "yes", how: "All three, and Spot by bars|beats or time.", proof: { mod: "session", name: "EDIT_MODES" } },
      { f: "Playlists", s: "yes", how: "Up to 8 takes per track, one playing.", proof: { mod: "session", name: "newPlaylist" } },
      { f: "Clip gain and fades", s: "yes", how: "Per clip, with equal-power or linear curves.", proof: { mod: "session", name: "updateRegion" } },
      { f: "Crossfades", s: "yes", how: "Fade across any join; the clips are opened out so there is audio to fade.", proof: { mod: "session", name: "crossfadeRegions" } },
      { f: "Separate, Heal, Strip Silence", s: "yes", how: "Cut at the playhead or at every hit, rejoin exactly, and drop the quiet parts.", proof: { mod: "session", name: "healRegions" } },
      { f: "Tab to transient", s: "yes", how: "Jump hit to hit (Alt+← / Alt+→).", proof: { mod: "transients", name: "nextMark" } },
      { f: "Beat Detective", s: "part", how: "Conform one clip's hits to the grid with a strength; no groove templates and not across several tracks at once.", proof: { mod: "session", name: "conformRegion" } },
      { f: "Elastic Audio", s: "yes", how: "Warp markers you drag, Warp to grid with a strength, whole-clip tempo match, and clip pitch. One stretch algorithm, not a choice of them.", proof: { mod: "warp", name: "quantizeMarkers" } },
      { f: "Freeze, Commit, Consolidate", s: "yes", how: "Print a track or clips with Unfreeze kept exact.", proof: { mod: "session", name: "freezeTrack" } },
      { f: "VCA masters", s: "yes", how: "One fader per group that moves its tracks and their automation.", proof: { mod: "session", name: "setVca" } },
      { f: "Solo In Place / AFL / PFL", s: "yes", how: "All three; AFL and PFL are for listening only, a bounce is always the mix.", proof: { mod: "session", name: "listening" } },
      { f: "Rec Safe and Solo Safe", s: "yes", how: "Per track.", proof: { mod: "session", name: "armTrack" } },
      { f: "Memory locations", s: "yes", how: "Named, coloured markers you jump between.", proof: { mod: "session", name: "addMarker" } },
      { f: "Automation modes", s: "part", how: "Read, Latch, Touch and Trim; no Write mode or Write-to-selection.", proof: { mod: "automation", name: "trimPass" } },
      { f: "A clip on top hides the one under it", s: "yes", how: "The later clip plays and the stretch under it is dimmed and silent; its fades still blend. One switch puts overlaps back to both playing.", proof: { mod: "overlap", name: "hiddenSpans" } },
      ...shared("multitrack", "punch", "takes", "sends", "groups", "pianoroll", "vst", "fx", "pitchfix", "tempomap", "bounce", "video"),
      { f: "Surround / Dolby Atmos", s: "no", how: "Stereo only." },
    ],
  },
  fruitymobius: {
    name: "Fruity Möbius", inspiration: "FL Studio",
    rows: [
      { f: "Channel Rack step sequencer", s: "yes", how: "16 steps per channel with drum, 808 and pluck sounds, and swing.", proof: { window: "rack" } },
      { f: "Patterns", s: "yes", how: "Up to 8 patterns you clone and vary.", proof: { mod: "rack", name: "addPattern" } },
      { f: "Playlist", s: "yes", how: "Place a pattern live and the clip stays linked: change the steps (or the tempo) and every clip of it is made again. \"Send as audio\" still makes a plain recording.", proof: { mod: "livepat", name: "stalePatterns" } },
      { f: "Piano roll", s: "yes", how: "Draw, quantize with swing, velocity.", proof: { mod: "pianoroll", name: "quantize" } },
      { f: "Mixer", s: "yes", how: "A strip per track with inserts and sends.", proof: { window: "mix" } },
      { f: "Automation clips", s: "part", how: "Volume, pan and effect-setting lanes on a track, not free-standing automation clips.", proof: { mod: "automation", name: "cleanLane" } },
      { f: "Sampler and slicer (Slicex, Fruity Slicer)", s: "part", how: "Slice a recording (equal parts or at its hits, up to 16) and play the slices from 16 steps in any order, with shuffle, reverse and a fit-to-tempo speed. No keyboard-mapped sampler, and fitting to tempo changes pitch.", proof: { window: "slicer" } },
      { f: "Edison audio editor", s: "part", how: "A wave window: drag to select, then reverse, fade, normalize, silence, cut, crop, gain or flip polarity, with exact Undo, and put it back in the clip. No spectral view, recording or batch processing.", proof: { window: "edison" } },
      { f: "Song / pattern mode switch", s: "yes", how: "In the Channel Rack, Play pattern loops one pattern and Play song plays the whole Playlist from the start; the two never sound together.", proof: { window: "rack" } },
      ...shared("synth", "multitrack", "takes", "fx", "vst", "automation", "keydetect", "bounce", "tempomap"),
    ],
  },
  formulawon: {
    name: "FormulaWon", inspiration: "GarageBand",
    rows: [
      { f: "Drummer", s: "yes", how: "Pick a style, set how busy and how hard, with fills, and send it to a track.", proof: { window: "drummer" } },
      { f: "Apple Loops–style loop library", s: "yes", how: "Drums, chords, keys, bass and arps in your key and tempo.", proof: { window: "loops" } },
      { f: "Tracks and Mixer", s: "yes", how: "Record, arrange and mix.", proof: { window: "edit" } },
      { f: "Tuner", s: "yes", how: "TunerZ while you record.", proof: { mod: "liveTuner", name: "liveNote" } },
      { f: "Smart Instruments (chord strips)", s: "part", how: "Seven chord strips for the key: tap to hear, record taps snapped to the beat as a keys part with an optional bass. One instrument (keys), no guitar or bass strips.", proof: { mod: "strips", name: "stripChords" } },
      { f: "Live Loops grid", s: "yes", how: "A grid of cells with rows that start together, one cell a column. A cell holds a loop, a clip from your tracks or a take recorded into it, going round the bars you pick, stretched to the beat if you ask; it plays through a track's effects, is saved with the session, and what you play goes on the timeline.", proof: { mod: "launcher", name: "cleanLauncher" } },
      { f: "Amp and pedalboard designers", s: "part", how: "Guitar FX chains, not modelled amps or pedals.", proof: { mod: "tonePresets", name: "INSTRUMENT_STARTERS" } },
      { f: "Touch keyboard and drums", s: "part", how: "Play the synth from the keyboard; no on-screen drum pads.", proof: { window: "synth" } },
      ...shared("multitrack", "takes", "pianoroll", "fx", "keydetect", "bounce", "tempomap"),
    ],
  },
  intuition: {
    name: "Intuition", inspiration: "Logic Pro",
    rows: [
      { f: "Chord track / songwriting", s: "yes", how: "A key, a progression from the library and a stack of instruments become a chord bed.", proof: { window: "song" } },
      { f: "Drummer", s: "yes", how: "The same Smart Drummer as FormulaWon.", proof: { window: "drummer" } },
      { f: "Apple Loops", s: "yes", how: "The loop library in your key and tempo.", proof: { window: "loops" } },
      { f: "Step Sequencer", s: "yes", how: "The Channel Rack's 16-step patterns.", proof: { window: "rack" } },
      { f: "Smart Tempo", s: "part", how: "Tap the tempo, detect it from the audio, or write a tempo map by hand; a take played without a click can be followed: its hits are tracked as a beat and one tempo per bar is written into the tempo map (clear, steady-feel playing from bar 1; it needs at least 8 hits and does not cope with swing or free time).", proof: { mod: "followTempo", name: "trackBeats" } },
      { f: "Flex Time", s: "yes", how: "Flex markers you drag, flex every hit to the grid with a strength, or stretch a whole clip. One stretch algorithm, not Logic's per-track flex modes.", proof: { mod: "warp", name: "moveMarker" } },
      { f: "Flex Pitch", s: "part", how: "The Pitch Editor moves each note of one line, calms or exaggerates its vibrato and snaps to a key; no per-note formant or timing editing.", proof: { window: "pitched" } },
      { f: "Track Stacks", s: "part", how: "A summing stack: tracks routed into it play through one fader and one set of effects before the master, and the groups still move faders together. No folder view that collapses the tracks, and no stack inside a stack.", proof: { mod: "session", name: "cleanBuses" } },
      { f: "Mastering Assistant", s: "part", how: "Bounce sends the song to Mix ConnectZ's AI mastering, one press away rather than in the DAW.", proof: { mod: "session", name: "lengthOf" } },
      { f: "Session Players (bass, keys)", s: "part", how: "A bass and a keys player follow the Songwriter's chords, with a style, Busy and Hard each; strings, guitar and the like are not built, and they follow chords you picked, not a song you recorded.", proof: { window: "players" } },
      { f: "Stem Splitter", s: "part", how: "Splits a clip into bass, drums, centre and other by signal processing, on the device, free; the four add back to the original. It separates by where and how a sound sits, not by what it is, so it is not Logic's AI splitter: vocals, guitar and keys are not isolated from each other.", proof: { window: "split" } },
      { f: "Score editor", s: "part", how: "Any MIDI part can be shown as written music from the piano roll: one staff, sixteenth-note rounding, ties, rests, chords, sharps. It is read-only, with no key signatures, triplets, beams or printing; you edit in the roll.", proof: { mod: "notation", name: "layout" } },
      ...shared("multitrack", "punch", "takes", "pianoroll", "synth", "fx", "automation", "sends", "vst", "bounce"),
    ],
  },
  witchcraft: {
    name: "Witchcraft", inspiration: "Acoustica Mixcraft",
    rows: [
      { f: "Loop library", s: "yes", how: "Loops in your key and tempo, one tap to a track.", proof: { window: "loops" } },
      { f: "Tracks and Mixer", s: "yes", how: "Record over loops, edit and mix.", proof: { window: "edit" } },
      { f: "Virtual instruments and MIDI", s: "yes", how: "The built-in synth and the piano roll.", proof: { window: "synth" } },
      { f: "Performance panel (live loop launching)", s: "yes", how: "Twelve pads in three rows start loops, your own clips or a take recorded into the pad, on the bar and in your key and tempo; a loop takes over from its own kind and a row starts together. From the screen, the computer keyboard or a MIDI pad controller, through a track's effects, saved with the session, and recordable to the timeline.", proof: { mod: "launcher", name: "cleanLauncher" } },
      { f: "Video scoring", s: "part", how: "A Video window plays a picture along with the transport, with an offset for where the song starts. It is a reference only: not on the timeline, not in the bounce, and its sound is off unless you choose.", proof: { window: "video" } },
      { f: "Notation", s: "part", how: "Any MIDI part can be shown as written music from the piano roll: one staff, sixteenth rounding, ties, rests, chords and sharps. Read-only, with no key signatures, triplets, beams or printing.", proof: { mod: "notation", name: "layout" } },
      { f: "Audio to MIDI", s: "part", how: "One melody line to notes, rounded to the semitone, same loudness; no chords or drums.", proof: { flag: "audioMidi" } },
      ...shared("multitrack", "takes", "pianoroll", "fx", "automation", "pitchfix", "keydetect", "vst", "bounce", "tempomap"),
    ],
  },
  azrael: {
    name: "Azrael", inspiration: "Reaper",
    rows: [
      { f: "Custom shortcuts (actions)", s: "yes", how: "Every action's key is yours to set.", proof: { window: "actions" } },
      { f: "Themes", s: "yes", how: "Skins for the whole DAW.", proof: { mod: "keymap", name: "SKINS" } },
      { f: "Item-based editing", s: "yes", how: "Clips move, trim, split, fade and stretch freely in Slip mode.", proof: { mod: "session", name: "moveRegion" } },
      { f: "Ripple editing", s: "yes", how: "Take a stretch out and close the gap on one track or all.", proof: { mod: "session", name: "rippleDelete" } },
      { f: "Lightweight", s: "yes", how: "Runs in a browser tab on the device, nothing to install.", proof: { window: "edit" } },
      { f: "Routing matrix", s: "part", how: "Sends to shared buses; no arbitrary track-to-track routing.", proof: { mod: "session", name: "cleanSends" } },
      { f: "Razor edits", s: "yes", how: "Drag one area across tracks and time; cut it at its edges, take it out, ripple it out or make it the loop.", proof: { flag: "razor" } },
      { f: "JSFX", s: "part", how: "A Formula effect: you write the shape of a distortion as a formula (folds, clips, crushes) with two sliders. It is maths only, never run as code, and has no memory, so it cannot make a delay, filter or anything that needs the last sample, and it is not a scripting language.", proof: { mod: "plugins", name: "cleanInsert" } },
      { f: "Region / batch render", s: "yes", how: "Every clip on an audible track becomes its own 24-bit WAV, numbered in timeline order, effects on.", proof: { flag: "batch" } },
      ...shared("scripting", "multitrack", "takes", "automation", "sends", "groups", "vst", "fx", "bounce", "tempomap", "video"),
    ],
  },
  trumptoupee: {
    name: "Trump Toupee", inspiration: "Bitwig Studio",
    rows: [
      { f: "Arrangement and mixer", s: "yes", how: "Record, edit and mix on a timeline.", proof: { window: "edit" } },
      { f: "Clip launcher", s: "yes", how: "Twelve pads in three scenes, one clip a column, started on the bar (the song's own bars when it is playing). A pad holds a loop, a clip from your tracks or a take recorded straight into it; pick which bars go round, stretch it to the beat, and what plays next. Each column plays through a track's effects and fader, the pads are saved with the session, and what you play goes back to the timeline. Tap, computer keys or a MIDI pad controller.", proof: { mod: "launcher", name: "cleanLauncher" } },
      { f: "Modulators", s: "yes", how: "Four kinds, on any effect: an LFO, steps you draw, the loudness of any track, and every hit or note of one. Up to four an effect; two on one setting add up, and one can open and close another. They move while the song plays, live and bounced alike. They move effects, not the synth.", proof: { mod: "lfo", name: "modulated" } },
      { f: "The Grid (modular sound design)", s: "part", how: "A patchable rack of up to six effects: each takes its sound from the input or any effect above it, so a patch can branch and merge, and any of them can go to the output. It patches effects, not oscillators or synth modules, and nothing can loop back.", proof: { mod: "plugins", name: "cleanPatch" } },
      { f: "Nested device chains", s: "yes", how: "A split sends the sound down two to four chains of up to eight effects: the same sound down each, its lows, mids and highs, or its middle and sides. Every chain has its own volume, pan, mute, solo and sends to the shared effects, and can hold another split, three deep.", proof: { mod: "plugins", name: "cleanChains" } },
      { f: "Hybrid tracks (audio and notes on one track)", s: "part", how: "A MIDI take lands on a track as a clip that keeps its notes: right-click it, Edit the notes, and the new sound replaces it in place, beside any audio clips on the same track. The notes are rendered to sound when you send them; a clip that has been split or trimmed no longer reopens, and there is no live-playing MIDI clip with a changeable instrument.", proof: { window: "midi" } },
      ...shared("automation", "synth", "pianoroll", "multitrack", "takes", "fx", "vst", "bounce", "tempomap"),
    ],
  },
  studiodragon: {
    name: "Studio Dragon", inspiration: "Studio One",
    rows: [
      { f: "One window", s: "yes", how: "The arrangement and the mixer sit together.", proof: { flag: "oneWindow" } },
      { f: "Drag and drop", s: "yes", how: "Drop sounds, effects, tones, loops and files onto a track; each has a button too.", proof: { flag: "browser" } },
      { f: "Arranger track", s: "yes", how: "Named sections you drag into a new order, the music going with them.", proof: { flag: "arranger" } },
      { f: "Chord track", s: "part", how: "The Songwriter makes a chord bed; it doesn't re-harmonise audio.", proof: { window: "song" } },
      { f: "Project page (mastering)", s: "part", how: "Album mastering is in Mix ConnectZ, one press from a bounce, not inside the DAW.", proof: { mod: "session", name: "lengthOf" } },
      { f: "Impact drum machine", s: "part", how: "The Drummer plays styles; no pad sampler.", proof: { window: "drummer" } },
      { f: "Scratch pads", s: "yes", how: "Save the arrangement as a named pad, try another, swap back; the sound is shared.", proof: { flag: "scratch" } },
      { f: "Melodyne (ARA)", s: "part", how: "The Pitch Editor edits one voice or melody line note by note on a pitch grid; no chords (polyphonic), no formant or timing editing, and no ARA hand-off from a host.", proof: { window: "pitched" } },
      { f: "Show page (live performance)", s: "part", how: "A big-button view of the song's sections: tap a cue to jump to it, see which one is playing and how long to the next. It moves the playhead only; no setlist of separate songs, no live hardware or video.", proof: { window: "show" } },
      ...shared("multitrack", "takes", "pianoroll", "synth", "fx", "automation", "sends", "vst", "keydetect", "bounce", "tempomap"),
    ],
  },
};

/** How many rows are built, in part and not yet. */
export function tally(rows) {
  const out = { yes: 0, part: 0, no: 0, total: rows.length };
  for (const r of rows) out[r.s] = (out[r.s] || 0) + 1;
  return out;
}

/** "Arsenal vs Pro Tools: 21 built, 7 in part, 6 not yet" — counts, never a percentage: the list is ours, so a % of it would read as a score. */
export function summary(app) {
  const c = COMPARE[app];
  if (!c) return "";
  const t = tally(c.rows);
  return `${c.name} vs ${c.inspiration}: ${t.yes} built, ${t.part} in part, ${t.no} not yet`;
}
