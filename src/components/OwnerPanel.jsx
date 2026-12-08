import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { api } from "../api.js";
import { ENERGY, MONEY, PROMPTZ, SPINAZ } from "../resources.js";
import { giveBody, giveSummary, moderateBody, reasonOk } from "../ownerTools.js";

// The owner's half of a member's profile: give them resources with a message, and edit or clear the public text on
// their profile. Rendered only for the owner and never on your own profile; the server (owner/grant/, owner/moderate/)
// is the lock and owns every ceiling, refusal and sentence, which are shown here unreworded.
const FIELD = "w-full rounded-lg border border-white/[0.08] bg-black/40 px-2 py-1.5 text-sm text-white outline-none focus:border-mcz-ember/60";

function Give({ username }) {
  const [info, setInfo] = useState(null);
  const [v, setV] = useState({ energy: "", spinaz: "", promptz: "", dollars: "" });
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [err, setErr] = useState("");
  const load = () => api(`/api/economy/owner/grant/?username=${encodeURIComponent(username)}`).then(setInfo).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, [username]);

  const body = giveBody(v, message);
  const summary = body ? giveSummary(body.give) : "";
  async function send() {
    if (!body || !window.confirm(`Give @${username} ${summary}?${body.message ? `\n\n“${body.message}”` : ""}`)) return;
    setBusy(true); setErr(""); setDone("");
    try {
      const r = await api("/api/economy/owner/grant/", { method: "POST", body: { username, ...body } });
      setDone(`Sent ${r.summary} to @${r.to}.`);
      setV({ energy: "", spinaz: "", promptz: "", dollars: "" }); setMessage("");
      load();
    } catch (e) { setErr(e.message); }
    setBusy(false);
  }
  const inp = (key, label, emoji, step = 1) => (
    <label className="block text-[11px] text-white/65">{emoji} {label}
      <input type="number" min="0" step={step} inputMode="decimal" className={`${FIELD} mt-0.5`} value={v[key]}
             onChange={(e) => setV({ ...v, [key]: e.target.value })} />
    </label>
  );
  const bal = info?.balances;
  return (
    <div className="space-y-2">
      <p className="re-label">🎁 Give resources</p>
      {bal && (
        <p className="text-[11px] text-white/60">
          Holds {bal.energy.toLocaleString()} {ENERGY} · {bal.spinaz.toLocaleString()} {SPINAZ} · {bal.promptz.toLocaleString()} {PROMPTZ} · ${(bal.money_cents / 100).toFixed(2)} {MONEY}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        {inp("energy", "Energy", ENERGY)}{inp("spinaz", "SpinaZ", SPINAZ)}
        {inp("promptz", "PromptZ", PROMPTZ)}{inp("dollars", "Money, in dollars", MONEY, "0.01")}
      </div>
      <label className="block text-[11px] text-white/65">Message (shown to them, and in their LogZ)
        <textarea rows={2} maxLength={160} className={`${FIELD} mt-0.5 resize-none`} value={message} onChange={(e) => setMessage(e.target.value)}
                  placeholder="e.g. Welcome — thanks for joining!" />
        <span className="text-[10px] text-white/40">{message.length}/160</span>
      </label>
      <button className="re-btn !w-full justify-between" disabled={!body || busy} onClick={send}>
        <span>{busy ? <Loader2 size={14} className="animate-spin" /> : `Give to @${username}`}</span>
        <span className="font-bold text-emerald-300">{summary || "—"}</span>
      </button>
      <p className="text-[11px] text-white/55">{info?.cost || "Costs you nothing: it is created for them."} {info?.not_giftable}</p>
      {done && <p className="text-xs text-emerald-300" role="status">{done}</p>}
      {err && <p className="text-xs text-mcz-ember" role="alert">{err}</p>}
    </div>
  );
}

const EDITABLE = [["display_name", "Name"], ["headline", "Headline"], ["bio", "Bio"], ["location", "Location"]];

function Fix({ username }) {
  const ref = `profile:${username}`;
  const [item, setItem] = useState(null);
  const [draft, setDraft] = useState({});
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const [err, setErr] = useState("");
  useEffect(() => {
    api(`/api/economy/owner/moderate/?ref=${encodeURIComponent(ref)}`)
      .then((d) => { setItem(d); setDraft(Object.fromEntries(EDITABLE.map(([k]) => [k, d.fields?.[k] ?? ""]))); })
      .catch((e) => setErr(e.message));
  }, [username]);
  if (!item?.fields) return err ? <p className="text-xs text-mcz-ember">{err}</p> : null;
  const changed = Object.fromEntries(EDITABLE.map(([k]) => [k]).filter(([k]) => (draft[k] ?? "") !== (item.fields[k] ?? "")).map(([k]) => [k, draft[k]]));
  const n = Object.keys(changed).length;
  async function save() {
    setBusy(true); setErr(""); setDone("");
    try {
      await api("/api/economy/owner/moderate/", { method: "POST", body: moderateBody(ref, "edit", { fields: changed, reason }) });
      setDone("Saved. They were told what changed and why.");
      setItem((it) => ({ ...it, fields: { ...it.fields, ...changed } })); setReason("");
    } catch (e) { setErr(e.message); }
    setBusy(false);
  }
  return (
    <div className="space-y-2 border-t border-white/10 pt-3">
      <p className="re-label">🛡️ Edit this profile's text</p>
      {EDITABLE.map(([k, label]) => (
        <label key={k} className="block text-[11px] text-white/65">{label}
          {k === "bio"
            ? <textarea rows={3} className={`${FIELD} mt-0.5`} value={draft[k] ?? ""} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} />
            : <input className={`${FIELD} mt-0.5`} value={draft[k] ?? ""} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} />}
        </label>
      ))}
      <label className="block text-[11px] text-white/65">Why (they are told)
        <input className={`${FIELD} mt-0.5`} value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Spam links in the bio" />
      </label>
      <button className="re-btn !w-full" disabled={!n || !reasonOk(reason) || busy} onClick={save}>
        {busy ? <Loader2 size={14} className="animate-spin" /> : `Save ${n || ""} change${n === 1 ? "" : "s"}`}
      </button>
      <p className="text-[11px] text-white/55">Public text only. What a member declared about themselves is not edited here, and removing a whole account is Delete account above.</p>
      {done && <p className="text-xs text-emerald-300" role="status">{done}</p>}
      {err && <p className="text-xs text-mcz-ember" role="alert">{err}</p>}
    </div>
  );
}

export default function OwnerPanel({ username }) {
  return (
    <div className="space-y-3 rounded-xl border border-mcz-ember/30 bg-mcz-ember/[0.04] p-3" data-tour="owner-panel">
      <Give username={username} />
      <Fix username={username} />
    </div>
  );
}
