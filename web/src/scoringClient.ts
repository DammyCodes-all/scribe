// Client scoring bridge (spec §8.1):
//   cache first → hosted scoring service → offline fallback.
// Cache key: hash of (question id, rubric version, answer text).
// Raw similarities only come from the service; θ/S/suggested/flags are client-side.

import type { Question } from './types';
import {
  offlineSimilarities, DEFAULT_THETA, FALLBACK_OVERLAP, correctTyposInText,
  type RawSimilarity,
} from './scoring';
import { loadJSON, saveJSON, SCORE_CACHE_KEY, hashString } from './storage';

export const SCORING_URL =
  (import.meta.env.VITE_SCORING_URL as string | undefined)?.replace(/\/$/, '') ||
  'http://127.0.0.1:8000';

const TIMEOUT_MS = 20_000;

export type ScoreSource = 'sbert' | 'cache' | 'fallback';

interface CachedEntry { raw: RawSimilarity[]; }

type CacheShape = Record<string, CachedEntry>;

function cache(): CacheShape { return loadJSON<CacheShape>(SCORE_CACHE_KEY, {}); }
function writeCache(c: CacheShape): void { saveJSON(SCORE_CACHE_KEY, c); }

/** Rubric version hash; θ excluded (θ re-scores client-side). */
export function rubricVersion(q: Question): string {
  const payload = JSON.stringify({
    rubric: q.rubric ?? [],
    keywords: q.keywords ?? [],
    modelAnswer: q.modelAnswer ?? '',
    marks: q.marks,
  });
  return hashString(payload);
}

export function cacheKey(q: Question, answer: string): string {
  return `${q.id}::${rubricVersion(q)}::${hashString(answer)}`;
}

export interface RawResult {
  raw: RawSimilarity[];
  source: ScoreSource;
  forceUncertain: boolean;
  coverageThreshold: number;
}

/** Cache first, then scoring service (20s timeout), then offline fallback. */
export async function rawSimilarities(q: Question, answer: string): Promise<RawResult> {
  const rubric = q.rubric ?? [];
  const theta = q.theta ?? DEFAULT_THETA;
  if (rubric.length === 0) return { raw: [], source: 'cache', forceUncertain: false, coverageThreshold: theta };

  const key = cacheKey(q, answer);
  const cached = cache()[key];
  if (cached) return { raw: cached.raw, source: 'cache', forceUncertain: false, coverageThreshold: theta };

  try {
    const raw = await callService(q, correctTyposInText(answer));
    const c = cache(); c[key] = { raw }; writeCache(c);
    return { raw, source: 'sbert', forceUncertain: false, coverageThreshold: theta };
  } catch {
    // Offline fallback: stop-word word overlap, covered ≥ 0.5, always uncertain → review.
    const raw = offlineSimilarities(rubric, answer);
    return { raw, source: 'fallback', forceUncertain: true, coverageThreshold: FALLBACK_OVERLAP };
  }
}

async function callService(q: Question, answer: string): Promise<RawSimilarity[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${SCORING_URL}/score`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        questionId: q.id,
        rubricVersion: rubricVersion(q),
        rubric: q.rubric ?? [],
        answer,
      }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`scoring service ${res.status}`);
    const data = await res.json();
    // Accept either {points:[...]} or a bare array.
    const points = Array.isArray(data) ? data : data.points ?? data.similarities ?? [];
    return points.map((p: { rubricId?: string; rubric_id?: string; bestSentence?: string; best_sentence?: string; similarity: number }) => ({
      rubricId: p.rubricId ?? p.rubric_id ?? '',
      bestSentence: p.bestSentence ?? p.best_sentence ?? '',
      similarity: Number(p.similarity) || 0,
    }));
  } finally {
    clearTimeout(timer);
  }
}

/** Ping scoring service on load to wake a sleeping server. */
export async function pingScoring(): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5_000);
    const res = await fetch(`${SCORING_URL}/health`, { signal: controller.signal });
    clearTimeout(timer);
    return res.ok;
  } catch {
    return false;
  }
}
