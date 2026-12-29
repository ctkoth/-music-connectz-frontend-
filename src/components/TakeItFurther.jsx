// "Take it further": what a coach result can be carried on to, beyond the share and the post. Today that is the writer
// (Sentence ConnectZ, written from this take's own facts). The doors are the server's (`exports` on the result); this
// file only draws the ones this shell can open, and states each price on its button before the press (CLAUDE.md, the
// cost/gain rule). The note under each door says what the press does and what a failed run costs.
import { useState } from "react";
import { PenLine, Send, UserX } from "lucide-react";
import { openDoor } from "../doors.js";
import { shellHas } from "../standalone.js";
import { PROMPTZ } from "../resources.js";
import { Price } from "./Price.jsx";
import { api } from "../api.js";
import { confirmText, notMineBody, notMineUrl } from "../notMine.js";
import { TakeSkills } from "./SkillTagger.jsx";
import PostTake from "./PostTake.jsx";
import PostRead from "./PostRead.jsx";
import { readDoorUsable } from "../readPost.js";

export default function TakeItFurther({ doors, appKey }) {
  const [posting, setPosting] = useState(false);
  // "Not me": null until pressed, then the server's answer — left out, or put back.
  const [mine, setMine] = useState(true);
  const [mineMsg, setMineMsg] = useState("");
  async function flip(door, to) {
    if (!to && !window.confirm(confirmText(door))) return;
    setMineMsg("");
    try { const r = await api(notMineUrl(appKey, door.id), { method: "POST", body: notMineBody(to) }); setMine(to); setMineMsg(r.detail || ""); }
    catch (e) { setMineMsg(e.message || "That didn't work."); }
  }
  const open = (Array.isArray(doors) ? doors : []).filter((d) => d?.tab && shellHas(d.tab) && (d.kind === "post_read" ? readDoorUsable(d, appKey) : ((d.kind !== "post_take" && d.kind !== "not_mine") || (d.id && appKey))));
  if (!open.length) return null;
  const take = open.find((d) => d.kind === "not_mine" && Array.isArray(d.skills_used));
  return (
    <section className="space-y-2 rounded-xl border border-mcz-cyan/25 bg-mcz-cyan/[0.04] p-3" aria-label="Take it further" data-take-further>
      <p className="text-[11px] font-semibold uppercase tracking-widest text-mcz-cyan/80">Take it further</p>
      {take && mine && <TakeSkills id={take.id} value={take.skills_used} />}
      {open.map((d) => d.kind === "post_read" ? (
        // A read of SOMEBODY ELSE'S track (a reference listen, a Radar read, a linked video): nothing of the member's was
        // recorded, so the post is built from the server's signed snapshot of the read and previewed before it is made.
        <div key={d.key} className="space-y-1.5" data-door="post_read">
          <button type="button" onClick={() => setPosting((v) => !v)} aria-expanded={posting}
                  className="neon-btn inline-flex !w-auto flex-wrap items-center gap-2 px-3 py-1.5 text-xs">
            <Send size={14} aria-hidden="true" /> {d.label} <span className="font-semibold text-emerald-300">· free</span>
          </button>
          {d.note && <p className="text-[11px] leading-relaxed text-white/55">{d.note}</p>}
          {posting && <PostRead appKey={appKey} token={d.token} onClose={() => setPosting(false)} />}
        </div>
      ) : d.kind === "post_take" ? (
        // The history row's own door, here on the fresh result: the member ticks the score, the feedback and (when it was
        // kept) the recording, and the server builds the post from what it stored. Free; the note says whether it plays.
        <div key={d.key} className="space-y-1.5" data-door="post_take">
          <button type="button" onClick={() => setPosting((v) => !v)} aria-expanded={posting}
                  className="neon-btn inline-flex !w-auto flex-wrap items-center gap-2 px-3 py-1.5 text-xs">
            <Send size={14} aria-hidden="true" /> {d.label} <span className="font-semibold text-emerald-300">· free</span>
          </button>
          {d.note && <p className="text-[11px] leading-relaxed text-white/55">{d.note}</p>}
          {posting && d.id && appKey && <PostTake appKey={appKey} take={{ id: d.id }} onClose={() => setPosting(false)} />}
        </div>
      ) : d.kind === "not_mine" ? (
        // A declaration about THIS take, the fresh-result twin of the history row's door. The sentence under it is the server's.
        <div key={d.key} className="space-y-1.5" data-door="not_mine">
          {mine ? (
            <button type="button" onClick={() => flip(d, false)}
                    className="neon-btn-ghost inline-flex !w-auto flex-wrap items-center gap-2 px-3 py-1.5 text-xs">
              <UserX size={14} aria-hidden="true" /> {d.label} <span className="font-semibold text-emerald-300">· free</span>
            </button>
          ) : (
            <button type="button" onClick={() => flip(d, true)}
                    className="neon-btn-ghost inline-flex !w-auto flex-wrap items-center gap-2 px-3 py-1.5 text-xs">
              It's mine — count it again <span className="font-semibold text-emerald-300">· free</span>
            </button>
          )}
          {mineMsg && <p className="text-[11px] text-white/75" role="status">{mineMsg}</p>}
          {mine && d.note && <p className="text-[11px] leading-relaxed text-white/55">{d.note}</p>}
        </div>
      ) : (
        <div key={d.key} className="space-y-1.5">
          <button type="button" onClick={() => openDoor(d)}
                  className="neon-btn-ghost inline-flex !w-auto flex-wrap items-center gap-2 px-3 py-1.5 text-xs">
            <PenLine size={14} aria-hidden="true" /> {d.label}
            {d.cost && <Price amount={d.cost.amount} emoji={PROMPTZ} freeToday={!!d.cost.free_today} className="font-semibold" />}
          </button>
          {d.note && <p className="text-[11px] leading-relaxed text-white/55">{d.note}</p>}
        </div>
      ))}
    </section>
  );
}
