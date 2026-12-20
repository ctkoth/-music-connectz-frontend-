import DateLink from "../components/DateLink.jsx";
import { useEffect, useRef, useState } from "react";
import { CalendarClock, ExternalLink, Eye, FileText, Loader2, Mail, MessageSquare, Newspaper, Save, Send, Trash2 } from "lucide-react";
import { api } from "../api.js";
import { IconImg } from "../IconImg.jsx";
import CharLimit from "../CharLimit.jsx";
import { useCharLimit } from "../limits.js";
import { goToSpot } from "../goto.js";
import ParcelSequences from "../components/ParcelSequences.jsx";
import ParcelGroups from "../components/ParcelGroups.jsx";
import ParcelReports from "../components/ParcelReports.jsx";
import { audienceChips, insertAt, readerLine } from "../parcelContent.js";

// Parcel Primate — a newsletter to the people who follow you, sent as a post,
// a DM and (to whoever asked for it) an email.
//
// Everything about who it reaches is the server's (parcel.py): this screen
// states it BEFORE the Send button — how many people each audience is, how
// many of them get email, and how many campaigns your tier has left this
// week — because a send to thousands of people is not something to find out
// the size of on the receipt.
//
// Wave 1 (against Mailchimp): drafts (hold nothing), scheduled sends (hold their place in the week; go out at the
// hourly check after their time — the server's sentence says so before the button), templates (the tier's count),
// a preview that is the server's own text, and results counted by PEOPLE who clicked a link in a DM or email. There
// is no open rate, on purpose: the server's `clicks_note` says why, and this screen shows it as served.
//
// Wave 2: segments (new followers, commenters, collaborators — always slices of your followers; the labels and what
// each means are the server's `audience_info`) and an A/B subject line. Half the DMs and emails get each subject;
// the result says which is ahead ONLY when the server's test says the gap is bigger than chance (`ab.verdict`),
// otherwise "too few to tell" / "no clear difference". Nothing is sent to a winner automatically.
//
// Wave 3: sequences (components/ParcelSequences.jsx) — a welcome and follow-ups that go to each NEW follower by
// themselves. StatZ's, because they act for you; counts only, never who; stoppable by whoever gets one.
//
// Email reaches only members who turned campaign email on. The switch for
// YOUR inbox lives here too, since this is where the word "campaign" means
// something.

const BASE = "/api/economy/parcel/";
// Wave 4: merge fields (the server's `merge_fields`, inserted at the cursor in the subject or the body; what each is
// and the one rule about the public post are the server's words) and groups (components/ParcelGroups.jsx), which
// join the audience chips as `group:<id>`.
// Fallback only, for a server from before wave 2. The live list and its wording are `audience_info`.
const AUD = {
  followers: ["Followers", "Everyone who follows you."],
  fans: ["Fans", "Followers you don't follow back."],
  friends: ["Friends", "Followers you follow back."],
};
const audList = (d) => (d?.audience_info?.length ? d.audience_info.map((a) => [a.key, [a.label, a.what]]) : Object.entries(AUD));
const audLabel = (d, k) => (audList(d).find(([x]) => x === k)?.[1]?.[0]) || d?.groups?.find((g) => g.key === k)?.name || k;
const DOORS = [
  ["post", Newspaper, "Post", "one public post in the feed"],
  ["message", MessageSquare, "DM", "a direct message to each person"],
  ["email", Mail, "Email", "only to people who turned campaign email on"],
];

function when(iso) {
  const d = new Date(iso);
  return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`;
}

const pad = (n) => String(n).padStart(2, "0");
// A datetime-local value for a Date, in the member's own time zone (what the input shows).
function localValue(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function Preview({ p, onClose }) {
  return (
    <div className="space-y-2 rounded-xl border border-mcz-cyan/30 bg-black/40 p-3 text-xs" data-tour="parcel-preview">
      <div className="flex items-center justify-between gap-2">
        <p className="font-semibold text-white/80">Exactly what goes out{p.people != null ? ` · ${p.people} ${p.people === 1 ? "person" : "people"}` : ""}</p>
        <button className="re-link" onClick={onClose}>Close</button>
      </div>
      {p.post && (
        <div><p className="text-white/50"><Newspaper size={11} className="inline" /> The post</p>
          <p className="font-semibold text-white">{p.post.title}</p><p className="whitespace-pre-wrap text-white/75">{p.post.description}</p></div>
      )}
      {p.message && (
        <div><p className="text-white/50"><MessageSquare size={11} className="inline" /> Each DM{p.message_b ? " — subject A (about half)" : ""}</p>
          <p className="whitespace-pre-wrap rounded-lg bg-white/5 p-2 text-white/75">{p.message}</p></div>
      )}
      {p.message_b && (
        <div><p className="text-white/50"><MessageSquare size={11} className="inline" /> Each DM — subject B (the other half)</p>
          <p className="whitespace-pre-wrap rounded-lg bg-white/5 p-2 text-white/75">{p.message_b}</p></div>
      )}
      {p.email && (
        <div><p className="text-white/50"><Mail size={11} className="inline" /> Each email — subject “{p.email.subject}”{p.email_b ? " (A)" : ""}</p>
          <p className="whitespace-pre-wrap rounded-lg bg-white/5 p-2 text-white/75">{p.email.text}</p></div>
      )}
      {p.email_b && <p className="text-white/50"><Mail size={11} className="inline" /> The other half of the emails — subject “{p.email_b.subject}” (B), same words.</p>}
      {p.links_note && <p className="text-white/55">{p.links_note}</p>}
      {p.reader && <p className="text-white/55">{readerLine(p.reader)}</p>}
      {p.problem && <p className="text-mcz-ember">{p.problem}</p>}
      {p.char_limit && <p className="text-mcz-ember">This is over your {p.char_limit.toLocaleString()}-character limit, so it can't be sent as it is.</p>}
    </div>
  );
}

function Results({ c }) {
  const r = c.results;
  if (!r) return null;
  const reached = (c.messaged || 0) + (c.emailed || 0);
  if (!r.links.length) return <p className="text-white/45">No links in it, so nothing to count.</p>;
  return (
    <div className="space-y-0.5 text-white/65">
      <p><b className="text-white">{r.people}</b> {r.people === 1 ? "person" : "people"} clicked a link
        {reached ? ` (sent to ${c.recipients})` : ""}{r.via.email ? ` · ${r.via.message} from DMs, ${r.via.email} from email` : ""}.</p>
      {r.links.map((l) => (
        <p key={l.url} className="truncate text-white/50" title={l.url}>{l.people} · {l.url}</p>
      ))}
      {r.ab && <ABResult ab={r.ab} />}
    </div>
  );
}

// The A/B result: both subjects with who they went to and who clicked, then the server's verdict as served.
function ABResult({ ab }) {
  return (
    <div className="mt-1 space-y-0.5 rounded-lg bg-white/5 p-2">
      {ab.variants.map((v) => (
        <p key={v.key} className={`flex flex-wrap gap-x-2 ${ab.leader === v.key ? "text-emerald-300" : ""}`}>
          <b>{v.key.toUpperCase()}</b>
          <span className="min-w-0 truncate" title={v.subject}>“{v.subject}”</span>
          <span className="text-white/60">{v.people} of {v.sent} clicked{v.pct != null ? ` (${v.pct}%)` : ""}</span>
        </p>
      ))}
      <p className={ab.leader ? "text-emerald-300" : "text-white/55"}>{ab.text}</p>
    </div>
  );
}

function MyInbox() {
  const [p, setP] = useState(null);
  useEffect(() => { api(`${BASE}email-pref/`).then(setP).catch(() => setP(null)); }, []);
  if (!p) return null;
  const flip = async () => setP(await api(`${BASE}email-pref/`, { method: "POST", body: { campaign_email: !p.campaign_email } }));
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/30 p-3 text-xs">
      <span className="text-white/65">
        <Mail size={12} className="inline" /> Email me campaigns from people I follow:{" "}
        <b className={p.campaign_email ? "text-emerald-300" : "text-white/50"}>{p.campaign_email ? "on" : "off"}</b>
        {!p.has_email && <span className="text-mcz-ember"> — there's no email address on your account</span>}
      </span>
      <button className="re-btn !w-auto px-3 py-1 text-xs" onClick={flip}>{p.campaign_email ? "Turn off" : "Turn on"}</button>
    </div>
  );
}

export default function ParcelPrimate() {
  const cl = useCharLimit();
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const [subject, setSubject] = useState("");
  const [subjectB, setSubjectB] = useState("");
  const [abOn, setAbOn] = useState(false);
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState("followers");
  const [doors, setDoors] = useState(["post", "message"]);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [editing, setEditing] = useState(null);     // the draft or scheduled campaign on the form, or null for a new one
  const [at, setAt] = useState("");                 // datetime-local
  const [preview, setPreview] = useState(null);
  const [tplName, setTplName] = useState("");
  const [note, setNote] = useState("");
  const bodyRef = useRef(null);
  const subjRef = useRef(null);
  const lastField = useRef("body");           // which of the two the member was last typing in

  const load = () => api(BASE).then(setD).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  const fields = () => ({ subject, subject_b: abOn ? subjectB : "", body, audience, channels: doors, ...(editing ? { id: editing.id } : {}) });
  const fill = (c) => {
    setSubject(c.subject || ""); setBody(c.body || ""); setAudience(c.audience || "followers");
    setSubjectB(c.subject_b || ""); setAbOn(!!c.subject_b);
    setDoors(c.channels?.length ? c.channels : ["post", "message"]); setPreview(null); setResult(null); setErr("");
  };
  const clear = () => { setEditing(null); setSubject(""); setSubjectB(""); setAbOn(false); setBody(""); setAt(""); setPreview(null); };
  const open = (c) => {
    fill(c); setEditing(c); setAt(c.send_at ? localValue(new Date(c.send_at)) : "");
    try { document.querySelector('[data-tour="parcel-compose"]')?.scrollIntoView({ behavior: "smooth", block: "start" }); } catch { /* old browser */ }
  };
  async function act(action, extra = {}) {
    setBusy(true); setErr(""); setResult(null); setNote("");
    try {
      const r = await api(BASE, { method: "POST", body: { ...fields(), action, ...extra } });
      if (action === "send") { setResult(r); clear(); }
      else if (action === "draft") { setEditing(r.campaign); setNote("Saved to your drafts. A draft holds nothing in this week's count."); }
      else { clear(); setNote(`Scheduled for ${when(r.campaign.send_at)}.`); }
      load();
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }
  const schedule = () => {
    const t = new Date(at);
    if (!at || Number.isNaN(t.getTime())) { setErr("Pick a date and time first."); return; }
    act("schedule", { send_at: t.toISOString() });
  };
  async function showPreview() {
    setErr("");
    try { setPreview(await api(`${BASE}preview/`, { method: "POST", body: fields() })); } catch (e) { setErr(e.message); }
  }
  async function unschedule(c) {
    try { const r = await api(`${BASE}${c.id}/`, { method: "POST", body: { action: "unschedule" } }); if (editing?.id === c.id) setEditing(r.campaign); load(); }
    catch (e) { setErr(e.message); }
  }
  async function remove(c) {
    if (!window.confirm(c.status === "scheduled" ? `Cancel “${c.subject}”? It won't go out, and its place in this week's count opens again.`
      : `Delete the draft “${c.subject || "(no subject)"}”?`)) return;
    try { await api(`${BASE}${c.id}/`, { method: "DELETE" }); if (editing?.id === c.id) clear(); load(); } catch (e) { setErr(e.message); }
  }
  async function saveTemplate() {
    setErr(""); setNote("");
    try {
      const r = await api(`${BASE}templates/`, { method: "POST", body: { name: tplName.trim(), subject, body } });
      setNote(r.updated ? `Template “${r.saved.name}” updated.` : `Saved as the template “${r.saved.name}”.`); setTplName(""); load();
    } catch (e) { setErr(e.message); }
  }
  async function deleteTemplate(t) {
    if (!window.confirm(`Delete the template “${t.name}”?`)) return;
    try { await api(`${BASE}templates/?id=${t.id}`, { method: "DELETE" }); load(); } catch (e) { setErr(e.message); }
  }
  const minAt = localValue(new Date(Date.now() + ((d?.schedule_window?.min_minutes ?? 5) + 1) * 60000));
  const tplLimit = d?.template_limit;
  const tplFull = tplLimit != null && (d?.templates?.length || 0) >= tplLimit && !d?.templates?.some((t) => t.name === tplName.trim());

  // A field goes where the cursor was in whichever of the subject or the body the member last typed in.
  const insertField = (token) => {
    const subj = lastField.current === "subject";
    const el = (subj ? subjRef : bodyRef).current;
    const cur = subj ? subject : body;
    const r = insertAt(cur, el?.selectionStart, el?.selectionEnd, token);
    (subj ? setSubject : setBody)(subj ? r.text : cl.clamp(r.text));
    setPreview(null);
    requestAnimationFrame(() => { if (el) { el.focus(); el.setSelectionRange(r.caret, r.caret); } });
  };

  const q = d?.quota;
  const reach = d?.reach?.[audience];
  const chips = d ? audienceChips(audList(d), d.groups) : [];
  // A scheduled campaign on the form already holds its place, so moving it is never "out".
  const out = q && q.left <= 0 && editing?.status !== "scheduled";
  const toggle = (k) => setDoors(doors.includes(k) ? doors.filter((x) => x !== k) : [...doors, k]);

  return (
    <div className="space-y-5">
      <header className="flex items-center gap-4">
        <IconImg icon="parcel.png" alt="Parcel Primate" className="h-16 w-16 rounded-2xl object-cover shadow-neon" />
        <div>
          <h2 className="font-display text-3xl font-extrabold text-mcz-cyan">Parcel Primate</h2>
          <p className="text-sm text-white/60">A newsletter to the people who follow you — as a post, a DM, and email for whoever wants it.</p>
        </div>
      </header>

      <MyInbox />

      <ParcelSequences />

      <ParcelGroups onChange={load} />

      <ParcelReports />

      {!d && !err && <p className="flex items-center gap-2 text-white/50"><Loader2 className="animate-spin" size={16} /> Loading…</p>}

      {d && (
        <section className="neon-frame space-y-3 p-3" data-tour="parcel-compose">
          {editing && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/5 px-2 py-1 text-xs text-white/70">
              <span>Editing {editing.status === "scheduled" ? `the send scheduled for ${when(editing.send_at)}` : "a draft"}</span>
              <button className="re-link" onClick={clear}>Start a new one</button>
            </div>
          )}
          {editing?.fail_note && <p className="text-xs text-amber-300">{editing.fail_note}</p>}
          {d.templates?.length > 0 && (
            <select className="neon-input w-full text-sm" value="" aria-label="Start from a template"
                    onChange={(e) => { const t = d.templates.find((x) => String(x.id) === e.target.value); if (t) { setSubject(t.subject); setBody(t.body); setPreview(null); } }}>
              <option value="">Start from a template…</option>
              {d.templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          )}
          <input className="neon-input w-full font-semibold" placeholder="Subject — e.g. New single out Friday" maxLength={160}
            value={subject} ref={subjRef} onFocus={() => { lastField.current = "subject"; }} onChange={(e) => setSubject(e.target.value)} />
          <div className="space-y-1" data-tour="parcel-ab">
            <label className="flex items-center gap-2 text-xs text-white/75">
              <input type="checkbox" checked={abOn} onChange={(e) => setAbOn(e.target.checked)} />
              Test a second subject line (A/B) · free
            </label>
            {abOn && (
              <>
                <input className="neon-input w-full font-semibold" placeholder="Subject B — a different way to say it" maxLength={160}
                  value={subjectB} onChange={(e) => setSubjectB(e.target.value)} />
                {d.ab_note && <p className="text-[11px] leading-relaxed text-white/55">{d.ab_note}</p>}
                {subjectB.trim() && subjectB.trim() === subject.trim() && <p className="text-[11px] text-amber-300">B is the same as A, so there's nothing to test.</p>}
                {!doors.some((x) => x === "message" || x === "email") && <p className="text-[11px] text-mcz-ember">A/B splits the DMs and emails — tick DM or Email below, or switch this off.</p>}
              </>
            )}
          </div>
          <textarea className="neon-input min-h-32 w-full text-sm" placeholder="What do you want them to know?"
            maxLength={cl.unlimited ? undefined : cl.limit} value={body} ref={bodyRef} onFocus={() => { lastField.current = "body"; }}
            onChange={(e) => setBody(cl.clamp(e.target.value))} />
          <CharLimit cl={cl} value={body} />
          {d.merge_fields?.length > 0 && (
            <div className="space-y-1" data-tour="parcel-merge">
              <p className="text-xs font-semibold text-white/70">Fill in for each reader · free</p>
              <div className="flex flex-wrap gap-1">
                {d.merge_fields.map((f) => (
                  <button key={f.key} type="button" title={f.what} onClick={() => insertField(f.token)}
                    className="rounded-full border border-mcz-cyan/40 px-2 py-0.5 text-[11px] text-mcz-cyan">{f.token}</button>
                ))}
              </div>
              <p className="text-[11px] leading-relaxed text-white/55">{d.merge_note}</p>
            </div>
          )}

          <div className="space-y-1">
            <p className="text-xs font-semibold text-white/70">Who</p>
            <div className="flex flex-wrap gap-2">
              {chips.map(({ key: k, label, hint, group }) => (
                <button key={k} onClick={() => setAudience(k)} title={hint}
                  className={`rounded-lg border px-3 py-1.5 text-xs ${audience === k ? "border-mcz-cyan text-mcz-cyan" : "border-white/15 text-white/70"}`}>
                  {group ? "👥 " : ""}{label} <span className="text-white/60">{d.reach?.[k]?.people ?? d.audiences?.[k] ?? 0}</span>
                </button>
              ))}
            </div>
            <p className="text-[11px] text-white/60">{chips.find((c) => c.key === audience)?.hint} Anyone blocked either way is left out.</p>
          </div>

          <div className="space-y-1">
            <p className="text-xs font-semibold text-white/70">How</p>
            <div className="grid gap-2 sm:grid-cols-3">
              {DOORS.map(([k, Icon, label, hint]) => (
                <label key={k} className={`flex cursor-pointer items-start gap-2 rounded-lg border p-2 text-xs ${doors.includes(k) ? "border-mcz-cyan/60" : "border-white/10"}`}>
                  <input type="checkbox" checked={doors.includes(k)} onChange={() => toggle(k)} className="mt-0.5" />
                  <span>
                    <Icon size={12} className="inline" /> <b>{label}</b>
                    <span className="block text-white/60">{hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* The size of the send, before the send. */}
          <div className="space-y-0.5 rounded-xl border border-white/10 bg-black/30 p-2 text-xs text-white/70">
            {doors.includes("post") && <p>1 public post in the feed.</p>}
            {doors.includes("message") && <p>{reach?.people ?? 0} DM{reach?.people === 1 ? "" : "s"}.</p>}
            {doors.includes("email") && (
              <p>
                {reach?.email ?? 0} email{reach?.email === 1 ? "" : "s"} — of {reach?.people ?? 0}, only those who turned campaign email on.
                {!d.email_ready && <span className="text-mcz-ember"> Email isn't switched on for the platform yet, so none will go.</span>}
              </p>
            )}
            {q && (
              <p className={out ? "text-mcz-ember" : "text-white/50"}>
                {q.left} of {q.per_week} campaign{q.per_week === 1 ? "" : "s"} left this week on {q.tier === "free" ? "Free" : q.tier === "premium" ? "Premium" : "StatZ"}.
                {q.scheduled ? ` ${q.scheduled} of those ${q.scheduled === 1 ? "is" : "are"} scheduled.` : ""}
                {out && q.next_at && <> Next one opens {when(q.next_at)}.</>}
                {q.tier === "free" && <> <button className="re-link" onClick={() => goToSpot("membershipz", "membershipz-plans")}>Premium sends one a day</button></>}
              </p>
            )}
            <p className="text-white/55">Sending costs nothing.</p>
          </div>

          {err && <p role="alert" className="text-sm text-mcz-ember">{err}</p>}
          {note && <p role="status" className="text-xs text-mcz-cyan">{note}</p>}
          <div className="flex flex-wrap items-center gap-2">
            <button className="neon-btn-primary !w-auto px-5 py-2 text-sm"
              disabled={busy || out || !subject.trim() || doors.length === 0} onClick={() => act("send")}>
              {busy ? <Loader2 className="animate-spin" size={14} /> : <Send size={14} className="inline" />} Send now
            </button>
            <button className="re-btn !w-auto px-3 py-2 text-xs" disabled={busy || !(subject.trim() || body.trim())} onClick={() => act("draft")}>
              <Save size={13} className="inline" /> {editing?.status === "draft" ? "Save draft" : "Save as draft"} · holds nothing
            </button>
            <button className="re-btn !w-auto px-3 py-2 text-xs" disabled={!subject.trim() && !body.trim()} onClick={showPreview}>
              <Eye size={13} className="inline" /> Preview
            </button>
          </div>
          {preview && <Preview p={preview} onClose={() => setPreview(null)} />}

          <div className="space-y-1 rounded-xl border border-white/10 bg-black/20 p-2" data-tour="parcel-schedule">
            <p className="text-xs font-semibold text-white/70"><CalendarClock size={12} className="inline" /> Send it later</p>
            <div className="flex flex-wrap items-center gap-2">
              <input type="datetime-local" className="neon-input !w-auto text-sm" min={minAt} value={at}
                     onChange={(e) => setAt(e.target.value)} aria-label="When to send it" />
              <button className="re-btn !w-auto px-3 py-1.5 text-xs" disabled={busy || out || !subject.trim() || doors.length === 0 || !at} onClick={schedule}>
                {editing?.status === "scheduled" ? "Move it to this time" : "Schedule"}
              </button>
            </div>
            {d.schedule_note && <p className="text-[11px] leading-relaxed text-white/50">{d.schedule_note}</p>}
          </div>

          <div className="space-y-1 rounded-xl border border-white/10 bg-black/20 p-2" data-tour="parcel-templates">
            <p className="text-xs font-semibold text-white/70"><FileText size={12} className="inline" /> Templates
              <span className="font-normal text-white/50"> · {d.templates?.length || 0} of {tplLimit == null ? "unlimited" : tplLimit} saved</span></p>
            <div className="flex flex-wrap items-center gap-2">
              <input className="neon-input flex-1 text-sm" placeholder="Template name" maxLength={60} value={tplName}
                     onChange={(e) => setTplName(e.target.value)} aria-label="Template name" />
              <button className="re-btn !w-auto px-3 py-1.5 text-xs" disabled={!tplName.trim() || !(subject.trim() || body.trim()) || tplFull} onClick={saveTemplate}>
                Save this as a template · free
              </button>
            </div>
            {tplFull && (
              <p className="text-[11px] text-mcz-gold">Your plan keeps {tplLimit}. Use one of their names to save over it, delete one, or{" "}
                <button className="re-link" onClick={() => goToSpot("membershipz", "membershipz-plans")}>see what other plans keep</button>.</p>
            )}
            {d.templates?.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {d.templates.map((t) => (
                  <span key={t.id} className="inline-flex items-center gap-1 rounded-full bg-white/5 px-2 py-0.5 text-[11px] text-white/70">
                    {t.name}
                    <button aria-label={`Delete the template ${t.name}`} onClick={() => deleteTemplate(t)} className="text-white/40 hover:text-mcz-ember"><Trash2 size={10} /></button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {result && (
            <div className="rounded-lg border border-emerald-300/40 p-2 text-xs text-emerald-300">
              Sent to {result.recipients} {result.recipients === 1 ? "person" : "people"}
              {result.messaged ? ` · ${result.messaged} DMs` : ""}
              {doors.includes("email") || result.emailed ? ` · ${result.emailed} emails` : ""}.
              {result.post && <> <a className="re-link" href={result.post.url}>See the post <ExternalLink size={10} className="inline" /></a></>}
              {result.email_note && <p className="text-white/60">{result.email_note}</p>}
            </div>
          )}
        </section>
      )}

      {d?.scheduled?.length > 0 && (
        <section className="space-y-2">
          <h3 className="font-semibold">Scheduled</h3>
          <ul className="space-y-1 text-xs">
            {d.scheduled.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 p-2">
                <span className="min-w-0"><b className="block truncate">{c.subject}</b>
                  <span className="text-white/60">{c.status === "sending" ? "Sending now" : <>Goes at <DateLink day={c.send_at}>{when(c.send_at)}</DateLink> or within the hour after</>} · {audLabel(d, c.audience)}</span></span>
                {c.status === "scheduled" && (
                  <span className="flex shrink-0 gap-2">
                    <button className="re-link" onClick={() => open(c)}>Edit</button>
                    <button className="re-link" onClick={() => unschedule(c)}>Back to drafts</button>
                    <button className="re-link text-mcz-ember" onClick={() => remove(c)}>Cancel</button>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {d?.drafts?.length > 0 && (
        <section className="space-y-2">
          <h3 className="font-semibold">Drafts</h3>
          <ul className="space-y-1 text-xs">
            {d.drafts.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 p-2">
                <span className="min-w-0"><b className="block truncate">{c.subject || "(no subject)"}</b>
                  <span className="text-white/60">saved {when(c.created_at)}</span>
                  {c.fail_note && <span className="block text-amber-300">{c.fail_note}</span>}</span>
                <span className="flex shrink-0 gap-2">
                  <button className="re-link" onClick={() => open(c)}>Open</button>
                  <button className="re-link text-mcz-ember" onClick={() => remove(c)}>Delete</button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {d?.history?.length > 0 && (
        <section className="space-y-2" data-tour="parcel-results">
          <h3 className="font-semibold">Sent</h3>
          {d.clicks_note && <p className="text-[11px] leading-relaxed text-white/50">{d.clicks_note}</p>}
          <ul className="space-y-1 text-xs">
            {d.history.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 p-2">
                <span className="min-w-0">
                  <b className="block truncate">{c.subject}{c.subject_b ? <span className="font-normal text-white/55"> · B: {c.subject_b}</span> : null}</b>
                  <span className="text-white/60">{when(c.sent_at || c.created_at)} · {audLabel(d, c.audience)} · {c.recipients} people
                    {c.messaged ? ` · ${c.messaged} DMs` : ""}{c.emailed ? ` · ${c.emailed} emails` : ""}</span>
                  <Results c={c} />
                </span>
                {c.post && <a className="re-link shrink-0" href={c.post.url}>post <ExternalLink size={10} className="inline" /></a>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
