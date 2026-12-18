// OCC's editor, console, search, TellZ and GitZ. Each is a plain screen over
// rows OCC already keeps; every rule, limit and refusal is the server's
// (apps/economy/occ_more.py) and shown unreworded. Free to use at every tier
// except TellZ (Premium) and GitZ (StatZ), which say why instead of hiding.
import { useCallback, useEffect, useState } from "react";
import { api } from "../../api.js";
import { asList } from "../../shape.js";
import { goToSpot } from "../../goto.js";
import { ENERGY, MONEY } from "../../resources.js";

const BTN = "rounded-lg border border-white/15 px-2 py-1 text-[11px] text-white/80 hover:bg-white/5 disabled:opacity-40";
// A refusal's detail must be text: rendering an object as a React child takes the whole screen down.
const msgOf = (e) => {
  const d = e?.data?.detail;
  const t = typeof d === "string" ? d : (d && typeof d.detail === "string" ? d.detail : "");
  return t || e?.message || "Something went wrong.";
};

function Card({ "data-tour": tour, title, note, children }) {
  return (
    <div className="re-card space-y-2" data-tour={tour}>
      <div className="re-label">{title}</div>
      {note && <p className="text-[10px] leading-relaxed text-white/50">{note}</p>}
      {children}
    </div>
  );
}

export function OccEditor() {
  const [project, setProject] = useState("main");
  const [files, setFiles] = useState(null);
  const [info, setInfo] = useState(null);
  const [path, setPath] = useState("");
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");

  const load = useCallback(() => {
    api(`/api/economy/occ/files/?project=${encodeURIComponent(project)}`)
      .then((r) => { setFiles(asList(r?.files)); setInfo(r); })
      .catch(() => setFiles(null));
  }, [project]);
  useEffect(() => { load(); }, [load]);

  const open = (p) => api(`/api/economy/occ/files/?project=${encodeURIComponent(project)}&path=${encodeURIComponent(p)}`)
    .then((r) => { setPath(r.path); setText(r.content); setMsg(""); })
    .catch((e) => setMsg(msgOf(e)));
  const save = () => api("/api/economy/occ/files/", { method: "PUT", body: { project, path, content: text } })
    .then(() => { setMsg("Saved."); load(); window.dispatchEvent(new Event("occ-files-changed")); }).catch((e) => setMsg(msgOf(e)));
  const del = () => window.confirm(`Delete ${path}? This cannot be undone.`) && api(
    `/api/economy/occ/files/?project=${encodeURIComponent(project)}&path=${encodeURIComponent(path)}`, { method: "DELETE" })
    .then(() => { setPath(""); setText(""); setMsg("Deleted."); load(); window.dispatchEvent(new Event("occ-files-changed")); }).catch((e) => setMsg(msgOf(e)));

  if (files === null) return null;
  return (
    <Card data-tour="occ-editor" title="👁️‍🗨️ Code editor"
          note={`Free. Your files are kept here, per project (${files.length} of ${info?.limit?.toLocaleString?.() ?? "?"} on your plan). Only a new file is refused past the count.`}>
      <input className="neon-input w-full" value={project} onChange={(e) => setProject(e.target.value)} aria-label="Project" />
      <div className="flex flex-wrap gap-1">
        {files.map((f) => (
          <button key={f.path} className={`pill !text-[10px] ${f.path === path ? "!border-mcz-cyan" : ""}`} onClick={() => open(f.path)}>{f.path}</button>
        ))}
        <button className={BTN} onClick={() => { setPath(""); setText(""); setMsg(""); }}>+ New file</button>
      </div>
      <input className="neon-input w-full" placeholder="path, e.g. src/main.py" value={path} onChange={(e) => setPath(e.target.value)} />
      <textarea className="neon-input h-48 w-full font-mono text-[11px]" spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="flex items-center gap-2">
        <button className={BTN} disabled={!path} onClick={save}>Save · free</button>
        <button className={BTN} disabled={!path} onClick={del}>Delete</button>
        {msg && <span role="status" className="text-[11px] text-white/70">{msg}</span>}
      </div>
    </Card>
  );
}

export function OccConsole() {
  const [lines, setLines] = useState(null);
  useEffect(() => { api("/api/economy/occ/console/").then((r) => setLines(asList(r?.lines))).catch(() => setLines(null)); }, []);
  if (lines === null) return null;
  return (
    <Card data-tour="occ-console" title="🖥️ Output / Console" note="What OCC printed for your finished runs, newest first. Free.">
      {lines.length === 0 && <p className="text-[11px] text-white/60">Nothing printed yet. Run something in the sandbox and its output lands here.</p>}
      {lines.map((l) => (
        <div key={l.id} className="rounded-lg border border-white/10 p-2">
          <p className="text-[11px] text-white/70">{l.title} · {l.status}{l.run_seconds ? ` · ${l.run_seconds}s` : ""}</p>
          <pre className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap text-[11px] text-white/85">{l.output}</pre>
        </div>
      ))}
    </Card>
  );
}

export function OccSearch() {
  const [q, setQ] = useState("");
  const [rows, setRows] = useState(null);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    if (q.trim().length < 2) { setRows(null); setMsg(""); return undefined; }
    const t = setTimeout(() => {
      api(`/api/economy/occ/search/?q=${encodeURIComponent(q.trim())}`)
        .then((r) => { setRows(asList(r?.results)); setMsg(""); }).catch((e) => setMsg(msgOf(e)));
    }, 300);
    return () => clearTimeout(t);
  }, [q]);
  return (
    <Card data-tour="occ-search" title="🔍 Search" note="Your tasks, work, files and posts in one search. Your own only. Free.">
      <input className="neon-input w-full" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
      {msg && <p className="text-[11px] text-mcz-ember">{msg}</p>}
      {rows && rows.length === 0 && <p className="text-[11px] text-white/60">Nothing matches.</p>}
      {rows && rows.map((r) => (
        <button key={`${r.kind}${r.id}`} className="block w-full rounded-lg border border-white/10 px-2 py-1 text-left text-[11px] text-white/80 hover:bg-white/5"
                onClick={() => goToSpot(r.open_in, r.target || "")}>
          <span className="pill !text-[9px] mr-1">{r.kind}</span>{r.title}
        </button>
      ))}
    </Card>
  );
}

export function Tellz() {
  const [tab, setTab] = useState("");
  const [data, setData] = useState(undefined);
  useEffect(() => {
    api(`/api/economy/occ/tellz/${tab ? `?tab=${encodeURIComponent(tab)}` : ""}`)
      .then(setData).catch((e) => setData({ locked: msgOf(e), entries: [] }));
  }, [tab]);
  if (data === undefined) return null;
  return (
    <Card data-tour="occ-tellz" title="🗣️ TellZ" note="What you put in: prompts you gave OCC and posts you made. Premium.">
      {data.locked ? <p className="text-[11px] text-mcz-ember">{data.locked}</p> : (
        <>
          <select className="neon-input" data-nomemo="true" value={tab} onChange={(e) => setTab(e.target.value)} aria-label="Tab">
            <option value="">All tabs</option>
            <option value="chat">Chat</option>
            <option value="run">Sandbox</option>
          </select>
          {asList(data.entries).length === 0 && <p className="text-[11px] text-white/60">Nothing yet.</p>}
          {asList(data.entries).map((e) => (
            <button key={`${e.kind}${e.id}`} className="block w-full rounded-lg border border-white/10 px-2 py-1 text-left text-[11px] text-white/80 hover:bg-white/5"
                    onClick={() => goToSpot(e.open_in, e.target || "")}>
              <span className="pill !text-[9px] mr-1">{e.kind}</span>{e.text}
            </button>
          ))}
        </>
      )}
    </Card>
  );
}

export function Gitz() {
  const [d, setD] = useState(undefined);
  const [msgText, setMsgText] = useState("");
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const load = useCallback(() => api("/api/economy/occ/gitz/").then(setD).catch((e) => setD({ locked: msgOf(e) })), []);
  useEffect(() => { load(); }, [load]);
  // A file saved or deleted in the editor changes what is uncommitted.
  useEffect(() => { window.addEventListener("occ-files-changed", load); return () => window.removeEventListener("occ-files-changed", load); }, [load]);
  const act = (body, ok) => api("/api/economy/occ/gitz/", { method: "POST", body })
    .then(() => { setNote(ok); load(); }).catch((e) => setNote(msgOf(e)));
  if (d === undefined) return null;
  if (d.locked) return <Card data-tour="occ-gitz" title="🔀 GitZ"><p className="text-[11px] text-mcz-ember">{d.locked}</p></Card>;
  const ch = d.changes || {};
  const n = asList(ch.added).length + asList(ch.changed).length + asList(ch.removed).length;
  return (
    <Card data-tour="occ-gitz" title="🔀 GitZ" note={`${d.note} Each commit and branch is also a task in TaskZ. StatZ.`}>
      <p className="text-[11px] text-white/80">Branch <b>{d.branch}</b> · {n} uncommitted change{n === 1 ? "" : "s"}</p>
      {n > 0 && <p className="text-[10px] text-white/60">
        {[...asList(ch.added).map((p) => `+ ${p}`), ...asList(ch.changed).map((p) => `~ ${p}`), ...asList(ch.removed).map((p) => `− ${p}`)].join(" · ")}
      </p>}
      <div className="flex gap-1">
        <input className="neon-input flex-1" placeholder="Commit message" value={msgText} onChange={(e) => setMsgText(e.target.value)} />
        <button className={BTN} disabled={!msgText.trim()} onClick={() => act({ action: "commit", message: msgText }, "Committed.")}>Commit · free</button>
      </div>
      <div className="flex gap-1">
        <input className="neon-input flex-1" placeholder="Branch name" value={name} onChange={(e) => setName(e.target.value)} />
        <button className={BTN} disabled={!name.trim()} onClick={() => act({ action: "branch", name }, "Branch made.")}>New branch</button>
      </div>
      <div className="flex flex-wrap gap-1">
        {asList(d.branches).filter((b) => b !== d.branch).map((b) => (
          <button key={b} className={BTN} onClick={() => {
            if (n > 0 && !window.confirm(`Switching to ${b} overwrites your ${n} uncommitted change(s). Continue?`)) return;
            act({ action: "checkout", name: b, force: n > 0 }, `On ${b}.`);
          }}>Switch to {b}</button>
        ))}
      </div>
      {note && <p role="status" className="text-[11px] text-white/70">{note}</p>}
      {asList(d.commits).map((c) => (
        <p key={c.id} className="text-[11px] text-white/70">● {c.message} <span className="text-white/40">· {c.files} files</span></p>
      ))}
    </Card>
  );
}

const dollars = (c) => `$${(Number(c || 0) / 100).toFixed(2)}`;

/** Buy Energy with wallet money. The price (-) and the gain (+) sit on each button before it is
 *  pressed; every number, the rule and the refusals are the server's (energy_buy.py). Only Energy
 *  is sold this way. SpinaZ is earned, never bought. */
export function BuyEnergy() {
  const [q, setQ] = useState(undefined);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => api("/api/economy/energy/buy/").then(setQ).catch(() => setQ(null)), []);
  useEffect(() => { load(); }, [load]);
  if (!q) return null;                         // an older server, or a failed read: no card, no guess
  const packs = [1, 5, 10].map((n) => n * q.pack).filter((e) => e >= q.min && e <= q.max);
  const priceOf = (e) => (e / q.pack) * q.cents_per_100;
  const buy = (e) => {
    setBusy(true);
    api("/api/economy/energy/buy/", { method: "POST", body: { energy: e } })
      .then((r) => { setNote(`Bought ${r.bought.toLocaleString()} ${ENERGY} for ${dollars(r.paid_cents)}.`); load(); })
      .catch((err) => setNote(msgOf(err))).finally(() => setBusy(false));
  };
  return (
    <Card data-tour="occ-buyenergy" title={`${ENERGY} Buy Energy`}
          note={`${q.note} You have ${dollars(q.balance_cents)} ${MONEY} and ${Number(q.balance_energy).toLocaleString()} ${ENERGY}.`}>
      <div className="flex flex-wrap gap-1">
        {packs.map((e) => {
          const price = priceOf(e);
          return (
            <button key={e} className={BTN} disabled={busy || price > q.balance_cents} onClick={() => buy(e)}>
              <span className="text-mcz-ember">{"\u2212"}{dollars(price)} {MONEY}</span>{" "}
              <span className="text-emerald-300">+{e.toLocaleString()} {ENERGY}</span>
            </button>
          );
        })}
      </div>
      {packs.some((e) => priceOf(e) > q.balance_cents) && (
        <p className="text-[10px] text-white/50">A pack your balance cannot cover is greyed out; nothing is charged for it.</p>
      )}
      {q.topup?.better && (
        <p className="text-[10px] text-white/60">On your plan, adding funds gives you {Number(q.topup.energy_per_dollar).toLocaleString()} {ENERGY} per dollar, which is more than buying here.</p>
      )}
      {note && <p role="status" className="text-[11px] text-white/70">{note}</p>}
    </Card>
  );
}
