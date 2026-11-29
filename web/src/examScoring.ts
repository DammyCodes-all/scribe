// Advisory theory scoring for the exam-builder flow (mirrors the CBT-TQS engine).
//
// Builder questions carry no rubric — only a model answer. On submit we derive
// a rubric (model-answer sentences share the marks) + keywords (most frequent
// content words) and run the real pipeline: keyword K + Sentence-BERT semantic
// S (service → cache → offline fallback), suggested mark, confidence flags,
// TF-IDF integrity across the exam's submissions. Results are ADVISORY ONLY:
// the lecturer approves or overrides in Exams, exactly like the main flow.

import {
  splitSentences, preprocess, scoreAnswer, DEFAULT_THETA,
} from './scoring';
import { rawSimilarities } from './scoringClient';
import type { ExamQuestion, ExamSubmission, TheorySuggestion } from './examTypes';
import type { Question, Script } from './types';

const MAX_KEYWORDS = 8;

/** Derive scoring support from the model answer. No model answer → untouched (manual marking). */
export function ensureTheoryScoring(q: ExamQuestion): ExamQuestion {
  if (q.type !== 'theory') return q;
  if (q.rubric?.length && q.keywords?.length) return q;
  const model = (q.modelAnswer ?? '').trim();
  if (!model) return q;

  const sentences = splitSentences(model).map((s) => s.trim()).filter((s) => s.length > 0);
  const points = sentences.length > 0 ? sentences : [model];
  const n = points.length;
  const base = Math.floor(q.marks / n);
  const rem = q.marks % n;
  const rubric = points.map((text, i) => ({ id: `${q.id}-r${i + 1}`, text, marks: base + (i < rem ? 1 : 0) }));

  const freq = new Map<string, number>();
  for (const t of preprocess(model)) {
    if (t.length < 3) continue;
    freq.set(t, (freq.get(t) ?? 0) + 1);
  }
  const keywords = [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_KEYWORDS)
    .map(([concept]) => ({ concept, synonyms: [] as string[] }));

  return { ...q, rubric, keywords, theta: q.theta ?? DEFAULT_THETA };
}

/** Score one theory answer through the real pipeline. Null when unscorable (manual marking). */
export async function suggestTheoryMark(
  examId: string,
  submissionId: string,
  q: ExamQuestion,
  answer: string,
  siblings: ExamSubmission[],
): Promise<TheorySuggestion | null> {
  const scored = ensureTheoryScoring(q);
  if (!scored.rubric?.length) return null;
  const theta = scored.theta ?? DEFAULT_THETA;

  const pseudo: Question = {
    id: q.id,
    course: '',
    type: 'theory',
    text: q.text,
    marks: q.marks,
    modelAnswer: q.modelAnswer,
    rubric: scored.rubric,
    keywords: scored.keywords ?? [],
    theta,
  };
  const res = await rawSimilarities(pseudo, answer);
  const scripts: Script[] = [
    ...siblings.filter((s) => s.examId === examId).map((s) => ({ id: s.id, answers: s.answers, submittedAt: s.submittedAt, status: 'review' as const })),
    { id: submissionId, answers: { [q.id]: answer }, submittedAt: new Date().toISOString(), status: 'review' as const },
  ];
  const r = scoreAnswer({
    questionId: q.id,
    scriptId: submissionId,
    answer,
    maxMark: q.marks,
    rubric: scored.rubric,
    keywords: scored.keywords ?? [],
    theta,
    rawSimilarities: res.raw,
    source: res.source,
    forceUncertain: res.forceUncertain,
    coverageThreshold: res.coverageThreshold,
    allScripts: scripts,
  });
  return {
    suggested: r.suggested,
    K: r.K,
    S: r.S,
    status: r.status,
    flags: r.flags,
    source: r.source,
    points: r.points,
  };
}
