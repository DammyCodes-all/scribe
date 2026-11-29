import { describe, it, expect } from 'vitest';
import { ensureTheoryScoring } from './examScoring';
import type { ExamQuestion } from './examTypes';

const base: ExamQuestion = {
  id: 'q1', type: 'theory', text: 'Explain X.',
  marks: 10, modelAnswer: 'First point about hardware. Second point about software. Third point about users.',
};

describe('ensureTheoryScoring', () => {
  it('derives one rubric point per model-answer sentence, marks summing to max', () => {
    const q = ensureTheoryScoring(base);
    expect(q.rubric?.length).toBe(3);
    expect(q.rubric?.reduce((s, r) => s + r.marks, 0)).toBe(10);
  });

  it('derives keyword concepts from the model answer', () => {
    const q = ensureTheoryScoring(base);
    expect((q.keywords?.length ?? 0)).toBeGreaterThan(0);
    expect(q.keywords?.every((k) => k.concept.trim().length >= 3)).toBe(true);
  });

  it('leaves questions without a model answer untouched (manual marking)', () => {
    const q = ensureTheoryScoring({ ...base, modelAnswer: '' });
    expect(q.rubric).toBeUndefined();
    expect(q.keywords).toBeUndefined();
  });

  it('keeps existing rubric + keywords (does not overwrite)', () => {
    const custom = {
      ...base,
      rubric: [{ id: 'q1-r1', text: 'Custom', marks: 10 }],
      keywords: [{ concept: 'custom', synonyms: [] as string[] }],
    };
    expect(ensureTheoryScoring(custom)).toBe(custom);
  });

  it('ignores mcq questions', () => {
    const mcq: ExamQuestion = { id: 'm1', type: 'mcq', text: 'Q?', marks: 1, options: ['A', 'B', 'C', 'D'], correctIndex: 0 };
    expect(ensureTheoryScoring(mcq)).toBe(mcq);
  });

  it('uses theta 0.6 by default', () => {
    expect(ensureTheoryScoring(base).theta).toBe(0.6);
  });
});
