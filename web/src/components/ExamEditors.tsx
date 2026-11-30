import { useState } from 'react';
import { useExams } from '../examStore';
import { newQuestion } from '../examStore';
import { extractTextFromFile } from '../extractText';
import HIcon from './HIcon';
import { Delete01Icon, Tick01Icon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import EmptyState from './EmptyState';

/** Shared exam editing blocks — used inline on the exam settings page
 *  and inside the legacy modals (kept for compatibility). */

// ---------------------------------------------------------------------------
// Details: course code, title, duration (auto-saved on edit).
// ---------------------------------------------------------------------------
export function ExamDetailsForm({ examId }: { examId: string }) {
  const { exams, updateExam } = useExams();
  const exam = exams.find((x) => x.id === examId);
  if (!exam) return null;
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <div className="grid gap-1.5">
        <Label htmlFor={`exam-code-${exam.id}`}>Course code</Label>
        <Input id={`exam-code-${exam.id}`} value={exam.courseCode} onChange={(e) => updateExam(exam.id, { courseCode: e.target.value.toUpperCase() })} />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor={`exam-title-${exam.id}`}>Title</Label>
        <Input id={`exam-title-${exam.id}`} value={exam.title} onChange={(e) => updateExam(exam.id, { title: e.target.value })} />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor={`exam-duration-${exam.id}`}>Duration (min)</Label>
        <Input id={`exam-duration-${exam.id}`} type="number" min={1} value={exam.durationMin} onChange={(e) => updateExam(exam.id, { durationMin: Number(e.target.value) || 1 })} className="tnum" />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Questions: bulk extract, per-question editing, model answers (SBERT needs
// these), add/remove. Every change auto-saves and re-scores live suggestions.
// ---------------------------------------------------------------------------
export function ExamQuestionsEditor({ examId }: { examId: string }) {
  const { exams, updateQuestion, deleteQuestion, addQuestion } = useExams();
  const exam = exams.find((x) => x.id === examId);
  const [extracted, setExtracted] = useState('');
  const [bulkMsg, setBulkMsg] = useState('');
  if (!exam) return null;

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
    <div className="space-y-3">
      <fieldset className="rounded-[10px] border border-line p-3">
        <legend className="px-1 font-medium text-ink">Bulk upload (PDF or Word .docx)</legend>
        <Input type="file" accept=".pdf,.docx,.doc,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(e) => onBulkFile(e.target.files?.[0])} aria-label="Upload PDF or Word document to extract text" />
        <p className="mt-1 text-xs text-muted-foreground">Extracts text for you to review. No auto-parsing. (Binary .doc not supported.)</p>
        {bulkMsg && <p className="mt-1 text-xs text-ink2">{bulkMsg}</p>}
        {extracted && <Textarea readOnly value={extracted} rows={5} className="mt-2 w-full" placeholder="Extracted text for review…" aria-label="Extracted text for review" />}
      </fieldset>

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
            {q.type === 'theory' && (
              <div className="mt-2 grid gap-1.5">
                <Label htmlFor={`q-model-${q.id}`}>Model answer <span className="font-normal text-muted-foreground">(SBERT scores against this)</span></Label>
                <Textarea id={`q-model-${q.id}`} value={q.modelAnswer ?? ''} onChange={(e) => updateQuestion(exam.id, q.id, { modelAnswer: e.target.value })} rows={2} placeholder="The ideal answer, in your own words…" />
              </div>
            )}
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
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => addQuestion(exam.id, newQuestion('mcq'))}>+ Add multiple choice</Button>
          <Button variant="outline" size="sm" onClick={() => addQuestion(exam.id, newQuestion('theory'))}>+ Add theory</Button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Read-only preview of the exam as students will see it.
// ---------------------------------------------------------------------------
export function ExamPreviewContent({ examId }: { examId: string }) {
  const { exams } = useExams();
  const exam = exams.find((x) => x.id === examId);
  if (!exam) return null;
  return (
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
  );
}
