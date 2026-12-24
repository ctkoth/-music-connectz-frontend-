import { useState } from "react";
import { coverUrl } from "../bookPlayer.js";

/** A book's real cover, or a drawn tile with its title when there is none. */
export default function BookCover({ book, size = "M", className = "" }) {
  const [bad, setBad] = useState(0);            // a large scan is sometimes missing where the medium one is not
  const src = coverUrl(book, bad ? "M" : size);
  const gone = !src || bad >= (size === "M" ? 1 : 2);
  const fail = () => setBad((n) => n + 1);
  return (
    <span className={`relative block aspect-[2/3] overflow-hidden rounded-lg border border-white/15 bg-mcz-panel ${className}`}>
      {!gone
        // Open Library answers a missing cover with a 1x1 picture, not an error.
        ? <img src={src} alt="" loading="lazy" onError={fail}
               onLoad={(e) => { if (e.currentTarget.naturalWidth < 10) fail(); }} className="h-full w-full object-cover" />
        : <span className="flex h-full flex-col justify-end border-4 border-mcz-pink/60 p-2 font-display text-sm font-extrabold leading-tight text-white">{book.title}</span>}
    </span>
  );
}
