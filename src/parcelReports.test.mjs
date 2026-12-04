import test from "node:test";
import assert from "node:assert/strict";
import {
  WINDOWS, barWidths, bucketLabel, clickLine, exportQuery, gainedLine, moreLine, pctText, reportQuery, windowLabel,
} from "./parcelReports.js";

test("a rate the server could not make stays a dash, and a real zero stays a zero", () => {
  assert.equal(pctText(null), "—");
  assert.equal(pctText(undefined), "—");
  assert.equal(pctText(0), "0%");
  assert.equal(pctText(25), "25%");
  assert.equal(pctText(12.5), "12.5%");
});

test("the click line says why there is no number", () => {
  assert.equal(clickLine({ reached: 0, tracked: false }), "Nobody reached");
  assert.equal(clickLine({ reached: 40, tracked: false }), "No link to count");
  assert.equal(clickLine({ reached: 40, tracked: true, clicked: 10 }), "10 of 40 people clicked");
  assert.equal(clickLine({ reached: 40, tracked: true, clicked: 0 }), "0 of 40 people clicked");
  assert.equal(clickLine(null), "");
});

test("bars scale to the busiest bucket and an empty week is zero, not invented", () => {
  assert.deepEqual(barWidths([{ reached: 0 }, { reached: 20 }, { reached: 40 }]), [0, 50, 100]);
  assert.deepEqual(barWidths([{ reached: 0 }, { reached: 0 }]), [0, 0]);
  assert.deepEqual(barWidths([{ clicked: 3 }], "clicked"), [100]);
  assert.deepEqual(barWidths([]), []);
  assert.deepEqual(barWidths([{ reached: -5 }, { reached: "x" }, {}]), [0, 0, 0]);
});

test("bucket labels read in the server's UTC date, a day or a week", () => {
  assert.equal(bucketLabel({ start: "2026-12-04" }, "day"), "Fri 4");
  assert.equal(bucketLabel({ start: "2026-12-04" }, "week"), "from 4 Dec");
  assert.equal(bucketLabel({ start: "nonsense" }, "day"), "");
});

test("windows and the two query strings", () => {
  assert.deepEqual(WINDOWS, [7, 30, 90, "all"]);
  assert.equal(windowLabel(7), "Last 7 days");
  assert.equal(windowLabel("all"), "All time");
  assert.equal(reportQuery(90), "?days=90");
  assert.equal(reportQuery("all"), "?days=all");
  assert.equal(reportQuery("junk"), "?days=30");
  assert.equal(exportQuery(30, "csv"), "?days=30&file=csv");
  assert.equal(exportQuery("all", "json"), "?days=all&file=json");
  assert.equal(exportQuery(7, "pdf"), "?days=7&file=csv");
  assert.ok(!exportQuery(7, "csv").includes("format="));
});

test("the 'more' and 'gained' lines", () => {
  assert.equal(moreLine(0), "");
  assert.equal(moreLine(1), "1 more campaign isn't listed here — the file has it.");
  assert.equal(moreLine(5), "5 more campaigns aren't listed here — the file has all of them.");
  assert.equal(gainedLine({ gained: null }), "");
  assert.equal(gainedLine({ gained: 0 }), "No new followers in this window");
  assert.equal(gainedLine({ gained: 1 }), "+1 follower in this window");
  assert.equal(gainedLine({ gained: 4 }), "+4 followers in this window");
});
