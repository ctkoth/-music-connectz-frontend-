// Copy text to the clipboard, and say honestly whether it worked.
// The async Clipboard API needs a secure page and sometimes a permission; an in-app
// browser or an older phone has neither. The fallback is the old select-and-copy
// command on a hidden textarea. If both fail the answer is false, and the screen says
// "select it and copy" rather than showing "Copied" for text that was not.
export async function copyText(text, env = globalThis) {
  const t = String(text ?? "");
  if (!t) return false;
  try {
    if (env.navigator?.clipboard?.writeText) {
      await env.navigator.clipboard.writeText(t);
      return true;
    }
  } catch { /* fall through to the old way */ }
  try {
    const d = env.document;
    if (!d?.body || !d.execCommand) return false;
    const ta = d.createElement("textarea");
    ta.value = t;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none";
    d.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange?.(0, t.length);
    const ok = !!d.execCommand("copy");
    ta.remove();
    return ok;
  } catch { return false; }
}

// What a copied suggestion or piece reads as when pasted: the text and nothing else.
export function pieceText(w) {
  return String(w?.revision?.lyrics || w?.text || "").trim();
}
