import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useStore } from '../store';
import { useToast } from '../components/Toast';
import Modal from '../components/Modal';
import WordCounter from '../components/WordCounter';
import { wordCount } from '../scoring';
import { DRAFT_KEY, loadJSON, saveJSON, removeKey } from '../storage';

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

  return (
    <div className={contrast ? 'contrast-high' : ''} style={{ fontSize: `${textSize}px` }}>
      {powerLost && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black text-white">
          <div className="text-4xl font-bold">⚡ Power lost</div>
          <div className="mt-2 text-gray-300">Restoring session…</div>
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm">
        <span className="font-mono text-navy">LASU/DEMO/001</span>
        <span className="font-mono text-lg font-semibold text-navy">⏱ {fmt(remaining)}</span>
        <span className="text-gray-600">{saving ? 'Saving…' : `Saved ✓ ${savedAt || fmtClock()}`}</span>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-xs text-gray-500">Text size</span>
        <button onClick={() => setTextSize((s) => Math.max(12, s - 2))} className="rounded border px-2" aria-label="Smaller text">A−</button>
        <button onClick={() => setTextSize(16)} className="rounded border px-2" aria-label="Reset text size">A</button>
        <button onClick={() => setTextSize((s) => Math.min(28, s + 2))} className="rounded border px-2" aria-label="Larger text">A+</button>
        <button onClick={() => setContrast((c) => !c)} className="rounded border px-2" aria-pressed={contrast}>High contrast</button>
        <button onClick={simulatePowerFailure} className="ml-auto rounded border border-red-300 px-2 text-red-700 hover:bg-red-50">Simulate power failure</button>
      </div>

      {/* Question navigator */}
      <div className="mb-4 flex flex-wrap gap-1">
        {questions.map((x, i) => (
          <button
            key={x.id}
            onClick={() => setCurrent(i)}
            className={`h-8 w-8 rounded text-xs font-medium ${
              i === current ? 'bg-navy text-white'
                : answered(x.id) ? 'bg-teal/20 text-teal border border-teal'
                  : 'bg-gray-100 text-gray-600'
            }`}
            aria-label={`Question ${i + 1} ${answered(x.id) ? 'answered' : 'unanswered'}`}
          >
            {i + 1}
          </button>
        ))}
      </div>

      <div className="mb-1 text-xs uppercase tracking-wide text-gray-400">
        {inSectionB ? 'Section B — Theory' : 'Section A — Objective'}
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-5">
        <div className="flex items-start justify-between">
          <h2 className="text-lg font-medium text-navy">Q{current + 1}. {q?.text}</h2>
          <span className="shrink-0 text-sm text-gray-500">{q?.marks} mark{q?.marks === 1 ? '' : 's'}</span>
        </div>

        {q?.type === 'mcq' ? (
          <div className="mt-4 space-y-2">
            {(q.options ?? []).map((opt, i) => (
              <label key={i} className="flex items-center gap-2 rounded border border-gray-200 p-2 hover:bg-gray-50">
                <input
                  type="radio"
                  name={q.id}
                  checked={answers[q.id] === i}
                  onChange={() => onChangeAnswer(q.id, i)}
                />
                <span>{opt}</span>
              </label>
            ))}
          </div>
        ) : (
          <div className="mt-4">
            <textarea
              value={(answers[q?.id ?? ''] as string) ?? ''}
              onChange={(e) => onChangeAnswer(q!.id, e.target.value)}
              rows={8}
              placeholder="Type your answer… (plain text)"
              className="w-full rounded border border-gray-300 p-3 text-base leading-relaxed"
            />
            <div className="mt-1 flex justify-between">
              <WordCounter count={wordCount((answers[q?.id ?? ''] as string) ?? '')} />
              <span className="text-xs text-gray-400">Saved ✓ {savedAt || fmtClock()}</span>
            </div>
          </div>
        )}

        <div className="mt-5 flex justify-between">
          <button onClick={() => setCurrent((c) => Math.max(0, c - 1))} disabled={current === 0} className="rounded border px-4 py-1.5 disabled:opacity-40">Previous</button>
          <button onClick={() => setCurrent((c) => Math.min(questions.length - 1, c + 1))} disabled={current === questions.length - 1} className="rounded border px-4 py-1.5 disabled:opacity-40">Next</button>
        </div>
      </div>

      <div className="mt-4 flex justify-end">
        <button onClick={() => setShowSubmit(true)} className="rounded-lg bg-teal px-5 py-2.5 font-medium text-white hover:opacity-90">Submit</button>
      </div>

      {showSubmit && (
        <Modal
          title="Submit exam?"
          onClose={() => setShowSubmit(false)}
          footer={
            <>
              <button onClick={() => setShowSubmit(false)} className="rounded border px-4 py-1.5">Cancel</button>
              <button onClick={() => { setShowSubmit(false); void doSubmit(); }} className="rounded bg-teal px-4 py-1.5 text-white">Confirm submit</button>
            </>
          }
        >
          <p className="text-sm text-gray-700">Once confirmed, your answers are locked.</p>
          <ul className="mt-3 space-y-1 text-sm">
            <li>Answered: <strong>{answeredCount}</strong> / {questions.length}</li>
            <li>Unanswered: <strong className={unansweredCount ? 'text-amber-700' : ''}>{unansweredCount}</strong></li>
          </ul>
        </Modal>
      )}
    </div>
  );
}
