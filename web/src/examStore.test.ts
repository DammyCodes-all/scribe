import { describe, it, expect } from 'vitest';
import { releaseBlockers } from './examStore';
import type { Exam, ExamSubmission } from './examTypes';

const EXAM: Exam = {
  id: 'e1', courseCode: 'TST 101', title: 'T', durationMin: 30,
  startAt: '', endAt: '', published: true, active: true, released: false, createdAt: '',
  questions: [
    { id: 'q1', type: 'mcq', text: 'Q?', marks: 1, options: ['A', 'B', 'C', 'D'], correctIndex: 0 },
    { id: 'q2', type: 'theory', text: 'Explain.', marks: 5, modelAnswer: 'Because reasons.' },
  ],
};

const sub = (marks: Record<string, number>): ExamSubmission => ({
  id: 's1', examId: 'e1', courseCode: 'TST 101', answers: { q1: 0, q2: 'Because reasons here.' },
  objectiveScore: 1, objectiveTotal: 1, submittedAt: new Date().toISOString(), theoryMarks: marks, suggestions: {},
});

describe('releaseBlockers', () => {
  it('blocks release with no submissions', () => {
    expect(releaseBlockers(EXAM, [])).toHaveLength(1);
  });

  it('blocks release while theory answers lack final marks', () => {
    expect(releaseBlockers(EXAM, [sub({})])).toHaveLength(1);
  });

  it('clears release once every theory answer has a final mark', () => {
    expect(releaseBlockers(EXAM, [sub({ q2: 4 })])).toEqual([]);
  });

  it('counts unmarked answers across multiple scripts', () => {
    const b = releaseBlockers(EXAM, [sub({}), sub({ q2: 3 })]);
    expect(b[0]).toMatch(/1 theory answer still needs a final mark/);
  });
});
