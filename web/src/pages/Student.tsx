import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useExams } from '../examStore';
import { useStore } from '../store';
import type { Exam, ExamQuestion } from '../examTypes';
import { examPhase, isOngoing } from '../examTypes';
import HIcon from '../components/HIcon';
import { ArrowLeft01Icon, ArrowRight01Icon, PlayIcon, Tick01Icon } from '@hugeicons/core-free-icons';
import Modal from '../components/Modal';
import EmptyState from '../components/EmptyState';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

type Stage = 'find' | 'instructions' | 'exam' | 'check' | 'submitted';

function fmt(sec: number): string { const m = Math.max(0, Math.floor(sec / 60)); const s = Math.max(0, sec % 60); return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`; }

export default function Student() {
  const { findByCourseCode, submitExam, submissions } = useExams();
  const { logout } = useStore();
  const navigate = useNavigate();

  const [code, setCode] = useState('');
  const [exam, setExam] = useState<Exam | null>(null);
  const [error, setError] = useState('');
  const [stage, setStage] = useState<Stage>('find');
  const [answers, setAnswers] = useState<Record<string, string | number>>({});
  const [cur, setCur] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [visited, setVisited] = useState<Set<number>>(() => new Set([0]));

  const questions = exam?.questions ?? [];

  function find() {
    setError('');
    const found = findByCourseCode(code);
    if (!found) { setExam(null); setError(`No exam found for course code "${code.trim() || '—'}". Please check the code and try again.`); return; }
    const phase = examPhase(found, new Date());
    if (phase === 'unpublished') { setExam(found); setError(`The exam "${found.title}" isn't available right now. Please try again later.`); return; }
    if (phase === 'not-open') { setExam(found); setError(`Exam not open yet. "${found.title}" opens at ${new Date(found.startAt).toLocaleString()}.`); return; }
    if (phase === 'closed') { setExam(found); setError(`Exam closed. "${found.title}" closed at ${new Date(found.endAt).toLocaleString()}.`); return; }
    setExam(found);
    // if already released, allow checking results
    setStage('instructions');
  }

  // released results for this exam (students can only check after release)
  const released = exam?.released ?? false;
  const mySubmissions = useMemo(() => exam ? submissions.filter((s) => s.examId === exam.id) : [], [submissions, exam]);

  function start() {
    if (!exam) return;
    // released exams are results-only — no new sittings
    if (exam.released) return;
    // block starting after end time
    if (!isOngoing(exam, new Date())) { return; }
    // already submitted and not yet released → show the receipt, not a retake
    if (!released && mySubmissions.length > 0) {
      setSubmittedId(mySubmissions[0].id);
      setStage('submitted');
      return;
    }
    setAnswers({}); setCur(0); setSubmittedId(null); setConfirmSubmit(false);
    setVisited(new Set([0]));
    // countdown = duration, but never past the exam end time (late start cut off at end time)
    const durationSec = exam.durationMin * 60;
    const endMs = new Date(exam.endAt).getTime();
    const untilEndSec = Number.isNaN(endMs) ? durationSec : Math.max(0, Math.floor((endMs - Date.now()) / 1000));
    setRemaining(Math.min(durationSec, untilEndSec)); setStage('exam');
  }

  // countdown + auto-submit (keeps running on the review screen)
  useEffect(() => {
    if (stage !== 'exam' && stage !== 'check') return;
    const id = setInterval(() => setRemaining((r) => { const n = Math.max(0, r - 1); if (n === 0) { void doSubmit(); } return n; }), 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  async function doSubmit() {
    if (!exam || (stage !== 'exam' && stage !== 'check')) return;
    if (exam.released) return; // results are out — no late submits
    if (submittingRef.current) return; // no double submission
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const sub = await submitExam(exam.id, answers);
      setSubmittedId(sub?.id ?? null);
      setStage('submitted');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  function answer(qid: string, v: string | number) { setAnswers((a) => ({ ...a, [qid]: v })); }
  function clearAnswer(qid: string) { setAnswers((a) => { const n = { ...a }; delete n[qid]; return n; }); }

  // track visited questions for the palette's "not visited" state
  useEffect(() => {
    if (stage !== 'exam' && stage !== 'check') return;
    setVisited((v) => (v.has(cur) ? v : new Set(v).add(cur)));
  }, [cur, stage]);

  // ---------------- find ----------------
  if (stage === 'find') {
    return (
      <div className="mx-auto max-w-md space-y-5">
        {/* Page head — registry rule */}
        <div>
          <div className="registry-eyebrow">Candidate · Find exam</div>
          <h1 className="registry-title mt-1 font-display text-[34px]">Enter your course code</h1>
          <p className="mt-1 text-sm text-ink2">Find your scheduled exam, check the details, then start when ready.</p>
          <div className="registry-rule" />
        </div>
        <Card>
          <CardContent className="space-y-3 p-5">
            <div className="grid gap-1.5">
              <Label htmlFor="course-code">Course code</Label>
              <Input
                id="course-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') find(); }}
                placeholder="e.g. CSC 201"
                className="tnum font-mono"
                autoComplete="off"
              />
            </div>
            {error && <div role="alert" className="border-l-2 border-ink bg-white py-2 pl-3 pr-2 text-sm text-ink">{error}</div>}
            <Button variant="accent" onClick={find} className="w-full sm:w-auto">Find exam</Button>
          </CardContent>
        </Card>
        {/* check results after release */}
        {exam && released && stage === 'find' && <ReleasedResults exam={exam} submissions={mySubmissions} />}
      </div>
    );
  }

  if (!exam) return null;

  // ---------------- instructions ----------------
  if (stage === 'instructions') {
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        {/* Page head — registry rule */}
        <div>
          <div className="registry-eyebrow">Candidate · Instructions · <span className="tnum">{exam.courseCode}</span></div>
          <h1 className="registry-title mt-1 font-display text-[34px]">{exam.title}</h1>
          <p className="mt-1 text-sm text-ink2">Read what to expect, then start. Your answers auto-submit when time runs out.</p>
          <div className="registry-rule" />
        </div>
        <div className="card card-pad">
          <h2 className="font-display text-lg font-semibold">What to expect</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-ink2">
            <li>Course: <strong className="tnum font-mono">{exam.courseCode}</strong></li>
            <li>Duration: <strong className="tnum">{exam.durationMin} minutes</strong></li>
            <li>Questions: <strong className="tnum">{questions.length}</strong></li>
            <li>A countdown timer runs; your answers <strong>auto-submit</strong> when time runs out.</li>
            <li>You answer <strong>one question at a time</strong> — jump anywhere with the question palette, then review everything before submitting.</li>
            <li>Theory answers are saved for the lecturer to review and mark.</li>
            <li><strong>You can&apos;t see answers or results until the lecturer releases them.</strong></li>
          </ul>
          {released ? (
            <p className="mt-4 border-l-2 border-emerald bg-white py-2 pl-3 text-sm text-ink2">Results are out for this exam — see them below. No new submissions.</p>
          ) : (
            <Button variant="accent" size="lg" onClick={start} className="mt-4 w-full sm:w-auto"><span aria-hidden="true"><HIcon icon={PlayIcon} size={16} /></span>Start Exam</Button>
          )}
        </div>
        {released && <ReleasedResults exam={exam} submissions={mySubmissions} />}
      </div>
    );
  }

  // ---------------- exam + review ----------------
  const q = questions[cur];
  const isAnswered = (id: string) => {
    const v = answers[id];
    return v !== undefined && (typeof v === 'number' || String(v).trim() !== '');
  };
  const answeredCount = questions.filter((x) => isAnswered(x.id)).length;
  const unansweredCount = questions.length - answeredCount;

  // palette status: answered > seen-but-empty > never-opened
  function qStatus(i: number): 'answered' | 'seen' | 'fresh' {
    const id = questions[i]?.id ?? '';
    if (isAnswered(id)) return 'answered';
    return visited.has(i) ? 'seen' : 'fresh';
  }

  function jumpTo(i: number) {
    setCur(Math.max(0, Math.min(questions.length - 1, i)));
    setStage('exam');
  }

  // ---------------- review (check) ----------------
  if (stage === 'check' && exam) {
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <div>
          <div className="registry-eyebrow">Candidate · Review answers</div>
          <h1 className="registry-title mt-1 text-[28px]">Check before you submit</h1>
          <p className="mt-1 text-sm text-ink2">
            {unansweredCount === 0
              ? 'Everything is answered. Submit when ready.'
              : `${unansweredCount} unanswered — tap to jump back, or submit as-is.`}{' '}
            <span className="tnum whitespace-nowrap font-mono text-xs text-muted-foreground">{fmt(remaining)} left</span>
          </p>
          <div className="registry-rule" />
        </div>

        <div className="card divide-y divide-line overflow-hidden">
          {questions.map((question, i) => {
            const done = isAnswered(question.id);
            return (
              <button
                key={question.id}
                onClick={() => jumpTo(i)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-paper"
              >
                <span className={cn(
                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-[13px] font-semibold',
                  done ? 'bg-emerald text-white' : 'border border-line text-muted-foreground'
                )} aria-hidden>
                  {done ? <HIcon icon={Tick01Icon} size={14} /> : i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">Q{i + 1} · {question.type === 'mcq' ? 'Multiple choice' : 'Theory'}</span>
                  <span className="block truncate text-xs text-muted-foreground">{question.text}</span>
                </span>
                <span className="shrink-0 text-xs font-medium text-muted-foreground">{done ? 'Answered' : 'Unanswered'}</span>
                <span aria-hidden className="shrink-0 text-muted-foreground"><HIcon icon={ArrowRight01Icon} size={14} /></span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button variant="outline" onClick={() => setStage('exam')}><span aria-hidden="true"><HIcon icon={ArrowLeft01Icon} size={16} /></span>Back to questions</Button>
          <Button variant="accent" size="lg" onClick={() => setConfirmSubmit(true)}><span aria-hidden="true"><HIcon icon={Tick01Icon} size={16} /></span>Submit exam</Button>
        </div>

        {confirmSubmit && (
          <Modal
            title="Submit exam?"
            onClose={() => setConfirmSubmit(false)}
            footer={
              <>
                <Button variant="outline" onClick={() => setConfirmSubmit(false)}>Keep answering</Button>
                <Button variant="accent" onClick={() => { setConfirmSubmit(false); void doSubmit(); }} disabled={submitting}>{submitting ? 'Scoring…' : 'Confirm submit'}</Button>
              </>
            }
          >
            <p className="text-sm text-ink2">Once confirmed, your answers are locked.</p>
            <ul className="mt-3 space-y-1 text-sm">
              <li>Answered: <strong className="tnum font-mono">{answeredCount}</strong> / {questions.length}</li>
              <li>Unanswered: <strong className={cn('tnum font-mono', unansweredCount ? 'text-ink' : '')}>{unansweredCount}</strong></li>
            </ul>
          </Modal>
        )}
      </div>
    );
  }

  // ---------------- submitted (receipt — never dump to landing) ----------------
  if (stage === 'submitted' && exam) {
    const receipt = submissions.find((s) => s.id === submittedId) ?? mySubmissions[0];
    const obj = receipt?.objectiveScore ?? 0;
    const objTotal = receipt?.objectiveTotal ?? exam.questions.filter((x) => x.type === 'mcq').reduce((s, x) => s + (x.marks || 0), 0);
    const theoryQs = exam.questions.filter((x) => x.type === 'theory');
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <div>
          <div className="registry-eyebrow">Candidate · Receipt</div>
          <h1 className="registry-title mt-1 font-display text-[34px]">Submission received</h1>
          <p className="mt-1 text-sm text-ink2">Your answers are locked. Results appear here after the lecturer releases them.</p>
          <div className="registry-rule" />
        </div>
        <div className="card card-pad border-l-2 border-l-emerald">
          <div className="tnum font-mono text-xs text-muted-foreground">Time-stamped submission receipt</div>
          <div className="mt-1"><span className="stamp">{receipt?.id ?? submittedId ?? '—'}</span></div>
          <div className="tnum mt-1 font-mono text-xs text-muted-foreground">{receipt ? new Date(receipt.submittedAt).toLocaleString() : ''}</div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="card card-pad">
            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Objective score</div>
            <div className="tnum mt-1 font-display text-3xl font-semibold text-ink">{obj} <span className="text-base font-normal text-muted-foreground">/ {objTotal}</span></div>
            <div className="mt-1 text-xs text-muted-foreground">shown immediately</div>
          </div>
          <div className="card card-pad">
            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Theory score</div>
            <div className="mt-1 text-lg font-semibold text-ink">Pending lecturer review{theoryQs.length === 0 ? ' — no theory in this exam.' : '.'}</div>
          </div>
        </div>
        <Button variant="outline" onClick={() => { logout(); navigate('/'); }} className="w-full sm:w-auto">Done</Button>
      </div>
    );
  }

  // ---------------- exam ----------------
  return (    <div className="mx-auto max-w-5xl space-y-4">
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-4">
          {q && <QuestionBlock q={q} index={cur} answers={answers} answer={answer} onClear={clearAnswer} remaining={remaining} />}
          {submitting && (
            <div role="status" className="card flex items-center gap-2 p-4 text-sm text-ink2">
              <span className="status-dot animate-pulse bg-emerald" aria-hidden />
              Scoring theory answers with SBERT — suggested marks are being computed…
            </div>
          )}

          {/* Inline navigation — directly under the question, no floating bars */}
          {q && (
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" onClick={() => { if (cur === 0) setStage('instructions'); else setCur((c) => Math.max(0, c - 1)); }}><span aria-hidden="true"><HIcon icon={ArrowLeft01Icon} size={16} /></span>Prev</Button>
              {cur >= questions.length - 1 ? (
                <Button variant="accent" className="sm:ml-auto" onClick={() => setStage('check')}>Review &amp; submit</Button>
              ) : (
                <Button variant="outline" className="sm:ml-auto" onClick={() => setCur((c) => Math.min(questions.length - 1, c + 1))}>Next<span aria-hidden="true"><HIcon icon={ArrowRight01Icon} size={16} /></span></Button>
              )}
            </div>
          )}
        </div>

        {/* Timer + palette — one command column on the palette side */}
        <aside className="hidden lg:block">
          <div className="card space-y-4 p-4">
            <div>
              <div className="registry-eyebrow">Time left</div>
              <div className="tnum font-mono text-[34px] font-semibold leading-tight tracking-tight text-ink" role="timer" aria-label={`Time remaining ${fmt(remaining)}`}>
                {fmt(remaining)}
              </div>
              {remaining <= 300 && <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-ink"><span className="status-dot animate-pulse bg-ink" aria-hidden />Low time — auto-submit at zero.</div>}
            </div>
            <div>
              <div className="registry-eyebrow">Question palette</div>
              <div className="tnum mt-1 font-mono text-xs text-muted-foreground">{answeredCount} of {questions.length} answered</div>
            </div>
            <PaletteGrid questions={questions} statusOf={qStatus} cur={cur} onJump={jumpTo} />
            <Button variant="accent" className="w-full" onClick={() => setStage('check')}>Review &amp; submit</Button>
          </div>
        </aside>
      </div>

    </div>
  );
}

function PaletteGrid({ questions, statusOf, cur, onJump }: {
  questions: ExamQuestion[];
  statusOf: (i: number) => 'answered' | 'seen' | 'fresh';
  cur: number;
  onJump: (i: number) => void;
}) {
  return (
    <div className="grid grid-cols-5 gap-2" role="group" aria-label="Question palette">
      {questions.map((question, i) => {
        const st = statusOf(i);
        const current = i === cur;
        return (
          <button
            key={question.id}
            onClick={() => onJump(i)}
            aria-label={`Question ${i + 1}${st === 'answered' ? ', answered' : st === 'seen' ? ', unanswered' : ', not visited'}${current ? ', current' : ''}`}
            className={cn(
              'flex h-11 items-center justify-center rounded-[10px] border font-mono text-sm font-semibold transition-colors',
              st === 'answered'
                ? 'border-emerald bg-emerald text-white'
                : st === 'seen'
                    ? 'border-line bg-white text-ink2 hover:border-ink2'
                    : 'border-line bg-paper text-muted-foreground hover:border-ink2',
              current && st === 'answered' && 'ring-2 ring-ink/30',
              current && st !== 'answered' && 'ring-2 ring-[#0E7C5B]/50'
            )}
          >
            {i + 1}
          </button>
        );
      })}
    </div>
  );
}

function QuestionBlock({ q, index, answers, answer, onClear, remaining }: { q: ExamQuestion; index: number; answers: Record<string, string | number>; answer: (id: string, v: string | number) => void; onClear: (id: string) => void; remaining: number }) {
  const selected = answers[q.id];
  const answered = selected !== undefined && (typeof selected === 'number' || String(selected).trim() !== '');
  return (
    <div className="card card-pad p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <div className="registry-eyebrow">Q{index + 1} · {q.type === 'mcq' ? 'Multiple choice' : 'Theory'}</div>
        <span className="flex items-center gap-2">
          {answered && (
            <button onClick={() => onClear(q.id)} className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-ink hover:underline">Clear</button>
          )}
          <span className="tnum whitespace-nowrap rounded-full border border-line bg-white px-2 py-0.5 font-mono text-[11px] text-muted-foreground">{q.marks} mark{q.marks === 1 ? '' : 's'}</span>
          <span className="tnum font-mono text-sm font-semibold text-ink lg:hidden" role="timer" aria-label={`Time remaining ${fmt(remaining)}`}>{fmt(remaining)}</span>
        </span>
      </div>
      <div className="mt-1.5 text-[17px] font-medium leading-relaxed text-ink">{q.text}</div>
      {q.type === 'mcq' ? (
        <div className="mt-4 space-y-2" role="radiogroup" aria-label={`Question ${index + 1} options`}>
          {(q.options ?? []).map((opt, oi) => {
            const checked = selected === oi;
            return (
              <label
                key={oi}
                className={cn(
                  'group flex cursor-pointer items-center gap-3 rounded-[12px] border p-3.5 text-[15px] transition-all',
                  'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#0E7C5B]/40',
                  checked ? 'border-emerald bg-[#ECFDF3] shadow-registry' : 'border-line bg-white hover:border-slate-300 hover:bg-paper'
                )}
              >
                <input type="radio" name={q.id} checked={checked} onChange={() => answer(q.id, oi)} className="sr-only" aria-label={`Option ${'ABCD'[oi]}`} />
                <span
                  aria-hidden
                  className={cn(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border font-mono text-[13px] font-semibold transition-colors',
                    checked ? 'border-emerald bg-emerald text-white' : 'border-line text-muted-foreground group-hover:border-slate-400 group-hover:text-ink2'
                  )}
                >
                  {'ABCD'[oi] ?? oi + 1}
                </span>
                <span className="flex-1">{opt}</span>
                {checked && <span aria-hidden className="shrink-0 text-emerald"><HIcon icon={Tick01Icon} size={16} /></span>}
              </label>
            );
          })}
        </div>
      ) : (
        <div className="mt-4">
          <Label htmlFor={`student-answer-${q.id}`} className="sr-only">Your answer for question {index + 1}</Label>
          <Textarea
            id={`student-answer-${q.id}`}
            value={(answers[q.id] as string) ?? ''}
            onChange={(e) => answer(q.id, e.target.value)}
            rows={5}
            placeholder="Type your answer…"
          />
        </div>
      )}
    </div>
  );
}

function ReleasedResults({ exam, submissions }: { exam: Exam; submissions: ReturnType<typeof useExams>['submissions'] }) {
  return (
    <div className="card card-pad space-y-3">
      <h2 className="font-display text-lg font-semibold">Results released</h2>
      <p className="text-sm text-ink2">The lecturer has released results for <strong>{exam.title}</strong>.</p>
      {submissions.length === 0 ? <EmptyState art="results" title="No submission to show." /> : submissions.slice(0, 1).map((s) => {
        const theoryQs = exam.questions.filter((qt) => qt.type === 'theory');
        const theoryTotal = theoryQs.reduce((sum, t) => sum + (s.theoryMarks[t.id] ?? 0), 0);
        const maxTotal = s.objectiveTotal + theoryQs.reduce((sum, t) => sum + t.marks, 0);
        return (
          <div key={s.id} className="rounded-[10px] border border-line p-3 text-sm">
            <div className="tnum font-mono text-xs text-muted-foreground">Total <strong className="text-base text-ink">{s.objectiveScore + theoryTotal} / {maxTotal}</strong></div>
            <div className="mt-1">Objective: <strong className="tnum font-mono">{s.objectiveScore} / {s.objectiveTotal}</strong></div>
            {theoryQs.map((tq) => (
              <div key={tq.id} className="mt-2 border-t border-line pt-2">
                Theory “{tq.text}”: mark <strong className="tnum font-mono">{s.theoryMarks[tq.id] ?? '—'} / {tq.marks}</strong>
                <div className="mt-0.5 text-xs text-muted-foreground">your answer: {(s.answers[tq.id] as string) || '(empty)'}</div>
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}
