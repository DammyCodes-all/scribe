// `npm run seed:score` (spec §8.1): pre-compute Sentence-BERT similarities once
// by calling the scoring service, store in seed-scores.json. Falls back to the
// offline method if the service is unreachable (seed still works offline).
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { THEORY_QUESTIONS } from '../src/seed/questions';
import { SEED_SCRIPTS } from '../src/seed/scripts';
import { offlineSimilarities, correctTyposInText, type RawSimilarity } from '../src/scoring';
import type { Question } from '../src/types';

const SCORING_URL = process.env.VITE_SCORING_URL?.replace(/\/$/, '') || 'http://127.0.0.1:8000';
const here = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(here, '../src/seed/seed-scores.json');

async function rawSim(q: Question, answer: string): Promise<RawSimilarity[]> {
  try {
    const res = await fetch(`${SCORING_URL}/score`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        questionId: q.id, rubricVersion: 'seed', rubric: q.rubric ?? [], answer: correctTyposInText(answer),
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const points = Array.isArray(data) ? data : data.points ?? [];
    return points.map((p: { rubricId?: string; bestSentence?: string; similarity: number }) => ({
      rubricId: p.rubricId ?? '', bestSentence: p.bestSentence ?? '', similarity: Number(p.similarity) || 0,
    }));
  } catch {
    return offlineSimilarities(q.rubric ?? [], answer);
  }
}

async function main() {
  const out: Record<string, Record<string, RawSimilarity[]>> = {};
  for (const script of SEED_SCRIPTS) {
    out[script.id] = {};
    for (const q of THEORY_QUESTIONS) {
      const answer = (script.answers[q.id] as string) ?? '';
      out[script.id][q.id] = await rawSim(q, answer);
    }
    process.stdout.write(`scored ${script.id}\n`);
  }
  writeFileSync(OUT, JSON.stringify(out, null, 2));
  process.stdout.write(`wrote ${OUT}\n`);
}

void main();
