// SongZ on top of the other trials: the whole-song door, one tap from any single-take one.
import { Link } from "react-router-dom";
import { IconImg } from "../IconImg.jsx";

export default function SongZCta() {
  // The visit's own query (?ref=, ?src=) travels, so whoever sent them keeps the credit.
  return (
    <Link to={`/try/songz${window.location.search}`} data-tour="songz-cta"
          className="neon-btn-primary mb-4 !flex !w-full items-center justify-center gap-2 px-4 py-3 text-sm">
      <IconImg icon="songz.png" alt="" className="h-7 w-7 shrink-0 rounded-full object-cover" />
      Got a finished song? Score it in SongZ <span className="text-emerald-300">Free · no account</span>
    </Link>
  );
}
