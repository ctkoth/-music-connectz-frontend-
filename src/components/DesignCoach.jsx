// DesignZ's own coach: pick a design, see it, tap once, and the score comes up where you are looking. Every number, label and the price
// come from /api/economy/designcoach/. The picture is made smaller here before it is sent, and it is not kept.
import ReportAI from "./ReportAI.jsx";
import { useEffect, useRef, useState } from "react";
import { Loader2, Upload } from "lucide-react";
import { api } from "../api.js";
import { handOff } from "../handoff.js";
import { goToSpot } from "../goto.js";
import { PROMPTZ, ENERGY } from "../resources.js";
import { labelForSkill, splitLabel } from "../personaSkills.js";
import { skillArt } from "../skillArt.js";
import { playSound } from "../sound.js";
import HeardSkill from "./HeardSkill.jsx";
import { RatingRing, RatingRow } from "./Rating.jsx";

const EDGE = 1600;      // big enough to read small lettering, small enough to send from a phone

async function readDesign(file) {
  const img = await new Promise((ok, no) => {
    const url = URL.createObjectURL(file), i = new Image();
    i.onload = () => { ok(i); URL.revokeObjectURL(url); };
    i.onerror = () => { no(new Error("That picture didn't open. Try a PNG or JPG.")); URL.revokeObjectURL(url); };
    i.src = url;
  });
  const k = Math.min(1, EDGE / Math.max(img.naturalWidth, img.naturalHeight, 1)), c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
  const g = c.getContext("2d");
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);      // a see-through logo is judged on white, not on black
  g.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.92);
}

export default function DesignCoach({ ask }) {
  // `ask` is { skill }: DesignZ takes the hand-off (one is taken once) and passes on the skill PersonaZ asked about.
  const [info, setInfo] = useState(null);
  const [skill, setSkill] = useState("");       // the skill they tapped "Rate it" on, by the name on their profile
  const [pic, setPic] = useState(null);         // { src, name }
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const input = useRef(null), out = useRef(null);
  const load = () => api("/api/economy/designcoach/").then(setInfo).catch(() => setInfo(null));
  useEffect(() => { load(); }, []);
  useEffect(() => { if (ask?.skill) { setSkill(ask.skill); setRes(null); } }, [ask]);
  useEffect(() => { if (res) out.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, [res]);
  if (!info) return null;
  const p = info.price || {}, last = (info.history || [])[0];
  const pick = async (e) => {
    const f = e.target.files?.[0]; e.target.value = "";
    if (!f) return;
    setErr(""); setRes(null);
    try { setPic({ src: await readDesign(f), name: f.name.replace(/\.[^.]+$/, "") }); playSound("upload_image"); } catch (x) { setPic(null); setErr(x.message); }
  };
  const run = async () => {
    setErr(""); setBusy(true);
    try {
      setRes(await api("/api/economy/designcoach/", { method: "POST", body: { image: pic.src, title: pic.name, ...(skill ? { skills_used: [skill] } : {}) }, timeoutMs: 120_000 }));
      load();
    } catch (x) { setErr(x.message || "Couldn't score it. Nothing was charged."); } finally { setBusy(false); }
  };
  const art = skill && skillArt("designer", skill), label = skill ? splitLabel(labelForSkill(skill) || skill).name : "";
  return (
    <section className="space-y-3 rounded-2xl border border-fuchsia-400/50 bg-fuchsia-500/[0.07] p-3" data-tour="design-coach" aria-label="Design coach">
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={pick} />
      {skill && !res && (
        <p className="flex items-center gap-2 text-sm font-bold text-white">
          {art && <img src={art} alt="" className="h-14 w-14 rounded-lg" />} Rating your {label}
          <button type="button" className="ml-auto min-h-[40px] px-2 text-white/60" aria-label={`Stop rating ${label}`} onClick={() => setSkill("")}>✕</button>
        </p>
      )}
      {!pic && (
        <button type="button" disabled={!info.configured} onClick={() => input.current?.click()}
          className="flex min-h-[8.5rem] w-full flex-col items-center justify-center gap-2 rounded-2xl border border-fuchsia-400/60 bg-fuchsia-500/15 px-3 py-4 text-white transition active:scale-[0.98] disabled:opacity-50">
          <Upload size={34} />
          <span className="text-lg font-extrabold">Get my design rated</span>
          <span className="text-xs text-white/65">{info.configured ? "Pick a picture of it. The price shows before you send it." : "The coach isn't switched on yet."}</span>
        </button>
      )}
      {pic && (
        <div className="flex flex-col items-center gap-3">
          <img src={pic.src} alt="Your design" className="max-h-72 max-w-full rounded-xl object-contain" />
          <div className="flex w-full flex-wrap items-center justify-center gap-2">
            {!res && (
              <button type="button" className="neon-btn-primary !w-auto px-6" disabled={busy || !info.configured || p.can_run === false} onClick={run}>
                {busy && <Loader2 size={16} className="animate-spin" />} {busy ? "The coach is looking…" : "Rate it"}
              </button>
            )}
            {!busy && <button type="button" className="re-btn !w-auto px-4" onClick={() => input.current?.click()}>{res ? "Rate another" : "Change picture"}</button>}
          </div>
          {!res && (
            <p className="text-center text-xs text-white/65">
              {p.free_today ? <b className="text-emerald-300">Free today · uses 1 daily {PROMPTZ}</b> : <b className="text-mcz-ember">−{p.cost_cents} {PROMPTZ}</b>}
              {p.energy ? <b className="text-mcz-ember"> −{p.energy} {ENERGY}</b> : null} · Not charged if it can't be read.
              {p.can_run === false && <span className="block text-mcz-gold">Not enough {PROMPTZ} for this one yet.</span>}
            </p>
          )}
        </div>
      )}
      {err && <p role="alert" className="text-sm text-mcz-ember">{err}</p>}
      {res && (
        <div ref={out} className="scroll-mt-28 space-y-3" role="status">
          <div className="flex flex-col items-center gap-2 text-center">
            <RatingRing value={res.overall} size={148} label="Your design" />
            {res.verdict && <p className="text-sm text-white/85">{res.verdict}</p>}
          </div>
          <HeardSkill saw mine skill={res.skill_seen} />
          {res.skills_used?.length > 0 && <p className="text-center text-sm font-bold text-emerald-300">✓ Counts for {res.skills_used.map((s) => splitLabel(labelForSkill(s) || s).name).join(", ")} on your PersonaZ</p>}
          <div className="grid gap-2 sm:grid-cols-2">
            {Object.entries(res.scores || {}).filter(([, d]) => d.score != null).map(([k, d]) => (
              <RatingRow key={k} value={d.score} label={d.label} size="sm" detail={<>{d.why}{d.how && <span className="block text-emerald-300">Try: {d.how}</span>}</>} />
            ))}
          </div>
          {res.next && <p className="rounded-xl border border-mcz-gold/40 bg-mcz-gold/[0.07] p-3 text-sm text-white"><b className="text-mcz-gold">Next move:</b> {res.next}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" className="re-btn !w-auto px-4" onClick={() => goToSpot("imagez", "")}>Fix it in ImageZ</button>
            <button type="button" className="re-btn !w-auto px-4" onClick={() => handOff("postz", "composer", {})}>Post it</button>
          </div>
          <ReportAI app="designz" id={res.id} said={[res.verdict, res.scores, res.next]} />
        </div>
      )}
      <p className="text-[11px] text-white/55">{info.caveat}{last && !res ? ` Last one: ${last.overall}/10.` : ""}</p>
    </section>
  );
}
