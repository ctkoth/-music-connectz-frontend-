// One SentenceZ note: a title and a formatted page. Saved as it is typed, on the device and the account (src/workSave.js).
import { useEffect, useRef, useState } from "react";
import { LyricLook, refresh } from "../lyricDecor.js";
import LyricStylePanel, { useLyricLook } from "./LyricStylePanel.jsx";
import { loadDict } from "./RhymePad.jsx";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
// Checklists ship inside the list package StarterKit already pulls in (not a direct dependency: the lockfile resolves it through StarterKit).
import { TaskItem, TaskList } from "@tiptap/extension-list";
import Highlight from "@tiptap/extension-highlight";
import { Table, TableRow, TableHeader, TableCell } from "@tiptap/extension-table";
import { leavePicture, NoteImage } from "../noteImageExt.js";
import NoteInsertBar from "./NoteInsertBar.jsx";
import { allowedUri, cleanAlt, cleanImageSrc, isPicturePaste, noteIsEmpty, pickPictures } from "../noteInsert.js";
import { api } from "../api.js";
import { useWorkSave } from "../workSave.js";
import { readDevice, writeDevice } from "../workSaveCore.js";
import WorkSaveBar from "./WorkSaveBar.jsx";
import NoteRhymes from "./NoteRhymes.jsx";
import NoteFormatBar from "./NoteFormatBar.jsx";
import NoteOutline from "./NoteOutline.jsx";
import NoteVersions from "./NoteVersions.jsx";
import NoteLinks from "./NoteLinks.jsx";
import { deleteConfirm } from "../noteTrash.js";
import { NoteStyle } from "../noteFormatExt.js";
import NoteShare from "./NoteShare.jsx";
import NoteTools from "./NoteTools.jsx";
import { SECTIONS } from "../noteTools.js";
import { noteDocument, noteHtml, noteName, wordCount } from "../notes.js";

const plain = (editor) => editor.getText({ blockSeparator: "\n" });

const TOOLS = [
  ["↶", "Undo", (c) => c.undo()],
  ["↷", "Redo", (c) => c.redo()],
  ["B", "Bold", (c) => c.toggleBold(), ["bold"], "font-extrabold"],
  ["I", "Italic", (c) => c.toggleItalic(), ["italic"], "italic"],
  ["U", "Underline", (c) => c.toggleUnderline(), ["underline"], "underline"],
  ["S", "Strikethrough", (c) => c.toggleStrike(), ["strike"], "line-through"],
  ["🖍", "Highlight", (c) => c.toggleHighlight(), ["highlight"]],
  ["H1", "Heading 1", (c) => c.toggleHeading({ level: 1 }), ["heading", { level: 1 }]],
  ["H2", "Heading 2", (c) => c.toggleHeading({ level: 2 }), ["heading", { level: 2 }]],
  ["H3", "Heading 3", (c) => c.toggleHeading({ level: 3 }), ["heading", { level: 3 }]],
  ["• List", "Bulleted list", (c) => c.toggleBulletList(), ["bulletList"]],
  ["1. List", "Numbered list", (c) => c.toggleOrderedList(), ["orderedList"]],
  ["☑ Tasks", "Checklist", (c) => c.toggleTaskList(), ["taskList"]],
  ["❝", "Quote", (c) => c.toggleBlockquote(), ["blockquote"]],
  ["⇤", "Align left", (c) => c.setTextAlign("left"), [{ textAlign: "left" }]],
  ["↔", "Center", (c) => c.setTextAlign("center"), [{ textAlign: "center" }]],
  ["⇥", "Align right", (c) => c.setTextAlign("right"), [{ textAlign: "right" }]],
  ["⌫", "Clear formatting", (c) => c.unsetAllMarks().clearNodes().unsetTextAlign()],
];

const PAGE = "min-h-[18rem] rounded-lg border border-white/15 bg-black/30 p-3 leading-relaxed focus:outline-none "
  + "[&_h1]:text-2xl [&_h1]:font-extrabold [&_h2]:text-xl [&_h2]:font-bold [&_h3]:text-lg [&_h3]:font-semibold "
  + "[&_ul:not([data-type=taskList])]:list-disc [&_ul]:pl-5 [&_ul[data-type=taskList]]:list-none [&_ul[data-type=taskList]]:pl-1 [&_ul[data-type=taskList]>li]:flex [&_ul[data-type=taskList]>li]:items-start [&_ul[data-type=taskList]>li]:gap-2 [&_ul[data-type=taskList]>li>label]:mt-1 [&_ul[data-type=taskList]>li[data-checked=true]>div]:line-through [&_ul[data-type=taskList]>li[data-checked=true]>div]:opacity-60 [&_ul[data-type=taskList]>li>div]:flex-1 "
  + "[&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_blockquote]:border-l-2 [&_blockquote]:border-white/30 [&_blockquote]:pl-3 [&_a]:text-cyan-300 [&_a]:underline [&_img]:my-2 [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded [&_img.ProseMirror-selectednode]:outline [&_img.ProseMirror-selectednode]:outline-2 [&_img.ProseMirror-selectednode]:outline-cyan-300 [&_figure]:my-2 [&_figure_img]:my-0 [&_figcaption]:text-sm [&_figcaption]:italic [&_figcaption]:text-white/65 [&_figure.ProseMirror-selectednode]:outline [&_figure.ProseMirror-selectednode]:outline-2 [&_figure.ProseMirror-selectednode]:outline-cyan-300 "
  + "[&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-white/25 [&_td]:p-1.5 [&_td]:align-top [&_th]:border [&_th]:border-white/25 [&_th]:bg-white/10 [&_th]:p-1.5 [&_th]:text-left [&_td_p]:m-0 [&_th_p]:m-0";

function download(name, type, body) {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** `onChange({ title, text })` follows the note; `onSaved(name)` fires when the member changes it; `onDelete()` removes it. */
export default function NoteEditor({ wid, onChange, onSaved, onDelete, onOpenNote, others }) {
  const [kept] = useState(() => readDevice("sentencez", wid)?.data || {});
  const [note, setNote] = useState(() => ({ title: String(kept.title || ""), html: noteHtml(kept), text: String(kept.text || "") }));
  const [msg, setMsg] = useState("");
  const placed = useRef(false);   // has the member put a cursor in the page yet
  const { prefs, look, canPick, setLook } = useLyricLook();
  const [colourRhymes, setColourRhymes] = useState(() => { try { return localStorage.getItem("mcz_note_rhyme_colour") === "1"; } catch { return false; } });
  const [dict, setDict] = useState(null);
  const [dictErr, setDictErr] = useState("");
  const [pic, setPic] = useState({ busy: false, said: "" });
  const addRef = useRef(() => {});
  const editorRef = useRef(null);
  const lookRef = useRef({});
  lookRef.current = { look, dict, rhymes: colourRhymes };
  const editor = useEditor({
    extensions: [StarterKit.configure({ link: { openOnClick: false, autolink: true, isAllowedUri: (url) => allowedUri(url), HTMLAttributes: { rel: "noopener noreferrer nofollow", target: "_blank" } } }), Highlight, Table.configure({ resizable: false }), TableRow, TableHeader, TableCell, NoteImage.configure({ inline: false, allowBase64: false }), NoteStyle, TaskList, TaskItem.configure({ nested: true }), TextAlign.configure({ types: ["heading", "paragraph"] }), LyricLook.configure({ get: () => lookRef.current })],
    content: note.html,
    editorProps: { attributes: { class: PAGE, "aria-label": "Note", role: "textbox" },
      // A click too short to have a length (some trackpads) loses to the browser's own cursor and leaves the picture unselected; settle it after.
      handleDOMEvents: { click: (view, event) => {
        const at = { left: event.clientX, top: event.clientY };
        setTimeout(() => {   // by position, not by target: the page redraws between the press and the click
          const pos = view.isDestroyed ? -1 : view.posAtCoords(at)?.inside ?? -1;
          if (pos >= 0 && view.state.doc.nodeAt(pos)?.type.name === "image" && !view.state.selection.node) editorRef.current?.commands.setNodeSelection(pos);
        }, 30);
        return false;
      } },
      // A pasted or dropped picture file goes through the same upload as the button. Moving a picture already in the note is the editor's own.
      handlePaste: (_view, event) => {
        const files = event.clipboardData?.files;
        if (!files?.length || !isPicturePaste(event.clipboardData.types, files.length)) return false;
        addRef.current(files); return true;
      },
      handleDrop: (view, event, _slice, moved) => {
        const files = event.dataTransfer?.files;
        if (moved || !files?.length) return false;
        event.preventDefault();
        addRef.current(files, { at: view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos }); return true;
      } },
    onFocus: () => { placed.current = true; },
    onUpdate: ({ editor: e }) => setNote((n) => ({ ...n, html: e.getHTML(), text: plain(e) })),
  });
  editorRef.current = editor;
  const on = useEditorState({ editor, selector: ({ editor: e }) => TOOLS.map(([, , , active]) => !!(active && e?.isActive(...active))) });

  useEffect(() => { if (editor) refresh(editor.view); }, [editor, look, dict, colourRhymes]);
  useEffect(() => {
    if (!colourRhymes || dict) return;
    setDictErr("");
    loadDict().then(setDict).catch(() => setDictErr("Couldn't load the rhyme dictionary. Check the connection and switch rhyme colours off and on."));
  }, [colourRhymes, dict]);
  const flipRhymes = () => { const v = !colourRhymes; setColourRhymes(v); try { localStorage.setItem("mcz_note_rhyme_colour", v ? "1" : ""); } catch { /* private window */ } };

  // The one way a picture gets in: uploaded to the member's own FileZ, then shown by our address. Never replaces what is selected.
  addRef.current = async (files, { alt = "", at } = {}) => {
    if (pic.busy) { setPic({ busy: true, said: "Still uploading the last one. Try again in a moment." }); return; }
    const { pictures, note: left } = pickPictures(files);
    if (!pictures.length) { setPic({ busy: false, said: left || "Pick a picture first." }); return; }
    let done = 0, why = "";
    for (const f of pictures) {
      setPic({ busy: true, said: `Uploading ${done + 1} of ${pictures.length}…` });
      try {
        const form = new FormData();
        form.append("file", f, f.name || "picture.png");
        const src = cleanImageSrc((await api("/api/economy/uploads/", { method: "POST", body: form }))?.upload?.url);
        if (!src) throw new Error("The upload didn't come back with an address, so it was not added to the note.");
        if (!editor || editor.isDestroyed) return;
        const pos = Math.min(at ?? editor.state.selection.to, editor.state.doc.content.size);
        editor.chain().insertContentAt(pos, { type: "image", attrs: { src, alt: pictures.length === 1 ? cleanAlt(alt) : "" } }).run();
        leavePicture(editor);
        done += 1;
      } catch (e) { why = e?.message || "That picture could not be uploaded."; break; }
    }
    const added = done ? `${done === 1 ? "Picture" : `${done} pictures`} added, in your FileZ and counting toward your storage. Tap a picture to size, place or caption it.` : "Nothing was added or charged.";
    setPic({ busy: false, said: [why, added, left].filter(Boolean).join(" ") });
  };

  function applyData(d) {
    const html = noteHtml(d);
    editor?.commands.setContent(html, { emitUpdate: false });
    setNote({ title: String(d.title || ""), html, text: editor ? plain(editor) : String(d.text || "") });
  }
  // A version put back: the server already holds it; this device's copy and the page take it.
  function restored(r) {
    writeDevice("sentencez", wid, { updated: r.updated, name: r.name, data: r.data });
    applyData(r.data);
  }

  const empty = noteIsEmpty(note);   // a note that is only a picture is a note
  const name = noteName(note.title, note.text);
  // A note emptied by hand is saved empty; a brand new one that was never typed in is not saved at all.
  const keeping = useWorkSave({
    app: "sentencez", wid, name, data: empty && !kept.html && !kept.text ? null : note,
    apply: (d) => applyData(d),
  });

  const [opened] = useState(note);
  useEffect(() => { onChange({ title: note.title, text: note.text }); if (note !== opened) onSaved(name); }, [note]); // eslint-disable-line

  function addWord(word) {
    if (!editor) return;
    const at = placed.current ? editor.state.selection.from : editor.state.doc.content.size - 1;
    const before = editor.state.doc.textBetween(Math.max(0, at - 1), at);
    editor.chain().insertContentAt(placed.current ? editor.state.selection : at, `${before && !/\s/.test(before) ? " " : ""}${word}`).run();
  }

  const file = name.replace(/[^\p{L}\p{N} _.-]/gu, "").trim() || "note";
  function print() {
    const w = window.open("", "_blank");
    if (!w) { setMsg("Allow pop-ups for this site, then press Save as PDF again."); return; }
    w.document.write(noteDocument(note.title, note.html));
    w.document.close(); w.focus();
    setTimeout(() => { try { w.print(); } catch { /* the window stays open to print from */ } }, 250);
  }

  return (
    <div className="re-card space-y-2" data-tour="sentencez-editor">
      <WorkSaveBar work={keeping} what="note" />
      <input className="neon-input !py-2 font-display text-base font-bold" placeholder="Title" maxLength={120}
             value={note.title} onChange={(e) => setNote((n) => ({ ...n, title: e.target.value }))} aria-label="Title" />
      <div className="sticky top-0 z-10 flex flex-wrap gap-1 rounded-lg bg-neutral-900/95 p-1" role="toolbar" aria-label="Formatting">
        {TOOLS.map(([face, label, run, , style], i) => (
          <button key={label} type="button" title={label} aria-label={label} aria-pressed={on?.[i] || false}
                  className={`h-9 min-w-9 shrink-0 rounded px-2 text-sm ${style || ""} ${on?.[i] ? "bg-cyan-400/30 text-cyan-100" : "text-white/80"}`}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => run(editor.chain().focus()).run()}>
            {face}
          </button>
        ))}
      </div>
      <NoteFormatBar editor={editor} />
      <NoteOutline editor={editor} />
      <NoteInsertBar editor={editor} pictures={{ ...pic, placed, add: (files, o) => addRef.current(files, o) }} />
      <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Add a section">
        {SECTIONS.map((s) => (
          <button key={s} type="button" className="rounded-full bg-white/5 px-2.5 py-1 text-[12px] text-white/75 ring-1 ring-white/10"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => editor?.chain().focus(placed.current ? undefined : "end").insertContent(`<h3>${s}</h3><p></p>`).run()}>＋ {s}</button>
        ))}
      </div>
      <div className="space-y-2" data-tour="sentencez-look">
        <LyricStylePanel prefs={prefs} look={look} canPick={canPick} onChange={setLook} />
        <button type="button" role="switch" aria-checked={colourRhymes} onClick={flipRhymes}
                className={`rounded-full px-2.5 py-1 text-[13px] ring-1 ${colourRhymes ? "bg-mcz-cyan/20 text-mcz-cyan ring-mcz-cyan/40" : "bg-white/5 text-white/70 ring-white/15"}`}>
          🎨 Rhyme colours in the page {colourRhymes ? "on" : "off"} · free
        </button>
        {dictErr && <p className="text-xs text-mcz-ember">{dictErr}</p>}
        {colourRhymes && !dict && !dictErr && <p className="text-xs text-white/55">Loading the rhyme dictionary…</p>}
        <p className="text-[11px] text-white/50">Put a line like Verse, Chorus, Bridge, Intro or Outro (the buttons above add them) and everything under it is tinted as that part. Only how it looks changes — your note and its Word and PDF files are exactly as typed.</p>
      </div>
      <div style={{ fontSize: look.size }} className="[&_.ProseMirror]:!text-[1em] [&_.ProseMirror_p]:text-[1em]"><EditorContent editor={editor} /></div>
      <p className="text-[11px] text-white/55">{wordCount(note.text).toLocaleString()} words · {note.text.length.toLocaleString()} characters</p>
      <NoteTools text={note.text} />
      <NoteShare wid={wid} text={note.text} />
      <NoteRhymes text={note.text} onPick={addWord} />
      {onOpenNote && <NoteLinks wid={wid} text={note.text} others={others} onOpen={onOpenNote} onInsert={addWord} />}
      <NoteVersions wid={wid} onRestore={restored} />
      <div className="flex flex-wrap items-center gap-2" data-tour="sentencez-save">
        <button type="button" className="re-btn !w-auto px-4" disabled={empty && !kept.html && !kept.text} onClick={keeping.saveNow}>💾 Save now · free</button>
        <p className="text-xs text-white/60" role="status">{keeping.status.text || "Saved to this device as you type, and to your account a moment later."}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="re-btn !w-auto px-3" disabled={empty} onClick={() => download(`${file}.doc`, "application/msword", noteDocument(note.title, note.html))}>📝 Word</button>
        <button type="button" className="re-btn !w-auto px-3" disabled={empty} onClick={print}>📄 PDF</button>
        <button type="button" className="re-btn !w-auto px-3" disabled={empty} onClick={() => download(`${file}.txt`, "text/plain", `${note.title}\n\n${note.text}`)}>Text</button>
        <button type="button" className="rounded border border-white/15 px-3 text-sm text-mcz-ember"
                onClick={() => { if (window.confirm(deleteConfirm(name))) { keeping.cancel(); onDelete(); } }}>
          🗑 Move to Trash
        </button>
      </div>
      {msg && <p role="alert" className="text-xs text-mcz-ember">{msg}</p>}
    </div>
  );
}
