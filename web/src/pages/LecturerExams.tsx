import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useExams, releaseBlockers } from '../examStore';
import type { Exam } from '../examTypes';
import { extractTextFromFile } from '../extractText';
import HIcon from '../components/HIcon';
import { ArrowLeft01Icon, Delete01Icon, EyeIcon, Refresh01Icon, Tick01Icon } from '@hugeicons/core-free-icons';
import { useToast } from '../components/Toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import Modal from '../components/Modal';
import EmptyState from '../components/EmptyState';

// Logic unchanged — every store call, validation rule, and flow step identical.
// Restyled to the Senate Registry system.
export default function LecturerExams() {
  const { exams, submissions, addExam, updateExam, deleteExam, setActive, setReleased, deleteSubmission, clearTheoryMark, markTheory, rescoreSubmission } = useExams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [editing, setEditing] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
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
    setEditing(exam.id);
  }

  const editingExam = exams.find((x) => x.id === editing) ?? null;
  const previewExam = exams.find((x) => x.id === preview) ?? null;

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
        const blockers = exam.released ? [] : releaseBlockers(exam, examSubs);
        return (
        <Card key={exam.id}>
          <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
            <div>
              <CardTitle className="text-lg">{exam.title} <span className="font-mono text-sm font-medium text-muted-foreground">{exam.courseCode}</span></CardTitle>
              <div className="tnum mt-1 text-xs text-muted-foreground">{exam.durationMin} min · {exam.questions.length} question{exam.questions.length === 1 ? '' : 's'}</div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={exam.active ? 'default' : 'secondary'}>{exam.active ? 'Active' : 'Inactive'}</Badge>
              <Badge variant={exam.released ? 'default' : 'outline'}>{exam.released ? 'Released' : 'Not released'}</Badge>
            </div>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setEditing(exam.id)}>Edit / questions</Button>
            <Button variant="outline" size="sm" onClick={() => setPreview(exam.id)}><span aria-hidden><HIcon icon={EyeIcon} size={14} /></span> Preview</Button>
            <Button variant="outline" size="sm" onClick={() => setActive(exam.id, !exam.active)}>{exam.active ? 'Set inactive' : 'Set active'}</Button>
            <Button
              variant={exam.released ? 'outline' : blockers.length === 0 ? 'accent' : 'outline'}
              size="sm"
              disabled={!exam.released && blockers.length > 0}
              title={exam.released ? 'Hide results from students' : blockers[0] ?? 'Release results to students'}
              onClick={() => setReleased(exam.id, !exam.released)}
            >{exam.released ? 'Hide results' : 'Release results'}</Button>
            {!exam.released && blockers.length > 0 && (
              <span className="tnum w-full font-mono text-xs text-muted-foreground" role="note">{blockers[0]} Mark every theory answer above to unlock release.</span>
            )}
            <Button variant="outline" size="sm" onClick={() => updateExam(exam.id, { title: exam.title })}>Save</Button>
            <Button variant="destructive" size="sm" onClick={() => { if (confirm(`Delete exam "${exam.title}"?`)) deleteExam(exam.id); }}><span aria-hidden><HIcon icon={Delete01Icon} size={14} /></span> Delete</Button>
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
                        <Button variant="outline" size="sm" disabled={rescoringId === s.id} onClick={() => void onRescore(s.id)} title="Re-run advisory scoring against the live service">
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
                            {/* Decision: read-only once recorded; input + single accent CTA otherwise */}
                            <TheoryFinalMark
                              inputId={`mark-${s.id}-${q.id}`}
                              max={q.marks}
                              finalValue={final ?? null}
                              suggested={sug && final == null ? sug.suggested : null}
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
                          <span>{markedCount} of {tQs.length} theory marked{markedCount < tQs.length ? ' — review above to finish' : ''}</span>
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

      {/* Edit exam + questions */}
      {editingExam && <EditExamModal exam={editingExam} onClose={() => setEditing(null)} />}
      {previewExam && <PreviewModal exam={previewExam} onClose={() => setPreview(null)} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
function EditExamModal({ exam, onClose }: { exam: Exam; onClose: () => void }) {
  const { updateExam, updateQuestion, deleteQuestion } = useExams();

  const [extracted, setExtracted] = useState('');
  const [bulkMsg, setBulkMsg] = useState('');

  async function onBulkFile(file: File | undefined) {
    if (!file) return;
    setBulkMsg('Extracting text…');
    try {
      const text = await extractTextFromFile(file);
      setExtracted(text);
      setBulkMsg(`Extracted ${text.length} characters for review. (No auto-parsing — review, then add questions.)`);
    } catch (e) {
      setBulkMsg(`Could not read file: ${(e as Error).message}`);
    }
  }

  return (
    <Modal title={`Edit ${exam.title}`} onClose={onClose}>
      <div className="space-y-3 text-sm">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor={`edit-code-${exam.id}`}>Course code</Label>
            <Input id={`edit-code-${exam.id}`} value={exam.courseCode} onChange={(e) => updateExam(exam.id, { courseCode: e.target.value.toUpperCase() })} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={`edit-title-${exam.id}`}>Title</Label>
            <Input id={`edit-title-${exam.id}`} value={exam.title} onChange={(e) => updateExam(exam.id, { title: e.target.value })} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={`edit-duration-${exam.id}`}>Duration (min)</Label>
            <Input id={`edit-duration-${exam.id}`} type="number" min={1} value={exam.durationMin} onChange={(e) => updateExam(exam.id, { durationMin: Number(e.target.value) || 1 })} className="tnum" />
          </div>
        </div>

        {/* Bulk upload PDF / Word — extract text for review */}
        <fieldset className="rounded-[10px] border border-line p-3">
          <legend className="px-1 font-medium text-ink">Bulk upload (PDF or Word .docx)</legend>
          <Input type="file" accept=".pdf,.docx,.doc,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(e) => onBulkFile(e.target.files?.[0])} aria-label="Upload PDF or Word document to extract text" />
          <p className="mt-1 text-xs text-muted-foreground">Extracts text for you to review. No auto-parsing. (Binary .doc not supported.)</p>
          {bulkMsg && <p className="mt-1 text-xs text-ink2">{bulkMsg}</p>}
          {extracted && <Textarea readOnly value={extracted} rows={5} className="mt-2 w-full" placeholder="Extracted text for review…" aria-label="Extracted text for review" />}
        </fieldset>

        {/* Questions list */}
        <div className="space-y-2">
          {exam.questions.length === 0 && (
            <EmptyState art="paper" title="No questions yet">
              Add questions below, or bulk-upload a file to extract text for review.
            </EmptyState>
          )}
          {exam.questions.map((q, i) => (
            <div key={q.id} className="rounded-[10px] border border-line p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="font-medium text-ink">Q{i + 1} · {q.type === 'mcq' ? 'Multiple choice' : 'Theory'}</span>
                <Button variant="destructive" size="sm" onClick={() => deleteQuestion(exam.id, q.id)}><span aria-hidden><HIcon icon={Delete01Icon} size={14} /></span> Delete</Button>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor={`q-text-${q.id}`}>Question</Label>
                <Textarea id={`q-text-${q.id}`} value={q.text} onChange={(e) => updateQuestion(exam.id, q.id, { text: e.target.value })} rows={2} />
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Label htmlFor={`q-marks-${q.id}`}>Marks</Label>
                <Input id={`q-marks-${q.id}`} type="number" min={0} value={q.marks} onChange={(e) => updateQuestion(exam.id, q.id, { marks: Number(e.target.value) || 0 })} className="tnum w-24" />
              </div>
              {q.type === 'mcq' && (
                <div className="mt-2 space-y-1.5">
                  {(q.options ?? ['', '', '', '']).map((opt, oi) => (
                    <div key={oi} className="flex items-center gap-2">
                      <input type="radio" name={`correct-${q.id}`} checked={q.correctIndex === oi} onChange={() => updateQuestion(exam.id, q.id, { correctIndex: oi })} title="correct answer" aria-label={`Option ${oi + 1} is correct`} />
                      <Input value={opt} onChange={(e) => { const opts = [...(q.options ?? ['', '', '', ''])]; opts[oi] = e.target.value; updateQuestion(exam.id, q.id, { options: opts }); }} placeholder={`Option ${oi + 1}`} className="flex-1" aria-label={`Option ${oi + 1}`} />
                    </div>
                  ))}
                  <p className="text-xs text-muted-foreground">Select the radio = correct answer. Exactly 4 options.</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}

function PreviewModal({ exam, onClose }: { exam: Exam; onClose: () => void }) {
  return (
    <Modal title={`Preview: ${exam.title} (${exam.courseCode})`} onClose={onClose}>
      <div className="space-y-3 text-sm">
        <p className="tnum text-muted-foreground">{exam.durationMin} min · {exam.questions.length} questions · {exam.active ? 'Active' : 'Inactive'} · {exam.released ? 'Released' : 'Not released'}</p>
        {exam.questions.map((q, i) => (
          <div key={q.id} className="rounded-[10px] border border-line p-3">
            <div className="font-medium text-ink">Q{i + 1}. {q.text} <span className="tnum font-normal text-muted-foreground">({q.marks} mark{q.marks === 1 ? '' : 's'})</span></div>
            {q.type === 'mcq' ? (
              <ul className="mt-1 list-disc pl-5 text-ink2">
                {(q.options ?? []).map((o, oi) => <li key={oi} className={oi === q.correctIndex ? 'font-semibold text-emerald' : ''}>{o}{oi === q.correctIndex ? <span aria-hidden className="ml-1 inline-block align-[-2px]"><HIcon icon={Tick01Icon} size={14} /></span> : ''}</li>)}
              </ul>
            ) : <p className="mt-1 italic text-muted-foreground">Theory / essay</p>}
          </div>
        ))}
      </div>
    </Modal>
  );
}

function TheoryFinalMark({ inputId, max, finalValue, suggested, onApprove, onSet }: {
  inputId: string;
  max: number;
  finalValue: number | null;
  suggested: number | null;
  onApprove: () => void;
  onSet: (v: number | null) => void;
}) {
  const [editing, setEditing] = useState(false);
  if (finalValue != null && !editing) {
    return (
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span>Final mark <strong className="tnum font-mono">{finalValue} / {max}</strong></span>
        <span className="inline-flex items-center gap-1 text-xs font-medium text-ink2">
          <span aria-hidden><HIcon icon={Tick01Icon} size={14} /></span> recorded
        </span>
        <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>Change</Button>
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
