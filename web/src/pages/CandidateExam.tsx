import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useStore } from '../store';
import { useToast } from '../components/Toast';
import Modal from '../components/Modal';
import HIcon from '../components/HIcon';
import { ArrowLeft01Icon, ArrowRight01Icon, Tick01Icon, ZapIcon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import WordCounter from '../components/WordCounter';
import { wordCount } from '../scoring';
import { DRAFT_KEY, loadJSON, saveJSON, removeKey } from '../storage';
import { cn } from '@/lib/utils';

const POWER_FLAG = 'scribe.powerLost';

interface Draft {
  answers: Record<string, string | number>;
  current: number;
  remaining: number;
  total: number;
  textSize: number;
  contrast: boolean;
}

function fmt(sec: number): string {
  const m = Math.max(0, Math.floor(sec / 60));
  const s = Math.max(0, sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
function fmtClock(d = new Date()): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
}

export default function CandidateExam() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { objectiveQuestions, theoryQuestions, submitCandidate, addAudit } = useStore();
  const { toast } = useToast();

  const questions = useMemo(() => [...objectiveQuestions, ...theoryQuestions], [objectiveQuestions, theoryQuestions]);
  const totalSecParam = (Number(params.get('timer')) || 30) * 60;

  const savedDraft = loadJSON<Draft | null>(DRAFT_KEY, null);
  const [answers, setAnswers] = useState<Record<string, string | number>>(savedDraft?.answers ?? {});
  const [current, setCurrent] = useState(savedDraft?.current ?? 0);
  const [total] = useState(savedDraft?.total ?? totalSecParam);
  const [remaining, setRemaining] = useState(savedDraft?.remaining ?? totalSecParam);
  const [textSize, setTextSize] = useState(savedDraft?.textSize ?? 16);
  const [contrast, setContrast] = useState(savedDraft?.contrast ?? false);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string>('');
  const [powerLost, setPowerLost] = useState(false);
  const [showSubmit, setShowSubmit] = useState(false);
  const [locked, setLocked] = useState(false);

  const answersRef = useRef(answers); answersRef.current = answers;
  const remainingRef = useRef(remaining); remainingRef.current = remaining;
  const currentRef = useRef(current); currentRef.current = current;
  const lockedRef = useRef(locked); lockedRef.current = locked;
  const submittingRef = useRef(false);

  const persist = useCallback((a: Record<string, string | number>, rem: number, cur: number) => {
    const draft: Draft = { answers: a, current: cur, remaining: rem, total, textSize, contrast };
    saveJSON(DRAFT_KEY, draft);
  }, [total, textSize, contrast]);

  // power-failure recovery on mount
  useEffect(() => {
    if (sessionStorage.getItem(POWER_FLAG)) {
      sessionStorage.removeItem(POWER_FLAG);
      toast('Session recovered. No answers lost.', 'success');
      addAudit('autosave recovery', 'LASU/DEMO/001', 'Restored answers and remaining time after power loss');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // countdown timer + autosave every 5s
  useEffect(() => {
    const id = setInterval(() => {
      setRemaining((r) => {
        const n = Math.max(0, r - 1);
        persist(answersRef.current, n, currentRef.current);
        if (n === 0 && !submittingRef.current && !lockedRef.current) void doSubmit();
        return n;
      });
    }, 1000);
    const save5 = setInterval(() => { setSaving(true); persist(answersRef.current, remainingRef.current, currentRef.current); setSaving(false); setSavedAt(fmtClock()); }, 5000);
    return () => { clearInterval(id); clearInterval(save5); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // persist text size / contrast changes
  useEffect(() => { persist(answers, remaining, current); }, [textSize, contrast]); // eslint-disable-line react-hooks/exhaustive-deps

  const saveDebounce = useRef<number | undefined>(undefined);
  function onChangeAnswer(qid: string, value: string | number) {
    setAnswers((a) => {
      const next = { ...a, [qid]: value };
      answersRef.current = next;
      setSaving(true);
      window.clearTimeout(saveDebounce.current);
      saveDebounce.current = window.setTimeout(() => {
        persist(next, remainingRef.current, currentRef.current);
        setSaving(false); setSavedAt(fmtClock());
      }, 1000); // autosave on 1s typing pause
      return next;
    });
  }

  async function doSubmit() {
    if (submittingRef.current || lockedRef.current) return;
    submittingRef.current = true;
    setLocked(true);
    try {
      await submitCandidate(answersRef.current);
      removeKey(DRAFT_KEY);
      navigate('/candidate/submitted');
    } finally {
      submittingRef.current = false;
    }
  }

  function simulatePowerFailure() {
    persist(answersRef.current, remainingRef.current, currentRef.current);
    setPowerLost(true);
    setTimeout(() => {
      sessionStorage.setItem(POWER_FLAG, '1');
      window.location.reload();
    }, 3000);
  }

  const q = questions[current];
  const answered = (id: string) => {
    const v = answers[id];
    if (v === undefined) return false;
    return typeof v === 'number' ? true : String(v).trim() !== '';
  };
  const answeredCount = questions.filter((x) => answered(x.id)).length;
  const unansweredCount = questions.length - answeredCount;
  const inSectionB = current >= objectiveQuestions.length;
  const lowTime = remaining <= 300;

  return (
    <div className={contrast ? 'contrast-high' : ''} style={{ fontSize: `${textSize}px` }}>
      {powerLost && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-ink text-white">
          <div className="flex items-center gap-2 text-4xl font-bold"><span aria-hidden="true"><HIcon icon={ZapIcon} size={32} /></span>Power lost</div>
          <div className="mt-2 text-white/70">Restoring session…</div>
        </div>
      )}

      {/* Timer-as-hero header — sticky, countdown dominant, chrome recedes */}
      <div className="card sticky top-[64px] z-30 px-4 py-3 shadow-registry">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <span className="stamp">LASU/DEMO/001</span>
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className={cn('status-dot', saving ? 'bg-slate-400' : 'bg-emerald')} aria-hidden />
            {saving ? 'Saving…' : (<span className="flex items-center gap-1">Saved {savedAt || fmtClock()}<span aria-hidden="true"><HIcon icon={Tick01Icon} size={12} /></span></span>)}
          </span>
        </div>
        <div className="mt-1 text-center">
          <span
            role="timer"
            aria-label={`Time remaining ${fmt(remaining)}`}
            className="tnum font-mono text-5xl font-semibold tracking-tight text-ink tabular-nums"
          >
            {fmt(remaining)}
          </span>
          <div className="mt-0.5 text-xs text-muted-foreground">
            {inSectionB ? 'Section B — Theory' : 'Section A — Objective'}
            <span className="tnum"> · Q{current + 1} of {questions.length}</span>
          </div>
          {lowTime && (
            <div className="mt-1 flex items-center justify-center gap-1.5 text-xs font-semibold text-ink">
              <span className="status-dot animate-pulse bg-ink" aria-hidden />
              Low time — answers auto-submit at zero.
            </div>
          )}
        </div>
        {/* Quiet progress — thin bar, never competes with the question */}
        <div
          className="mt-2 h-1 overflow-hidden rounded-full bg-line"
          role="progressbar"
          aria-valuenow={answeredCount}
          aria-valuemin={0}
          aria-valuemax={questions.length}
          aria-label={`${answeredCount} of ${questions.length} answered`}
        >
          <div
            className="h-full rounded-full bg-emerald transition-all"
            style={{ width: `${questions.length ? (answeredCount / questions.length) * 100 : 0}%` }}
          />
        </div>
      </div>

      {/* Receded controls */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs text-muted-foreground">Text size</span>
        <Button variant="outline" size="sm" onClick={() => setTextSize((s) => Math.max(12, s - 2))} aria-label="Smaller text">A−</Button>
        <Button variant="outline" size="sm" onClick={() => setTextSize(16)} aria-label="Reset text size">A</Button>
        <Button variant="outline" size="sm" onClick={() => setTextSize((s) => Math.min(28, s + 2))} aria-label="Larger text">A+</Button>
        <Button variant={contrast ? 'default' : 'outline'} size="sm" onClick={() => setContrast((c) => !c)} aria-pressed={contrast}>High contrast</Button>
        <Button variant="outline" size="sm" onClick={simulatePowerFailure} className="ml-auto">Simulate power failure</Button>
      </div>

      {/* Quiet navigator — numbered dots, hairline at rest */}
      <nav className="mt-3 flex flex-wrap gap-1.5" aria-label="Question navigator">
        {questions.map((x, i) => {
          const isCurrent = i === current;
          const isAnswered = answered(x.id);
          return (
            <button
              key={x.id}
              onClick={() => setCurrent(i)}
              aria-label={`Question ${i + 1} ${isAnswered ? 'answered' : 'unanswered'}`}
              aria-current={isCurrent ? 'true' : undefined}
              className={cn(
                'tnum h-8 w-8 rounded-[8px] border font-mono text-xs transition-colors',
                isCurrent && 'ring-2 ring-emerald ring-offset-2 ring-offset-paper',
                isAnswered
                  ? 'border-ink bg-ink font-semibold text-white'
                  : 'border-line bg-white text-muted-foreground hover:border-ink2 hover:text-ink2'
              )}
            >
              {i + 1}
            </button>
          );
        })}
      </nav>

      {/* Question card — the most whitespace on the page */}
      <div className="card mt-3 p-6 shadow-lift sm:p-8">
        <div className="registry-eyebrow">{inSectionB ? 'Section B — Theory' : 'Section A — Objective'}</div>
        <div className="mt-2 flex items-start justify-between gap-3">
          <h2 className="text-xl font-medium leading-relaxed text-ink">Q{current + 1}. {q?.text}</h2>
          <span className="tnum shrink-0 font-mono text-xs text-muted-foreground">{q?.marks} mark{q?.marks === 1 ? '' : 's'}</span>
        </div>

        {q?.type === 'mcq' ? (
          <div className="mt-6 space-y-2.5" role="radiogroup" aria-label={`Question ${current + 1} options`}>
            {(q.options ?? []).map((opt, i) => {
              const checked = answers[q.id] === i;
              return (
                <label
                  key={i}
                  className={cn(
                    'flex cursor-pointer items-center gap-3 rounded-[10px] border p-3.5 text-[1em] leading-relaxed transition-colors',
                    checked ? 'border-emerald bg-[#ECFDF3]' : 'border-line bg-white hover:bg-paper'
                  )}
                >
                  <input
                    type="radio"
                    name={q.id}
                    checked={checked}
                    onChange={() => onChangeAnswer(q.id, i)}
                    className="shrink-0"
                  />
                  <span>{opt}</span>
                </label>
              );
            })}
          </div>
        ) : (
          <div className="mt-6">
            <Textarea
              value={(answers[q?.id ?? ''] as string) ?? ''}
              onChange={(e) => onChangeAnswer(q!.id, e.target.value)}
              rows={8}
              placeholder="Type your answer… (plain text)"
              className="leading-relaxed"
              aria-label={`Answer for question ${current + 1}`}
            />
            <div className="mt-2 flex flex-wrap justify-between gap-2">
              <WordCounter count={wordCount((answers[q?.id ?? ''] as string) ?? '')} />
              <span className="tnum flex items-center gap-1 font-mono text-xs text-muted-foreground">Saved {savedAt || fmtClock()}<span aria-hidden="true"><HIcon icon={Tick01Icon} size={12} /></span></span>
            </div>
          </div>
        )}

        <div className="mt-8 flex justify-between gap-2 border-t border-line pt-5">
          <Button variant="outline" onClick={() => setCurrent((c) => Math.max(0, c - 1))} disabled={current === 0}><span aria-hidden="true"><HIcon icon={ArrowLeft01Icon} size={16} /></span>Previous</Button>
          <Button variant="outline" onClick={() => setCurrent((c) => Math.min(questions.length - 1, c + 1))} disabled={current === questions.length - 1}>Next<span aria-hidden="true"><HIcon icon={ArrowRight01Icon} size={16} /></span></Button>
        </div>
      </div>

      <div className="mt-4 flex justify-end">
        <Button variant="accent" size="lg" onClick={() => setShowSubmit} className="w-full sm:w-auto"><span aria-hidden="true"><HIcon icon={Tick01Icon} size={16} /></span>Submit</Button>
      </div>

      {showSubmit && (
        <Modal
          title="Submit exam?"
          onClose={() => setShowSubmit(false)}
          footer={
            <>
              <Button variant="outline" onClick={() => setShowSubmit(false)}>Cancel</Button>
              <Button variant="accent" onClick={() => { setShowSubmit(false); void doSubmit(); }}>Confirm submit</Button>
            </>
          }
        >
          <p className="text-sm text-ink2">Once confirmed, your answers are locked.</p>
          <ul className="mt-3 space-y-1 text-sm text-ink2">
            <li>Answered: <strong className="tnum font-mono">{answeredCount}</strong> / {questions.length}</li>
            <li>Unanswered: <strong className="tnum font-mono">{unansweredCount}</strong></li>
          </ul>
        </Modal>
      )}
    </div>
  );
}
