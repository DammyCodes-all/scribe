import { describe, it, expect } from 'vitest';
import { ensureTheoryScoring, suggestTheoryMark } from './examScoring';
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

  it('scores a perfect answer at the full allocated mark', async () => {
    const q = ensureTheoryScoring({ ...base, id: 'q-full', marks: 24 });
    const r = await suggestTheoryMark('e1', 's1', q, base.modelAnswer!, []);
    expect(r?.suggested).toBe(24);
  });

  it('keeps any suggestion within the allocated 0–max scale', async () => {
    const q = ensureTheoryScoring({ ...base, id: 'q-part', marks: 22 });
    const r = await suggestTheoryMark('e1', 's2', q, 'Hardware stuff and some software things.', []);
    expect(r).not.toBeNull();
    expect(r!.suggested).toBeGreaterThanOrEqual(0);
    expect(r!.suggested).toBeLessThanOrEqual(22);
  });

  it('suggests 0 with off-topic flags for an empty answer', async () => {
    const q = ensureTheoryScoring({ ...base, id: 'q-empty', marks: 10 });
    const r = await suggestTheoryMark('e1', 's3', q, '', []);
    expect(r?.suggested).toBe(0);
    expect(r!.flags.length).toBeGreaterThan(0);
  });
});
