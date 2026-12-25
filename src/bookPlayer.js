// The pure half of BookZ's player: where a narration is, and what to say next. No React, no speech engine, so it runs
// under plain node. A place is { line, part }: a line of the summary, and a sentence of that line.
//
// Sentences are spoken ONE AT A TIME, the next only when the last ends. That is what makes pause work: Android's
// speechSynthesis.pause() drops the speech instead of holding it, and desktop Chrome cuts a long utterance off part way,
// so BookZ pauses by stopping, and resumes from the sentence it was on.

export const WORDS_PER_MINUTE = 150;

const EMOJI = /(?:\p{Regional_Indicator}{2}|[0-9#*]\uFE0F?\u20E3|\p{Extended_Pictographic}[\uFE0E\uFE0F\p{Emoji_Modifier}]*(?:\u200D\p{Extended_Pictographic}[\uFE0E\uFE0F\p{Emoji_Modifier}]*)*)/gu;

/** What a voice should say for a sentence: the words, without the emoji a phone would read out as "fire". */
export const spoken = (text) => String(text ?? "").replace(EMOJI, " ").replace(/\s+/g, " ").replace(/\s+([.,!?;:…])/g, "$1").trim();

/** One line's sentences, each short enough for a phone's voice to finish. Never empty for a line with text in it. */
export function sentences(text) {
  const t = String(text ?? "").trim();
  return t ? t.split(/(?<=[.!?…]["”’')\]]?)\s+(?=["“‘'(\[]?[\p{Lu}\p{N}\p{Extended_Pictographic}])/u).filter(Boolean) : [];
}

/** The place after `at`, or null at the end. */
export function nextPlace(lines, at) {
  if (at.part + 1 < sentences(lines[at.line]?.t).length) return { line: at.line, part: at.part + 1 };
  return at.line + 1 < lines.length ? { line: at.line + 1, part: 0 } : null;
}

/** A line jumped to, held inside the summary. */
export const clampLine = (lines, n) => ({ line: Math.max(0, Math.min(lines.length - 1, Math.round(Number(n) || 0))), part: 0 });

/** The line being read `sec` seconds into a recording. `starts` is the second each line begins. */
export function lineAt(starts, sec) {
  let line = 0;
  // A hair early, because a player asked for 12.5 can answer 12.4999 and would light up the line before.
  while (line + 1 < (starts?.length || 0) && starts[line + 1] <= sec + 0.05) line += 1;
  return line;
}

/** Which of the two readers opens: the recorded person when there is one, unless this member chose the device's voice. */
export const startsRecorded = (narration, chose) => narration?.state === "ready" && chose !== "device";

const words = (t) => spoken(t).split(/\s+/).filter(Boolean).length;

/** Seconds of narration before `line` (all of it with no line), at a speed. An estimate: the device's voice sets the pace. */
export function secondsTo(lines, line = lines.length, rate = 1) {
  return lines.slice(0, line).reduce((n, x) => n + words(x.t), 0) / WORDS_PER_MINUTE * 60 / (rate || 1);
}

/** The chapter a line sits in, "" before the first. */
export function chapterAt(lines, line) {
  for (let i = Math.min(line, lines.length - 1); i >= 0; i--) if (lines[i].h) return lines[i].t;
  return "";
}

/** A book's cover on Open Library, or "" when we have none (the tile then draws a plain one). */
export const coverUrl = (book, size = "M") => (book?.cover ? `https://covers.openlibrary.org/b/id/${book.cover}-${size}.jpg` : "");

/** The shelf after a genre and typed words. Every word has to be in the title or the author. */
export function filterBooks(books, genre, q) {
  const plain = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const ws = plain(q || "").split(/\s+/).filter(Boolean);
  return books.filter((b) => (!genre || b.genre === genre) && ws.every((w) => plain(`${b.title} ${b.author} ${b.genre}`).includes(w)));
}

/** A member's library, newest first: the books they saved, the ones they are part way through, the ones they finished.
 *  A book sits in one list only, the first it fits. */
export function libraryOf(mine) {
  const saved = mine.filter((m) => m.saved);
  const going = mine.filter((m) => !m.saved && m.at > 0);
  return { saved, going, finished: mine.filter((m) => !m.saved && !(m.at > 0) && m.done) };
}

/** What a finished book hands to JournalZ: its chapter titles to write under, never the whole summary. */
export function journalNote(book, lines) {
  return `${book.title}${book.author ? ` by ${book.author}` : ""}\n\n${lines.filter((l) => l.h).map((l) => `- ${l.t}`).join("\n")}\n\nWhat I'm taking from it: `;
}
