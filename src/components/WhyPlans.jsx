// Why plans cost what they do, in one line (Corey, Dec 26, 2026). A reason and never a guilt trip: said where somebody is looking at
// plans, their storage, or a used-up day of AI. One place, so it reads the same in all of them.
const WHY = {
  both: "What a plan pays for: keeping your files and running the AI cost us real money, for every member, every month. A bigger plan covers more of both.",
  storage: "Keeping files costs us money every month they're here, so each plan covers a set amount.",
  ai: "Every take the AI listens to costs us money to run, so each plan covers a set number a day.",
};

export default function WhyPlans({ kind = "both", className = "" }) {
  return <p className={`text-xs text-white/60 ${className}`} data-tour="why-plans">{WHY[kind]}</p>;
}
