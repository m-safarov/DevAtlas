/** Existing device-only progress stays with the guest and is never imported on sign-in. */
export function activityStorageKey(name: string, userId: string | null) {
  return userId ? `${name}:account:${userId}` : name;
}

export function readActivity(key: string) {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function readActivityJson(key: string): unknown {
  const value = readActivity(key);
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

export function saveActivity(key: string, value: unknown, limit = Infinity) {
  try {
    const json = JSON.stringify(value);
    if (json && json.length < limit) {
      window.localStorage.setItem(key, json);
    }
  } catch {
    // The activity remains usable in memory when this browser blocks storage.
  }
}
