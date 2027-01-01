// Where a notification points, as a button: the server writes the target into `item_id` and this only reads it.
//   post:<id>              -> open that post
//   welcome:<step>:<tab>   -> the app the reminder is about
//   lilith:<id>            -> Lilith
//   new:<key>:<tab>        -> the app something new is in
//   calendarz:<id>:<day>   -> CalendarZ on that day
//   board:<thread>:<reply> -> that reply
//   lesson:<booking>       -> My lessons · lessonz:teach -> what you teach
//   order:<id>             -> that MerchZ order · merch:<id> -> my shop
//   job:<id>               -> that OpportunitieZ posting
//   chat:<id>              -> that group chat
//   answers:waiting        -> FunnelZ, who is still waiting for an answer (the owner's)
//   battle|venue|collab|playlist:<id> -> that app
// Anything else has no button (never a made-up one).
export function notifTarget(n) {
  const id = String(n?.item_id || "");
  let m = id.match(/^post:(\d+)$/);
  if (m) return { label: n.text?.startsWith("Your post") ? "Open your post" : "Open the post", href: `/p/${m[1]}` };
  m = id.match(/^welcome:([a-z]+):([a-z0-9_-]+)$/);
  if (m) return { label: ({ persona: "Pick my PersonaZ", score: "Get my score", post: "Make a post", rate: "Rate a post", return: "See what to do", personality: "Add my PersonaliteZ", languages: "Add my languages", nationalities: "Add where I am from", sign: "Set my birthday", religion: "Open it (optional)", politics: "Open it (optional)", preferences: "Open it (optional)", substances: "Open it (optional)", health: "Open HealthZ" })[m[1]] || "Open it", tab: m[2] };
  m = id.match(/^new:[a-z0-9_]+:([a-z0-9]+)$/);
  if (m) return { label: "Take a look", tab: m[1] };
  if (/^funnel:\d+$/.test(id)) return { label: "See where they go", tab: "funnelz" };
  // A new member: say hi / message them. The button opens a compose already addressed to them (the member writes the words).
  m = id.match(/^(member|dm):([A-Za-z0-9_]{3,20})$/);
  if (m) return { label: m[1] === "member" ? `Say hi to @${m[2]}` : `Message @${m[2]}`, say: m[2] };
  // A beat sold or an offer: BeatZ, on that list.
  if (id === "beatz:sales") return { label: "See your sales", tab: "beatz", view: "mine" };
  if (id === "beatz:offers") return { label: "See the offer", tab: "beatz", view: "offers" };
  if (id === "answers:waiting") return { label: "See who's waiting", tab: "funnelz", target: "funnelz-answers" };
  if (/^lesson:\d+$/.test(id)) return { label: "Open the lesson", tab: "lessonz", target: "lessonz-bookings" };
  if (id === "lessonz:teach") return { label: "Open what you teach", tab: "lessonz", target: "lessonz-teach" };
  if (id === "postz:drafts") return { label: "Open your drafts", tab: "postz", target: "postz-drafts" };
  if (id === "breathz:go") return { label: "Breathe", tab: "breathz" };
  if (id === "journalz:write") return { label: "Write today's entry", tab: "journalz" };
  if (/^lilith:\d+$/.test(id)) return { label: "Open Lilith", tab: "lilith" };
  // A calendar event reminder: opens CalendarZ on the day the event falls on.
  m = id.match(/^calendarz:\d+:(\d{4}-\d{2}-\d{2})$/);
  if (m) return { label: "Open that day", tab: "calendarz", day: m[1] };
  // An answer on a board: that thread, at the reply.
  m = id.match(/^board:(\d+):(\d+)$/);
  if (m) return { label: m[1] === m[2] ? "Open the thread" : "Open the reply", tab: "boardz", hand: { thread: Number(m[1]), reply: m[1] === m[2] ? 0 : Number(m[2]) } };
  m = id.match(/^job:(\d+)$/);
  if (m) return { label: "Open it", tab: "opportunitiez", hand: { job: Number(m[1]) } };
  m = id.match(/^order:(\d+)$/);
  if (m) return { label: "Open the order", tab: "merchz", hand: { order: Number(m[1]) } };
  if (/^merch:\d+$/.test(id)) return { label: "Open my shop", tab: "merchz", hand: { view: "mine" } };
  m = id.match(/^chat:(\d+)$/);
  if (m) return { label: "Open the chat", tab: "messagez", hand: { chat: Number(m[1]) } };
  // What a member made in another app: the server writes `<what>:<id>`, and the button opens that app.
  m = id.match(/^(battle|venue|collab|playlist):(\d+)$/);
  if (m) {
    const own = /^Your /.test(n.text || "");
    return { label: ({ battle: own ? "See your battle" : "Open the battle", venue: own ? "See your night" : "See the night",
                       collab: own ? "Open your collab" : "Open the deal", playlist: own ? "Open your playlist" : "Open the playlist" })[m[1]],
             tab: ({ battle: "battlez", venue: "venuez", collab: "collabz", playlist: "playlistz" })[m[1]],
             ...(m[1] === "playlist" ? { hand: { playlist: Number(m[2]) } } : {}) };
  }
  return null;
}
export const KIND_LABEL = { habit_reminder: "Habit Reminder", task_reminder: "Task Reminder", event_reminder: "Event Reminder", lilith_done: "Lilith ticked it", welcome: "Getting started", newpost: "New post", board_reply: "BoardZ", lesson: "LessonZ", opportunity: "OpportunitieZ", order: "MerchZ", ask: "Waiting for an answer", whatsnew: "New" };
