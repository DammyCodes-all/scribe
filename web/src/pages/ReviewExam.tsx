import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useExams } from '../examStore';
import type { ExamQuestion } from '../examTypes';
import { loadReviewStash, removeKey, REVIEW_STASH_KEY, saveJSON } from '../storage';
import HIcon from '../components/HIcon';
import { ArrowLeft01Icon, Delete01Icon, MinusIcon, PlusIcon, Tick01Icon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import EmptyState from '../components/EmptyState';
import type { ExamDraft } from './CreateExam';

interface ReviewState { questions: ExamQuestion[]; draft: ExamDraft; }

// Separate page: review + edit uploaded questions; auto-deduced from PDF; Section A / Section B;
// add/remove; Save + Create exam.
// Validation rules, save flow, and section split unchanged — restyled to the system.
export default function ReviewExam() {
  const navigate = useNavigate();
  const location = useLocation();
  const { addExam } = useExams();

  // Restore after Back/refresh: navigation state wins, otherwise fall back to
  // the auto-saved stash (same tab, younger than a day). Nothing parsed or
  // edited is lost.
  const navState = (location.state ?? {}) as Partial<ReviewState> & { fileName?: string };
  const [initial] = useState(() => {
    if (navState.questions?.length || navState.draft) return navState;
    const stashed = loadReviewStash();
    if (!stashed) return navState;
    return {
      questions: (stashed.questions ?? []) as ExamQuestion[],
      draft: stashed.draft as ExamDraft | undefined,
      fileName: stashed.fileName,
    } as Partial<ReviewState> & { fileName?: string };
  });
  const state = initial;

  const [draft, setDraft] = useState<ExamDraft>(state.draft ?? { title: '', courseCode: '', startAt: '', endAt: '', durationMin: 30 });
  const [questions, setQuestions] = useState<ExamQuestion[]>(state.questions ?? []);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);

  // Keep the stash fresh: every edit survives Back and refresh (expires after a day).
  useEffect(() => {
    saveJSON(REVIEW_STASH_KEY, { savedAt: Date.now(), draft, questions, fileName: (state as { fileName?: string }).fileName });
  }, [draft, questions]); // eslint-disable-line react-hooks/exhaustive-deps

  function removeQ(id: string) { setQuestions((q) => q.filter((x) => x.id !== id)); }
  function addQuestion(q: ExamQuestion) {
    setQuestions((list) => [...list, q]);
    setAdding(false);
  }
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
    removeKey(REVIEW_STASH_KEY);
    addExam({
      courseCode: draft.courseCode.trim().toUpperCase(), title: draft.title.trim(),
      durationMin: draft.durationMin, startAt: new Date(draft.startAt).toISOString(), endAt: new Date(draft.endAt).toISOString(),
      questions, published, active: published, released: false,
    });
    navigate('/lecturer');
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Page head — registry rule */}
      <div>
        <div className="registry-eyebrow">Lecturer · Exams · Review</div>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <h1 className="registry-title text-[32px]">Review &amp; edit questions</h1>
          <Button variant="outline" onClick={() => navigate('/lecturer/exams/new')}><span aria-hidden><HIcon icon={ArrowLeft01Icon} size={16} /></span> Back</Button>
        </div>
        <p className="mt-1 text-[15px] text-ink2">
          Check every parsed question, fix what the upload got wrong, then publish. <span className="tnum font-mono">{questions.length} question{questions.length === 1 ? '' : 's'}</span> ready.
        </p>
        <div className="registry-rule" />
      </div>

      {error && <p className="border-l-2 border-ink pl-3 text-[13px] font-medium text-ink" role="alert">{error}</p>}

      <Card>
        <CardContent className="grid grid-cols-1 gap-4 p-5 text-sm sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="review-course-title">Course title</Label>
            <Input id="review-course-title" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="review-course-code">Course code</Label>
            <Input id="review-course-code" value={draft.courseCode} onChange={(e) => setDraft({ ...draft, courseCode: e.target.value })} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle>Review &amp; edit questions <Badge variant="outline" className="tnum ml-1 font-mono">{questions.length}</Badge></CardTitle>
          <div className="flex gap-2" />
        </CardHeader>
        <CardContent className="space-y-3">
          {questions.length === 0 && (
            <EmptyState art="paper" title="No questions">
              Add questions, or go back and re-upload the file.
            </EmptyState>
          )}

          {questions.length > 0 && (
            <p className="text-xs text-muted-foreground">Select the radio for the correct answer.</p>
          )}
          {questions.map((q, i) => <QuestionCard key={q.id} q={q} label={`Q${i + 1}`} patchQ={patchQ} removeQ={removeQ} />)}

          {adding ? (
            <AddQuestionCard
              nextLabel={`Q${questions.length + 1}`}
              onAdd={addQuestion}
              onCancel={() => setAdding(false)}
            />
          ) : (
            <Button variant="outline" onClick={() => setAdding(true)} className="w-full">
              <span aria-hidden><HIcon icon={PlusIcon} size={16} /></span> Add question
            </Button>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" onClick={() => save(false)} className="max-[480px]:w-full">Save</Button>
        <Button variant="accent" onClick={() => save(true)} className="max-[480px]:w-full"><span aria-hidden><HIcon icon={Tick01Icon} size={16} /></span> Create exam</Button>
      </div>
    </div>
  );
}

function AddQuestionCard({ nextLabel, onAdd, onCancel }: {
  nextLabel: string;
  onAdd: (q: ExamQuestion) => void;
  onCancel: () => void;
}) {
  const [type, setType] = useState<'mcq' | 'theory'>('mcq');
  const [text, setText] = useState('');
  const [marks, setMarks] = useState(1);
  const [options, setOptions] = useState(['', '', '', '']);
  const [correctIndex, setCorrectIndex] = useState(1);
  const [modelAnswer, setModelAnswer] = useState('');
  const [formError, setFormError] = useState('');

  function uid(): string {
    return `q-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function doAdd() {
    if (!text.trim()) { setFormError('Write the question first.'); return; }
    if (type === 'mcq') {
      const filled = options.map((o) => o.trim());
      if (filled.filter(Boolean).length < 2) { setFormError('Give at least two options.'); return; }
      onAdd({ id: uid(), type: 'mcq', text: text.trim(), marks: marks || 0, options: filled, correctIndex, section: 'A' });
    } else {
      onAdd({ id: uid(), type: 'theory', text: text.trim(), marks: marks || 0, modelAnswer: modelAnswer.trim() || undefined, section: 'A' });
    }
  }

  return (
    <div className="rounded-[10px] border border-dashed border-slate-300 p-4 text-sm">
      <div className="mb-2 flex items-center gap-2">
        <span className="tnum font-mono text-xs font-semibold uppercase tracking-wide text-muted-foreground">{nextLabel}</span>
        <span className="text-xs text-muted-foreground">New question</span>
      </div>
      <div className="mb-2 inline-flex rounded-[10px] bg-[#F2F4F7] p-1 text-sm font-medium" role="group" aria-label="Question type">
        {(['mcq', 'theory'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setType(t)}
            aria-pressed={type === t}
            className={`rounded-[8px] px-3 py-1.5 ${type === t ? 'bg-ink text-white shadow-registry' : 'text-ink2'}`}
          >
            {t === 'mcq' ? 'Multiple choice' : 'Theory'}
          </button>
        ))}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="add-text" className="sr-only">Question text</Label>
        <Textarea id="add-text" value={text} onChange={(e) => setText(e.target.value)} rows={2} placeholder="Question text" />
      </div>
      <div className="mt-2 flex items-center gap-2">
        <Label htmlFor="add-marks" className="text-xs text-muted-foreground">Marks</Label>
        <Input id="add-marks" type="number" min={0} value={marks} onChange={(e) => setMarks(Number(e.target.value) || 0)} className="tnum h-8 w-16 px-2 text-center" />
      </div>
      {type === 'mcq' ? (
        <div className="mt-2 space-y-1.5">
          {options.map((opt, oi) => (
            <div key={oi} className="flex items-center gap-2">
              <input type="radio" name="add-correct" checked={correctIndex === oi} onChange={() => setCorrectIndex(oi)} aria-label={`Option ${oi + 1} is correct`} className="accent-[#0E7C5B]" />
              <Input value={opt} onChange={(e) => setOptions((o) => o.map((x, j) => (j === oi ? e.target.value : x)))} placeholder={`Option ${oi + 1}`} className="flex-1" aria-label={`Option ${oi + 1}`} />
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-2 grid gap-1.5">
          <Label htmlFor="add-model">Model answer</Label>
          <Textarea id="add-model" value={modelAnswer} onChange={(e) => setModelAnswer(e.target.value)} rows={2} placeholder="Model answer" />
        </div>
      )}
      {formError && <p role="alert" className="mt-2 text-sm font-semibold text-ink">{formError}</p>}
      <div className="mt-3 flex gap-2">
        <Button variant="accent" size="sm" onClick={doAdd}><span aria-hidden><HIcon icon={Tick01Icon} size={14} /></span> Add</Button>
        <Button variant="ghost" size="sm" onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  );
}

function QuestionCard({ q, label, patchQ, removeQ }: {
  q: ExamQuestion; label: string;
  patchQ: (id: string, patch: Partial<ExamQuestion>) => void;
  removeQ: (id: string) => void;
}) {
  return (
    <div className="rounded-[10px] border border-line p-4 text-sm">
      <div className="mb-2 flex items-center gap-2">
        <span className="tnum font-mono text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</span>
        <span className="text-xs text-muted-foreground">{q.type === 'mcq' ? 'Multiple choice' : 'Theory'}</span>
        <span className="ml-auto flex items-center gap-1.5">
          <span className="flex items-center rounded-[10px] border border-line bg-white focus-within:ring-2 focus-within:ring-[#0E7C5B]/40">
            <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 rounded-r-none" onClick={() => patchQ(q.id, { marks: Math.max(0, (q.marks || 0) - 1) })} aria-label={`Decrease ${label} marks`} title="Decrease marks">
              <span aria-hidden><HIcon icon={MinusIcon} size={14} /></span>
            </Button>
            <Input
              id={`rq-marks-${q.id}`}
              type="number"
              min={0}
              value={q.marks}
              onChange={(e) => patchQ(q.id, { marks: Number(e.target.value) || 0 })}
              className="tnum h-8 w-12 min-w-0 shrink-0 border-0 bg-transparent px-1 text-center shadow-none focus-visible:ring-0"
              aria-label={`${label} marks`}
              title="Marks"
            />
            <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 rounded-l-none" onClick={() => patchQ(q.id, { marks: (q.marks || 0) + 1 })} aria-label={`Increase ${label} marks`} title="Increase marks">
              <span aria-hidden><HIcon icon={PlusIcon} size={14} /></span>
            </Button>
          </span>
          <span className="text-xs text-muted-foreground">marks</span>
          <Button variant="destructive" size="icon" onClick={() => removeQ(q.id)} aria-label={`Remove ${label}`} title={`Remove ${label}`}>
            <span aria-hidden><HIcon icon={Delete01Icon} size={14} /></span>
          </Button>
        </span>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor={`rq-text-${q.id}`} className="sr-only">Question text</Label>
        <Textarea id={`rq-text-${q.id}`} value={q.text} onChange={(e) => patchQ(q.id, { text: e.target.value })} rows={2} placeholder="Question text" />
      </div>
      {q.type === 'theory' && (
        <div className="mt-2 grid gap-1.5">
          <Label htmlFor={`rq-model-${q.id}`}>Model answer</Label>
          <Textarea id={`rq-model-${q.id}`} value={q.modelAnswer ?? ''} onChange={(e) => patchQ(q.id, { modelAnswer: e.target.value })} rows={2} placeholder="Model answer" />
        </div>
      )}
      {q.type === 'mcq' && (
        <div className="mt-2 space-y-1.5">
          {(q.options ?? ['', '', '', '']).map((opt, oi) => {
            const correct = q.correctIndex === oi;
            return (
              <div key={oi} className={`flex items-center gap-2 rounded-[8px] border px-2 py-1 ${correct ? 'border-emerald/40 bg-[#ECFDF3]' : 'border-line bg-white'}`}>
                <input type="radio" name={`c-${q.id}`} checked={correct} onChange={() => patchQ(q.id, { correctIndex: oi })} title="correct answer" aria-label={`Option ${oi + 1} is correct`} className="accent-[#0E7C5B]" />
                <Input value={opt} onChange={(e) => { const opts = [...(q.options ?? ['', '', '', ''])]; opts[oi] = e.target.value; patchQ(q.id, { options: opts }); }} placeholder={`Option ${oi + 1}`} className="flex-1 border-0 bg-transparent px-1 shadow-none focus-visible:ring-0" aria-label={`Option ${oi + 1}`} />
                {correct && <span aria-hidden><HIcon icon={Tick01Icon} size={14} className="shrink-0 text-emerald" /></span>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
