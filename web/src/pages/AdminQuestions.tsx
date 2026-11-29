import { useState } from 'react';
import { useStore } from '../store';
import Modal from '../components/Modal';
import EmptyState from '../components/EmptyState';
import HIcon from '../components/HIcon';
import { PlusIcon, Tick01Icon, Cancel01Icon, Delete01Icon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DEFAULT_THETA } from '../scoring';
import type { KeywordConcept, Question, RubricPoint } from '../types';

export default function AdminQuestions() {
  const { questions, addQuestion, updateQuestion, updateTheta, deleteQuestion, rescoring, rescoringProgress, theoryQuestions } = useStore();
  const [editing, setEditing] = useState<Question | null>(null);
  const [adding, setAdding] = useState(false);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Page head — registry rule */}
      <div>
        <div className="registry-eyebrow">Administrator · Question bank · CSC 201</div>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="registry-title mt-1 text-[32px]">Question bank</h1>
        </div>
        <p className="mt-1 text-[15px] text-ink2">
          {questions.length} questions · {theoryQuestions.length} theory · θ tunable per question — theory text, rubric, keywords, and θ, the inputs every suggestion is built from.
        </p>
        <div className="registry-rule" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl border-l-2 border-ink pl-3 text-[13px] leading-relaxed text-ink2">
          Changes persist and are used by the scoring engine immediately. Changing θ re-scores instantly.
          Changing a rubric or keywords re-scores that question's scripts (progress shown); cache invalidated by rubric version. Every change writes an audit entry.
        </p>
        <Button variant="accent" onClick={() => setAdding(true)} className="w-full min-[480px]:w-auto"><HIcon icon={PlusIcon} size={14} />Add theory question</Button>
      </div>

      {(rescoring || rescoringProgress) && (
        <div className="card card-pad text-sm" role="status" aria-live="polite">
          <span className="tnum">Re-scoring {rescoring}… {rescoringProgress ? `${rescoringProgress.done}/${rescoringProgress.total}` : ''}</span>
          <div className="mt-2 h-2 w-full rounded-full bg-[#EAECF0]"><div className="h-2 rounded-full bg-emerald transition-all" style={{ width: `${rescoringProgress ? (rescoringProgress.done / Math.max(1, rescoringProgress.total)) * 100 : 0}%` }} /></div>
        </div>
      )}

      {questions.length === 0 ? (
        <EmptyState
          art="paper"
          title="No questions in the bank"
          action={
            <Button variant="accent" onClick={() => setAdding(true)}><HIcon icon={PlusIcon} size={14} />Add theory question</Button>
          }
        >
          Add the first theory question — text, rubric, keywords, and θ — and scoring suggestions build from there.
        </EmptyState>
      ) : (
      <div className="overflow-x-auto rounded-[14px] border border-line bg-white shadow-registry">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="px-5 py-3.5 font-mono text-[11px] uppercase tracking-[0.08em]">ID</TableHead>
              <TableHead className="px-5 py-3.5 font-mono text-[11px] uppercase tracking-[0.08em]">Type</TableHead>
              <TableHead className="px-5 py-3.5 font-mono text-[11px] uppercase tracking-[0.08em]">Marks</TableHead>
              <TableHead className="px-5 py-3.5 font-mono text-[11px] uppercase tracking-[0.08em]">Course</TableHead>
              <TableHead className="px-5 py-3.5 font-mono text-[11px] uppercase tracking-[0.08em]">Question</TableHead>
              <TableHead className="px-5 py-3.5 font-mono text-[11px] uppercase tracking-[0.08em]">θ</TableHead>
              <TableHead className="px-5 py-3.5 font-mono text-[11px] uppercase tracking-[0.08em]"><span className="sr-only">Actions</span>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {questions.map((q) => (
              <TableRow key={q.id}>
                <TableCell className="px-5 py-4 font-mono tnum">{q.id}</TableCell>
                <TableCell className="px-5 py-4 text-ink2">{q.type}</TableCell>
                <TableCell className="px-5 py-4 tnum">{q.marks}</TableCell>
                <TableCell className="px-5 py-4 text-ink2">{q.course}</TableCell>
                <TableCell className="max-w-xs px-5 py-4 text-ink2">{q.text}</TableCell>
                <TableCell className="px-5 py-4">
                  {q.type === 'theory' ? (
                    <Input type="number" step={0.05} min={0} max={1} value={q.theta ?? DEFAULT_THETA}
                      onChange={(e) => updateTheta(q.id, Number(e.target.value))}
                      className="w-20 tnum" aria-label={`Similarity threshold for ${q.id}`} />
                  ) : <span className="text-muted-foreground">—</span>}
                </TableCell>
                <TableCell className="px-5 py-4">
                  <div className="flex flex-wrap gap-2">
                    {q.type === 'theory' && <Button variant="outline" size="sm" onClick={() => setEditing(q)}>Edit</Button>}
                    <Button variant="destructive" size="sm" onClick={() => setConfirmDel(q.id)}>Delete</Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      )}

      {(adding || editing) && (
        <TheoryForm
          initial={editing ?? undefined}
          onClose={() => { setAdding(false); setEditing(null); }}
          onSave={(q) => { if (editing) updateQuestion(q.id, q); else addQuestion(q); setAdding(false); setEditing(null); }}
        />
      )}

      {confirmDel && (
        <Modal title="Delete question?" onClose={() => setConfirmDel(null)}
          footer={<>
            <Button variant="outline" onClick={() => setConfirmDel(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => { deleteQuestion(confirmDel); setConfirmDel(null); }}><HIcon icon={Delete01Icon} size={14} />Delete</Button>
          </>}>
          <p className="text-sm text-ink2">Delete <strong className="font-mono tnum">{confirmDel}</strong>? This cannot be undone. {theoryQuestions.length} theory question(s) currently.</p>
        </Modal>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Add/Edit theory question form
// ---------------------------------------------------------------------------

function TheoryForm({ initial, onClose, onSave }: { initial?: Question; onClose: () => void; onSave: (q: Question) => void }) {
  const [id, setId] = useState(initial?.id ?? `Q-B${Date.now() % 1000}`);
  const [course, setCourse] = useState(initial?.course ?? 'CSC 201: Computer Fundamentals');
  const [text, setText] = useState(initial?.text ?? '');
  const [marks, setMarks] = useState(initial?.marks ?? 10);
  const [modelAnswer, setModelAnswer] = useState(initial?.modelAnswer ?? '');
  const [rubric, setRubric] = useState<RubricPoint[]>(initial?.rubric ?? [{ id: `${id}-r1`, text: '', marks: marks }]);
  const [keywords, setKeywords] = useState<KeywordConcept[]>(initial?.keywords ?? []);
  const [theta, setTheta] = useState(initial?.theta ?? DEFAULT_THETA);

  const rubricSum = rubric.reduce((s, r) => s + (Number(r.marks) || 0), 0);
  const valid = text.trim() !== '' && rubricSum === marks && rubric.every((r) => r.text.trim() !== '') && id.trim() !== '';

  function setRubricRow(i: number, patch: Partial<RubricPoint>) {
    setRubric((rows) => rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  }

  return (
    <Modal title={initial ? `Edit ${initial.id}` : 'Add theory question'} onClose={onClose}
      footer={<>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button variant="accent" disabled={!valid} onClick={() => onSave({
          id, course, type: 'theory', text, marks, modelAnswer,
          rubric: rubric.map((r, i) => ({ id: r.id || `${id}-r${i + 1}`, text: r.text, marks: Number(r.marks) || 0 })),
          keywords: keywords.filter((k) => k.concept.trim() !== ''),
          theta,
        })}>Save</Button>
      </>}>
      <div className="space-y-4 text-sm">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="tq-id">ID</Label>
            <Input id="tq-id" value={id} onChange={(e) => setId(e.target.value)} disabled={!!initial} className="font-mono tnum" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="tq-course">Course</Label>
            <Input id="tq-course" value={course} onChange={(e) => setCourse(e.target.value)} />
          </div>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="tq-text">Question text</Label>
          <Textarea id="tq-text" value={text} onChange={(e) => setText(e.target.value)} rows={2} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="tq-marks">Max mark</Label>
            <Input id="tq-marks" type="number" value={marks} onChange={(e) => setMarks(Number(e.target.value))} className="tnum" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="tq-theta">Threshold θ</Label>
            <Input id="tq-theta" type="number" step={0.05} min={0} max={1} value={theta} onChange={(e) => setTheta(Number(e.target.value))} className="tnum" />
          </div>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="tq-model">Model answer</Label>
          <Textarea id="tq-model" value={modelAnswer} onChange={(e) => setModelAnswer(e.target.value)} rows={2} />
        </div>

        <fieldset className="rounded-[10px] border border-line p-4">
          <legend className="px-1 font-display text-sm font-semibold text-ink">Rubric</legend>
          {rubric.map((r, i) => (
            <div key={i} className="mt-2 flex gap-2">
              <Input value={r.text} onChange={(e) => setRubricRow(i, { text: e.target.value })} placeholder="Rubric point text" aria-label={`Rubric point ${i + 1} text`} className="flex-1" />
              <Input type="number" value={r.marks} onChange={(e) => setRubricRow(i, { marks: Number(e.target.value) })} className="w-20 tnum" aria-label={`Rubric point ${i + 1} marks`} />
              <Button variant="outline" size="sm" onClick={() => setRubric((rows) => rows.filter((_, j) => j !== i))} aria-label={`Remove rubric point ${i + 1}`}><span aria-hidden><HIcon icon={Cancel01Icon} size={14} /></span></Button>
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={() => setRubric((rows) => [...rows, { id: '', text: '', marks: 0 }])} className="mt-3"><HIcon icon={PlusIcon} size={14} />Add point</Button>
          <div role="status" className={`mt-2 font-mono text-xs tnum ${rubricSum === marks ? 'text-emerald' : 'font-semibold text-ink'}`}>Sum = {rubricSum} / {marks} {rubricSum === marks ? <span aria-hidden className="inline-flex align-[-2px]"><HIcon icon={Tick01Icon} size={14} /></span> : '— must equal max mark'}</div>
        </fieldset>

        <fieldset className="rounded-[10px] border border-line p-4">
          <legend className="px-1 font-display text-sm font-semibold text-ink">Keywords</legend>
          {keywords.map((k, i) => (
            <div key={i} className="mt-2 flex gap-2">
              <Input value={k.concept} onChange={(e) => setKeywords((rows) => rows.map((x, j) => (j === i ? { ...x, concept: e.target.value } : x)))} placeholder="concept" aria-label={`Keyword ${i + 1} concept`} className="w-1/3" />
              <Input value={k.synonyms.join(', ')} onChange={(e) => setKeywords((rows) => rows.map((x, j) => (j === i ? { ...x, synonyms: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) } : x)))} placeholder="synonyms, comma-separated" aria-label={`Keyword ${i + 1} synonyms`} className="flex-1" />
              <Button variant="outline" size="sm" onClick={() => setKeywords((rows) => rows.filter((_, j) => j !== i))} aria-label={`Remove keyword ${i + 1}`}><span aria-hidden><HIcon icon={Cancel01Icon} size={14} /></span></Button>
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={() => setKeywords((rows) => [...rows, { concept: '', synonyms: [] }])} className="mt-3"><HIcon icon={PlusIcon} size={14} />Add keyword</Button>
        </fieldset>
      </div>
    </Modal>
  );
}
