import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import StatusBadge from '../components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import EmptyState from '../components/EmptyState';
import { CANDIDATE_SCRIPT_ID } from '../seed/scripts';
import { useExams } from '../examStore';
import { isOngoing } from '../examTypes';
import type { ScriptStatus } from '../types';

// Simplified lecturer dashboard (spec §6.6 trimmed per request):
// show ONLY the candidate evaluation that was actually run, with its script ID.
// Logic unchanged — restyled to the Senate Registry system.
export default function LecturerDashboard() {
  const { scripts, scoresFor, objectiveScore, theoryQuestions, scriptStatus } = useStore();
  const navigate = useNavigate();
  const { exams, submissions } = useExams();

  const theoryMax = theoryQuestions.reduce((s, q) => s + q.marks, 0);

  // Ongoing = published + now between startAt and endAt.
  const now = new Date();
  const ongoing = exams.filter((e) => isOngoing(e, now));

  // Only the candidate evaluation I run — not seed scripts.
  const mine = scripts.filter((s) => s.id === CANDIDATE_SCRIPT_ID || s.submittedByCandidate);

  // Unified marking queue: new exam-builder submissions first, then seed-flow scripts.
  // A submission counts as reviewed once every theory question has a final mark.
  function examStatus(subId: string): ScriptStatus {
    const sub = submissions.find((x) => x.id === subId);
    const exam = exams.find((x) => x.id === sub?.examId);
    const theoryQs = (exam?.questions ?? []).filter((q) => q.type === 'theory');
    if (!sub || theoryQs.length === 0) return 'auto';
    if (theoryQs.every((q) => sub.theoryMarks[q.id] != null)) return 'reviewed';
    const sug = theoryQs.map((q) => sub.suggestions?.[q.id]).filter((x) => x != null);
    if (sug.some((x) => x!.status === 'flagged')) return 'flagged';
    return 'review';
  }

  function examTheorySuggested(subId: string): { suggested: number; max: number } {
    const sub = submissions.find((x) => x.id === subId);
    const exam = exams.find((x) => x.id === sub?.examId);
    const theoryQs = (exam?.questions ?? []).filter((q) => q.type === 'theory');
    return {
      suggested: theoryQs.reduce((sum, q) => sum + (sub?.theoryMarks[q.id] ?? sub?.suggestions?.[q.id]?.suggested ?? 0), 0),
      max: theoryQs.reduce((sum, q) => sum + q.marks, 0),
    };
  }

  const queueEmpty = mine.length === 0 && submissions.length === 0;
  const queueTotal = mine.length + submissions.length;

  function fmtLeft(endAt: string, nowMs: number): string {
    const mins = Math.max(0, Math.ceil((new Date(endAt).getTime() - nowMs) / 60000));
    if (mins < 60) return `${mins} minute${mins === 1 ? '' : 's'} left`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m === 0 ? `${h} hr left` : `${h} hr ${m} min left`;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      {/* Page head — the queue at a glance */}
      <div>
        <div className="registry-eyebrow">Lecturer · Queue · CSC 201</div>
        <h1 className="registry-title mt-1 text-[34px]">Marking queue</h1>
        <p className="mt-1 text-[15px] text-ink2">
          {queueEmpty
            ? 'Nothing waiting — when a candidate finishes, their script lands here.'
            : `${queueTotal} script${queueTotal === 1 ? '' : 's'} waiting — review each, then release.`}
        </p>
        <div className="registry-rule" />
        <p className="mt-3 border-l-2 border-ink pl-3 text-[13px] text-ink2">
          Suggested marks are advisory. Final marks are set by the lecturer. Blind marking — no candidate names.
        </p>
      </div>

      {/* Ongoing exam + Create Exam */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
          {ongoing.length > 0 ? (
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 font-semibold">
                <span className="status-dot bg-emerald" aria-hidden />
                Ongoing exam
              </div>
              <ul className="mt-2 space-y-2">
                {ongoing.map((e) => (
                  <li key={e.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                    <span>
                      <strong className="text-ink">{e.courseCode} — {e.title}</strong>
                      <span className="tnum mt-0.5 block font-mono text-xs text-muted-foreground">
                        ends {new Date(e.endAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} · {fmtLeft(e.endAt, now.getTime())}
                      </span>
                    </span>
                    <Button variant="outline" size="sm" onClick={() => navigate(`/lecturer/exams`, { state: { view: e.id } })}>View</Button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No ongoing exam</p>
          )}
          <Button onClick={() => navigate('/lecturer/exams/new')} className="max-[480px]:w-full">
            Create Exam
          </Button>
        </CardContent>
      </Card>

      {queueEmpty ? (
        <EmptyState
          art="queue"
          title="No scripts in the queue"
          action={
            <>
              <Button variant="outline" asChild>
                <Link to="/pipeline">See how scoring works</Link>
              </Button>
            </>
          }
        >
          When a candidate finishes an exam, their <strong>script ID</strong> appears here.
          Ask a candidate to complete the evaluation, then review it.
        </EmptyState>
      ) : (
        <>
          {submissions.map((s) => {
            const exam = exams.find((x) => x.id === s.examId);
            const th = examTheorySuggested(s.id);
            const status = examStatus(s.id);
            const totalMax = s.objectiveTotal + th.max;
            return (
              <Card key={s.id}>
                <CardContent className="p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="registry-eyebrow">Script ID · {exam?.courseCode ?? s.courseCode}</div>
                      <div className="mt-1"><span className="stamp">{s.id}</span></div>
                      <div className="tnum mt-1 text-xs text-muted-foreground">
                        {exam?.title ?? ''}{s.submittedAt ? ` · ${new Date(s.submittedAt).toLocaleString()}` : ''}
                      </div>
                    </div>
                    <StatusBadge status={status} />
                  </div>

                  <div className="tnum mt-4 flex items-end gap-2">
                    <span className="font-display text-[44px] font-bold leading-none tracking-tight">
                      {s.objectiveScore + th.suggested}
                    </span>
                    <span className="pb-1 font-mono text-sm text-muted-foreground">/ {totalMax} suggested</span>
                  </div>
                  <div className="tnum mt-1 font-mono text-xs text-muted-foreground">
                    Objective {s.objectiveScore} / {s.objectiveTotal} · Theory {th.suggested} / {th.max}
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-2">
                    <Button variant="accent" size="lg" onClick={() => navigate('/lecturer/exams')} className="max-[480px]:w-full">
                      Review {s.id}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
          {mine.map((s) => {
          const scs = scoresFor(s.id);
          const theorySuggested = scs.reduce((sum, x) => sum + (x.final ?? x.suggested), 0);
          const status = scriptStatus(s.id);
          return (
            <Card key={s.id}>
              <CardContent className="p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="registry-eyebrow">Script ID</div>
                    <div className="mt-1"><span className="stamp">{s.id}</span></div>
                  </div>
                  <StatusBadge status={status} />
                </div>

                <div className="tnum mt-4 flex items-end gap-2">
                  <span className="font-display text-[44px] font-bold leading-none tracking-tight">
                    {objectiveScore(s) + theorySuggested}
                  </span>
                  <span className="pb-1 font-mono text-sm text-muted-foreground">/ 35 suggested</span>
                </div>
                <div className="tnum mt-1 font-mono text-xs text-muted-foreground">
                  Objective {objectiveScore(s)} / 5 · Theory {theorySuggested} / {theoryMax}
                  {s.submittedAt ? ` · ${new Date(s.submittedAt).toLocaleString()}` : ''}
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <Button variant="accent" size="lg" onClick={() => navigate(`/lecturer/review/${s.id}`)} className="max-[480px]:w-full">
                    Review {s.id}
                  </Button>
                  <Button variant="outline" asChild className="max-[480px]:w-full">
                    <Link to="/lecturer/results">Results &amp; release</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
        </>
      )}
    </div>
  );
}
