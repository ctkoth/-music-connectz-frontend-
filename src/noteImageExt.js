// SentenceZ pictures: the one editor node. A picture can only be one of the member's own uploads (see noteInsert.cleanImageSrc),
// on the way in (pasted or reloaded html) as well as from the picker, so a note cannot carry an outside address or a data: URI.
import Image from "@tiptap/extension-image";
import { cleanImageSrc, cleanAlt } from "./noteInsert.js";

export const NoteImage = Image.extend({
  parseHTML() {
    return [{ tag: "img[src]", getAttrs: (el) => (cleanImageSrc(el.getAttribute("src")) ? {} : false) }];
  },
  addAttributes() {
    return {
      src: { default: null, parseHTML: (el) => cleanImageSrc(el.getAttribute("src")) || null },
      alt: { default: "", parseHTML: (el) => cleanAlt(el.getAttribute("alt")) },
    };
  },
});
