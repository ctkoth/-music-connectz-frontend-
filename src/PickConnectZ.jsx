// PickConnectZ — the quick-nav dock.
//
// This dock is the only nav in the app — there is no tab bar any more, and
// the full 45-app list lives behind the search-by-intent drawer (⊞). It holds
// two kinds of slot: apps the member pinned themselves, and "AI picks", which
// are simply the apps they open most (tracked locally, never sent anywhere).
//
// The dock holds the plan's number of apps (`dock_apps`: Free 3, Premium 6, StatZ 12): the member's own pins, their most-used apps and
// their last-used one. Two spots are most-used and one is last-used by default; Premium and above choose both numbers (dockSlots.js).
//
// "Way less appz, more memberz": a brand-new member with no pins and no usage
// used to see one line of hint text and an empty bar — technically minimal,
// but it hands them nothing to press, and the only way forward was the same
// 45-icon drawer this dock exists to keep people out of on day one.
// STARTER_APPS is what a day-one loop actually is here — post something, get
// it coached, hear from someone, be findable — shown as plain suggestions
// (not pins, so they never eat into the Free tier's 2-pin limit) until the
// member's own usage replaces them with real AI picks.
import { useCallback, useEffect, useState } from "react";
import { AudioLines, Clock, Columns2, Compass, Home, LayoutGrid, MessageCircle, User, Minus, Pencil, Pin, Plus, Search, Sparkles, X, PictureInPicture2 } from "lucide-react";
import { IconImg } from "./IconImg.jsx";
import { pathFor } from "./tabPaths.js";
import { useWaiting } from "./waiting.js";
import { openable } from "./openable.js";
import { matchesApp, purposeOf } from "./appPurpose.js";
import { FOCUS_MODE, inFocus } from "./focus.js";
import { inPlay } from "./playApp.js";
import { dockSlots, clampAuto } from "./dockSlots.js";

import { loadLimits } from "./limits.js";
import { reportTabOpen } from "./tabOpen.js";
import { LAST_KEY, PINS_KEY, USAGE_KEY, frecency, readSeeds } from "./yourApps.js";
const HIDDEN_KEY = "mcz_hidden_apps";
const PICKS_KEY = "mcz_dock_auto";   // { most, last }: how many dock spots are most-used and last-used (Premium and above choose; this device only)
const FREE_PIN_LIMIT = 5;   // the lowest plan's dock, used only until the server answers (`dock_apps`)
// The one loop a new member needs before anything else means anything: post
// something, have it coached, be heard from, be findable. Four apps, not
// forty-five — everything past this is one search away, never deleted, never
// hidden past a single tap on ⊞.
// Coach first: it is the one app that works for somebody with nobody else
// here yet (see focus.js).
const STARTER_APPS = ["singz", "rapz", "postz", "profilez"];

export const readStore = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k));
  } catch {
    return null;
  }
};
export const writeStore = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* private mode / quota — the dock just falls back to defaults */
  }
};

/** Fallback label and limit only; the live count is the server's (see Dock). */
export function tierInfo(tier) {
  const t = (tier || "").toLowerCase();
  if (t.includes("statz") || t.includes("stats")) return { label: "StatZ", limit: Infinity };
  if (t.includes("premium") || t.includes("pro") || t.includes("debug")) {
    return { label: "Premium", limit: Infinity };
  }
  return { label: "Free", limit: FREE_PIN_LIMIT };
}

export const isPremiumTier = (tier) => tierInfo(tier).limit === Infinity;
export const isStatZTier = (tier) => tierInfo(tier).label === "StatZ";

/**
 * Owns the dock's two pieces of local state: how often each app is opened, and
 * which apps are pinned. `currentKey` is the app on screen — each change counts
 * as one visit, which is what ranks the AI picks.
 */
export function usePickConnectZ(currentKey) {
  const [usage, setUsage] = useState(() => readStore(USAGE_KEY) || {});
  const [pins, setPins] = useState(() => readStore(PINS_KEY) || []);
  // Which apps this member has cleared out of the ⊞ grid. Purely a local
  // declutter — never sent anywhere, never affects what the account can
  // reach. Hiding an app never unpins it: a pinned app stays in the dock
  // even if its tile is cleared from the search grid, because the dock and
  // the grid answer different questions ("what do I use" vs "what's in the
  // way while I look for something else").
  const [hidden, setHidden] = useState(() => readStore(HIDDEN_KEY) || []);

  useEffect(() => {
    if (!currentKey) return;
    setUsage((u) => {
      const next = { ...u, [currentKey]: (u[currentKey] || 0) + 1 };
      writeStore(USAGE_KEY, next);
      return next;
    });
    // When it was last opened, so an app a member stopped using fades (yourApps.js).
    writeStore(LAST_KEY, { ...(readStore(LAST_KEY) || {}), [currentKey]: Date.now() });
    // An anonymous count for the owner (tabOpen.js): one slug, never who. Outside the guards above on purpose.
    reportTabOpen(currentKey);
  }, [currentKey]);

  const togglePin = useCallback((key) => {
    setPins((p) => {
      const next = p.includes(key) ? p.filter((k) => k !== key) : [...p, key];
      writeStore(PINS_KEY, next);
      return next;
    });
  }, []);

  const toggleHide = useCallback((key) => {
    setHidden((h) => {
      const next = h.includes(key) ? h.filter((k) => k !== key) : [...h, key];
      writeStore(HIDDEN_KEY, next);
      return next;
    });
  }, []);

  return { usage, pins, hidden, togglePin, toggleHide };
}

// The real number of things waiting in an app, top-left so it never covers
// the pin/usage marker in the other corner.
function WaitingCount({ appKey }) {
  const n = useWaiting()[appKey] || 0;
  if (!n) return null;
  return (
    <span className="absolute -left-1 -top-1 min-w-[18px] rounded-full bg-mcz-ember px-1 text-center text-[10px] font-bold leading-[18px] text-black"
          title={`${n} waiting`}>
      {n > 99 ? "99+" : n}
    </span>
  );
}

function DockButton({ app, active, badge, onClick, small }) {
  return (
    <a
      {...openable(pathFor(app.key), onClick)}
      title={`${app.label} — ctrl/cmd-click for a new tab`}
      className={`relative shrink-0 rounded-xl border p-1.5 transition ${
        active
          ? "border-[#c6ff3a] bg-[#c6ff3a]/10 shadow-[0_0_14px_rgba(198,255,58,0.55)]"
          : "border-transparent hover:border-mcz-cyan/50 hover:bg-mcz-cyan/[0.06]"
      }`}
    >
      <IconImg icon={app.icon} alt={app.label} className={`${small ? "h-8 w-8" : "h-9 w-9"} rounded-lg object-cover`} />
      {badge}
      <WaitingCount appKey={app.key} />
    </a>
  );
}

// Phones get four picture tabs instead of the pinned-app strip (the strip stays from 640px up).
// Home again, while already on Home, opens the all-apps drawer, so the search is still one tap away.
const PHONE_TABS = [
  { key: "toolz", label: "Home", icon: "homez.png", Icon: Home },
  { key: "discover", label: "Explore", icon: "discover.png", Icon: Compass },
  // The Play app has none of the four apps Connect opens, so messages take its place there.
  inPlay() ? { key: "messagez", label: "Messages", icon: "messagez.png", Icon: MessageCircle } : { key: "connect", label: "Connect", icon: "connect.png", Icon: AudioLines },
  { key: "profilez", label: "Profile", icon: "profilez.png", Icon: User },
];

export default function Dock({ apps, usage, pins, hidden, tier, current, onOpen, onTogglePin, onToggleHide, onSplit, onMini, minis = [] }) {
  const [drawer, setDrawer] = useState(false);
  const [showHidden, setShowHidden] = useState(false);
  // Focus mode offers the coach and what surrounds it; the rest of the apps
  // are one tap behind this, and a search always looks through all of them.
  const [showMore, setShowMore] = useState(false);
  // SplitZ: StatZ keeps it, Premium samples it (every open carries an
  // upgrade nudge — App.jsx renders that banner since it owns the pane).
  // Free doesn't see the button at all, same as WidgetZ's page-framing:
  // some capabilities are a tier line, not a taste of one.
  const canSplit = isPremiumTier(tier) && !!onSplit;
  // Thirty apps with invented names, listed as a grid of artwork. Finding one
  // meant remembering it existed and then recognising its picture — recall
  // twice over, which `Interaction Design` (Rogers/Sharp/Preece) names as the
  // learnability failure and Nielsen states directly as "recognition rather
  // than recall". Searching by WHAT YOU WANT TO DO is the fix: "record" finds
  // SingZ, "where did my money go" finds LogZ. See appPurpose.js.
  const [q, setQ] = useState("");
  const { label: tierLabel, limit: fallbackLimit } = tierInfo(tier);
  // How many apps may be pinned is the plan's count from the server (the same one tracks and layers use),
  // never a number typed here. Until it answers, the lowest plan's number applies.
  const [cap, setCap] = useState(undefined);
  useEffect(() => { loadLimits().then((l) => setCap(l && "dock_apps" in l ? l.dock_apps : undefined)).catch(() => {}); }, []);
  // The dock's total number of apps: the server's, else the lowest plan's until it answers.
  const limit = cap === undefined ? Math.min(fallbackLimit, FREE_PIN_LIMIT) : cap == null ? Infinity : cap;
  const [storedPicks, setStoredPicks] = useState(() => readStore(PICKS_KEY));
  const byKey = Object.fromEntries(apps.map((a) => [a.key, a]));

  const pinnedApps = pins.map((k) => byKey[k]).filter(Boolean);
  const last = readStore(LAST_KEY) || {};
  const canCustomize = isPremiumTier(tier);
  const slots = dockSlots({ total: limit, pinned: pinnedApps.length, canCustomize, stored: storedPicks });
  const aiPicks = apps
    .filter((a) => !pins.includes(a.key) && (usage[a.key] || 0) > 0)
    .sort((a, b) => frecency(b.key, usage, last) - frecency(a.key, usage, last))
    .slice(0, slots.mostShown);
  // The app opened most recently, other than the one on screen and any already in the dock.
  const taken = new Set([...pins, ...aiPicks.map((a) => a.key), current]);
  const lastPicks = apps
    .filter((a) => !taken.has(a.key) && last[a.key])
    .sort((a, b) => last[b.key] - last[a.key])
    .slice(0, slots.lastShown);
  const atLimit = !slots.canAddPin;
  const choose = (which, n) => {
    const next = { most: slots.most, last: slots.last, [which]: clampAuto(n, which === "most" ? slots.mostMax : slots.lastMax) };
    setStoredPicks(next); writeStore(PICKS_KEY, next);
  };
  const matched = apps.filter((a) => matchesApp(a, q));
  // Hidden apps drop out of the grid by default — that is the entire point
  // of clearing one — but "hidden" must never mean "gone": a member who
  // cleared the wrong tile flips this switch, sees it dimmed with the rest,
  // and taps it once to bring it back.
  const unhidden = showHidden ? matched : matched.filter((a) => !hidden.includes(a.key));
  const focusing = FOCUS_MODE && !q && !showMore;
  const shown = focusing ? unhidden.filter((a) => inFocus(a.key)) : unhidden;
  const moreCount = unhidden.length - unhidden.filter((a) => inFocus(a.key)).length;
  const hiddenCount = hidden.filter((k) => byKey[k]).length;
  // Only relevant on the very first visit — the moment pins or real usage
  // exist, the dock is telling that member's OWN story instead of a generic
  // one, and this list gets out of the way for good.
  // What they told us or came in through leads the starters (yourApps.js seeds), then the default loop.
  const starterApps = [...new Set([...readSeeds(), ...STARTER_APPS])].map((k) => byKey[k]).filter(Boolean).slice(0, 4);

  // Escape closes it. ITS340's events chapter is blunt about this and so is
  // every keyboard user: an overlay you can only dismiss by finding and
  // clicking a small X is an overlay somebody is trapped in. The listener is
  // bound only while the drawer is open, so it never competes with a shortcut
  // anywhere else in the app.
  useEffect(() => {
    if (!drawer) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") { setDrawer(false); setQ(""); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawer]);

  // The member's own apps (starters on day one, then most-used, last-used and pins), drawn by the wide dock AND by the phone strip so
  // the two can never show different apps.
  const appsRow = (small) => (
    <>
          {aiPicks.length === 0 && lastPicks.length === 0 && pinnedApps.length === 0 ? (
            <>
              <span className="shrink-0 px-1 text-[11px] text-white/50">Start here:</span>
              {starterApps.map((a) => (
                <DockButton key={a.key} small={small} app={a} active={current === a.key} onClick={() => onOpen(a.key)} />
              ))}
              <span className="px-2 text-[11px] text-white/50">
                {small ? "your most-used apps land here" : "or tap ⊞ for every app — your most-used ones land here →"}
              </span>
            </>
          ) : (
            <>
              {aiPicks.map((a) => (
                <DockButton
                  key={a.key}
                  small={small}
                  app={a}
                  active={current === a.key}
                  onClick={() => onOpen(a.key)}
                  badge={
                    <span
                      className="absolute -right-0.5 -top-0.5 text-mcz-cyan"
                      title="Most used — one of your most-opened apps"
                    >
                      <Sparkles size={9} />
                    </span>
                  }
                />
              ))}
              {lastPicks.map((a) => (
                <DockButton
                  key={a.key}
                  small={small}
                  app={a}
                  active={current === a.key}
                  onClick={() => onOpen(a.key)}
                  badge={
                    <span className="absolute -right-0.5 -top-0.5 text-white/70" title="Last used — the app you opened most recently">
                      <Clock size={9} />
                    </span>
                  }
                />
              ))}
              {(aiPicks.length > 0 || lastPicks.length > 0) && pinnedApps.length > 0 && (
                <div className="h-8 w-px shrink-0 bg-white/10" />
              )}
              {pinnedApps.map((a) => (
                <DockButton
                  key={a.key}
                  small={small}
                  app={a}
                  active={current === a.key}
                  onClick={() => onOpen(a.key)}
                  badge={
                    <span className="absolute -right-0.5 -top-0.5 text-mcz-gold" title="Pinned">
                      <Pin size={9} />
                    </span>
                  }
                />
              ))}
            </>
          )}
    </>
  );

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-4xl p-2">
      {/* The drawer is the full app list — this is how every app stays
          reachable now that the header tab bar is gone. Tapping a tile opens
          the app; the corner pin button adds it to the dock instead. */}
      {drawer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="All apps"
          className="neon-frame mb-2 max-h-[55vh] overflow-y-auto bg-mcz-bg/95 p-3 backdrop-blur"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <span className="text-[11px] text-white/55">
              All apps ·{" "}
              {limit === Infinity
                ? `${tierLabel} · unlimited pins (${pinnedApps.length}) · ${slots.most} most used · ${slots.last} last used`
                : `${tierLabel} · dock holds ${limit} · ${pinnedApps.length}/${slots.pinSpots} pinned · ${slots.most} most used · ${slots.last} last used`}
              {atLimit && limit !== Infinity && !canCustomize && " · upgrade for more"}
            </span>
            {/* The split of the dock's spots between your pins, your most-used apps and your last-used one. Premium and above choose
                both numbers; Free keeps the defaults and is told so. */}
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-white/55" data-tour="dock-most-used">
              {[["most", "Most used", slots.most, slots.mostMax, Sparkles], ["last", "Last used", slots.last, slots.lastMax, Clock]].map(([which, label, n, max, Icon]) => (
                <span key={which} className="flex items-center gap-1">
                  <Icon size={11} aria-hidden="true" /> {label}:
                  {canCustomize ? (
                    <>
                      <button onClick={() => choose(which, n - 1)} disabled={n <= 0} aria-label={`One fewer ${label.toLowerCase()} spot`}
                              className="rounded bg-white/10 px-1.5 text-white disabled:opacity-30">−</button>
                      <b className="min-w-[1ch] text-center text-white">{n}</b>
                      <button onClick={() => choose(which, n + 1)} disabled={n >= max} aria-label={`One more ${label.toLowerCase()} spot`}
                              title={n >= max ? "Unpin an app, or lower the other number, to make room" : undefined}
                              className="rounded bg-white/10 px-1.5 text-white disabled:opacity-30">+</button>
                    </>
                  ) : (
                    <b className="text-white">{n}</b>
                  )}
                </span>
              ))}
              {!canCustomize && <span className="text-white/50">Premium can change these</span>}
            </span>
            <div className="flex items-center gap-2">
              {hiddenCount > 0 && (
                <button
                  onClick={() => setShowHidden((s) => !s)}
                  className="text-[11px] text-white/60 underline hover:text-white/70"
                >
                  {showHidden ? "Hide cleared apps" : `${hiddenCount} cleared — show`}
                </button>
              )}
              <button
                onClick={() => setDrawer(false)}
                className="rounded-lg p-1 text-white/50 hover:bg-white/10 hover:text-white"
                title="Close"
                aria-label="Close the app list"
              >
                <X size={16} />
              </button>
            </div>
          </div>
          <label className="mb-3 flex items-center gap-2 rounded-lg border border-white/10 bg-black/40 px-3 py-2">
            <Search size={14} className="shrink-0 text-white/55" />
            {/* A placeholder is not a label: it disappears the moment you type
                and screen readers are inconsistent about announcing it. The
                visible text stays a placeholder because the magnifier already
                says what the box is to a sighted user; the aria-label is what
                everybody else gets. */}
            <input
              autoFocus
              type="search"
              aria-label="Search apps by what you want to do"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="What do you want to do? record, get paid, translate…"
              className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder-white/30 outline-none"
            />
            {q && (
              <button onClick={() => setQ("")} className="shrink-0 text-white/55 hover:text-white">
                <X size={13} />
              </button>
            )}
          </label>

          {/* Announced, not just drawn. A filter that silently changes what is
              on screen tells a screen-reader user nothing happened. */}
          <p className="sr-only" role="status" aria-live="polite">
            {q ? `${shown.length} app${shown.length === 1 ? "" : "s"} match ${q}` : ""}
          </p>

          {shown.length === 0 && (
            <p className="py-6 text-center text-[13px] text-white/55">
              Nothing matches "{q}". Try what you want to do rather than the app's name.
            </p>
          )}

          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
            {shown.map((a) => {
              const pinned = pins.includes(a.key);
              const pinDisabled = !pinned && atLimit;
              const isHidden = hidden.includes(a.key);
              return (
                <div key={a.key} className="relative">
                  <a
                    {...openable(pathFor(a.key), () => { onOpen(a.key); setDrawer(false); })}
                    // The purpose is in the tooltip AND printed below, because
                    // a tooltip does not exist on a phone and this grid is
                    // mostly read on one.
                    title={`${a.label} — ${purposeOf(a.key) || "open it"}. Ctrl/cmd-click for a new tab.`}
                    className={`flex w-full flex-col items-center gap-1 rounded-xl border p-2 transition ${
                      isHidden ? "opacity-40" : ""
                    } ${
                      current === a.key
                        ? "border-mcz-ember bg-white/[0.08] shadow-neon"
                        : "border-white/10 hover:bg-white/5"
                    }`}
                  >
                    <span className="relative">
                      <IconImg icon={a.icon} alt={a.label} className="h-8 w-8 rounded-lg object-cover" />
                      <WaitingCount appKey={a.key} />
                    </span>
                    <span className="w-full truncate text-[9px] text-white/60">{a.label}</span>
                    {/* What it DOES, under what it is called. The names here
                        are invented — SpinaZ, MimeZ, OmviardZ — so the label
                        alone tells a new member nothing, and a picture tells
                        them less. */}
                    <span className="line-clamp-2 w-full text-center text-[8px] leading-tight text-white/50">
                      {purposeOf(a.key)}
                    </span>
                  </a>
                  <button
                    onClick={() => !pinDisabled && onTogglePin(a.key)}
                    disabled={pinDisabled}
                    aria-label={pinned ? `Unpin ${a.label}` : `Pin ${a.label} to the dock`}
                    aria-pressed={pinned}
                    title={
                      pinDisabled
                        ? `${tierLabel} pins ${slots.pinSpots} apps beside ${slots.most} most used and ${slots.last} last used${canCustomize ? " — unpin one, or lower one of those numbers" : " — upgrade for more"}`
                        : pinned ? `Unpin ${a.label}` : `Pin ${a.label} to the dock`
                    }
                    className={`absolute -right-1 -top-1 rounded-full p-1 transition ${
                      pinned
                        ? "bg-mcz-gold text-black"
                        : pinDisabled
                        ? "bg-white/5 text-white/20"
                        : "bg-black/70 text-white/60 hover:text-white"
                    }`}
                  >
                    <Pin size={9} />
                  </button>
                  {/* Top-left, mirroring the pin at top-right: this one clears
                      the tile from the grid entirely rather than adding it
                      anywhere — a member with 45 apps and four they use gets
                      to make this screen say so. Pinning and clearing don't
                      fight each other: a pinned app can still be cleared from
                      here, because the dock is a different question from
                      this grid, and clearing never touches a pin. */}
                  <button
                    onClick={() => onToggleHide(a.key)}
                    aria-label={isHidden ? `Restore ${a.label} to the grid` : `Clear ${a.label} from the grid`}
                    aria-pressed={isHidden}
                    title={isHidden ? `Restore ${a.label}` : `Not using ${a.label}? Clear it from this grid.`}
                    className={`absolute -left-1 -top-1 rounded-full p-1 transition ${
                      isHidden
                        ? "bg-emerald-500/80 text-black"
                        : "bg-black/70 text-white/50 hover:text-white/70"
                    }`}
                  >
                    {isHidden ? <Plus size={9} /> : <Minus size={9} />}
                  </button>
                  {/* SplitZ, Premium+ only, bottom-right so it never crowds
                      the pin/clear corners: opens this app in a real
                      side-by-side pane next to whatever is already open —
                      two mounted React trees, never an iframe of ourselves.
                      Never for the app already on screen; splitting a screen
                      with itself is a no-op dressed as a feature. */}
                  {/* Mini — the app small, docked beside whatever is open.
                      Bottom-left, opposite SplitZ. Free at every
                      tier, like every app (see canMini in App.jsx). */}
                  {onMini && current !== a.key && (
                    <button
                      onClick={() => { onMini(a.key); setDrawer(false); }}
                      aria-label={`${minis.includes(a.key) ? "Close" : "Open"} ${a.label} as a mini`}
                      title={`${minis.includes(a.key) ? "Close" : "Open"} ${a.label} small, beside the current app`}
                      className={`absolute -bottom-1 -left-1 rounded-full p-1 text-black transition ${minis.includes(a.key) ? "bg-mcz-gold" : "bg-white/70 hover:bg-white"}`}
                    >
                      <PictureInPicture2 size={9} />
                    </button>
                  )}
                  {canSplit && current !== a.key && (
                    <button
                      onClick={() => { onSplit(a.key); setDrawer(false); }}
                      aria-label={`PaneZ: open ${a.label} beside the current app`}
                      title={`PaneZ: open ${a.label} beside the current app`}
                      className="absolute -bottom-1 -right-1 rounded-full bg-mcz-cyan/80 p-1 text-black transition hover:bg-mcz-cyan"
                    >
                      <Columns2 size={9} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          {FOCUS_MODE && !q && moreCount > 0 && (
            <button
              onClick={() => setShowMore((v) => !v)}
              className="mt-3 w-full rounded-lg border border-white/10 py-2 text-[12px] text-white/55 hover:bg-white/5 hover:text-white"
            >
              {showMore ? "Show just the coach and essentials" : `More apps (${moreCount})`}
            </button>
          )}
        </div>
      )}

      {/* Phones: the member's own apps on EVERY page, above the four tabs. This strip used to exist only from 640px up,
          so a pinned app never showed on a phone at all. Same list as the wide dock (appsRow); the + opens the app list,
          where the pin on each tile puts one here. */}
      <div data-tour="dock-apps" aria-label="Your apps" className="neon-frame mb-1.5 flex items-center gap-1 bg-mcz-bg/95 p-1 backdrop-blur sm:hidden">
        <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
          {appsRow(true)}
        </div>
        <button onClick={() => setDrawer(true)} aria-label="PickConnectZ: pick apps for this dock"
                title={`Pin apps here — ${slots.pinSpots === Infinity ? "unlimited" : `${pinnedApps.length} of ${slots.pinSpots}`}, free to change`}
                className="relative shrink-0 rounded-xl p-1 text-white hover:bg-white/10">
          <IconImg icon="pickconz.png" link={false} alt="" className="h-11 w-11 rounded-xl object-cover" />
          <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 rounded-full bg-mcz-cyan p-0.5 text-black"><Plus size={11} strokeWidth={3} /></span>
        </button>
      </div>

      <nav aria-label="Main" className="neon-frame flex items-stretch justify-around bg-mcz-bg/95 backdrop-blur sm:hidden"
           style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        {PHONE_TABS.map(({ key, label, icon, Icon }) => {
          const on = current === key || (key === "connect" && ["social", "collabz", "battlez", "venuez"].includes(current));
          return (
            <button key={key} type="button" aria-label={label} aria-current={on ? "page" : undefined}
              onClick={() => (key === "toolz" && on && window.location.pathname === "/" ? setDrawer((v) => !v) : onOpen(key))}
              className={`flex flex-1 items-center justify-center py-1.5 ${on ? "text-mcz-cyan" : "text-white/55"}`}>
              {/* Each picture spells its own name, so no word under it. The ring shows the one you are on. */}
              <IconImg icon={icon} link={false} alt="" className={`h-12 w-12 rounded-xl object-cover ${on ? "ring-2 ring-mcz-cyan" : ""}`} fallback={<Icon size={24} />} />
            </button>
          );
        })}
      </nav>

      {/* Desktop footer, styled after the PickConnectZ reference art: cyan neon edge, lime accents, and the member's
          tier shown as a chip. Only the look changed; the tier limits and the pin/most-used/last-used logic above are the same. */}
      <div className="hidden items-center gap-1.5 rounded-2xl border border-mcz-cyan/50 bg-black/85 p-1.5 shadow-[0_0_24px_rgba(34,230,255,0.25),inset_0_0_18px_rgba(34,230,255,0.08)] backdrop-blur sm:flex">
        <a
          {...openable(pathFor(apps[0]?.key || "postz"), () => onOpen(apps[0]?.key))}
          title="PickConnectZ — home · ctrl/cmd-click for a new tab"
          className="flex shrink-0 items-center gap-1.5 rounded-xl px-2 py-1.5 text-mcz-cyan hover:bg-mcz-cyan/10 hover:text-white"
        >
          <IconImg icon="pickconz.png" alt="PickConnectZ" className="h-7 w-7 rounded-lg shadow-[0_0_10px_rgba(34,230,255,0.5)]" />
          <span className="hidden font-mono text-[11px] font-bold uppercase tracking-wider text-mcz-cyan lg:inline">PickConnectZ</span>
        </a>
        <span className="shrink-0 rounded-md border border-[#c6ff3a]/60 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#c6ff3a] shadow-[0_0_8px_rgba(198,255,58,0.35)]"
              title={`${tierLabel} plan · ${limit === Infinity ? "unlimited pins" : `dock holds ${limit}`}`}>
          &gt; {tierLabel}
        </span>

        <div className="h-8 w-px shrink-0 bg-white/10" />

        <div className="flex flex-1 items-center gap-1 overflow-x-auto">
          {appsRow(false)}
        </div>

        <button
          onClick={() => setDrawer(true)}
          title={`Edit the dock: pin apps with the pin on each tile — ${slots.pinSpots === Infinity ? "unlimited" : `${pinnedApps.length} of ${slots.pinSpots}`}, free to change`}
          aria-label="Edit the dock"
          className="shrink-0 rounded-xl p-2 text-white/55 transition hover:bg-white/10 hover:text-white"
        >
          <Pencil size={16} />
        </button>
        <button
          onClick={() => setDrawer((v) => !v)}
          title="All apps"
          className={`shrink-0 rounded-xl p-2 transition ${
            drawer ? "bg-white/10 text-white shadow-neon" : "text-white/55 hover:bg-white/10 hover:text-white"
          }`}
        >
          <LayoutGrid size={16} />
        </button>
      </div>
    </div>
  );
}
