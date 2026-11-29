// Scribe store — React state persisted to localStorage (spec §2), reset, audit,
// scoring recomputation, lecturer review, release gating. Single source of truth.

import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
  type ReactNode,
} from 'react';
import type {
  AuditLog, Question, Role, Score, ScoreSource, Script, ScriptStatus,
} from './types';
import { scoreAnswer, type RawSimilarity, DEFAULT_THETA } from './scoring';
import { rawSimilarities, pingScoring } from './scoringClient';
import { SEED_QUESTIONS } from './seed/questions';
import { SEED_SCRIPTS, CANDIDATE_SCRIPT_ID } from './seed/scripts';
import seedScores from './seed/seed-scores.json';
import { STATE_KEY, loadJSON, saveJSON, clearScribeStorage } from './storage';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type RawMap = Record<string, RawSimilarity[]>;
type SourceMap = Record<string, ScoreSource>;

interface Persisted {
  role: Role;
  questions: Question[];
  scripts: Script[];
  scores: Score[];
  audit: AuditLog[];
  released: boolean;
  rawSims: RawMap;
  sources: SourceMap;
}

export interface Store extends Persisted {
  scoringOnline: boolean;
  // role
  setRole: (r: Role) => void;
  logout: () => void;
  // audit
  addAudit: (action: string, target: string, detail: string, role?: string) => void;
  // reset
  resetDemo: () => void;
  // questions
  addQuestion: (q: Question) => void;
  updateQuestion: (id: string, patch: Partial<Question>) => void;
  updateTheta: (id: string, theta: number) => void;
  deleteQuestion: (id: string) => void;
  rescoring: string | null;
  rescoringProgress: { done: number; total: number } | null;
  // candidate
  submitCandidate: (answers: Record<string, string | number>) => Promise<Script>;
  // lecturer
  approve: (scriptId: string, questionId: string, comment?: string) => void;
  override: (scriptId: string, questionId: string, final: number, comment: string) => void;
  // results
  canRelease: boolean;
  reviewRemaining: number;
  releaseResults: () => void;
  // derived helpers
  theoryQuestions: Question[];
  objectiveQuestions: Question[];
  objectiveScore: (script: Script) => number;
  scoresFor: (scriptId: string) => Score[];
  scriptStatus: (scriptId: string) => ScriptStatus;
  totalFor: (scriptId: string) => number;
}

// ---------------------------------------------------------------------------
// Pure helpers
// ---------------------------------------------------------------------------

const key = (scriptId: string, questionId: string) => `${scriptId}::${questionId}`;

function theoryOf(questions: Question[]): Question[] {
  return questions.filter((q) => q.type === 'theory');
}

export function objectiveScore(script: Script, questions: Question[]): number {
  let correct = 0;
  for (const q of questions) {
    if (q.type !== 'mcq') continue;
    if (script.answers[q.id] === q.correctIndex) correct += 1;
  }
  return correct;
}

const THEORY_PER_SCRIPT = 3;

function computeScores(
  questions: Question[],
  scripts: Script[],
  rawSims: RawMap,
  sources: SourceMap,
  prev: Score[],
): Score[] {
  const theory = theoryOf(questions);
  const prevByKey = new Map(prev.map((s) => [key(s.scriptId, s.questionId), s]));
  const out: Score[] = [];
  for (const script of scripts) {
    for (const q of theory) {
      const answer = script.answers[q.id];
      const answerText = typeof answer === 'string' ? answer : '';
      const k = key(script.id, q.id);
      const raw = rawSims[k] ?? [];
      const source = sources[k] ?? 'cache';
      const r = scoreAnswer({
        questionId: q.id,
        scriptId: script.id,
        answer: answerText,
        maxMark: q.marks,
        rubric: q.rubric ?? [],
        keywords: q.keywords ?? [],
        theta: q.theta ?? DEFAULT_THETA,
        rawSimilarities: raw,
        source,
        forceUncertain: source === 'fallback',
        coverageThreshold: source === 'fallback' ? 0.5 : (q.theta ?? DEFAULT_THETA),
        allScripts: scripts,
      });
      const old = prevByKey.get(k);
      out.push({
        scriptId: script.id,
        questionId: q.id,
        K: r.K, S: r.S, suggested: r.suggested,
        final: old?.final,
        flags: r.flags,
        points: r.points,
        source,
        reviewed: old?.reviewed ?? false,
        comment: old?.comment,
      });
    }
  }
  return out;
}

function deriveStatus(scores: Score[]): ScriptStatus {
  const theory = scores;
  if (theory.length === 0) return 'auto';
  if (theory.every((s) => s.reviewed)) return 'reviewed';
  if (theory.some((s) => !s.reviewed && s.flags.some((f) => f.startsWith('Integrity')))) return 'flagged';
  if (theory.some((s) => !s.reviewed && s.flags.length > 0)) return 'review';
  // any flagged at all
  if (theory.some((s) => s.flags.some((f) => f.startsWith('Integrity')))) return 'flagged';
  if (theory.some((s) => s.flags.length > 0)) return 'review';
  return 'auto';
}

function statusOf(scores: Score[], scriptId: string): ScriptStatus {
  return deriveStatus(scores.filter((s) => s.scriptId === scriptId));
}

function totalFor(scores: Score[], scripts: Script[], questions: Question[], scriptId: string): number {
  const script = scripts.find((s) => s.id === scriptId);
  if (!script) return 0;
  const obj = objectiveScore(script, questions);
  const theory = scores
    .filter((s) => s.scriptId === scriptId)
    .reduce((sum, s) => sum + (s.final ?? s.suggested), 0);
  return obj + theory;
}

// ---------------------------------------------------------------------------
// Seed loading + initial state
// ---------------------------------------------------------------------------

type SeedScores = Record<string, Record<string, RawSimilarity[]>>;

function seedRawSims(): { rawSims: RawMap; sources: SourceMap } {
  const seed = seedScores as SeedScores;
  const rawSims: RawMap = {};
  const sources: SourceMap = {};
  for (const scriptId of Object.keys(seed)) {
    for (const qid of Object.keys(seed[scriptId])) {
      const k = key(scriptId, qid);
      rawSims[k] = seed[scriptId][qid];
      sources[k] = 'sbert';
    }
  }
  return { rawSims, sources };
}

function initialState(): Persisted {
  const questions = structuredClone(SEED_QUESTIONS);
  const scripts = structuredClone(SEED_SCRIPTS);
  const { rawSims, sources } = seedRawSims();
  const scores = computeScores(questions, scripts, rawSims, sources, []);
  // sync script statuses
  for (const s of scripts) s.status = statusOf(scores, s.id);
  return {
    role: 'candidate',
    questions, scripts, scores,
    audit: [],
    released: false,
    rawSims, sources,
  };
}

function loadPersisted(): Persisted {
  const p = loadJSON<Persisted | null>(STATE_KEY, null);
  if (p && Array.isArray(p.questions) && Array.isArray(p.scripts)) return p;
  return initialState();
}

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

const StoreContext = createContext<Store | null>(null);

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}

let auditSeq = 0;
function makeAudit(role: string, action: string, target: string, detail: string): AuditLog {
  auditSeq += 1;
  return { id: `A-${Date.now()}-${auditSeq}`, ts: new Date().toISOString(), role, action, target, detail };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Persisted>(() => loadPersisted());
  const [scoringOnline, setScoringOnline] = useState(false);
  const [rescoring, setRescoring] = useState<string | null>(null);
  const [rescoringProgress, setRescoringProgress] = useState<{ done: number; total: number } | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  // persist
  useEffect(() => { saveJSON(STATE_KEY, state); }, [state]);

  // ping scoring service on load (wake sleeping server)
  useEffect(() => { pingScoring().then(setScoringOnline); }, []);

  const addAudit = useCallback((action: string, target: string, detail: string, role?: string) => {
    setState((s) => ({ ...s, audit: [makeAudit(role ?? s.role, action, target, detail), ...s.audit] }));
  }, []);

  const recompute = useCallback((s: Persisted): Persisted => {
    const scores = computeScores(s.questions, s.scripts, s.rawSims, s.sources, s.scores);
    const scripts = s.scripts.map((sc) => ({ ...sc, status: statusOf(scores, sc.id) }));
    return { ...s, scores, scripts };
  }, []);

  const setRole = useCallback((role: Role) => {
    setState((s) => {
      const next = { ...s, role };
      return next;
    });
    // audit login outside setState to avoid nested updates
    setState((s) => ({ ...s, audit: [makeAudit(role, 'login', role, `Entered as ${role}`), ...s.audit] }));
  }, []);

  const logout = useCallback(() => {
    setState((s) => ({ ...s, audit: [makeAudit(s.role, 'logout', s.role, 'Logged out'), ...s.audit] }));
  }, []);

  const resetDemo = useCallback(() => {
    clearScribeStorage();
    const fresh = initialState();
    const withAudit: Persisted = {
      ...fresh,
      audit: [makeAudit(fresh.role, 'demo reset', 'all', 'Restored seed data')],
    };
    setState(withAudit);
  }, []);

  // ---- questions ----
  const addQuestion = useCallback((q: Question) => {
    setState((s) => {
      const questions = [...s.questions, q];
      const next = recompute({ ...s, questions });
      return { ...next, audit: [makeAudit(s.role, 'question edited', q.id, `Added question ${q.id}`), ...s.audit] };
    });
  }, [recompute]);

  const rescoringFor = useCallback(async (questionId: string, questionOverride?: Question) => {
    const s = stateRef.current;
    const q = questionOverride ?? s.questions.find((x) => x.id === questionId);
    if (!q) return;
    const theoryScripts = s.scripts.filter((sc) => typeof sc.answers[questionId] === 'string');
    setRescoring(questionId);
    setRescoringProgress({ done: 0, total: theoryScripts.length });
    const newRaw: RawMap = { ...s.rawSims };
    const newSources: SourceMap = { ...s.sources };
    let done = 0;
    for (const sc of theoryScripts) {
      const answer = (sc.answers[questionId] as string) ?? '';
      const k = key(sc.id, questionId);
      const res = await rawSimilarities(q, answer);
      newRaw[k] = res.raw;
      newSources[k] = res.source;
      done += 1;
      setRescoringProgress({ done, total: theoryScripts.length });
    }
    setState((cur) => {
      const next = recompute({ ...cur, rawSims: newRaw, sources: newSources });
      return next;
    });
    setRescoring(null);
    setRescoringProgress(null);
  }, [recompute]);

  const updateQuestion = useCallback((id: string, patch: Partial<Question>) => {
    setState((s) => {
      const questions = s.questions.map((q) => (q.id === id ? { ...q, ...patch } : q));
      const next = recompute({ ...s, questions });
      return { ...next, audit: [makeAudit(s.role, 'question edited', id, describePatch(patch)), ...s.audit] };
    });
    // keyword/rubric changes re-score that question's scripts via the service
    const keys = Object.keys(patch);
    if (keys.some((k) => k === 'rubric' || k === 'keywords' || k === 'modelAnswer' || k === 'marks')) {
      const base = stateRef.current.questions.find((q) => q.id === id);
      const updated: Question = { ...(base as Question), ...patch, id };
      void rescoringFor(id, updated);
    }
  }, [recompute, rescoringFor]);

  const updateTheta = useCallback((id: string, theta: number) => {
    setState((s) => {
      const questions = s.questions.map((q) => (q.id === id ? { ...q, theta } : q));
      const next = recompute({ ...s, questions });
      return { ...next, audit: [makeAudit(s.role, 'question edited', id, `θ set to ${theta}`), ...s.audit] };
    });
    // θ change re-scores instantly in browser; no extra call
  }, [recompute]);

  const deleteQuestion = useCallback((id: string) => {
    setState((s) => {
      const questions = s.questions.filter((q) => q.id !== id);
      const next = recompute({ ...s, questions });
      return { ...next, audit: [makeAudit(s.role, 'question edited', id, `Deleted question ${id}`), ...s.audit] };
    });
  }, [recompute]);

  // ---- candidate ----
  const submitCandidate = useCallback(async (answers: Record<string, string | number>): Promise<Script> => {
    const s = stateRef.current;
    const id = CANDIDATE_SCRIPT_ID;
    const script: Script = {
      id, examNo: 'LASU/DEMO/001', answers, submittedAt: new Date().toISOString(), status: 'auto', submittedByCandidate: true,
    };
    // replace any previous SCR-009
    const others = s.scripts.filter((sc) => sc.id !== id);
    const scripts = [...others, script];

    const theory = theoryOf(s.questions);
    const rawSims: RawMap = { ...s.rawSims };
    const sources: SourceMap = { ...s.sources };
    const newAudits: AuditLog[] = [];
    for (const q of theory) {
      const answer = typeof answers[q.id] === 'string' ? (answers[q.id] as string) : '';
      const k = key(id, q.id);
      const res = await rawSimilarities(q, answer);
      rawSims[k] = res.raw;
      sources[k] = res.source;
    }

    setState((cur) => {
      const next = recompute({ ...cur, scripts, rawSims, sources });
      const myScores = next.scores.filter((sc) => sc.scriptId === id);
      for (const sc of myScores) {
        newAudits.push(makeAudit('candidate', 'auto-score', `${id}/${sc.questionId}`, `Suggested ${sc.suggested}; source ${sc.source}`));
        if (sc.flags.length > 0) newAudits.push(makeAudit('candidate', 'flag raised', `${id}/${sc.questionId}`, sc.flags.join('; ')));
      }
      const audit = [
        makeAudit('candidate', 'submission', id, `Submitted; objective ${objectiveScore(script, cur.questions)}/5`),
        ...newAudits,
        ...cur.audit,
      ];
      return { ...next, audit };
    });
    return script;
  }, [recompute]);

  // ---- lecturer ----
  const applyReview = useCallback((scriptId: string, questionId: string, final: number, reviewed: boolean, comment: string | undefined, action: string, detail: string) => {
    setState((s) => {
      const scores = s.scores.map((sc) =>
        sc.scriptId === scriptId && sc.questionId === questionId
          ? { ...sc, reviewed, final, comment }
          : sc);
      const scripts = s.scripts.map((sc) => ({ ...sc, status: statusOf(scores, sc.id) }));
      return {
        ...s, scores, scripts,
        audit: [makeAudit(s.role, action, `${scriptId}/${questionId}`, detail), ...s.audit],
      };
    });
  }, []);

  const approve = useCallback((scriptId: string, questionId: string, comment?: string) => {
    const sc = stateRef.current.scores.find((x) => x.scriptId === scriptId && x.questionId === questionId);
    const final = sc?.suggested ?? 0;
    applyReview(scriptId, questionId, final, true, comment, 'approve', `Approved suggested mark ${final}${comment ? `; ${comment}` : ''}`);
  }, [applyReview]);

  const override = useCallback((scriptId: string, questionId: string, final: number, comment: string) => {
    applyReview(scriptId, questionId, final, true, comment, 'override', `Override to ${final}; ${comment}`);
  }, [applyReview]);

  // ---- results ----
  const reviewRemaining = useMemo(() => {
    return state.scores.filter(
      (sc) => (sc.flags.length > 0) && !sc.reviewed,
    ).length;
  }, [state.scores]);

  const canRelease = reviewRemaining === 0;

  const releaseResults = useCallback(() => {
    setState((s) => {
      if (!canReleaseFor(s.scores)) return s;
      return { ...s, released: true, audit: [makeAudit(s.role, 'results released', 'all', 'Results released; table locked'), ...s.audit] };
    });
  }, []);

  // ---- derived ----
  const theoryQuestions = useMemo(() => theoryOf(state.questions), [state.questions]);
  const objectiveQuestions = useMemo(() => state.questions.filter((q) => q.type === 'mcq'), [state.questions]);

  const value: Store = {
    ...state,
    scoringOnline, rescoring, rescoringProgress,
    setRole, logout, addAudit, resetDemo,
    addQuestion, updateQuestion, updateTheta, deleteQuestion,
    submitCandidate, approve, override,
    canRelease, reviewRemaining, releaseResults,
    theoryQuestions, objectiveQuestions,
    objectiveScore: (script: Script) => objectiveScore(script, state.questions),
    scoresFor: (scriptId: string) => state.scores.filter((sc) => sc.scriptId === scriptId),
    scriptStatus: (scriptId: string) => statusOf(state.scores, scriptId),
    totalFor: (scriptId: string) => totalFor(state.scores, state.scripts, state.questions, scriptId),
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

function canReleaseFor(scores: Score[]): boolean {
  return scores.filter((sc) => sc.flags.length > 0 && !sc.reviewed).length === 0;
}

function describePatch(patch: Partial<Question>): string {
  const keys = Object.keys(patch);
  return `Edited ${keys.join(', ')}`;
}

export { THEORY_PER_SCRIPT };
