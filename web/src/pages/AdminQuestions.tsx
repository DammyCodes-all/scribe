import { useState } from 'react';
import { useStore } from '../store';
import Modal from '../components/Modal';
import { DEFAULT_THETA } from '../scoring';
import type { KeywordConcept, Question, RubricPoint } from '../types';

export default function AdminQuestions() {
  const { questions, addQuestion, updateQuestion, updateTheta, deleteQuestion, rescoring, rescoringProgress, theoryQuestions } = useStore();
  const [editing, setEditing] = useState<Question | null>(null);
  const [adding, setAdding] = useState(false);
  const [confirmDel, setConfirmDel] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-navy">Question bank</h1>
        <button onClick={() => setAdding(true)} className="rounded-lg bg-teal px-4 py-2 font-medium text-white hover:opacity-90">Add theory question</button>
      </div>

      <p className="text-sm text-gray-600">
        Changes persist and are used by the scoring engine immediately. Changing θ re-scores instantly.
        Changing a rubric or keywords re-scores that question's scripts (progress shown); cache invalidated by rubric version. Every change writes an audit entry.
      </p>

      {(rescoring || rescoringProgress) && (
        <div className="rounded-lg border border-teal/30 bg-teal/5 p-3 text-sm">
          Re-scoring {rescoring}… {rescoringProgress ? `${rescoringProgress.done}/${rescoringProgress.total}` : ''}
          <div className="mt-1 h-2 w-full rounded bg-gray-200"><div className="h-2 rounded bg-teal" style={{ width: `${rescoringProgress ? (rescoringProgress.done / Math.max(1, rescoringProgress.total)) * 100 : 0}%` }} /></div>
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr><th className="px-4 py-2">ID</th><th className="px-4 py-2">Type</th><th className="px-4 py-2">Marks</th><th className="px-4 py-2">Course</th><th className="px-4 py-2">Question</th><th className="px-4 py-2">θ</th><th className="px-4 py-2">Actions</th></tr>
          </thead>
          <tbody>
            {questions.map((q) => (
              <tr key={q.id} className="border-t border-gray-100">
                <td className="px-4 py-2 font-mono">{q.id}</td>
                <td className="px-4 py-2">{q.type}</td>
                <td className="px-4 py-2">{q.marks}</td>
                <td className="px-4 py-2">{q.course}</td>
                <td className="px-4 py-2">{q.text}</td>
                <td className="px-4 py-2">
                  {q.type === 'theory' ? (
                    <input type="number" step={0.05} min={0} max={1} value={q.theta ?? DEFAULT_THETA}
                      onChange={(e) => updateTheta(q.id, Number(e.target.value))}
                      className="w-20 rounded border border-gray-300 px-1 py-0.5" aria-label={`theta ${q.id}`} />
                  ) : '—'}
                </td>
                <td className="px-4 py-2">
                  <div className="flex gap-2">
                    {q.type === 'theory' && <button onClick={() => setEditing(q)} className="rounded border px-2 py-1 hover:bg-gray-50">Edit</button>}
                    <button onClick={() => setConfirmDel(q.id)} className="rounded border border-red-300 px-2 py-1 text-red-700 hover:bg-red-50">Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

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
            <button onClick={() => setConfirmDel(null)} className="rounded border px-4 py-1.5">Cancel</button>
            <button onClick={() => { deleteQuestion(confirmDel); setConfirmDel(null); }} className="rounded bg-red-600 px-4 py-1.5 text-white">Delete</button>
          </>}>
          <p className="text-sm text-gray-700">Delete <strong>{confirmDel}</strong>? This cannot be undone. {theoryQuestions.length} theory question(s) currently.</p>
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
        <button onClick={onClose} className="rounded border px-4 py-1.5">Cancel</button>
        <button disabled={!valid} onClick={() => onSave({
          id, course, type: 'theory', text, marks, modelAnswer,
          rubric: rubric.map((r, i) => ({ id: r.id || `${id}-r${i + 1}`, text: r.text, marks: Number(r.marks) || 0 })),
          keywords: keywords.filter((k) => k.concept.trim() !== ''),
          theta,
        })} className="rounded bg-teal px-4 py-1.5 text-white disabled:opacity-40">Save</button>
      </>}>
      <div className="space-y-3 text-sm">
        <div className="grid gap-2 sm:grid-cols-2">
          <label>ID<input value={id} onChange={(e) => setId(e.target.value)} disabled={!!initial} className="mt-1 w-full rounded border border-gray-300 px-2 py-1" /></label>
          <label>Course<input value={course} onChange={(e) => setCourse(e.target.value)} className="mt-1 w-full rounded border border-gray-300 px-2 py-1" /></label>
        </div>
        <label className="block">Question text<textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} className="mt-1 w-full rounded border border-gray-300 p-2" /></label>
        <div className="grid gap-2 sm:grid-cols-2">
          <label>Max mark<input type="number" value={marks} onChange={(e) => setMarks(Number(e.target.value))} className="mt-1 w-full rounded border border-gray-300 px-2 py-1" /></label>
          <label>Similarity threshold θ (default 0.6)<input type="number" step={0.05} min={0} max={1} value={theta} onChange={(e) => setTheta(Number(e.target.value))} className="mt-1 w-full rounded border border-gray-300 px-2 py-1" /></label>
        </div>
        <label className="block">Model answer<textarea value={modelAnswer} onChange={(e) => setModelAnswer(e.target.value)} rows={2} className="mt-1 w-full rounded border border-gray-300 p-2" /></label>

        <fieldset className="rounded border border-gray-200 p-3">
          <legend className="font-medium text-navy">Rubric points (marks must sum to max mark)</legend>
          {rubric.map((r, i) => (
            <div key={i} className="mt-2 flex gap-2">
              <input value={r.text} onChange={(e) => setRubricRow(i, { text: e.target.value })} placeholder="Rubric point text" className="flex-1 rounded border border-gray-300 px-2 py-1" />
              <input type="number" value={r.marks} onChange={(e) => setRubricRow(i, { marks: Number(e.target.value) })} className="w-20 rounded border border-gray-300 px-2 py-1" aria-label="marks" />
              <button onClick={() => setRubric((rows) => rows.filter((_, j) => j !== i))} className="rounded border px-2" aria-label="remove">✕</button>
            </div>
          ))}
          <button onClick={() => setRubric((rows) => [...rows, { id: '', text: '', marks: 0 }])} className="mt-2 rounded border px-2 py-1">+ Add point</button>
          <div className={`mt-2 text-xs ${rubricSum === marks ? 'text-green-700' : 'text-red-700'}`}>Sum = {rubricSum} / {marks} {rubricSum === marks ? '✓' : '— must equal max mark'}</div>
        </fieldset>

        <fieldset className="rounded border border-gray-200 p-3">
          <legend className="font-medium text-navy">Required keywords (comma-separated synonyms)</legend>
          {keywords.map((k, i) => (
            <div key={i} className="mt-2 flex gap-2">
              <input value={k.concept} onChange={(e) => setKeywords((rows) => rows.map((x, j) => (j === i ? { ...x, concept: e.target.value } : x)))} placeholder="concept" className="w-1/3 rounded border border-gray-300 px-2 py-1" />
              <input value={k.synonyms.join(', ')} onChange={(e) => setKeywords((rows) => rows.map((x, j) => (j === i ? { ...x, synonyms: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) } : x)))} placeholder="synonyms, comma-separated" className="flex-1 rounded border border-gray-300 px-2 py-1" />
              <button onClick={() => setKeywords((rows) => rows.filter((_, j) => j !== i))} className="rounded border px-2" aria-label="remove keyword">✕</button>
            </div>
          ))}
          <button onClick={() => setKeywords((rows) => [...rows, { concept: '', synonyms: [] }])} className="mt-2 rounded border px-2 py-1">+ Add keyword</button>
        </fieldset>
      </div>
    </Modal>
  );
}
