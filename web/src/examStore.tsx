// Exam store — localStorage-persisted (no backend). Additive to main app.
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Exam, ExamQuestion, ExamSubmission } from './examTypes';
import { loadJSON, saveJSON } from './storage';

const EXAM_KEY = 'scribe.exams.v1';
const SUB_KEY = 'scribe.examSubmissions.v1';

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
  submitExam: (examId: string, answers: Record<string, string | number>) => ExamSubmission | null;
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

  const deleteExam = useCallback((id: string) => setExams((xs) => xs.filter((x) => x.id !== id)), []);
  const setActive = useCallback((id: string, active: boolean) => updateExam(id, { active }), [updateExam]);
  const setReleased = useCallback((id: string, released: boolean) => updateExam(id, { released }), [updateExam]);

  const addQuestion = useCallback((examId: string, q?: ExamQuestion) => {
    setExams((xs) => xs.map((x) => (x.id === examId ? { ...x, questions: [...x.questions, q ?? newQuestion()] } : x)));
  }, []);

  const updateQuestion = useCallback((examId: string, questionId: string, patch: Partial<ExamQuestion>) => {
    setExams((xs) => xs.map((x) =>
      x.id === examId ? { ...x, questions: x.questions.map((q) => (q.id === questionId ? { ...q, ...patch } : q)) } : x));
  }, []);

  const deleteQuestion = useCallback((examId: string, questionId: string) => {
    setExams((xs) => xs.map((x) => (x.id === examId ? { ...x, questions: x.questions.filter((q) => q.id !== questionId) } : x)));
  }, []);

  const findByCourseCode = useCallback((code: string) => {
    const c = code.trim().toLowerCase();
    return exams.find((x) => (x.courseCode ?? '').trim().toLowerCase() === c);
  }, [exams]);

  const submitExam = useCallback((examId: string, answers: Record<string, string | number>): ExamSubmission | null => {
    const exam = exams.find((x) => x.id === examId);
    if (!exam) return null;
    const mcqs = exam.questions.filter((q) => q.type === 'mcq');
    let correct = 0;
    for (const q of mcqs) if (answers[q.id] === q.correctIndex) correct += 1;
    const submission: ExamSubmission = {
      id: uid('sub'), examId, courseCode: exam.courseCode, answers,
      objectiveScore: correct, objectiveTotal: mcqs.length,
      submittedAt: new Date().toISOString(), theoryMarks: {},
    };
    setSubmissions((ss) => [submission, ...ss]);
    return submission;
  }, [exams]);

  const markTheory = useCallback((submissionId: string, questionId: string, mark: number) => {
    setSubmissions((ss) => ss.map((s) => (s.id === submissionId ? { ...s, theoryMarks: { ...s.theoryMarks, [questionId]: mark } } : s)));
  }, []);

  const value: ExamStore = {
    exams, submissions, addExam, updateExam, deleteExam, setActive, setReleased,
    addQuestion, updateQuestion, deleteQuestion, findByCourseCode, submitExam, markTheory,
  };
  return <ExamContext.Provider value={value}>{children}</ExamContext.Provider>;
}
