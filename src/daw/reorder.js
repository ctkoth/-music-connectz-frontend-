// Moving a row in a list: a drag onto another row, or one step with the ↑ ↓ buttons beside it. Pure, so the rule the
// screen follows is the rule a test checks, and so it can run under node.

/** The list with the item at `from` moved to sit beside the item at `target`: before it, or after it when `after` is set.
 *  The same list comes back when nothing would move, so a caller can tell with `===`. */
export function moveItem(list, from, target, after = false) {
  const n = list.length;
  if (!Number.isInteger(from) || !Number.isInteger(target) || from < 0 || from >= n || target < 0 || target >= n) return list;
  let to = target + (after ? 1 : 0);     // the slot, counted with the item still in its place
  if (from < to) to -= 1;                 // it leaves first, so every slot after it moves up one
  if (to === from) return list;
  const out = [...list];
  const [item] = out.splice(from, 1);
  out.splice(to, 0, item);
  return out;
}

/** One step up (dir -1) or down (dir 1) from `index`. The same list comes back at either end. */
export function stepItem(list, index, dir) {
  return moveItem(list, index, index + dir, dir > 0);
}
