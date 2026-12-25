// BugZ 🐞 — report what broke, attach the proof, get paid when it's squashed.
//
// The attachment is the point of this screen as much as the text is. "It looked
// wrong" is the hardest bug to describe and the easiest to photograph, so the
// form takes a screenshot or a screen recording in one slot — image or video,
// no picking which kind first.
//
// Note this screen called /api/bugz/ for its whole life and nothing served it:
// every report 404'd while the page advertised a 200 SpinaZ bounty. It now
// posts to the real endpoint under /api/economy/.
import { useCallback, useEffect, useRef, useState } from "react";
import { Bug, Image as ImageIcon, Loader2, Star, Trash2 } from "lucide-react";
import { api } from "../api.js";
import { useSay } from "../voice.js";
import { P } from "../phrases.js";
import { playSound } from "../sound.js";
import { IconImg } from "../IconImg.jsx";
import { SPINAZ } from "../resources.js";
import { asList } from "../shape.js";
import { goToSpot, openMember } from "../goto.js";
import { useAuth } from "../auth/AuthContext.jsx";
import DateLink from "../components/DateLink.jsx";

const STATUS_STYLE = {
  open: "!text-mcz-cyan", in_progress: "!text-mcz-gold", squashed: "!text-emerald-300",
};

export default function BugZ() {
  const talk = useSay();
  const [bugs, setBugs] = useState(null);
  const [meta, setMeta] = useState(null);
  const [form, setForm] = useState({ title: "", body: "", app_key: "" });
  const [tabs, setTabs] = useState([]);           // every app, so a report can say where it happened
  useEffect(() => { import("../App.jsx").then((m) => setTabs(m.tabIndex())).catch(() => {}); }, []);
  const { user } = useAuth();
  // The evidence: one file, image or video. Kept with its object URL so the
  // reporter can see what they're about to send.
  const [shot, setShot] = useState(null);
  const [shotUrl, setShotUrl] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const fileInput = useRef(null);

  const load = useCallback(() => {
    api("/api/economy/bugz/")
      .then((d) => { setBugs(asList(d.bugs ?? d)); setMeta(d); })
      .catch((e) => setMsg(e.message));
  }, []);
  useEffect(() => { load(); }, [load]);

  // Revoke or every attachment leaks for the life of the page.
  useEffect(() => () => { if (shotUrl) URL.revokeObjectURL(shotUrl); }, [shotUrl]);

  const isVideo = (shot?.type || "").startsWith("video/");

  function attach(f) {
    if (!f) return;
    // A zero-byte screenshot is a round trip that can only fail, and it
    // happens for real — a cancelled export, a sync placeholder.
    if (!f.size) return setMsg("That file is empty — there's nothing in it to attach.");
    const capMb = meta?.max_mb;
    if (capMb && f.size > capMb * 1024 * 1024) {
      return setMsg(`That's ${(f.size / 1024 / 1024).toFixed(1)}MB — keep it under ${capMb}MB. `
        + "A screenshot, or a short clip of the moment it broke, is plenty.");
    }
    if (shotUrl) URL.revokeObjectURL(shotUrl);
    setShot(f);
    setShotUrl(URL.createObjectURL(f));
    setMsg("");
  }

  function dropShot() {
    if (shotUrl) URL.revokeObjectURL(shotUrl);
    setShot(null); setShotUrl("");
  }

  // The owner moves a report along. Reaching "squashed" pays the reporter, once; the server decides both.
  async function move(b, status) {
    if (status === "squashed" && !b.paid && !window.confirm(`Mark "${b.title}" fixed? @${b.reporter} gets +${b.bounty_spinaz} ${SPINAZ}. It is paid once and can't be taken back here.`)) return;
    try {
      const r = await api(`/api/economy/bugz/${b.id}/`, { method: "PATCH", body: { status } });
      setBugs((l) => l.map((x) => (x.id === b.id ? r : x)));
      setMsg(r.just_paid ? `Fixed. @${b.reporter} was paid +${r.bounty_spinaz} ${SPINAZ}.` : "");
    } catch (err) { setMsg(err.message); }
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setMsg("");
    try {
      // Multipart when there's evidence, plain JSON when there isn't — the
      // server takes both, so a text-only report doesn't pay for a file upload.
      let body = form;
      if (shot) {
        body = new FormData();
        body.append("title", form.title);
        body.append("body", form.body);
        body.append("app_key", form.app_key);
        body.append("shot", shot, shot.name);
      }
      await api("/api/economy/bugz/", { method: "POST", body });
      setForm({ title: "", body: "", app_key: "" });
      dropShot();
      // Sent, not paid. The bounty lands if and when it's squashed, so this
      // is the message sound — playing the coin here would promise in audio
      // what the sentence right next to it carefully says is conditional.
      setMsg(talk(P.bugz_reported(meta?.bounty_spinaz ?? 200)));
      playSound("message");
      load();
    } catch (err) { setMsg(err.message); playSound("error"); } finally { setBusy(false); }
  }

  return (
    <div className="space-y-6">
      <header className="flex items-center gap-4">
        <IconImg icon="bugz.png" alt="BugZ" className="h-16 w-16 rounded-2xl shadow-neon" />
        <div>
          <h2 className="font-display text-3xl font-extrabold" style={{ color: "#22e6ff" }}>BugZ</h2>
          <p className="text-sm text-white/60">
            Find a bug, report it. <Star size={12} className="inline text-mcz-pink" /> Squashed
            = {meta?.bounty_spinaz ?? 200} SpinaZ to the reporter.
          </p>
        </div>
      </header>

      <form onSubmit={submit} className="neon-frame space-y-3 p-4">
        <input className="neon-input" placeholder="What broke? (title)" value={form.title}
               onChange={(e) => setForm({ ...form, title: e.target.value })} required />
        <textarea className="neon-input" rows={3} placeholder="Steps to reproduce, what you expected, what happened…"
                  value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />

        {tabs.length > 0 && (
          <label className="block text-xs text-white/60">Which app? (optional)
            <select className="neon-input mt-1" data-nomemo="true" value={form.app_key} onChange={(e) => setForm({ ...form, app_key: e.target.value })}>
              <option value="">Not sure, or everywhere</option>
              {tabs.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
            </select>
          </label>
        )}

        {/* A picture of the broken thing beats a paragraph about it. */}
        <div className="flex flex-wrap items-center gap-2">
          <input ref={fileInput} type="file" accept="image/*,video/*" className="hidden"
                 onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; attach(f); }} />
          <button type="button" className="re-btn !w-auto px-4" disabled={busy}
                  onClick={() => fileInput.current?.click()} data-tour="bugz-shot">
            <ImageIcon size={15} /> {shot ? "Change screenshot" : "Add a screenshot or clip"}
          </button>
          {shot && (
            <>
              <span className="text-[11px] text-white/60">
                {shot.name} · {(shot.size / 1024 / 1024).toFixed(1)}MB
              </span>
              <button aria-label="Remove screenshot" type="button" className="re-btn !w-auto px-3 !text-mcz-ember"
                      onClick={dropShot} disabled={busy}>
                <Trash2 size={14} />
              </button>
            </>
          )}
        </div>
        {shotUrl && (
          isVideo
            ? <video src={shotUrl} controls playsInline className="max-h-56 rounded-lg" />
            : <img src={shotUrl} alt="" className="max-h-56 rounded-lg object-contain" />
        )}

        {msg && <p className="text-sm text-mcz-gold">{msg}</p>}
        <button className="neon-btn-primary" disabled={busy}>
          {busy ? <Loader2 className="animate-spin" size={16} /> : <Bug size={16} />} Report bug
        </button>
      </form>

      {!bugs ? (
        <p className="flex items-center gap-2 text-white/50"><Loader2 className="animate-spin" size={16} /> Loading…</p>
      ) : (
        <div className="neon-frame divide-y divide-white/5">
          {bugs.length === 0 && <p className="p-4 text-sm text-white/60">No reports yet — the app is either perfect or unexplored. 😄</p>}
          {bugs.map((b) => (
            <div key={b.id} className="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
              <div className="min-w-0 flex-1 basis-40">
                <p className="break-words text-sm font-medium">{b.title}</p>
                {b.body && <p className="break-words text-xs text-white/60">{b.body}</p>}
                {/* The evidence, on the row. A report whose screenshot you have
                    to go looking for is a report nobody looks at. */}
                {b.shot_url && (
                  b.shot_type === "video"
                    ? <video src={b.shot_url} controls playsInline className="mt-2 max-h-40 rounded-lg" />
                    : <a href={b.shot_url} target="_blank" rel="noreferrer" title="See it full size"><img src={b.shot_url} alt={`Screenshot for ${b.title}`} className="mt-2 max-h-40 rounded-lg object-contain" /></a>
                )}
                <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] text-white/60">
                  by <button type="button" className="text-mcz-cyan hover:underline" onClick={() => openMember(b.reporter)}>@{b.reporter}</button>
                  · <DateLink day={b.created_at} />
                  {tabs.some((t) => t.key === b.open_in) && (
                    <button type="button" className="text-mcz-cyan hover:underline" onClick={() => goToSpot(b.open_in, "")}>Open {tabs.find((t) => t.key === b.open_in).label} →</button>
                  )}
                  {b.paid && <span className="ml-2 text-emerald-300">+{b.bounty_spinaz} {SPINAZ} paid</span>}
                </p>
              </div>
              <span className={`pill whitespace-nowrap ${STATUS_STYLE[b.status] || ""}`}>{b.status.replace("_", " ")}</span>
              {user?.is_owner && !b.paid && (
                <div className="flex w-full flex-wrap gap-2 text-[11px]">
                  {b.status === "open" && <button type="button" className="pill" onClick={() => move(b, "in_progress")}>I'm on it</button>}
                  <button type="button" className="pill" onClick={() => move(b, "squashed")}>Fixed · pays @{b.reporter} <span className="text-emerald-300">+{b.bounty_spinaz} {SPINAZ}</span></button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
