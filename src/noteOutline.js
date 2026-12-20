// SentenceZ's outline: the headings of a note, in order, so a long note can be jumped around. Pure (takes a ProseMirror-shaped doc).
/** doc: anything with descendants((node, pos) => ...). -> [{ level, text, pos }] for every non-empty heading, in page order. */
export function outlineOf(doc) {
  const out = [];
  doc?.descendants?.((node, pos) => {
    if (node.type?.name === "heading") {
      const text = String(node.textContent || "").trim();
      if (text) out.push({ level: Math.min(3, Math.max(1, node.attrs?.level || 1)), text: text.slice(0, 120), pos });
    }
    return true;
  });
  return out;
}
/** Indent in steps, never deeper than the shallowest heading present, so a note that only uses H2 and H3 is not indented for a missing H1. */
export const indentOf = (items, item) => Math.max(0, item.level - Math.min(...items.map((i) => i.level)));
