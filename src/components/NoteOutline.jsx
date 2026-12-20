// A note's outline: its headings, one tap each to jump there. Free, on the device, changes nothing in the note. Only drawn for a note with two or more headings.
import { useEditorState } from "@tiptap/react";
import { indentOf, outlineOf } from "../noteOutline.js";

export default function NoteOutline({ editor }) {
  const items = useEditorState({ editor, selector: ({ editor: e }) => (e ? outlineOf(e.state.doc) : []), equalityFn: (a, b) => JSON.stringify(a) === JSON.stringify(b) }) || [];
  if (!editor || items.length < 2) return null;
  return (
    <details className="rounded-lg bg-white/[0.04] p-2 text-xs" data-tour="sentencez-outline">
      <summary className="cursor-pointer font-semibold text-white">📑 Outline · {items.length} headings <span className="font-normal text-white/55">· tap one to jump · free</span></summary>
      <ul className="mt-1 space-y-0.5">
        {items.map((h) => (
          <li key={h.pos} style={{ paddingLeft: `${indentOf(items, h) * 14}px` }}>
            <button type="button" className="w-full truncate rounded px-1 py-1 text-left text-mcz-cyan hover:bg-white/5"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => editor.chain().focus().setTextSelection(h.pos + 1).scrollIntoView().run()}>{h.text}</button>
          </li>
        ))}
      </ul>
    </details>
  );
}
