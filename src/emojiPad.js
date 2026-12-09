// A searchable emoji library on every writing box: runs at the document level (started in main.jsx), so a new screen is
// covered without wiring. A 😀 button sits on the focused field; the picker loads on its first press. Free, on the
// device: the emoji list is served from /emoji/data.json. `data-noemoji` on a field or a parent turns it off.
import { takesEmoji, withEmoji } from "./emojiField.js";

export function startEmojiPad() {
  let field = null, button = null, sheet = null, range = null;

  const describe = (el) => ({
    tag: el.tagName, type: el.getAttribute("type") || "", editable: el.isContentEditable, readOnly: el.readOnly, disabled: el.disabled,
    autocomplete: el.getAttribute("autocomplete"), name: el.getAttribute("name"), placeholder: el.getAttribute("placeholder"),
    label: el.getAttribute("aria-label"), inputMode: el.getAttribute("inputmode"), off: !!el.closest("[data-noemoji]"),
  });

  const place = () => {
    if (!button || !field) return;
    if (!field.isConnected) { hide(); return; }
    const r = field.getBoundingClientRect();
    button.style.display = r.width && r.bottom > 0 && r.top < window.innerHeight ? "block" : "none";
    button.style.top = `${Math.max(4, r.top - 18)}px`;
    button.style.left = `${Math.min(window.innerWidth - 40, Math.max(4, r.right - 34))}px`;
  };

  const remember = () => {
    const s = window.getSelection();
    if (field?.isContentEditable && s.rangeCount && field.contains(s.anchorNode)) range = s.getRangeAt(0).cloneRange();
  };

  function insert(emoji) {
    if (!field?.isConnected) return;
    if (field.isContentEditable) {
      field.focus({ preventScroll: true });
      if (range) { const s = window.getSelection(); s.removeAllRanges(); s.addRange(range); }
      document.execCommand("insertText", false, emoji);
      remember();
      return;
    }
    const next = withEmoji(field.value, field.selectionStart, field.selectionEnd, emoji, field.maxLength);
    if (!next) return;
    // The native setter, then an input event: React only hears a change made this way.
    const proto = field.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, "value").set.call(field, next.value);
    field.dispatchEvent(new Event("input", { bubbles: true }));
    field.setSelectionRange(next.caret, next.caret);
  }

  function close() { sheet?.remove(); sheet = null; }
  function hide() { close(); button?.remove(); button = null; field = null; range = null; }

  async function open() {
    if (sheet) { close(); return; }
    remember();
    field.blur();   // puts the phone keyboard away so the library has the room
    sheet = document.createElement("div");
    sheet.setAttribute("data-emojipad", "");
    sheet.style.cssText = "position:fixed;left:0;right:0;bottom:0;z-index:10000;background:#171321;border-top:1px solid #ffffff30;padding:6px;display:flex;flex-direction:column;align-items:center";
    const done = document.createElement("button");
    done.type = "button"; done.textContent = "Done ✕";
    done.style.cssText = "align-self:flex-end;color:#fff;padding:6px 12px;font-size:14px";
    done.onclick = close;
    sheet.append(done);
    document.body.append(sheet);
    const mine = sheet;
    try {
      const { Picker } = await import("emoji-picker-element");
      if (sheet !== mine) return;
      const picker = new Picker({ dataSource: "/emoji/data.json" });
      picker.className = "dark";
      picker.style.cssText = "width:100%;max-width:420px;height:min(46vh,360px)";
      picker.addEventListener("emoji-click", (e) => e.detail.unicode && insert(e.detail.unicode));
      sheet.append(picker);
    } catch {
      done.textContent = "The emoji library didn't load. Close ✕";
    }
  }

  document.addEventListener("focusin", (e) => {
    const el = e.target;
    if (!(el instanceof HTMLElement) || el.closest("[data-emojipad]") || el === button) return;
    // Inside the picker's shadow tree events retarget to the <emoji-picker> host, caught by the check above.
    if (!takesEmoji(describe(el))) { if (!sheet) hide(); return; }
    if (el !== field) { close(); range = null; }
    field = el;
    if (!button) {
      button = document.createElement("button");
      button.type = "button"; button.textContent = "😀";
      button.setAttribute("aria-label", "Add emoji"); button.setAttribute("data-emojipad", "");
      button.style.cssText = "position:fixed;z-index:9999;width:34px;height:34px;border-radius:999px;background:#241d35;border:1px solid #ffffff40;font-size:18px;line-height:1";
      button.addEventListener("pointerdown", (ev) => ev.preventDefault());   // the field keeps its caret
      button.onclick = open;
      document.body.append(button);
    }
    place();
  });
  document.addEventListener("selectionchange", remember);
  // Tapping elsewhere puts both away; a tap on the field, the button or the library does not.
  document.addEventListener("pointerdown", (e) => {
    if (field && e.target !== field && !field.contains(e.target) && !e.target.closest?.("[data-emojipad]")) hide();
  }, true);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  window.addEventListener("scroll", place, true);
  window.addEventListener("resize", place);
  window.addEventListener("popstate", hide);
  new MutationObserver(() => { if (field) place(); }).observe(document.body, { childList: true, subtree: true, attributeFilter: ["hidden"] });
}
