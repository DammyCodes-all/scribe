import { render, waitFor } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { useEffect } from 'react';
import { ExamStoreProvider, useExams } from './examStore';
import type { Exam } from './examTypes';
const KEY = 'scribe.examSubmissions.v1';

const EXAM: Exam = {
  id: 'exam-dedupe', courseCode: 'TST 101', title: 'Dedupe test', durationMin: 30,
  startAt: new Date(Date.now() - 3600000).toISOString(),
  endAt: new Date(Date.now() + 3600000).toISOString(),
  published: true, active: true, released: false, createdAt: new Date().toISOString(),
  questions: [
    { id: 'q1', type: 'mcq', text: 'Q1?', marks: 1, options: ['A', 'B', 'C', 'D'], correctIndex: 0, section: 'A' },
    { id: 'q2', type: 'theory', text: 'Explain X.', marks: 4, modelAnswer: 'X happens because of Y and Z factors working together.', section: 'B' },
  ],
};

function readStored(): unknown[] {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '[]'); } catch { return []; }
}

function Harness({ answers }: { answers: Record<string, string | number> }) {
  const { submitExam } = useExams();
  useEffect(() => {
    (async () => {
      // same exam + identical answers twice (double-click / timer race)
      await submitExam(EXAM.id, answers);
      await submitExam(EXAM.id, answers);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

describe('submitExam idempotency', () => {
  it('identical answers never create a second script', async () => {
    localStorage.setItem('scribe.exams.v1', JSON.stringify([EXAM]));
    localStorage.removeItem(KEY);
    render(
      <ExamStoreProvider>
        <Harness answers={{ q1: 0, q2: 'X happens because Y and Z work together here.' }} />
      </ExamStoreProvider>
    );
    await waitFor(() => expect(readStored().length).toBeGreaterThanOrEqual(1), { timeout: 30000 });
    await new Promise((r) => setTimeout(r, 1500));
    expect(readStored().length).toBe(1);
    localStorage.removeItem(KEY);
  }, 60000);
});

describe('submitExam honours per-question marks', () => {
  const EXAM2: Exam = {
    ...EXAM,
    id: 'exam-marks',
    questions: [
      { id: 'm1', type: 'mcq', text: 'Q1?', marks: 2, options: ['A', 'B', 'C', 'D'], correctIndex: 1, section: 'A' },
      { id: 't1', type: 'theory', text: 'Explain.', marks: 8, modelAnswer: 'X happens because of Y.', section: 'B' },
    ],
  };

  function Submitter() {
    const { submitExam } = useExams();
    useEffect(() => {
      void submitExam('exam-marks', { m1: 1, t1: 'X happens because of Y here.' });
    }, [submitExam]);
    return null;
  }

  it('awards a 2-mark objective at full value and totals by marks', async () => {
    localStorage.setItem('scribe.exams.v1', JSON.stringify([EXAM2]));
    localStorage.removeItem(KEY);
    render(
      <ExamStoreProvider>
        <Submitter />
      </ExamStoreProvider>
    );
    await waitFor(() => expect(readStored().length).toBeGreaterThanOrEqual(1), { timeout: 30000 });
    const [s] = readStored() as Array<{ objectiveScore: number; objectiveTotal: number; theoryMarks: Record<string, number> }>;
    expect(s.objectiveScore).toBe(2);
    expect(s.objectiveTotal).toBe(2);
    localStorage.removeItem(KEY);
    localStorage.removeItem('scribe.exams.v1');
  }, 60000);
});

function Finder({ onFound }: { onFound: (id: string | null) => void }) {
  const { findByCourseCode } = useExams();
  useEffect(() => {
    onFound(findByCourseCode('DUP 101')?.id ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

describe('findByCourseCode with reused codes', () => {
  it('never returns an expired exam while a live one exists', async () => {
    const old: Exam = {
      ...EXAM, id: 'exam-old', courseCode: 'DUP 101',
      startAt: new Date(Date.now() - 3 * 3600000).toISOString(),
      endAt: new Date(Date.now() - 2 * 3600000).toISOString(), // closed yesterday-ish
      createdAt: new Date(Date.now() - 2 * 3600000).toISOString(),
    };
    const fresh: Exam = {
      ...EXAM, id: 'exam-new', courseCode: 'DUP 101',
      startAt: new Date(Date.now() - 3600000).toISOString(),
      endAt: new Date(Date.now() + 3600000).toISOString(),
      createdAt: new Date().toISOString(),
    };
    localStorage.setItem('scribe.exams.v1', JSON.stringify([old, fresh]));
    let found: string | null | undefined;
    render(
      <ExamStoreProvider>
        <Finder onFound={(id) => { found = id; }} />
      </ExamStoreProvider>
    );
    await waitFor(() => expect(found).toBeDefined(), { timeout: 10000 });
    expect(found).toBe('exam-new');
    localStorage.removeItem('scribe.exams.v1');
  });
});
