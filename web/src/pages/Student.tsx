import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useExams } from '../examStore';
import { useStore } from '../store';
import type { Exam, ExamQuestion } from '../examTypes';
import { examPhase, isOngoing } from '../examTypes';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

type Stage = 'find' | 'instructions' | 'exam' | 'check';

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
  const [viewAll, setViewAll] = useState(false);
  const [remaining, setRemaining] = useState(0);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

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
    // block starting after end time
    if (!isOngoing(exam, new Date())) { return; }
    setAnswers({}); setCur(0); setViewAll(false); setSubmittedId(null);
    // countdown = duration, but never past the exam end time (late start cut off at end time)
    const durationSec = exam.durationMin * 60;
    const endMs = new Date(exam.endAt).getTime();
    const untilEndSec = Number.isNaN(endMs) ? durationSec : Math.max(0, Math.floor((endMs - Date.now()) / 1000));
    setRemaining(Math.min(durationSec, untilEndSec)); setStage('exam');
  }

  // countdown + auto-submit
  useEffect(() => {
    if (stage !== 'exam') return;
    const id = setInterval(() => setRemaining((r) => { const n = Math.max(0, r - 1); if (n === 0) { void doSubmit(); } return n; }), 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  async function doSubmit() {
    if (!exam || stage !== 'exam') return;
    const sub = submitExam(exam.id, answers);
    setSubmittedId(sub?.id ?? null);
    // on submit -> logout
    logout();
    navigate('/'); // simplest: logged out; nothing shown until release
    // (results are available later at /student once lecturer releases)
  }

  function answer(qid: string, v: string | number) { setAnswers((a) => ({ ...a, [qid]: v })); }

  // ---------------- find ----------------
  if (stage === 'find') {
    return (
      <div className="mx-auto max-w-md space-y-4">
        <Card>
          <CardHeader><CardTitle>Enter your course code</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <label className="text-sm">Course code
              <input value={code} onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') find(); }} placeholder="e.g. CSC 201" className="mt-1" />
            </label>
            {error && <div className="alert alert-danger">{error}</div>}
            <Button onClick={find}>Find exam</Button>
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
      <div className="mx-auto max-w-2xl space-y-4">
        <Card>
          <CardHeader><CardTitle>{exam.title} <span className="font-mono text-sm text-gray-500">{exam.courseCode}</span></CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <ul className="list-disc space-y-1 pl-5 text-gray-700">
              <li>Course: <strong>{exam.courseCode}</strong></li>
              <li>Duration: <strong>{exam.durationMin} minutes</strong></li>
              <li>Questions: <strong>{questions.length}</strong></li>
              <li>A countdown timer runs; your answers <strong>auto-submit</strong> when time runs out.</li>
              <li>You can answer <strong>one question at a time</strong> or <strong>all on one page</strong>, with next/previous.</li>
              <li>Theory answers are saved for the lecturer to review and mark.</li>
              <li><strong>You can't see answers or results until the lecturer releases them.</strong></li>
            </ul>
            <Button onClick={start}>Start Exam</Button>
          </CardContent>
        </Card>
        {released && <ReleasedResults exam={exam} submissions={mySubmissions} />}
      </div>
    );
  }

  // ---------------- exam ----------------
  const q = questions[cur];
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm">
        <span className="font-medium">{exam.title}</span>
        <span className="font-mono text-lg font-semibold">⏱ {fmt(remaining)}</span>
        <span className="text-gray-500">{cur + 1} / {questions.length}</span>
      </div>

      <div className="flex items-center gap-2 text-sm">
        <Button variant={viewAll ? 'outline' : 'default'} size="sm" onClick={() => setViewAll(false)}>One at a time</Button>
        <Button variant={viewAll ? 'default' : 'outline'} size="sm" onClick={() => setViewAll(true)}>All on one page</Button>
      </div>

      {viewAll ? (
        <div className="space-y-4">{questions.map((question, i) => <QuestionBlock key={question.id} q={question} index={i} answers={answers} answer={answer} />)}</div>
      ) : (
        q && <QuestionBlock q={q} index={cur} answers={answers} answer={answer} />
      )}

      {!viewAll && (
        <div className="flex justify-between">
          <Button variant="outline" disabled={cur === 0} onClick={() => setCur((c) => Math.max(0, c - 1))}>Previous</Button>
          <Button variant="outline" disabled={cur >= questions.length - 1} onClick={() => setCur((c) => Math.min(questions.length - 1, c + 1))}>Next</Button>
        </div>
      )}

      <div className="flex justify-end">
        <Button onClick={() => void doSubmit()}>Submit exam</Button>
      </div>
      {submittedId && null}
    </div>
  );
}

function QuestionBlock({ q, index, answers, answer }: { q: ExamQuestion; index: number; answers: Record<string, string | number>; answer: (id: string, v: string | number) => void }) {
  return (
    <Card>
      <CardContent className="space-y-2 p-4 text-sm">
        <div className="font-medium">Q{index + 1}. {q.text} <span className="text-gray-500">({q.marks} mark{q.marks === 1 ? '' : 's'})</span></div>
        {q.type === 'mcq' ? (
          <div className="space-y-1">
            {(q.options ?? []).map((opt, oi) => (
              <label key={oi} className="flex items-center gap-2"><input type="radio" name={q.id} checked={answers[q.id] === oi} onChange={() => answer(q.id, oi)} />{opt}</label>
            ))}
          </div>
        ) : (
          <textarea value={(answers[q.id] as string) ?? ''} onChange={(e) => answer(q.id, e.target.value)} rows={5} placeholder="Type your answer…" className="w-full" />
        )}
      </CardContent>
    </Card>
  );
}

function ReleasedResults({ exam, submissions }: { exam: Exam; submissions: ReturnType<typeof useExams>['submissions'] }) {
  return (
    <Card>
      <CardHeader><CardTitle>Results released</CardTitle></CardHeader>
      <CardContent className="space-y-2 text-sm">
        <p className="text-gray-600">The lecturer has released results for <strong>{exam.title}</strong>.</p>
        {submissions.length === 0 ? <p className="text-gray-500">No submission to show.</p> : submissions.slice(0, 1).map((s) => (
          <div key={s.id} className="rounded border border-gray-200 p-3">
            <div>Objective: <strong>{s.objectiveScore} / {s.objectiveTotal}</strong></div>
            {exam.questions.filter((q) => q.type === 'theory').map((q) => (
              <div key={q.id} className="mt-1">
                Theory “{q.text}”: mark <strong>{s.theoryMarks[q.id] ?? '—'} / {q.marks}</strong>
                <div className="text-xs text-gray-500">your answer: {(s.answers[q.id] as string) || '(empty)'}</div>
              </div>
            ))}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
