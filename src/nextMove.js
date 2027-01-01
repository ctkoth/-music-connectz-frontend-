import { needMove } from "./firstNeed.js";
import { skillsStepDone } from "./onboardSkills.js";

// Done inside OnboardZ, on the step itself (components/StartGame.jsx). openMove.js carries which one.
const HERE = { tab: "onboardz", target: "start-game", inOnboard: true };

// "Your next move": the one answer to "what do I do?". The starter moves in onboardOrder.js's order, one shown at a time, each ticked off only
// by something the server holds. Once those are done it becomes today's quests: Lilith's own daily rewards
// (lilith_engage.py), so every 🍥 named here is one the server really pays. Pure, so it runs under plain node.
export function moves({ progress, personality, birthday, personas, settings, skipped = {}, coach = "singz", coachName = "SingZ" }) {
  const need = progress?.ratings_needed || 3;
  const rated = progress?.ratings || 0;
  return [
    // Nothing on the server says somebody looked at their settings, so a mark in the browser does, and anybody already past it is past it.
    { key: "settings", app: "settingz", title: "Set it up your way", line: "Sound, language and how the app talks.", cta: "Go", ...HERE, done: !!settings || (personas || []).length > 0 || !!progress?.post },
    { key: "birthday", app: "zodiacz", title: "Get your ZodiacZ", line: "Pick your birthday. Your sign shows up.", cta: "Go", ...HERE, done: !!birthday },
    { key: "profile", app: "personaz", title: "Pick your PersonaZ", line: "Tap everything you do.", cta: "Pick", ...HERE, done: (personas || []).length > 0 },
    { key: "type", app: "personalitiez", title: "Find your PersonalitieZ", line: "Four taps. Unlock your badge.", cta: "Play", ...HERE, done: /^[A-Z]{4}$/.test(personality || "") },
    { key: "skills", app: "skillz", title: "Add your SkillZ", line: "Tap what you've learned.", cta: "Add", ...HERE, done: skillsStepDone(personas) },
    { key: "post", app: "postz", title: "Drop a post", line: "Show people what you've got.", cta: "Post", ...HERE, done: !!progress?.post },
    { key: "score", app: coach, title: "Get a score", line: coach === "songz" ? `Upload a song to ${coachName}.` : `Record 10 seconds in ${coachName}.`, cta: "Start", tab: coach, target: "bosstake-mic", done: !!progress?.score },
    { key: "rate", app: "ratez", title: `Rate ${need} tracks`, line: `${rated} of ${need} done. +1 ⚡ each.`, cta: "Rate", tab: "postz", target: "feed", done: rated >= need },
  ].map((m) => ({ ...m, skipped: !m.done && !!skipped[m.key] }));
}

/** The first six are the setup checklist (StartChecklist.jsx); the rest are the habit. */
export const STARTERS = 6;

/** Today's quests from the server's list. One that no longer fits under the day's ceiling pays nothing, so it is not offered. */
export function questMoves(engage) {
  const left = Number.isFinite(engage?.left) ? engage.left : 0;
  return (Array.isArray(engage?.quests) ? engage.quests : [])
    .filter((q) => q?.key && q.label && q.open_in?.tab && (q.earned || q.done >= q.goal || q.spinaz <= left))
    .map((q) => ({
      key: `q:${q.key}`, app: q.open_in.tab, title: q.label, cta: "Go", tab: q.open_in.tab, target: q.open_in.target,
      line: q.goal > 1 ? `${q.done} of ${q.goal} so far.` : "Paid within the hour.", spinaz: q.spinaz, done: !!q.earned || q.done >= q.goal,
    }));
}

// Today's quests open on what makes a member stay. A birthday, a persona or skills are asked for first but never hold the quests back:
// somebody who would rather not say is not stuck behind them.
const OPENS_QUESTS = ["type", "post", "score", "rate"];
/** Finished, or skipped by the member in OnboardZ: either way it is not asked for again. */
export const settled = (m) => !!(m.done || m.skipped);
const opened = (list) => list.every((m) => settled(m) || !OPENS_QUESTS.includes(m.key));
export const startersDone = (state) => !!state.progress && opened(moves(state));

/** What to show: the first move not done; then today's quests; then a fresh take. Null until the server has answered. */
export function nextMove(state) {
  if (!state.progress) return null;
  const starters = moves(state);
  // Before any of it: what they came for (firstNeed.js).
  const need = state.need ? needMove(state.progress, state.need) : null;
  if (need) return { move: need, all: starters, daily: false, cleared: false, done: starters.filter((m) => m.done).length, total: starters.length };
  const daily = opened(starters) ? questMoves(state.engage) : [];
  const all = daily.length ? daily : starters;
  const cleared = all.every(settled);
  const move = all.find((m) => !settled(m))
    || { ...starters.find((m) => m.key === "score"), key: "again", title: "Beat your last score", line: `Send ${state.coachName || "SingZ"} another take.`, cta: "Go" };
  return { move, all, daily: daily.length > 0, cleared, done: all.filter((m) => m.done).length, total: all.length };
}

/** The moves finished since the last look, for the "done" banner. The first look has nothing to compare with, so it is quiet. */
export const justDone = (before, all) => (before ? all.filter((m) => m.done && before[m.key] === false) : []);
export const doneMap = (all) => Object.fromEntries(all.map((m) => [m.key, m.done]));
