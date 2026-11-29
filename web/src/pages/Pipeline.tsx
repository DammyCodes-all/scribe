import { useMemo, useState } from 'react';
import { useStore } from '../store';
import { CANDIDATE_SCRIPT_ID } from '../seed/scripts';
import ProgressStepper from '../components/ProgressStepper';
import StatusBadge from '../components/StatusBadge';
import {
  preprocess, keywordScore, scoreAnswer, splitSentences, integrityCheck,
  DEFAULT_THETA, KEYWORD_WEIGHT, SEMANTIC_WEIGHT,
} from '../scoring';
import type { Question } from '../types';

const STEPS = ['Pre-processing', 'Keyword & synonym', 'Semantic (Sentence-BERT)', 'Rubric scoring', 'Integrity check', 'Confidence decision'];

export default function Pipeline() {
  const { scripts, questions, rawSims, scores, theoryQuestions } = useStore();
  const scriptOptions = scripts;
  const [scriptId, setScriptId] = useState(() =>
    scripts.some((s) => s.id === CANDIDATE_SCRIPT_ID) ? CANDIDATE_SCRIPT_ID : scripts[0]?.id ?? '');
  const [qid, setQid] = useState(theoryQuestions[0]?.id ?? '');
  const [revealed, setRevealed] = useState(6);

  const script = scripts.find((s) => s.id === scriptId);
  const q = questions.find((x) => x.id === qid) as Question | undefined;
  const answer = (script?.answers[qid] as string) ?? '';

  const view = useMemo(() => {
    if (!script || !q) return null;
    const rubric = q.rubric ?? [];
    const keywords = q.keywords ?? [];
    const theta = q.theta ?? DEFAULT_THETA;
    const raw = rawSims[`${scriptId}::${qid}`] ?? [];
    const kw = keywordScore(answer, keywords);
    const r = scoreAnswer({
      questionId: qid, scriptId, answer, maxMark: q.marks, rubric, keywords, theta,
      rawSimilarities: raw, source: scores.find((s) => s.scriptId === scriptId && s.questionId === qid)?.source ?? 'cache',
      forceUncertain: (scores.find((s) => s.scriptId === scriptId && s.questionId === qid)?.source === 'fallback'),
      coverageThreshold: scores.find((s) => s.scriptId === scriptId && s.questionId === qid)?.source === 'fallback' ? 0.5 : theta,
      allScripts: scripts,
    });
    const integrity = integrityCheck(qid, scriptId, answer, scripts);
    const scoredBy = r.source === 'fallback' ? 'Offline fallback' : 'Scored by SBERT service';
    return { rubric, keywords, theta, kw, r, integrity, scoredBy, tokens: preprocess(answer), sentences: splitSentences(answer) };
  }, [script, q, answer, rawSims, scores, scriptId, qid, scripts]);

  if (!view) return <p className="text-gray-500">No scripts.</p>;
  const { rubric, keywords, theta, kw, r, integrity, scoredBy, tokens } = view;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-navy">Scoring pipeline</h1>
        <div className="flex flex-wrap gap-2 text-sm">
          <select value={scriptId} onChange={(e) => setScriptId(e.target.value)} className="rounded border border-gray-300 px-2 py-1" aria-label="Script">
            {scriptOptions.map((s) => <option key={s.id} value={s.id}>{s.id}</option>)}
          </select>
          <select value={qid} onChange={(e) => setQid(e.target.value)} className="rounded border border-gray-300 px-2 py-1" aria-label="Theory question">
            {theoryQuestions.map((t) => <option key={t.id} value={t.id}>{t.id}</option>)}
          </select>
        </div>
      </div>

      <ProgressStepper steps={STEPS} current={Math.min(revealed, STEPS.length - 1)} />
      <div className="flex justify-end">
        <button onClick={() => setRevealed((n) => Math.min(STEPS.length, n + 1))} className="rounded border px-3 py-1 text-sm" disabled={revealed >= STEPS.length}>Next step</button>
      </div>

      {/* Step 1 */}
      {revealed >= 1 && (
        <Step n={1} title="Pre-processing">
          <div className="grid gap-3 sm:grid-cols-2">
            <Box label="Before"><pre className="whitespace-pre-wrap text-sm">{answer || '(empty)'}</pre></Box>
            <Box label="After (lower-cased, tokenised, stop words removed, light stemming, typos fixed)">
              <pre className="whitespace-pre-wrap text-sm">{tokens.join(' ') || '(empty)'}</pre>
            </Box>
          </div>
        </Step>
      )}

      {/* Step 2 */}
      {revealed >= 2 && (
        <Step n={2} title="Keyword and synonym matching">
          <div className="mb-2"><strong>K = found / required = {kw.found.length} / {keywords.length} = {kw.K.toFixed(2)}</strong></div>
          <ul className="space-y-1 text-sm">
            {keywords.map((k) => {
              const found = kw.found.includes(k.concept);
              return (
                <li key={k.concept} className={`rounded px-2 py-1 ${found ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                  {found ? '✓' : '✗'} {k.concept}{k.synonyms.length ? ` (synonyms: ${k.synonyms.join(', ')})` : ''}
                </li>
              );
            })}
          </ul>
        </Step>
      )}

      {/* Step 3 */}
      {revealed >= 3 && (
        <Step n={3} title="Semantic matching (Sentence-BERT)">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-2.5 py-0.5 text-xs ${r.source === 'fallback' ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`}>{scoredBy}</span>
            <span className="text-sm">θ = {theta}</span>
          </div>
          <ul className="space-y-2 text-sm">
            {rubric.map((rp) => {
              const p = r.points.find((x) => x.rubricId === rp.id);
              return (
                <li key={rp.id} className={`rounded border p-2 ${p?.covered ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'}`}>
                  <div className="font-medium">{rp.text} <span className="text-gray-500">({rp.marks})</span></div>
                  <div className="mt-1 text-xs">best-matching sentence: <em>“{p?.bestSentence || '(none)'}”</em></div>
                  <div className="text-xs">cosine similarity = {(p?.similarity ?? 0).toFixed(3)} · θ = {theta} · {p?.covered ? 'covered' : 'not covered'}{p?.uncertain ? ' · uncertain' : ''}</div>
                </li>
              );
            })}
          </ul>
          <div className="mt-2"><strong>S = mark-weighted share of covered points = {r.S.toFixed(2)}</strong></div>
        </Step>
      )}

      {/* Step 4 */}
      {revealed >= 4 && (
        <Step n={4} title="Rubric scoring">
          <div className="rounded bg-gray-50 p-3 text-sm">
            Suggested mark = Max × ({KEYWORD_WEIGHT}·K + {SEMANTIC_WEIGHT}·S), rounded to nearest 0.5
            <div className="mt-1 font-mono">
              = {q?.marks} × ({KEYWORD_WEIGHT}·{kw.K.toFixed(2)} + {SEMANTIC_WEIGHT}·{r.S.toFixed(2)}) = {q?.marks} × {(KEYWORD_WEIGHT * kw.K + SEMANTIC_WEIGHT * r.S).toFixed(3)} = <strong>{r.suggested}</strong>
            </div>
          </div>
        </Step>
      )}

      {/* Step 5 */}
      {revealed >= 5 && (
        <Step n={5} title="Integrity check">
          <div className="text-sm">
            TF-IDF cosine similarity against every other script for this question; ≥ 0.80 flags both.
            <div className="mt-1">
              Highest match: <strong>{integrity.bestMatch?.scriptId ?? 'none'}</strong> · similarity {(integrity.bestMatch?.similarity ?? 0).toFixed(3)} · {integrity.flagged ? <span className="text-red-700">FLAGGED</span> : 'not flagged'}
            </div>
          </div>
        </Step>
      )}

      {/* Step 6 */}
      {revealed >= 6 && (
        <Step n={6} title="Confidence decision">
          <div className="mb-2"><StatusBadge status={r.status === 'auto' ? 'auto' : r.status === 'flagged' ? 'flagged' : 'review'} /></div>
          <ul className="space-y-1 text-sm">
            <Rule ok={Math.abs(kw.K - r.S) <= 0.4} text={`|K − S| ≤ 0.40 (|${kw.K.toFixed(2)} − ${r.S.toFixed(2)}| = ${Math.abs(kw.K - r.S).toFixed(2)})`} />
            <Rule ok={!r.points.some((p) => p.uncertain)} text="no rubric point within ±0.10 of θ (uncertain band)" />
            <Rule ok={!r.flags.some((f) => f.startsWith('Possible negation'))} text="no possible negation in a covered match" />
            <Rule ok={answer.trim().split(/\s+/).filter(Boolean).length >= 10 && answer.trim() !== ''} text="answer not empty and ≥ 10 words" />
            <Rule ok={!(kw.K === 0 && r.S === 0)} text="not off-topic (K = 0 and S = 0)" />
            <Rule ok={!integrity.flagged} text="no integrity flag" />
          </ul>
          <div className="mt-2 font-medium">
            {r.status === 'auto' ? 'Provisional mark accepted' : 'Sent to lecturer review'}
            {r.flags.length > 0 && <ul className="mt-1 list-disc pl-5 text-xs text-gray-600">{r.flags.map((f, i) => <li key={i}>{f}</li>)}</ul>}
          </div>
        </Step>
      )}

      <p className="rounded-lg bg-gray-100 p-3 text-xs text-gray-600">
        Step 3 uses Sentence-BERT (all-MiniLM-L6-v2) on a hosted scoring service, so candidates'
        devices download no model. In the proposed system this service runs on the CBT centre's own
        server. Scores remain advisory.
      </p>
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-gray-200 bg-white p-4">
      <h2 className="mb-2 font-semibold text-navy"><span className="mr-2 inline-block h-6 w-6 rounded-full bg-navy text-center text-sm text-white">{n}</span>{title}</h2>
      {children}
    </section>
  );
}
function Box({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="rounded border border-gray-200 p-2"><div className="mb-1 text-xs text-gray-500">{label}</div>{children}</div>;
}
function Rule({ ok, text }: { ok: boolean; text: string }) {
  return <li className={`rounded px-2 py-1 ${ok ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>{ok ? 'pass' : 'fail'} — {text}</li>;
}
