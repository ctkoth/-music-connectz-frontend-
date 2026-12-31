import { autoLine } from "../genreAuto.js";

// What Auto-detect sends and what it heard, on screen without opening the menu.
export default function GenreAutoNote({ auto, genre, onPick }) {
  if (!auto.on) return null;
  const line = autoLine(auto.state, genre);
  return (
    <div className="w-full text-[11px] text-white/60" data-tour="genre-detect">
      <p role="status">{line && <span className={auto.state.kind === "set" ? "text-emerald-300" : "text-white/80"}>{line}</span>}</p>
      <p>✨ Genre is on Auto-detect. A short clip goes to Google's AI and isn't kept. <span className="text-emerald-300">Free</span>{" "}
        {onPick && <button type="button" className="re-link" onClick={onPick}>Pick it myself</button>}</p>
    </div>
  );
}
