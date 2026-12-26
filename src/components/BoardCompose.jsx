// Writing on a board: a new thread, or a reply. Files go up only when it is sent, so a draft somebody abandons stores nothing. What may go
// on, how many and every refusal are the server's; what it refuses is shown as it came and nothing typed is lost.
import { useRef, useState } from "react";
import { ImagePlus, Loader2, Send, X } from "lucide-react";
import { api } from "../api.js";
import CharLimit from "../CharLimit.jsx";
import { useCharLimit } from "../limits.js";
import { uploadBlob } from "../uploadWork.js";
import { completeMention, mentionQuery, suggestPeople } from "../sondayFields.js";
import { canPost, hasSomething, newThreadBody, pollBody } from "../boardz.js";

const kindOf = (f) => (f.type || "").split("/")[0];

export function Files({ files, onChange, max, onSay }) {
  const input = useRef(null);
  const add = (list) => {
    const ok = [...list].filter((f) => ["image", "audio", "video"].includes(kindOf(f)));
    if (ok.length < list.length) onSay("Boards take pictures, recordings and videos.");
    else if (files.length + ok.length > max) onSay(`Up to ${max} files on a post.`);
    onChange([...files, ...ok.map((f) => ({ blob: f, type: kindOf(f), title: f.name }))].slice(0, max));
  };
  return (
    <div className="space-y-1.5">
      <input ref={input} type="file" multiple accept="image/*,audio/*,video/*" className="hidden" aria-label="Add files"
             onChange={(e) => { const l = [...e.target.files]; e.target.value = ""; add(l); }} />
      {files.map((f, i) => (
        <p key={i} className="flex items-center gap-2 text-sm text-white/80">
          <span className="min-w-0 flex-1 truncate">{f.title || f.type}</span>
          <button type="button" aria-label={`Take ${f.title || "the file"} off`} className="p-2 text-white/60 hover:text-mcz-ember" onClick={() => onChange(files.filter((_, j) => j !== i))}><X size={14} /></button>
        </p>
      ))}
      {files.length < max && <button type="button" className="re-link inline-flex items-center gap-1.5 py-1 text-sm" onClick={() => input.current?.click()}><ImagePlus size={14} /> Add a file</button>}
    </div>
  );
}

/** Upload what isn't up yet. Each keeps its address as it lands, so trying again never sends one twice. */
export async function sendFiles(files, onChange) {
  const out = [...files];
  for (let i = 0; i < out.length; i++) {
    if (out[i].url) continue;
    const { url } = await uploadBlob(out[i].blob, out[i].type);
    out[i] = { type: out[i].type, title: out[i].title, url };
    onChange([...out]);
  }
  return out.map(({ url }) => ({ url }));
}

function Poll({ poll, onChange, rules }) {
  const set = (i, v) => onChange({ ...poll, options: poll.options.map((o, j) => (j === i ? v : o)) });
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold">Poll</legend>
      {poll.options.map((o, i) => (
        <input key={i} className="neon-input" placeholder={`Answer ${i + 1}`} aria-label={`Answer ${i + 1}`} maxLength={rules.option_max} value={o} onChange={(e) => set(i, e.target.value)} />
      ))}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        {poll.options.length < rules.max && <button type="button" className="re-link py-1" onClick={() => onChange({ ...poll, options: [...poll.options, ""] })}>Add an answer</button>}
        <label className="flex items-center gap-2 text-white/75">Runs for
          <select className="neon-input !w-auto !py-1" value={poll.days} onChange={(e) => onChange({ ...poll, days: Number(e.target.value) })}>
            {rules.days.map((d) => <option key={d} value={d}>{d === 1 ? "1 day" : `${d} days`}</option>)}
          </select>
        </label>
        <button type="button" className="re-link py-1" onClick={() => onChange(null)}>No poll</button>
      </div>
    </fieldset>
  );
}

/** A new thread. `board` fixed, or null to choose one. */
export function NewThread({ boards, board = "", draft = null, meta, onDone, onCancel }) {
  const [key, setKey] = useState(board);
  const [title, setTitle] = useState(draft?.title || "");
  const [d, setD] = useState({ body: draft?.body || "", files: draft?.files || [], about: draft?.about || "", poll: null });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const cl = useCharLimit();
  const max = meta.title_max || 120;
  const set = (p) => setD((x) => ({ ...x, ...p }));

  async function start(e) {
    e.preventDefault();
    setBusy(true); setMsg("");
    try {
      const items = await sendFiles(d.files, (files) => set({ files }));
      onDone(await api(`/api/economy/boardz/${key}/`, { method: "POST", body: newThreadBody(title, d, items) }));
    } catch (err) { setMsg(err.message); setBusy(false); }
  }
  return (
    <form onSubmit={start} className="neon-frame space-y-3 p-4" data-tour="boardz-new">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-lg font-bold">New thread</h3>
        <button type="button" className="p-2 text-white/60 hover:text-white" aria-label="Close" onClick={onCancel}><X size={16} /></button>
      </div>
      <label className="block text-sm text-white/75">Board
        <select className="neon-input" value={key} data-nomemo="true" onChange={(e) => setKey(e.target.value)}>
          <option value="">Pick a board…</option>
          {boards.map((b) => <option key={b.key} value={b.key}>{b.emoji} {b.label}</option>)}
        </select>
      </label>
      <input className="neon-input" placeholder="Title" value={title} maxLength={max} onChange={(e) => setTitle(e.target.value)} aria-label="Title" />
      <textarea className="neon-input" rows={4} placeholder="What do you want to say?" value={d.body}
                maxLength={cl.unlimited ? undefined : cl.limit} onChange={(e) => set({ body: cl.clamp(e.target.value) })} aria-label="Text" />
      <CharLimit cl={cl} value={d.body} />
      {d.about && (
        <p className="flex items-center gap-2 rounded-xl border border-white/10 p-2 text-sm">
          <span className="min-w-0 flex-1 truncate">With: {draft?.aboutTitle || "what you sent"}</span>
          <button type="button" className="re-link py-1" onClick={() => set({ about: "" })}>Take it off</button>
        </p>
      )}
      <Files files={d.files} max={meta.files_max || 4} onChange={(files) => set({ files })} onSay={setMsg} />
      {d.poll ? <Poll poll={d.poll} rules={meta.poll} onChange={(poll) => set({ poll })} />
        : meta.poll && <button type="button" className="re-link py-1 text-sm" onClick={() => set({ poll: { options: ["", ""], days: 7 } })}>Add a poll</button>}
      {d.poll && !pollBody(d.poll) && d.poll.options.filter((o) => o.trim()).length > 1 && <p className="text-sm text-mcz-gold">Two of those answers are the same.</p>}
      {msg && <p role="alert" className="text-sm text-mcz-gold">{msg}</p>}
      <button className="neon-btn-primary !w-auto px-5 py-2.5" disabled={busy || !key || !canPost(title, d, max)}>
        {busy ? <Loader2 className="animate-spin" size={15} /> : <Send size={15} />} {busy ? "Posting…" : "Post it · free"}
      </button>
    </form>
  );
}

/** A reply, or an edit of something already up (`edit`). */
export function Reply({ people = [], to = null, onClear, edit = null, max = 4, onSend, onCancel }) {
  const [body, setBody] = useState(edit?.body || "");
  const [files, setFiles] = useState(edit?.items || []);
  const [title, setTitle] = useState(edit?.title || "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const cl = useCharLimit();
  const names = suggestPeople(people, mentionQuery(body));

  async function go(e) {
    e.preventDefault();
    setBusy(true); setMsg("");
    try {
      const items = await sendFiles(files, setFiles);
      await onSend({ body: body.trim(), items, ...(edit?.title ? { title } : {}) });
      if (!edit) { setBody(""); setFiles([]); }
    } catch (err) { setMsg(err.message); }
    setBusy(false);
  }
  return (
    <form onSubmit={go} className="neon-frame space-y-2 p-3">
      {to && (
        <p className="flex items-center gap-2 text-sm text-white/70">
          <span className="min-w-0 flex-1 truncate">Answering {to.user ? `@${to.user}` : "a reply"}</span>
          <button type="button" className="p-2" aria-label="Answer the thread instead" onClick={onClear}><X size={14} /></button>
        </p>
      )}
      {edit?.title && <input className="neon-input" value={title} maxLength={120} aria-label="Title" onChange={(e) => setTitle(e.target.value)} />}
      <textarea className="neon-input" rows={3} placeholder="Reply" value={body} autoFocus={!!to || !!edit}
                maxLength={cl.unlimited ? undefined : Math.max(cl.limit, edit?.body?.length || 0)} onChange={(e) => setBody(e.target.value)} aria-label={edit ? "Text" : "Reply"} />
      {names.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {names.map((n) => <button key={n} type="button" className="pill" onClick={() => setBody(completeMention(body, n))}>@{n}</button>)}
        </div>
      )}
      <CharLimit cl={cl} value={body} />
      <Files files={files} max={max} onChange={setFiles} onSay={setMsg} />
      {msg && <p role="alert" className="text-sm text-mcz-gold">{msg}</p>}
      <div className="flex items-center gap-4">
        <button className="neon-btn-primary !w-auto px-5 py-2.5" disabled={busy || !(hasSomething({ body, files }) || edit?.keep)}>
          {busy ? <Loader2 className="animate-spin" size={15} /> : <Send size={15} />} {edit ? "Save" : "Reply · free"}
        </button>
        {onCancel && <button type="button" className="re-link py-2 text-sm" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
