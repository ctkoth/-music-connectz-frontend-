// Lyric leaderboards by genre and by literary device. Every row and rule is the server's (apps/economy/ghostboard.py).
import { useEffect, useRef, useState } from "react";
import { api } from "../api.js";
import MemberName from "../MemberName.jsx";

const MEDAL = ["🥇", "🥈", "🥉"];

export default function GhostBoard({ version = 0 }) {
  const [open, setOpen] = useState(false);
  const [genre, setGenre] = useState("");
  const [device, setDevice] = useState("");
  const [b, setB] = useState(null);
  const [err, setErr] = useState("");
  const ticket = useRef(0);

  useEffect(() => {
    if (!open) return;
    const t = ++ticket.current;
    setErr("");
    api(`/api/economy/ghostboard/?genre=${encodeURIComponent(genre)}&device=${device}`)
      .then((d) => { if (t === ticket.current) setB(d); })
      .catch((e) => { if (t === ticket.current) setErr(e.message || "The leaderboard didn't load."); });
  }, [open, genre, device, version]);

  const row = (r) => (
    <div key={r.username} className={`flex items-center gap-2 rounded-lg p-2 ${r.you ? "bg-mcz-cyan/15" : "bg-white/5"}`}>
      <span className="w-8 text-center font-bold">{MEDAL[r.rank - 1] || r.rank}</span>
      <span className="min-w-0 flex-1 truncate"><MemberName username={r.username} />{r.genre && <span className="text-[11px] text-white/50"> · {r.genre}</span>}</span>
      <span className="font-extrabold">{r.score}</span>
    </div>
  );

  return (
    <div className="re-card space-y-2" data-tour="sentencez-board">
      <button type="button" className="flex w-full items-center gap-2 text-left text-sm font-semibold text-white" aria-expanded={open} onClick={() => setOpen(!open)}>
        🏆 Leaderboards <span className="text-[11px] font-normal text-white/55">by genre and device · free</span>
      </button>
      {open && (
        <>
          <div className="flex flex-wrap gap-2">
            <select className="neon-input flex-1 !py-1.5 text-sm" value={genre} onChange={(e) => setGenre(e.target.value)} aria-label="Genre" data-nomemo="true">
              <option value="">All genres</option>
              {(b?.genres || []).map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
            <select className="neon-input flex-1 !py-1.5 text-sm" value={device} onChange={(e) => setDevice(e.target.value)} aria-label="Literary device" data-nomemo="true">
              <option value="">Overall score</option>
              {(b?.devices || []).map((d) => <option key={d.key} value={d.key}>{d.name}</option>)}
            </select>
          </div>
          {err && <p role="alert" className="text-xs text-mcz-ember">{err}</p>}
          {b && !b.rows.length && <p className="text-sm text-white/60">Nobody here yet. Score your lyrics and take the top spot.</p>}
          {b?.rows.map(row)}
          {b?.mine && !b.rows.some((r) => r.you) && row(b.mine)}
          {b && <p className="text-[11px] text-white/50">{b.rule}</p>}
        </>
      )}
    </div>
  );
}
