// Does the Android app really record? Installs the APK on the device adb can see, opens it, and from inside its own page asks for
// the microphone exactly as the recorders do.   PW=/path/to/playwright-core/index.js node tools/apk_mic_check.mjs MusicConnectZ.apk
//
// It checks what a build can't: that the app opens and stays open, that Android shows its own question the first time and the app
// passes the answer on, that sound arrives, and which inputs the page is told about. An emulator has no USB port, so a mixer itself
// is not covered; what is covered is the permission without which none of them can be seen.
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";

const { _android } = createRequire(import.meta.url)(process.env.PW || "playwright-core");
const PKG = "net.musicconnectz.app", apk = process.argv[2];
const adb = (...a) => execFileSync("adb", a, { encoding: "utf8", maxBuffer: 1 << 26 });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0;
const check = (name, ok, more = "") => { console.log(`${ok ? "ok  " : "FAIL"} ${name}${more ? ` — ${more}` : ""}`); if (!ok) bad += 1; };

adb("install", "-r", apk);
adb("logcat", "-c");
adb("shell", "monkey", "-p", PKG, "-c", "android.intent.category.LAUNCHER", "1");
await wait(20000);
check("it opens and stays open", adb("shell", `pidof ${PKG} || true`).trim() !== "");

const [device] = await _android.devices();
await device.screenshot({ path: "shot1.png" });
const view = await device.webView({ pkg: PKG }, { timeout: 60000 });
const page = await view.page();
await page.waitForLoadState("domcontentloaded");
console.log("page:", page.url());
check("it says which version it is", await page.evaluate(() => /MCZApp\/2/.test(navigator.userAgent)));

// The question is Android's own dialog; the promise waits for it. Its button is pressed as a person would.
const asked = page.evaluate(async () => {
  const names = async () => (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "audioinput").map((d) => d.label);
  const before = await names();
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: { ideal: 2 } } });
    const c = new AudioContext(); await c.resume();
    const n = c.createScriptProcessor(4096, 2, 2); let frames = 0;
    n.onaudioprocess = (e) => { frames += e.inputBuffer.length; };
    c.createMediaStreamSource(s).connect(n); n.connect(c.destination);
    await new Promise((r) => setTimeout(r, 3000));
    const t = s.getAudioTracks()[0];
    return { before, after: await names(), seconds: frames / c.sampleRate, state: c.state, label: t.label, settings: t.getSettings(), muted: t.muted };
  } catch (e) { return { before, error: `${e.name}: ${e.message}` }; }
}).catch((e) => ({ error: e.message }));
await wait(3000);
await device.screenshot({ path: "shot2.png" });
let pressed = "";
for (let i = 0; i < 8 && !pressed; i += 1) {
  adb("shell", "uiautomator", "dump", "/sdcard/ui.xml");
  const ui = adb("shell", "cat", "/sdcard/ui.xml");
  const m = /resource-id="[^"]*permission_allow_(foreground_only_)?button"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/.exec(ui);
  if (m) { adb("shell", "input", "tap", String((+m[2] + +m[4]) / 2 | 0), String((+m[3] + +m[5]) / 2 | 0)); pressed = "allow"; } else await wait(1000);
}
check("Android asked for the microphone", pressed === "allow");
const got = await Promise.race([asked, wait(20000).then(() => ({ error: "no answer in 20 s" }))]);
console.log(JSON.stringify(got, null, 1));
check("the page got the microphone", !got.error, got.error || got.label);
check("sound arrived", (got.seconds || 0) > 1, `${(got.seconds || 0).toFixed(1)} s in 3 s`);
check("the inputs are named", (got.after || []).some(Boolean), (got.after || []).join(", "));
check("it is still open", adb("shell", `pidof ${PKG} || true`).trim() !== "");
const crash = adb("logcat", "-d", "-b", "crash").split("\n").filter((l) => l.includes(PKG));
check("nothing crashed", !crash.length, crash.slice(0, 3).join(" | "));
await device.close();
process.exit(bad ? 1 : 0);
