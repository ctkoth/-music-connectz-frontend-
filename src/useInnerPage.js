import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { goTo } from "./tabPaths.js";
import { INNER_PAGES, innerAt, innerPath } from "./innerPages.js";
import { spotlight } from "./goto.js";

/** Which page of `tab` is open, and how to open another. The address says so; beside another app in a split the address is
 *  that app's, so the choice is kept here instead. `first` is what the app's own address shows. */
export function useInnerPage(tab, first) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [local, setLocal] = useState(first);
  const asked = innerAt(tab, pathname);
  const open = (key) => {
    if (asked === null) setLocal(key);
    else if (key === first) goTo(navigate, tab);
    else navigate(innerPath(tab, key));
  };
  return [asked === null ? local : asked || first, open];
}

/** For a page that is a part of the app's one screen: bring it into view when its address opens. */
export function useInnerSpot(tab) {
  const { pathname, key } = useLocation();
  const at = INNER_PAGES[tab]?.find((p) => p.key === innerAt(tab, pathname))?.at;
  useEffect(() => { if (at) spotlight(at); }, [at, key]);
}
