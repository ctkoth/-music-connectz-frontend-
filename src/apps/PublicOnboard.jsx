// OnboardZ's own link, /onboard, for somebody with no account: the five steps as pictures, in the order they come, and one button.
// It used to open the sign-in form with "Welcome back". A member gets OnboardZ itself at the same address.
import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import AppIcon from "../components/AppIcon.jsx";
import JoinLink from "../components/JoinLink.jsx";
import { LOGO } from "../logo.js";
import { IconImg } from "../IconImg.jsx";
import { STARTERS, moves } from "../nextMove.js";
import { usePageTitle } from "../pageTitle.js";
import { REF_KEY } from "../referral.js";
import { track } from "../track.js";

// Settings come with the account, so they are not shown to somebody without one.
const FIVE = moves({ progress: {} }).slice(0, STARTERS).filter((m) => m.key !== "settings");

export default function PublicOnboard() {
  const { search } = useLocation();
  usePageTitle("Start here: OnboardZ", "Five quick steps to your Music ConnectZ profile: ZodiacZ, PersonaZ, PersonalitieZ, SkillZ and your first post. Free.");
  // An invite sent with this address credits whoever sent it.
  const ref = new URLSearchParams(search).get("ref");
  if (ref) { try { localStorage.setItem(REF_KEY, ref.slice(0, 40)); } catch { /* blocked storage: joining still works */ } }
  useEffect(() => { track("landing_view"); }, []);
  const tile = "relative block rounded-2xl border-2 border-mcz-cyan/50 p-1 transition active:scale-95 hover:border-mcz-cyan";
  return (
    <div className="mx-auto min-h-screen max-w-xl px-4 py-8 text-center">
      <header className="mb-6 flex items-center justify-between pr-16">
        <Link to="/" aria-label="Music ConnectZ home"><img src={LOGO} alt="" className="h-10 w-10 rounded-xl shadow-neon" /></Link>
        <Link to="/login" className="text-sm text-white/70 hover:text-white">Sign in</Link>
      </header>
      <IconImg icon="onboardz.png" link={false} alt="OnboardZ" className="mx-auto h-28 w-28 rounded-3xl object-cover shadow-neon" />
      <h1 className="mt-4 font-display text-3xl font-extrabold text-white">Start here</h1>
      <p className="mt-1 text-sm text-white/70">Five quick steps. One at a time.</p>
      <ol className="mt-5 flex flex-wrap justify-center gap-3" aria-label="The steps">
        {FIVE.map((m, i) => {
          const inside = <><AppIcon app={m.app} className="h-24 w-24" /><span aria-hidden="true" className="absolute -left-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-mcz-cyan text-sm font-black text-black">{i + 1}</span></>;
          return (
            <li key={m.key}>
              {/* The PersonalitieZ test needs no account, and its letters are kept for the one they make. */}
              <Link to={m.key === "type" ? "/test" : "/register"} aria-label={`${i + 1}. ${m.title}`} title={m.title} className={tile}>{inside}</Link>
            </li>
          );
        })}
      </ol>
      <JoinLink className="neon-btn-primary mx-auto mt-6 w-full max-w-sm !py-4 text-lg">Start free</JoinLink>
    </div>
  );
}
