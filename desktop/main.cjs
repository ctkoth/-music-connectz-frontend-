// Music ConnectZ desktop — a thin Electron shell that loads the live site
// (mirrors the Capacitor `server.url` approach), so the desktop app always
// matches production. External links open in the system browser.
//
// Sign-in: Google treats Electron as an embedded browser and refuses it, and
// a popup opened here goes to the system browser with nothing to report back
// to. So every provider runs in the SYSTEM browser and comes back through the
// net.musicconnectz.app:// protocol registered below — the Windows twin of
// the Android deep link (src/externalAuth.js has the whole round trip). The
// "MCZDesktop/2" UA marker is how the page knows this build can take a
// sign-in back; an older .exe without it keeps the in-window behaviour.
const { app, BrowserWindow, session, shell } = require("electron");
const path = require("path");
const vst = require("./vst.cjs");
const files = require("./files.cjs");

const SITE = "https://www.musicconnectz.net";
const OURS = new Set(["https://musicconnectz.net", SITE]);
const origin = (url) => { try { return new URL(url).origin; } catch { return ""; } };
// Only a web page or an email address leaves for another program. A page must never be able to start anything else on the PC.
const openOutside = (url) => { if (/^(https?|mailto):/i.test(url)) shell.openExternal(url); };
const SCHEME = "net.musicconnectz.app";
let win = null;

// A sign-in link handed to us by Windows: net.musicconnectz.app://oauth/callback?...
function openCallback(link) {
  if (!link || !win) return;
  let u;
  try { u = new URL(link); } catch { return; }
  if (u.protocol !== `${SCHEME}:` || u.host !== "oauth") return;
  // Only the query crosses over; it lands on the site's own callback page,
  // where the state check (against this window's sessionStorage) runs.
  win.loadURL(`${SITE}/oauth/callback${u.search}`);
  if (win.isMinimized()) win.restore();
  win.focus();
}
const linkIn = (argv) => (argv || []).find((a) => typeof a === "string" && a.startsWith(`${SCHEME}://`));

// The build starts the packaged app with MCZ_SMOKE set: it must reach the site with its bridges (or, offline, its own page) and leave 0.
function smoke(w) {
  const offline = process.env.MCZ_SMOKE === "offline";
  const end = (ok, why) => { console.log(`smoke ${ok ? "ok" : "FAILED"}: ${why}`); app.exit(ok ? 0 : 1); };
  setTimeout(() => end(false, "timed out"), 60000);
  w.webContents.on("did-finish-load", async () => {
    const at = w.webContents.getURL();
    if (offline) return at.startsWith("file:") && end(true, "offline page shown");
    if (at.startsWith("file:")) return end(false, "the site did not load");
    const seen = await w.webContents.executeJavaScript("({ title: document.title, vst: !!window.mczVst, files: !!window.mczFiles })");
    end(seen.vst && seen.files, JSON.stringify({ at, ...seen }));
  });
}

if (!app.requestSingleInstanceLock()) {
  // The system browser launched a second copy to deliver the link; the first
  // copy receives it in "second-instance" and this one leaves.
  app.quit();
} else {
  app.setAsDefaultProtocolClient(SCHEME);

  app.on("second-instance", (_e, argv) => openCallback(linkIn(argv)));

  function createWindow() {
    win = new BrowserWindow({
      width: 1280,
      height: 860,
      backgroundColor: "#07060d",
      autoHideMenuBar: true,
      // The preload hands the VST3 bridge to our own site only (preload.cjs checks the origin).
      webPreferences: { contextIsolation: true, nodeIntegration: false, preload: path.join(__dirname, "preload.cjs") },
    });
    win.webContents.setUserAgent(`${win.webContents.getUserAgent()} MCZDesktop/2`);
    // No connection: say so, with a way back, instead of an empty window. -3 is a load the page itself replaced.
    win.webContents.on("did-fail-load", (_e, code, _why, url, isMain) => {
      if (isMain && code !== -3 && OURS.has(origin(url))) win.loadFile(path.join(__dirname, "offline.html"), { query: { to: url } });
    });
    if (process.env.MCZ_SMOKE) smoke(win);
    // The offline check sends every request to a port nobody answers on, with nothing cached.
    const cut = process.env.MCZ_SMOKE === "offline" ? session.defaultSession : null;
    Promise.resolve(cut && cut.clearStorageData().then(() => cut.clearCache()).then(() => cut.setProxy({ proxyRules: "http://127.0.0.1:9" })))
      .then(() => win.loadURL(SITE)).catch(() => { /* did-fail-load shows it */ });
    win.webContents.setWindowOpenHandler(({ url }) => {
      openOutside(url);
      return { action: "deny" };
    });
    // Launched BY a sign-in link (the app was closed when the browser finished).
    const first = linkIn(process.argv);
    if (first) win.webContents.once("did-finish-load", () => openCallback(first));
  }

  app.whenReady().then(() => {
    // The microphone, camera and the rest are for our own pages. Any other page shown in this window gets none of them.
    session.defaultSession.setPermissionRequestHandler((wc, _p, done, d) => done(OURS.has(origin(d?.requestingUrl || wc?.getURL() || ""))));
    vst.setup();
    files.setup();
    createWindow();
    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
}

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
