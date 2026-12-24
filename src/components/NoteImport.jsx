import { useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { api } from "../api.js";
import { writeDevice } from "../workSaveCore.js";

// Bring files in as notes. Each file is read on this device and becomes its OWN new note, so nothing already written is touched
// and the Trash takes back one you didn't want. The reader loads only when a file is picked.
const ACCEPT = ".docx,.md,.markdown,.txt,.html,.htm,.doc";

async function readOne(file, m, Editor, exts) {
  if (file.size > m.FILE_MAX_MB * 1048576) throw new Error(`it's over ${m.FILE_MAX_MB}MB.`);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const { kind, why } = m.fileKind(file.name, bytes);
  if (why) throw new Error(why);
  let title = m.titleFromFile(file.name), html, left = {};
  if (kind === "docx") {
    ({ html, left } = m.docxToHtml(await m.unzip(bytes, ["word/document.xml", "word/styles.xml", "word/numbering.xml", "word/_rels/document.xml.rels"])));
  } else if (kind === "md") {
    ({ html, left } = m.mdToHtml(m.decodeText(bytes)));
  } else if (kind === "html") {
    const doc = new DOMParser().parseFromString(m.decodeText(bytes), "text/html");   // parsed, never run
    left = { pictures: doc.querySelectorAll("img").length };
    title = doc.title.replace(/\s+/g, " ").trim().slice(0, 120) || title;
    const h1 = doc.querySelector("h1");
    if (h1 && h1.textContent.replace(/\s+/g, " ").trim() === title) h1.remove();   // our own Word export puts the title on top
    html = doc.body.innerHTML;
  } else html = m.textToHtml(m.decodeText(bytes));

  // Through the page's own rules: what it can't hold (scripts, outside pictures, unsafe links) is gone after this.
  const editor = new Editor({ extensions: exts, content: html });
  const data = { title, html: editor.getHTML(), text: editor.getText({ blockSeparator: "\n" }) };
  left.pictures = Math.max(0, (left.pictures || 0) - (data.html.match(/<img\b/g) || []).length);
  editor.destroy();
  if (!data.text.trim() && !/<img\b/.test(data.html)) throw new Error("there are no words in it.");
  if (m.tooLong(data)) throw new Error("it's too long to be one note. Split it into parts.");
  return { data, left };
}

/** `onDone(notes)` gets [{wid, name, updated}] for what came in. */
export default function NoteImport({ onDone }) {
  const input = useRef(null);
  const [busy, setBusy] = useState("");
  const [lines, setLines] = useState([]);

  async function take(files) {
    if (!files.length) return;
    setLines([]); setBusy("Opening…");
    const done = [], failed = [];
    let m;
    try {
      const [mod, { Editor }, { noteExtensions }] = await Promise.all([import("../noteImport.js"), import("@tiptap/react"), import("../noteExtensions.js")]);
      m = mod;
      const some = files.slice(0, m.FILES_AT_ONCE);
      for (const [i, file] of some.entries()) {
        setBusy(`Importing ${i + 1} of ${some.length}…`);
        try {
          const { data, left } = await readOne(file, m, Editor, noteExtensions());
          const note = { wid: `n${Date.now().toString(36)}${i}`, name: data.title, updated: Date.now() };
          await api(`/api/economy/works/sentencez/${note.wid}/`, { method: "PUT", body: { name: note.name, updated: note.updated, data } });
          writeDevice("sentencez", note.wid, { updated: note.updated, name: note.name, data });
          done.push({ ...note, left });
        } catch (e) { failed.push({ file: file.name, why: e.message || "it couldn't be read." }); }
      }
      setLines(m.resultLines({ done, failed, over: files.length - some.length }));
    } catch { setLines(["The importer didn't load. Check your connection and try again."]); }
    setBusy("");
    if (done.length) onDone(done);
  }

  return (
    <div className="space-y-1" data-tour="sentencez-import">
      <input ref={input} type="file" multiple accept={ACCEPT} className="hidden" aria-label="Pick files to import"
             onChange={(e) => { const f = [...e.target.files]; e.target.value = ""; take(f); }} />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="pill text-xs" disabled={!!busy} onClick={() => input.current?.click()}>
          {busy ? <><Loader2 size={13} className="mr-1 inline animate-spin" />{busy}</> : "⤒ Import files · free"}
        </button>
        <span className="text-[11px] text-white/55">Word (.docx), Markdown, web page or text. Each becomes a new note.</span>
      </div>
      {lines.length > 0 && <div role="status" className="text-xs text-white/75">{lines.map((l) => <p key={l}>{l}</p>)}</div>}
    </div>
  );
}
