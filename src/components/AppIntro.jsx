import { useState } from "react";
import { Info, X } from "lucide-react";
import { aboutInVoice, plainSource, rewriteFits } from "../appAboutVoice.js";
import { useVoice } from "../voice.js";
import { PROMPTZ } from "../resources.js";
import { voiceArt } from "../voiceArt.js";
import { useGuideVoice } from "../guideVoice.js";
import { APP_BOOKS } from "../appBooks.js";
import { openBooks } from "../openBooks.js";
import { playHas } from "../playApp.js";

// The card at the top of an app that says what it is. Read from `appAbout.js` and nothing else, and it decides nothing:
// it never gates an app, never charges, and a missing description simply draws nothing. It is one quiet line, with the cost on it,
// until the member opens it: a wall of words above every app is not a game.
export default function AppIntro({ tab, label, onOpen, labelOf }) {
  const voice = useVoice();
  const { guide, options, pick, rewrites, price, voiceName, write } = useGuideVoice();
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const own = String(guide).startsWith("custom:");
  const about = aboutInVoice(tab, voice, guide, rewrites[tab]);
  const [forced, setForced] = useState(null);   // the tab the member opened it on
  if (!about) return null;
  const close = () => setForced(null);
  const books = APP_BOOKS[tab] && playHas("bookz") && (
    <button type="button" data-app-books={tab} onClick={() => openBooks(APP_BOOKS[tab])} aria-label={`Books for ${label || "this app"}`}
            className="min-h-[2rem] shrink-0 text-[11px] font-semibold text-mcz-cyan hover:underline">📚 Books →</button>
  );
  if (forced !== tab) {
    return (
      <div className="mb-2 flex items-center justify-between gap-3">
        <button type="button" onClick={() => setForced(tab)} data-app-intro-toggle
                className="flex min-h-[2rem] min-w-0 items-center gap-1 text-left text-[11px] text-white/55 hover:text-white">
          <Info size={12} className="shrink-0" /> <span>What is {label || "this"}? · Cost: {about.cost}</span>
        </button>
        {books}
      </div>
    );
  }
  return (
    <section data-app-intro={tab} aria-label={`What ${label || "this app"} is`}
             className="mb-3 space-y-1.5 rounded-xl border border-mcz-cyan/25 bg-mcz-cyan/[0.04] p-3 text-[12px] leading-relaxed text-white/75">
      <div className="flex items-start gap-2">
        <p className="min-w-0 flex-1"><b className="text-white">What it is · </b>{about.does}</p>
        <button type="button" onClick={close} aria-label="Got it, hide this" className="shrink-0 rounded p-1 text-white/50 hover:bg-white/10 hover:text-white">
          <X size={14} />
        </button>
      </div>
      <p><b className="text-white">You get · </b>{about.gets}</p>
      <p><b className="text-white">Cost · </b>{about.cost}</p>
      {about.note && <p className="text-mcz-gold">{about.note}</p>}
      {options.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Read this in" data-app-intro-voice>
          <span className="text-white/50">Read it in:</span>
          {options.map((o) => (
            <button key={o.choice} type="button" aria-pressed={o.choice === (own ? guide : `preset:${guide}`)} title={o.result}
                    onClick={() => { setErr(""); pick(o.choice).catch((e) => setErr(e.message || "Couldn't save that.")); }}
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${o.choice === (own ? guide : `preset:${guide}`)
                      ? "border-mcz-cyan bg-mcz-cyan/15 text-white" : "border-white/15 text-white/70 hover:border-white/40"}`}>
              {voiceArt(o.choice) && <img src={voiceArt(o.choice)} alt="" loading="lazy" className="mr-1 inline-block h-4 w-4 rounded-full object-cover align-[-3px]" />}
              {o.label}
            </button>
          ))}
          <span className="text-[10px] text-white/50">The platform's voices are free. The cost line never changes.</span>
        </div>
      )}
      {own && !rewriteFits(tab, rewrites[tab]) && (
        <div className="flex flex-wrap items-center gap-2" data-app-intro-write>
          <button type="button" disabled={busy || price?.configured === false}
                  onClick={async () => { setErr(""); setBusy(true); try { await write(tab, plainSource(tab)); } catch (e) { setErr(e.message || "Couldn't write that."); } setBusy(false); }}
                  className="rounded-full border border-mcz-cyan px-3 py-0.5 text-[11px] font-semibold text-white hover:bg-mcz-cyan/15 disabled:opacity-50">
            {busy ? "Writing…" : `Write this card in ${voiceName || "your voice"}`}
          </button>
          {price && (price.free_today
            ? <span className="text-[11px] text-emerald-300">Free today <span className="text-white/60">(uses one of your free PromptZ)</span></span>
            : <span className="text-[11px] text-mcz-ember">−{price.cost_cents} {PROMPTZ}</span>)}
          <span className="text-[10px] text-white/50">
            {price?.configured === false
              ? "Writing in your own voice isn't switched on yet, so this card stays standard. Nothing is charged."
              : "Written once and kept. Not charged if it fails or would change what the card says."}
          </span>
        </div>
      )}
      {err && <p role="alert" className="text-mcz-ember">{err}</p>}
      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
        <span className="text-white/50">Next:</span>
        {about.next.filter((k) => labelOf(k)).map((k) => (
          <button key={k} type="button" onClick={() => onOpen(k)}
                  className="rounded-full border border-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-white/80 hover:border-white/40">
            {labelOf(k) || k}
          </button>
        ))}
        {books}
        <button type="button" onClick={close} className="ml-auto text-[11px] text-white/50 underline hover:text-white">Got it</button>
      </div>
    </section>
  );
}
