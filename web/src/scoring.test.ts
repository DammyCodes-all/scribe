import { describe, it, expect } from 'vitest';
import {
  stem, tokenize, preprocess, correctTypo, correctTyposInText, wordCount, splitSentences,
  keywordScore, semanticScore, suggestedMark, roundMark, grade,
  offlineSimilarities, integrityCheck, possibleNegation, scoreAnswer,
  DEFAULT_THETA, UNCERTAIN_BAND,
} from './scoring';
import type { RubricPoint, Script } from './types';

describe('pre-processing (spec §8.1)', () => {
  it('lower-cases, strips punctuation, removes stop words', () => {
    expect(preprocess('The compiler, translates THE source code!')).toContain('compiler');
    expect(preprocess('a an the of to')).toEqual([]);
  });
  it('light stemming strips -s -es -ing -ed', () => {
    expect(stem('compilers')).toBe(stem('compiler'));
    expect(stem('translated')).toBe(stem('translate'));
    expect(stem('running')).toBe('run');
    expect(stem('processes')).toBe(stem('process'));
  });
  it('corrects typos from a small dictionary', () => {
    expect(correctTypo('complier')).toBe('compiler');
    expect(correctTyposInText('A complier tranlsates teh progam')).toBe('A compiler translates the program');
    expect(preprocess('databse')).toContain('databas');
  });
  it('counts raw words and splits sentences', () => {
    expect(wordCount('one two three')).toBe(3);
    expect(splitSentences('First. Second! Third? Fourth')).toHaveLength(4);
  });
});

describe('keyword score K (spec §8.2)', () => {
  const kw = [
    { concept: 'compiler', synonyms: [] },
    { concept: 'source code', synonyms: ['program', 'code'] },
    { concept: 'translate', synonyms: ['convert'] },
  ];
  it('concept or any synonym (after stemming) counts', () => {
    expect(keywordScore('A compiler converts your program.', kw).K).toBe(1);
    expect(keywordScore('An interpreter runs code.', kw).K).toBeCloseTo(1 / 3);
    expect(keywordScore('Nothing relevant here at all.', kw).K).toBe(0);
  });
  it('reports found and missing', () => {
    const r = keywordScore('compiler source code', kw);
    expect(r.found).toContain('compiler');
    expect(r.missing).toContain('translate');
  });
});

describe('semantic score S (spec §8.3)', () => {
  const rubric: RubricPoint[] = [
    { id: 'r1', text: 'a', marks: 3 },
    { id: 'r2', text: 'b', marks: 7 },
  ];
  it('covered if similarity >= theta; S = mark-weighted share', () => {
    const raw = [
      { rubricId: 'r1', bestSentence: 'x', similarity: 0.9 },
      { rubricId: 'r2', bestSentence: 'y', similarity: 0.5 },
    ];
    const r = semanticScore(rubric, raw, 10, DEFAULT_THETA);
    expect(r.points[0].covered).toBe(true);
    expect(r.points[1].covered).toBe(false);
    expect(r.S).toBeCloseTo(0.3);
  });
  it('uncertain band ±0.10 around theta', () => {
    const raw = [{ rubricId: 'r1', bestSentence: '', similarity: DEFAULT_THETA + UNCERTAIN_BAND - 0.01 }, { rubricId: 'r2', bestSentence: '', similarity: 0 }];
    const r = semanticScore(rubric, raw, 10, DEFAULT_THETA);
    expect(r.points[0].uncertain).toBe(true);
    expect(r.points[1].uncertain).toBe(false);
  });
  it('changing theta re-scores instantly with no new similarities', () => {
    const raw = [{ rubricId: 'r1', bestSentence: '', similarity: 0.55 }, { rubricId: 'r2', bestSentence: '', similarity: 0.55 }];
    expect(semanticScore(rubric, raw, 10, 0.5).S).toBe(1);
    expect(semanticScore(rubric, raw, 10, 0.6).S).toBe(0);
  });
});

describe('suggested mark (spec §8.4)', () => {
  it('Max x (0.3K + 0.7S), rounded to nearest 0.5', () => {
    expect(suggestedMark(10, 1, 1)).toBe(10);
    expect(suggestedMark(10, 0, 0)).toBe(0);
    expect(suggestedMark(10, 1, 0)).toBe(3); // 0.3*10=3
    expect(suggestedMark(10, 0, 1)).toBe(7); // 0.7*10=7
    expect(roundMark(3.26)).toBe(3.5);
    expect(roundMark(3.24)).toBe(3);
    expect(roundMark(2.25)).toBe(2.5);
  });
});

describe('offline fallback (spec §8.1)', () => {
  const rubric: RubricPoint[] = [{ id: 'r1', text: 'manages hardware resources', marks: 3 }];
  it('stop-word word overlap; covered if >= 0.5', () => {
    const strong = offlineSimilarities(rubric, 'The operating system manages hardware resources efficiently.');
    expect(strong[0].similarity).toBeGreaterThanOrEqual(0.5);
    const weak = offlineSimilarities(rubric, 'Cooking recipes are fun.');
    expect(weak[0].similarity).toBeLessThan(0.5);
  });
  it('every point uncertain -> always review', () => {
    const raw = offlineSimilarities(rubric, 'manages hardware resources');
    const r = scoreAnswer({
      questionId: 'q', scriptId: 's', answer: 'manages hardware resources', maxMark: 3,
      rubric, rawSimilarities: raw, source: 'fallback', forceUncertain: true, coverageThreshold: 0.5, allScripts: [],
    });
    expect(r.points.every((p) => p.uncertain)).toBe(true);
    expect(r.status).toBe('review');
    expect(r.source).toBe('fallback');
  });
});

describe('integrity check TF-IDF (spec §8.5)', () => {
  const scripts: Script[] = [
    { id: 'A', answers: { q: 'a compiler translates the whole source code before execution producing an executable' }, submittedAt: '', status: 'auto' },
    { id: 'B', answers: { q: 'a compiler translates the whole source code before execution producing an executable' }, submittedAt: '', status: 'auto' },
    { id: 'C', answers: { q: 'cooking pasta requires boiling water and adding salt carefully' }, submittedAt: '', status: 'auto' },
  ];
  it('cosine >= 0.80 flags; reports highest match + script id', () => {
    const r = integrityCheck('q', 'A', scripts[0].answers.q as string, scripts);
    expect(r.flagged).toBe(true);
    expect(r.bestMatch?.scriptId).toBe('B');
  });
});

describe('confidence decision (spec §8.6)', () => {
  const rubric: RubricPoint[] = [{ id: 'r1', text: 'manages hardware resources', marks: 10 }];
  const base = { questionId: 'q', scriptId: 's', maxMark: 10, rubric, keywords: [{ concept: 'hardware', synonyms: [] }], theta: 0.6, allScripts: [] as Script[] };
  it('possible negation -> review', () => {
    expect(possibleNegation([{ rubricId: 'r1', bestSentence: 'It does not manage hardware resources.', similarity: 0.9, covered: true, uncertain: false }], rubric)).toBe(true);
  });
  it('|K-S| > 0.40 -> review', () => {
    const r = scoreAnswer({ ...base, answer: 'hardware hardware hardware', rawSimilarities: [{ rubricId: 'r1', bestSentence: '', similarity: 0 }], source: 'sbert' });
    expect(r.status).toBe('review');
  });
  it('empty / under-10-words / off-topic -> review', () => {
    expect(scoreAnswer({ ...base, answer: '', rawSimilarities: [{ rubricId: 'r1', bestSentence: '', similarity: 0 }], source: 'sbert' }).flags.some((f) => f.includes('empty'))).toBe(true);
    expect(scoreAnswer({ ...base, answer: 'too short', rawSimilarities: [{ rubricId: 'r1', bestSentence: '', similarity: 0.9 }], source: 'sbert' }).flags.some((f) => f.includes('under'))).toBe(true);
  });
  it('clean strong answer -> auto', () => {
    const r = scoreAnswer({ ...base, answer: 'An operating system manages hardware resources well and fully for users.', keywords: [{ concept: 'hardware', synonyms: [] }], rawSimilarities: [{ rubricId: 'r1', bestSentence: 'An operating system manages hardware resources well and fully for users.', similarity: 0.95 }], source: 'sbert' });
    expect(r.status).toBe('auto');
  });
});

describe('grading (spec §6.8)', () => {
  it('A>=70 B>=60 C>=50 D>=45 E>=40 F<40', () => {
    expect(grade(70)).toBe('A'); expect(grade(69)).toBe('B');
    expect(grade(60)).toBe('B'); expect(grade(59)).toBe('C');
    expect(grade(50)).toBe('C'); expect(grade(49)).toBe('D');
    expect(grade(45)).toBe('D'); expect(grade(44)).toBe('E');
    expect(grade(40)).toBe('E'); expect(grade(39)).toBe('F');
  });
});
