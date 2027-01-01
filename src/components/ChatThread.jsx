// One chat, with a person or a group, laid out like the chat apps people already use. Decides nothing: the edit window left, Sent/Seen,
// the moods, the pin ceiling and every refusal are the server's (messages_view.py, chatz.py). Both send the same shape, so this draws both.
import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, Copy, FileDown, Flag, Forward, Loader2, Pencil, Pin, Reply, SmilePlus, Trash2, Users } from "lucide-react";
import { api } from "../api.js";
import MemberName from "../MemberName.jsx";
import MentionText, { useMentionHandlers } from "../MentionParser.jsx";
import { useCharLimit } from "../limits.js";
import { editedLabel } from "../ownerTools.js";
import { sizeLabel } from "../recorder.js";
import { playSound } from "../sound.js";
import { chatPath, dayLabel, joinMessages, messageTime, mmss, peopleLine, textBits } from "../chat.js";
import { chatKey, doubleTap, firstNew, newSince, passOn, pending, reacted, typingLine } from "../chatLive.js";
import usePulse from "../usePulse.js";
import { AboutCard } from "./BoardThread.jsx";
import { GroupPeople } from "./GroupPeople.jsx";
import MediaGallery from "./MediaGallery.jsx";
import MessageBox from "./MessageBox.jsx";

const PAGE = 60;
const DM = "/api/economy/messages/";

// A campaign's own copy holds links counted for (or stopping it for) the person it went to, so the sender can't press them by accident.
function Words({ text, mine }) {
  return textBits(text).map((b, i) => (b.url && mine && b.url.includes("/economy/parcel/") ? <span key={i} className="break-all">{b.url}</span> : b.url
    ? <a key={i} href={b.url} target="_blank" rel="noopener noreferrer nofollow" className="break-all text-mcz-cyan underline" onClick={(e) => e.stopPropagation()}>{b.url}</a>
    : <MentionText key={i} text={b.text} />));
}

function Parts({ m }) {
  const here = (m.items || []).filter((i) => !i.gone), docs = here.filter((i) => i.type === "file"), media = here.filter((i) => i.type !== "file");
  const gone = (m.items || []).filter((i) => i.gone);
  if (!m.items?.length && !m.about) return null;
  return (
    <div className="space-y-1.5 py-1" role="presentation" onClick={(e) => e.target.closest("a,button,audio,video") && e.stopPropagation()}>
      {media.length > 0 && <MediaGallery items={media} className={media.some((i) => i.type === "audio") ? "w-[min(17rem,70vw)]" : ""} />}
      {docs.map((f, i) => (
        <a key={i} href={f.url} className="flex items-center gap-2 rounded-xl border border-white/15 bg-black/20 p-2.5 hover:bg-black/40">
          <FileDown size={18} className="shrink-0 text-mcz-cyan" /><span className="min-w-0 flex-1 break-words">{f.title}</span><span className="shrink-0 text-xs text-white/60">{sizeLabel(f.size)}</span>
        </a>
      ))}
      {gone.map((f, i) => <p key={i} className="text-xs italic text-white/60">{f.title || "A file"} was deleted by the person who sent it.</p>)}
      {m.about && (m.about.gone ? <p className="text-xs italic text-white/60">{m.about.title}</p> : <AboutCard about={m.about} />)}
    </div>
  );
}

export default function ChatThread({ where, draft = null, spot = 0, unread = 0, people = [], onForward, onClose, onChange }) {
  const [d, setD] = useState(null);
  const [bad, setBad] = useState("");
  const [note, setNote] = useState("");
  const [quote, setQuote] = useState(null);
  const [editing, setEditing] = useState(null);
  const [moods, setMoods] = useState(null);     // message id whose full mood list is open
  const [sel, setSel] = useState(null);         // the tapped message, whose actions are showing
  const [tick, setTick] = useState(0);
  const [price, setPrice] = useState(null);
  const [who, setWho] = useState(false);
  const [back, setBack] = useState(false);
  const [going, setGoing] = useState([]);        // messages on their way
  const tapped = useRef(null);
  const [fresh, setFresh] = useState(null);      // where the "New" line goes, fixed when the chat is opened
  const [low, setLow] = useState(0);             // scrolled up: the newest message that had been seen
  const { goToProfile } = useMentionHandlers();
  const cl = useCharLimit();
  const list = useRef(null), atBottom = useRef(true), keep = useRef(0), landed = useRef(!spot);
  const group = !!where.chat, url = chatPath(where);
  const at = (q) => `${url}${group ? "?" : "&"}limit=${PAGE}${q}`;

  const load = useCallback(() => api(at("")).then((r) => {
    setTick(0);
    setD((cur) => (cur ? { ...r, messages: joinMessages(cur.messages, r.messages), more: cur.more } : r));
  }).catch((e) => setBad(e.message)), [url]);     // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);
  // The pulse says when something changed, about once a second; the slow read is for a pulse that was missed.
  const { typing, typed } = usePulse(where, load);
  useEffect(() => { const t = setInterval(() => document.hidden || load(), 30000); return () => clearInterval(t); }, [load]);
  useEffect(() => { const t = setInterval(() => setTick((x) => x + 1), 1000); return () => clearInterval(t); }, []);
  const ask = useCallback(() => { if (!group) api(`${DM}?cost_for=${encodeURIComponent(where.user)}`).then(setPrice).catch(() => {}); }, [group, where.user]);
  useEffect(() => { ask(); }, [ask]);

  const older = useCallback(async () => {
    const first = d?.messages?.[0]?.id;
    if (!first || back) return;
    setBack(true);
    keep.current = list.current?.scrollHeight || 0;
    try { const r = await api(at(`&before=${first}`)); setD((x) => ({ ...x, messages: joinMessages(r.messages, x.messages), more: r.more })); }
    catch (e) { setNote(e.message); keep.current = 0; }
    setBack(false);
  }, [d, back, url]);     // eslint-disable-line react-hooks/exhaustive-deps

  // Follow the newest message unless the reader has scrolled up, and stay put when older ones are added above.
  const count = (d?.messages?.length || 0) + going.length + (typing.length ? 0.5 : 0) + (d?.messages || []).filter((m) => Object.keys(m.reactions?.counts || {}).length).length / 1000;
  useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    if (keep.current) { el.scrollTop += el.scrollHeight - keep.current; keep.current = 0; } else if (atBottom.current && landed.current) el.scrollTop = el.scrollHeight;
  }, [count, who, fresh]);
  // A picture that loads late pushes the newest message off the bottom.
  const settle = () => { if (list.current && atBottom.current && landed.current) list.current.scrollTop = list.current.scrollHeight; };
  // The reactions and buttons open under a message, which is under the writing box when it is the last one.
  // Not before a second tap could have landed: moving the message under the finger would lose a double tap.
  useEffect(() => { if (!sel || sel === spot) return undefined; const t = setTimeout(() => document.getElementById(`msg-${sel}`)?.scrollIntoView({ block: "nearest" }), 380); return () => clearTimeout(t); }, [sel, moods, spot]);
  // A search result lands on its message, reading back until it is there.
  useEffect(() => {
    if (landed.current || !d) return;
    const el = document.getElementById(`msg-${spot}`);
    if (el) { landed.current = true; atBottom.current = false; el.scrollIntoView({ block: "center" }); setSel(spot); }
    else if (d.more && d.messages[0]?.id > spot) older();
    else { landed.current = true; settle(); }
  }, [d, spot, older]);

  useEffect(() => { if (d && fresh === null) setFresh(firstNew(d.messages, unread)); }, [d, fresh, unread]);
  const act = async (path, opts, after) => {
    setNote("");
    try { const r = await api(path, opts); after?.(r); await load(); } catch (e) { setNote(e.message || "That didn't work."); }
  };
  const one = (m) => (group ? `${url}m/${m.id}/` : `${DM}${m.id}/`);
  const post = (body) => ({ method: "POST", body });
  const show = (id, r) => setD((x) => ({ ...x, messages: x.messages.map((y) => (y.id === id ? { ...y, reactions: r } : y)) }));
  const react = async (m, mood) => {
    setMoods(null); setSel(null); setNote("");
    show(m.id, reacted(m.reactions, mood));
    try { await api(group ? one(m) : `${one(m)}react/`, post(group ? { react: mood } : { mood })); await load(); } catch (e) { show(m.id, m.reactions); setNote(e.message); }
  };
  const press = (m, shown) => {
    const now = Date.now();
    if (doubleTap(tapped.current, m.id, now)) { tapped.current = null; window.getSelection?.()?.removeAllRanges(); if (m.reactions?.mine !== "love") react(m, "love"); else setSel(null); return; }
    tapped.current = { id: m.id, at: now };
    setSel(shown ? null : m.id); setMoods(null);
  };
  const pin = (m) => { setSel(null); act(group ? one(m) : `${one(m)}pin/`, post({ pinned: !m.pinned })); };
  const report = (m) => window.confirm("Report this message? They are not told.") && act(group ? one(m) : `${one(m)}report/`, post(group ? { report: "other" } : { reason: "other" }), (r) => { setSel(null); setNote(r.note); });
  const remove = (m) => window.confirm("Delete this message for everybody?") && act(one(m), { method: "DELETE" }, () => { setSel(null); setD((x) => ({ ...x, messages: x.messages.map((y) => (y.id === m.id ? { ...y, deleted: true, body: "", items: [], about: null } : y)) })); });
  const saveEdit = () => act(group ? url : DM, post({ edit_id: editing.id, body: editing.draft }), () => setEditing(null));
  async function send(body, what) {
    atBottom.current = landed.current = true;
    const p = pending(body.body, { quote, ...what }), q = quote;
    setGoing((g) => [...g, p]); setQuote(null); setNote("");
    try {
      const r = await api(group ? url : DM, post({ ...(group ? {} : { to: where.user }), ...body, ...(q ? { reply_to: q.id } : {}) }));
      setD((x) => ({ ...x, messages: joinMessages(x.messages, [r]) }));
      playSound(r.cost_energy ? "energy_spend" : "message");
      ask(); onChange?.(); load();
    } catch (e) { setQuote((x) => x || q); throw e; } finally { setGoing((g) => g.filter((x) => x.id !== p.id)); }
  }

  const title = group ? d?.chat?.name || "Group chat" : `@${where.user}`;
  const head = (
    <div className="flex items-center gap-3 border-b border-white/10 p-3">
      <button type="button" className="p-2" aria-label={who ? "Back to the chat" : "Back to chats"} onClick={() => (who ? setWho(false) : onClose())}><ArrowLeft size={20} /></button>
      <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-mcz-purple/30 font-bold uppercase">{group ? <Users size={17} /> : where.user[0]}</span>
      {group ? (
        <button type="button" className="min-w-0 flex-1 text-left" aria-expanded={who} disabled={!d} onClick={() => setWho(!who)}>
          <span className="block truncate text-sm font-semibold">{title}</span>
          {d && <span className="block truncate text-xs text-white/65">{typingLine(typing, true) || peopleLine(d.chat.people.filter((p) => !p.asked).length)}{!typing.length && d.chat.muted ? ", muted" : ""}</span>}
        </button>
      ) : <button type="button" className="min-w-0 flex-1 truncate text-left text-sm font-semibold hover:underline" title={`View @${where.user}'s profile`} onClick={() => goToProfile(where.user)}>@{where.user}{typing.length > 0 && <span className="block text-xs font-normal text-mcz-cyan">typing…</span>}</button>}
    </div>
  );
  const frame = (inner) => <div className="fixed inset-x-0 bottom-0 top-[var(--mcz-addr,0px)] z-[60] flex flex-col bg-[#0b0912] lg:neon-frame lg:static lg:z-auto lg:h-[70vh]" data-tour="messagez-thread">{head}{inner}</div>;
  if (!d) return frame(bad ? <p role="alert" className="p-4 text-sm text-mcz-gold">{bad === "unknown user" ? `No member is called @${where.user}.` : bad}</p>
    : <p className="flex items-center gap-2 p-4 text-white/60"><Loader2 className="animate-spin" size={16} /> Loading…</p>);
  if (who) return frame(<GroupPeople chat={d.chat} people={people} onChange={(chat) => { setD((x) => ({ ...x, chat })); onChange?.(); }} onLeft={onClose} />);

  const emoji = Object.fromEntries((d.moods || []).map((m) => [m.key, m.emoji]));
  const groups = [...new Set((d.moods || []).map((m) => m.group))];
  const tool = "rounded-lg p-2 text-white/80 hover:bg-white/10";
  let lastDay = "", lastFrom = "";
  return frame(
    <>
      {d.pinned?.length > 0 && (
        <div className="max-h-24 overflow-y-auto border-b border-mcz-gold/30 px-3 py-1.5 text-xs">
          {d.pinned.map((m) => (
            <button key={m.id} type="button" className="block w-full truncate py-0.5 text-left" onClick={() => document.getElementById(`msg-${m.id}`)?.scrollIntoView({ block: "center" })}>📌 @{m.from}: {m.body || "a file"}</button>
          ))}
        </div>
      )}
      <div ref={list} className="min-h-0 flex-1 space-y-1 overflow-y-auto p-3" onLoadCapture={settle}
           onScroll={(e) => { const el = e.currentTarget; atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60; const last = d.messages[d.messages.length - 1]?.id || 0; setLow((x) => (atBottom.current ? 0 : x || last)); }}>
        {d.more && <p className="text-center"><button type="button" className="re-link py-2 text-sm" disabled={back} onClick={older}>{back ? "Loading…" : "Show older messages"}</button></p>}
        {d.messages.length === 0 && !going.length && <p className="pt-6 text-center text-sm text-white/60">{group ? "Nothing here yet. You see what is written from when you joined." : "No messages yet. Say hi below."}</p>}
        {d.messages.map((m) => {
          const left = m.mine && m.edit_seconds_left != null ? Math.max(0, m.edit_seconds_left - tick) : 0;
          const counts = m.reactions?.counts || {}, mine = m.reactions?.mine;
          const today = dayLabel(m.at), newDay = today !== lastDay, named = group && !m.mine && (newDay || lastFrom !== m.from);
          lastDay = today; lastFrom = m.from;
          const shown = sel === m.id;
          return (
            <Fragment key={m.id}>
              {m.id === fresh && <p className="flex items-center gap-2 py-1 text-xs text-mcz-gold" role="separator"><span className="h-px flex-1 bg-mcz-gold/40" />New<span className="h-px flex-1 bg-mcz-gold/40" /></p>}
              {newDay && <p className="py-2 text-center"><span className="rounded-full bg-white/10 px-3 py-0.5 text-[11px] text-white/70">{today}</span></p>}
              <div id={`msg-${m.id}`} className={`flex flex-col text-sm ${m.mine ? "items-end" : "items-start"}`}>
                {named && <span className="pb-0.5 pl-1 pt-2 text-xs"><MemberName username={m.from} bare /></span>}
                {m.deleted ? <p className="rounded-2xl border border-white/10 px-3 py-1.5 text-xs italic text-white/55">This message was deleted.</p>
                  : editing?.id === m.id ? (
                  <div className="w-full space-y-1">
                    <textarea className="neon-input" rows={2} value={editing.draft} aria-label="Edit your message" maxLength={cl.unlimited ? undefined : cl.limit} onChange={(e) => setEditing({ ...editing, draft: cl.clamp(e.target.value) })} />
                    <button type="button" className="pill" onClick={saveEdit}>Save</button>
                    <button type="button" className="pill ml-1" onClick={() => setEditing(null)}>Cancel</button>
                  </div>
                ) : (
                  <div className={`flex w-full items-center gap-1 ${m.mine ? "flex-row-reverse" : ""}`}>
                  <div role="button" tabIndex={0} aria-expanded={shown} onClick={() => press(m, shown)}
                       onKeyDown={(e) => e.key === "Enter" && e.target === e.currentTarget && setSel(shown ? null : m.id)}
                       className={`min-w-0 max-w-[85%] cursor-pointer break-words rounded-2xl px-3 py-1.5 ${m.mine ? "rounded-br-sm bg-mcz-purple/35" : "rounded-bl-sm bg-white/10"} ${m.id === spot ? "ring-1 ring-mcz-cyan" : ""}`}>
                    {m.reply_to && <p className="mb-1 line-clamp-2 border-l-2 border-mcz-cyan pl-2 text-xs text-white/65">@{m.reply_to.from}: {m.reply_to.body}</p>}
                    {m.media_url && (String(m.media_type).startsWith("video") ? <video controls src={m.media_url} className="max-w-full rounded" /> : <audio controls src={m.media_url} className="max-w-full" />)}
                    <Parts m={m} />
                    <span className="whitespace-pre-wrap">{m.pinned && "📌 "}<Words text={m.body} mine={m.mine} /></span>
                    <span className="ml-2 whitespace-nowrap text-[11px] text-white/55">
                      {editedLabel(m) && `${editedLabel(m)} · `}{messageTime(m.at)}
                      {m.mine && m.status && (m.status.seen > 0 ? <span className="ml-1 text-mcz-cyan">Seen by {m.status.seen}</span>
                        : m.status.state === "seen" ? <span className="ml-1 text-mcz-cyan" title={`Seen ${messageTime(m.status.at)}`}>✓✓</span> : <span className="ml-1" title="Sent">✓</span>)}
                    </span>
                  </div>
                  {!m.mine && <button type="button" className="grid h-10 w-9 shrink-0 place-items-center rounded-full text-white/45 hover:bg-white/10 hover:text-white" aria-label={`React to ${m.from}'s message`} title="React" onClick={() => { setSel(shown ? null : m.id); setMoods(null); }}><SmilePlus size={17} /></button>}
                  </div>
                )}
                {Object.keys(counts).length > 0 && !m.deleted && (
                  <p className="-mt-1 flex flex-wrap gap-1">
                    {Object.entries(counts).map(([k, n]) => <button key={k} type="button" aria-pressed={mine === k} aria-label={`${k}, ${n}. ${mine === k ? "Take yours off" : "Add yours"}`} className={`min-h-[30px] rounded-full border px-2.5 text-sm ${mine === k ? "border-mcz-cyan bg-mcz-cyan/20" : "border-white/15 bg-[#171321] hover:border-white/40"}`} onClick={() => react(m, k)}>{emoji[k]}{n > 1 && ` ${n}`}</button>)}
                  </p>
                )}
                {shown && !m.deleted && !editing && (
                  <div className="mt-1 max-w-full rounded-xl border border-white/10 bg-[#171321] p-1">
                    <div className="flex flex-wrap items-center text-lg">
                      {(d.quick_moods || []).map((k) => <button key={k} type="button" aria-label={`React ${k}`} className={`rounded-lg p-1.5 ${mine === k ? "bg-mcz-cyan/30" : "hover:bg-white/10"}`} onClick={() => react(m, k)}>{emoji[k]}</button>)}
                      <button type="button" className={`${tool} text-xs`} onClick={() => setMoods(moods === m.id ? null : m.id)}>More</button>
                    </div>
                    <div className="flex flex-wrap items-center">
                      <button type="button" className={tool} title="Reply" aria-label="Reply" onClick={() => { setQuote(m); setSel(null); }}><Reply size={17} /></button>
                      {m.body && <button type="button" className={tool} title="Copy" aria-label="Copy" onClick={() => navigator.clipboard?.writeText(m.body).then(() => { setNote("Copied."); setSel(null); }, () => setNote("Couldn't copy. Select the text by hand."))}><Copy size={17} /></button>}
                      {onForward && !String(m.body).includes("/economy/parcel/") && (m.body || (m.about && !m.about.gone)) && <button type="button" className={tool} title="Forward" aria-label="Forward this message" onClick={() => onForward(passOn(m))}><Forward size={17} /></button>}
                      <button type="button" className={tool} title={m.pinned ? "Unpin" : "Pin"} aria-label={m.pinned ? "Unpin" : "Pin"} onClick={() => pin(m)}><Pin size={17} /></button>
                      {!m.mine && <button type="button" className={tool} title="Report" aria-label="Report" onClick={() => report(m)}><Flag size={17} /></button>}
                      {m.mine && <button type="button" className={tool} title="Delete for everybody" aria-label="Delete for everybody" onClick={() => remove(m)}><Trash2 size={17} /></button>}
                      {m.mine && left > 0 && <button type="button" className={`${tool} inline-flex items-center gap-1 text-xs`} onClick={() => { setEditing({ id: m.id, draft: m.body }); setSel(null); }}><Pencil size={15} /> {left < 86400 * 30 ? `${mmss(left)} left to edit` : "Edit"}</button>}
                    </div>
                  </div>
                )}
                {moods === m.id && (
                  <div className="mt-1 max-h-40 w-full space-y-1 overflow-y-auto rounded border border-white/10 p-2">
                    {groups.map((g) => (
                      <p key={g}><span className="mr-1 text-[11px] text-white/60">{g}</span>
                        {d.moods.filter((x) => x.group === g).map((x) => <button key={x.key} type="button" title={x.label} className="p-1" onClick={() => react(m, x.key)}>{x.emoji}</button>)}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            </Fragment>
          );
        })}
        {going.map((m) => (
          <div key={m.id} className="flex flex-col items-end text-sm">
            <div className="max-w-[85%] break-words rounded-2xl rounded-br-sm bg-mcz-purple/25 px-3 py-1.5" role="status">
              {m.reply_to && <p className="mb-1 line-clamp-2 border-l-2 border-mcz-cyan pl-2 text-xs text-white/65">@{m.reply_to.from}: {m.reply_to.body}</p>}
              {m.going.map((g, i) => <p key={i} className="text-white/75">{g}</p>)}
              <span className="whitespace-pre-wrap">{m.body}</span><span className="ml-2 text-[11px] text-white/55">Sending…</span>
            </div>
          </div>
        ))}
        {typing.length > 0 && <p role="status" className="pt-1 text-xs text-white/65">{group ? typingLine(typing, true) : `@${typing[0]} is typing…`}</p>}
      </div>
      {low > 0 && <div className="relative"><button type="button" className="absolute bottom-2 right-3 flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/20 bg-[#171321] px-3 text-sm shadow-lg" aria-label="Go to the newest message" onClick={() => { atBottom.current = true; setLow(0); list.current.scrollTop = list.current.scrollHeight; }}>{newSince(d.messages, low) > 0 && `${newSince(d.messages, low)} new`}<ArrowDown size={17} /></button></div>}
      {note && <p role="status" className="px-3 pt-2 text-sm text-mcz-gold">{note}</p>}
      <MessageBox keep={chatKey(where)} to={title} rules={d.files} price={price} draft={draft} quote={quote} onUnquote={() => setQuote(null)} onSend={send} onType={typed} />
    </>);
}
