import { useEffect, useRef, useState } from "react";
import { ChevronDown, Trash2 } from "lucide-react";
import { api } from "../api.js";
import { asList } from "../shape.js";
import { canSaveNew, nextPrompt, quotaLine, saveBody, saveProblem, withPrompt, withTemplate } from "../journalStart.js";

// Something to write when the page is blank: today's prompt (the same for everybody, chosen by the date and never by
// what has been written) and templates (free starters, and the member's own). Decides nothing: the prompts, the
// starters, the plan's count and every refusal are /api/economy/journalz/prompts/ and /templates/. Nothing here
// overwrites what is already in the composer, and nothing counts how many prompts were answered.
export default function JournalStart({ title, body, tags, tagCap, clamp, setTitle, setBody, setTags, flash }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("prompt");
  const [prompts, setPrompts] = useState(null);
  const [tpl, setTpl] = useState(null);
  const [err, setErr] = useState("");
  const [cat, setCat] = useState("");
  const [shown, setShown] = useState(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const ticket = useRef(0);

  useEffect(() => {
    if (!open) return;
    const t = ++ticket.current;
    setErr("");
    api("/api/economy/journalz/prompts/").then((d) => { if (t === ticket.current) { setPrompts(d); setShown((s) => s || d.today); } })
      .catch((e) => { if (t === ticket.current) setErr(e.message || "Couldn't load the prompts."); });
    api("/api/economy/journalz/templates/").then((d) => { if (t === ticket.current) setTpl(d); })
      .catch((e) => { if (t === ticket.current) setErr(e.message || "Couldn't load the templates."); });
  }, [open]);

  const list = asList(prompts?.prompts).filter((p) => !cat || p.category === cat);
  const another = () => setShown(nextPrompt(list.length ? list : asList(prompts?.prompts), shown?.key));
  const usePrompt = (p) => { setBody(clamp(withPrompt(body, p.text))); flash("Prompt added — write under it."); };
  const useTemplate = (t) => {
    const next = withTemplate({ title, body, tags }, t, tagCap);
    setTitle(next.title.slice(0, 160)); setBody(clamp(next.body)); setTags(next.tags);
    flash(`“${t.name || t.title}” is in the entry — it stays private until you share it.`);
  };
  const problem = saveProblem(name, { title, body });
  const save = async () => {
    if (problem || busy) return;
    setBusy(true);
    try {
      const d = await api("/api/economy/journalz/templates/", { method: "POST", body: saveBody(name, { title, body, tags }) });
      setTpl(d); setName("");
      flash(d.created ? `Saved “${d.template.name}”.` : `Updated “${d.template.name}”.`);
    } catch (e) { flash(e.message || "Couldn't save that template."); } finally { setBusy(false); }
  };
  const drop = async (t) => {
    if (!window.confirm(`Delete the template “${t.name}”? Entries you made from it are untouched.`)) return;
    try { setTpl(await api(`/api/economy/journalz/templates/${t.id}/`, { method: "DELETE" })); } catch (e) { flash(e.message || "Couldn't delete it."); }
  };

  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5" data-tour="journalz-start">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}
              className="flex w-full items-center justify-between gap-2 text-left text-xs">
        <span className="font-semibold text-white/80">Stuck? Start from a prompt or a template <span className="text-emerald-300">· free</span></span>
        <ChevronDown size={14} className={`shrink-0 text-white/50 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="mt-2 space-y-2">
          <div role="tablist" className="flex flex-wrap gap-1.5">
            {[["prompt", "Prompts"], ["template", "Templates"]].map(([k, label]) => (
              <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                      className={`pill text-[11px] ${tab === k ? "!border-mcz-cyan/70 !text-white" : ""}`}>{label}</button>
            ))}
          </div>
          {err && <p role="alert" className="text-xs text-mcz-ember">{err}</p>}

          {tab === "prompt" && prompts && shown && (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1.5">
                <button className={`pill text-[11px] ${!cat ? "!border-mcz-cyan/70 !text-white" : ""}`} onClick={() => { setCat(""); setShown(prompts.today); }}>Today&apos;s</button>
                {asList(prompts.categories).map((c) => (
                  <button key={c.key} className={`pill text-[11px] ${cat === c.key ? "!border-mcz-cyan/70 !text-white" : ""}`}
                          onClick={() => { setCat(c.key); setShown(asList(prompts.prompts).find((p) => p.category === c.key) || shown); }}>{c.label}</button>
                ))}
              </div>
              <p className="rounded-lg bg-black/30 p-3 text-sm leading-relaxed text-white/90">{shown.text}</p>
              <div className="flex flex-wrap items-center gap-2">
                <button className="neon-btn-primary !w-auto px-3 py-1 text-xs" onClick={() => usePrompt(shown)}>Write about this · free</button>
                <button className="re-btn !w-auto px-3 py-1 text-xs" onClick={another}>Another</button>
              </div>
              <p className="text-[11px] text-white/50">{prompts.note}</p>
            </div>
          )}

          {tab === "template" && tpl && (
            <div className="space-y-2">
              <p className="re-label">Starters · free, not counted</p>
              <ul className="space-y-1">
                {asList(tpl.starters).map((t) => (
                  <li key={t.key} className="flex items-center gap-2 rounded-lg bg-white/5 px-2 py-1.5 text-xs">
                    <span className="min-w-0 flex-1 truncate">{t.name}</span>
                    <button className="re-link shrink-0" onClick={() => useTemplate(t)}>Use</button>
                  </li>
                ))}
              </ul>
              <p className="re-label">Yours <span className="font-normal text-white/50">· {quotaLine(tpl)}</span></p>
              {!asList(tpl.mine).length && <p className="text-xs text-white/50">None yet. Write a title and a body above, name it below, and it&apos;s one press to start from next time.</p>}
              <ul className="space-y-1">
                {asList(tpl.mine).map((t) => (
                  <li key={t.id} className="flex items-center gap-2 rounded-lg bg-white/5 px-2 py-1.5 text-xs">
                    <span className="min-w-0 flex-1 truncate">{t.name}</span>
                    <button className="re-link shrink-0" onClick={() => useTemplate(t)}>Use</button>
                    <button className="shrink-0 text-white/55 hover:text-mcz-ember" aria-label={`Delete the template ${t.name}`} onClick={() => drop(t)}><Trash2 size={12} /></button>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center gap-2">
                <input className="neon-input !w-40 !py-1 text-xs" placeholder="Name this entry as a template" maxLength={40}
                       aria-label="Template name" value={name} onChange={(e) => setName(e.target.value)} />
                <button className="re-btn !w-auto px-3 py-1 text-xs" disabled={!!problem || busy || !canSaveNew(tpl, name)} onClick={save}
                        title={problem || ""}>Save the entry as a template · free</button>
              </div>
              {name.trim() && problem && <p className="text-[11px] text-mcz-gold">{problem}</p>}
              {!canSaveNew(tpl, name) && (
                <p className="text-[11px] text-mcz-gold">Your plan keeps {tpl.limit} of your own. Every one stays and you can save over one by its name; a new name is held{tpl.next_tiers ? ` — ${tpl.next_tiers}` : ""}.</p>
              )}
              <p className="text-[11px] text-white/50">{tpl.note}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
