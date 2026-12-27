// Where each group on the home menu lives, after the blueprint: every main tab opens on a URL named after it, and the apps
// inside it hang off that screen. So BattleZ is /battle, the app itself, with its child apps in a row on it (InsideTab.jsx).
// The three groups that have no app of their own are a menu page: /tool, /skill, /studioz. (/studio is the public recorder
// a visitor may be halfway through a take on, which is why StudioZ keeps its z.)
import { pathFor } from "./tabPaths.js";

export const CATEGORY_TAB = {
  CollabZ: "collabz", BattleZ: "battlez", SocialiZeZ: "social", MessageZ: "messagez", CallZ: "callz", BugZ: "bugz",
  DistributeZ: "distributez", RoyaltieZ: "royaltiez", GroupZ: "groupz", LabelZ: "labelz", IntelligenceZ: "intelligencez",
  ProfileZ: "profilez", DesignZ: "designz", VenueZ: "venuez", MercheZ: "merchz", Lilith: "lilith", BodieZ: "bodiez",
};
export const CATEGORY_PAGE = { ToolZ: "/tool", SkillZ: "/skill", StudioZ: "/studioz" };

export const categoryPath = (key) => CATEGORY_PAGE[key] || pathFor(CATEGORY_TAB[key]);

/** The group whose menu page this address is, or null. */
export const categoryAt = (pathname) => {
  const p = String(pathname || "").replace(/\/+$/, "").toLowerCase();
  return Object.keys(CATEGORY_PAGE).find((k) => CATEGORY_PAGE[k] === p) || null;
};

/** The group a tab is the front screen of (battlez -> BattleZ), or null. */
export const categoryOfTab = (tab) => Object.keys(CATEGORY_TAB).find((k) => CATEGORY_TAB[k] === tab) || null;
