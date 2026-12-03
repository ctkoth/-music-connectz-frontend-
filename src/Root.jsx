// The trial door loads without the app shell.
//
// /try/<coach> is the page a stranger lands on from a posted link, usually on a phone, and it is where the funnel loses people
// (FunnelZ, 30 days: 157 opened it, 5 touched it). App.jsx is the whole signed-in shell — the tab registry, the icon manifest, the
// dock, the widget board, the sound packs — and every first visit to the trial paid for all of it before the recorder could draw.
// So the trial routes are matched HERE, before App is imported, and everything else falls through to App exactly as before.
//
// What it costs: App is now its own request. A visit to any other page fetches the entry, then App — one more round trip on a cold
// load. index.html preloads App's chunk for every path that is not the trial (vite.config.js, `preloadApp`, using src/leanPaths.js), so in practice the two
// arrive together. /try/bodiez is NOT matched here: BodieZTrial lives in App and is not the recorder.
import { lazy, Suspense } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { lazyRoute } from "./chunkError.js";
import { useAuth } from "./auth/AuthContext.jsx";
import LangPicker from "./components/LangPicker.jsx";
import { LEAN_PATH } from "./leanPaths.js";

const App = lazy(lazyRoute(() => import("./App.jsx")));
const TrialTake = lazy(lazyRoute(() => import("./apps/TrialTake.jsx")));


function Fallback() {
  return <div className="flex min-h-screen items-center justify-center text-white/50">Loading…</div>;
}

function Trial() {
  const { user } = useAuth();
  return (
    <>
      {!user && <LangPicker corner />}
      <TrialTake />
    </>
  );
}

// Chosen by the path, not by a parent <Route>: App's own <Routes> must stay at the top level. Rendered under a route such as
// "/try/bodiez", App would match what is LEFT of the path ("/") and show the landing page instead of BodieZ's trial.
export default function Root() {
  const { pathname } = useLocation();
  return (
    <Suspense fallback={<Fallback />}>
      {LEAN_PATH.test(pathname) ? (
        <Routes>
          <Route path="/try" element={<Trial />} />
          <Route path="/try/:appKey" element={<Trial />} />
        </Routes>
      ) : <App />}
    </Suspense>
  );
}
