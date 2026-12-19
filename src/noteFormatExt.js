// The editor side of SentenceZ's font and colour: one mark, `noteStyle`, written as a <span style="…"> that Word reads too.
import { Mark } from "@tiptap/core";
import { cleanTextColor, cssOfFont, fontKeyOf } from "./noteFormat.js";

export const NoteStyle = Mark.create({
  name: "noteStyle",
  addAttributes() {
    return {
      font: { default: null, parseHTML: (el) => fontKeyOf(el.style.fontFamily) || null, renderHTML: () => ({}) },
      color: { default: null, parseHTML: (el) => cleanTextColor(el.style.color) || null, renderHTML: () => ({}) },
    };
  },
  parseHTML() {
    return [{ tag: "span", getAttrs: (el) => {
      const font = fontKeyOf(el.style.fontFamily);
      const color = cleanTextColor(el.style.color);
      return font || color ? { font: font || null, color: color || null } : false;
    } }];
  },
  renderHTML({ mark }) {
    const font = cssOfFont(mark.attrs.font);
    const color = cleanTextColor(mark.attrs.color);
    const style = `${font ? `font-family:${font};` : ""}${color ? `color:${color};` : ""}`;
    return ["span", style ? { style } : {}, 0];
  },
  addCommands() {
    return {
      setNoteFont: (key) => ({ chain }) => (cssOfFont(key) ? chain().setMark(this.name, { font: key }).run() : false),
      setNoteColor: (c) => ({ chain }) => (cleanTextColor(c) ? chain().setMark(this.name, { color: cleanTextColor(c) }).run() : false),
      clearNoteFont: () => ({ chain }) => chain().setMark(this.name, { font: null }).run(),
      clearNoteColor: () => ({ chain }) => chain().setMark(this.name, { color: null }).run(),
    };
  },
});
