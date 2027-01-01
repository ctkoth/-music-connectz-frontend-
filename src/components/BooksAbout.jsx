import { openBooks } from "../openBooks.js";
import { playHas } from "../playApp.js";
import { BOOKS } from "../profileSpots.js";

// The way from a part of ProfileZ or HealthZ to the books about it. Opening a shelf is free; a summary says its price in BookZ.
export default function BooksAbout({ about, className = "mt-2" }) {
  if (!playHas("bookz")) return null;
  return (
    <div className={`flex flex-wrap gap-2 ${className}`} data-books-about={about}>
      {(BOOKS[about] || []).map(([label, to]) => (
        <button key={label} type="button" className="re-btn !w-auto px-3 !text-xs" onClick={() => openBooks(to)}>
          📚 {label} →
        </button>
      ))}
    </div>
  );
}
