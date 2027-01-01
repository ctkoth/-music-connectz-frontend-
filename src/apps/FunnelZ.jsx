// FunnelZ — the join funnel, measured. Owner-only, because it's real visitor
// data and nobody but the owner needs to see it; the server enforces that
// (GET /api/auth/funnel/summary/ is IsAuthenticated + is_owner) and this
// component just doesn't bother calling it — or showing anything — for
// anyone else. See apps/economy/models.py FunnelEvent on the backend: real
// counts of real events only, never a fabricated number.
import TabOpens from "../components/TabOpens.jsx";
import AnswersCard from "../components/AnswersCard.jsx";
import MemberPaths from "../components/MemberPaths.jsx";
import ChartSharing from "../components/ChartSharing.jsx";
import OwnerPurchases from "../components/OwnerPurchases.jsx";
import ShareStats from "../components/ShareStats.jsx";
import { useEffect, useState } from "react";
import { Loader2, Lock } from "lucide-react";
import { api } from "../api.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { IconImg } from "../IconImg.jsx";
import { goToSpot } from "../goto.js";
import OfferCatalog from "./OfferCatalog.jsx";
import { anonId } from "../track.js";

const DAY_OPTIONS = [7, 14, 30, 90];

// The three rates the whole platform turns on, pinned above everything else.
//
// Eleven step rows are a detail tab: which of the three doors is shut is the
// decision, and reading it off the rows means doing arithmetic every time —
// which is how a funnel gets looked at once and never again. The server
// computes them (`headline`); this only renders.
// The one number to watch before launch. Lean Analytics' rule: at any stage there is one metric that matters, and the
// rest are context. Before strangers reliably get a score nothing downstream (accounts, offers, retention) can move,
// so it is trial opened → scored, read straight off the headline row the server computed. It decides nothing.
function StageMetric({ rows }) {
  const r = (rows || []).find((x) => x.key === "try_scored");
  if (!r) return null;
  return (
    <div className="re-card space-y-1 border-mcz-cyan/40" data-tour="funnelz-stage-metric">
      <p className="text-[10px] uppercase tracking-widest text-mcz-cyan">The number to watch right now</p>
      <p className="font-display text-4xl font-extrabold text-white">
        {r.pct == null ? "—" : `${r.pct}%`}
        <span className="ml-2 text-sm font-normal text-white/60">{r.to.toLocaleString()} of {r.from.toLocaleString()} trial browsers got a score</span>
      </p>
      <p className="text-[11px] leading-relaxed text-white/60">
        Until strangers get a score, nothing after it can move: accounts, offers and return visits all sit downstream.
        The rows below are context. {r.pct == null ? "Nobody has opened a trial in this window, so there is nothing to measure yet." : ""}
      </p>
      <p className="text-[11px] text-white/45">Week-2 return is the next stage metric, but it is not measured yet, so it is not shown.</p>
    </div>
  );
}

function Headline({ rows }) {
  if (!rows?.length) return null;
  return (
    <div className={`grid gap-3 ${rows.length > 3 ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-3"}`}>
      {rows.map((r) => (
        <div key={r.key} className="re-card space-y-1">
          <p className="text-[10px] uppercase tracking-widest text-white/55">{r.label}</p>
          {/* `pct` is null when nobody reached the top of the step. A 0%
              against no visitors reads as a broken product; it is an empty
              measurement, and the two need opposite responses. */}
          <p className={`font-display text-3xl font-extrabold ${
            r.pct == null ? "text-white/25"
              : r.pct >= 35 ? "text-emerald-300"
                : r.pct >= 10 ? "text-mcz-gold" : "text-mcz-ember"}`}>
            {r.pct == null ? "—" : `${r.pct}%`}
          </p>
          {/* The denominator travels with the rate. 100% of two people is not
              a working funnel, and a bare percentage cannot say so. */}
          <p className="text-[11px] text-white/60">
            {r.to.toLocaleString()} of {r.from.toLocaleString()}
          </p>
          <p className="text-[11px] leading-relaxed text-white/50">{r.note}</p>
        </div>
      ))}
    </div>
  );
}

// A link with ?src= already on it. "Where they came from" has been empty
// because tagging a link meant typing a query string by hand every time.
// The slug rule is the server's (`_SRC_OK`: lowercase letters, digits, - and
// _, 24 at most), applied here so what is copied is what will be recorded.
const SRC_DOORS = [["/try/singz", "SingZ trial"], ["/try/rapz", "RapZ trial"], ["/try", "Trial (any coach)"], ["/", "Landing page"], ["/test", "PersonalitieZ test"]];
function SrcLink() {
  const [channel, setChannel] = useState("");
  const [path, setPath] = useState(SRC_DOORS[0][0]);
  const [said, setSaid] = useState("");
  const slug = channel.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^[-_]+/, "").slice(0, 24).replace(/-+$/, "");
  const url = slug ? `${window.location.origin}${path}?src=${slug}` : "";
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setSaid("Copied.");
    } catch {
      setSaid("Couldn't copy — select the link and copy it by hand.");
    }
  }
  return (
    <div className="space-y-2">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-white/50">Make a tagged link</p>
      <p className="text-[11px] leading-relaxed text-white/50">
        Name where you are posting it (instagram-bio, tiktok, flyer). Everyone who arrives through the link is counted under that name above.
      </p>
      <div className="flex flex-wrap gap-2">
        <input className="neon-input !w-44" placeholder="instagram-bio" value={channel} aria-label="Channel name"
               onChange={(e) => { setChannel(e.target.value); setSaid(""); }} />
        <select className="neon-input !w-auto" value={path} aria-label="Where the link opens" data-nomemo="true"
                onChange={(e) => { setPath(e.target.value); setSaid(""); }}>
          {SRC_DOORS.map(([p, label]) => <option key={p} value={p}>{label}</option>)}
        </select>
        <button type="button" className="re-btn !w-auto px-4" disabled={!url} onClick={copy}>Copy link</button>
      </div>
      {url && <p className="break-all text-[12px] text-mcz-cyan">{url}</p>}
      {said && <p className="text-[11px] text-white/55">{said}</p>}
    </div>
  );
}

// One breakdown of the funnel by one ambient fact about a visit — the channel
// it came from, or the screen it happened on. Both answer the same shape of
// question, so they are one component: a table of buckets against the steps
// that decide anything.
function Breakdown({ title, blurb, rows, field, note, steps }) {
  // The steps worth carrying across. A per-channel table of all eleven is a
  // spreadsheet; these three are what change a decision.
  const COLS = [
    ["landing_view", "Landed"],
    ["try_view", "Opened trial"],
    ["try_scored", "Scored"],
    ["register_success", "Joined"],
  ].filter(([k]) => steps?.[k]);

  return (
    <div className="space-y-2">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-white/50">{title}</p>
      <p className="text-[11px] leading-relaxed text-white/50">{blurb}</p>
      {rows?.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] text-left text-[12px]">
            <thead>
              <tr className="text-[10px] uppercase tracking-widest text-white/50">
                <th className="py-1 pr-3 font-semibold">{field}</th>
                {COLS.map(([k, l]) => (
                  <th key={k} className="py-1 pr-3 text-right font-semibold">{l}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r[field]} className="border-t border-white/[0.06]">
                  <td className="py-1.5 pr-3 font-semibold text-white">{r[field]}</td>
                  {COLS.map(([k]) => (
                    <td key={k} className={`py-1.5 pr-3 text-right ${r[k] ? "text-white/75" : "text-white/20"}`}>
                      {r[k]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        // An empty table has to say WHICH nothing it is. "No traffic" and
        // "nothing tagged" are different problems and look identical here.
        <p className="text-[11px] text-white/50">{note}</p>
      )}
    </div>
  );
}

// Who actually joined. Not part of the funnel rows above and that is the
// point: a funnel row is a browser with no account, so it has no age and no
// gender to report, and attaching either would break the promise that nothing
// there is ever joined back to a person.
function WhoJoined({ members }) {
  if (!members) return null;
  const { total, genders = [], ages = [] } = members;
  const bar = (n) => `${Math.max(2, total ? (n / total) * 100 : 0)}%`;
  return (
    <div className="space-y-3">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-white/50">
        Who joined · {total.toLocaleString()} {total === 1 ? "account" : "accounts"}
      </p>
      <p className="text-[11px] leading-relaxed text-white/50">{members.note}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {[["Gender", genders, "gender"], ["Age", ages, "band"]].map(([label, rows, key]) => (
          <div key={label} className="space-y-1.5">
            <p className="text-[10px] uppercase tracking-widest text-white/50">{label}</p>
            {rows.filter((r) => r.members > 0 || r[key] === "unset").map((r) => (
              <div key={r[key]} className="space-y-1">
                <div className="flex items-center justify-between text-[12px]">
                  <span className={r[key] === "unset" ? "text-white/55" : "text-white/80"}>
                    {r[key]}
                  </span>
                  <span className="text-white/60">{r.members}</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                  <div className={`h-full rounded-full ${r[key] === "unset" ? "bg-white/20" : "bg-mcz-cyan"}`}
                       style={{ width: bar(r.members) }} />
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

// Pairs where the first CANNOT outnumber the second, because reaching the
// first requires passing through the second. A violation is not a surprising
// result, it is the instrument disagreeing with itself.
//
// `try_scored` > `try_send` used to be on this list, checked against the
// PLATFORM-WIDE totals. That held for every recorder-based door — nobody
// gets scored without first sending a take to the coach — until BodieZ,
// which scores a logged set or a built week with no recorder and therefore
// no `try_send` at all. Once BodieZ has any traffic the aggregate reads
// "impossible" FOREVER, not just across a tracking-change window, because
// the two are never going to reconcile: they are two different funnels
// being summed into one row. The real check still holds, just scoped to one
// door at a time — see the recorder-only version in ByDoor below.
const IMPOSSIBLE = [
  ["try_send", "try_view"],
  ["try_record", "try_view"],
  ["register_success", "landing_view"],
];

// Recorder-specific: valid only for a door that HAS one.
const RECORDER_IMPOSSIBLE = [["try_scored", "try_send"]];

// BodieZ has no recorder, so most of the eleven generic step kinds
// (try_record, try_mic_denied, try_attach, try_send, try_failed) can never
// fire for it — rendering them would be a wall of zeros that reads as five
// broken features rather than one door that works differently. Every door
// gets these four; a recorder door gets the extra detail line below them.
const DOOR_COLS = [
  ["try_view", "Opened"],
  ["try_scored", "Scored"],
  ["register_view", "Register opened"],
  ["register_success", "Joined"],
];

function ByDoor({ doors, note }) {
  if (!doors?.length) return null;
  const anyTraffic = doors.some((d) => d.steps.try_view > 0);
  return (
    <div className="space-y-2">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-white/50">By door</p>
      <p className="text-[11px] leading-relaxed text-white/50">{note}</p>
      {!anyTraffic ? (
        <p className="text-[11px] text-white/50">
          No door has opened a trial yet in this window.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {doors.filter((d) => d.steps.try_view > 0).map((d) => {
            const s = d.steps;
            const mismatch = d.has_recorder
              && RECORDER_IMPOSSIBLE.some(([after, before]) => s[after] > s[before]);
            return (
              <div key={d.app_key} className="re-card space-y-1.5">
                <a className="text-sm font-semibold text-mcz-cyan hover:underline" href={`/try/${d.app_key}`} target="_blank" rel="noreferrer" title="Open this trial door in a new tab">{d.label} ↗</a>
                <div className="grid grid-cols-4 gap-1 text-center">
                  {DOOR_COLS.map(([k, l]) => (
                    <div key={k}>
                      <p className="text-[9px] uppercase tracking-wide text-white/50">{l}</p>
                      <p className={`text-sm font-semibold ${s[k] ? "text-white" : "text-white/25"}`}>
                        {s[k] || 0}
                      </p>
                    </div>
                  ))}
                </div>
                {d.has_recorder ? (
                  <p className="text-[10px] text-white/50">
                    {s.try_send || 0} sent to the coach
                    {s.try_failed ? ` · ${s.try_failed} came back with no score` : ""}
                    {s.try_mic_denied ? ` · ${s.try_mic_denied} refused the mic` : ""}
                  </p>
                ) : (
                  <p className="text-[10px] text-white/50">
                    No recorder — "scored" means a logged set or a built week.
                  </p>
                )}
                {mismatch && (
                  <p className="text-[10px] text-mcz-ember">
                    Scored outnumbers sent — a window spanning a tracking change; trust a
                    window that starts after it.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// WHY a step failed, from the slugs the client already sends. A count says
// 8 takes came back with no score; the cause is what decides the fix, and
// "your link" and "our server" are opposite jobs. Labels only - the server
// owns the list, and an unlabelled slug is shown as itself, never hidden.
const REASON_TITLES = {
  try_blocked: "Why the door was shut",
  try_mic_denied: "Why the mic didn't start",
  try_failed: "Why a take came back with no score",
  register_fail: "Which field refused the signup",
};
const REASON_LABELS = {
  already_used: "free take already used", cap_reached: "day's budget spent",
  not_configured: "coach not configured", address_busy: "shared connection busy",
  denied: "permission blocked", notfound: "no mic or camera", inuse: "another app holds it",
  constrained: "our settings impossible", insecure: "page not on https", other: "other",
  too_big: "file too big", refused: "coach refused", network: "connection dropped",
  empty: "nothing audible in the file", server: "our server errored", timeout: "no answer in time",
  username: "username", email: "email", password: "password", birthday: "birthday",
  unknown: "reason not recorded",
};

function Reasons({ reasons }) {
  const shown = Object.entries(reasons || {}).filter(([, rows]) => rows?.length);
  if (!shown.length) return null;
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-bold">Why, where it was recorded</h3>
      <p className="text-[11px] text-white/55">
        Unique browsers per cause. One browser retrying counts once.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {shown.map(([kind, rows]) => (
          <div key={kind} className="re-card space-y-1">
            <p className="text-[10px] uppercase tracking-widest text-white/55">{REASON_TITLES[kind] || kind}</p>
            {rows.map((r) => (
              <p key={r.why} className="flex justify-between text-sm">
                <span className="text-white/70">{REASON_LABELS[r.why] || r.why}</span>
                <span className="font-semibold">{r.unique}</span>
              </p>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

// The owner tests the door as a stranger, and with a funnel this small their
// own retries are a visible share of it. Says what pressing it does BEFORE
// it is pressed: it hides this browser's past and future steps from every
// number here, and nothing is deleted.
function ExcludeThisBrowser({ data, onChanged }) {
  const [state, setState] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const id = anonId();
  useEffect(() => {
    if (!id) return;
    api(`/api/auth/funnel/exclude/?anon_id=${encodeURIComponent(id)}`).then(setState).catch(() => {});
  }, [id]);
  if (!id) return <p className="text-[11px] text-white/50">This browser blocks storage, so it has no funnel id to exclude.</p>;
  const excluded = !!state?.excluded;
  async function toggle() {
    setBusy(true); setErr("");
    try {
      setState(await api("/api/auth/funnel/exclude/", { method: "POST", body: { anon_id: id, excluded: !excluded } }));
      onChanged();
    } catch (e) {
      setErr(e.message || "Couldn't change that.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-3 text-[11px] text-white/60">
      <button className="pill hover:text-white" onClick={toggle} disabled={busy || !state}>
        {excluded ? "Count this browser again" : "Don't count this browser"}
      </button>
      <span>
        {excluded
          ? "This browser is left out of every number here, past and future."
          : "Hides this browser's past and future steps from every number here. Nothing is deleted."}
        {data?.browsers_excluded ? ` ${data.browsers_excluded} browser${data.browsers_excluded === 1 ? "" : "s"} excluded in all.` : ""}
      </span>
      {err && <span className="text-mcz-pink">{err}</span>}
    </div>
  );
}

// After the account: time to value, who is still around, who came on an invite, who pays. Counts of accounts, never who.
function AfterAccount({ a }) {
  const t = a.time_to_value;
  const rows = [a.came_back, a.invited, a.paid].filter(Boolean);
  const pct = (r) => (r.pct == null ? "—" : `${r.pct}%`);
  return (
    <div className="space-y-2" data-tour="funnelz-after-account">
      <p className="text-[11px] uppercase tracking-widest text-white/55">After the account</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {t && (
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm">
            <p className="font-semibold text-white">{t.label}</p>
            <p className="text-white/70">
              <b className="text-mcz-cyan">{t.median_minutes == null ? "—" : `${t.median_minutes} min`}</b>{" "}
              — {t.scored.toLocaleString()} scored, {t.waiting.toLocaleString()} still waiting
            </p>
            <p className="text-[11px] text-white/55">{t.note}</p>
          </div>
        )}
        {rows.map((r) => (
          <div key={r.label} className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm">
            <p className="font-semibold text-white">{r.label}</p>
            <p className="text-white/70">
              <b className="text-mcz-cyan">{pct(r)}</b> — {r.to.toLocaleString()} of {r.from.toLocaleString()} accounts
            </p>
            <p className="text-[11px] text-white/55">{r.note}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function FunnelZ() {
  const { user } = useAuth();
  const isOwner = !!user?.is_owner;
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(isOwner);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!isOwner) return;
    let on = true;
    setLoading(true);
    setError("");
    api(`/api/auth/funnel/summary/?days=${days}`)
      .then((d) => on && setData(d))
      // The real error, not "couldn't load" — a 403 here means the account
      // isn't actually the owner server-side even though the client thought
      // it was, and that's worth seeing plainly, not papering over.
      .catch((e) => on && setError(e.message || "Couldn't load the funnel."))
      .finally(() => on && setLoading(false));
    return () => { on = false; };
  }, [isOwner, days, reload]);

  if (!isOwner) {
    return (
      <div className="neon-frame space-y-3 p-5 text-sm text-white/65">
        <p className="flex items-center gap-2 font-semibold text-white/80">
          <Lock size={16} className="shrink-0 text-white/55" /> FunnelZ is the platform's own sign-up numbers
        </p>
        <p>It counts how many visitors try the free coach and how many join — it is the owner's screen, and none of it is about you. Your own numbers — who viewed your posts and links, and what they did — are in ViewZ.</p>
        <button className="neon-btn-primary !w-auto px-5" onClick={() => goToSpot("viewz", "")}>Open my numbers in ViewZ →</button>
      </div>
    );
  }

  const steps = data?.steps;
  const baseKind = data?.base_kind;
  const baseLabel = steps?.[baseKind]?.label || baseKind;
  const maxUnique = steps ? Math.max(1, ...Object.values(steps).map((s) => s.unique)) : 1;

  return (
    <div className="space-y-5">
      <header className="flex items-center gap-3">
        <IconImg icon="funnelz.png" alt="" className="h-20 w-20 shrink-0 rounded-2xl object-cover shadow-neon sm:h-24 sm:w-24" />
        <div className="flex-1">
          <h2 className="sr-only">FunnelZ</h2>
          <p className="text-xs text-white/60">
            Both halves of the funnel: the join path measured — landing → trial → register,
            real events and real unique visitors, nothing modeled — and every offer the
            platform springs on a member, with the reason it exists.
          </p>
        </div>
      </header>

      <div className="flex gap-2">
        {DAY_OPTIONS.map((d) => (
          <button
            key={d}
            onClick={() => setDays(d)}
            className={`pill ${days === d ? "!border-mcz-ember/50 !text-mcz-ember" : "hover:text-white"}`}
          >
            {d}d
          </button>
        ))}
      </div>

      <ExcludeThisBrowser data={data} onChanged={() => setReload((n) => n + 1)} />

      {loading && (
        <p className="flex items-center gap-2 text-white/50">
          <Loader2 className="animate-spin" size={16} /> Loading…
        </p>
      )}

      {error && (
        <p className="rounded-lg border border-mcz-ember/30 bg-mcz-ember/10 px-3 py-2 text-sm text-mcz-ember">
          {error}
        </p>
      )}

      {steps && !loading && <StageMetric rows={data.headline} />}
      {steps && !loading && <Headline rows={data.headline} />}
      <AnswersCard days={days} />
      <MemberPaths />
      <OwnerPurchases />
      <ChartSharing />
      <TabOpens />
      {/* After the funnel: of the accounts made in the window, how many got a scored take within a day.
          The number the first screen (OnboardZ) is built to move; the server counts it. */}
      {steps && !loading && data.activation && (
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm" data-tour="funnelz-activation">
          <p className="font-semibold text-white">{data.activation.label}</p>
          <p className="text-white/70">
            <b className="text-mcz-cyan">{data.activation.pct == null ? "—" : `${data.activation.pct}%`}</b>{" "}
            — {data.activation.to.toLocaleString()} of {data.activation.from.toLocaleString()} new accounts
          </p>
          <p className="text-[11px] text-white/55">{data.activation.note}</p>
        </div>
      )}
      {/* Past "account created": the book's other measures, each read off a row that already exists. The server says
          what each IS (a figure whose definition is hidden is the substance rule's failure case), so the note is shown. */}
      {steps && !loading && data.after_account && <AfterAccount a={data.after_account} />}
      {/* Each rate above counts only browsers that did BOTH steps. This is the
          group the landing rate cannot see, and it has been most of the trial's
          traffic: people who came by a link straight to a trial door. */}
      {steps && !loading && data.direct_trial > 0 && (
        <p className="re-card text-[12px] leading-relaxed text-white/70">
          <b className="text-white">{data.direct_trial.toLocaleString()}</b> more opened a trial by a link
          straight to a trial door. <span className="text-white/60">They never saw the landing page, so the first rate above cannot count them.</span>
        </p>
      )}
      {steps && !loading && <ShareStats endpoint="/api/economy/funnel/share/" membersToggle defaultDays={[1, 7, 14, 30, 90].includes(days) ? days : 30} />}
      {/* The other no-account door, read the same way: same browser, test then account. */}
      {steps && !loading && data.quiz && (
        <div className="space-y-1">
          <p className="text-[11px] uppercase tracking-widest text-white/55">PersonalitieZ test</p>
          <Headline rows={[data.quiz]} />
        </div>
      )}

      {steps && !loading && (
        <div className="space-y-2">
          <p className="text-[11px] text-white/50">
            Last {data.days} days · percentages are unique visitors relative to{" "}
            <span className="text-white/55">{baseLabel}</span>
          </p>
          {Object.entries(steps).map(([kind, s]) => (
            <div key={kind} className="re-card space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-white">{s.label}</span>
                <span className="text-white/60">
                  {s.unique.toLocaleString()} people · {s.events.toLocaleString()} events
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className="h-full rounded-full bg-mcz-ember transition-all"
                  style={{ width: `${Math.max(2, (s.unique / maxUnique) * 100)}%` }}
                />
              </div>
              <p className="text-[11px] text-white/55">{s.pct_of_base}% of {baseLabel}</p>
            </div>
          ))}
          {/* A step cannot have more people than the step it is reached
              THROUGH. When it does, the instrument changed mid-window and
              these rows are two different instruments averaged together —
              which is worth saying loudly, because every decision below is
              read off them. Checked here rather than served, because it is
              arithmetic on rows the screen already has.

              It happens for a good reason: each of these kinds was ADDED at
              some point, so any window spanning that date has real events
              before it and real events after, and no way to tell them
              apart. */}
          {IMPOSSIBLE.map(([after, before]) => {
            const a = steps[after], b = steps[before];
            if (!a || !b || a.unique <= b.unique) return null;
            return (
              <p key={after} className="re-card text-[11px] leading-relaxed text-mcz-ember">
                <strong>{a.label}</strong> counts {a.unique} people and{" "}
                <strong>{b.label}</strong> counts {b.unique} — which cannot happen,
                since nobody reaches the first without the second. This window spans
                a change to what gets logged, so these rows mix two different
                instruments. Trust a window that starts after the change.
              </p>
            );
          })}
          {Object.values(steps).every((s) => s.events === 0) && (
            <p className="text-[11px] text-white/50">
              Nothing logged yet in this window — either there's no traffic, or the frontend build
              carrying the tracking calls hasn't reached everyone yet.
            </p>
          )}
        </div>
      )}

      {steps && !loading && (
        <div className="space-y-5 border-t border-white/10 pt-5">
          <Reasons reasons={data.reasons} />
          <Breakdown
            title="Where they came from"
            blurb="Add ?src=<channel> to any link you post. A channel with arrivals and no scores is sending the wrong people; one with scores and no joins is a door problem — and those need opposite fixes."
            rows={data.sources} field="src" steps={steps} note={data.sources_note}
          />
          {/* Measured, never sniffed. The trial's first move is a browser mic
              dialog, and a permission cliff on a phone is not a cliff on a
              laptop — one number covering both hides whichever is real. */}
          <Breakdown
            title="What screen they were on"
            blurb="Phone, tablet or desktop, measured from the screen itself. The trial opens with a mic permission prompt, which is a different obstacle on a handset than on a laptop."
            rows={data.devices} field="dev" steps={steps} note={data.devices_note}
          />
          {data.shells && (
            <Breakdown
              title="Which browser it ran in"
              blurb="A link opened inside Instagram, TikTok or Facebook runs in that app's own browser, where recording and picking a file often fail. If the trial opens there and nothing follows, the fix is on the trial page, not in the traffic."
              rows={data.shells} field="shell" steps={steps} note={data.shells_note}
            />
          )}
          <SrcLink />
          <ByDoor doors={data.by_door} note={data.by_door_note} />
          <WhoJoined members={data.members} />
        </div>
      )}

      {/* The other half. Measurement says where people stop; the catalogue
          says what the platform does about it, and the two belong on one
          screen because split across two tabs nobody ever looks at both —
          which is the only way either number means anything. */}
      <div className="border-t border-white/10 pt-5">
        <OfferCatalog />
      </div>
    </div>
  );
}
