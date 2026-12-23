// /s/<token> — a shared score card. Somebody posted their score; this is
// where their followers land. It shows exactly what the coach said (the
// server's record, never a number from a URL) and offers the same thing free,
// with the sharer's handle carried as the referral code.
import SocialBar from "../components/SocialBar.jsx";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { api } from "../api.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { usePageTitle } from "../pageTitle.js";
import { RatingRow } from "../components/Rating.jsx";
import { RadarLegend } from "../components/Radar.jsx";
import { TierBadge, TierLadder } from "../components/ScoreCard.jsx";
import { IconImg } from "../IconImg.jsx";
import { ratingText, ratingTone } from "../rating.js";
import { FeelzTips, MixTips } from "../components/FeelTips.jsx";
import { LOGO } from "../logo.js";
import { SPINAZ } from "../resources.js";
import { channel } from "../track.js";

export default function ScoreCard() {
  const { token } = useParams();
  const { user } = useAuth();
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const [join, setJoin] = useState(null);   // referral amounts, the server's
  // `?src=` is on THIS address (a share goes out tagged with the channel it left on) and is gone by the time somebody
  // reaches the trial or the register screen, so it is read and kept now, on the first page of the visit.
  useEffect(() => { channel(); }, []);
  useEffect(() => {
    api("/api/economy/tiers/", { auth: false }).then((t) => setJoin(t?.join || null)).catch(() => {});
    api(`/api/economy/scores/${encodeURIComponent(token)}/`, { auth: false })
      .then(setD).catch(() => setErr("That score card isn't here any more."));
  }, [token]);
  const shown = d ? (d.shown || d.score) : "";
  usePageTitle(d ? (d.progress ? `${d.progress.label} ${d.progress.was} → ${d.progress.now} on ${d.label}` : `${shown}/10 on ${d.label}`) : "Score card", d?.verdict || "");

  const ref = d?.username ? `?ref=${encodeURIComponent(d.username)}` : "";
  // A signed-in member is not a visitor: the dare opens THEIR coach, on their tier's
  // daily takes, rather than the no-account door (one free take per browser). The
  // tab slug is App.jsx's slugFor — the coach key without its trailing z.
  const member = !!user;
  const dare = d && !d.progress ? `beat=${encodeURIComponent(token)}` : "";
  const to = !d ? "/try"
    : member ? `/${d.app_key.endsWith("z") ? d.app_key.slice(0, -1) : d.app_key}${dare ? `?${dare}` : ""}`
    : `/try/${d.app_key}${ref}${dare ? `${ref ? "&" : "?"}${dare}` : ""}`;
  const free = member ? "uses one of today's coach takes" : "free, no account";
  return (
    <div className="mx-auto min-h-screen max-w-2xl px-4 py-8">
      <header className="mb-6 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <img src={LOGO} alt="Music ConnectZ" className="h-9 w-9 rounded-xl shadow-neon" />
          <span className="font-display text-lg font-extrabold tracking-tight">Music ConnectZ</span>
        </Link>
        <Link to="/login" className="text-sm text-white/60 hover:text-white">Sign in</Link>
      </header>

      {err && <p role="alert" className="text-mcz-ember">{err} <Link to="/try" className="re-link">Get your own take scored</Link></p>}
      {!d && !err && <p className="flex items-center gap-2 text-white/50"><Loader2 className="animate-spin" size={16} /> Loading…</p>}

      {d && (
        <div className="space-y-5">
          {/* The square: the same card a feed shows, with the breakdown and the rank drawn on it. An older server sends only the wide one. */}
          <img src={d.image_square || d.image} alt={d.progress ? `${d.progress.label} ${d.progress.was} to ${d.progress.now} on ${d.label}` : `${shown}/10 on ${d.label}${d.card?.tier ? `, ${d.card.tier.name}` : ""}`}
               className="mx-auto w-full max-w-md rounded-2xl shadow-neon" />
          {/* The picture's numbers as text: what a screen reader, a search engine and a slow connection get. Every figure
              is the one the picture draws, from the stored score, and a part the coach did not score is absent, never 0. */}
          {d.card && !d.progress && !d.recap && (
            <div className="mx-auto max-w-md space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4" data-public-breakdown>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <TierBadge tier={d.card.tier} />
                {d.card.next
                  ? <p className="text-[12px] text-white/65">Next: <b className="text-white/85">{d.card.next.emoji} {d.card.next.name}</b> at {d.card.next.at}{d.card.next.gap != null && <> — {d.card.next.gap} to go</>}</p>
                  : d.card.tier && <p className="text-[12px] text-white/65">Top of the ladder.</p>}
              </div>
              <TierLadder ladder={d.card.ladder} earned={d.card.tier?.key} next={d.card.next?.key} compact />
              <RadarLegend parts={d.card.parts} />
              {d.card.feedback && <p className="text-[13px] font-semibold leading-snug text-white/90">{d.card.feedback}</p>}
              {d.card.drill?.title && (
                <p className="text-[12px] leading-relaxed text-white/70">
                  <span className="font-semibold text-mcz-cyan">Suggested drill · </span>{d.card.drill.title}
                  {d.card.drill.minutes > 0 && <> · {d.card.drill.minutes} min</>}{d.card.drill.builds && <> · builds {d.card.drill.builds}</>}
                </p>
              )}
            </div>
          )}
          {d.song_parts?.length > 0 && (
            <div className="mx-auto max-w-md rounded-2xl border border-fuchsia-400/30 bg-fuchsia-400/[0.05] p-4" data-public-lineup>
              <p className="mb-3 text-center text-[13px] font-bold text-white/90">Everybody on this song, scored by their own coach</p>
              <ul className="flex flex-wrap justify-center gap-3">
                {d.song_parts.map((p, i) => (
                  <li key={i} className="flex w-[4.75rem] flex-col items-center gap-0.5 text-center">
                    <IconImg icon={p.icon} alt={p.label} className="h-14 w-14 rounded-full object-cover" />
                    <b className={`font-display text-lg tabular-nums ${ratingTone(p.exact)}`}>{ratingText(p.exact)}</b>
                    <span className="text-[11px] leading-tight text-white/75">{p.job}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="neon-frame space-y-2 p-5 text-center">
            <p className="text-sm text-white/60">
              {d.challenge && <span className="mr-1 rounded-full bg-mcz-gold/15 px-2 py-0.5 text-[10px] font-semibold text-mcz-gold">🏁 {d.challenge} challenge</span>}
              {d.username ? <>@{d.username}'s</> : "A"} {d.recap ? `${d.label} month` : d.progress ? `${d.label} glow-up` : `${d.label} take`}{d.genre ? ` · ${d.genre}` : ""}, {d.progress ? "measured" : "scored"} by the AI coach
            </p>
            {d.verdict && <p className="text-white/85">“{d.verdict}”</p>}
            {/* The performance itself, when its maker chose to let it play here. */}
            {d.audio && (d.audio_kind === "video"
              ? <video src={d.audio} controls playsInline preload="metadata" className="mx-auto w-full max-h-72 rounded-lg" />
              : <audio src={d.audio} controls preload="metadata" className="mx-auto w-full" />)}
            {/* Members can like, rate and comment on somebody's take, from its card. */}
            {member && <div className="pt-2 text-left"><SocialBar item={`score:${token}`} canRate={d.username !== user?.username} compact /></div>}
            {/* Credit to the person, and the reason behind the robot: who made it (as
                THEY declared), what the AI scored it, and the two reasons it gave — the
                same sentences the performer got. */}
            <p className="text-[12px] font-semibold text-white/80">
              {d.human && d.username
                ? `Human-made — declared by @${d.username}. The AI coach scored it.`
                : "Scored by the AI coach."}
            </p>
            {d.listeners?.count > 0 && (
              <p className="text-[12px] text-emerald-300">
                Real listeners rated it {d.listeners.median}/10 ({d.listeners.count} {d.listeners.count === 1 ? "person" : "people"}) — the AI's {shown} is the coach's read, theirs is the room's.
              </p>
            )}
            {d.why?.length > 0 && (
              <div className="space-y-1 text-left text-[12px]">
                <p className="text-center text-[11px] uppercase tracking-widest text-white/55">Why the coach said that</p>
                {d.why.map((w) => (
                  <p key={w.kind} className="text-white/70">
                    <b className={w.kind === "strengths" ? "text-emerald-300" : "text-mcz-ember"}>
                      {w.kind === "strengths" ? "Worked:" : "To fix:"}
                    </b> {w.text}
                  </p>
                ))}
              </div>
            )}
            {d.extras?.length > 0 && (
              <div className="space-y-2 text-left">
                {d.extras.map((x) => (
                  <RatingRow key={x.key} value={x.value} label={x.label} size="sm"
                    detail={[x.detail,
                      x.counted === true ? "Counts in the score above." : x.counted === false ? "Beside the score, not inside it." : ""].filter(Boolean).join(" ")} />
                ))}
                {d.extras.map((x) => x.key === "feelz" && <FeelzTips key="ft" tips={x.tips} cause={x.cause?.label} />)}
              </div>
            )}
            <div className="text-left"><MixTips tips={d.mix_tips} /></div>
            <p className="text-[11px] text-white/55">The score and words are the coach's own — not editable by anyone.</p>
          </div>
          <div className="space-y-2 text-center">
            <Link to={to} className="neon-btn-primary mx-auto !w-auto px-8 py-4 text-base">
              {d.progress ? `📈 Start your own climb — ${free}`
                : Number(shown) >= 5 ? `🎤 Beat ${d.username ? `@${d.username}'s ` : "this "}${shown} — ${free}`
                : `🎤 Get your take scored — ${free}`}
            </Link>
            <p className="text-[12px] text-white/60">
              Upload a clip or record one.{" "}
              {member ? `Same coach (${d.label}), so the two scores are comparable. How many takes you get a day is your tier's.`
                : d.username && join?.joinee_spinaz
                ? <>Join after through @{d.username}'s link: <span className="text-emerald-300">+{join.joinee_spinaz} {SPINAZ}</span> for you, <span className="text-emerald-300">+{join.referrer_spinaz} {SPINAZ}</span> for them.</>
                : "Join after to keep it."}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
