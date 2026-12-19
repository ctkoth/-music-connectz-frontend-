// SentenceZ's page, coloured: each part of the song (a heading or line like "Verse 1", "Chorus", "Bridge") tints the blocks
// under it, and rhyming words are underlined in their family's colour. Decorations only — the note's own text and html are
// never touched, so saving, Word and PDF export come out exactly as typed. Colours come from src/lyricStyle.js.
import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { analyze } from "./rhymes.js";
import { fmtCss, headerOf, tint } from "./lyricStyle.js";

export const lyricKey = new PluginKey("lyricLook");

/** Text of each textblock in document order, with where it starts. A hard break counts as one space, so offsets line up. */
export function blocksOf(doc) {
  const out = [];
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true;
    out.push({ pos, size: node.content.size, text: node.textBetween(0, node.content.size, "", " ") });
    return false;
  });
  return out;
}

export function buildDecorations(doc, { look, dict, rhymes, mode = "near" }, DecorationImpl = Decoration, SetImpl = DecorationSet) {
  const blocks = blocksOf(doc);
  const decos = [];
  let cur = null;
  blocks.forEach((b) => {
    const h = headerOf(b.text);
    if (h) cur = h;
    if (!cur) return;
    const col = look.sections[cur];
    decos.push(DecorationImpl.node(b.pos, b.pos + b.size + 2, {
      style: `border-left:4px solid ${col};background:${tint(col, h ? 0.22 : 0.09)};padding-left:8px;border-radius:2px;${h ? `color:${col};font-weight:600;` : ""}${fmtCss(look.fmt, cur)}`,
    }));
  });
  if (rhymes && dict) {
    // header blocks are labels, not lyrics: they stay out of the reading
    const a = analyze(dict, blocks.map((b) => (headerOf(b.text) ? "" : b.text)).join("\n"), mode);
    a.lines.forEach((l, i) => {
      const b = blocks[i];
      if (!b) return;
      for (const w of l.words) {
        if (w.family < 0 || w.end > b.size) continue;
        const colr = look.rhymes[w.family];
        decos.push(DecorationImpl.inline(b.pos + 1 + w.start, b.pos + 1 + w.end, {
          style: `text-decoration:underline;text-decoration-thickness:3px;text-underline-offset:4px;`
            + `text-decoration-color:${colr || "#ffffff80"};text-decoration-style:${colr ? "solid" : "dotted"};${fmtCss(look.fmt, `r${w.family}`)}`,
        }));
      }
    });
  }
  return SetImpl.create(doc, decos);
}

/** `get()` answers the current { look, dict, rhymes }; call `refresh(view)` after any of them changes. */
export const LyricLook = Extension.create({
  name: "lyricLook",
  addOptions() { return { get: () => ({ look: null }) }; },
  addProseMirrorPlugins() {
    const get = this.options.get;
    let cache = null;
    return [new Plugin({
      key: lyricKey,
      props: {
        decorations(state) {
          const g = get();
          if (!g.look) return null;
          if (cache && cache.doc === state.doc && cache.g.look === g.look && cache.g.dict === g.dict && cache.g.rhymes === g.rhymes) return cache.set;
          const set = buildDecorations(state.doc, g);
          cache = { doc: state.doc, g, set };
          return set;
        },
      },
    })];
  },
});

export const refresh = (view) => { try { view.dispatch(view.state.tr.setMeta(lyricKey, true)); } catch { /* editor already gone */ } };
