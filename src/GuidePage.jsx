// /guide — what every app on Music ConnectZ does, for somebody who has never seen it.
//
// A public page, so a stranger who lands on the trial, the landing page or a shared link can read it before making an account.
// Every app is a link to that app's own tab. A visitor who isn't signed in is sent on by the same rule as any tab link: a tab
// with a free trial opens the trial, and the rest go to sign-in and come back. The words and links live in guideData.js.
import { useEffect } from "react";
import { Link } from "react-router-dom";
import { GuideList } from "./GuideList.jsx";
import { LOGO } from "./logo.js";
import { track } from "./track.js";
import { useAuth } from "./auth/AuthContext.jsx";
import { usePageTitle } from "./pageTitle.js";

export default function GuidePage() {
  const { user } = useAuth();
  useEffect(() => { track("landing_view"); }, []);
  usePageTitle(
    "What's on Music ConnectZ: every app, what it does",
    "A plain-language guide to every app on Music ConnectZ, grouped by purpose, with what each one costs before you use it.",
  );
  return (
    <div className="mx-auto min-h-screen max-w-3xl px-4 py-8">
      <header className="mb-6 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <img src={LOGO} alt="Music ConnectZ" className="h-9 w-9 rounded-xl shadow-neon" />
          <span className="font-display text-lg font-extrabold tracking-tight">Music ConnectZ</span>
        </Link>
        {/* A signed-in member is not offered a sign-in: that read as having been signed out. */}
        {user ? <Link to="/" className="text-sm text-white/60 hover:text-white">Back to the app</Link> : <Link to="/login" className="text-sm text-white/60 hover:text-white">Sign in</Link>}
      </header>

      <h1 className="mb-1 font-display text-2xl font-extrabold tracking-tight text-white">🎵 What's on Music ConnectZ</h1>
      <p className="mb-6 text-sm text-white/65">
        Every app, grouped by what you use it for. Tap any app to open it. Each one shows what it does and what it costs before you use it.
      </p>

      <GuideList search />

      <div className="mt-8 rounded-xl border border-mcz-ember/25 bg-mcz-ember/[0.07] p-4 text-center">
        <p className="mb-3 text-sm text-white/80">Try a coach for free, no account needed.</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Link to="/try" className="re-btn !w-auto px-5">Get a take scored</Link>
          <Link to="/register" className="re-btn re-btn-cyan !w-auto px-5">Create a free account</Link>
        </div>
      </div>
    </div>
  );
}
