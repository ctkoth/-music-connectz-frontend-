// What the effect editor needs to know about the session it is open in, however deep the effect sits.
//   tracks   every track, to listen to or to be ducked by
//   buses    the shared effects a chain can send to
//   own      the id of the track the effect is on; on the master or a shared effect it is no track's
//   pro      may StatZ's effects be added
//   movedNow (insert, own) => its settings as they are at this moment, or null while nothing plays
import { createContext } from "react";

export const RackContext = createContext({ tracks: [], buses: [], own: "", pro: true, movedNow: null });
