// A new member's first apps, chosen from the personas THEY declared (OnboardZ asks for the persona first, so there is something to
// choose from). Declared, never inferred, and a suggestion with its reason: nothing is opened or paid for until a member taps.
// Every key is a real tab (beginnerApps.test.mjs reads them against App.jsx).
import { lastLetter } from "./personalityApps.js";

const BY_PERSONA = [
  [/artist|rapper|singer/, [["singz", "Get your voice scored in a minute"], ["rapz", "Get your bars scored"], ["sentenceconnectz", "Write lyrics with help"], ["postz", "Put your work where people can rate it"]]],
  [/\bband\b/, [["collabz", "Agree the splits before you record"], ["venuez", "Find a room to play, or host one"], ["dawz", "Record the band in layers, free"], ["postz", "Post a song for ratings"], ["merchz", "Sell your shirts and downloads"]]],
  [/deejay|\bdj\b/, [["dawz", "Build an edit or a remix on the device, free"], ["playlistz", "Line up a set"], ["postz", "Post a set for ratings"], ["venuez", "Find a room to play"]]],
  [/producer|beat/, [["dawz", "Build a track on the device, free"], ["mixconnectz", "Master it to a loudness and tone"], ["postz", "Post the result for ratings"]]],
  [/mix engineer|engineer/, [["mixconnectz", "Mix and master a song"], ["dawz", "A full studio on the device"], ["postz", "Show your work"]]],
  [/ghost|writer/, [["sentenceconnectz", "Write with help, in your own voice"], ["sentencez", "A notebook that keeps every draft"], ["postz", "Share a finished piece"]]],
  [/design|illustrat/, [["imagez", "Edit pictures in layers"], ["mangaz", "Turn an idea into pages"], ["designz", "Put design up to be rated"]]],
  [/video|director|actor|actress|dancer|mime/, [["videoz", "Cut a video on the device, free"], ["postz", "Post it for ratings"], ["collabz", "Find somebody to make it with"]]],
  [/develop|coder|engineer/, [["occ", "Build with an AI agent"], ["collabz", "Find a collaborator"]]],
  [/lift/, [["bodiez", "Log your lifts and build a routine, free"], ["postz", "Post a lift for ratings"], ["lessonz", "Coach other lifters"]]],
  [/manager|scout|a&r/, [["collabz", "Work with artists you find"], ["postz", "See and rate what is new"], ["parcel", "Message the people who follow you"]]],
];
const DEFAULT = [["singz", "Get a take scored — the quickest way to see what this is"], ["postz", "See what members are making"], ["bodiez", "A free workout log"], ["lilith", "Daily tasks that pay 🍥 for what you already do"]];

// `personality` is the declared four-letter code. Once its last letter is said, Lilith leaves the starter four: a J is offered her
// with the reason by personalityApps, a P is not offered her at all.
export function appsFor(personaNames = [], max = 5, personality = "") {
  const out = []; const seen = new Set();
  const add = (list) => { for (const [tab, why] of list) if (!seen.has(tab) && out.length < max) { seen.add(tab); out.push({ tab, why }); } };
  for (const n of personaNames) {
    const name = String(n || "").toLowerCase();
    const hit = BY_PERSONA.find(([re]) => re.test(name));
    if (hit) add(hit[1]);
  }
  if (!out.length) add(lastLetter(personality) ? DEFAULT.filter(([t]) => t !== "lilith") : DEFAULT);
  return out;
}
export const ALL_TABS = [...BY_PERSONA.flatMap(([, l]) => l.map((x) => x[0])), ...DEFAULT.map((x) => x[0])];
