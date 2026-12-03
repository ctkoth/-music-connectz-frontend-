// Parcel Primate sequences: pure, so they are tested under node. What a step may be, who a sequence reaches, what a
// refusal says and every count are the server's (parcel_sequences.py). This works out what is still missing before a
// press, shapes what is sent, and words the counts without ever adding one the server did not send.

export const EMPTY_STEP = { day: 0, subject: "", body: "" };
export const EMPTY_SEQUENCE = { name: "", channels: ["message"], steps: [{ ...EMPTY_STEP }] };

// "right away", "1 day after they follow", "3 days after they follow".
export function dayLabel(day) {
  const n = Number(day) || 0;
  if (n === 0) return "right away";
  return `${n} day${n === 1 ? "" : "s"} after they follow`;
}

// A new step goes a few days after the last one, never past the server's range. `null` when full.
export function addStep(steps, maxSteps, maxDay) {
  if (steps.length >= maxSteps) return steps;
  const last = steps.length ? Number(steps[steps.length - 1].day) || 0 : -1;
  return [...steps, { day: Math.min(maxDay, last + 3), subject: "", body: "" }];
}

export function removeStep(steps, i) {
  return steps.length <= 1 ? steps : steps.filter((_, k) => k !== i);
}

export function setStep(steps, i, patch) {
  return steps.map((s, k) => (k === i ? { ...s, ...patch } : s));
}

export function toggleChannel(channels, key) {
  return channels.includes(key) ? channels.filter((c) => c !== key) : [...channels, key];
}

// The first thing still missing before Save, in words — or "" when nothing is. The server checks all of it again.
export function missing(f, maxDay = 60) {
  if (!String(f.name || "").trim()) return "Give the sequence a name.";
  if (!f.channels.length) return "Pick DM, email or both.";
  let last = -1;
  for (let i = 0; i < f.steps.length; i += 1) {
    const s = f.steps[i];
    const day = Number(s.day);
    if (!String(s.subject || "").trim()) return `Step ${i + 1} needs a subject.`;
    if (!Number.isInteger(day) || day < 0 || day > maxDay) return `Step ${i + 1}: days must be 0 to ${maxDay}.`;
    if (day <= last) return `Step ${i + 1} has to come later than step ${i}.`;
    last = day;
  }
  return "";
}

// What is sent: only what the server reads.
export function sequenceBody(f) {
  return {
    name: f.name.trim(),
    channels: f.channels,
    steps: f.steps.map((s) => ({ day: Number(s.day) || 0, subject: s.subject.trim(), body: String(s.body || "").trim() })),
  };
}

// A saved sequence back into the form.
export function formFrom(seq) {
  return { name: seq.name, channels: [...seq.channels], steps: seq.steps.map((s) => ({ ...s })) };
}

export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// "5 followed since it went on · 3 finished · 1 stopped". Only counts the server sent.
export function statsLine(st) {
  if (!st || !st.enrolled) return "Nobody has followed you since it went on, so nothing has gone yet.";
  const parts = [`${plural(st.enrolled, "person", "people")} on it`];
  if (st.active) parts.push(`${st.active} still waiting`);
  if (st.done) parts.push(`${st.done} finished`);
  if (st.stopped_total) parts.push(`${st.stopped_total} stopped`);
  return parts.join(" · ");
}

// How many each step actually sent, in step order. A step nobody got reads 0, never blank.
export function sentPerStep(steps, st) {
  return steps.map((s, i) => ({ step: i + 1, subject: s.subject, sent: Number(st?.sent?.[String(i)] || 0) }));
}

export const STATE_WORDS = { on: "Running", off: "Paused", resting: "Resting" };
