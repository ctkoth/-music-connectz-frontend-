// Live meter for one effect: how far a dynamics processor is turning the sound down, or an EQ's spectrum.
// It reads the engine while the editor is open and draws nothing into the bounce. Free; the number is always shown.
import { useEffect, useRef, useState } from "react";
import { binsToPoints, reductionFraction, reductionLabel } from "./meters.js";

/** Each dynamics effect says what its reduction means, in its own words. */
export const METER_WORDS = {
  comp: "Gain reduction",
  glue: "Gain reduction",
  deess: "Turned down on the top end",
  limiter: "Limiting",
  duck: "Ducked by the sidechain",
};

const SPECTRUM = { width: 300, height: 90 };
const REFRESH_MS = 60;

export default function InsertMeter({ insertId, type, read }) {
  const [reading, setReading] = useState(undefined);   // undefined: not looked yet; null: nothing is playing
  const canvas = useRef(null);
  const isEq = type === "eq";
  const isDynamics = Object.prototype.hasOwnProperty.call(METER_WORDS, type);

  useEffect(() => {
    if (!read || (!isEq && !isDynamics)) return undefined;
    let on = true;
    const tick = () => { if (!on) return; try { setReading(read(insertId)); } catch { setReading(null); } };
    tick();
    const id = setInterval(tick, REFRESH_MS);
    return () => { on = false; clearInterval(id); };
  }, [read, insertId, isEq, isDynamics]);

  useEffect(() => {
    if (!isEq || !canvas.current || !reading?.bins) return;
    const g = canvas.current.getContext("2d");
    if (!g) return;
    g.clearRect(0, 0, SPECTRUM.width, SPECTRUM.height);
    // The 1 kHz line helps the eye read the axis; no other guides, so the curve is what is looked at.
    const x1k = (Math.log(1000 / 20) / Math.log(1000)) * SPECTRUM.width;
    g.strokeStyle = "rgba(255,255,255,0.12)"; g.beginPath(); g.moveTo(x1k, 0); g.lineTo(x1k, SPECTRUM.height); g.stroke();
    const pts = binsToPoints(reading.bins, { sampleRate: reading.sampleRate, fftSize: reading.fftSize, ...SPECTRUM });
    if (pts.length) {
      g.strokeStyle = "#22d3ee"; g.lineWidth = 1.5; g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.stroke();
    }
  }, [reading, isEq]);

  if (!read || (!isEq && !isDynamics)) return null;

  const notPlaying = reading === null;
  return (
    <div className="space-y-1 rounded-lg border border-white/10 bg-black/40 p-2">
      {isEq ? (
        <canvas ref={canvas} width={SPECTRUM.width} height={SPECTRUM.height} className="w-full h-[90px]"
                role="img" aria-label="Live spectrum after the EQ" />
      ) : (
        <>
          <div className="h-2 w-full overflow-hidden rounded bg-white/10" aria-hidden="true">
            <div className="h-full bg-mcz-ember transition-[width] duration-75"
                 style={{ width: `${Math.round(reductionFraction(reading?.reduction) * 100)}%` }} />
          </div>
          <p className="tabular-nums text-white/80">
            {notPlaying ? "Press Play to see this move." : reading.reduction == null && type === "duck"
              ? "Pick a sidechain track to see it duck."
              : reductionLabel(reading?.reduction ?? null, { verb: METER_WORDS[type] })}
          </p>
        </>
      )}
      <p className="text-[9px] text-white/45">
        {isEq ? "The sound after this EQ, live." : "How far this turns the sound down, live."} Free. Only while playing; the bounce is not metered.
      </p>
    </div>
  );
}
