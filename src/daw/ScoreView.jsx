// The score: a MIDI part's notes as written music (notation.js). Read-only; the piano roll above it is where notes change.
import { useMemo } from "react";
import { BEATS_PER_BAR, layout, spell, staffPos } from "./notation.js";

const GAP = 7, BEAT = 34, LEFT = 38, PAD = 46;   // px between half-lines, per beat, before the first bar, above and below the staff

export const SCORE_NOTE = "Read-only. Notes are rounded to the nearest sixteenth, one staff in 4/4, sharps only, no key signature, triplets or beams; spacing follows time. Edit in the piano roll and the score follows.";

export default function ScoreView({ notes }) {
  const { clef, bars, count, skipped } = useMemo(() => layout(notes), [notes]);
  if (!bars.length) return <p className="text-xs text-white/65">No notes to write down yet. Add some in the piano roll.</p>;
  const barW = BEATS_PER_BAR * BEAT, width = LEFT + count * barW + 12;
  // Room for ledger lines: the staff grows to hold the highest and lowest note, so a wide part is never cut off.
  const all = bars.flatMap((b) => b.flatMap((e) => (e.pitches || []).map((p) => staffPos(p, clef))));
  const above = Math.max(0, Math.max(...all, 8) - 8), below = Math.max(0, -Math.min(...all, 0));
  const top = PAD + above * GAP + 4 * GAP, bottomLine = top + 8 * GAP, y = (pos) => bottomLine - pos * GAP, height = bottomLine + PAD + below * GAP;
  const lines = [0, 2, 4, 6, 8];
  return (
    <div className="space-y-1">
      <div className="overflow-x-auto rounded-lg bg-white p-1">
        <svg width={width} height={height} role="img" aria-label={`Score: ${count} bars in ${clef} clef`} style={{ minWidth: width }}>
          {lines.map((l) => <line key={l} x1={LEFT - 6} x2={width - 6} y1={y(l)} y2={y(l)} stroke="#222" strokeWidth="1" />)}
          <text x="4" y={clef === "treble" ? y(1.5) : y(6.2)} fontSize={clef === "treble" ? 46 : 36} fill="#111">{clef === "treble" ? "𝄞" : "𝄢"}</text>
          {bars.map((bar, b) => {
            const x0 = LEFT + b * barW;
            return (
              <g key={b}>
                <line x1={x0 + barW} x2={x0 + barW} y1={y(0)} y2={y(8)} stroke="#222" />
                <text x={x0 + 3} y={y(8) - 8} fontSize="9" fill="#777">{b + 1}</text>
                {bar.map((e, i) => {
                  const x = x0 + 8 + e.at * BEAT;
                  if (e.rest) return <text key={i} x={x} y={y(4) + 4} fontSize="13" fill="#333">{e.value.beats >= 2 ? "▬" : e.value.beats >= 1 ? "𝄽" : "𝄾"}</text>;
                  const poss = e.pitches.map((p) => staffPos(p, clef));
                  const up = poss.reduce((t, v) => t + v, 0) / poss.length < 4;     // notes below the middle line take stems up
                  const edge = up ? Math.max(...poss) : Math.min(...poss);
                  return (
                    <g key={i}>
                      {e.pitches.map((p, k) => {
                        const pos = poss[k], sp = spell(p);
                        return (
                          <g key={p}>
                            {pos <= -2 && Array.from({ length: Math.floor(-pos / 2) }, (_, j) => <line key={`l${j}`} x1={x - 8} x2={x + 8} y1={y(-2 * (j + 1))} y2={y(-2 * (j + 1))} stroke="#222" />)}
                            {pos >= 10 && Array.from({ length: Math.floor((pos - 8) / 2) }, (_, j) => <line key={`h${j}`} x1={x - 8} x2={x + 8} y1={y(10 + 2 * j)} y2={y(10 + 2 * j)} stroke="#222" />)}
                            <ellipse cx={x} cy={y(pos)} rx="5.5" ry="4" transform={`rotate(-20 ${x} ${y(pos)})`} fill={e.value.open ? "#fff" : "#111"} stroke="#111" strokeWidth="1.4">
                              <title>{sp.name}</title>
                            </ellipse>
                            {sp.sharp && <text x={x - 17} y={y(pos) + 5} fontSize="14" fill="#111">♯</text>}
                            {e.value.dots > 0 && <circle cx={x + 10} cy={y(pos) - (pos % 2 === 0 ? 3 : 0)} r="1.7" fill="#111" />}
                          </g>
                        );
                      })}
                      {e.value.stem && (
                        <>
                          <line x1={up ? x + 5.2 : x - 5.2} x2={up ? x + 5.2 : x - 5.2} y1={y(edge)} y2={y(edge) + (up ? -3.5 : 3.5) * GAP} stroke="#111" strokeWidth="1.2" />
                          {Array.from({ length: e.value.flags }, (_, f) => (
                            <path key={f} d={up ? `M${x + 5.2} ${y(edge) - 3.5 * GAP + f * 5} q 7 4 4 11` : `M${x - 5.2} ${y(edge) + 3.5 * GAP - f * 5} q 7 -4 4 -11`} fill="none" stroke="#111" strokeWidth="1.4" />
                          ))}
                        </>
                      )}
                      {e.tiedTo && <path d={`M${x + 4} ${y(poss[0]) + 8} q ${BEAT * Math.max(0.5, e.value.beats) / 2} 8 ${BEAT * Math.max(0.5, e.value.beats) - 4} 0`} fill="none" stroke="#111" strokeWidth="1" />}
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
      </div>
      <p className="text-[10px] text-white/55">{SCORE_NOTE}{skipped ? ` ${skipped} note${skipped === 1 ? "" : "s"} past bar ${count} not shown.` : ""}</p>
    </div>
  );
}
