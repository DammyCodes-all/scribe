import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useExams } from '../examStore';
import HIcon from '../components/HIcon';
import { ArrowLeft01Icon, Delete01Icon, Refresh01Icon, Tick01Icon } from '@hugeicons/core-free-icons';
import { useToast } from '../components/Toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import EmptyState from '../components/EmptyState';

// Logic unchanged — every store call, validation rule, and flow step identical.
// Restyled to the Senate Registry system.
export default function LecturerExams() {
  const { exams, submissions, addExam, deleteSubmission, clearTheoryMark, markTheory, rescoreSubmission } = useExams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [rescoringId, setRescoringId] = useState<string | null>(null);

  async function onRescore(submissionId: string) {
    if (rescoringId) return;
    setRescoringId(submissionId);
    try {
      const live = await rescoreSubmission(submissionId);
      toast(live ? 'Re-scored with the live SBERT service.' : 'Scoring service unreachable — kept existing marks.', live ? 'success' : 'error');
    } finally {
      setRescoringId(null);
    }
  }

  // new exam form
  const [courseCode, setCourseCode] = useState('');
  const [title, setTitle] = useState('');
  const [durationMin, setDurationMin] = useState(30);

  function createExam(e: React.FormEvent) {
    e.preventDefault();
    if (!courseCode.trim() || !title.trim()) return;
    const exam = addExam({ courseCode: courseCode.trim().toUpperCase(), title: title.trim(), durationMin, questions: [], active: false, released: false });
    setCourseCode(''); setTitle(''); setDurationMin(30);
    navigate(`/lecturer/exams/${exam.id}`);
  }


  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Page head — registry rule */}
      <div>
        <div className="registry-eyebrow">Lecturer · Exams · CSC 201</div>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <h1 className="registry-title text-[32px]">Exams</h1>
          <Button variant="outline" onClick={() => navigate('/lecturer')}><span aria-hidden><HIcon icon={ArrowLeft01Icon} size={16} /></span> Back</Button>
        </div>
        <div className="registry-rule" />
      </div>

      {/* Create exam */}
      <Card>
        <CardHeader><CardTitle>Create an exam</CardTitle></CardHeader>
        <CardContent>
          <form className="grid gap-4 sm:grid-cols-4" onSubmit={createExam}>
            <div className="grid gap-1.5">
              <Label htmlFor="exam-course-code">Course code</Label>
              <Input id="exam-course-code" value={courseCode} onChange={(e) => setCourseCode(e.target.value)} placeholder="CSC 201" />
            </div>
            <div className="grid gap-1.5 sm:col-span-2">
              <Label htmlFor="exam-title">Title</Label>
              <Input id="exam-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Computer Fundamentals" />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="exam-duration">Duration (min)</Label>
              <Input id="exam-duration" type="number" min={1} value={durationMin} onChange={(e) => setDurationMin(Number(e.target.value) || 1)} className="tnum" />
            </div>
            <div className="sm:col-span-4"><Button type="submit" variant="accent" className="max-[480px]:w-full">Create exam</Button></div>
          </form>
        </CardContent>
      </Card>

      {/* Exam list */}
      {exams.length === 0 ? (
        <EmptyState art="paper" title="No exams yet">
          Create one above — drafts, previews, and open exams land here.
        </EmptyState>
      ) : exams.map((exam) => {
        const examSubs = submissions.filter((s) => s.examId === exam.id);
        return (
        <Card key={exam.id}>
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-lg font-semibold text-ink">{exam.title}</span>
                <Badge variant={exam.active ? 'default' : 'secondary'}>{exam.active ? 'Active' : 'Inactive'}</Badge>
                <Badge variant={exam.released ? 'default' : 'outline'}>{exam.released ? 'Released' : 'Not released'}</Badge>
              </div>
              <div className="tnum mt-1 text-xs text-muted-foreground">{exam.courseCode} · {exam.durationMin} min · {exam.questions.length} question{exam.questions.length === 1 ? '' : 's'} · {examSubs.length} submission{examSubs.length === 1 ? '' : 's'}</div>
            </div>
            <Button variant="outline" size="sm" onClick={() => navigate(`/lecturer/exams/${exam.id}`)}>Open</Button>
          </CardContent>
        </Card>
        );
      })}

      {/* Submissions on lecturer page */}
      <Card>
        <CardHeader><CardTitle className="text-base">Submissions <span className="font-normal text-muted-foreground">(students can&apos;t see answers until you release)</span></CardTitle></CardHeader>
        <CardContent>
          {submissions.length === 0 ? (
            <EmptyState art="results" title="No submissions yet">
              When students submit, their scripts appear here for marking — answers stay hidden from students until you release.
            </EmptyState>
          ) : (
            <div className="space-y-3">
              {submissions.map((s) => {
                const exam = exams.find((x) => x.id === s.examId);
                const released = exam?.released ?? false;
                return (
                  <div key={s.id} className="rounded-[10px] border border-line p-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="stamp">{s.id}</span>
                      <span className="text-muted-foreground">{exam?.courseCode ?? s.courseCode} · {new Date(s.submittedAt).toLocaleString()}</span>
                      <span className="flex items-center gap-2">
                        <Badge variant={released ? 'default' : 'outline'}>{released ? 'Released' : 'Pending release'}</Badge>
                        <Button variant="outline" size="sm" disabled={rescoringId === s.id || released} onClick={() => void onRescore(s.id)} title={released ? 'Results are released — hide results to re-score' : 'Re-run advisory scoring against the live service'}>
                          <span aria-hidden><HIcon icon={Refresh01Icon} size={14} /></span> {rescoringId === s.id ? 'Scoring…' : 'Re-score'}
                        </Button>
                        <Button variant="ghost" size="sm" aria-label={`Delete submission ${s.id}`} title="Delete submission" onClick={() => { if (confirm(`Delete submission ${s.id}? This cannot be undone.`)) deleteSubmission(s.id); }}>
                          <span aria-hidden><HIcon icon={Delete01Icon} size={14} /></span>
                        </Button>
                      </span>
                    </div>
                    <div className="tnum mt-1 text-xs text-muted-foreground">Objective {s.objectiveScore}/{s.objectiveTotal} (hidden from student until released)</div>
                    {/* theory answers: candidate vs model, then the advisory suggestion */}
                    <div className="mt-3 divide-y divide-line border-t border-line">
                      {(exam?.questions ?? []).filter((q) => q.type === 'theory').map((q, ti) => {
                        const sug = s.suggestions?.[q.id];
                        const final = s.theoryMarks[q.id];
                        return (
                          <div key={q.id} className="py-4 first:pt-3 last:pb-1">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <h4 className="text-[15px] font-semibold text-ink">Theory {ti + 1} · {q.text}</h4>
                              <span className="tnum font-mono text-xs text-muted-foreground">/ {q.marks} marks</span>
                            </div>
                            <div className="mt-2 grid gap-3 md:grid-cols-2">
                              <div>
                                <div className="mt-1 whitespace-pre-wrap text-[15px] leading-relaxed text-ink">{(s.answers[q.id] as string) || '(empty)'}</div>
                              </div>
                              {q.modelAnswer && (
                                <div className="rounded-[10px] bg-paper p-3">
                                  <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Model answer</div>
                                  <div className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-ink2">{q.modelAnswer}</div>
                                </div>
                              )}
                            </div>
                            {sug ? (
                              <div className="mt-3">
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                                  <span>Suggested <strong className="tnum font-mono text-base">{sug.suggested}</strong> <span className="text-muted-foreground">/ {q.marks}</span></span>
                                  <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${sug.source === 'fallback' ? 'border-slate-300 bg-slate-100 text-ink' : 'border-emerald/30 bg-[#ECFDF3] text-[#074E37]'}`}>
                                    {sug.source === 'fallback' ? 'Offline scoring — check carefully' : sug.source === 'cache' ? 'SBERT suggestion (cached)' : 'SBERT suggestion'}
                                  </span>
                                  {final == null && sug.status !== 'auto' && (
                                    <span className="rounded-full border border-line bg-white px-2 py-0.5 text-[11px] font-medium text-ink2">Needs review</span>
                                  )}
                                </div>
                                <details className="mt-1.5 text-xs">
                                  <summary className="cursor-pointer font-medium text-ink2">Why this suggestion?</summary>
                                  <div className="tnum mt-1 font-mono text-muted-foreground">K={sug.K.toFixed(2)} S={sug.S.toFixed(2)} · similarity threshold θ = 0.6</div>
                                  <div className="tnum mt-1 font-mono text-muted-foreground">{q.marks} × (0.3 × {sug.K.toFixed(2)} + 0.7 × {sug.S.toFixed(2)}) = <strong className="text-ink">{sug.suggested}</strong></div>
                                  {sug.flags.length > 0 && (
                                    <ul className="mt-1 list-disc pl-5 text-ink2">
                                      {sug.flags.map((f, i) => <li key={i}>{f}</li>)}
                                    </ul>
                                  )}
                                  <ul className="mt-1 space-y-1">
                                    {sug.points.map((p) => (
                                      <li key={p.rubricId} className="rounded border border-line bg-paper px-2 py-1">
                                        <span className="font-medium">{p.covered ? 'Covered' : 'Missed'}</span>
                                        <span className="tnum font-mono text-muted-foreground"> · similarity {p.similarity.toFixed(2)}{p.uncertain ? ' · uncertain' : ''}</span>
                                        {p.bestSentence && <span className="block italic text-ink2">“{p.bestSentence}”</span>}
                                      </li>
                                    ))}
                                  </ul>
                                </details>
                              </div>
                            ) : (
                              <p className="mt-2 text-xs text-muted-foreground">No machine suggestion (no model answer) — mark manually.</p>
                            )}
                            {/* Decision: read-only once recorded; input + single accent CTA otherwise. Locked after release. */}
                            <TheoryFinalMark
                              inputId={`mark-${s.id}-${q.id}`}
                              max={q.marks}
                              finalValue={final ?? null}
                              suggested={sug && final == null ? sug.suggested : null}
                              locked={released}
                              onApprove={() => { if (sug) markTheory(s.id, q.id, sug.suggested); }}
                              onSet={(v) => { if (v === null) clearTheoryMark(s.id, q.id); else markTheory(s.id, q.id, v); }}
                            />
                          </div>
                        );
                      })}
                    </div>
                    {(() => {
                      const tQs = (exam?.questions ?? []).filter((x) => x.type === 'theory');
                      const markedCount = tQs.filter((x) => s.theoryMarks[x.id] != null).length;
                      const finalsTotal = tQs.reduce((sum, x) => sum + (s.theoryMarks[x.id] ?? 0), 0);
                      const maxTotal = s.objectiveTotal + tQs.reduce((sum, x) => sum + x.marks, 0);
                      return (
                        <div className="tnum mt-2 flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-line bg-white px-2.5 py-2 font-mono text-xs text-ink2">
                          <span>Final total <strong className="text-ink">{s.objectiveScore + finalsTotal} / {maxTotal}</strong></span>
                          <span>{markedCount} of {tQs.length} theory marked{markedCount < tQs.length ? ' — review above to finish' : ' — ready to release from the exam page'}</span>
                        </div>
                      );
                    })()}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

    </div>
  );
}

function TheoryFinalMark({ inputId, max, finalValue, suggested, locked, onApprove, onSet }: {
  inputId: string;
  max: number;
  finalValue: number | null;
  suggested: number | null;
  locked?: boolean;
  onApprove: () => void;
  onSet: (v: number | null) => void;
}) {
  const [editing, setEditing] = useState(false);
  if (finalValue != null && !editing) {
    return (
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span>Final mark <strong className="tnum font-mono">{finalValue} / {max}</strong></span>
        <span className="inline-flex items-center gap-1 text-xs font-medium text-ink2">
          <span aria-hidden><HIcon icon={Tick01Icon} size={14} /></span> recorded{locked ? ' · locked (released)' : ''}
        </span>
        {!locked && <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>Change</Button>}
      </div>
    );
  }
  if (locked) {
    return (
      <div className="flex flex-wrap items-center gap-2 text-sm text-ink2">
        <span>Final mark <strong className="tnum font-mono">{finalValue ?? '—'} / {max}</strong></span>
        <span className="text-xs">Locked — hide results to edit.</span>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Label htmlFor={inputId} className="text-sm text-ink2">Final mark</Label>
      <Input
        id={inputId}
        type="number"
        min={0}
        max={max}
        value={finalValue ?? ''}
        onChange={(e) => { const v = e.target.value; if (v === '') { onSet(null); } else { onSet(Number(v)); } }}
        onBlur={() => setEditing(false)}
        autoFocus={editing}
        className="tnum w-24"
      />
      {suggested != null && (
        <Button variant="accent" size="sm" onClick={() => { onApprove(); setEditing(false); }}>Approve {suggested}</Button>
      )}
    </div>
  );
}
