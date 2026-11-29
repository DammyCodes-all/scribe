import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useStore } from '../store';
import { useToast } from '../components/Toast';
import StatusBadge from '../components/StatusBadge';
import HIcon from '../components/HIcon';
import { ArrowLeft01Icon, ArrowRight01Icon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { Score } from '../types';
import HighlightedAnswer from '../components/HighlightedAnswer';
import RubricPoints from '../components/RubricPoints';
import { cn } from '@/lib/utils';

export default function LecturerReview() {
  const { scriptId } = useParams();
  const { scripts, questions, scoresFor, approve, override, scriptStatus } = useStore();
  const { toast } = useToast();
  const [tab, setTab] = useState(0);
  const [overriding, setOverriding] = useState(false);
  const [overrideVal, setOverrideVal] = useState('');
  const [comment, setComment] = useState('');
  const [formError, setFormError] = useState('');
  const [matchLink, setMatchLink] = useState<string | null>(null);

  const script = scripts.find((s) => s.id === scriptId);
  const theoryQs = questions.filter((q) => q.type === 'theory');
  const q = theoryQs[tab];
  const markRef = useRef<HTMLInputElement>(null);
  const matchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (overriding) markRef.current?.focus();
  }, [overriding, tab]);
  useEffect(() => {
    if (matchLink) matchRef.current?.focus();
  }, [matchLink]);

  if (!script || !q) return <p className="text-gray-500">Script not found.</p>;

  const scriptScores = scoresFor(script.id);
  const score = scriptScores.find((s) => s.questionId === q.id);
  const answer = (script.answers[q.id] as string) ?? '';
  const max = q.marks;
  const status = scriptStatus(script.id);
  const integrityFlag = score?.flags.find((f) => f.startsWith('Integrity'));
  const matchId = integrityFlag?.match(/SCR-\d+/)?.[0];
  const matchingScript = matchId ? scripts.find((s) => s.id === matchId) : undefined;

  const tabState = (qid: string): 'reviewed' | 'flag' | 'pending' => {
    const s = scriptScores.find((x) => x.questionId === qid);
    if (s?.reviewed) return 'reviewed';
    if (s && s.flags.length > 0) return 'flag';
    return 'pending';
  };
  const reviewedCount = theoryQs.filter((t) => tabState(t.id) === 'reviewed').length;

  const reason: string = !score
    ? 'No suggestion computed yet.'
    : score.reviewed
      ? `Reviewed — final mark ${score.final} recorded to the audit log. You can change it by setting a new mark.`
      : integrityFlag && matchId
        ? `Similar to ${matchId} — compare the two answers before deciding.`
        : score.flags.length > 0
          ? score.flags[0]
          : 'Provisional mark accepted — you may still adjust it.';

  function doApprove() {
    approve(script!.id, q!.id);
    setFormError('');
    toast('Mark approved and audit-logged.', 'success');
  }
  function doOverride() {
    const val = Number(overrideVal);
    if (overrideVal === '' || Number.isNaN(val) || val < 0 || val > max) {
      setFormError(`Enter a mark between 0 and ${max}.`);
      toast(`Override must be 0–${max}.`, 'error');
      return;
    }
    if (!comment.trim()) {
      setFormError('Record a reason — it is saved to the audit log with your mark.');
      toast('A reason is required — it is saved to the audit log.', 'error');
      return;
    }
    override(script!.id, q!.id, val, comment.trim());
    setOverriding(false); setOverrideVal(''); setComment(''); setFormError('');
    toast('Final mark recorded and audit-logged.', 'success');
  }

  function gotoTab(i: number) {
    setTab((i + theoryQs.length) % theoryQs.length);
    setMatchLink(null);
    setOverriding(false);
    setFormError('');
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Page head — registry rule */}
      <div>
        <div className="registry-eyebrow">Lecturer · Review · CSC 201</div>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="registry-title text-[28px]">Review</h1>
          <span className="stamp">{script.id}</span>
          <StatusBadge status={status} />
        </div>
        <p className="mt-1 text-sm text-ink2">
          Question {tab + 1} of {theoryQs.length} · {reviewedCount} reviewed. You have the final say.
        </p>
        <div className="registry-rule" />
      </div>

      <div className="alert alert-info">
        Suggested marks are advisory. Final marks are set by the lecturer. Blind marking — no candidate names.
      </div>

      {/* Question tabs with review state */}
      <div className="flex flex-wrap items-center gap-2">
        <Tabs value={String(tab)} onValueChange={(v) => gotoTab(Number(v))}>
          <TabsList aria-label="Theory questions">
            {theoryQs.map((t, i) => {
              const st = tabState(t.id);
              return (
                <TabsTrigger key={t.id} value={String(i)} className="group gap-1.5">
                  <span
                    className={cn(
                      'status-dot group-data-[state=active]:bg-white',
                      st === 'reviewed'
                        ? 'bg-emerald'
                        : st === 'flag'
                          ? 'bg-ink'
                          : 'border border-slate-400 bg-transparent group-data-[state=active]:border-white/70'
                    )}
                    aria-hidden
                  />
                  {t.id}
                </TabsTrigger>
              );
            })}
          </TabsList>
        </Tabs>
        <div className="ml-auto flex gap-2">
          <Button variant="outline" size="sm" onClick={() => gotoTab(tab - 1)} disabled={theoryQs.length < 2}>
            <span aria-hidden><HIcon icon={ArrowLeft01Icon} size={16} /></span> Prev
          </Button>
          <Button variant="outline" size="sm" onClick={() => gotoTab(tab + 1)} disabled={theoryQs.length < 2}>
            Next <span aria-hidden><HIcon icon={ArrowRight01Icon} size={16} /></span>
          </Button>
        </div>
      </div>

      {/* Sticky decision bar — the job's data first */}
      <div className="sticky top-[64px] z-30 rounded-[14px] border border-line bg-white p-4 shadow-lift">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex gap-6">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Suggested</div>
              <div className="tnum font-display text-3xl font-semibold text-ink">
                {score?.suggested ?? '—'}<span className="text-base font-normal text-muted-foreground"> / {max}</span>
              </div>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Final</div>
              <div className="tnum font-display text-3xl font-semibold text-ink">
                {score?.final ?? <span className="text-lg font-normal text-muted-foreground">not yet set</span>}
                {score?.final != null && <span className="text-base font-normal text-muted-foreground"> / {max}</span>}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="accent" onClick={doApprove}>
              Approve suggested mark
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setOverriding((o) => !o);
                setFormError('');
                if (!overriding) setOverrideVal(String(score?.final ?? score?.suggested ?? 0));
              }}
            >
              {overriding ? 'Close' : 'Set final mark'}
            </Button>
          </div>
        </div>
        <p className="mt-2 text-sm text-ink2">{reason}</p>
        {score?.reviewed && (
          <p className="mt-1 text-xs text-muted-foreground">Recorded to the audit log · changeable at any time by setting a new mark.</p>
        )}
      </div>

      {/* Override form — inline errors, audit reassurance */}
      {overriding && (
        <div className="card card-pad space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <Label htmlFor="override-mark">
              Final mark (0–{max})
            </Label>
            <Input
              id="override-mark"
              ref={markRef}
              type="number"
              min={0}
              max={max}
              step={0.5}
              value={overrideVal}
              onChange={(e) => setOverrideVal(e.target.value)}
              aria-invalid={!!formError}
              aria-describedby={formError ? 'override-error' : undefined}
              className="tnum w-24"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="override-comment">
              Record reason <span className="font-normal text-muted-foreground">(saved to the audit log with your mark)</span>
            </Label>
            <Textarea
              id="override-comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={2}
              placeholder="e.g. Partial credit — explained translation but missed execution."
              aria-invalid={!!formError}
              aria-describedby={formError ? 'override-error' : undefined}
            />
          </div>
          {formError && (
            <p id="override-error" role="alert" className="text-sm font-semibold text-ink">
              {formError}
            </p>
          )}
          <div className="flex gap-2">
            <Button variant="accent" onClick={doOverride}>Save final mark</Button>
            <Button variant="ghost" onClick={() => { setOverriding(false); setFormError(''); }}>Cancel</Button>
          </div>
        </div>
      )}

      {/* Evidence — candidate answer first */}
      <div className="card card-pad">
        <h2 className="font-display text-lg font-semibold">Candidate answer</h2>
        <p className="mb-2 text-xs text-muted-foreground">{q.text} · {max} marks</p>
        <MatchHighlight answer={answer} score={score} />
      </div>

      <div className="card card-pad space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold">Model answer</h2>
          <p className="mt-1 text-[15px] leading-relaxed text-ink2">{q.modelAnswer}</p>
        </div>
        <div>
          <h2 className="font-display text-lg font-semibold">Rubric</h2>
          <div className="mt-1">
            <RubricPoints rubric={q.rubric ?? []} points={score?.points} />
          </div>
        </div>
      </div>

      {/* Internals — disclosed on demand, never top-level. No θ on this screen. */}
      <details className="card card-pad group">
        <summary className="cursor-pointer text-sm font-semibold text-ink">
          Why this suggestion?
          <span className="ml-1 font-normal text-muted-foreground">keyword overlap, meaning match, source</span>
        </summary>
        <div className="mt-3 space-y-3 text-sm">
          <div className="flex flex-wrap gap-4">
            <span>Keyword overlap <strong className="tnum">K = {(score?.K ?? 0).toFixed(2)}</strong></span>
            <span>Meaning match <strong className="tnum">S = {(score?.S ?? 0).toFixed(2)}</strong></span>
          </div>
          <p className="text-muted-foreground">
            {score?.source === 'fallback'
              ? 'Computed offline on this device — please check carefully.'
              : `Computed by the scoring service${score?.source === 'cache' ? ' (cached)' : ''}.`}
          </p>
          {score && score.flags.length > 0 && (
            <div className="rounded-[10px] border border-slate-300 bg-slate-100 p-3">
              <div className="font-semibold text-ink">Sent to you because</div>
              <ul className="mt-1 list-disc pl-5 text-ink2">{score.flags.map((f, i) => <li key={i}>{f}</li>)}</ul>
              {matchId && matchingScript && (
                <button onClick={() => setMatchLink(matchingScript.id)} className="mt-2 text-xs font-medium underline">
                  Compare with {matchingScript.id} side by side
                </button>
              )}
            </div>
          )}
        </div>
      </details>

      {/* Similarity side-by-side — focus-managed */}
      {matchLink && matchingScript && (
        <div ref={matchRef} tabIndex={-1} className="card card-pad focus:outline-none">
          <h3 className="font-display text-base font-semibold">Similarity match: <span className="stamp">{script.id}</span> vs <span className="stamp">{matchingScript.id}</span></h3>
          <div className="mt-2 grid gap-3 text-sm lg:grid-cols-2">
            <Box title={script.id}><pre className="whitespace-pre-wrap">{answer || '(empty)'}</pre></Box>
            <Box title={matchingScript.id}><pre className="whitespace-pre-wrap">{(matchingScript.answers[q.id] as string) || '(empty)'}</pre></Box>
          </div>
        </div>
      )}

      <Link to="/lecturer" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink2 underline-offset-4 hover:underline">
        <span aria-hidden><HIcon icon={ArrowLeft01Icon} size={16} /></span> Back to dashboard
      </Link>
    </div>
  );
}

function Box({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-[10px] border border-line p-2">
      <h4 className="mb-1 font-mono text-xs text-muted-foreground">{title}</h4>
      {children}
    </div>
  );
}

function MatchHighlight({ answer, score }: { answer: string; score?: Score }) {
  if (!answer.trim()) return <p className="italic text-muted-foreground">(empty answer)</p>;
  const matches = (score?.points ?? []).filter((p) => p.covered && p.bestSentence);
  const total = (score?.points ?? []).length;
  return (
    <div className="text-[15px] leading-relaxed">
      <HighlightedAnswer answer={answer} match={matches[0]?.bestSentence} />
      {total > 0 && (
        <p className="mt-2 text-xs text-muted-foreground">
          {matches.length} of {total} rubric points visibly covered — see Rubric below.
        </p>
      )}
    </div>
  );
}
