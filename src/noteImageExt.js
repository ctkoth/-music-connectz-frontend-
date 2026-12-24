// SentenceZ pictures: the one editor node. A picture can only be one of the member's own uploads (see noteInsert.cleanImageSrc),
// on the way in (pasted or reloaded html) as well as from the picker, so a note cannot carry an outside address or a data: URI.
// With no width, side or caption it is saved as the plain <img> older notes hold; with any of them, as a <figure> around it.
import Image from "@tiptap/extension-image";
import { Selection } from "@tiptap/pm/state";
import { cleanImageSrc, cleanAlt, cleanWidth, cleanAlign, plainPicture } from "./noteInsert.js";

/** Put the cursor in the words after a selected picture: with the picture still selected, the next letter typed would replace it. */
export function leavePicture(editor) {
  editor.commands.command(({ tr }) => {
    if (tr.selection.node?.type.name !== "image") return false;
    const next = Selection.findFrom(tr.doc.resolve(tr.selection.to), 1, true);
    if (next) tr.setSelection(next); else tr.insert(tr.selection.to, tr.doc.type.schema.nodes.paragraph.create()).setSelection(Selection.atEnd(tr.doc));
    return true;
  });
}

const imgOf = (el) => (el.tagName === "IMG" ? el : el.querySelector("img[src]"));
const ours = (el) => (cleanImageSrc(imgOf(el)?.getAttribute("src")) ? {} : false);

export const NoteImage = Image.extend({
  parseHTML() {
    return [{ tag: "figure[data-note-picture]", priority: 60, getAttrs: ours }, { tag: "img[src]", getAttrs: ours }];
  },
  addAttributes() {
    return {
      src: { default: null, parseHTML: (el) => cleanImageSrc(imgOf(el)?.getAttribute("src")) || null },
      alt: { default: "", parseHTML: (el) => cleanAlt(imgOf(el)?.getAttribute("alt")) },
      width: { default: 100, parseHTML: (el) => (el.tagName === "IMG" ? 100 : cleanWidth(imgOf(el)?.getAttribute("width"))) },
      align: { default: "left", parseHTML: (el) => cleanAlign(el.getAttribute("data-align")) },
      caption: { default: "", parseHTML: (el) => (el.tagName === "IMG" ? "" : cleanAlt(el.querySelector("figcaption")?.textContent)) },
    };
  },
  renderHTML({ node }) {
    const { src, alt, width, align, caption } = node.attrs;
    if (plainPicture(node.attrs)) return ["img", { src, alt }];
    const side = cleanAlign(align);
    const cap = cleanAlt(caption);
    return ["figure", { "data-note-picture": "", "data-align": side, style: `text-align:${side}` },
      ["img", { src, alt, width: `${cleanWidth(width)}%`, style: "display:inline-block" }],
      ...(cap ? [["figcaption", {}, cap]] : [])];
  },
});
