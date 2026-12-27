import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { inPlay, tidyAddress } from "./playApp.js";
import Root from "./Root.jsx";
import ErrorBoundary from "./ErrorBoundary.jsx";
import { AuthProvider } from "./auth/AuthContext.jsx";
import { listenForAppReturn } from "./externalAuth.js";
import { installAppShare } from "./appShare.js";
import { startAutoMemo } from "./autoMemo.js";
import { startDownloadWatch } from "./downloadWatch.js";
import { startEmojiPad } from "./emojiPad.js";
import { applyCasinoLook } from "./casinoLook.js";
import { startAutoTranslate } from "./autoTranslate.js";
import { apply as applyGlow, load as loadGlow, PALETTE as GLOW_PALETTE } from "./glow.js";
import "./index.css";
import { guardDomForTranslators } from "./domGuard.js";

// Read where this page is running before anything else looks at the address.
if (inPlay()) {
  tidyAddress();
  // The page shown with no internet lives in the service worker. On the website it arrives with notifications, when asked for.
  navigator.serviceWorker?.register("/sw.js", { scope: "/" }).catch(() => {});
}

// Before React renders anything: a page translator rewriting our text must never take a screen down.
guardDomForTranslators();

// A Facebook/Spotify login run in a Chrome tab comes back as a deep link.
listenForAppReturn();
// The APK's WebView has no share sheet of its own.
installAppShare();
startAutoMemo();
startDownloadWatch();
startEmojiPad();
applyCasinoLook();
startAutoTranslate();
// The saved glow shows at once; GlowColor re-checks it against the plan once the limits arrive.
applyGlow(GLOW_PALETTE.find((c) => c.key === loadGlow()) || null);

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {/* Last resort: App has a per-app boundary, this catches the shell itself
        (header, dock, auth) so a crash there is still a message, not a blank page. */}
    <ErrorBoundary label="Music ConnectZ">
      <BrowserRouter>
        <AuthProvider>
          <Root />
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </React.StrictMode>
);
