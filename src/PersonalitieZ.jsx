// PersonalitieZ — four declared axes, set here, filtered everywhere.
//
// The axes, their labels and which letter sits in which slot all come from
// `GET /api/economy/personalityz/`. Nothing about them is typed into a screen,
// for the reason CLAUDE.md gives about tier numbers: a list stated in three
// places reads three ways within a year, and this list is read by the profile
// toggles, by every member search filter, and by VybeZ.
//
// **It is a declaration, never a score.** Neither side of an axis is better,
// nothing here moves a rating or a skill level, and an axis a member has not
// answered stays unanswered rather than defaulting to a side — which is why
// every control below has three states and not two.
import { useEffect, useState } from "react";
import { IconImg } from "./IconImg.jsx";
import { api } from "./api.js";
import { writeupFor } from "./personalityWriteups.js";
import LetterNext from "./components/LetterNext.jsx";

/** The four axes, or [] until they arrive. A failed fetch renders nothing —
 *  an empty axis row reads as a broken feature; absent, it reads as one that
 *  isn't switched on, which is what a 500 there actually means. */
export function usePersonalityAxes() {
  const [axes, setAxes] = useState([]);
  useEffect(() => {
    let on = true;
    api("/api/economy/personalityz/", { auth: false })
      .then((d) => on && Array.isArray(d?.axes) && setAxes(d.axes))
      .catch(() => {});
    return () => { on = false; };
  }, []);
  return axes;
}

/** {axis_key: letter} → the 4-slot code the server stores. Order comes from
 *  the server's own list, so the slot order lives in exactly one place. */
export function codeFrom(axes, picked) {
  const code = axes.map((a) => picked[a.key] || "-").join("");
  return /^-*$/.test(code) ? "" : code;
}

/** The stored code back as {axis_key: letter}, skipping what wasn't said. */
export function axesFrom(axes, code) {
  const out = {};
  axes.forEach((a, i) => {
    const letter = (code || "")[i];
    if (letter && letter !== "-") out[a.key] = letter;
  });
  return out;
}

/** One axis as a three-state control: left, right, or neither.
 *
 * Pressing the side you are already on clears it. That is the whole reason
 * this isn't a two-way switch: "hasn't said" has to be reachable, and a
 * member who taps the wrong one and cannot get back to blank has been given a
 * personality by the interface. */
function Axis({ axis, value, onChange, size = "md" }) {
  const pad = size === "sm" ? "px-2.5 py-1 text-[11px]" : "px-4 py-2 text-sm";
  return (
    <div>
      <p className={`mb-1 ${size === "sm" ? "text-[10px]" : "text-[11px]"} text-white/55`}>
        {axis.question}
      </p>
      <div className="flex gap-2">
        {["left", "right"].map((side) => {
          const s = axis[side];
          const on = value === s.code;
          return (
            <button key={s.code} type="button"
              onClick={() => onChange(on ? "" : s.code)}
              title={s.blurb}
              className={`min-w-0 flex-1 rounded-full border transition ${pad} ${
                on ? "border-mcz-cyan/70 bg-mcz-cyan/10 text-white shadow-neon"
                   : "border-white/10 bg-black/30 text-white/60 hover:bg-white/5"}`}>
              <span className="mr-1.5 font-bold">{s.code}</span>{s.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** The profile control: one question at a time, one tap each, and the type on screen as soon as the last one lands.
 *
 * `value` is the stored code ("INFP", "IN--", ""); `onChange` gets the code back, so the caller stores exactly what
 * the server stores. Tapping the side already picked clears it, and Skip leaves a question blank. `status` is the
 * caller's word on whether that tap was saved. `mine` is the member's own profile: only there does the result offer an app to open,
 * since a character's or a voice's letters say nothing about what the member would like. */
export default function PersonalitieZ({ value, onChange, axes: given, status, mine = false }) {
  const fetched = usePersonalityAxes();
  const axes = given?.length ? given : fetched;
  // null = wherever the first blank is; a number = the question the member is on; axes.length = the result.
  const [at, setAt] = useState(null);
  if (!axes.length) return null;
  const picked = axesFrom(axes, value);
  const blank = axes.findIndex((a) => !picked[a.key]);
  const i = at ?? (blank < 0 ? axes.length : blank);
  const axis = axes[i];
  const code = axes.map((a) => picked[a.key] || "?").join("");
  const complete = !code.includes("?");
  const writeup = complete ? writeupFor(code) : null;

  function pick(letter) {
    const next = { ...picked };
    if (next[axis.key] === letter) {
      delete next[axis.key];
      setAt(i);
    } else {
      next[axis.key] = letter;
      const todo = axes.findIndex((a, n) => n > i && !next[a.key]);
      const any = axes.findIndex((a) => !next[a.key]);
      setAt(todo >= 0 ? todo : any >= 0 ? any : axes.length);
    }
    onChange(codeFrom(axes, next));
  }

  return (
    <div data-tour="personalitiez" className="neon-frame mx-auto w-full max-w-xl space-y-3 p-4">
      <style>{"@keyframes mczpop{0%{transform:scale(.3) rotate(-12deg);opacity:0}70%{transform:scale(1.08) rotate(2deg);opacity:1}100%{transform:none}}"}</style>
      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-white/60">
        <IconImg icon="personalitiez.png" alt="" className="h-6 w-6 rounded object-cover" fallback={<span>🧭</span>} /> PersonalitieZ
        <span role="status" className="ml-auto normal-case tracking-normal">{status}</span>
      </p>

      <div className="flex justify-center gap-2">
        {axes.map((a, n) => (
          <button key={a.key} type="button" onClick={() => setAt(n)} aria-label={a.question} aria-current={n === i}
            className={`h-10 w-10 rounded-full border text-base font-extrabold transition ${
              n === i ? "border-mcz-cyan text-white shadow-neon"
                : picked[a.key] ? "border-mcz-cyan/50 bg-mcz-cyan/10 text-white" : "border-white/15 text-white/40"}`}>
            {picked[a.key] || "?"}
          </button>
        ))}
      </div>

      {axis ? (
        <>
          <p className="text-center text-[11px] uppercase tracking-widest text-mcz-cyan">
            Round {i + 1} of {axes.length}{complete ? "" : " · finish to unlock your badge"}
          </p>
          <p className="text-center text-base font-semibold text-white">{axis.question}</p>
          <div className="grid grid-cols-2 gap-3">
            {[axis.left, axis.right].map((s) => (
              <button key={s.code} type="button" onClick={() => pick(s.code)} aria-pressed={picked[axis.key] === s.code}
                className={`flex min-h-[8rem] min-w-0 [@media(max-height:500px)]:min-h-[5rem] flex-col items-center justify-center rounded-2xl border p-3 text-center transition active:scale-95 ${
                  picked[axis.key] === s.code ? "border-mcz-cyan bg-mcz-cyan/15 shadow-neon"
                    : "border-white/15 bg-black/30 hover:bg-white/5"}`}>
                <span className="text-4xl font-extrabold text-white">{s.code}</span>
                <span className="mt-1 text-sm font-semibold text-white">{s.label}</span>
                {s.blurb && <span className="mt-1 text-[11px] leading-snug text-white/55">{s.blurb}</span>}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between text-[11px] text-white/55">
            <span>No wrong answers. People can find you by it.</span>
            <button type="button" className="re-link min-h-[2.25rem] px-2" onClick={() => setAt(i + 1)}>Skip this question</button>
          </div>
        </>
      ) : (
        <div className="space-y-2 text-center" data-tour="personality-result">
          {complete && <p className="text-sm font-bold uppercase tracking-widest text-mcz-gold">🏆 Badge unlocked</p>}
          {complete && (
            <IconImg link={false} icon={`badge_personality_${code.toLowerCase()}.png`} alt=""
              className="mx-auto h-40 w-40 rounded-2xl object-contain shadow-neon motion-safe:animate-[mczpop_0.45s_ease-out]" fallback={null} />
          )}
          <p className="text-3xl font-extrabold tracking-widest text-white">{code}</p>
          <p className="text-sm text-white/70">
            {axes.map((a) => [a.left, a.right].find((s) => s.code === picked[a.key])?.label).filter(Boolean).join(" · ") || "Nothing picked yet"}
          </p>
          {writeup && <p className="text-sm text-white">{writeup.about}</p>}
          {writeup && <p className="text-xs text-white/60">✨ {writeup.shines}</p>}
          {mine && complete && <LetterNext code={code} />}
          <p className="text-[11px] text-white/55">Tap a letter above to change it.</p>
        </div>
      )}
    </div>
  );
}

/** The search control: the same four axes as a filter.
 *
 * `value` is {axis_key: letter}; `onChange` gets the same. It returns the
 * querystring fragment too, so a caller never builds `?ie=I&tf=F` by hand.
 */
export function PersonalityFilter({ value = {}, onChange, note }) {
  const axes = usePersonalityAxes();
  if (!axes.length) return null;
  const on = Object.keys(value).length;
  return (
    <div className="space-y-2">
      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-white/60">
        <IconImg icon="personalitiez.png" alt="" className="h-6 w-6 rounded object-cover" fallback={<span>🧭</span>} /> PersonalitieZ {on ? `· ${on} axis${on === 1 ? "" : "es"} on` : ""}
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {axes.map((a) => (
          <Axis key={a.key} size="sm" axis={a} value={value[a.key] || ""}
                onChange={(letter) => onChange(letter
                  ? { ...value, [a.key]: letter }
                  : Object.fromEntries(Object.entries(value).filter(([k]) => k !== a.key)))} />
        ))}
      </div>
      {/* The server's line, not ours. An empty result has two completely
          different causes — nobody matches, or nobody has said — and letting
          somebody conclude the first from the second is the emptiest kind of
          wrong on a field this new. */}
      {note && <p className="text-[11px] text-white/55">{note}</p>}
    </div>
  );
}

/** {axis_key: letter} → "ie=I&tf=F". One place builds it. */
export function personalityQuery(value = {}) {
  return Object.entries(value).map(([k, v]) => `${k}=${v}`).join("&");
}
