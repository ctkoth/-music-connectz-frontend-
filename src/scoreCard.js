// How a take's RankZ badge is dressed, keyed by the server's tier key (apps/economy/scorecard.py, which takes its
// thresholds from thoroughz.TIERS). The rung a number has earned is the server's; this only says how it looks,
// and the art is the same badge art ThoroughMark draws, so a Legendary on a take and a Legendary on a routine
// are the same badge. Pure, so it runs under plain node (scoreCard.test.mjs).

export const TIER_KEYS = ["acceptable", "alright", "thorough", "decent", "legendary", "supreme", "perfect"];

/** The art for these rungs is a square neon SIGN (frame, name, the number), not a round medal, so a badge that names it
 *  draws as a rounded square, whole. Read off TIER_KEYS: a new rung cannot forget to be listed (Alright was, once, and its
 *  frame's corners and its title were clipped by a circle). */
export const SIGN_ART = new RegExp(`^badge_(${TIER_KEYS.join("|")})\\.png$`);

export const TIER_CLASS = {
  acceptable: "border-violet-300/40 bg-gradient-to-r from-violet-300/20 to-purple-400/20 text-violet-100",
  alright: "border-cyan-300/40 bg-gradient-to-r from-cyan-300/20 to-sky-400/20 text-cyan-100",
  thorough: "border-emerald-300/40 bg-gradient-to-r from-emerald-300/20 to-cyan-300/20 text-emerald-100",
  decent: "border-slate-200/40 bg-gradient-to-r from-slate-200/20 to-slate-400/20 text-slate-100",
  legendary: "border-amber-300/50 bg-gradient-to-r from-yellow-300/25 to-amber-500/25 text-yellow-100 shadow-[0_0_12px_rgba(250,204,21,0.3)]",
  supreme: "border-rose-300/50 bg-gradient-to-r from-amber-300/25 to-rose-400/25 text-amber-100 shadow-[0_0_14px_rgba(251,191,36,0.3)]",
  perfect: "border-fuchsia-300/60 bg-gradient-to-r from-cyan-400/25 via-fuchsia-400/25 to-amber-300/25 text-white shadow-[0_0_18px_rgba(232,121,249,0.35)]",
};

export const NO_TIER_CLASS = "border-white/15 bg-white/5 text-white/60";

/** The chip's look for a tier, or the plain one when the number has earned no rung yet. */
export const tierClass = (key) => TIER_CLASS[key] || NO_TIER_CLASS;

/** The art for a tier: the full badge, or its numeral crop for a line of text. */
export const tierArt = (key, mark = false) => `/icons/badge_${key}${mark ? "_mark" : ""}.jpg`;

// Where each rung of the RankZ ladder stands for one number: the rung it earned, the ones below it that it has
// passed, the next one to earn, and the ones still above it. The ladder and its thresholds are the server's, in the
// order it sent them; this only sorts the rungs into these four states.
export const RUNG_STATES = ["earned", "passed", "next", "locked"];

export function rungStates(ladder = [], earnedKey = null, nextKey = null) {
  const earnedAt = ladder.findIndex((r) => r.key === earnedKey);
  return ladder.map((r, i) => ({
    ...r,
    state: r.key === earnedKey ? "earned" : i < earnedAt ? "passed" : r.key === nextKey ? "next" : "locked",
  }));
}

// How each state is drawn: the earned rung lit, the passed ones full, the next one outlined, the rest dimmed.
export const RUNG_CLASS = {
  earned: "scale-110 opacity-100 rounded-xl ring-2 ring-white/70 drop-shadow-[0_0_10px_rgba(232,121,249,0.6)]",
  passed: "opacity-90",
  next: "opacity-70 outline outline-1 outline-dashed outline-offset-2 outline-white/50 rounded-full",
  locked: "opacity-35 grayscale",
};
