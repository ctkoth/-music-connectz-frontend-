import DateLink from "./DateLink.jsx";
import { useEffect, useRef, useState } from "react";
import { BarChart3, Download, Loader2 } from "lucide-react";
import { api } from "../api.js";
import { saveText } from "../download.js";
import { WINDOWS, barWidths, bucketLabel, clickLine, exportQuery, gainedLine, moreLine, pctText, reportQuery, windowLabel } from "../parcelReports.js";

// Parcel Primate results over a window, and a file of them. Everything here is the server's (parcel.py): counts of
// PEOPLE who clicked (never who), no open rate, a "best" that is which was clicked most and not which was good, a
// rate that is a dash when there was nothing to divide. Reading and downloading are free and say so on the control.

const URL = "/api/economy/parcel/";

export default function ParcelReports() {
  const [open, setOpen] = useState(false);
  const [win, setWin] = useState(30);
  const [d, setD] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState("");
  const ticket = useRef(0);

  // Loaded only once opened, and a slow old answer can never overwrite a newer window's.
  useEffect(() => {
    if (!open) return;
    const my = ++ticket.current;
    setBusy(true); setErr("");
    api(`${URL}report/${reportQuery(win)}`)
      .then((r) => { if (my === ticket.current) setD(r); })
      .catch((e) => { if (my === ticket.current) setErr(e.message); })
      .finally(() => { if (my === ticket.current) setBusy(false); });
  }, [open, win]);

  const download = async (file) => {
    setSaving(file); setErr("");
    try { saveText(await api(`${URL}export/${exportQuery(win, file)}`)); }
    catch (e) { setErr(e.message); }
    finally { setSaving(""); }
  };

  const t = d?.totals;
  const wide = d ? barWidths(d.buckets, "reached") : [];
  // The composer is on this same screen, so the jump is a scroll: a tab switch would leave and come back to the top.
  const lead = () => { try { document.querySelector('[data-tour="parcel-compose"]')?.scrollIntoView({ behavior: "smooth", block: "start" }); } catch { /* old browser */ } };

  return (
    <section className="space-y-2 rounded-xl border border-white/10 bg-black/30 p-3 text-xs" data-tour="parcel-reports">
      <button className="flex w-full flex-wrap items-center gap-1 text-left font-semibold" aria-expanded={open} onClick={() => setOpen(!open)}>
        <BarChart3 size={13} className="text-mcz-cyan" /> Results
        <span className="font-normal text-white/50">· how your sends did, and a file of them · free</span>
      </button>
      {open && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1" role="group" aria-label="Window">
            {WINDOWS.map((w) => (
              <button key={w} aria-pressed={win === w} onClick={() => setWin(w)}
                      className={`rounded-full border px-2 py-0.5 ${win === w ? "border-mcz-cyan text-mcz-cyan" : "border-white/20 text-white/70"}`}>
                {windowLabel(w)}
              </button>
            ))}
            {busy && <Loader2 className="animate-spin text-white/50" size={13} />}
          </div>

          {d && (
            <>
              <p className="leading-relaxed text-white/60">{d.note}</p>
              <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  ["Campaigns sent", t.campaigns],
                  ["People reached", t.reached],
                  ["People who clicked", t.clicked],
                  ["Click rate", pctText(t.pct)],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-lg bg-white/5 p-2">
                    <dt className="text-white/50">{k}</dt>
                    <dd className="text-lg font-bold text-white">{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="text-white/50">
                {t.with_links} of {t.campaigns} carried a link, so the rate counts only those. Reached is people who
                got a DM or email, once per campaign.
                {t.distinct_clicked ? ` ${t.distinct_clicked} different ${t.distinct_clicked === 1 ? "person" : "people"} clicked in all.` : ""}
              </p>

              {d.buckets && (
                <div>
                  <p className="mb-1 font-semibold text-white/80">People reached, by {d.unit}</p>
                  <ul className="space-y-1">
                    {d.buckets.map((b, i) => (
                      <li key={b.start} className="flex items-center gap-2">
                        <span className="w-20 shrink-0 text-white/55">{bucketLabel(b, d.unit)}</span>
                        <span className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
                          <span className="block h-full rounded-full bg-mcz-cyan" style={{ width: `${wide[i]}%` }} />
                        </span>
                        <span className="w-28 shrink-0 text-right text-white/75">{b.reached} · {b.clicked} clicked</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {d.best && (
                <p className="rounded-lg border border-white/10 p-2">
                  <b className="text-white">Clicked most:</b> {d.best.line}
                  <span className="mt-1 block text-white/50">{d.best_note}</span>
                </p>
              )}

              {d.campaigns.length ? (
                <ul className="space-y-1">
                  {d.campaigns.map((r) => (
                    <li key={r.id} className="space-y-0.5 rounded-lg border border-white/10 p-2">
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <b className="min-w-0 break-words text-white">{r.subject}</b>
                        <span className="text-white/50"><DateLink day={r.sent_at}>{new Date(r.sent_at).toLocaleDateString()}</DateLink> · {r.audience_label} · {r.doors.join(" + ")}</span>
                      </div>
                      <div className="flex flex-wrap items-baseline gap-x-3 text-white/70">
                        <span>{r.reached} reached</span>
                        <span>{clickLine(r)}</span>
                        <span className="font-semibold text-white">{pctText(r.pct)}</span>
                      </div>
                      {r.links.length > 0 && (
                        <ul className="text-white/50">
                          {r.links.map((l) => <li key={l.url} className="break-all">{l.people} · {l.url}</li>)}
                        </ul>
                      )}
                      <button className="re-link" onClick={lead}>Write another →</button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-white/55">Nothing sent {d.all ? "yet" : "in this window"}. Results appear here after a send.</p>
              )}
              {moreLine(d.more) && <p className="text-white/50">{moreLine(d.more)}</p>}

              <div className="space-y-0.5 text-white/65">
                <p>{d.followers.now} follower{d.followers.now === 1 ? "" : "s"} now. {gainedLine(d.followers)}{gainedLine(d.followers) ? "." : ""}</p>
                <p className="text-white/45">{d.followers.note}</p>
                {d.sequences.count > 0 && (
                  <p>Sequences: {d.sequences.on} of {d.sequences.count} on · {d.sequences.enrolled} {d.sequences.enrolled === 1 ? "person" : "people"} on them · {d.sequences.sent} step{d.sequences.sent === 1 ? "" : "s"} sent. <span className="text-white/45">{d.sequences.note}</span></p>
                )}
              </div>

              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  {d.exports.map((x) => (
                    <button key={x.format} className="neon-button !py-1 text-xs" disabled={!!saving || !t.campaigns} onClick={() => download(x.format)}>
                      {saving === x.format ? <Loader2 className="animate-spin" size={12} /> : <Download size={12} />} {x.label} · free
                    </button>
                  ))}
                </div>
                <p className="text-white/50">{d.export_note} {d.cost}</p>
              </div>
            </>
          )}
          {err && <p className="text-mcz-ember">{err}</p>}
        </div>
      )}
    </section>
  );
}
