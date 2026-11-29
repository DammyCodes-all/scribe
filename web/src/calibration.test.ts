// Increment-4 calibration (spec §8.1, §9): the 8 seed scripts must land in the
// listed statuses when run through the REAL scoring logic + pre-computed scores.
import { describe, it, expect } from 'vitest';
import { scoreAnswer } from './scoring';
import { THEORY_QUESTIONS } from './seed/questions';
import { SEED_SCRIPTS } from './seed/scripts';
import seedScores from './seed/seed-scores.json';
import type { Script } from './types';

type Seed = Record<string, Record<string, { rubricId: string; bestSentence: string; similarity: number }[]>>;

const EXPECTED: Record<string, string> = {
  'SCR-001': 'auto', 'SCR-002': 'review', 'SCR-003': 'review', 'SCR-004': 'flagged',
  'SCR-005': 'flagged', 'SCR-006': 'review', 'SCR-007': 'review', 'SCR-008': 'auto',
};

function statusFor(scriptId: string): string {
  const s = SEED_SCRIPTS.find((x) => x.id === scriptId)!;
  const statuses = THEORY_QUESTIONS.map((q) => {
    const raw = (seedScores as Seed)[scriptId][q.id] ?? [];
    return scoreAnswer({
      questionId: q.id, scriptId, answer: (s.answers[q.id] as string) ?? '',
      maxMark: q.marks, rubric: q.rubric ?? [], keywords: q.keywords ?? [], theta: q.theta,
      rawSimilarities: raw, source: 'sbert', allScripts: SEED_SCRIPTS as Script[],
    }).status;
  });
  if (statuses.includes('flagged')) return 'flagged';
  if (statuses.includes('review')) return 'review';
  return 'auto';
}

describe('seed calibration (spec §9)', () => {
  for (const id of Object.keys(EXPECTED)) {
    it(`${id} -> ${EXPECTED[id]}`, () => {
      expect(statusFor(id)).toBe(EXPECTED[id]);
    });
  }
  it('seed pre-computed scores are present for all 8 scripts', () => {
    for (const s of SEED_SCRIPTS) {
      for (const q of THEORY_QUESTIONS) {
        expect((seedScores as Seed)[s.id][q.id]?.length).toBeGreaterThan(0);
      }
    }
  });
});
