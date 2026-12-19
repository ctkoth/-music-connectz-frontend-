// SentenceZ: links and tables. Free at every tier (ordinary writing tools); on the device, nothing is sent.
import { useState } from "react";
import { useEditorState } from "@tiptap/react";
import { api } from "../api.js";
import { cleanImageSrc, imageProblem, cleanAlt, IMAGE_ALT_MAX, cleanHref, tableSize, canAddRow, canAddCol, TABLE_MAX_ROWS, TABLE_MAX_COLS } from "../noteInsert.js";

const B = "h-8 rounded px-2 text-xs text-white/80 bg-white/5 hover:bg-white/10 disabled:opacity-40";

export default function NoteInsertBar({ editor }) {
  const [url, setUrl] = useState("");
  const [rows, setRows] = useState(3);
  const [cols, setCols] = useState(3);
  const [said, setSaid] = useState("");
  const [alt, setAlt] = useState("");
  const [busy, setBusy] = useState(false);
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      if (!e) return { link: "", inTable: false, r: 0, c: 0, img: false };
      let r = 0, c = 0;
      const { $from } = e.state.selection;
      for (let d = $from.depth; d > 0; d--) {
        const n = $from.node(d);
        if (n.type.name === "table") { r = n.childCount; c = n.firstChild ? n.firstChild.childCount : 0; break; }
      }
      return { link: e.getAttributes("link").href || "", inTable: e.isActive("table"), r, c, img: e.isActive("image") };
    },
  });
  if (!editor) return null;
  const chain = () => editor.chain().focus();

  const setLink = () => {
    const href = cleanHref(url);
    if (!href) { setSaid("That is not a web or email address. Use https://… or name@site.com."); return; }
    const empty = editor.state.selection.empty;
    if (empty) chain().insertContent({ type: "text", text: href, marks: [{ type: "link", attrs: { href } }] }).run();
    else chain().extendMarkRange("link").setLink({ href }).run();
    setUrl(""); setSaid(empty ? "Link added." : "Linked the selected words.");
  };
  const makeTable = () => {
    const { rows: r, cols: c } = tableSize(rows, cols);
    chain().insertTable({ rows: r, cols: c, withHeaderRow: true }).run();
    setSaid(`Table ${r} × ${c} added. Tab moves between cells.`);
  };

  const addPicture = async (file) => {
    const why = imageProblem(file);
    if (why) { setSaid(why); return; }
    setBusy(true); setSaid("Uploading…");
    try {
      const form = new FormData();
      form.append("file", file, file.name || "picture.png");
      const res = await api("/api/economy/uploads/", { method: "POST", body: form });
      const src = cleanImageSrc(res?.upload?.url);
      if (!src) throw new Error("The upload didn't come back with an address, so nothing was added to the note.");
      chain().setImage({ src, alt: cleanAlt(alt) }).run();
      setAlt(""); setSaid("Picture added. It is in your FileZ and counts toward your storage.");
    } catch (e) { setSaid(e?.message || "That picture could not be uploaded. Nothing was added or charged."); }
    finally { setBusy(false); }
  };

  return (
    <div className="space-y-2" data-tour="sentencez-insert">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Link">
        <input aria-label="Link address" data-nomemo="true" className="neon-input !w-56 max-w-full !py-1 text-sm" placeholder="Link to… https://"
               value={url} onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); setLink(); } }} />
        <button type="button" className={B} onMouseDown={(e) => e.preventDefault()} onClick={setLink}>🔗 Link · free</button>
        {s.link && (
          <>
            <a className="max-w-[12rem] truncate text-xs text-cyan-200 underline" href={s.link} target="_blank" rel="noopener noreferrer nofollow">{s.link}</a>
            <button type="button" className={B} onMouseDown={(e) => e.preventDefault()} onClick={() => { chain().extendMarkRange("link").unsetLink().run(); setSaid("Link removed. The words stay."); }}>Remove link</button>
          </>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Table">
        <label className="text-xs text-white/60">Table
          <input type="number" min={1} max={TABLE_MAX_ROWS} aria-label="Rows" data-nomemo="true" className="neon-input !mx-1 !inline-block !w-14 !py-1 text-sm" value={rows} onChange={(e) => setRows(e.target.value)} />rows ×
          <input type="number" min={1} max={TABLE_MAX_COLS} aria-label="Columns" data-nomemo="true" className="neon-input !mx-1 !inline-block !w-14 !py-1 text-sm" value={cols} onChange={(e) => setCols(e.target.value)} />cols
        </label>
        <button type="button" className={B} onMouseDown={(e) => e.preventDefault()} onClick={makeTable}>▦ Insert table · free</button>
        {s.inTable && (
          <>
            <button type="button" className={B} disabled={!canAddRow(s.r)} onMouseDown={(e) => e.preventDefault()} onClick={() => chain().addRowAfter().run()}>+ Row</button>
            <button type="button" className={B} disabled={!canAddCol(s.c)} onMouseDown={(e) => e.preventDefault()} onClick={() => chain().addColumnAfter().run()}>+ Column</button>
            <button type="button" className={B} disabled={s.r <= 1} onMouseDown={(e) => e.preventDefault()} onClick={() => chain().deleteRow().run()}>− Row</button>
            <button type="button" className={B} disabled={s.c <= 1} onMouseDown={(e) => e.preventDefault()} onClick={() => chain().deleteColumn().run()}>− Column</button>
            <button type="button" className={`${B} !text-red-300`} onMouseDown={(e) => e.preventDefault()}
                    onClick={() => { if (window.confirm("Delete this table and everything in it? Undo (Ctrl+Z) brings it back.")) { chain().deleteTable().run(); setSaid("Table deleted."); } }}>Delete table</button>
            <span className="text-xs text-white/50">{s.r} × {s.c} (up to {TABLE_MAX_ROWS} × {TABLE_MAX_COLS})</span>
          </>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Picture">
        <input aria-label="Describe the picture" data-nomemo="true" className="neon-input !w-56 max-w-full !py-1 text-sm" maxLength={IMAGE_ALT_MAX} placeholder="Describe it (for screen readers)"
               value={alt} onChange={(e) => setAlt(e.target.value)} />
        <label className={`${B} inline-flex cursor-pointer items-center ${busy ? "opacity-50" : ""}`}>
          🖼 Add picture · free
          <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" disabled={busy} aria-label="Add a picture"
                 onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; addPicture(f); }} />
        </label>
        {s.img && <button type="button" className={B} onMouseDown={(e) => e.preventDefault()} onClick={() => { chain().deleteSelection().run(); setSaid("Picture removed from the note. The file stays in FileZ."); }}>Remove picture</button>}
        <span className="text-xs text-white/50">Stored in your FileZ, counts toward your plan's storage; anyone with a picture's address can open it.</span>
      </div>
      {said && <p role="status" className="text-xs text-white/60">{said}</p>}
    </div>
  );
}
