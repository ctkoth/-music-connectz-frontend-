// The logo an <img> shows. On the main site it is a 160px copy (36 KB): the 512px /logo.png is 296 KB and was the
// biggest thing a phone downloaded before the trial's controls appeared, for a picture drawn at 36-72px. Each
// standalone shell overlays its OWN /logo.png (standalone/<app>/public/), so a shell keeps that file — pointing it at
// the main site's copy would show the Music ConnectZ mark inside SkillZ or BodieZ. /logo.png itself stays at 512px
// for anything that reads it at full size (the structured data in index.html).
export const LOGO = import.meta.env?.VITE_STANDALONE ? "/logo.png?v=2" : "/logo-160.png";
