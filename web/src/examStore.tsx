// Exam store — localStorage-persisted (no backend). Additive to main app.
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { examPhase } from './examTypes';
import type { Exam, ExamQuestion, ExamSubmission, TheorySuggestion } from './examTypes';
import { ensureTheoryScoring, suggestTheoryMark } from './examScoring';
import { loadJSON, saveJSON } from './storage';

const EXAM_KEY = 'scribe.exams.v1';
const SUB_KEY = 'scribe.examSubmissions.v1';

/**
 * Why an exam cannot be released yet. Empty = ready to release.
 * Release requires every theory answer in every submission to carry a final mark.
 */
export function releaseBlockers(exam: Exam, subs: ExamSubmission[]): string[] {
  if (subs.length === 0) return ['No submissions yet — nothing to release.'];
  let unmarked = 0;
  for (const s of subs) {
    for (const q of exam.questions) {
      if (q.type === 'theory' && s.theoryMarks[q.id] == null) unmarked += 1;
    }
  }
  if (unmarked > 0) return [`${unmarked} theory answer${unmarked === 1 ? '' : 's'} still need${unmarked === 1 ? 's' : ''} a final mark.`];
  return [];
}

function uid(prefix: string): string { return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`; }

export function newQuestion(type: ExamQuestion['type'] = 'mcq'): ExamQuestion {
  return type === 'mcq'
    ? { id: uid('q'), type: 'mcq', text: '', marks: 1, options: ['', '', '', ''], correctIndex: 0 }
    : { id: uid('q'), type: 'theory', text: '', marks: 5 };
}

export interface ExamStore {
  exams: Exam[];
  submissions: ExamSubmission[];
  addExam: (e: Omit<Exam, 'id' | 'createdAt' | 'startAt' | 'endAt' | 'published'> & Partial<Pick<Exam, 'startAt' | 'endAt' | 'published'>>) => Exam;
  updateExam: (id: string, patch: Partial<Exam>) => void;
  deleteExam: (id: string) => void;
  setActive: (id: string, active: boolean) => void;
  setReleased: (id: string, released: boolean) => void;
  addQuestion: (examId: string, q?: ExamQuestion) => void;
  updateQuestion: (examId: string, questionId: string, patch: Partial<ExamQuestion>) => void;
  deleteQuestion: (examId: string, questionId: string) => void;
  findByCourseCode: (code: string) => Exam | undefined;
  submitExam: (examId: string, answers: Record<string, string | number>) => Promise<ExamSubmission | null>;
  deleteSubmission: (submissionId: string) => void;
  rescoreSubmission: (submissionId: string) => Promise<boolean>;
  clearTheoryMark: (submissionId: string, questionId: string) => void;
  markTheory: (submissionId: string, questionId: string, mark: number) => void;
}

const ExamContext = createContext<ExamStore | null>(null);

export function useExams(): ExamStore {
  const ctx = useContext(ExamContext);
  if (!ctx) throw new Error('useExams within ExamStoreProvider');
  return ctx;
}

export function ExamStoreProvider({ children }: { children: ReactNode }) {
  const [exams, setExams] = useState<Exam[]>(() => loadJSON<Exam[]>(EXAM_KEY, []));
  const [submissions, setSubmissions] = useState<ExamSubmission[]>(() => loadJSON<ExamSubmission[]>(SUB_KEY, []));

  useEffect(() => { saveJSON(EXAM_KEY, exams); }, [exams]);
  useEffect(() => { saveJSON(SUB_KEY, submissions); }, [submissions]);

  const addExam = useCallback((e: Omit<Exam, 'id' | 'createdAt' | 'startAt' | 'endAt' | 'published'> & Partial<Pick<Exam, 'startAt' | 'endAt' | 'published'>>): Exam => {
    const exam: Exam = {
      startAt: '', endAt: '', published: false,
      ...e, id: uid('exam'), createdAt: new Date().toISOString(), questions: e.questions ?? [],
    };
    setExams((xs) => [...xs, exam]);
    return exam;
  }, []);

  const updateExam = useCallback((id: string, patch: Partial<Exam>) => {
    setExams((xs) => xs.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  }, []);

  const deleteExam = useCallback((id: string) => {
    setExams((xs) => xs.filter((x) => x.id !== id));
    setSubmissions((ss) => ss.filter((s) => s.examId !== id));
  }, []);
  const setActive = useCallback((id: string, active: boolean) => updateExam(id, { active }), [updateExam]);
  const setReleased = useCallback((id: string, released: boolean) => updateExam(id, { released }), [updateExam]);

  const addQuestion = useCallback((examId: string, q?: ExamQuestion) => {
    setExams((xs) => xs.map((x) => (x.id === examId ? { ...x, questions: [...x.questions, q ?? newQuestion()] } : x)));
  }, []);

  const updateQuestion = useCallback((examId: string, questionId: string, patch: Partial<ExamQuestion>) => {
    const exam = exams.find((x) => x.id === examId);
    const target = exam?.questions.find((q) => q.id === questionId);
    if (!exam || !target) return;
    // Marks/model/text changes invalidate the old rubric + suggestions — re-derive and re-score.
    const rescoring = target.type === 'theory' && ['text', 'modelAnswer', 'marks'].some((k) => k in patch);
    const nextQ: ExamQuestion = rescoring
      ? ensureTheoryScoring({ ...target, ...patch, rubric: undefined, keywords: undefined })
      : { ...target, ...patch };
    setExams((xs) => xs.map((x) =>
      x.id === examId ? { ...x, questions: x.questions.map((q) => (q.id === questionId ? nextQ : q)) } : x));
    if (rescoring) {
      void (async () => {
        const subs = submissions.filter((s) => s.examId === examId && typeof s.answers[questionId] === 'string');
        for (const sub of subs) {
          const r = await suggestTheoryMark(examId, sub.id, nextQ, sub.answers[questionId] as string, submissions.filter((s) => s.examId === examId));
          setSubmissions((prev) => prev.map((x) => {
            if (x.id !== sub.id) return x;
            const suggestions = { ...(x.suggestions ?? {}) };
            if (r) suggestions[questionId] = r; else delete suggestions[questionId];
            return { ...x, suggestions };
          }));
        }
      })();
    }
  }, [exams, submissions]);

  const deleteQuestion = useCallback((examId: string, questionId: string) => {
    setExams((xs) => xs.map((x) => (x.id === examId ? { ...x, questions: x.questions.filter((q) => q.id !== questionId) } : x)));
    setSubmissions((ss) => ss.map((s) => {
      const suggestions = { ...(s.suggestions ?? {}) }; delete suggestions[questionId];
      const theoryMarks = { ...s.theoryMarks }; delete theoryMarks[questionId];
      return { ...s, suggestions, theoryMarks };
    }));
  }, []);

  const findByCourseCode = useCallback((code: string) => {
    const c = code.trim().toLowerCase();
    const matches = exams.filter((x) => (x.courseCode ?? '').trim().toLowerCase() === c);
    if (matches.length === 0) return undefined;
    // Same code reused across days: never return a dead exam while a live one
    // exists. Prefer open/upcoming (newest first), fall back to the newest.
    const byNewest = [...matches].sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
    const now = new Date();
    return byNewest.find((e) => examPhase(e, now) !== 'closed') ?? byNewest[0];
  }, [exams]);

  const submitExam = useCallback(async (examId: string, answers: Record<string, string | number>): Promise<ExamSubmission | null> => {
    const exam = exams.find((x) => x.id === examId);
    if (!exam) return null;
    if (exam.released) return null; // released exams are results-only — no late submits
    // Idempotent: same exam + identical answers never creates a second script
    // (kills double-click / timer-plus-manual races).
    const fingerprint = JSON.stringify(answers);
    const dupe = submissions.find((s) => s.examId === examId && JSON.stringify(s.answers) === fingerprint);
    if (dupe) return dupe;

    const mcqs = exam.questions.filter((q) => q.type === 'mcq');
    const markOf = (q: ExamQuestion) => (typeof q.marks === 'number' && Number.isFinite(q.marks) ? q.marks : 1);
    let correct = 0;
    for (const q of mcqs) if (answers[q.id] === q.correctIndex) correct += markOf(q);
    const objectiveTotal = mcqs.reduce((sum, q) => sum + markOf(q), 0);

    // Ensure every theory question carries scoring support (auto-derived once,
    // persisted to the exam so the lecturer sees the same rubric).
    const ensured = exam.questions.map(ensureTheoryScoring);
    if (JSON.stringify(ensured) !== JSON.stringify(exam.questions)) {
      setExams((xs) => xs.map((x) => (x.id === examId ? { ...x, questions: ensured } : x)));
    }

    // Advisory SBERT scoring per theory answer (service → cache → offline fallback).
    // Lecturer always has the final say — these only *suggest*.
    const siblings = submissions.filter((s) => s.examId === examId);
    // Human-readable script serials (CSC201/2026/001), sequential per exam.
    // Never reused, even after a deletion — the id is part of the audit trail.
    const taken = new Set(submissions.map((s) => s.id));
    const code = exam.courseCode.replace(/\s+/g, '').toUpperCase() || 'GEN';
    const year = new Date().getFullYear();
    let seq = siblings.length + 1;
    let id = `${code}/${year}/${String(seq).padStart(3, '0')}`;
    while (taken.has(id)) { seq += 1; id = `${code}/${year}/${String(seq).padStart(3, '0')}`; }
    const submittedAt = new Date().toISOString();
    const scored = ensured.filter((q) => q.type === 'theory');
    const results = await Promise.all(
      scored.map(async (q) => ({
        qid: q.id,
        r: await suggestTheoryMark(examId, id, q, typeof answers[q.id] === 'string' ? (answers[q.id] as string) : '', siblings),
      }))
    );
    const suggestions: Record<string, TheorySuggestion> = {};
    for (const { qid, r } of results) if (r) suggestions[qid] = r;

    const submission: ExamSubmission = {
      id, examId, courseCode: exam.courseCode, answers,
      objectiveScore: correct, objectiveTotal,
      submittedAt, theoryMarks: {}, suggestions,
    };
    // Re-check under the fresh id: a twin racing us wins, we defer to it.
    let finalSub: ExamSubmission = submission;
    setSubmissions((ss) => {
      const twin = ss.find((s) => s.examId === examId && JSON.stringify(s.answers) === fingerprint);
      if (twin) { finalSub = twin; return ss; }
      return [submission, ...ss];
    });
    return finalSub;
  }, [exams, submissions]);

  const markTheory = useCallback((submissionId: string, questionId: string, mark: number) => {
    setSubmissions((ss) => ss.map((s) => (s.id === submissionId ? { ...s, theoryMarks: { ...s.theoryMarks, [questionId]: mark } } : s)));
  }, []);

  const clearTheoryMark = useCallback((submissionId: string, questionId: string) => {
    setSubmissions((ss) => ss.map((s) => {
      if (s.id !== submissionId) return s;
      const theoryMarks = { ...s.theoryMarks };
      delete theoryMarks[questionId];
      return { ...s, theoryMarks };
    }));
  }, []);

  const deleteSubmission = useCallback((submissionId: string) => {
    setSubmissions((ss) => ss.filter((s) => s.id !== submissionId));
  }, []);

  /**
   * Re-run advisory scoring for one submission against the live service
   * (cache first, then service, then offline fallback). Used to upgrade
   * suggestions that were computed while the service was asleep.
   * Never touches final marks — those stay the lecturer's.
   */
  const rescoreSubmission = useCallback(async (submissionId: string): Promise<boolean> => {
    const st = { exams, submissions };
    const sub = st.submissions.find((s) => s.id === submissionId);
    const exam = st.exams.find((x) => x.id === sub?.examId);
    if (!sub || !exam) return false;
    const ensured = exam.questions.map(ensureTheoryScoring);
    if (JSON.stringify(ensured) !== JSON.stringify(exam.questions)) {
      setExams((xs) => xs.map((x) => (x.id === exam.id ? { ...x, questions: ensured } : x)));
    }
    let usedService = false;
    const results = await Promise.all(
      ensured.filter((q) => q.type === 'theory').map(async (q) => ({
        qid: q.id,
        r: await suggestTheoryMark(exam.id, sub.id, q, typeof sub.answers[q.id] === 'string' ? (sub.answers[q.id] as string) : '', st.submissions.filter((s) => s.examId === exam.id && s.id !== sub.id)),
      }))
    );
    const suggestions: Record<string, TheorySuggestion> = {};
    for (const { qid, r } of results) {
      if (!r) continue;
      if (r.source !== 'fallback') usedService = true;
      suggestions[qid] = r;
    }
    setSubmissions((prev) => prev.map((x) => (x.id === sub.id ? { ...x, suggestions } : x)));
    return usedService;
  }, [exams, submissions]);

  const value: ExamStore = {
    exams, submissions, addExam, updateExam, deleteExam, setActive, setReleased,
    addQuestion, updateQuestion, deleteQuestion, findByCourseCode, submitExam, deleteSubmission, clearTheoryMark, markTheory, rescoreSubmission,
  };
  return <ExamContext.Provider value={value}>{children}</ExamContext.Provider>;
}
