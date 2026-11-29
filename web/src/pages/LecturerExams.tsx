import { useState } from 'react';
import { useExams } from '../examStore';
import type { Exam } from '../examTypes';
import { extractTextFromFile } from '../extractText';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import Modal from '../components/Modal';

export default function LecturerExams() {
  const { exams, submissions, addExam, updateExam, deleteExam, setActive, setReleased, markTheory } = useExams();
  const [editing, setEditing] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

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
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-navy">Exams</h1>
        <Badge variant="outline">{exams.length} exam{exams.length === 1 ? '' : 's'}</Badge>
      </div>

      {/* Create exam */}
      <Card>
        <CardHeader><CardTitle>Create an exam</CardTitle></CardHeader>
        <CardContent>
          <form className="grid gap-3 sm:grid-cols-4" onSubmit={createExam}>
            <label className="text-sm">Course code<input value={courseCode} onChange={(e) => setCourseCode(e.target.value)} placeholder="CSC 201" className="mt-1" /></label>
            <label className="text-sm sm:col-span-2">Title<input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Computer Fundamentals" className="mt-1" /></label>
            <label className="text-sm">Duration (min)<input type="number" min={1} value={durationMin} onChange={(e) => setDurationMin(Number(e.target.value) || 1)} className="mt-1" /></label>
            <div className="sm:col-span-4"><Button type="submit">Create exam</Button></div>
          </form>
        </CardContent>
      </Card>

      {/* Exam list */}
      {exams.length === 0 ? (
        <p className="text-sm text-gray-500">No exams yet. Create one above.</p>
      ) : exams.map((exam) => (
        <Card key={exam.id}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="text-lg">{exam.title} <span className="font-mono text-sm text-gray-500">{exam.courseCode}</span></CardTitle>
              <div className="mt-1 text-xs text-gray-500">{exam.durationMin} min · {exam.questions.length} question{exam.questions.length === 1 ? '' : 's'}</div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={exam.active ? 'default' : 'secondary'}>{exam.active ? 'Active' : 'Inactive'}</Badge>
              <Badge variant={exam.released ? 'default' : 'outline'}>{exam.released ? 'Released' : 'Not released'}</Badge>
            </div>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setEditing(exam.id)}>Edit / questions</Button>
            <Button variant="outline" size="sm" onClick={() => setPreview(exam.id)}>Preview</Button>
            <Button variant="outline" size="sm" onClick={() => setActive(exam.id, !exam.active)}>{exam.active ? 'Set inactive' : 'Set active'}</Button>
            <Button variant="outline" size="sm" onClick={() => setReleased(exam.id, !exam.released)}>{exam.released ? 'Hide results' : 'Release results'}</Button>
            <Button variant="outline" size="sm" onClick={() => updateExam(exam.id, { title: exam.title })}>Save</Button>
            <Button variant="destructive" size="sm" onClick={() => { if (confirm(`Delete exam "${exam.title}"?`)) deleteExam(exam.id); }}>Delete</Button>
          </CardContent>
        </Card>
      ))}

      {/* Submissions on lecturer page */}
      <Card>
        <CardHeader><CardTitle>Submissions (students can't see answers until you release)</CardTitle></CardHeader>
        <CardContent>
          {submissions.length === 0 ? <p className="text-sm text-gray-500">No submissions yet.</p> : (
            <div className="space-y-3">
              {submissions.map((s) => {
                const exam = exams.find((x) => x.id === s.examId);
                const released = exam?.released ?? false;
                return (
                  <div key={s.id} className="rounded border border-gray-200 p-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono font-medium">{s.id}</span>
                      <span className="text-gray-500">{exam?.courseCode ?? s.courseCode} · {new Date(s.submittedAt).toLocaleString()}</span>
                      <Badge variant={released ? 'default' : 'outline'}>{released ? 'Released' : 'Pending release'}</Badge>
                    </div>
                    <div className="mt-1 text-xs text-gray-500">Objective {s.objectiveScore}/{s.objectiveTotal} (hidden from student until released)</div>
                    {/* theory answers saved for review + marking */}
                    <div className="mt-2 space-y-1">
                      {(exam?.questions ?? []).filter((q) => q.type === 'theory').map((q) => (
                        <div key={q.id} className="rounded bg-gray-50 p-2">
                          <div className="text-xs text-gray-500">Theory · {q.text}</div>
                          <div className="mt-1 whitespace-pre-wrap">{(s.answers[q.id] as string) || '(empty)'}</div>
                          <label className="mt-1 block text-xs">Mark (0–{q.marks})
                            <input type="number" min={0} max={q.marks} value={s.theoryMarks[q.id] ?? ''} onChange={(e) => markTheory(s.id, q.id, Number(e.target.value))} className="ml-2 w-20" />
                          </label>
                        </div>
                      ))}
                    </div>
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
        <div className="grid gap-2 sm:grid-cols-2">
          <label>Course code<input value={exam.courseCode} onChange={(e) => updateExam(exam.id, { courseCode: e.target.value.toUpperCase() })} /></label>
          <label>Title<input value={exam.title} onChange={(e) => updateExam(exam.id, { title: e.target.value })} /></label>
          <label>Duration (min)<input type="number" min={1} value={exam.durationMin} onChange={(e) => updateExam(exam.id, { durationMin: Number(e.target.value) || 1 })} /></label>
        </div>



        {/* Bulk upload PDF / Word → extract text for review */}
        <fieldset className="rounded border border-gray-200 p-3">
          <legend className="font-medium">Bulk upload (PDF or Word .docx)</legend>
          <input type="file" accept=".pdf,.docx,.doc,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(e) => onBulkFile(e.target.files?.[0])} />
          <p className="mt-1 text-xs text-gray-500">Extracts text for you to review. No auto-parsing. (Binary .doc not supported.)</p>
          {bulkMsg && <p className="mt-1 text-xs">{bulkMsg}</p>}
          {extracted && <textarea readOnly value={extracted} rows={5} className="mt-2 w-full" placeholder="Extracted text for review…" />}
        </fieldset>

        {/* Questions list */}
        <div className="space-y-2">
          {exam.questions.length === 0 && <p className="text-gray-500">No questions yet.</p>}
          {exam.questions.map((q, i) => (
            <div key={q.id} className="rounded border border-gray-200 p-3">
              <div className="mb-1 flex items-center justify-between">
                <span className="font-medium">Q{i + 1} · {q.type === 'mcq' ? 'Multiple choice' : 'Theory'}</span>
                <Button variant="destructive" size="sm" onClick={() => deleteQuestion(exam.id, q.id)}>Delete</Button>
              </div>
              <label className="block">Question<textarea value={q.text} onChange={(e) => updateQuestion(exam.id, q.id, { text: e.target.value })} rows={2} className="mt-1 w-full" /></label>
              <div className="mt-1 flex items-center gap-2">
                <label>Marks<input type="number" min={0} value={q.marks} onChange={(e) => updateQuestion(exam.id, q.id, { marks: Number(e.target.value) || 0 })} className="ml-1 w-20" /></label>
              </div>
              {q.type === 'mcq' && (
                <div className="mt-2 space-y-1">
                  {(q.options ?? ['', '', '', '']).map((opt, oi) => (
                    <div key={oi} className="flex items-center gap-2">
                      <input type="radio" name={`correct-${q.id}`} checked={q.correctIndex === oi} onChange={() => updateQuestion(exam.id, q.id, { correctIndex: oi })} title="correct answer" />
                      <input value={opt} onChange={(e) => { const opts = [...(q.options ?? ['', '', '', ''])]; opts[oi] = e.target.value; updateQuestion(exam.id, q.id, { options: opts }); }} placeholder={`Option ${oi + 1}`} className="flex-1" />
                    </div>
                  ))}
                  <p className="text-xs text-gray-500">Select the radio = correct answer. Exactly 4 options.</p>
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
        <p className="text-gray-500">{exam.durationMin} min · {exam.questions.length} questions · {exam.active ? 'Active' : 'Inactive'} · {exam.released ? 'Released' : 'Not released'}</p>
        {exam.questions.map((q, i) => (
          <div key={q.id} className="rounded border border-gray-200 p-3">
            <div className="font-medium">Q{i + 1}. {q.text} <span className="text-gray-500">({q.marks} mark{q.marks === 1 ? '' : 's'})</span></div>
            {q.type === 'mcq' ? (
              <ul className="mt-1 list-disc pl-5">
                {(q.options ?? []).map((o, oi) => <li key={oi} className={oi === q.correctIndex ? 'font-medium text-green-700' : ''}>{o}{oi === q.correctIndex ? ' ✓' : ''}</li>)}
              </ul>
            ) : <p className="mt-1 italic text-gray-500">Theory / essay</p>}
          </div>
        ))}
      </div>
    </Modal>
  );
}
