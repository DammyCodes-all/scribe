// localStorage persistence (spec §2). Single app key + separate caches/drafts.

export const STATE_KEY = 'scribe.state.v1';
export const SCORE_CACHE_KEY = 'scribe.scoreCache.v1';
export const DRAFT_KEY = 'scribe.draft.v1';
export const REVIEW_STASH_KEY = 'scribe.reviewStash.v1';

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
