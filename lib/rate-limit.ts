const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 30;

const store = new Map<string, { count: number; expiresAt: number }>();

export function rateLimit(key: string) {
  const now = Date.now();
  const entry = store.get(key);

  if (!entry || entry.expiresAt < now) {
    store.set(key, { count: 1, expiresAt: now + WINDOW_MS });
    return { allowed: true, remaining: MAX_REQUESTS_PER_WINDOW - 1 };
  }

  if (entry.count >= MAX_REQUESTS_PER_WINDOW) {
    return { allowed: false, remaining: 0 };
  }

  entry.count += 1;
  store.set(key, entry);
  return { allowed: true, remaining: MAX_REQUESTS_PER_WINDOW - entry.count };
}
