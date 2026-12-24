// The selected picture in a SentenceZ note: width, side, caption and description. Free, on the page, one Undo step each.
// Pinned above the dock, outside the page's own flow: in the flow it moved the picture between a finger going down and coming up,
// and opened a screen or two above the picture that was tapped.
import { createPortal } from "react-dom";
import { cleanAlign, cleanWidth, IMAGE_ALIGNS, IMAGE_ALT_MAX, IMAGE_WIDTHS, typedLine } from "../noteInsert.js";
import { leavePicture } from "../noteImageExt.js";

const SIDE = { left: "⇤ Left", center: "↔ Center", right: "⇥ Right" };
const B = "h-8 rounded px-2 text-xs bg-white/5 hover:bg-white/10";
const face = (on) => `${B} ${on ? "!bg-cyan-400/30 text-cyan-100" : "text-white/80"}`;
const keep = (e) => e.preventDefault();   // the picture stays selected while a button is pressed

export default function NotePicture({ editor, attrs, onRemove }) {
  const done = () => { leavePicture(editor); editor.commands.focus(); };
  // An attribute step leaves the selection where it is; replacing the node would drop it after the first press.
  const set = (key, value) => editor.chain().command(({ tr, state }) => {
    const { node, from } = state.selection;
    if (node?.type.name !== "image") return false;
    tr.setNodeAttribute(from, key, value);
    return true;
  }).run();
  const width = cleanWidth(attrs.width);
  const side = cleanAlign(attrs.align);
  return createPortal(
    <div className="fixed inset-x-2 bottom-36 z-40 mx-auto max-w-xl space-y-2 rounded-lg bg-neutral-900 p-2 shadow-xl ring-1 ring-cyan-300/50" data-tour="sentencez-picture" role="group" aria-label="Selected picture">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs text-white/60">This picture · free</span>
        {IMAGE_WIDTHS.map((w) => (
          <button key={w} type="button" className={face(w === width)} aria-pressed={w === width} onMouseDown={keep} onClick={() => set("width", w)}>{w}%</button>
        ))}
        {IMAGE_ALIGNS.map((a) => (
          <button key={a} type="button" className={face(a === side)} aria-pressed={a === side} onMouseDown={keep} onClick={() => set("align", a)}>{SIDE[a]}</button>
        ))}
        <button type="button" className={`${B} text-white/80`} onMouseDown={keep} onClick={onRemove}>Remove picture</button>
        <button type="button" className={`${B} ml-auto text-cyan-100`} onMouseDown={keep} onClick={done}>Done</button>
      </div>
      <input aria-label="Caption" data-nomemo="true" className="neon-input w-full !py-1 text-sm" maxLength={IMAGE_ALT_MAX} placeholder="Caption under the picture (optional)"
             value={attrs.caption || ""} onChange={(e) => set("caption", typedLine(e.target.value))} />
      <input aria-label="Picture description" data-nomemo="true" className="neon-input w-full !py-1 text-sm" maxLength={IMAGE_ALT_MAX} placeholder="Description for screen readers (not shown)"
             value={attrs.alt || ""} onChange={(e) => set("alt", typedLine(e.target.value))} />
    </div>,
    document.body,
  );
}
