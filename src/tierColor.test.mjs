import test from "node:test";
import assert from "node:assert/strict";
import { TIERS, chartRows, paid, parts, sharedParts, tierOf } from "./tierColor.js";
import { downloadKey, stepBody } from "./memberStepCore.js";
import { fileName } from "./memberPath.js";

test("purple is the owner, gray is free, blue is premium, green is statz", () => {
  assert.deepEqual(TIERS.map((t) => t.key), ["owner", "free", "premium", "statz"]);
  const rgb = (k) => tierOf(k).hex.match(/\w\w/g).map((h) => parseInt(h, 16));
  const [r, g, b] = rgb("owner");
  assert.ok(r > g && b > g);
  assert.ok(Math.max(...rgb("free")) - Math.min(...rgb("free")) < 30);
  assert.equal(Math.max(...rgb("premium")), rgb("premium")[2]);
  assert.equal(Math.max(...rgb("statz")), rgb("statz")[1]);
  assert.equal(tierOf("anything").key, "free");
});

test("biggest first, nobody with nothing, and a small bar can still be seen", () => {
  const rows = chartRows([{ username: "b", c: 1 }, { username: "z", c: 0 }, { username: "a", c: 1 }, { username: "k", c: 400 }], (m) => m.c);
  assert.deepEqual(rows.map((r) => r.username), ["k", "a", "b"]);
  assert.equal(rows[0].width, 100);
  assert.equal(rows[2].width, 2);
  assert.deepEqual(chartRows(null, () => 1), []);
});

test("a bar is cut by who did it, and a split that was not sent reads Members", () => {
  assert.deepEqual(parts([{ tier: "statz", n: 2 }, { tier: "owner", n: 1 }, { tier: "statz", n: 3 }]).map((p) => [p.key, p.n]), [["owner", 1], ["statz", 5]]);
  assert.deepEqual(sharedParts({ total: 9, owner: 2, tiers: null }).map((p) => [p.key, p.n]), [["owner", 2], ["members", 7]]);
  assert.deepEqual(sharedParts({ total: 7, owner: 0, tiers: { free: 7 } }).map((p) => [p.key, p.n]), [["free", 7]]);
});

test("an unknown amount is never shown as zero", () => {
  assert.equal(paid(null), "amount not recorded");
  assert.equal(paid(1050), "$10.50");
});

test("a download is its app and type, never the file's name", () => {
  assert.equal(downloadKey("songz", "My Secret Song.PNG"), "songz.png");
  assert.equal(downloadKey("songz", "", "https://x.net/a/take.wav?sig=1"), "songz.wav");
  assert.equal(downloadKey("songz", "", "blob:https://x.net/1"), "songz.file");
  assert.equal(downloadKey("", "a.strange"), "site.file");
  assert.equal(downloadKey("specz", "app.apk"), "");          // DownloadTile reports installers itself
  assert.deepEqual(stepBody("download", "songz.png"), { kind: "download", key: "songz.png" });
  assert.equal(stepBody("download", "my song.png"), null);
  assert.equal(fileName("songz.png"), "songz: picture (.png)");
  assert.equal(fileName("songz.file"), "songz: a file");
  assert.equal(fileName("apk"), "Android (.apk)");
});
