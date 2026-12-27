// The comments under a post: reading, answering, voting, changing your own and taking it back. What a comment costs and
// what a vote pays are the server's, and both are beside the control before it is pressed.
import { useEffect, useState } from "react";
import { Lock, Send, ThumbsDown, ThumbsUp } from "lucide-react";
import { api } from "../api.js";
import { celebrate } from "../celebrate.js";
import { canEditComment, editWindowLeft } from "../editing.js";
import { loadLimits } from "../limits.js";
import MemberName from "../MemberName.jsx";
import MentionText from "../MentionParser.jsx";
import { editedLabel } from "../ownerTools.js";
import { P } from "../phrases.js";
import { agoText, threads } from "../postFeed.js";
import { promoHeldLine, promoPaidLine } from "../promoz.js";
import { ENERGY } from "../resources.js";
import { playSound } from "../sound.js";
import { useSay } from "../voice.js";
import OwnerCommentFix from "./OwnerCommentFix.jsx";
import { Gain } from "./Price.jsx";
import TierUpgradePrompt from "./TierUpgradePrompt.jsx";

const SHOW = 4;      // comments on a card before "Show all": a feed is not one post's comments

export default function PostComments({ item, post, social, setSocial, reload, now, commentLeft, charLimit, user, isOwner, onFlash, onTag }) {
  const talk = useSay();
  const [draft, setDraft] = useState("");
  const [answer, setAnswer] = useState(null);          // the comment being answered
  const [edit, setEdit] = useState(null);              // { id, draft }
  const [editWindow, setEditWindow] = useState(null);  // the server's, for this member's plan
  const [all, setAll] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { loadLimits().then((d) => setEditWindow(d?.edit_unlock_sec ?? null)).catch(() => {}); }, []);

  const rows = threads(social?.comments);
  const total = social?.comments_total ?? (social?.comments || []).length;
  const shown = all ? rows : rows.slice(0, SHOW);
  const send = (body) => api("/api/economy/social/comment/", { method: "POST", body: { item, ...body } });

  async function vote(c, value) {
    try {
      const next = await api("/api/economy/social/react/", { method: "POST", body: { item, comment_id: c.id, value } });
      setSocial(next);
      if (next?.voted?.energy) onFlash(`+${next.voted.energy} ${ENERGY} for voting`);
      else if (next?.voted?.capped) onFlash(`That's today's voting ${ENERGY} — the vote still counts.`);
    } catch (e) { onFlash(e.message || "That vote didn't go through."); }
  }

  async function post_() {
    const body = draft.trim();
    if (!body || busy) return;
    setBusy(true);
    try {
      const r = await send({ body, ...(answer ? { reply_to: answer.id } : {}) });
      setSocial(r);
      playSound("comment");
      setDraft(""); setAnswer(null); if (answer) setAll(true);
      // What a promoted post ACTUALLY paid, as the server reported it. A held one is not a payout yet, so no celebration.
      const paid = promoPaidLine(r?.promo_paid);
      const said = paid || promoHeldLine(r?.promo_held, r?.promo_hold_minutes) || (typeof r?.promo_why === "string" ? r.promo_why : "");
      onFlash(talk(P.postz_commented) + (said ? ` ${said}` : ""));
      if (paid) celebrate("spinaz", r.promo_paid, { label: "for the comment" });
    } catch (e) { onFlash(e.message || "Couldn't comment."); reload(); }
    setBusy(false);
  }

  async function saveEdit() {
    const body = edit.draft.trim();
    if (!body) return onFlash("A comment can't be empty. Nothing was saved.");
    try { setSocial(await send({ body, comment_id: edit.id })); setEdit(null); onFlash("Comment saved."); }
    catch (e) {
      const late = /edit_window_passed/.test(e.message || "");
      onFlash(late ? "That comment can't be changed any more. You can still delete it." : e.message || "Couldn't save that comment.");
      if (late) { setEdit(null); reload(); }
    }
  }

  async function remove(c) {
    if (!window.confirm("Delete your comment? Answers under it stay. If it cost ⚡, that isn't given back.")) return;
    try { setSocial(await send({ comment_id: c.id, delete: true })); onFlash("Comment deleted."); }
    catch (e) { onFlash(e.message || "Couldn't delete that."); }
  }

  const one = (c, under) => {
    const left = canEditComment(c, user?.username) ? editWindowLeft(c.at, editWindow, now) : 0;
    return (
      <div key={c.id} className={`rounded-lg bg-white/[0.04] px-3 py-2 text-sm ${under ? "ml-4 border-l-2 border-white/10 sm:ml-6" : ""}`}>
        {edit?.id === c.id ? (
          <div className="space-y-2">
            <textarea rows={2} aria-label="Edit your comment" className="neon-input" maxLength={charLimit ?? undefined}
                      value={edit.draft} onChange={(e) => setEdit({ ...edit, draft: e.target.value })} />
            <div className="flex items-center gap-2 text-xs">
              <button className="re-btn !w-auto px-3 text-xs" onClick={saveEdit}>Save changes</button>
              <button className="pill text-xs" onClick={() => setEdit(null)}>Cancel</button>
              <span className="text-emerald-300/80">Free</span>
            </div>
          </div>
        ) : (
          <div className="break-words">
            {c.user === "Anonymous" ? <span className="font-semibold">Anonymous</span> : <MemberName username={c.user} bare />}
            {c.superfan && <span className="ml-1 text-[11px]" title={`One of @${post.author}'s SuperfanZ, counted from plays, ratings, comments and shares`}>🫶</span>}{" "}
            <span className="whitespace-pre-wrap text-white/85" data-ugc="true"><MentionText text={c.body} onHashtag={onTag} /></span>
            <span className="ml-1 text-[11px] text-white/50">{agoText((now - Date.parse(c.at)) / 1000, now)}{c.edited_at ? ` · ${editedLabel(c)}` : ""}</span>
          </div>
        )}
        {/* Up and down both pay the voter the same: paying more for an upvote would be the app buying its own praise. */}
        <div className="mt-1 flex flex-wrap items-center gap-x-1 gap-y-0.5 text-xs">
          {[[1, ThumbsUp, c.up, "emerald-300", "Up"], [-1, ThumbsDown, c.down, "mcz-ember", "Down"]].map(([v, Icon, n, , word]) => (
            <button key={v} onClick={() => vote(c, c.my_vote === v ? 0 : v)} aria-label={`${word} ${n ?? 0}`} aria-pressed={c.my_vote === v}
                    className={`flex items-center gap-1 rounded px-2 py-1.5 ${c.my_vote === v ? (v > 0 ? "bg-emerald-400/15 text-emerald-300" : "bg-mcz-ember/15 text-mcz-ember") : "text-white/60 hover:bg-white/10"}`}>
              <Icon size={12} /> {n ?? 0}
            </button>
          ))}
          {commentLeft === 0 && <button className="rounded px-2 py-1.5 text-white/60 hover:text-white" onClick={() => setAnswer(c)}>Reply</button>}
          {c.karma_energy > 0 && <span className="text-emerald-300">earned +{c.karma_energy} {ENERGY}</span>}
          {left > 0 && edit?.id !== c.id && <button className="rounded px-2 py-1.5 text-white/60 hover:text-mcz-cyan" onClick={() => setEdit({ id: c.id, draft: c.body })}>Edit · {left < 60 ? `${left}s` : left < 3600 ? `${Math.floor(left / 60)}m` : `${Math.floor(left / 3600)}h`} left</button>}
          {c.mine && <button className="rounded px-2 py-1.5 text-white/60 hover:text-mcz-ember" onClick={() => remove(c)}>Delete</button>}
          {isOwner && !c.mine && <OwnerCommentFix id={c.id} body={c.body} onDone={reload} />}
        </div>
      </div>
    );
  };

  return (
    <div className="mt-3 space-y-2 border-t border-white/[0.06] pt-3">
      <div className="re-label">Comments · {total}</div>
      {rows.length > 0 && <p className="text-xs text-white/60">Voting on someone else's comment pays <Gain amount={1} emoji={ENERGY} />, up or down, once a comment, up to a daily cap.</p>}
      {shown.map((c) => <div key={c.id} className="space-y-1.5">{one(c)}{c.answers.map((a) => one(a, true))}</div>)}
      {rows.length > shown.length && <button className="re-link py-1.5 text-sm" onClick={() => setAll(true)}>Show {rows.length - shown.length} more</button>}
      {all && total > (social?.comments || []).length && <p className="text-xs text-white/60">These are the newest {social.comments.length}.</p>}
      {commentLeft === 0 ? (
        <div className="space-y-1.5">
          {answer && (
            <p className="flex items-center gap-2 text-xs text-white/70">
              <span className="min-w-0 truncate">Answering {answer.user === "Anonymous" ? "the author" : `@${answer.user}`}: {answer.body}</span>
              <button className="re-link shrink-0 py-1" onClick={() => setAnswer(null)}>Cancel</button>
            </p>
          )}
          <div className="flex items-end gap-2">
            <textarea className="neon-input" rows={1} aria-label="Write a comment" placeholder={answer ? "Write your answer" : "What did you like about it?"}
                      maxLength={charLimit ?? undefined} value={draft} onChange={(e) => setDraft(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); post_(); } }} />
            <button aria-label="Send" className="re-btn !w-auto px-3" disabled={busy || !draft.trim()} onClick={post_}><Send size={14} /></button>
          </div>
          {social?.comment_cost_energy != null && (
            <p className="text-xs">
              {social.comment_cost_energy > 0
                ? <><span className="text-mcz-ember">−{social.comment_cost_energy} {ENERGY}</span> <span className="text-white/60">a comment: your free ones today are used. Not posted means not charged.</span></>
                : <span className="text-emerald-300/80">{post.mine ? "Free on your own post." : `Free · ${social.comment_free_left} of ${social.comment_free_per_day} free comments left today`}</span>}
              <span className="text-white/60"> Put @ before a name to tell them.</span>
            </p>
          )}
          {charLimit && draft.length > charLimit * 0.9 && (
            <TierUpgradePrompt limit="char" current={draft.length} userTier={user?.tier}
                               onUpgrade={() => window.dispatchEvent(new CustomEvent("mcz-goto-tab", { detail: "membershipz" }))} />
          )}
        </div>
      ) : (
        <div className="re-label flex items-center gap-1.5 !text-white/60"><Lock size={12} /> <span>Comments open in <span className="text-mcz-ember">{commentLeft}s</span></span></div>
      )}
    </div>
  );
}
