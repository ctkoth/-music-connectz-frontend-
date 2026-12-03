// The paths Root.jsx serves without importing App.jsx (the trial door). One regex, read by Root.jsx and by the preload in
// vite.config.js, so the page that skips App and the page that is told to preload it can never disagree.
// /try and /try/<coach>, never /try/bodiez (BodieZTrial lives in App).
export const LEAN_PATH = /^\/try(?:\/(?!bodiez(?:\/|$))[^/]+)?\/?$/;
