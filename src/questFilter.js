// One quest board for the whole app, shown for one app when asked (/mime?for=rapz).
import { FOCUS_COACHES } from "./focus.js";

const coach = (k) => FOCUS_COACHES.includes(k);
// A coached-take quest counts a take in any coach, so it belongs to every one of them.
export const questFor = (q, app) => !app || q.app === app || (coach(app) && coach(q.app));
/** Where "Take me there" goes: the coach the member came from, not always SingZ. */
export const questDoor = (q, app) => (app && coach(app) && coach(q.app) ? app : q.app);
/** The apps the board can be narrowed to, in the order their quests appear; the coaches are one entry. */
export const questApps = (quests, asked) => [...new Set(quests.map((q) => (coach(q.app) ? (coach(asked) ? asked : q.app) : q.app)))];
