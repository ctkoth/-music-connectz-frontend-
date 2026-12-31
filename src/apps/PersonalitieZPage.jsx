// PersonalitieZ on its own address (/personalitie). The tile used to open ProfileZ and scroll, so there was no link to
// share or bookmark. It is the same control ProfileZ mounts, saving the same field, with the test one tap away.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import PersonalitieZ from "../PersonalitieZ.jsx";
import { goToSpot } from "../goto.js";

export default function PersonalitieZPage() {
  const [code, setCode] = useState(null); // null until read, so a slow load never draws as "nothing declared"
  const [err, setErr] = useState("");
  const [status, setStatus] = useState("");
  const queue = useRef(Promise.resolve());

  useEffect(() => {
    let on = true;
    api("/api/economy/profile/")
      .then((d) => on && setCode(d?.personality || ""))
      .catch((e) => on && setErr(e.message || "Couldn't load your PersonalitieZ."));
    return () => { on = false; };
  }, []);

  // A tap saves itself; chained, so a quick run of taps lands in the order tapped.
  function pick(next) {
    setCode(next);
    setStatus("Saving…");
    queue.current = queue.current
      .then(() => api("/api/economy/profile/", { method: "POST", body: { personality: next } }))
      .then(() => setStatus("Saved ✓"))
      .catch((e) => setStatus(e.message || "Not saved. Tap it again."));
  }

  return (
    <div className="mx-auto max-w-xl space-y-3">
      <h2 className="font-display text-2xl font-extrabold text-white">PersonalitieZ</h2>
      <p className="text-[12px] text-white/60">Four letters you say about yourself, free. Members can filter by them; neither side is better.</p>
      {err && <p role="alert" className="text-[12px] text-mcz-ember">{err}</p>}
      {code !== null && <PersonalitieZ value={code} onChange={pick} status={status} />}
      <div className="flex flex-wrap gap-2">
        <Link to="/test" className="pill">Take the test · free</Link>
        <a href="/personalitiez.html" className="pill">All 16 types</a>
        <button type="button" className="pill" onClick={() => goToSpot("profilez", "personalitiez")}>See it on my profile</button>
      </div>
    </div>
  );
}
