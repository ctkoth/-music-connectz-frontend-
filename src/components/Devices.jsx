// Literary devices on a Ghostwriter read: what the lyrics use (scored, quoted), what could be added, and the whole list.
// Everything here is the server's (apps/economy/literary.py).
import { RatingRow } from "./Rating.jsx";

const Line = ({ label, text }) => (text ? <p className="text-[12px] text-white/60"><b className="text-white/80">{label}:</b> {text}</p> : null);

export function DeviceRead({ used = [], ideas = [] }) {
  return (
    <div className="space-y-2">
      <p className="re-label">Literary devices you used ({used.length})</p>
      {!used.length && <p className="text-xs text-white/55">None the coach could point to in these words.</p>}
      {used.map((d) => (
        <div key={d.key} className="space-y-1 rounded-lg bg-white/5 p-2.5">
          <RatingRow value={d.score} label={d.name} detail={`“${d.quote}”`} />
          <Line label="What" text={d.what} />
          <Line label="Why" text={d.why} />
          <Line label="How" text={d.try} />
        </div>
      ))}
      {ideas.length > 0 && <p className="re-label">Worth trying</p>}
      {ideas.map((d) => (
        <div key={d.key} className="space-y-1 rounded-lg border border-mcz-cyan/25 p-2.5">
          <p className="text-sm font-semibold text-white">{d.name}</p>
          <Line label="What" text={d.what} />
          <Line label="Why" text={d.why} />
          <Line label="How" text={d.try} />
        </div>
      ))}
    </div>
  );
}

export function DeviceList({ devices = [] }) {
  const groups = [...new Set(devices.map((d) => d.group))];
  return (
    <details className="text-sm">
      <summary className="cursor-pointer py-1 text-mcz-cyan">All {devices.length} literary devices it reads for</summary>
      {groups.map((g) => (
        <div key={g} className="pt-2">
          <p className="re-label">{g}</p>
          {devices.filter((d) => d.group === g).map((d) => <p key={d.key} className="text-[12px] text-white/60"><b className="text-white/85">{d.name}.</b> {d.what}</p>)}
        </div>
      ))}
    </details>
  );
}
