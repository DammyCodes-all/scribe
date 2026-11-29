// ============================================================================
// Scribe scoring engine — single pure module (spec §8).
//
// No side effects, no I/O. Semantic similarities come in already computed
// (by the hosted scoring service or by the offline fallback); everything else
// — pre-processing, keyword K, rubric S, suggested mark, integrity, confidence
// — is computed here in the browser so θ changes re-score instantly.
// ============================================================================

import type { KeywordConcept, RubricPoint, ScorePoint, Script } from './types';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

export const DEFAULT_THETA = 0.6;
export const KEYWORD_WEIGHT = 0.3;
export const SEMANTIC_WEIGHT = 0.7;
export const UNCERTAIN_BAND = 0.1; // ±0.10 around θ
export const KS_DISAGREEMENT = 0.4; // |K − S| > 0.40
export const MIN_ANSWER_WORDS = 10;
export const SIMILARITY_FLAG = 0.8; // TF-IDF cosine ≥ 0.80
export const FALLBACK_OVERLAP = 0.5; // offline word overlap ≥ 0.5
export const ROUND_TO = 0.5;

export const NEGATION_WORDS = new Set([
  'not', 'never', 'no', 'cannot', "can't", 'cant', 'without', 'none', 'neither', 'nor',
  "don't", 'dont', "doesn't", 'doesnt', "isn't", 'isnt', "aren't", 'arent', "won't", 'wont',
  'unable', 'lacks', 'lacking', 'lack',
]);

// Stop words removed before matching (spec §8.1).
export const STOPWORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'been', 'being', 'but', 'by', 'can', 'could',
  'did', 'do', 'does', 'doing', 'for', 'from', 'had', 'has', 'have', 'having', 'he', 'her',
  'here', 'hers', 'him', 'his', 'how', 'i', 'if', 'in', 'into', 'is', 'it', 'its', 'itself',
  'just', 'me', 'my', 'of', 'on', 'or', 'our', 'ours', 's', 'she', 'should', 'so', 'some',
  'such', 't', 'than', 'that', 'the', 'their', 'theirs', 'them', 'then', 'there', 'these',
  'they', 'this', 'those', 'to', 'too', 'under', 'until', 'up', 'was', 'we', 'were', 'what',
  'when', 'where', 'which', 'while', 'who', 'whom', 'why', 'will', 'with', 'you', 'your',
  'yours', 'about', 'also', 'am', 'any', 'because', 'both', 'each', 'few', 'more', 'most',
  'other', 'own', 'same', 'very', 'not', 'no',
]);

// Small dictionary of common typos (spec §8.1 "simple spelling normalisation").
export const TYPO_DICTIONARY: Record<string, string> = {
  teh: 'the', taht: 'that', adn: 'and', recieve: 'receive', recieved: 'received',
  seperate: 'separate', seperated: 'separated', definately: 'definitely', occured: 'occurred',
  occurence: 'occurrence', untill: 'until', wich: 'which', thier: 'their', becuase: 'because',
  becasue: 'because', langauge: 'language', langugage: 'language', progam: 'program',
  programe: 'program', complier: 'compiler', interpretor: 'interpreter', interpeter: 'interpreter',
  databse: 'database', databas: 'database', redundacy: 'redundancy', redundent: 'redundant',
  normalisaiton: 'normalisation', normalizaiton: 'normalization', integrety: 'integrity',
  integrit: 'integrity', anomoly: 'anomaly', anomolies: 'anomalies', memmory: 'memory',
  hardwar: 'hardware', operatng: 'operating', enviroment: 'environment', schduler: 'scheduler',
  schedual: 'schedule', resouce: 'resource', resorces: 'resources', execut: 'execute',
  excecute: 'execute', tranlsate: 'translate', tranlsates: 'translates', tranlsated: 'translated', transalte: 'translate', convertion: 'conversion',
  whith: 'with', adress: 'address', sucess: 'success', alot: 'a lot',
};

// ---------------------------------------------------------------------------
// Pre-processing (spec §8 step 1)
// ---------------------------------------------------------------------------

export function tokenize(text: string): string[] {
  return (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9'\s-]/g, ' ')
    .replace(/-/g, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^'+|'+$/g, ''))
    .filter((t) => t.length > 0);
}

export function correctTypo(word: string): string {
  return TYPO_DICTIONARY[word] ?? word;
}

/** Correct known typos in a full string, preserving original casing & punctuation. */
export function correctTyposInText(text: string): string {
  return (text || '').replace(/[a-zA-Z']+/g, (w) => {
    const lower = w.toLowerCase();
    const fixed = TYPO_DICTIONARY[lower];
    if (!fixed) return w;
    if (w[0] === w[0].toUpperCase()) return fixed[0].toUpperCase() + fixed.slice(1);
    return fixed;
  });
}

/** Light stemming: strip common suffixes (-s, -es, -ing, -ed, -e) + collapse doubles. */
export function stem(word: string): string {
  let s = correctTypo(word.toLowerCase());
  if (s.includes(' ')) return s; // multi-word typo target; caller re-tokenises
  if (s.length <= 3) return s;
  if (s.endsWith('ing') && s.length > 5) s = s.slice(0, -3);
  else if (s.endsWith('ed') && s.length > 4) s = s.slice(0, -2);
  else if (s.endsWith('es') && s.length > 4) s = s.slice(0, -2);
  else if (s.endsWith('s') && !s.endsWith('ss') && s.length > 3) s = s.slice(0, -1);
  if (s.length > 3 && s.endsWith('e')) s = s.slice(0, -1);
  if (s.length > 3 && s[s.length - 1] === s[s.length - 2]) s = s.slice(0, -1);
  return s;
}

export function stemTokens(tokens: string[]): string[] {
  const out: string[] = [];
  for (const t of tokens) {
    const corrected = correctTypo(t);
    for (const piece of corrected.split(/\s+/)) if (piece) out.push(stem(piece));
  }
  return out;
}

/** Lower-case, strip punctuation, tokenise, remove stop words, stem, fix typos. */
export function preprocess(text: string): string[] {
  return stemTokens(tokenize(text)).filter((t) => !STOPWORDS.has(t));
}

/** Raw word count (not stop-word filtered) for "under 10 words" checks. */
export function wordCount(text: string): number {
  return tokenize(text).length;
}

// ---------------------------------------------------------------------------
// Sentence splitting (spec §8.1)
// ---------------------------------------------------------------------------

export function splitSentences(text: string): string[] {
  const cleaned = (text || '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const parts = cleaned.match(/[^.!?\n]+[.!?]*|\n+/g) ?? [cleaned];
  return parts.map((s) => s.trim()).filter((s) => s.length > 0);
}

// ---------------------------------------------------------------------------
// Keyword score K (spec §8 step 2)
// ---------------------------------------------------------------------------

export interface KeywordResult {
  K: number;
  found: string[];
  missing: string[];
}

function termPresent(term: string, hay: Set<string>): boolean {
  const stems = preprocess(term);
  return stems.length > 0 && stems.every((s) => hay.has(s));
}

export function keywordScore(answer: string, keywords: KeywordConcept[] = []): KeywordResult {
  const hay = new Set(preprocess(answer));
  const found: string[] = [];
  const missing: string[] = [];
  for (const kw of keywords) {
    const terms = [kw.concept, ...(kw.synonyms ?? [])];
    if (terms.some((t) => termPresent(t, hay))) found.push(kw.concept);
    else missing.push(kw.concept);
  }
  const required = keywords.length;
  const K = required === 0 ? 1 : found.length / required;
  return { K, found, missing };
}

// ---------------------------------------------------------------------------
// Semantic score S (spec §8 step 3)
// ---------------------------------------------------------------------------

export interface RawSimilarity {
  rubricId: string;
  bestSentence: string;
  similarity: number;
}

export function roundMark(x: number, to = ROUND_TO): number {
  return Math.round(x / to) * to;
}

export interface SemanticResult {
  S: number;
  points: ScorePoint[];
}

/**
 * Turn raw per-point similarities into covered flags + S, applying a coverage
 * threshold. `uncertain` = within ±UNCERTAIN_BAND of the threshold, or forced.
 */
export function semanticScore(
  rubric: RubricPoint[],
  raw: RawSimilarity[],
  maxMark: number,
  theta: number = DEFAULT_THETA,
  forceUncertain = false,
  coverageThreshold: number = theta,
): SemanticResult {
  const byId = new Map(raw.map((r) => [r.rubricId, r]));
  let coveredMarks = 0;
  const points: ScorePoint[] = rubric.map((rp) => {
    const r = byId.get(rp.id) ?? { rubricId: rp.id, bestSentence: '', similarity: 0 };
    const similarity = clamp01(r.similarity);
    const covered = similarity >= coverageThreshold;
    const uncertain =
      forceUncertain || Math.abs(similarity - coverageThreshold) <= UNCERTAIN_BAND || !Number.isFinite(similarity);
    if (covered) coveredMarks += rp.marks;
    return { rubricId: rp.id, bestSentence: r.bestSentence ?? '', similarity, covered, uncertain };
  });
  const S = maxMark === 0 ? 0 : coveredMarks / maxMark;
  return { S, points };
}

// ---------------------------------------------------------------------------
// Suggested mark (spec §8 step 4)
// ---------------------------------------------------------------------------

export function suggestedMark(maxMark: number, K: number, S: number, to = ROUND_TO): number {
  return roundMark(maxMark * (KEYWORD_WEIGHT * K + SEMANTIC_WEIGHT * S), to);
}

// ---------------------------------------------------------------------------
// Offline fallback semantic matching (spec §8.1)
// stop-word-stripped word overlap vs each rubric point; covered ≥ 0.5; every
// point marked uncertain so the answer always goes to review.
// ---------------------------------------------------------------------------

export function offlineSimilarities(rubric: RubricPoint[], answer: string): RawSimilarity[] {
  const sentences = splitSentences(answer);
  const sentStems = sentences.map((s) => new Set(preprocess(s)));
  return rubric.map((rp) => {
    const pointStems = preprocess(rp.text);
    let best = { score: 0, sentence: '' };
    sentStems.forEach((set, i) => {
      const overlap = pointStems.length === 0
        ? 0
        : pointStems.filter((w) => set.has(w)).length / pointStems.length;
      if (overlap > best.score) best = { score: overlap, sentence: sentences[i] };
    });
    return { rubricId: rp.id, bestSentence: best.sentence, similarity: best.score };
  });
}

// ---------------------------------------------------------------------------
// Integrity check: TF-IDF cosine vs other scripts for the same question (§8.5)
// ---------------------------------------------------------------------------

function tfidfVector(tokens: string[], idf: Map<string, number>): Map<string, number> {
  const tf = new Map<string, number>();
  for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
  const vec = new Map<string, number>();
  for (const [t, count] of tf) vec.set(t, count * (idf.get(t) ?? 0));
  return vec;
}

function cosine(a: Map<string, number>, b: Map<string, number>): number {
  let dot = 0; let na = 0; let nb = 0;
  for (const [, v] of a) na += v * v;
  for (const [, v] of b) nb += v * v;
  for (const [k, v] of a) if (b.has(k)) dot += v * (b.get(k) ?? 0);
  if (na === 0 || nb === 0) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

export interface IntegrityResult {
  flagged: boolean;
  bestMatch: { scriptId: string; similarity: number } | null;
}

/** Highest TF-IDF cosine against every other script for the same question. */
export function integrityCheck(
  questionId: string,
  scriptId: string,
  answer: string,
  allScripts: Script[],
): IntegrityResult {
  const docs: { id: string; tokens: string[] }[] = [];
  const self = preprocess(answer);
  for (const s of allScripts) {
    if (s.id === scriptId) continue;
    const a = s.answers[questionId];
    if (typeof a !== 'string' || a.trim() === '') continue;
    docs.push({ id: s.id, tokens: preprocess(a) });
  }
  if (docs.length === 0 || self.length === 0) return { flagged: false, bestMatch: null };

  const N = docs.length + 1;
  const df = new Map<string, number>();
  const bump = (tokens: string[]) => { for (const t of new Set(tokens)) df.set(t, (df.get(t) ?? 0) + 1); };
  bump(self); docs.forEach((d) => bump(d.tokens));
  const idf = new Map<string, number>();
  for (const [t, c] of df) idf.set(t, Math.log((N + 1) / (c + 1)) + 1);

  const selfVec = tfidfVector(self, idf);
  let best: { scriptId: string; similarity: number } | null = null;
  for (const d of docs) {
    const sim = cosine(selfVec, tfidfVector(d.tokens, idf));
    if (!best || sim > best.similarity) best = { scriptId: d.id, similarity: sim };
  }
  return { flagged: !!best && best.similarity >= SIMILARITY_FLAG, bestMatch: best };
}

// ---------------------------------------------------------------------------
// Negation check (spec §8 step 6)
// ---------------------------------------------------------------------------

function hasNegation(text: string): boolean {
  return tokenize(text).some((t) => NEGATION_WORDS.has(t) || t.endsWith("n't"));
}

/** Covered point whose matching sentence adds a negation the rubric point lacks. */
export function possibleNegation(points: ScorePoint[], rubric: RubricPoint[]): boolean {
  const byId = new Map(rubric.map((r) => [r.id, r.text]));
  return points.some((p) => {
    if (!p.covered || !p.bestSentence) return false;
    if (!hasNegation(p.bestSentence)) return false;
    return !hasNegation(byId.get(p.rubricId) ?? '');
  });
}

// ---------------------------------------------------------------------------
// Convenience: score a single theory answer end to end (given raw similarities)
// ---------------------------------------------------------------------------

export interface ScoreAnswerInput {
  questionId: string;
  scriptId: string;
  answer: string;
  maxMark: number;
  rubric: RubricPoint[];
  keywords?: KeywordConcept[];
  theta?: number;
  rawSimilarities: RawSimilarity[];
  source: 'sbert' | 'cache' | 'fallback';
  forceUncertain?: boolean;
  /** Offline fallback coverage threshold; defaults to θ. */
  coverageThreshold?: number;
  allScripts?: Script[];
}

export interface ScoreAnswerResult {
  status: 'auto' | 'review' | 'flagged';
  flags: string[];
  K: number;
  S: number;
  suggested: number;
  points: ScorePoint[];
  source: 'sbert' | 'cache' | 'fallback';
  integrity: IntegrityResult;
  keyword: KeywordResult;
}

export function scoreAnswer(input: ScoreAnswerInput): ScoreAnswerResult {
  const theta = input.theta ?? DEFAULT_THETA;
  const keyword = keywordScore(input.answer, input.keywords ?? []);
  const { S, points } = semanticScore(
    input.rubric, input.rawSimilarities, input.maxMark, theta,
    input.forceUncertain ?? false, input.coverageThreshold ?? theta,
  );
  const suggested = suggestedMark(input.maxMark, keyword.K, S);
  const integrity = integrityCheck(input.questionId, input.scriptId, input.answer, input.allScripts ?? []);

  const flags: string[] = [];
  if (Math.abs(keyword.K - S) > KS_DISAGREEMENT) {
    flags.push(`Keyword match K=${keyword.K.toFixed(2)} and semantic match S=${S.toFixed(2)} disagree by more than 0.40.`);
  }
  if (points.some((p) => p.uncertain)) {
    flags.push(`${points.filter((p) => p.uncertain).length} rubric point(s) sit within ±0.10 of θ (uncertain band).`);
  }
  if (possibleNegation(points, input.rubric)) {
    flags.push("Possible negation: a covered point's matching sentence contains a negation word the rubric point does not.");
  }
  const words = wordCount(input.answer);
  if (words === 0) flags.push('Answer is empty.');
  else if (words < MIN_ANSWER_WORDS) flags.push(`Answer is under ${MIN_ANSWER_WORDS} words (${words}).`);
  if (keyword.K === 0 && S === 0) flags.push('Answer appears off-topic (K = 0 and S = 0).');
  if (integrity.flagged) {
    flags.push(`Integrity check: ${Math.round((integrity.bestMatch?.similarity ?? 0) * 100)}% similarity with ${integrity.bestMatch?.scriptId ?? 'another script'}.`);
  }

  let status: ScoreAnswerResult['status'];
  if (integrity.flagged) status = 'flagged';
  else if (flags.length > 0) status = 'review';
  else status = 'auto';

  return { K: keyword.K, S, suggested, points, source: input.source, status, flags, integrity, keyword };
}

// ---------------------------------------------------------------------------
// Grading (spec §6.8)
// ---------------------------------------------------------------------------

export function grade(percentage: number): string {
  if (percentage >= 70) return 'A';
  if (percentage >= 60) return 'B';
  if (percentage >= 50) return 'C';
  if (percentage >= 45) return 'D';
  if (percentage >= 40) return 'E';
  return 'F';
}

function clamp01(x: number): number {
  if (!Number.isFinite(x)) return 0;
  return Math.max(0, Math.min(1, x));
}
