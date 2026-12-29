// Corey's art for single skills (public/skill-art/<skill key>.jpg, 384px). Every picture spells its skill's name, so where it is drawn
// big the name is not written beside it. A skill not listed keeps its emoji and name: add the file, then the key here.
// Where two personas use one key for different skills, the picture is "<persona>.<key>" (Freestyle: a dancer's and an artist's; Drama and Comedy: a mime's masks, not the film genres).
import { skillLabel, skillsFor } from "./personaSkills.js";

export const DRAWN_SKILLS = new Set([
  "alternative_rap", "boom_bap", "chopper", "cloud_rap", "club_rap", "conscious_rap", "crunk", "pop_rap", "trap",
  "beatmatching", "harmonic_mixing", "scratching", "beat_juggling", "crate_digging", "crowd_reading", "live_remixes", "deejay_hosting",
  "hip_hop", "ballet", "contemporary", "latin", "street_jazz", "popping", "locking", "dancer.freestyle", "tap",
  "instagram_reels", "youtube_shorts", "tiktok", "selfies",
  "monologues", "improv", "stage_acting", "screen_acting", "emotional_range",
  "drama", "comedy", "action", "thriller", "scifi", "fantasy", "horror", "romance", "indie",
  "frontend", "backend", "audio_dsp", "apis", "devops",
  "python", "javascript", "java", "csharp", "cpp", "go", "swift",
  "filming", "cinematography", "camera_operation", "lighting", "audio_capture", "editing", "motion_graphics", "storyboarding", "music_video",
  "social_optimization", "drone",
  "premiere", "resolve", "finalcut", "vegas", "filmora", "aftereffects", "obs",
  "photoshop", "illustrator", "indesign", "figma", "canva", "affinity", "coreldraw", "sketch", "blender", "after_effects_design",
  "graphic_design", "composition", "color_theory", "typography", "brand_identity", "ui_ux", "visual_storytelling", "asset_production", "icon_design",
  "bars", "hooks", "toplines", "storytelling", "concept_development", "punch_ins",
  "acoustic_guitar", "electric_guitar", "bass_guitar", "ukulele", "banjo", "mandolin", "violin", "viola", "cello", "double_bass", "harp",
  "digital_piano", "synthesizer", "harpsichord", "drums_snare", "drums_bass", "drums_bongo", "cymbals", "fan_building",
  "mixing", "mastering", "eq", "compression", "reverb_fx", "vocal_tuning", "stem_prep",
  "beat_making", "sampling", "sound_design", "arrangement", "synthesis", "drum_programming",
  "ableton", "audition", "bitwig", "cakewalk", "cubase", "flstudio", "garageband", "logic", "luna", "mixcraft", "studioone", "protools", "reason", "reaper", "waveform",
  "vocals", "indieartist.freestyle", "stage_presence", "touring", "self_release", "cover_art", "playlist_pitching",
  "choreography", "video_dance", "live_performance", "backup_dancer", "soloist", "teaching",
  "lipsync", "selfie", "dance", "mime.drama", "mime.comedy", "pantomime", "character_movement",
  "drill", "emo_rap", "g_funk", "gangsta_rap", "hardcore_hip_hop", "jazz_rap", "mumble_rap", "old_school", "snap",
  "bass", "baritone", "tenor", "countertenor", "contralto", "alto", "mezzo_soprano", "soprano", "songwriting",
]);
/** A skill is stored under its key ("trap") or its label ("Trap 🏚️"); either finds the picture, or null. */
export function skillArt(personaKey, stored) {
  const all = skillsFor(personaKey);
  const label = skillLabel(personaKey, stored);
  const key = Object.keys(all).find((k) => all[k] === label);
  const file = [`${personaKey}.${key}`, key].find((f) => DRAWN_SKILLS.has(f));
  return file ? `/skill-art/${file}.jpg` : null;
}
