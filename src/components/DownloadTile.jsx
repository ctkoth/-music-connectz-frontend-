// One download tile, drawn the same for every build, so the Android file sits beside the Windows one as an equal (Corey: the
// .exe downloads logged out, so the .apk must too). The address, label and note come from downloadBuilds.js; the sentence
// about installing is the one the old single tile carried. Free, no account.
import { Download } from "lucide-react";
import { BUILDS } from "../downloadBuilds.js";
import { memberStep } from "../memberStep.js";

const AAB = BUILDS.find((b) => b.key === "android-aab");

/** The Play Store takes a bundle, not an APK: this sits right under the APK so it is found beside it. It does not install on a phone, and says so. */
export function AabLink() {
  if (!AAB) return null;
  return (
    <a href={AAB.href} target="_blank" rel="noreferrer" onClick={() => memberStep("download", AAB.key)} data-testid="download-android-aab"
       className="mt-1 block text-center text-[11px] text-mcz-cyan hover:underline">
      {AAB.emoji} {AAB.label} — for uploading to Google Play, not for installing
    </a>
  );
}

export default function DownloadTile({ build, className = "", info = false, phoneNote = false, aab = false }) {
  if (!build) return null;
  const android = build.key === "android";
  return (
    <>
    <a href={build.href} target="_blank" rel="noreferrer" onClick={() => memberStep("download", build.key)}
       className={`flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.02] p-3 text-sm transition hover:border-mcz-cyan/50 ${className}`}
       data-testid={`download-${build.key}`}>
      <Download size={15} className="shrink-0 text-mcz-cyan" />
      <div>
        <span className="font-semibold text-white">
          {build.emoji} Download for {android ? "Android (.apk)" : "Windows (.exe)"}
        </span>
        <span className="ml-1.5 text-emerald-300">Free</span>
        <p className="mt-0.5 text-[11px] leading-relaxed text-white/60">
          {info && "ℹ️ "}{build.note} {android
            ? `${phoneNote ? "On a computer: download it here, then move the file to your phone. " : ""}You'll need to allow installs from this source.`
            : "Unsigned build — SmartScreen: More info → Run anyway."}
        </p>
      </div>
    </a>
    {android && aab && <AabLink />}
    </>
  );
}
