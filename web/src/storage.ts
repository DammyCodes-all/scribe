// localStorage persistence (spec §2). Single app key + separate caches/drafts.

export const STATE_KEY = 'scribe.state.v1';
export const SCORE_CACHE_KEY = 'scribe.scoreCache.v1';
export const DRAFT_KEY = 'scribe.draft.v1';
export const REVIEW_STASH_KEY = 'scribe.reviewStash.v1';
/** Drafts older than this are treated as gone (a fresh day = a fresh form). */
export const REVIEW_STASH_TTL_MS = 24 * 60 * 60 * 1000;

export interface ReviewStash {
  savedAt: number;
  draft?: { title: string; courseCode: string; startAt: string; endAt: string; durationMin: number };
  questions?: unknown[];
  fileName?: string;
}

/** Load the review stash unless it is missing, corrupt, untimestamped, or older than TTL. */
export function loadReviewStash(maxAgeMs = REVIEW_STASH_TTL_MS): ReviewStash | null {
  try {
    const raw = localStorage.getItem(REVIEW_STASH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ReviewStash>;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.savedAt !== 'number') return null;
    if (Date.now() - parsed.savedAt > maxAgeMs) return null;
    return parsed as ReviewStash;
  } catch {
    return null;
  }
}

export function timeAgo(ts: number): string {
  const s = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (s < 60) return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.floor(h / 24);
  return `${d} day${d === 1 ? '' : 's'} ago`;
}

export function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveJSON(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full / unavailable — demo must not break */
  }
}

export function removeKey(key: string): void {
  try { localStorage.removeItem(key); } catch { /* ignore */ }
}

export function clearScribeStorage(): void {
  for (const k of [STATE_KEY, SCORE_CACHE_KEY, DRAFT_KEY]) removeKey(k);
}

// Small deterministic string hash (for cache keys + rubric version).
export function hashString(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h.toString(36) + '.' + s.length.toString(36);
}
