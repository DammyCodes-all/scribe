// Mock in-memory data model (spec §7).

export type QuestionType = 'mcq' | 'theory';

export type Role = 'candidate' | 'lecturer' | 'administrator';

export interface RubricPoint {
  id: string;
  text: string;
  marks: number;
}

export interface KeywordConcept {
  concept: string;
  synonyms: string[];
}

export interface Question {
  id: string;
  course: string;
  type: QuestionType;
  text: string;
  marks: number;
  options?: string[];
  correctIndex?: number;
  modelAnswer?: string;
  rubric?: RubricPoint[];
  keywords?: KeywordConcept[];
  /** Similarity threshold, default 0.6 (spec §6.9). */
  theta?: number;
}

export type ScriptStatus = 'auto' | 'review' | 'flagged' | 'reviewed';

export interface Script {
  id: string;
  examNo?: string;
  answers: { [questionId: string]: string | number };
  submittedAt: string;
  status: ScriptStatus;
  /** True for a live evaluation submitted by a candidate (not seed scripts). */
  submittedByCandidate?: boolean;
}

export type ScoreSource = 'sbert' | 'cache' | 'fallback';

export interface ScorePoint {
  rubricId: string;
  bestSentence: string;
  similarity: number;
  covered: boolean;
  uncertain: boolean;
}

export interface Score {
  scriptId: string;
  questionId: string;
  K: number;
  S: number;
  suggested: number;
  final?: number;
  flags: string[];
  points: ScorePoint[];
  source: ScoreSource;
  reviewed: boolean;
  comment?: string;
}

export type AuditAction =
  | 'login'
  | 'exam start'
  | 'autosave recovery'
  | 'submission'
  | 'auto-score'
  | 'flag raised'
  | 'approve'
  | 'override'
  | 'results released'
  | 'question edited'
  | 'demo reset';

export interface AuditLog {
  id: string;
  ts: string;
  role: string;
  action: AuditAction | string;
  target: string;
  detail: string;
}
