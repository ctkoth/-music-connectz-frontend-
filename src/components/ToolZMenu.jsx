import { purposeOf, matchesApp } from '../appPurpose.js';
import VersionBadge from "./VersionBadge.jsx";
import React, { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import NeedsView from './NeedsView.jsx';
import { goToSpot } from '../goto.js';
import { handOff } from '../handoff.js';
import { CATEGORY_TAB, categoryAt, categoryPath } from '../categoryPaths.js';
import { openable } from '../openable.js';
import { goTo } from '../tabPaths.js';
import { usePageTitle } from '../pageTitle.js';
import { rememberParent } from '../parents.js';
import { presetDirectzFormat } from '../directzPreset.js';
import { canMini, pathFor } from '../App.jsx';
import { useAuth } from '../auth/AuthContext.jsx';
import { IconImg, tabKeys, tabMeta } from '../App.jsx';
import { readStore } from '../PickConnectZ.jsx';
import { LAST_KEY, PINS_KEY, USAGE_KEY, hasOwnApps, rankApps, readSeeds, readChosen, writeChosen, toggleChosen } from '../yourApps.js';
import { planWords } from '../tierCount.js';
import { loadLimits } from '../limits.js';
import { inPlay, playHas } from '../playApp.js';
import { FOCUS_MODE, FOCUS_COACHES, FOCUS_COACH_PARENTS, FOCUS_PARENTS, FOCUS_SUPPORT, HOME_APPS, HOME_PARENTS, HOME_FEATURED } from '../focus.js';
import './ToolZMenu.css';
import AppsForYou from './AppsForYou.jsx';
import { LOGO } from "../logo.js";
import { TOOLZ_MENU, flattenApps, CATEGORY_ICON_KEY } from '../toolzMenuData.js';

// Each tile draws through the SAME registry key the tab strip uses (App.jsx
// TABS), via IconImg — Corey's own artwork first, the generated glyph only as
// the backup. This menu used to keep its own path list, which pointed VenueZ
// at the OpportunitieZ glyph and MercheZ at SoundZ's, and never saw the custom
// art at all. A third copy of "which picture is this app" is how that happens.
const ICON_KEY = {
  singz: "singz.png", rapz: "rapz.png", guitarz: "guitarz.png", bassz: "bassz.png",
  keyz: "keyz.png", drumz: "drumz.png", producez: "producez.png", songz: "songz.png", violinz: "violinz.png",
  flutez: "flutez.png", saxz: "saxz.png", clarinetz: "clarinetz.png", trumpetz: "trumpetz.png",
  coverz: "collabz.coverz.png", remixez: "collabz.remixez.png", freestyle: "battlez.freestyle.png", "1v1": "battlez.1v1.png", cypher: "battlez.cypher.png",
  battlez: "battlez.png", collabz: "collabz.png", infernoz: "infernoz.png",
  socialiZeZ: "social_connectz.png", vybez: "vybez.png", boardz: "boardz.png", calendarz: "calendarz.png", postz: "postz.png",
  messagez: "messagez.png", skillz: "skillz.png", occ: "occ.png", bosttake: "coachz.jpg",
  onboardz: "onboardz.png", logz: "logz.png", profilez: "profilez.png", voicez: "voicez.png",
  widgetz: "playlistz.png", personalitiez: "personalitiez.png", keyconnectz: "keyconnectz.png", venuez: "venuez.png",
  directz: "directz.png", statez: "statsz.png", funnelz: "funnelz.png", groupz: "groupz.png",
  budgetz: "budgetz.jpg", merchz: "merchz.png", beatz: "beatz.png", lilith: "lilithz.png", bodiez: "bodiez.png", healthz: "healthz.jpg", lookmaxz: "lookmaxz.png",
  journalz: "journalz.jpg", metz: "metz.jpg", tunerz: "tunerz.jpg", chordz: "chordz.jpg", breathz: "breathz.png", bookz: "bookz.jpg", viewz: "viewz.png",
  intelligencez: "intelligencez.png", mixconnectz: "mixconnectz.png", imageconnectz: "imageconnectz.png", videoconnectz: "videoconnectz.png",
  instrumentalconnectz: "instrumentalconnectz.png", sentenceconnectz: "sentencez.png",
  membershipz: "money.png", preferencez: "preferencez.png", substancez: "substancez.png", zodiacz: "zodiacz.png", facez: "facez.png", personaz: "personaz.png", distributez: "distributez.png", ratez: "ratez.png", sonday: "sonday.png", parcel: "parcel.png", royaltiez: "royaltiez.png",
  reelz: "reelz.png", episodez: "episodez.png", moviez: "moviez.png",
  mangaz: "mangaz.png", designz: "designz.png", mixez: "mixez.png", animez: "animez.png", animeconnectz: "animeconnectz.png", characterz: "characterz.png", voicezstylez: "voicezstylez.png",
  sentencez: "sentencez_editor.png", videoz: "videoz.png", imagez: "imagez.png", arsenal: "arsenal.png", witchcraft: "witchcraft.png", azrael: "azrael.png", dawz: "dawz.png", gamez: "gamez.png", lookmaxz: "lookmaxz.png",
  // FileZ had art registered in App.jsx's ICONS and no entry here, so its home tile fell back to a
  // music note and the raw key — the registry knowing a picture is not this menu knowing it.
  filez: "filez.png",
};
const EMOJI = {
  singz: "🎤", rapz: "🎙️", guitarz: "🎸", bassz: "🎸", keyz: "🎹", drumz: "🥁", producez: "🎚️", songz: "🧠", violinz: "🎻", flutez: "🪈", saxz: "🎷", clarinetz: "🎼", trumpetz: "🎺",
  battlez: "⚔️", collabz: "🤝", infernoz: "🔥", socialiZeZ: "👥", vybez: "💫", boardz: "🪧", calendarz: "📅", postz: "📝",
  messagez: "💬", skillz: "⭐", occ: "👨‍🏫", bosttake: "🎬", onboardz: "🚀", logz: "📊",
  profilez: "👤", voicez: "🎙️", widgetz: "🔗", personalitiez: "🧭", keyconnectz: "🔑", venuez: "🎪", directz: "🎥", statez: "📈",
  budgetz: "💰", funnelz: "📉", groupz: "👫", merchz: "🛍️", beatz: "🎹", lilith: "💃", bodiez: "💪", healthz: "💚", lookmaxz: "✨", journalz: "📔",
  membershipz: "💳", metz: "🎚️", tunerz: "🎯", chordz: "🎼", breathz: "🫁", bookz: "📖", viewz: "👁️",
  intelligencez: "🧠", mixconnectz: "🎛️", imageconnectz: "🖼️", videoconnectz: "🎬", instrumentalconnectz: "🎹", sentenceconnectz: "✍️",
  preferencez: "💞", substancez: "🧠", zodiacz: "♈", reelz: "🎞️", episodez: "📺", moviez: "🎥",
  mangaz: "📚", designz: "🎨", mixez: "🎚️", animez: "🌸", animeconnectz: "🌸", characterz: "🦁", voicezstylez: "🗣️", sentencez: "✍️", videoz: "🎞️", imagez: "🖼️", arsenal: "⚔️", witchcraft: "🔮", azrael: "☠️", dawz: "🎛️", gamez: "🎮",
  filez: "🗂️",
};


// "N ready · M coming soon" — what a group actually holds. An app listed twice
// (one app, several doors) counts once, and only a built one counts as ready.
const countLine = (apps, unit = false) => {
  const seen = new Map();
  apps.forEach((a) => { if (!seen.has(a.key) || !a.soon) seen.set(a.key, !!a.soon); });
  const soon = [...seen.values()].filter(Boolean).length;
  const ready = seen.size - soon;
  const noun = unit ? (ready === 1 ? 'app' : 'apps') : '';
  return `${ready}${noun ? ` ${noun}` : ''} ready${soon ? ` · ${soon} coming soon` : ''}`;
};



// Category info for the main grid
// The blueprint's main tabs first, in its order, then the groups it doesn't name.
const CATEGORIES = [
  { key: 'CollabZ', label: 'CollabZ', color: 'cyan' },
  { key: 'BattleZ', label: 'BattleZ', color: 'red' },
  { key: 'SocialiZeZ', label: 'SocialiZeZ', color: 'magenta' },
  { key: 'MessageZ', label: 'MessageZ', color: 'yellow' },
  { key: 'CallZ', label: 'CallZ', color: 'cyan' },
  { key: 'BugZ', label: 'BugZ', color: 'red' },
  { key: 'DistributeZ', label: 'DistributeZ', color: 'cyan' },
  { key: 'RoyaltieZ', label: 'RoyaltieZ', color: 'yellow' },
  { key: 'GroupZ', label: 'GroupZ', color: 'cyan' },
  { key: 'LabelZ', label: 'LabelZ', color: 'orange' },
  { key: 'ToolZ', label: 'ToolZ', color: 'yellow' },
  { key: 'SkillZ', label: 'SkillZ', color: 'magenta' },
  { key: 'IntelligenceZ', label: 'IntelligenceZ', color: 'magenta' },
  { key: 'DawZ', label: 'DawZ', color: 'cyan' },
  { key: 'DesignZ', label: 'DesignZ', color: 'magenta' },
  { key: 'BodieZ', label: 'BodieZ', color: 'orange' },
  { key: 'Lilith', label: 'Lilith', color: 'magenta' },
  { key: 'ProfileZ', label: 'ProfileZ', color: 'cyan' },
  { key: 'VenueZ', label: 'VenueZ', color: 'orange' },
  { key: 'MercheZ', label: 'MercheZ', color: 'magenta' },
];

// Labels for the focus tiles that no ToolZ category names (see focus.js).
const FOCUS_LABEL = {
  sentencez: 'SentenceZ', arsenal: 'Arsenal',
  singz: 'SingZ', rapz: 'RapZ', guitarz: 'GuitarZ', bassz: 'BassZ', keyz: 'KeyZ',
  drumz: 'DrumZ', producez: 'ProduceZ', songz: 'SongZ', violinz: 'ViolinZ', flutez: 'FluteZ', saxz: 'SaxZ', clarinetz: 'ClarinetZ', trumpetz: 'TrumpetZ', postz: 'PostZ', profilez: 'ProfileZ', personalitiez: 'PersonalitieZ',
  messagez: 'MessageZ', battlez: 'BattleZ', metz: 'MetZ', tunerz: 'TunerZ',
  chordz: 'ChordZ', breathz: 'BreathZ', bookz: 'BookZ', membershipz: 'MembershipZ', onboardz: 'OnboardZ', logz: 'LogZ',
  bodiez: 'BodieZ', healthz: 'HealthZ', filez: 'FileZ', lilith: 'Lilith', imagez: 'ImageZ', mangaz: 'MangaZ', animez: 'AnimeZ', dawz: 'DawZ', gamez: 'GameZ', lookmaxz: 'LookZMaxZ',
};

// Search every app by its name or by what a person would type to describe it ("record", "money", "resume"). The words
// are appPurpose.js's; this only ranks (a name that starts with the typing first) and opens the app. Free.
function HomeAppSearch({ onOpen }) {
  const [q, setQ] = useState('');
  const term = q.trim().toLowerCase();
  const all = [...tabKeys()].filter((k) => k !== 'toolz').map((k) => ({ key: k, label: String(tabMeta(k)?.label || k) }));
  const rows = term
    ? all.filter((a) => matchesApp(a, term))
        .sort((a, b) => (b.label.toLowerCase().startsWith(term) - a.label.toLowerCase().startsWith(term)) || a.label.localeCompare(b.label))
        .slice(0, 12)
    : [];
  return (
    <div style={{ margin: '8px 0' }} data-tour="home-app-search">
      <input className="neon-input" type="search" value={q} onChange={(e) => setQ(e.target.value)} data-noemoji
        placeholder="🔎 Search apps by name or what you want to do" aria-label="Search apps by name or keyword" />
      {term && rows.length === 0 && <p style={{ fontSize: 12, opacity: 0.7, margin: '6px 2px' }}>No app matches “{q.trim()}”. Try a different word, like “record”, “money” or “write”.</p>}
      {rows.length > 0 && (
        <div className="neon-frame" style={{ marginTop: 6, padding: 4 }}>
          {rows.map((a) => (
            <button key={a.key} type="button" onClick={() => { setQ(''); onOpen(a.key); }}
                    style={{ display: 'flex', width: '100%', alignItems: 'center', gap: 10, padding: '8px 10px', textAlign: 'left' }}>
              <IconImg icon={tabMeta(a.key)?.icon} alt="" className="category-icon-img" style={{ width: 28, height: 28, flex: 'none' }} />
              <span style={{ minWidth: 0 }}>
                <span style={{ display: 'block', fontWeight: 700 }}>{a.label}</span>
                {purposeOf(a.key) && <span style={{ display: 'block', fontSize: 12, opacity: 0.7 }}>{purposeOf(a.key)}</span>}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function FocusTile({ appKey, onOpen, big }) {
  if (!playHas(appKey)) return null;
  return (
    <button className={`category-card ${big ? 'cyan coach-card' : 'magenta'}`} onClick={() => onOpen(appKey)}>
      {ICON_KEY[appKey] ? (
        <IconImg icon={ICON_KEY[appKey]} alt={FOCUS_LABEL[appKey]} className="category-icon-img"
                 fallback={<span>{EMOJI[appKey] || '🎵'}</span>} />
      ) : (
        <span style={{ fontSize: 28 }}>{EMOJI[appKey] || '🎵'}</span>
      )}
      <div className="category-text">
        <div className="category-label">{FOCUS_LABEL[appKey] || appKey}</div>
        {big && purposeOf(appKey) && <div className="category-tag">{purposeOf(appKey)}</div>}
      </div>
    </button>
  );
}

// A PARENT: opens the whole ToolZ category (every app under it, with Open / Window / Split), not one
// app. Same card the "More apps" grid draws, lifted to the front.
// "Your apps": the member's own, from what they pin and open (yourApps.js, kept on the device).
function yourAppsNow() {
  const opts = { usage: readStore(USAGE_KEY) || {}, last: readStore(LAST_KEY) || {}, pins: readStore(PINS_KEY) || [], chosen: readChosen(),
                 seeds: readSeeds(), exclude: ['toolz'], valid: tabKeys() };
  return { apps: rankApps({ ...opts, limit: 8 }), own: hasOwnApps(opts) };
}

// Edit "Your apps": tick any app, up to the plan's count (the served `imagez_layers`, the same count
// tracks and layers use). Free to do; nothing is charged.
// Most-used apps still fill the rest of the row on their own.
function EditYourApps({ chosen, onChange, onDone }) {
  const [cap, setCap] = useState(undefined);          // undefined = not loaded, null = unlimited
  const [q, setQ] = useState('');
  const [note, setNote] = useState('');
  const [lim, setLim] = useState(null);   // the served /limits/ payload, for the plan words below
  useEffect(() => { loadLimits().then((l) => { setLim(l); setCap(l && 'imagez_layers' in l ? l.imagez_layers : 3); }).catch(() => setCap(3)); }, []);
  const effCap = cap === undefined ? 3 : cap;         // never offer more than the lowest plan until the server answers
  const all = [...tabKeys()].filter((k) => k !== 'toolz').map((k) => ({ k, m: tabMeta(k) })).filter((x) => x.m)
    .sort((a, b) => String(a.m.label).localeCompare(String(b.m.label)));
  const shown = all.filter((x) => !q.trim() || String(x.m.label).toLowerCase().includes(q.trim().toLowerCase()));
  const toggle = (k) => {
    const r = toggleChosen(chosen, k, effCap);
    if (r.refused) { setNote(`Your plan holds ${effCap} picked apps. Untick one to swap, or upgrade for more.`); return; }
    setNote(''); onChange(r.list);
  };
  return (
    <div className="re-card" style={{ margin: '8px 0 14px', padding: 12 }}>
      <p style={{ fontWeight: 700 }}>
        Pick your apps — {chosen.length}{effCap == null ? '' : ` of ${effCap}`} <span className="text-emerald-300">free to change</span>
      </p>
      <p style={{ fontSize: 12, opacity: 0.75, margin: '4px 0 8px' }}>
        {planWords(lim, 'imagez_layers') ? `Upgrade: ${planWords(lim, 'imagez_layers')}. ` : ''}The apps you open most still fill the rest of the row.
      </p>
      <input className="neon-input" placeholder="Search apps" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search apps" />
      {note && <p role="status" className="text-mcz-ember" style={{ fontSize: 12, margin: '6px 0' }}>{note}</p>}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: '8px 0', maxHeight: 220, overflowY: 'auto' }}>
        {shown.map(({ k, m }) => (
          <label key={k} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 8px', borderRadius: 10,
                                  border: `1px solid ${chosen.includes(k) ? '#6ee7b7' : 'rgba(255,255,255,.2)'}` }}>
            <input type="checkbox" checked={chosen.includes(k)} onChange={() => toggle(k)} />
            <span style={{ fontSize: 13 }}>{m.label}</span>
          </label>
        ))}
        {shown.length === 0 && <span style={{ fontSize: 12, opacity: 0.7 }}>No app matches.</span>}
      </div>
      <button type="button" className="toolz-more-button" onClick={onDone}>Done</button>
    </div>
  );
}

function YourAppTile({ appKey, onOpen }) {
  const t = tabMeta(appKey);
  if (!t) return null;
  return (
    <button className="category-card cyan" onClick={() => onOpen(appKey)}>
      <IconImg icon={t.icon} alt={t.label} className="category-icon-img"
               fallback={<span style={{ fontSize: 28 }}>{EMOJI[appKey] || '🎵'}</span>} />
      <div className="category-label">{t.label}</div>
    </button>
  );
}

// What a category really opens onto here. The Play app holds a first set of apps, so a group with none of them isn't drawn.
const appsIn = (categoryKey) => flattenApps(TOOLZ_MENU[categoryKey])
  .filter((a) => !inPlay() || (!a.soon && (a.category ? a.category !== categoryKey && hasApps(a.category) : playHas(a.tab || a.key))));
function hasApps(categoryKey) { return !inPlay() || appsIn(categoryKey).length > 0; }

function ParentTile({ categoryKey, onOpen, big }) {
  const c = CATEGORIES.find((x) => x.key === categoryKey);
  if (!c || !hasApps(categoryKey)) return null;
  return (
    <a className={`category-card ${c.color}${big ? ' coach-card' : ''}`} {...openable(categoryPath(categoryKey), () => onOpen(categoryKey))}>
      <IconImg icon={CATEGORY_ICON_KEY[categoryKey]} alt={c.label} className="category-icon-img" />
      {big ? (
        <div className="category-text">
          <div className="category-label">{c.label}</div>
          {c.desc && <div className="category-tag">{c.desc}</div>}
        </div>
      ) : <div className="category-label">{c.label}</div>}
    </a>
  );
}

function FeaturedSkillZ({ onOpen }) {
  const c = CATEGORIES.find((x) => x.key === HOME_FEATURED);
  if (!c) return null;
  const coaches = ['songz', ...FOCUS_COACHES].filter((k, i, all) => all.indexOf(k) === i && ['songz', 'singz', 'rapz', 'guitarz', 'drumz', 'keyz', 'bassz'].includes(k));
  return (
    <a data-tour="home-skillz" {...openable(categoryPath(HOME_FEATURED), () => onOpen(HOME_FEATURED))}
            aria-label="SkillZ — every coach and its skill tree"
            className="category-card magenta"
            style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 16, width: '100%', textAlign: 'left', padding: 14, marginBottom: 14 }}>
      <IconImg icon={CATEGORY_ICON_KEY[HOME_FEATURED]} alt="" className="category-icon-img !h-24 !w-24 shrink-0 !rounded-2xl sm:!h-36 sm:!w-36" />
      <span style={{ minWidth: 0 }}>
        <span className="category-label" style={{ display: 'block', fontSize: '1.5rem' }}>{c.label}</span>
        <span style={{ display: 'block', fontSize: 13, opacity: 0.8, margin: '4px 0 8px' }}>
          Every coach and its skill tree — score a take, watch the number move.
        </span>
        <span style={{ display: 'block', fontSize: 12, opacity: 0.65 }}>
          {coaches.map((k) => TABS_LABEL[k] || k).join(' · ')} and more →
        </span>
      </span>
    </a>
  );
}
const TABS_LABEL = { songz: 'SongZ', singz: 'SingZ', rapz: 'RapZ', guitarz: 'GuitarZ', drumz: 'DrumZ', keyz: 'KeyZ', bassz: 'BassZ' };

export default function ToolZMenu() {
  const { user } = useAuth();
  // The address says which group's page is open (/tool, /skill). A group with an app of its own opens that app instead.
  // Kept here, with no address, only where neither works: this menu inside a split pane (the address is the other app's),
  // and the Play app, where a group can hold apps without its own screen being there.
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [localCategory, setLocalCategory] = useState(null);
  const pageHere = categoryAt(pathname);
  const addressed = pageHere || pathname === '/';
  const selectedCategory = localCategory || pageHere;
  const setSelectedCategory = (key) => {
    const own = CATEGORY_TAB[key];
    if (own && playHas(own)) { goToSpot(own); return; }
    if (key && (own || !addressed)) { setLocalCategory(key); return; }
    setLocalCategory(null);
    if (!addressed || (!key && !pageHere)) return;
    if (key) navigate(categoryPath(key)); else goTo(navigate, 'toolz');
    window.scrollTo(0, 0);
  };
  usePageTitle(CATEGORIES.find((c) => c.key === selectedCategory)?.label);
  // Focus mode: the coach leads and the thirteen categories wait behind one
  // tap. They are all still here — see focus.js for why they are not offered.
  const [showMore, setShowMore] = useState(!FOCUS_MODE);
  // "What I need" is an alternative way in, not a second layout: one icon home
  // for everybody, and a collapsed search beside it. Per-device, so storage failing changes nothing.
  const [showNeeds, setShowNeeds] = useState(false);
  const openFocus = (key) => goToSpot(key, `${key}:main`);
  // Read once per visit to the home screen: what this member uses leads, the rest folds away.
  const [mine, setMine] = useState(yourAppsNow);
  const [editing, setEditing] = useState(false);
  const [chosen, setChosen] = useState(readChosen);
  const saveChosen = (list) => { setChosen(list); writeChosen(list); setMine(yourAppsNow()); };
  const [showAll, setShowAll] = useState(false);
  const [hoveredApp, setHoveredApp] = useState(null);

  // Where a tile goes. Most tiles ARE a tab; some are a door into one (a
  // DirectZ length band, the coach that takes a Boss Take) or into another
  // ToolZ category. Every key here was checked against App.jsx's TABS — a
  // tile whose key is not a tab is a button that does nothing.
  const tabOf = (app) => app.tab || app.key;
  const handleAppClick = (app) => {
    if (app.category) { setSelectedCategory(app.category); return; }
    if (app.preset) presetDirectzFormat(app.preset);
    if (app.battleKind) { handOff('battlez', 'battlez:main', { kind: app.battleKind }); return; }
    if (selectedCategory) rememberParent(tabOf(app), selectedCategory);   // so the app's button names where it came from
    goToSpot(tabOf(app), app.target || `${tabOf(app)}:main`);
  };

  const handleOpenOption = (app, openType) => {
    if (openType === 'window') {
      // `//rapz` is a protocol-relative URL — it opened a HOST called rapz.
      if (app.preset) presetDirectzFormat(app.preset);
      window.open(pathFor(tabOf(app)), '_blank', 'noopener');
    } else if (openType === 'split') {
      if (app.preset) presetDirectzFormat(app.preset);
      window.dispatchEvent(new CustomEvent('mcz-split', { detail: tabOf(app) }));
    } else {
      handleAppClick(app);
    }
  };

  // A group with nothing in it here (the Play app): the home page.
  if (selectedCategory && !hasApps(selectedCategory)) return <Navigate to={pathFor('toolz')} replace />;

  if (selectedCategory) {
    const apps = appsIn(selectedCategory);
    const category = CATEGORIES.find(c => c.key === selectedCategory);

    return (
      <div className="toolz-menu-container">
        <div className="toolz-header">
          <button
            className="back-button"
            onClick={() => setSelectedCategory(null)}
          >
            ← Back
          </button>
          <div className="toolz-icon-main">
            <IconImg icon={CATEGORY_ICON_KEY[category.key]} alt={category.label} className="category-icon-img" />
          </div>
          <h1>{category.label}</h1>
        </div>

        <div className="apps-detail-grid">
          {/* Built apps first: a "coming soon" card above a working one is a
              door that opens onto nothing getting the best seat in the house. */}
          {[...apps.filter((a) => !a.soon), ...apps.filter((a) => a.soon)].map((app) => (
            <div key={app.key} className={`app-detail-card ${app.color}${app.soon ? ' soon' : ''}`}>
              <div className="app-detail-header">
                <div className="app-icon-small">
                  {ICON_KEY[app.key] ? (
                    <IconImg icon={ICON_KEY[app.key]} alt={app.label}
                      fallback={<span>{EMOJI[app.key] || "🎵"}</span>} />
                  ) : (
                    <span>{EMOJI[app.key] || "🎵"}</span>
                  )}
                </div>
                <div className="app-detail-info">
                  <h3>{app.label}</h3>
                  <p>{app.desc}</p>
                </div>
              </div>

              {app.soon ? (
                <div className="app-open-options">
                  <span className="open-btn" aria-disabled="true">Coming soon</span>
                </div>
              ) : (
              <div className="app-open-options">
                <button
                  className="open-btn open-default"
                  onClick={() => handleAppClick(app)}
                  title="Open in current view"
                >
                  ▶ Open
                </button>
                <button
                  className="open-btn open-window"
                  onClick={() => handleOpenOption(app, 'window')}
                  title="Open in new window"
                >
                  ⧉ Window
                </button>
                <button
                  className="open-btn open-split"
                  onClick={() => handleOpenOption(app, 'split')}
                  title="Open in split view"
                >
                  ⊞ Split
                </button>
                {canMini(tabOf(app), user?.tier) && (
                  <button
                    className="open-btn open-split"
                    onClick={() => window.dispatchEvent(new CustomEvent('mcz-mini', { detail: tabOf(app) }))}
                    title="Dock it small beside any app — up to three at once"
                  >
                    ◱ Mini
                  </button>
                )}
              </div>
              )}
            </div>
          ))}
        </div>

        {/* Counts only what is built. "7 Tools" over a group with two doors
            that open onto nothing is a number that flatters the group, and the
            ⚡ that decorated "Ready to use" is the Energy resource — it is
            not a lightning bolt. */}
        <div className="toolz-stats">
          <div className="stat-item">
            <span className="stat-icon">📱</span>
            <span>{countLine(apps)}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="toolz-menu-container">
      <div className="toolz-header">
        <img src={LOGO} alt="Music ConnectZ" className="toolz-mcz-logo" />
        <h1>MusicConnectZ.Net</h1>
        <p className="toolz-subtitle">
          {FOCUS_MODE ? '🎤 Score a take. Send it again. Watch the number move.' : '🧰 Every app, one place'}
        </p>
      </div>

      {!inPlay() && <Link to="/guide" className="mx-auto mb-3 flex max-w-xl items-center justify-center gap-2 rounded-xl border border-mcz-cyan/30 bg-mcz-cyan/[0.06] px-4 py-3 text-sm font-semibold text-white hover:border-mcz-cyan/60">
        <img src="/icons/guidez.jpg" alt="" className="h-8 w-8 rounded-lg" /> GuideZ: every app, what it does, what it costs <span className="text-mcz-cyan underline">musicconnectz.net/guide</span>
      </Link>}

      {FOCUS_MODE && user && <AppsForYou />}
      {FOCUS_MODE && <FeaturedSkillZ onOpen={setSelectedCategory} />}

      <HomeAppSearch onOpen={openFocus} />

      {FOCUS_MODE && (
        <>
          <button className="toolz-more-button" aria-expanded={showNeeds} onClick={() => setShowNeeds((v) => !v)}>
            {showNeeds ? 'Hide: find an app by what I need' : '🔎 Find an app by what I need'}
          </button>
          {showNeeds && <NeedsView onOpen={openFocus} />}
        </>
      )}

      {/* One home: your apps (once you have some), then every coach and tool in one grid.
          Everything else is one tap behind More apps. */}
      {FOCUS_MODE && (mine.apps.length > 0 || editing) && (
        <>
          <p className="toolz-subtitle" style={{ marginBottom: 8 }} data-tour="your-apps">
            Your apps{' '}
            <button type="button" className="toolz-more-button" style={{ fontSize: 12, marginLeft: 8 }}
                    aria-expanded={editing} onClick={() => setEditing((v) => !v)}>
              {editing ? 'Close' : '✎ Edit'}
            </button>
          </p>
          {editing && <EditYourApps chosen={chosen} onChange={saveChosen} onDone={() => setEditing(false)} />}
          <div className="category-grid">
            {mine.apps.map((k) => <YourAppTile key={k} appKey={k} onOpen={openFocus} />)}
          </div>
        </>
      )}

      {FOCUS_MODE && (
        <>
          <div className="category-grid coach-grid" data-tour="home-pinned" style={{ margin: '14px 0' }}>
            {/* ToolZ and DawZ lead. The coaches live in SkillZ now (a tab on the profile), so they are not tiles here. */}
            <ParentTile categoryKey="ToolZ" onOpen={setSelectedCategory} big />
            <FocusTile appKey="dawz" onOpen={openFocus} big />
            {inPlay() && <FocusTile appKey="arsenal" onOpen={openFocus} big />}
            <FocusTile appKey="sentencez" onOpen={openFocus} big />
            <ParentTile categoryKey="IntelligenceZ" onOpen={setSelectedCategory} big />
          </div>
          <div className="category-grid" style={{ margin: '14px 0' }}>
            {FOCUS_PARENTS.filter((k) => k !== "ToolZ" && k !== "IntelligenceZ").map((k) => <ParentTile key={k} categoryKey={k} onOpen={setSelectedCategory} />)}
            {/* Lilith and BodieZ are in ToolZ ("Plan & train"), so they are not tiles here. */}
            {FOCUS_SUPPORT.filter((k) => !["dawz", "bodiez", "lilith", "sentencez"].includes(k)).map((k) => <FocusTile key={k} appKey={k} onOpen={openFocus} />)}
          </div>
          <button className="toolz-more-button" aria-expanded={showMore} onClick={() => setShowMore((v) => !v)}>
            {showMore ? 'Hide the other apps' : `More apps (${CATEGORIES.filter((c) => hasApps(c.key)).length} categories)`}
          </button>
        </>
      )}

      {/* Category Grid */}
      {showMore && (
      <div className="category-grid">
        {CATEGORIES.filter((c) => hasApps(c.key)).map((category) => (
          <a
            key={category.key}
            className={`category-card ${category.color}`}
            {...openable(categoryPath(category.key), () => setSelectedCategory(category.key))}
          >
            <IconImg icon={CATEGORY_ICON_KEY[category.key]} alt={category.label} className="category-icon-img" />
            <div className="category-label">{category.label}</div>
          </a>
        ))}
      </div>
      )}

      <p className="mt-6 pb-2 text-center"><VersionBadge /></p>
    </div>
  );
}
