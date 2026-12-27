// MembershipZ inside the Google Play app: the plan you have, what each plan holds, and paying with 🍥 you earned. No card, no price
// in money and no link to buy, because Google does not allow this app to sell a plan until Google's own billing is in it.
import { useEffect, useState } from "react";
import { api } from "../api.js";
import { planTitle } from "../myPlan.js";
import LadderTable from "./LadderTable.jsx";
import MyPlan from "./MyPlan.jsx";
import PromptzDoor from "../PromptzDoor.jsx";
import SpinazPlans from "./SpinazPlans.jsx";
import { StatzSampleOffer } from "./StatzSample.jsx";

export default function PlayPlan() {
  const [plan, setPlan] = useState(null);
  const load = () => api("/api/economy/membership/plan/").then(setPlan).catch(() => {});
  useEffect(() => { load(); }, []);
  return (
    <div className="space-y-4">
      <h2 className="font-display text-xl font-extrabold">MembershipZ</h2>
      {plan?.how === "free" && <p className="re-card text-sm text-white/80">You're on {planTitle(plan) || "Free"}. Plans can't be bought in the Android app yet. A plan you already have works here, all of it.</p>}
      {plan && <MyPlan plan={{ ...plan, can_card: false }} onChange={load} />}
      <SpinazPlans onBought={load} />
      <div data-tour="promptz-door"><PromptzDoor /></div>
      <StatzSampleOffer />
      <div className="re-card" data-tour="membershipz-plans"><LadderTable /></div>
    </div>
  );
}
