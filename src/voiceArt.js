// The four platform voices' art: Corey (ENTJ), Lilith (INFJ), Leemy (ESTJ) and Polly (INFP), drawn as neon portraits.
// One map, so the pickers, VoiceZ and CharacterZ cannot disagree about whose face is whose. The key is the server's
// preset key; a voice with no art here (Standard, a member's own) simply has none, never a borrowed one.
export const VOICE_ART = {
  corey: "/icons/voice_corey.jpg",
  lilith: "/icons/voice_lilith.jpg",
  leemy: "/icons/voice_leemy.jpg",
  polly: "/icons/voice_polly.jpg",
};

/** The art for a server choice ("preset:lilith") or a bare key ("lilith"), or "" when there is none. */
export function voiceArt(choiceOrKey) {
  const key = String(choiceOrKey || "").replace(/^preset:/, "");
  return VOICE_ART[key] || "";
}
