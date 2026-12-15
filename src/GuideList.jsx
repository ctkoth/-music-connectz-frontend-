// The whole guide directory, grouped by purpose. Used by /guide and by the signup page, so a visitor who is about
// to join sees the same words as the public guide. The words and links live in guideData.js.
import { Link } from "react-router-dom";
import { pathFor } from "./tabPaths.js";
import { GUIDE } from "./guideData.js";

const linkClass = "text-white underline decoration-white/30 underline-offset-2 hover:decoration-white";

function Row({ row }) {
  return (
    <li className="py-3 text-sm text-white/80">
      <div>
        <span aria-hidden="true">{row.icon} </span>
        {row.tab ? (
          <Link to={pathFor(row.tab)} className={`font-semibold ${linkClass}`}>{row.name}</Link>
        ) : (
          <span className="font-semibold text-white">{row.name}</span>
        )}
        {": "}
        {row.does}
        {row.tab && (
          <>
            {" "}
            <Link to={pathFor(row.tab)} className="re-link whitespace-nowrap text-xs">Open →</Link>
          </>
        )}
      </div>
      {row.tabs && (
        <div className="mt-2 flex flex-wrap gap-2">
          {row.tabs.map(([label, key]) => (
            <Link
              key={key}
              to={pathFor(key)}
              className="rounded-full border border-white/15 px-3 py-1 text-xs text-white/85 hover:border-white/40 hover:text-white"
            >
              {label} →
            </Link>
          ))}
        </div>
      )}
    </li>
  );
}

export function GuideList() {
  return (
    <>
      {GUIDE.map((group) => (
        <section key={group.heading} className="mb-8">
          <h2 className="mb-1 border-t border-white/10 pt-4 font-display text-lg font-bold text-white">{group.heading}</h2>
          <ul className="divide-y divide-white/10">
            {group.rows.map((row) => <Row key={row.name} row={row} />)}
          </ul>
        </section>
      ))}
    </>
  );
}
