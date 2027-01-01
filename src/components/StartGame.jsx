import { useEffect, useRef, useState } from "react";
import { api } from "../api.js";
import PersonalitieZ from "../PersonalitieZ.jsx";
import { PERSONAS } from "../personaVoice.js";
import { roster } from "../personaRoster.js";
import { personaList } from "../personaShape.js";
import { mergeSkills, periodsOf } from "../personaSkills.js";
import { personaSkillRows, skillsStepDone } from "../onboardSkills.js";
import { goToSpot } from "../goto.js";
import { postBody } from "../postFeed.js";
import { playSound } from "../sound.js";
import { CN_ZODIAC_EMOJI, ZODIAC_EMOJI } from "../zodiacEmoji.js";
import AppIcon from "./AppIcon.jsx";
import PersonaCard from "./PersonaCard.jsx";
import SetupSwitches from "./SetupSwitches.jsx";
import SkillBoard from "./SkillBoard.jsx";
import { forgetMySkills } from "./SkillTagger.jsx";

/** The setup steps, played right here in this order. */
export const IN_PLACE = ["settings", "birthday", "profile", "type", "skills", "post"];

const HEAD = {
  settings: ["settingz", "Set it up your way", "Tap to change. It's instant."],
  birthday: ["zodiacz", "Get your ZodiacZ", "When is your birthday? You must be 13 or older."],
  profile: ["personaz", "Pick your PersonaZ", "Tap everything you do."],
  type: ["personalitiez", "Find your PersonalitieZ", "Four taps."],
  skills: ["skillz", "Add your SkillZ", "Tap what you've learned."],
  post: ["postz", "Drop your first PostZ", "Say what you're working on. It's free, and everybody can see it."],
};
const asList = (personas) => personaList(personas).map((x) => ({ ...x, skills: mergeSkills(x.key, x.skills) }));

// One step at a time, the result on screen at once, then one Next button. A step already done never jumps ahead by itself:
// somebody picking a second PersonaZ would have the screen pulled away. `step` and `onNext` belong to OnboardZ.
export default function StartGame({ step, number, total, me, setMe, personality, setPersonality, onNext, onSkip, posted, onPosted, push }) {
  const [bday, setBday] = useState(me.birthday || "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [who, setWho] = useState("");
  const [title, setTitle] = useState("");
  useEffect(() => { setMsg(""); }, [step]);   // "Saved" belongs to the step it was said on
  const queue = useRef(Promise.resolve());
  const list = asList(me.personas);
  const [icon, heading, line] = HEAD[step];

  // Saves go out in the order tapped. When one is refused the server's own copy comes back on screen, so nothing looks kept that wasn't.
  const send = (work) => {
    setMsg("Saving…");
    queue.current = queue.current.then(work).then(() => setMsg("Saved ✓")).catch(async (e) => {
      setMsg(e.message || "Not saved. Try again.");
      const [m, p] = await Promise.all([api("/api/auth/me/").catch(() => null), api("/api/economy/profile/").catch(() => null)]);
      if (m) setMe(m);
      if (p) setPersonality(p.personality || "");
    });
  };
  const savePersonas = (next) => {
    setMe((m) => ({ ...m, personas: next }));
    send(async () => { await api("/api/auth/me/", { method: "PATCH", body: { personas: next } }); forgetMySkills(); });
  };
  const tapPersona = (key, label) => {
    const had = list.find((p) => p.key === key);
    if (!had) { playSound("saved"); return savePersonas([...list, { key, name: label, skills: [] }]); }
    const n = had.skills.length;
    if (n && !window.confirm(`Remove ${label}? Its ${n} skill${n === 1 ? "" : "s"} and their dates go too.`)) return undefined;
    return savePersonas(list.filter((p) => p.key !== key));
  };
  const setSkills = (key, fn) => savePersonas(list.map((p) => (p.key === key ? { ...p, skills: fn(p.skills) } : p)));
  const dropSkill = (key, name) => {
    const s = list.find((p) => p.key === key)?.skills.find((x) => x.name === name);
    if (s && (periodsOf(s).length || s.rate_cents) && !window.confirm("Remove this skill? Its dates and price go too.")) return;
    setSkills(key, (all) => all.filter((x) => x.name !== name));
  };
  const pickType = (code) => {
    setPersonality(code);
    send(() => api("/api/economy/profile/", { method: "POST", body: { personality: code } }));
  };
  async function saveBirthday() {
    setBusy(true); setMsg("");
    try { setMe(await api("/api/auth/me/", { method: "PATCH", body: { birthday: bday } })); playSound("saved"); }
    catch (e) { setMsg(e.message || "Not saved. Try again."); }
    setBusy(false);
  }

  // Words only, for everybody to see. Anything with a file or a setting goes through PostZ's own composer.
  async function sendPost() {
    setBusy(true); setMsg("");
    try { await api("/api/economy/postz/", { method: "POST", body: postBody({ title, description: "", genre: "", visibility: "public" }, []) }); playSound("post"); setMsg(""); onPosted(); }
    catch (e) { setMsg(e.message || "Couldn't post. Try again."); }
    setBusy(false);
  }

  const rows = personaSkillRows(list);
  const skills = rows.reduce((n, r) => n + r.count, 0);
  const done = step === "settings" ? true : step === "post" ? !!posted : step === "birthday" ? !!me.birthday : step === "profile" ? list.length > 0
    : step === "type" ? /^[A-Z]{4}$/.test(personality || "") : skillsStepDone(list);
  const won = !done ? "" : step === "profile" ? `${list.length} picked` : step === "skills" ? `${skills} added` : "";
  const { yours, rest } = roster(PERSONAS, list, {});
  const cards = Object.fromEntries([...yours, ...rest].map((c) => [c.row[0], c.card]));
  const open = list.find((p) => p.key === who) || list.find((p) => !p.skills.length) || list[0];

  return (
    <section data-tour="start-game" aria-label={heading} className="neon-frame scroll-mt-28 space-y-4 p-4">
      <header className="flex items-center gap-3">
        <AppIcon app={icon} className="h-16 w-16" />
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-mcz-cyan">Step {number} of {total}</p>
          <h3 className="text-lg font-extrabold text-white">{heading}</h3>
          <p className="text-sm text-white/70">{line}</p>
        </div>
      </header>

      {step === "settings" && <SetupSwitches push={push} />}

      {step === "post" && (posted ? <p role="status" className="py-4 text-center text-2xl font-extrabold text-mcz-gold motion-safe:animate-[mczpop_0.45s_ease-out]">🎉 It's live!</p> : (
        <div className="space-y-3">
          <input className="neon-input min-h-[3rem] w-full text-base" value={title} maxLength={120} aria-label="Your post" placeholder="e.g. Working on my first song"
            onChange={(e) => setTitle(e.target.value)} />
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="neon-btn-primary min-h-[3rem] !w-auto px-6" disabled={!title.trim() || busy} onClick={sendPost}>{busy ? "…" : "Post it"}</button>
            <button type="button" className="re-link min-h-[44px] text-sm" onClick={() => goToSpot("postz", "composer")}>Add a track, video or picture →</button>
          </div>
        </div>
      ))}

      {step === "birthday" && (me.birthday ? (
        <div className="text-center motion-safe:animate-[mczpop_0.45s_ease-out]">
          <style>{"@keyframes mczpop{0%{transform:scale(.3) rotate(-12deg);opacity:0}70%{transform:scale(1.08) rotate(2deg);opacity:1}100%{transform:none}}"}</style>
          <p className="text-6xl" aria-hidden="true">{ZODIAC_EMOJI[me.zodiac] || "✨"} {me.zodiac_cn ? CN_ZODIAC_EMOJI[me.zodiac_cn.animal] || me.zodiac_cn.emoji : ""}</p>
          <p className="mt-2 text-xl font-extrabold text-mcz-gold">{[me.zodiac, me.zodiac_cn?.animal].filter(Boolean).join(" · ")}</p>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <input type="date" aria-label="Your birthday" value={bday} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setBday(e.target.value)}
            className="neon-input min-h-[3rem] min-w-0 flex-1 text-base" />
          <button type="button" className="neon-btn-primary min-h-[3rem] !w-auto px-5" disabled={!bday || busy} onClick={saveBirthday}>{busy ? "…" : "Show my sign"}</button>
        </div>
      ))}

      {step === "profile" && (
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
          {PERSONAS.map((row) => (
            <PersonaCard key={row[0]} row={row} card={cards[row[0]] ? { ...cards[row[0]], todo: "", picked: true } : null} open={!!cards[row[0]]} onClick={() => tapPersona(row[0], row[1])} />
          ))}
        </div>
      )}

      {step === "type" && <PersonalitieZ mine value={personality} onChange={pickType} />}

      {step === "skills" && (open ? (
        <div className="space-y-3">
          {list.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Your PersonaZ">
              {rows.map((r) => (
                <button key={r.key} type="button" role="tab" aria-selected={r.key === open.key} onClick={() => setWho(r.key)}
                  className={`min-h-[44px] shrink-0 rounded-full border px-4 text-sm font-bold ${r.key === open.key ? "border-mcz-cyan bg-mcz-cyan/15 text-white" : "border-white/15 text-white/70"}`}>
                  {r.label}{r.count ? ` ✓${r.count}` : ""}
                </button>
              ))}
            </div>
          )}
          <SkillBoard key={open.key} quick others={list} personaKey={open.key} label={open.name} skills={open.skills}
            onAdd={(k) => { setWho(open.key); setSkills(open.key, (all) => [...all, { name: k }]); }} onRemove={(name) => { setWho(open.key); dropSkill(open.key, name); }} />
        </div>
      ) : <p className="text-sm text-white/75">Pick a PersonaZ first, then its skills show up here.</p>)}

      {!done && <button type="button" className="ml-auto block min-h-[44px] rounded-full border border-white/30 px-5 text-sm font-bold text-white/90" onClick={onSkip}>Skip this step</button>}

      {/* Clear of the two bars fixed to the bottom of a phone, and the one on a desktop. */}
      <div className="sticky bottom-[152px] z-10 sm:bottom-24 flex min-h-[3rem] flex-wrap items-center justify-end gap-3">
        {msg && <span role="status" className={`rounded-full bg-black px-3 py-1 text-sm ${/Sav/.test(msg) ? "text-emerald-300" : "text-mcz-ember"}`}>{msg}</span>}
        {done && <button type="button" className="neon-btn-primary min-h-[3rem] !w-auto !bg-[#14071a] px-6 text-base font-extrabold" onClick={onNext}>{won ? `${won} · ` : ""}Next →</button>}
      </div>
    </section>
  );
}
