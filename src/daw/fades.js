// The shape of a fade. A straight line in amplitude is right for a fade to silence, but two DIFFERENT sounds crossfaded on
// straight lines dip about 3 dB at the middle (each is at half amplitude, and unrelated sounds add in power, not amplitude).
// The equal-power curve — a quarter sine going in, a quarter cosine going out — keeps the sum of their power constant, which
// is what Pro Tools uses for a crossfade between two different takes. Pure, so the engine and the tests use the same thing.

/** Gain (0..1) at `x` (0..1) of the way through a fade IN; a fade OUT at `x` of the way to its end is the same shape at 1 - progress. */
export const fadeShape = (x, curve = "linear") => {
  const v = Math.max(0, Math.min(1, x));
  return curve === "power" ? Math.sin((v * Math.PI) / 2) : v;
};

/** How many straight segments a curved fade is scheduled as on the audio clock (smooth to the ear, cheap on the graph). */
export const FADE_STEPS = 12;
