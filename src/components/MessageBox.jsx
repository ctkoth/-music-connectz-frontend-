// Writing a message: words, files, a voice message and something made here. Files go up only when it is sent, and each keeps its address
// as it lands, so a second try never sends one twice. What may go on and every refusal are the server's (msgparts.py).
import { useEffect, useRef, useState } from "react";
import { Loader2, Mic, Paperclip, Send, Square, X } from "lucide-react";
import CharLimit from "../CharLimit.jsx";
import { useCharLimit } from "../limits.js";
import { kindOfFile, mmss } from "../chat.js";
import { openInput } from "../inputChoice.js";
import { bestMime, mediaError, micWords, releaseRecorder, sizeLabel } from "../recorder.js";
import { uploadBlob } from "../uploadWork.js";
import { ENERGY } from "../resources.js";
import ShrinkIt from "./ShrinkIt.jsx";

const VOICE_MAX = 600;          // seconds
const WORD = { image: "Picture", audio: "Recording", video: "Video", file: "File" };

function Attached({ f, onChange, onRemove }) {
  const [url, setUrl] = useState(f.url || "");
  useEffect(() => {
    if (!f.blob) return undefined;
    const u = URL.createObjectURL(f.blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [f.blob]);
  return (
    <div className="space-y-1.5 rounded-xl border border-white/10 bg-white/[0.04] p-2">
      <div className="flex items-center gap-2 text-sm">
        {f.type === "image" && url && <img src={url} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" />}
        {f.voice ? <audio controls src={url} className="h-10 min-w-0 flex-1" />
          : <span className="min-w-0 flex-1 truncate">{f.title || WORD[f.type]}{f.blob ? <span className="text-white/55"> · {sizeLabel(f.blob.size)}</span> : ""}</span>}
        <button type="button" className="shrink-0 p-2 text-white/60 hover:text-mcz-ember" aria-label={`Take ${f.title || "it"} off`} onClick={onRemove}><X size={16} /></button>
      </div>
      {f.blob && !f.voice && f.type !== "file" && <ShrinkIt file={f.blob} kind={f.type} onFile={(blob) => onChange({ ...f, blob, title: blob.name || f.title })} />}
    </div>
  );
}

export default function MessageBox({ to, rules, price, draft = null, quote = null, onUnquote, onSend }) {
  const [body, setBody] = useState(draft?.body || "");
  const [files, setFiles] = useState(draft?.files || []);
  const [about, setAbout] = useState(draft?.about || "");
  const [rec, setRec] = useState(null);            // seconds, while recording
  const [busy, setBusy] = useState("");
  const [say, setSay] = useState("");
  const cl = useCharLimit();
  const input = useRef(null), box = useRef(null), mr = useRef(null), gone = useRef(false);
  const max = rules?.max || 0;

  useEffect(() => { gone.current = false; return () => { gone.current = true; releaseRecorder(mr.current); }; }, []);
  useEffect(() => {
    if (rec == null) return undefined;
    const t = setInterval(() => setRec((s) => (s == null ? s : s + 1)), 1000);
    return () => clearInterval(t);
  }, [rec == null]);        // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (rec >= VOICE_MAX) mr.current?.stop(); }, [rec]);
  useEffect(() => { if (quote) box.current?.focus(); }, [quote]);
  // The box grows with what is written, to about six lines.
  useEffect(() => { const el = box.current; if (el) { el.style.height = "auto"; el.style.height = `${Math.min(160, el.scrollHeight + 2)}px`; } }, [body, rec == null]);        // eslint-disable-line react-hooks/exhaustive-deps

  function add(list) {
    setSay(files.length + list.length > max ? `Up to ${max} files on a message.` : "");
    setFiles([...files, ...list.map((blob) => ({ blob, type: kindOfFile(blob), title: blob.name || "" }))].slice(0, max));
  }
  async function record() {
    setSay("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") return setSay(micWords("notfound"));
    if (files.length >= max) return setSay(`Up to ${max} files on a message.`);
    let stream;
    try { stream = await openInput(); } catch (e) { return setSay(micWords(mediaError(e).why)); }
    if (gone.current) return stream.getTracks().forEach((t) => t.stop());
    const mime = bestMime(false), parts = [];
    const r = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    mr.current = r;
    r.ondataavailable = (e) => e.data.size && parts.push(e.data);
    r.onerror = () => setSay("The recording stopped. Try again.");
    r.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      setRec(null);
      if (r.dropped) return;
      const type = (r.mimeType || "audio/webm").split(";")[0];
      const blob = new File(parts, `Voice message.${type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm"}`, { type });
      if (!blob.size) return setSay("Nothing was recorded. Check the microphone and try again.");
      setFiles((x) => [...x, { blob, type: "audio", title: blob.name, voice: true }]);
    };
    r.start(1000);
    setRec(0);
  }
  async function send(e) {
    e?.preventDefault();
    if (busy || rec != null || !(body.trim() || files.length || about)) return;
    setSay("");
    const out = [...files], left = out.filter((f) => !f.url).length;
    try {
      for (let i = 0, n = 0; i < out.length; i++) {
        if (out[i].url) continue;
        setBusy(left > 1 ? `Sending file ${++n} of ${left}…` : "Sending…");
        const { url } = await uploadBlob(out[i].blob, out[i].type);
        out[i] = { ...out[i], url };
        setFiles([...out]);
      }
      setBusy("Sending…");
      await onSend({ body: body.trim(), ...(out.length ? { items: out.map(({ url }) => ({ url })) } : {}), ...(about ? { about } : {}) });
      setBody(""); setFiles([]); setAbout("");
    } catch (err) { setSay(err.message); }
    setBusy("");
    box.current?.focus();
  }
  const icon = "shrink-0 rounded-xl p-3 text-white/70 hover:bg-white/10 hover:text-white disabled:opacity-40";
  return (
    <form onSubmit={send} className="space-y-2 border-t border-white/10 p-3" data-tour="messagez-compose">
      {say && <p role="alert" className="text-sm text-mcz-gold">{say}</p>}
      {quote && (
        <p className="flex items-center gap-2 border-l-2 border-mcz-cyan pl-2 text-sm text-white/70">
          <span className="min-w-0 flex-1 truncate">Replying to @{quote.from}: {quote.body || "a file"}</span>
          <button type="button" className="p-2" aria-label="Don't reply to it" onClick={onUnquote}><X size={14} /></button>
        </p>
      )}
      {about && (
        <p className="flex items-center gap-2 rounded-xl border border-mcz-cyan/30 bg-mcz-cyan/[0.06] px-3 text-sm">
          <span className="min-w-0 flex-1 truncate">With: {draft?.aboutTitle}</span>
          <button type="button" className="p-2" aria-label="Take it off" onClick={() => setAbout("")}><X size={14} /></button>
        </p>
      )}
      {files.length > 0 && (
        <div className="max-h-52 space-y-1.5 overflow-y-auto">
          {files.map((f, i) => <Attached key={f.url || i} f={f} onRemove={() => setFiles(files.filter((_, j) => j !== i))} onChange={(x) => setFiles((l) => l.map((y, j) => (j === i ? x : y)))} />)}
          <p className="text-xs text-white/60">{rules?.note}</p>
        </div>
      )}
      {rec != null ? (
        <div className="flex items-center gap-3">
          <span className="flex flex-1 items-center gap-2 text-sm" role="status"><span className="h-2.5 w-2.5 animate-pulse rounded-full bg-mcz-ember" /> Recording {mmss(rec)}</span>
          <button type="button" className="re-link p-2 text-sm" onClick={() => { mr.current.dropped = true; mr.current.stop(); }}>Throw away</button>
          <button type="button" className="neon-btn-primary !w-auto" onClick={() => mr.current?.stop()}><Square size={15} /> Done</button>
        </div>
      ) : (
        <div className="flex items-end gap-1">
          <input ref={input} type="file" multiple className="hidden" aria-label="Add files" onChange={(e) => { const l = [...e.target.files]; e.target.value = ""; add(l); }} />
          {max > 0 && <button type="button" className={icon} aria-label="Add files" title="Add files" disabled={!!busy || files.length >= max} onClick={() => input.current?.click()}><Paperclip size={19} /></button>}
          {max > 0 && <button type="button" className={icon} aria-label="Record a voice message" title="Record a voice message" disabled={!!busy} onClick={record}><Mic size={19} /></button>}
          <textarea ref={box} className="neon-input flex-1 resize-none" rows={1} value={body} placeholder="Message" aria-label={`Message ${to}`} maxLength={cl.unlimited ? undefined : cl.limit}
                    onChange={(e) => setBody(cl.clamp(e.target.value))}
                    // Enter sends, Shift+Enter breaks the line. isComposing: Enter confirms a character in Japanese or Chinese.
                    onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) send(e); }} />
          <button className="neon-btn-primary ml-1 !w-auto shrink-0" disabled={!!busy || !(body.trim() || files.length || about)} aria-label="Send">
            {busy ? <Loader2 className="animate-spin" size={16} /> : <Send size={16} />}
            {price?.cost_energy > 0 && <span className="text-mcz-ember">−{price.cost_energy} {ENERGY}</span>}
          </button>
        </div>
      )}
      {busy && files.length > 0 && <p role="status" className="text-xs text-white/70">{busy}</p>}
      <CharLimit cl={cl} value={body} />
      {price?.cost_energy > 0 && <p className="text-xs text-white/65">The first message to somebody new costs {price.cost_energy} {ENERGY}. You have {price.energy}. Once they answer, it's free. Not sent means not charged.</p>}
    </form>
  );
}
