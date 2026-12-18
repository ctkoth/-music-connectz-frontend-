// The member's own profile photo, read once and shared: the header bubble asks for it on every page, and
// ProfileZ tells it when the photo changes so the bubble does not keep showing the old one. `null` means
// "no photo uploaded", which the bubble answers with the member's linked sign-in picture and then the
// placeholder, never with somebody else's face.
import { useEffect, useState } from "react";
import { api } from "./api.js";

let current;            // undefined = not loaded, null = no photo
let loading = null;
const subs = new Set();
const emit = () => subs.forEach((f) => f(current));

function load() {
  if (current !== undefined || loading) return;
  loading = api("/api/economy/profile/")
    .then((d) => { current = d?.avatar || null; emit(); })
    .catch(() => { /* stay unloaded: the bubble shows its fallback and a later page tries again */ })
    .finally(() => { loading = null; });
}

export function useMyAvatar() {
  const [url, setUrl] = useState(current);
  useEffect(() => { subs.add(setUrl); load(); return () => subs.delete(setUrl); }, []);
  return url;
}

/** ProfileZ calls this after an upload or a removal. */
export function setMyAvatar(url) { current = url || null; emit(); }

/** Forget everything on sign-out, so the next member never sees the last one's photo. */
export function resetMyAvatar() { current = undefined; loading = null; emit(); }
