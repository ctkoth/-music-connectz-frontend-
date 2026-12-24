// "Post this read": the coach's read of SOMEBODY ELSE'S track as a PostZ post, so it can be shown to the person it is about.
// The server holds the numbers: the door carries a signed token minted when the read was made, and the post is built from
// that token alone — a request cannot carry a score the coach did not give. This file only builds the request and words
// what came back.

export const readPostUrl = (appKey) => `/api/${appKey}/read/post/`;

/** The preview request: the token goes in the query so the member sees exactly what will be posted before pressing. */
export const readPreviewUrl = (appKey, token) => `${readPostUrl(appKey)}?token=${encodeURIComponent(token)}`;

/** The POST body. `visibility` is only ever public or members; anything else is public, like the take post. */
export function readPostBody(token, visibility, track) {
  const body = { token, visibility: visibility === "restricted" ? "restricted" : "public" };
  if (track?.include) {
    body.include_track = true;
    if (track.mediaUrl) body.media_url = track.mediaUrl;
    if (track.permission) body.permission = true;
  }
  return body;
}

/** Whether the track can be ticked here: the server offers it, and for an attached file we still hold the file. */
export function canIncludeTrack(offer, file) {
  return !!offer?.available && (offer.kind !== "file" || !!file);
}

/** A post_read door is only usable with its token and a coach to post through. */
export const readDoorUsable = (d, appKey) => d?.kind === "post_read" && !!d.token && !!appKey;

/** What the post will say about whose work it is, in the member's own terms before they press. */
export function sourceLine(src) {
  if (!src) return "";
  if (src.kind === "post") return `a post by ${src.author}${src.title ? ` — “${src.title}”` : ""}`;
  if (src.kind === "link") return "a linked video";
  return src.label ? `“${src.label}”` : "a track you uploaded";
}
