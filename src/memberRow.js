// Pure words for a member-list row. What each number is, who may see it and what a follow costs are the server's.
// Follow cost: following back and the first few new follows a day are free (FOLLOW_FREE_PER_DAY); after that it costs ⚡.
export const followLabel = (rel) => (!rel ? "Follow" : rel.label === "friends" ? "🤝 Friends" : rel.is_following ? "Following" : rel.follows_me ? "Follow back" : "Follow");
export const followCost = (rel, quote) => {
  if (!rel || rel.is_following || rel.follows_me || !quote) return 0;
  return quote.left > 0 ? 0 : quote.cost || 0;
};
// "Active today" -> a dot colour and the words; "" (hidden or never) -> nothing. Never a time: the server only sends a bucket.
export const activity = (bucket) => {
  if (!bucket) return null;
  const dot = /today/i.test(bucket) ? "bg-emerald-400" : /week/i.test(bucket) ? "bg-mcz-gold" : "bg-white/30";
  return { text: bucket, dot };
};
