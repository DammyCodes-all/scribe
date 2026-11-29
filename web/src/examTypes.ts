// Exam feature (additive; separate from the CBT-TQS scoring model).

import type { KeywordConcept, RubricPoint, ScorePoint } from './types';

export type ExamQuestionType = 'mcq' | 'theory';

export interface ExamQuestion {
  id: string;
  type: ExamQuestionType;
  text: string;
  marks: number;
  /** Section parsed from the source: 'A' (objective) or 'B' (theory). */
  section?: 'A' | 'B';
  /** Multiple choice: exactly 4 options + correct answer index (0-3). */
  options?: string[];
  correctIndex?: number;
  /** Theory/essay: model answer from the uploaded file (for lecturer reference). */
  modelAnswer?: string;
  /** Advisory-scoring support (auto-derived from the model answer when absent). */
  rubric?: RubricPoint[];
  keywords?: KeywordConcept[];
  theta?: number;
}

export interface Exam {
  id: string;
  courseCode: string;
  title: string;
  durationMin: number;
  /** Exam window start (ISO). Students can only begin at/after this. */
  startAt: string;
  /** Exam window end (ISO). Nobody can start or submit after this. */
  endAt: string;
  /** Published exam; ongoing = published + now between startAt and endAt. */
  published: boolean;
  questions: ExamQuestion[];
  /** Active = students can find + start; inactive = not available. */
  active: boolean;
  /** Released = students can see answers/results; otherwise nothing is shown. */
  released: boolean;
  createdAt: string;
}

export interface TheorySuggestion {
  suggested: number;
  K: number;
  S: number;
  status: 'auto' | 'review' | 'flagged';
  flags: string[];
  source: 'sbert' | 'cache' | 'fallback';
  points: ScorePoint[];
}

export interface ExamSubmission {
  id: string;
  examId: string;
  courseCode: string;
  answers: Record<string, string | number>;
  /** auto-computed objective; hidden until released */
  objectiveScore: number;
  objectiveTotal: number;
  submittedAt: string;
  /** lecturer can record a theory mark per question id (the final say) */
  theoryMarks: Record<string, number>;
  /** advisory machine suggestions per theory question id (SBERT + keyword) */
  suggestions?: Record<string, TheorySuggestion>;
}

export function examPhase(e: Exam, now: Date = new Date()): 'unpublished' | 'not-open' | 'ongoing' | 'closed' {
  if (!e.published) return 'unpublished';
  const s = new Date(e.startAt).getTime();
  const en = new Date(e.endAt).getTime();
  if (!e.startAt || !e.endAt || Number.isNaN(s) || Number.isNaN(en)) return 'not-open';
  const t = now.getTime();
  if (t < s) return 'not-open';
  if (t > en) return 'closed';
  return 'ongoing';
}

export function isOngoing(e: Exam, now: Date = new Date()): boolean {
  return examPhase(e, now) === 'ongoing';
}
