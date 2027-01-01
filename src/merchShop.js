// MerchZ's plain half: categories, the browse query, a listing form in and out, and what an order's state is called on each side.
// Prices, limits, what a button may do and every refusal are the server's (merch.py, merch_orders.py).
import { centsFrom } from "./beatStore.js";

export const CATS = [["", "Everything"], ["apparel", "Clothes"], ["art", "Art"], ["samples", "Sample packs"], ["accessories", "Accessories"],
  ["digital", "Digital"], ["routines", "Routines"], ["beats", "Beats"]];
export const SORTS = [["new", "Newest"], ["popular", "Most sold"], ["low", "Price: low first"], ["high", "Price: high first"]];
export const catName = (key) => CATS.find(([k]) => k === key)?.[1] || "Other";

export function shelfQuery({ q = "", category = "", sort = "new", by = "", id = "" } = {}, offset = 0) {
  const p = new URLSearchParams();
  if (id) p.set("id", id);
  if (q.trim()) p.set("q", q.trim());
  if (category) p.set("category", category);
  if (sort && sort !== "new") p.set("sort", sort);
  if (by) p.set("by", by);
  if (offset) p.set("offset", String(offset));
  return p.size ? `?${p}` : "";
}

/** A page added under the last one, nothing twice: something new listed meanwhile moves every page down by one. */
export const joined = (old, more) => { const have = new Set(old.map((i) => i.id)); return [...old, ...more.filter((i) => !have.has(i.id))]; };

export const sizeText = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(b >= 10485760 ? 0 : 1)} MB` : `${Math.max(1, Math.round((b || 0) / 1024))} KB`);

/** "Download · 2 files, 41 MB" or "Shipped · US only · 3 left". */
export function getsLine(it) {
  if (it.delivery === "file") {
    const n = it.gets?.length || 0, size = (it.gets || []).reduce((a, f) => a + (f.size_bytes || 0), 0);
    return n ? `Download · ${n === 1 ? it.gets[0].name : `${n} files`}, ${sizeText(size)}` : "Download";
  }
  if (it.delivery === "ship") return ["Shipped", it.ships_to, it.left === 0 ? "Sold out" : it.left != null ? `${it.left} left` : ""].filter(Boolean).join(" · ");
  return "";
}

export const BLANK = { title: "", description: "", category: "apparel", price: "", delivery: "", shipping: "", ships_to: "", stock: "", options: "" };
const dollars = (c) => (c ? (c / 100).toFixed(2).replace(/\.00$/, "") : "");
export const formFrom = (it) => ({ title: it.title, description: it.description || "", category: it.category, price: dollars(it.price_cents), delivery: it.delivery || "",
  shipping: dollars(it.shipping_cents), ships_to: it.ships_to || "", stock: it.left == null ? "" : String(it.left), options: (it.options || []).join(", ") });

/** What to fix before sending, or "". The server checks everything again. */
export function formProblem(f) {
  if (!f.delivery) return "Say how buyers get it.";
  if (!f.title.trim()) return "Give it a title.";
  if (centsFrom(f.price) == null) return "Set a price.";
  if (f.delivery === "ship" && f.shipping && centsFrom(f.shipping) == null) return "The shipping price isn't an amount.";
  return "";
}
export function formBody(f) {
  const body = { title: f.title.trim(), description: f.description.trim(), category: f.category, price_cents: centsFrom(f.price), delivery: f.delivery };
  return f.delivery === "ship" ? { ...body, shipping_cents: centsFrom(f.shipping) || 0, ships_to: f.ships_to.trim(), stock: f.stock.trim(),
    options: f.options.split(",").map((s) => s.trim()).filter(Boolean) } : body;
}

/** What a seller is paid for a sale, least and most: the fee is the buyer's plan's and comes off the price, never off the shipping. */
export function keeps(price, shipping, fees) {
  if (!price || !fees?.length) return null;
  const at = (pct) => price - Math.round((price * pct) / 100) + (shipping || 0);
  return [at(Math.max(...fees)), at(Math.min(...fees))];
}

const STATE = { to_ship: ["Waiting for the seller to send it", "Send this"], sent: ["On its way", "Sent, waiting for it to arrive"], done: ["Yours", "Paid to you"], refunded: ["Money back", "Refunded"] };
export const stateText = (o) => (o.problem && o.state === "sent" ? (o.selling ? "The buyer says something's wrong" : "You said something's wrong") : STATE[o.state]?.[o.selling ? 1 : 0] || "");

export const DO = { sent: "I sent it", tracking: "Save tracking", refund: "Give the money back", cancel: "Cancel the order", arrived: "It arrived", problem: "Something's wrong", pay: "Pay the seller" };
/** What pressing it does to the money, before it is pressed. */
export function doLine(o, what, usd) {
  if (what === "arrived") return "Pays the seller. Check it first.";
  if (what === "cancel") return `+${usd(o.price_cents)} back to you`;
  if (what === "pay") return `${usd(o.net_received_cents)} goes to @${o.seller}`;
  if (what === "refund") return o.state === "done" ? `Costs you ${usd(o.price_cents)}. You were paid ${usd(o.net_received_cents)}, and the platform's part isn't returned.` : `${usd(o.price_cents)} goes back to @${o.buyer}. It costs you nothing.`;
  return "";
}
