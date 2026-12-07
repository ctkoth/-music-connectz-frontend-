// SoundCloudEngagementZ — a little ⚡ for SoundCloud engagement. The amounts are the server's
// (shown on the control); nothing is typed here, because the last copy here drifted.
//
// Your SoundCloud audience is your audience here too. Members report likes,
// reposts and comments on their tracks and earn rewards. Daily caps prevent
// gaming: 20 likes, 2 reposts, 5 comments per day.

import SoundCloudEngagement from "../SoundCloudEngagement.jsx";
import PromoOpen from "../components/PromoOpen.jsx";

export default function SoundCloudEngagementZ() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-950 p-4">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6">
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-white">
            🎵 SoundCloud Engagement
          </h1>
          <p className="mt-2 text-white/50">
            Your SoundCloud audience is your audience here too.
          </p>
        </div>

        <div className="grid gap-4">
          <PromoOpen />
          <SoundCloudEngagement />

          <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 space-y-3">
            <h2 className="font-display text-sm font-semibold text-white/90">
              How it works
            </h2>

            <div className="space-y-2 text-sm text-white/70">
              <div>
                <p className="font-semibold text-white/90">👍 Likes</p>
                <p className="text-xs text-white/55">Up to 20 per day</p>
              </div>

              <div>
                <p className="font-semibold text-white/90">🔁 Reposts</p>
                <p className="text-xs text-white/55">Up to 2 per day</p>
              </div>

              <div>
                <p className="font-semibold text-white/90">💬 Comments</p>
                <p className="text-xs text-white/55">Up to 5 per day</p>
              </div>
            </div>

            <div className="rounded bg-white/[0.03] p-3 text-xs text-white/55 space-y-1">
              <p>✓ One reward per track per kind per member</p>
              <p>• You report it and we don't check it with SoundCloud yet, so it pays a little ⚡ and no 🍥 — the amount is on the button</p>
              <p>✓ Daily caps reset at midnight UTC</p>
            </div>
          </div>

          <div className="rounded-xl border border-mcz-cyan/20 bg-mcz-cyan/[0.04] p-4">
            <p className="text-sm text-mcz-cyan font-semibold mb-2">
              💡 Pro Tip
            </p>
            <p className="text-xs text-white/60">
              Engagement on your tracks here tells Music ConnectZ exactly what your audience
              loves. That feeds into recommendations for CollabZ, BattleZ, and every door
              your work can open in the platform.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
