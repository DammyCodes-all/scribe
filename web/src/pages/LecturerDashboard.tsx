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
// Logic unchanged — restyled to a simpler, modern, premium system.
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
    if (mins < 60) return `${mins} min left`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m === 0 ? `${h}h left` : `${h}h ${m}m left`;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Lecturer</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-ink">Marking queue</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {queueEmpty
              ? 'Nothing waiting — scripts appear here when a candidate finishes.'
              : `${queueTotal} waiting — review, then release.`}
          </p>
        </div>
        <Button onClick={() => navigate('/lecturer/exams/new')} className="mt-1 shrink-0">
          Create exam
        </Button>
      </div>

      {/* Ongoing exam */}
      <section aria-label="Ongoing exam">
        <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Ongoing</p>
        {ongoing.length > 0 ? (
          <div className="space-y-3">
            {ongoing.map((e) => (
              <Card key={e.id} className="rounded-2xl border-black/[0.06] shadow-sm">
                <CardContent className="flex items-center justify-between gap-4 p-5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="relative flex h-2 w-2" aria-hidden>
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald opacity-40" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald" />
                      </span>
                      <span className="text-[13px] font-medium text-emerald">
                        Live · {fmtLeft(e.endAt, now.getTime())}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-[17px] font-semibold tracking-tight text-ink">
                      {e.courseCode} — {e.title}
                    </p>
                    <p className="mt-0.5 text-[13px] text-muted-foreground">
                      Ends {new Date(e.endAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="shrink-0"
                    onClick={() => navigate(`/lecturer/exams`, { state: { view: e.id } })}
                  >
                    View
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="rounded-2xl border-dashed border-black/[0.08] bg-white/60 shadow-none">
            <CardContent className="p-5 text-sm text-muted-foreground">No exam is live right now.</CardContent>
          </Card>
        )}
      </section>

      {queueEmpty ? (
        <EmptyState
          art="queue"
          title="No scripts in the queue"
          action={
            <Button variant="outline" asChild>
              <Link to="/pipeline">See how scoring works</Link>
            </Button>
          }
        >
          When a candidate finishes an exam, their <strong>script ID</strong> appears here.
          Ask a candidate to complete the evaluation, then review it.
        </EmptyState>
      ) : (
        <section aria-label="Scripts to mark" className="space-y-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">To mark</p>
          {submissions.map((s) => {
            const exam = exams.find((x) => x.id === s.examId);
            const th = examTheorySuggested(s.id);
            const status = examStatus(s.id);
            const total = s.objectiveScore + th.suggested;
            const totalMax = s.objectiveTotal + th.max;
            return (
              <Card key={s.id} className="rounded-2xl border-black/[0.06] shadow-sm">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-[13px] font-medium text-ink">{s.id}</p>
                      <p className="mt-1 text-[13px] text-muted-foreground">
                        {exam?.courseCode ?? s.courseCode} · {exam?.title ?? ''}
                        {s.submittedAt ? ` · ${new Date(s.submittedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}` : ''}
                      </p>
                    </div>
                    <StatusBadge status={status} />
                  </div>

                  <div className="mt-5 flex items-baseline gap-2">
                    <span className="text-4xl font-semibold tracking-tight text-ink tabular-nums">{total}</span>
                    <span className="text-sm text-muted-foreground">/ {totalMax}</span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 divide-x divide-line rounded-xl bg-paper px-4 py-3">
                    <div className="pr-4">
                      <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Objective</p>
                      <p className="mt-0.5 text-sm font-medium tabular-nums text-ink">{s.objectiveScore} <span className="font-normal text-muted-foreground">/ {s.objectiveTotal}</span></p>
                    </div>
                    <div className="pl-4">
                      <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Theory</p>
                      <p className="mt-0.5 text-sm font-medium tabular-nums text-ink">{th.suggested} <span className="font-normal text-muted-foreground">/ {th.max}</span></p>
                    </div>
                  </div>

                  <Button onClick={() => navigate('/lecturer/exams')} className="mt-5 w-full sm:w-auto">
                    Review script
                  </Button>
                </CardContent>
              </Card>
            );
          })}
          {mine.map((s) => {
            const scs = scoresFor(s.id);
            const theorySuggested = scs.reduce((sum, x) => sum + (x.final ?? x.suggested), 0);
            const status = scriptStatus(s.id);
            const total = objectiveScore(s) + theorySuggested;
            return (
              <Card key={s.id} className="rounded-2xl border-black/[0.06] shadow-sm">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-[13px] font-medium text-ink">{s.id}</p>
                      {s.submittedAt && (
                        <p className="mt-1 text-[13px] text-muted-foreground">
                          {new Date(s.submittedAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                          {' · '}
                          {new Date(s.submittedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                        </p>
                      )}
                    </div>
                    <StatusBadge status={status} />
                  </div>

                  <div className="mt-5 flex items-baseline gap-2">
                    <span className="text-4xl font-semibold tracking-tight text-ink tabular-nums">{total}</span>
                    <span className="text-sm text-muted-foreground">/ {5 + theoryMax} suggested</span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 divide-x divide-line rounded-xl bg-paper px-4 py-3">
                    <div className="pr-4">
                      <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Objective</p>
                      <p className="mt-0.5 text-sm font-medium tabular-nums text-ink">{objectiveScore(s)} <span className="font-normal text-muted-foreground">/ 5</span></p>
                    </div>
                    <div className="pl-4">
                      <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Theory</p>
                      <p className="mt-0.5 text-sm font-medium tabular-nums text-ink">{theorySuggested} <span className="font-normal text-muted-foreground">/ {theoryMax}</span></p>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                    <Button onClick={() => navigate(`/lecturer/review/${s.id}`)}>
                      Review script
                    </Button>
                    <Button variant="outline" asChild>
                      <Link to="/lecturer/results">Results &amp; release</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </section>
      )}

      <p className="pt-1 text-center text-xs text-muted-foreground">
        Suggested marks are advisory — final marks are set by you. Blind marking, no names.
      </p>
    </div>
  );
}
