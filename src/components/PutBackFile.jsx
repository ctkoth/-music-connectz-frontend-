// "Put it back from your own copy": a lost master's record takes back the recording the member still has, such as the WAV they
// downloaded from that same master. The server (POST /api/economy/uploads/<id>/restore/) accepts only the same recording, which for
// a file it kept means the same number of bytes, and changes nothing otherwise. So the size is checked here first and a file that
// cannot be the original is never sent. Free; it counts against storage again, and the server says so if that is too much.
import { useState } from "react";
import { Upload } from "lucide-react";
import { api } from "../api.js";
import { restoreSizeProblem } from "../restoreCheck.js";

export default function PutBackFile({ uploadId, sizeBytes = 0, title = "", onRestored }) {
  const [st, setSt] = useState({ busy: false, err: "", done: false });

  async function pick(e) {
    const f = e.target.files?.[0];
    e.target.value = "";                   // so choosing the same file again still fires
    if (!f) return;
    const problem = restoreSizeProblem(f.size, sizeBytes);
    if (problem) { setSt({ busy: false, err: problem, done: false }); return; }
    setSt({ busy: true, err: "", done: false });
    try {
      const fd = new FormData();
      fd.append("file", f, f.name || title || "master");
      await api(`/api/economy/uploads/${uploadId}/restore/`, { method: "POST", body: fd });
      setSt({ busy: false, err: "", done: true });
      onRestored?.();
    } catch (err) {
      // The server's own sentence, unreworded: it names the sizes when they differ, or the storage limit.
      setSt({ busy: false, err: err.message || "Couldn't put it back.", done: false });
    }
  }

  if (st.done) return <p className="text-xs text-emerald-300" role="status">✅ Put back on the server. It plays again.</p>;
  return (
    <div className="space-y-1">
      <label className={`re-btn !w-auto inline-flex cursor-pointer items-center gap-1.5 px-2.5 py-0.5 text-[11px] ${st.busy ? "opacity-60" : ""}`}>
        <Upload size={12} /> {st.busy ? "Putting it back…" : "Put it back from your WAV"}
        <input type="file" accept="audio/*,.wav,.mp3" className="sr-only" disabled={st.busy} onChange={pick}
               aria-label="Choose the WAV or MP3 you downloaded from this master" />
      </label>
      <p className="text-[11px] text-white/55">
        Free, and it counts against your storage again. It has to be the same recording:{" "}
        {sizeBytes > 0 ? `${sizeBytes.toLocaleString()} bytes, exactly` : "the same size as the original"}. Anything else is refused and nothing changes.
      </p>
      {st.err && <p role="alert" className="text-xs text-mcz-ember">{st.err}</p>}
    </div>
  );
}
