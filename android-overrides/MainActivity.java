package net.musicconnectz.app;

import com.getcapacitor.BridgeActivity;

// Copied over Capacitor's generated MainActivity by the APK workflow.
//
// DELIBERATELY BARE. The previous version (crash log, renderer-gone recreate, blank-page report) was the first
// build to carry that code, and the next install opened and closed at once. It could not be compiled-and-run here
// (no Android SDK, no device), so it is the prime suspect. This keeps only what the www redirect fix needs, which is
// in capacitor.config.json, not here. If this opens, the full version goes back in pieces; if it does not, the
// cause is elsewhere. The full file is in git history (6d202ad).
public class MainActivity extends BridgeActivity {
}
