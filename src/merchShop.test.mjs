import test from "node:test";
import assert from "node:assert/strict";
import { BLANK, doLine, formBody, formFrom, formProblem, getsLine, joined, keeps, shelfQuery, sizeText, stateText } from "./merchShop.js";

test("the browse query names only what was picked", () => {
  assert.equal(shelfQuery(), "");
  assert.equal(shelfQuery({ q: " tour tee ", category: "apparel", sort: "low" }, 24), "?q=tour+tee&category=apparel&sort=low&offset=24");
  assert.equal(shelfQuery({ id: "7" }), "?id=7");
});
test("a page is added once", () => assert.deepEqual(joined([{ id: 3 }, { id: 2 }], [{ id: 2 }, { id: 1 }]).map((i) => i.id), [3, 2, 1]));
test("what a buyer gets, in a line", () => {
  assert.equal(getsLine({ delivery: "file", gets: [{ name: "kit.zip", size_bytes: 3145728 }] }), "Download · kit.zip, 3.0 MB");
  assert.equal(getsLine({ delivery: "ship", ships_to: "US only", left: 0 }), "Shipped · US only · Sold out");
  assert.equal(getsLine({ delivery: "ship", left: null }), "Shipped");
  assert.equal(getsLine({ delivery: "" }), "");
  assert.equal(sizeText(0), "1 KB");
});
test("a form goes out and comes back the same", () => {
  const f = { ...BLANK, title: " Hoodie ", price: "$30", delivery: "ship", shipping: "5", stock: "4", options: "S, M,, L" };
  assert.equal(formProblem(f), "");
  const b = formBody(f);
  assert.deepEqual([b.title, b.price_cents, b.shipping_cents, b.stock, b.options], ["Hoodie", 3000, 500, "4", ["S", "M", "L"]]);
  const back = formFrom({ ...b, left: 4 });
  assert.deepEqual([back.price, back.shipping, back.stock, back.options], ["30", "5", "4", "S, M, L"]);
  assert.equal("shipping_cents" in formBody({ ...f, delivery: "file" }), false);
});
test("a form that can't go says why", () => {
  assert.match(formProblem(BLANK), /how buyers get it/);
  assert.match(formProblem({ ...BLANK, delivery: "file" }), /title/);
  assert.match(formProblem({ ...BLANK, delivery: "file", title: "a", price: "x" }), /price/);
  assert.match(formProblem({ ...BLANK, delivery: "ship", title: "a", price: "5", shipping: "free" }), /shipping/);
});
test("the fee is never taken off the shipping", () => {
  assert.deepEqual(keeps(3000, 500, [10, 5]), [3200, 3350]);
  assert.equal(keeps(0, 0, [10]), null);
  assert.equal(keeps(100, 0, []), null);
});
test("an order reads from each side, and a refund says what it costs", () => {
  const usd = (c) => `$${c / 100}`;
  assert.equal(stateText({ state: "to_ship", selling: true }), "Send this");
  assert.equal(stateText({ state: "sent", selling: false, problem: "torn" }), "You said something's wrong");
  const o = { price_cents: 3500, net_received_cents: 3200, buyer: "sam", seller: "ann" };
  assert.match(doLine({ ...o, state: "done" }, "refund", usd), /Costs you \$35\. You were paid \$32/);
  assert.match(doLine({ ...o, state: "sent" }, "refund", usd), /costs you nothing/);
});
