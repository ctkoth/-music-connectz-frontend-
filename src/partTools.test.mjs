// Every place a coach's drill door can land (apps/economy/scorecard.py in the backend, whose test keeps the same
// list): each one is a real data-tour anchor here, so a drill button never lands on nothing.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const SRC = fileURLToPath(new URL(".", import.meta.url));

function sources(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return e.name === "mcz2" ? [] : sources(p);   // mcz2 is not mounted
    return /\.jsx?$/.test(e.name) ? [readFileSync(p, "utf8")] : [];
  });
}
const all = sources(SRC).join("\n");

const ANCHORS = ["breathz-pacer", "tunerz-singscale", "tunerz-tuner", "metz-bpm", "metz-beats", "metz-trainer",
  "chordz-diagram", "chordz-progressions", "sentencez-rhymes", "mixz-start", "songz-songmap", "rapz-ridethebeat"];

test("every drill door target is a real anchor", () => {
  for (const a of ANCHORS) {
    assert.ok(all.includes(`data-tour="${a}"`) || all.includes(`tour: "${a}"`), `no data-tour="${a}"`);
  }
});

test("every coach screen has its recorder anchor for the practise-and-record-again door", () => {
  assert.ok(all.includes("data-tour={`${appKey}-take`}"), "InstrumentZ lost its recorder anchor");
  assert.ok(all.includes('data-tour="mimez-take"'), "MimeZ lost its recorder anchor");
});
