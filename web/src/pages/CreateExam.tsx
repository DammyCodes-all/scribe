import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { extractQuestionsFromFile } from '../extractText';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export interface ExamDraft {
  title: string; courseCode: string; startAt: string; endAt: string; durationMin: number;
}

export function toLocalInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// ---------------------------------------------------------------------------
// Create exam page. NOT shown on lecturer home; opens only after "Create Exam".
// Bulk upload only; after parsing, go to a SEPARATE review + edit page.
// ---------------------------------------------------------------------------
export default function CreateExam() {
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [startAt, setStartAt] = useState(toLocalInput(new Date(Date.now() + 60 * 60 * 1000)));
  const [endAt, setEndAt] = useState(toLocalInput(new Date(Date.now() + 4 * 60 * 60 * 1000)));
  const [durationMin, setDurationMin] = useState(30);

  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  async function onFile(file: File | undefined) {
    if (!file) return;
    setUploading(true); setMsg('Extracting + parsing…'); setError('');
    try {
      const parsed = await extractQuestionsFromFile(file);
      if (parsed.length === 0) {
        setError(`Could not find any questions in "${file.name}". Check the file format.`);
        setMsg('');
        return;
      }
      const draft: ExamDraft = { title, courseCode, startAt, endAt, durationMin };
      // separate page to review + edit
      navigate('/lecturer/exams/new/review', { state: { questions: parsed, draft } });
    } catch (e) {
      setError(`Could not read file: ${(e as Error).message}`);
    } finally { setUploading(false); }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-navy">Create Exam</h1>
        <Button variant="outline" onClick={() => navigate('/lecturer')}>← Back</Button>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <Card>
        <CardContent className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
          <Field label="Course title" helper="Full name of the course, e.g. Computer Fundamentals.">
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Computer Fundamentals" />
          </Field>
          <Field label="Course code" helper="Short code students enter, e.g. CSC 201.">
            <input value={courseCode} onChange={(e) => setCourseCode(e.target.value)} placeholder="CSC 201" />
          </Field>
          <Field label="Exam start date and time" helper="Students can begin at/after this time. Before it, 'Exam not open yet'.">
            <input type="datetime-local" value={startAt} onChange={(e) => setStartAt(e.target.value)} />
          </Field>
          <Field label="Exam end date and time" helper="Exam closes; nobody can start or submit after this. After it, 'Exam closed'.">
            <input type="datetime-local" value={endAt} onChange={(e) => setEndAt(e.target.value)} />
          </Field>
          <Field label="Duration in minutes" helper="How long each student has once they begin, e.g. 30. Cut off at the end time; never past it.">
            <input type="number" min={1} value={durationMin} onChange={(e) => setDurationMin(Number(e.target.value) || 1)} />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Upload questions</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-gray-600">Upload a question file (<strong>Excel .xlsx</strong> or <strong>CSV</strong>). It auto-parses into questions; you'll review + edit on the next page.</p>
          <input type="file" accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" onChange={(e) => onFile(e.target.files?.[0])} />
          {uploading && <p className="text-sm text-gray-500">Extracting…</p>}
          {msg && <p className="text-xs text-gray-600">{msg}</p>}
          <p className="text-xs text-gray-500">Excel (.xlsx) or CSV only.</p>
        </CardContent>
      </Card>
    </div>
  );
}

function Field({ label, helper, children }: { label: string; helper: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="block text-sm font-medium leading-none">{label}</label>
      <div className="mt-1">{children}</div>
      <p className="text-xs text-gray-500">{helper}</p>
    </div>
  );
}
