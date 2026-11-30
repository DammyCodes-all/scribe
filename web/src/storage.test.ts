import { describe, it, expect } from 'vitest';
import { loadReviewStash, REVIEW_STASH_KEY, saveJSON } from './storage';

describe('review stash expiry', () => {
  it('returns a fresh stash', () => {
    saveJSON(REVIEW_STASH_KEY, { savedAt: Date.now(), draft: { title: 'T' }, questions: [], fileName: 'a.csv' });
    expect(loadReviewStash()?.draft).toEqual({ title: 'T' });
    localStorage.removeItem(REVIEW_STASH_KEY);
  });

  it('drops stashes older than a day', () => {
    saveJSON(REVIEW_STASH_KEY, { savedAt: Date.now() - 25 * 3600 * 1000, draft: { title: 'Old' }, questions: [{ id: 'q' }] });
    expect(loadReviewStash()).toBeNull();
    localStorage.removeItem(REVIEW_STASH_KEY);
  });

  it('drops untimestamped (legacy) stashes', () => {
    saveJSON(REVIEW_STASH_KEY, { draft: { title: 'Legacy' }, questions: [{ id: 'q' }] });
    expect(loadReviewStash()).toBeNull();
    localStorage.removeItem(REVIEW_STASH_KEY);
  });

  it('drops corrupt payloads', () => {
    localStorage.setItem(REVIEW_STASH_KEY, '{not json');
    expect(loadReviewStash()).toBeNull();
    localStorage.removeItem(REVIEW_STASH_KEY);
  });
});
