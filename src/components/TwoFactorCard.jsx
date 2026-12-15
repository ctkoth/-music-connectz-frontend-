import { useEffect, useState } from "react";
import { api } from "../api.js";
import { CopyBlock } from "./CopyButton.jsx";

// Two-factor sign-in. Decides nothing: whether it is on, how many recovery codes are left and every refusal are the
// server's (apps/accounts/twofactor.py). Free, and it says so before anything is pressed. A failed status fetch renders nothing.
export default function TwoFactorCard() {
  const [st, setSt] = useState(null);
  const [setup, setSetup] = useState(null);
  const [code, setCode] = useState("");
  const [pw, setPw] = useState("");
  const [codes, setCodes] = useState(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { api("/api/auth/two-factor/").then(setSt).catch(() => {}); }, []);
  if (!st) return null;

  const post = async (body) => {
    setBusy(true); setMsg("");
    try { return await api("/api/auth/two-factor/", { method: "POST", body }); }
    catch (e) { setMsg(e.message); return null; }
    finally { setBusy(false); }
  };
  const start = async () => { const r = await post({ action: "setup" }); if (r) { setSetup(r); setCode(""); } };
  const enable = async () => {
    const r = await post({ action: "enable", code });
    if (r) { setSt(r); setSetup(null); setCodes(r.recovery_codes || null); setCode(""); }
  };
  const disable = async () => {
    const r = await post({ action: "disable", password: pw, code });
    if (r) { setSt(r); setCode(""); setPw(""); setCodes(null); }
  };

  return (
    <div data-tour="two-factor" className="neon-frame space-y-2 p-4">
      <h3 className="font-display text-lg font-bold text-white">🔐 Two-factor sign-in {st.enabled ? <span className="text-emerald-300">· on</span> : <span className="text-white/60">· off</span>}</h3>
      <p className="text-[13px] text-white/70">{st.note}</p>

      {codes && (
        <div className="space-y-1">
          <p className="text-[13px] font-bold text-mcz-gold">Save these recovery codes now. They are shown once.</p>
          <CopyBlock text={codes.join("\n")}><pre className="whitespace-pre-wrap text-sm text-white">{codes.join("\n")}</pre></CopyBlock>
        </div>
      )}

      {!st.enabled && !setup && (
        <button className="neon-btn" onClick={start} disabled={busy}>Set it up · free</button>
      )}

      {!st.enabled && setup && (
        <div className="space-y-2">
          <p className="text-[13px] text-white/80">In your authenticator app choose “enter a setup key”, and type this key (or open the link on this phone):</p>
          <CopyBlock text={setup.secret}><code className="break-all text-sm text-white">{setup.secret}</code></CopyBlock>
          <a className="text-[13px] text-mcz-cyan underline" href={setup.uri}>Open in my authenticator app</a>
          <input className="neon-input" inputMode="numeric" autoComplete="one-time-code" placeholder="Six-digit code from the app"
            value={code} onChange={(e) => setCode(e.target.value)} />
          <button className="neon-btn-primary" onClick={enable} disabled={busy || code.trim().length < 6}>Turn it on · free</button>
          <p className="text-[12px] text-white/60">Nothing changes about how you sign in until the code is confirmed.</p>
        </div>
      )}

      {st.enabled && (
        <div className="space-y-2">
          <p className="text-[13px] text-white/70">{st.recovery_left} recovery code{st.recovery_left === 1 ? "" : "s"} left.</p>
          <p className="text-[12px] text-white/60">To turn it off, enter your password and a current code (or a recovery code).</p>
          <input className="neon-input" type="password" autoComplete="current-password" placeholder="Password" value={pw} onChange={(e) => setPw(e.target.value)} />
          <input className="neon-input" autoComplete="one-time-code" placeholder="Code" value={code} onChange={(e) => setCode(e.target.value)} />
          <button className="neon-btn" onClick={disable} disabled={busy || !pw || !code.trim()}>Turn it off</button>
        </div>
      )}
      {msg && <p role="alert" className="text-sm text-mcz-ember">{msg}</p>}
    </div>
  );
}
