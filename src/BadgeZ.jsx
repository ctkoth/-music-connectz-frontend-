// BadgeZ — a title you wear and an effect you feel.
//
// Every badge here changes a number the member can point at. That's the rule
// the catalogue is held to on the server, and this screen's job is to make the
// effect as visible as the artwork: the medal is the reward people show off,
// the effect line is the reward that actually pays.
//
// Three things this screen is careful about:
//
//   * Artwork where it exists, the emoji where it doesn't. A badge with no art
//     yet must not fall back to a generic logo — the emoji still means the
//     right thing.
//   * The privacy switch is per badge and only the holder sees it, because an
//     achievement is also a disclosure. "Straight Shooter" tells the room about
//     your deal history; "Sexy" tells them something else entirely.
//   * The whole catalogue is shown, including what you haven't earned, so
//     nothing is a surprise and the locked ones read as goals.
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Eye, EyeOff, Loader2 } from "lucide-react";
import { api } from "./api.js";
import { asList } from "./shape.js";
import { IconImg } from "./IconImg.jsx";
// The medal is drawn in one place. This screen and every profile that wears a
// badge have to agree about what a badge looks like, or the same badge reads
// as two different things depending on where you meet it.
import { Medal, TypeWriteup } from "./BadgeWear.jsx";
import { goToSpot } from "./goto.js";
import { COLOR_CLASS, mineOf, personalityRows, sharedRule, typeLines, withoutPersonality } from "./personalityBadges.js";
import { usePersonalityAxes } from "./PersonalitieZ.jsx";

export default function BadgeZ({ username, onWear }) {
  const [data, setData] = useState(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => api(`/api/economy/badgez/${username ? `?username=${username}` : ""}`)
    .then(setData).catch(() => setData(null));
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [username]);

  // Tell the profile above what is being worn. Hiding a badge here has to take
  // it off the card in the same tick, or the switch and the thing it switches
  // disagree until a reload — which is exactly how somebody ends up believing
  // they hid something they didn't.
  useEffect(() => {
    if (!onWear || !data) return;
    const held = asList(data.badges);
    onWear({
      badges: held.filter((b) => b.visible !== false),
      title: data.title || "",
      hidden: held.filter((b) => b.visible === false).length,
    });
    /* eslint-disable-next-line */
  }, [data]);

  if (!data) return null;
  const flash = (m) => { setMsg(m); setTimeout(() => setMsg(""), 3000); };

  async function patch(body) {
    setBusy(true);
    try { setData(await api("/api/economy/badgez/", { method: "PATCH", body })); }
    catch (e) { flash(e.message || "Couldn't change that."); }
    finally { setBusy(false); }
  }

  const held = asList(data.badges);
  const heldKeys = new Set(held.map((b) => b.key));
  // The sixteen PersonalitieZ badges are one section, not fifteen identical rows below.
  const types = personalityRows(asList(data.catalogue));
  const locked = withoutPersonality(asList(data.catalogue)).filter((c) => !heldKeys.has(c.key));

  return (
    <div className="re-card space-y-3" data-tour="badgez">
      <div className="re-label flex items-center gap-2">
        <IconImg icon="badgez.png" alt="" className="h-5 w-5 rounded"
                 fallback={<span>🏅</span>} />
        BadgeZ
      </div>

      {msg && <p className="rounded-lg bg-white/5 px-3 py-2 text-xs text-mcz-gold">{msg}</p>}

      {held.length === 0 ? (
        <p className="text-[12px] text-white/55">
          None yet. Everything below is earned from what you actually do.
        </p>
      ) : (
        <ul className="space-y-2">
          {held.map((b) => (
            <li key={b.key} className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <Medal badge={b} />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-white/85">
                  {b.name}
                  {b.gifted && <span className="ml-2 text-[10px] text-white/50">gifted</span>}
                  {/* A badge that can lapse says so. Losing one you thought
                      was permanent is a worse surprise than knowing it tracks
                      a live number. */}
                  {b.temporary && (
                    <span className="ml-2 text-[10px] text-mcz-gold">while you hold it</span>
                  )}
                  {/* A declared badge is not earned by doing anything: it is what you said. */}
                  {b.declared && (
                    <span className="ml-2 text-[10px] text-mcz-gold">follows what you say</span>
                  )}
                </p>
                <p className="text-[11px] leading-relaxed text-white/60">{b.desc}</p>
                {/* How it was earned and what it does, labelled, on the page. */}
                {b.how && <p className="mt-1 text-[11px] text-white/55"><b className="text-white/70">Earned:</b> {b.how}</p>}
                <p className="mt-0.5 text-[11px] text-emerald-300"><b>Does:</b> {b.effect_note}</p>
              </div>
              {data.mine && (
                <button className="shrink-0 text-white/30 hover:text-white" disabled={busy}
                        title={b.visible ? "Shown on your profile — hide it"
                                         : "Hidden. You keep the effect either way."}
                        onClick={() => patch({ key: b.key, visible: !b.visible })}>
                  {b.visible ? <Eye size={14} /> : <EyeOff size={14} />}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {data.mine && asList(data.titles).length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[10px] uppercase tracking-widest text-white/50">Title you wear</p>
          <div className="flex flex-wrap gap-1.5">
            {asList(data.titles).map((t) => (
              <button key={t} disabled={busy}
                      className={`pill !text-[11px] ${data.title === t ? "!text-mcz-gold" : ""}`}
                      onClick={() => patch({ title: data.title === t ? "" : t })}>
                {data.title === t && <Check size={10} className="mr-1 inline" />}{t}
              </button>
            ))}
          </div>
          <p className="text-[10px] text-white/50">
            Only badges you hold and show can be worn. Hiding one takes its title
            down too.
          </p>
        </div>
      )}

      {data.mine && types.length > 0 && (
        <PersonalityBadges rows={types} heldKeys={heldKeys} />
      )}

      {data.mine && locked.length > 0 && (
        <div className="space-y-1.5 border-t border-white/[0.08] pt-3">
          <p className="text-[10px] uppercase tracking-widest text-white/50">
            Not yours yet
          </p>
          <ul className="space-y-1.5">
            {locked.map((c) => (
              <li key={c.key} className="flex items-start gap-2 text-[11px] opacity-60">
                <Medal badge={c} className="h-9 w-9" />
                <span className="min-w-0">
                  <span className="text-white/70">{c.name}</span>
                  {c.gifted && <span className="ml-1 text-[10px] text-white/50">gifted</span>}
                  {/* A penalty is listed so its rule is public, not as something to chase. */}
                  {c.penalty && <span className="ml-1 text-[10px] text-mcz-ember">penalty</span>}
                  {c.desc && <span className="block leading-relaxed text-white/60">{c.desc}</span>}
                  <span className="block leading-relaxed text-white/55"><b className="text-white/55">{c.penalty ? "Applies when:" : "Earned:"}</b> {c.how}</span>
                  <span className={`block ${c.penalty ? "text-mcz-ember/80" : "text-emerald-300/70"}`}><b>Does:</b> {c.effect_note}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// The sixteen declared types, once. The member's own is lit; the rest are the other fifteen things
// they could say. Nothing here is a goal to chase — neither side of an axis is better — so there is no
// "locked" styling, only "yours" and "not yours".
function PersonalityBadges({ rows, heldKeys }) {
  const navigate = useNavigate();
  const mine = mineOf(rows, heldKeys);
  const rule = sharedRule(rows);
  const axes = usePersonalityAxes();
  // Tap any type — yours or not — to read about it; tap it again to close. Reading is free and declares nothing.
  const [open, setOpen] = useState("");
  const sel = rows.find((r) => r.key === open) || null;
  const selLines = sel ? typeLines(axes, sel.personality) : [];
  return (
    <div className="space-y-2 border-t border-white/[0.08] pt-3" data-tour="badgez-personalities">
      <p className="text-[10px] uppercase tracking-widest text-white/50">
        PersonalitieZ — the type you say you are
      </p>
      <p className="text-[11px] leading-relaxed text-white/60">
        {mine ? <>You say you are <b className="text-white/85">{mine.personality}</b>. </> : null}
        {rule.how}
      </p>
      <p className="text-[11px] text-emerald-300/80"><b>Does:</b> {rule.does}</p>
      <ul className="grid grid-cols-4 gap-2">
        {rows.map((r) => {
          const yours = heldKeys.has(r.key);
          return (
            <li key={r.key} title={`${r.name} — ${r.art || ""}`.trim()}>
              <button type="button" aria-pressed={open === r.key} onClick={() => setOpen(open === r.key ? "" : r.key)}
                className={`w-full rounded-lg border bg-white/[0.03] p-1 ${COLOR_CLASS[r.color] || "border-white/10"} ${open === r.key ? "ring-2 ring-mcz-cyan" : yours ? "ring-2 ring-mcz-gold" : "opacity-70 hover:opacity-100"}`}>
                <Medal badge={r} className="aspect-square w-full" />
                <span className="mt-0.5 block truncate text-center text-[10px] text-white/70">{r.personality}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {sel && (
        <div className={`flex items-start gap-2 rounded-lg border bg-white/[0.04] p-2 ${COLOR_CLASS[sel.color] || "border-white/10"}`} data-tour="badgez-personality-selected" role="status">
          <Medal badge={sel} className="h-16 w-16 shrink-0" />
          <span className="min-w-0 text-[11px] leading-relaxed text-white/70">
            <b className="text-sm text-white/90">{sel.personality}</b>{heldKeys.has(sel.key) && <span className="ml-1 text-mcz-gold">· yours</span>}
            {selLines.map((l) => (
              <span key={l.code} className="block"><b className="text-mcz-cyan">{l.code}</b> {l.label}{l.blurb ? <> — {l.blurb}</> : null}</span>
            ))}
            <TypeWriteup code={sel.personality} />
            <span className="mt-1 block text-white/45">A type is something you say, not a score. Neither side is better.</span>
          </span>
        </div>
      )}
      {/* Each type, with its badge: what its four letters say, straight from the server's axes. A declaration,
          never a score; neither side of any axis is better. Renders nothing until the axes arrive. */}
      {axes.length > 0 && (
        <ul className="space-y-2" data-tour="badgez-personality-descriptions">
          {rows.map((r) => {
            const lines = typeLines(axes, r.personality);
            if (!lines.length) return null;
            const yours = heldKeys.has(r.key);
            return (
              <li key={r.key} className={`flex items-start gap-2 rounded-lg border bg-white/[0.03] p-2 ${COLOR_CLASS[r.color] || "border-white/10"} ${yours ? "ring-2 ring-mcz-gold" : ""}`}>
                <Medal badge={r} className="h-16 w-16 shrink-0" />
                <span className="min-w-0 text-[11px] leading-relaxed text-white/70">
                  <b className="text-sm text-white/90">{r.personality}</b>{yours && <span className="ml-1 text-mcz-gold">· yours</span>}
                  {lines.map((l) => (
                    <span key={l.code} className="block"><b className="text-mcz-cyan">{l.code}</b> {l.label}{l.blurb ? <> — {l.blurb}</> : null}</span>
                  ))}
                  <TypeWriteup code={r.personality} />
                </span>
              </li>
            );
          })}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="neon-btn-primary !w-auto px-4 py-2 text-xs" onClick={() => navigate("/test")}>
          {mine ? "Retake the test" : "Find your type"}
        </button>
        <span className="text-[11px] text-white/55">Free · pays nothing · you choose what to keep</span>
      </div>
      <button type="button" className="re-link text-[11px]" onClick={() => goToSpot("profilez", "personalitiez")}>
        {mine ? "Change what you say in ProfileZ" : "Say your four letters in ProfileZ"}
      </button>
    </div>
  );
}
