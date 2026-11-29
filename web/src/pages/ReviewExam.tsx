import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useExams } from '../examStore';
import type { ExamQuestion } from '../examTypes';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { ExamDraft } from './CreateExam';

interface ReviewState { questions: ExamQuestion[]; draft: ExamDraft; }

// Separate page: review + edit uploaded questions; auto-deduced from PDF; Section A / Section B;
// add/remove; Save + Create exam.
export default function ReviewExam() {
  const navigate = useNavigate();
  const location = useLocation();
  const { addExam } = useExams();
  const state = (location.state ?? {}) as Partial<ReviewState>;

  const [draft, setDraft] = useState<ExamDraft>(state.draft ?? { title: '', courseCode: '', startAt: '', endAt: '', durationMin: 30 });
  const [questions, setQuestions] = useState<ExamQuestion[]>(state.questions ?? []);
  const [error, setError] = useState('');

  function removeQ(id: string) { setQuestions((q) => q.filter((x) => x.id !== id)); }
  function patchQ(id: string, patch: Partial<ExamQuestion>) { setQuestions((q) => q.map((x) => (x.id === id ? { ...x, ...patch } : x))); }

  function validate(): string {
    if (!draft.title.trim()) return 'Course title is required.';
    if (!draft.courseCode.trim()) return 'Course code is required.';
    if (!draft.startAt) return 'Exam start date and time is required.';
    if (!draft.endAt) return 'Exam end date and time is required.';
    if (!draft.durationMin || draft.durationMin < 1) return 'Duration in minutes is required.';
    const s = new Date(draft.startAt).getTime(); const e = new Date(draft.endAt).getTime();
    if (Number.isNaN(s) || Number.isNaN(e)) return 'Enter valid start and end date/time.';
    if (e <= s) return 'End time must be after start time.';
    if (draft.durationMin * 60_000 > e - s) return 'Duration must fit inside the window between start and end.';
    return '';
  }

  function save(published: boolean) {
    const err = validate();
    if (err) { setError(err); return; }
    addExam({
      courseCode: draft.courseCode.trim().toUpperCase(), title: draft.title.trim(),
      durationMin: draft.durationMin, startAt: new Date(draft.startAt).toISOString(), endAt: new Date(draft.endAt).toISOString(),
      questions, published, active: published, released: false,
    });
    navigate('/lecturer');
  }

  const sectionA = questions.filter((q) => q.section !== 'B');
  const sectionB = questions.filter((q) => q.section === 'B');

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-navy">Review & edit questions</h1>
        <Button variant="outline" onClick={() => navigate('/lecturer/exams/new')}>← Back</Button>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <Card>
        <CardContent className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 text-sm">
          <label>Course title<input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className="mt-1" /></label>
          <label>Course code<input value={draft.courseCode} onChange={(e) => setDraft({ ...draft, courseCode: e.target.value })} className="mt-1" /></label>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="text-lg">Review & edit questions <Badge variant="outline">{questions.length}</Badge></CardTitle>
          <div className="flex gap-2" />
        </CardHeader>
        <CardContent className="space-y-3">
          {questions.length === 0 && <p className="text-sm text-gray-500">No questions. Add or go back and re-upload.</p>}

          {/* SECTION A */}
          <SectionHeader title="Section A" count={sectionA.length} />
          {sectionA.map((q, i) => <QuestionCard key={q.id} q={q} label={`Q${i + 1}`} patchQ={patchQ} removeQ={removeQ} />)}

          {/* SECTION B header indicates currently on Section B */}
          <SectionHeader title="Section B" count={sectionB.length} />
          {sectionB.map((q, i) => <QuestionCard key={q.id} q={q} label={`Q${i + 1}`} patchQ={patchQ} removeQ={removeQ} />)}
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={() => save(false)}>Save</Button>
        <Button onClick={() => save(true)}>Create exam</Button>
      </div>
    </div>
  );
}

function SectionHeader({ title, count }: { title: string; count: number }) {
  return (
    <div className="mt-3 flex items-center justify-between rounded-lg bg-navy px-4 py-2 text-white">
      <h2 className="font-semibold">{title}</h2>
      <span className="text-xs">{count} question{count === 1 ? '' : 's'}</span>
    </div>
  );
}

function QuestionCard({ q, label, patchQ, removeQ }: {
  q: ExamQuestion; label: string;
  patchQ: (id: string, patch: Partial<ExamQuestion>) => void;
  removeQ: (id: string) => void;
}) {
  return (
    <div className="rounded-lg border border-gray-200 p-4 text-sm">
      <div className="mb-2 flex items-center justify-between">
        <span className="font-medium">{label} · {q.type === 'mcq' ? 'Multiple choice' : 'Theory'}</span>
        <Button variant="destructive" size="sm" onClick={() => removeQ(q.id)}>Remove</Button>
      </div>
      <label className="mb-1 block text-xs font-medium text-gray-600">Question</label>
      <textarea value={q.text} onChange={(e) => patchQ(q.id, { text: e.target.value })} rows={2} className="mb-2 w-full" />
      <label className="text-xs font-medium text-gray-600">Marks</label>
      <input type="number" min={0} value={q.marks} onChange={(e) => patchQ(q.id, { marks: Number(e.target.value) || 0 })} className="mb-2 w-24" />
      {q.type === 'theory' && (
        <div className="mt-2">
          <label className="mb-1 block text-xs font-medium text-gray-600">Answer / model answer (from upload)</label>
          <textarea value={q.modelAnswer ?? ''} onChange={(e) => patchQ(q.id, { modelAnswer: e.target.value })} rows={2} className="w-full" />
        </div>
      )}
      {q.type === 'mcq' && (
        <div className="space-y-1">
          {(q.options ?? ['', '', '', '']).map((opt, oi) => (
            <div key={oi} className="flex items-center gap-2">
              <input type="radio" name={`c-${q.id}`} checked={q.correctIndex === oi} onChange={() => patchQ(q.id, { correctIndex: oi })} title="correct answer" />
              <input value={opt} onChange={(e) => { const opts = [...(q.options ?? ['', '', '', ''])]; opts[oi] = e.target.value; patchQ(q.id, { options: opts }); }} placeholder={`Option ${oi + 1}`} className="flex-1" />
            </div>
          ))}
          <p className="text-xs text-gray-500">4 options; select radio = correct answer.</p>
        </div>
      )}
    </div>
  );
}
