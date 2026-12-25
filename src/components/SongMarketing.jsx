// How to put this song in front of people: the plan the coach wrote from the same listen (apps/economy/songmarket.py).
// Every word is the server's. Nothing here posts anything: a caption is copied, or carried into PostZ as a draft, where
// the price is on the Post button.
import { IconImg } from "../IconImg.jsx";
import { goToSpot } from "../goto.js";
import { handOff } from "../handoff.js";
import { shellHas } from "../standalone.js";
import CopyButton from "./CopyButton.jsx";

const Label = ({ children }) => <p className="text-xs font-bold uppercase tracking-wide text-mcz-gold">{children}</p>;

export default function SongMarketing({ plan, trial = false, onCut = null }) {
  if (!plan?.pitch && !plan?.posts?.length) return null;
  const canPost = !trial && shellHas("postz");
  return (
    <section data-song-marketing className="space-y-4 rounded-2xl border border-mcz-gold/40 bg-gradient-to-b from-mcz-gold/10 to-transparent p-4 text-sm text-white/80">
      <header className="flex items-center gap-3">
        <IconImg icon="songz.png" className="h-12 w-12 shrink-0 rounded-xl object-cover" alt="" />
        <h3 className="text-lg font-bold text-white">Market this song 📣</h3>
      </header>
      {plan.first && (
        <div className="rounded-xl border border-mcz-ember/40 p-3"><Label>Do this first</Label><p>{plan.first}</p></div>
      )}
      {plan.pitch && (
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1"><Label>Your one-line pitch</Label><p className="text-base text-white">{plan.pitch}</p></div>
          <CopyButton text={plan.pitch} />
        </div>
      )}
      {plan.listeners && <div><Label>Who it&apos;s for</Label><p>{plan.listeners}</p></div>}
      {plan.clip && (
        <div><Label>The clip to post</Label>
          <p>🎬 Start at <b className="tabular-nums text-white">{plan.clip.start}</b>{plan.clip.why ? `. ${plan.clip.why}` : ""}</p>
          {onCut && !trial && (
            <button type="button" className="min-h-[2.75rem] text-mcz-cyan underline" onClick={() => onCut(plan.clip.start)}>Cut this clip ✂️ · free</button>
          )}</div>
      )}
      {plan.posts?.length > 0 && (
        <div className="space-y-2">
          <Label>Post ideas</Label>
          <ol className="space-y-2">
            {plan.posts.map((p, i) => (
              <li key={i} data-market-post className="space-y-2 rounded-xl border border-white/10 bg-black/30 p-3">
                <p><b className="text-white">{i + 1}.</b> {p.idea}</p>
                {p.caption && (
                  <div className="flex items-start gap-2 rounded-lg bg-white/5 p-2">
                    <p className="min-w-0 flex-1 break-words text-white">{p.caption}</p>
                    <CopyButton text={p.caption} />
                  </div>
                )}
                {canPost && p.caption && (
                  <button type="button" className="min-h-[2.75rem] text-mcz-cyan underline"
                          onClick={() => handOff("postz", "composer", { description: p.caption })}>
                    Draft it in PostZ · free to draft
                  </button>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}
      {!trial && shellHas("distributez") && (
        <button type="button" className="min-h-[2.75rem] text-mcz-cyan underline" onClick={() => goToSpot("distributez", "distributez-releases")}>
          Release it with DistributeZ
        </button>
      )}
      {plan.note && <p className="text-xs text-white/60">{plan.note}</p>}
    </section>
  );
}
