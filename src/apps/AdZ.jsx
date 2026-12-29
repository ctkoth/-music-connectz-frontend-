import { useEffect, useState } from "react";
import { HIDE_ADS } from "../platform.js";
import { PlayCircle } from "lucide-react";
import { api } from "../api.js";
import { IconImg } from "../IconImg.jsx";
import { SPINAZ } from "../resources.js";
import EarnInstead from "../EarnInstead.jsx";

// AdZ — rewarded video ads are off. The AdMob SDK was removed: it closed the
// Android app at launch, and AdMob does not allow rewards that can be wagered or
// sent to someone else, as SpinaZ can. What a member already earned still shows.
function AdZInner() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api("/api/economy/adz/").then(setStats).catch(() => setStats(null));
  }, []);

  return (
    <div className="space-y-5">
      <header className="flex items-center gap-3">
        <IconImg icon="adz.png" alt="" className="h-20 w-20 shrink-0 rounded-2xl object-cover shadow-neon sm:h-24 sm:w-24" />
        <div>
          <h2 className="sr-only">AdZ</h2>
          <p className="text-xs text-white/60">Rewarded video ads are off right now.</p>
        </div>
      </header>

      {stats?.mine != null && (
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="pill"><PlayCircle size={11} className="inline" /> {stats.mine?.count ?? 0} watched</span>
          <span className="pill !text-mcz-pink">{SPINAZ} {stats.mine?.spinaz ?? 0} earned</span>
        </div>
      )}

      <div className="re-card space-y-3">
        <EarnInstead exclude={["adz"]} title="These do pay" />
      </div>
    </div>
  );
}

export default function AdZ() {
  if (HIDE_ADS()) {
    return <div className="re-card text-sm text-white/70">Rewarded ads aren't part of this version of the app.</div>;
  }
  return <AdZInner />;
}
