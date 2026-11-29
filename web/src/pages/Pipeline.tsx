import { useMemo, useState } from 'react';
import { useStore } from '../store';
import { CANDIDATE_SCRIPT_ID } from '../seed/scripts';
import ProgressStepper from '../components/ProgressStepper';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import HIcon from '../components/HIcon';
import { Tick01Icon, Cancel01Icon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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

  if (!view) return (
    <div className="mx-auto max-w-3xl">
      <EmptyState
        art="paper"
        title="Nothing to trace yet"
      >
        When scripts and theory questions exist, pick a script and a question to trace one
        answer from raw text to suggested mark.
      </EmptyState>
    </div>
  );
  const { rubric, keywords, theta, kw, r, integrity, scoredBy, tokens } = view;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Page head — registry rule */}
      <div>
        <div className="registry-eyebrow">Transparency · Scoring pipeline · CSC 201</div>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="registry-title mt-1 text-[32px]">Scoring pipeline</h1>
          <span className="stamp">{scriptId}</span>
          <span className="stamp">{qid}</span>
        </div>
        <p className="mt-1 text-[15px] text-ink2">
          {scriptOptions.length} scripts · {theoryQuestions.length} theory questions — one answer traced from raw text to suggested mark. Nothing here is final — the lecturer decides.
        </p>
        <div className="registry-rule" />
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="grid min-w-40 flex-1 gap-1.5">
          <Label htmlFor="pipeline-script">Script</Label>
          <Select value={scriptId} onValueChange={setScriptId}>
            <SelectTrigger id="pipeline-script" className="tnum font-mono">
              <SelectValue placeholder="Script" />
            </SelectTrigger>
            <SelectContent>
              {scriptOptions.map((s) => <SelectItem key={s.id} value={s.id} className="tnum font-mono">{s.id}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="grid min-w-40 flex-1 gap-1.5">
          <Label htmlFor="pipeline-question">Theory question</Label>
          <Select value={qid} onValueChange={setQid}>
            <SelectTrigger id="pipeline-question" className="tnum font-mono">
              <SelectValue placeholder="Question" />
            </SelectTrigger>
            <SelectContent>
              {theoryQuestions.map((t) => <SelectItem key={t.id} value={t.id} className="tnum font-mono">{t.id}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      <ProgressStepper steps={STEPS} current={Math.min(revealed, STEPS.length - 1)} />
      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={() => setRevealed((n) => Math.min(STEPS.length, n + 1))} disabled={revealed >= STEPS.length}>Next step</Button>
      </div>

      {/* Step 1 */}
      {revealed >= 1 && (
        <Step n={1} title="Pre-processing">
          <div className="grid gap-3 sm:grid-cols-2">
            <Box label="Before"><pre className="whitespace-pre-wrap text-sm">{answer || '(empty)'}</pre></Box>
            <Box label="After — lower-cased, tokenised, stop words removed, light stemming, typos fixed">
              <pre className="whitespace-pre-wrap font-mono text-sm">{tokens.join(' ') || '(empty)'}</pre>
            </Box>
          </div>
        </Step>
      )}

      {/* Step 2 */}
      {revealed >= 2 && (
        <Step n={2} title="Keyword and synonym matching">
          <p className="mb-2 font-mono text-sm tnum">K = found / required = {kw.found.length} / {keywords.length} = {kw.K.toFixed(2)}</p>
          <ul className="space-y-1 text-sm">
            {keywords.map((k) => {
              const found = kw.found.includes(k.concept);
              return (
                <li key={k.concept} className={`rounded-[8px] border px-2 py-1 ${found ? 'border-emerald/40 bg-[#ECFDF3] text-[#074E37]' : 'border-slate-300 bg-slate-100 text-ink2'}`}>
                  <span aria-hidden className="mr-1 inline-flex align-[-2px]"><HIcon icon={found ? Tick01Icon : Cancel01Icon} size={14} /></span>
                  <span className="sr-only">{found ? 'found' : 'missed'}: </span>{k.concept}{k.synonyms.length ? <span className="text-muted-foreground"> (synonyms: {k.synonyms.join(', ')})</span> : ''}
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
            <Badge variant={r.source === 'fallback' ? 'destructive' : 'default'}>
              <span className={`status-dot ${r.source === 'fallback' ? 'bg-ink' : 'bg-emerald'}`} aria-hidden />
              {scoredBy}
            </Badge>
            <span className="font-mono text-sm tnum text-ink2">θ = {theta}</span>
          </div>
          <p className="mb-2 font-mono text-sm tnum">S = mark-weighted share of covered points = {r.S.toFixed(2)}</p>
          <details className="rounded-[10px] border border-line p-4">
            <summary className="cursor-pointer text-sm font-semibold text-ink">
              Per-point cosine similarities
              <span className="ml-1 font-normal text-muted-foreground">{r.points.filter((p) => p.covered).length} of {rubric.length} covered</span>
            </summary>
            <ul className="mt-2 space-y-2 text-sm">
              {rubric.map((rp) => {
                const p = r.points.find((x) => x.rubricId === rp.id);
                return (
                  <li key={rp.id} className={`rounded-[8px] border p-2 ${p?.covered ? 'border-emerald/40 bg-[#ECFDF3]' : 'border-slate-300 bg-slate-100'}`}>
                    <div className="font-medium">{rp.text} <span className="font-mono text-muted-foreground tnum">({rp.marks})</span></div>
                    <div className="mt-1 text-xs text-ink2">best-matching sentence: <em>“{p?.bestSentence || '(none)'}”</em></div>
                    <div className="font-mono text-xs tnum text-ink2">cosine = {(p?.similarity ?? 0).toFixed(3)} · θ = {theta} · {p?.covered ? 'covered' : 'not covered'}{p?.uncertain ? ' · uncertain' : ''}</div>
                  </li>
                );
              })}
            </ul>
          </details>
        </Step>
      )}

      {/* Step 4 */}
      {revealed >= 4 && (
        <Step n={4} title="Rubric scoring">
          <div className="rounded-[10px] border border-line bg-paper p-4 text-sm leading-relaxed">
            Suggested mark = Max × ({KEYWORD_WEIGHT}·K + {SEMANTIC_WEIGHT}·S), rounded to nearest 0.5
            <div className="mt-2 font-mono tnum">
              = {q?.marks} × ({KEYWORD_WEIGHT}·{kw.K.toFixed(2)} + {SEMANTIC_WEIGHT}·{r.S.toFixed(2)}) = {q?.marks} × {(KEYWORD_WEIGHT * kw.K + SEMANTIC_WEIGHT * r.S).toFixed(3)} = <strong>{r.suggested}</strong>
            </div>
          </div>
        </Step>
      )}

      {/* Step 5 */}
      {revealed >= 5 && (
        <Step n={5} title="Integrity check">
          <div className="text-sm text-ink2">
            TF-IDF cosine similarity against every other script for this question; ≥ 0.80 flags both.
            <div className="mt-1 font-mono tnum">
              Highest match: <strong>{integrity.bestMatch?.scriptId ?? 'none'}</strong> · {(integrity.bestMatch?.similarity ?? 0).toFixed(3)} · {integrity.flagged ? <span className="font-sans font-semibold text-ink">flagged</span> : 'not flagged'}
            </div>
          </div>
        </Step>
      )}

      {/* Step 6 */}
      {revealed >= 6 && (
        <Step n={6} title="Confidence decision">
          <div className="mb-2"><StatusBadge status={r.status === 'auto' ? 'auto' : r.status === 'flagged' ? 'flagged' : 'review'} /></div>
          <ul className="space-y-1 font-mono text-sm tnum">
            <Rule ok={Math.abs(kw.K - r.S) <= 0.4} text={`|K − S| ≤ 0.40 (|${kw.K.toFixed(2)} − ${r.S.toFixed(2)}| = ${Math.abs(kw.K - r.S).toFixed(2)})`} />
            <Rule ok={!r.points.some((p) => p.uncertain)} text="no rubric point within ±0.10 of θ (uncertain band)" />
            <Rule ok={!r.flags.some((f) => f.startsWith('Possible negation'))} text="no possible negation in a covered match" />
            <Rule ok={answer.trim().split(/\s+/).filter(Boolean).length >= 10 && answer.trim() !== ''} text="answer not empty and ≥ 10 words" />
            <Rule ok={!(kw.K === 0 && r.S === 0)} text="not off-topic (K = 0 and S = 0)" />
            <Rule ok={!integrity.flagged} text="no integrity flag" />
          </ul>
          <div className="mt-2 font-medium">
            {r.status === 'auto' ? 'Provisional mark accepted' : 'Sent to lecturer review'}
            {r.flags.length > 0 && <ul className="mt-1 list-disc pl-5 text-xs font-normal text-muted-foreground">{r.flags.map((f, i) => <li key={i}>{f}</li>)}</ul>}
          </div>
        </Step>
      )}

      <p className="border-l-2 border-ink pl-3 text-xs leading-relaxed text-muted-foreground">
        Step 3 uses Sentence-BERT (all-MiniLM-L6-v2) on a hosted scoring service, so candidates'
        devices download no model. In the proposed system this service runs on the CBT centre's own
        server. Scores remain advisory.
      </p>
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="card card-pad">
      <h2 className="mb-2 font-display text-lg font-semibold text-ink">
        <span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-ink text-center font-mono text-xs font-semibold text-white tnum" aria-hidden>{n}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}
function Box({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="rounded-[10px] border border-line p-2"><div className="mb-1 text-xs text-muted-foreground">{label}</div>{children}</div>;
}
function Rule({ ok, text }: { ok: boolean; text: string }) {
  return <li className={`rounded-[8px] border px-2 py-1 ${ok ? 'border-emerald/40 bg-[#ECFDF3] text-[#074E37]' : 'border-slate-300 bg-slate-100 text-ink'}`}>{ok ? 'pass' : 'fail'} — {text}</li>;
}
