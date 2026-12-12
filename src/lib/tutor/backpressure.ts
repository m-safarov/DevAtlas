// Cheap per-user process-local backpressure supplements the durable per-user/global
// reservation below; it never substitutes for persistent cost/rate enforcement.
const TUTOR_COOLDOWN_MS = 1800;
const MAX_TRACKED_USERS = 5000;
const active = new Map<string, number>();

/** A request holds its slot until both the request and its brief cooldown have ended. */
export function acquireTutorSlot(userId: string, now = Date.now()) {
  if ((active.get(userId) ?? 0) > now) return null;
  if (active.size >= MAX_TRACKED_USERS) {
    for (const [id, until] of active) if (until <= now) active.delete(id);
    if (active.size >= MAX_TRACKED_USERS) return null;
  }
  active.set(userId, Infinity);
  return () => {
    const until = now + TUTOR_COOLDOWN_MS;
    if (until > Date.now()) active.set(userId, until);
    else active.delete(userId);
  };
}
