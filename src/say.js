// The pure half of VoiceZ: the house default, the ornament stripper and the `say()` ladder. It imports nothing that
// reads `import.meta.env`, so it runs under plain node and a test can hold the copy that goes through it. `voice.js`
// re-exports all of it and adds the server state.
import { ENERGY, MONEY, PROMPTZ, SPINAZ, XP } from "./resources.js";

// The house voice, and what a logged-out visitor gets: this is how Music
// ConnectZ talks unless somebody says otherwise.
export const DEFAULT_VOICE = { explicit: false, emoji: true, slang: true, explicit_allowed: false };

// Compared with variation selectors dropped, so 🏷️ matches 🏷.
const bare = (s) => String(s).replace(/️/g, "");
const UNITS = new Set([ENERGY, SPINAZ, PROMPTZ, MONEY, XP].map(bare));

/** Strip ornamental emoji, keep the resource units. */
export function stripOrnament(text) {
  return String(text ?? "")
    .replace(
      // One cluster: a pictograph plus any variation selectors, skin tones or
      // ZWJ-joined parts, so a multi-codepoint emoji goes as one thing rather
      // than leaving half of itself behind.
      /\p{Extended_Pictographic}(️|[\u{1F3FB}-\u{1F3FF}]|‍\p{Extended_Pictographic})*/gu,
      (m) => (UNITS.has(bare(m)) ? m : ""),
    )
    // Tidy the holes the removals leave: doubled spaces, a space before
    // punctuation, and a dangling separator at either end.
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\s+([.,!?;:])/g, "$1")
    .replace(/^[\s·—–-]+|[\s·—–-]+$/g, "")
    .trim();
}

/**
 * Pick the strongest variant this member allows, then apply the emoji switch.
 *
 * `plain` is required and is the floor — every phrase has to work with every
 * switch off, which also means a phrase can add a slang or explicit variant
 * later without anything else changing.
 */
export function say(variants, voice = DEFAULT_VOICE) {
  const v = { ...DEFAULT_VOICE, ...(voice || {}) };
  const picked =
    (v.explicit && variants.explicit) ||
    (v.slang && variants.slang) ||
    variants.plain ||
    "";
  return v.emoji ? picked : stripOrnament(picked);
}

