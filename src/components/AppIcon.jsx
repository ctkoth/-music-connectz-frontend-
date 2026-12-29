import { IconImg } from "../IconImg.jsx";
import { EMOJI, iconFor } from "../appIcons.js";

// An app's own art at a given size, its emoji if the art will not load. Decorative: the name is always written beside it.
export default function AppIcon({ app, className = "h-10 w-10" }) {
  return <IconImg icon={iconFor(app)} link={false} className={`${className} shrink-0 rounded-xl object-cover`}
    fallback={<span aria-hidden="true" className={`${className} flex shrink-0 items-center justify-center text-2xl`}>{EMOJI[app] || "🎵"}</span>} />;
}
