import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { extractQuestionsFromFile } from '../extractText';
import type { ExamQuestion } from '../examTypes';
import { loadReviewStash, removeKey, REVIEW_STASH_KEY, saveJSON, timeAgo, type ReviewStash } from '../storage';
import HIcon from '../components/HIcon';
import { ArrowLeft01Icon, ArrowRight01Icon, FilePlusIcon, MinusIcon, PlusIcon, Tick01Icon } from '@hugeicons/core-free-icons';
import { cn } from '@/lib/utils';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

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
// Flow, parsing, validation, and navigation unchanged — restyled to the system.
// ---------------------------------------------------------------------------
export default function CreateExam() {
  const navigate = useNavigate();

  // Restore after Back from review: timetable + file name + parsed questions
  // come back intact (unless the stash is older than a day — then start clean).
  // Saved/published exams clear the stash (see ReviewExam).
  const [stashed] = useState<Partial<ReviewStash>>(() => loadReviewStash() ?? {});
  const stashQuestions = (stashed.questions ?? []) as ExamQuestion[];
  const [title, setTitle] = useState(stashed.draft?.title ?? '');
  const [courseCode, setCourseCode] = useState(stashed.draft?.courseCode ?? '');
  const [startAt, setStartAt] = useState(stashed.draft?.startAt ?? toLocalInput(new Date(Date.now() + 60 * 60 * 1000)));
  const [endAt, setEndAt] = useState(stashed.draft?.endAt ?? toLocalInput(new Date(Date.now() + 4 * 60 * 60 * 1000)));
  const [durationMin, setDurationMin] = useState(stashed.draft?.durationMin ?? 30);

  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [fileName, setFileName] = useState(stashed.fileName ?? '');
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [hasStash, setHasStash] = useState(() => stashQuestions.length > 0);

  // Keep the timetable in the stash too: a reload on this page restores
  // everything typed so far (questions + file name are preserved as-is).
  // Stashes expire after a day so yesterday's draft never haunts a new form.
  useEffect(() => {
    const prev = loadReviewStash();
    saveJSON(REVIEW_STASH_KEY, {
      savedAt: Date.now(),
      draft: { title, courseCode, startAt, endAt, durationMin },
      questions: prev?.questions ?? [],
      fileName: prev?.fileName ?? (fileName || undefined),
    });
  }, [title, courseCode, startAt, endAt, durationMin]); // eslint-disable-line react-hooks/exhaustive-deps

  function startFresh() {
    removeKey(REVIEW_STASH_KEY);
    setHasStash(false);
    setTitle(''); setCourseCode('');
    setStartAt(toLocalInput(new Date(Date.now() + 60 * 60 * 1000)));
    setEndAt(toLocalInput(new Date(Date.now() + 4 * 60 * 60 * 1000)));
    setDurationMin(30); setFileName(''); setMsg(''); setError('');
    if (fileRef.current) fileRef.current.value = '';
  }

  function continueReviewing() {
    const full = loadReviewStash();
    navigate('/lecturer/exams/new/review', {
      state: {
        questions: (full?.questions ?? []) as ExamQuestion[],
        draft: { title, courseCode, startAt, endAt, durationMin },
        fileName: full?.fileName,
      },
    });
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    setFileName(file.name);
    setUploading(true); setMsg('Extracting + parsing…'); setError('');
    try {
      const parsed = await extractQuestionsFromFile(file);
      if (parsed.length === 0) {
        setError(`Could not find any questions in "${file.name}". Check the file format.`);
        setMsg('');
        return;
      }
      const draft: ExamDraft = { title, courseCode, startAt, endAt, durationMin };
      saveJSON(REVIEW_STASH_KEY, { savedAt: Date.now(), draft, questions: parsed, fileName: file.name });
      // separate page to review + edit
      navigate('/lecturer/exams/new/review', { state: { questions: parsed, draft, fileName: file.name } });
    } catch (e) {
      setError(`Could not read file: ${(e as Error).message}`);
    } finally { setUploading(false); }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Page head — registry rule */}
      <div>
        <div className="registry-eyebrow">Lecturer · Exams · New</div>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <h1 className="registry-title text-[32px]">Create exam</h1>
          <Button variant="outline" onClick={() => navigate('/lecturer')}><span aria-hidden><HIcon icon={ArrowLeft01Icon} size={16} /></span> Back</Button>
        </div>
        <p className="mt-1 text-sm text-ink2">
          Set the timetable, upload the question file, then review everything before publishing.
        </p>
        <div className="registry-rule" />
      </div>

      {error && <p className="border-l-2 border-ink pl-3 text-[13px] font-medium text-ink" role="alert">{error}</p>}

      {hasStash ? (
        <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="text-sm text-ink2">
            <span className="tnum font-mono font-semibold text-ink">{stashQuestions.length} questions</span>
            {stashed.fileName ? <> from <span className="font-mono text-[13px]">{stashed.fileName}</span></> : null} waiting — pick up where you left off{stashed.savedAt ? ` · saved ${timeAgo(stashed.savedAt)}` : ''}.
          </p>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={startFresh}>Start fresh</Button>
            <Button variant="accent" size="sm" onClick={continueReviewing}>
              Continue reviewing <span aria-hidden><HIcon icon={ArrowRight01Icon} size={14} /></span>
            </Button>
          </div>
        </div>
      ) : null}

      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field id="new-course-title" label="Course title">
            <Input id="new-course-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Computer Fundamentals" />
          </Field>
          <Field id="new-course-code" label="Course code">
            <Input id="new-course-code" value={courseCode} onChange={(e) => setCourseCode(e.target.value)} placeholder="CSC 201" />
          </Field>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field id="new-start-at" label="Starts">
            <Input id="new-start-at" type="datetime-local" value={startAt} onChange={(e) => setStartAt(e.target.value)} className="tnum" />
          </Field>
          <Field id="new-end-at" label="Ends">
            <Input id="new-end-at" type="datetime-local" value={endAt} onChange={(e) => setEndAt(e.target.value)} className="tnum" />
          </Field>
          <div className="flex flex-col gap-1.5">
            <Label id="new-duration-label">Duration (min)</Label>
            <span role="group" aria-labelledby="new-duration-label" className="flex items-center rounded-[10px] border border-input bg-white focus-within:ring-2 focus-within:ring-[#0E7C5B]/40">
              <Button variant="ghost" size="icon" className="h-10 w-10 shrink-0 rounded-r-none" onClick={() => setDurationMin((d) => Math.max(1, d - 5))} aria-label="Decrease duration" title="Decrease duration">
                <span aria-hidden><HIcon icon={MinusIcon} size={14} /></span>
              </Button>
              <Input
                id="new-duration"
                type="number"
                min={1}
                value={durationMin}
                onChange={(e) => setDurationMin(Number(e.target.value) || 1)}
                className="tnum h-10 min-w-0 flex-1 shrink border-0 bg-transparent px-1 text-center shadow-none focus-visible:ring-0"
              />
              <Button variant="ghost" size="icon" className="h-10 w-10 shrink-0 rounded-l-none" onClick={() => setDurationMin((d) => d + 5)} aria-label="Increase duration" title="Increase duration">
                <span aria-hidden><HIcon icon={PlusIcon} size={14} /></span>
              </Button>
            </span>
          </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Upload questions</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-ink2">Excel or CSV — auto-parsed for review on the next page.</p>
          <div
            role="button"
            tabIndex={0}
            aria-label={fileName ? `Selected file ${fileName}. Activate to choose a different file.` : 'Upload question file. Activate to browse, or drag and drop a file here.'}
            onClick={() => fileRef.current?.click()}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileRef.current?.click(); } }}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); void onFile(e.dataTransfer.files?.[0]); }}
            className={cn(
              'flex cursor-pointer items-center gap-4 rounded-[14px] border border-dashed p-5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E7C5B]/40',
              dragging ? 'border-emerald bg-[#ECFDF3]' : 'border-slate-300 bg-white hover:border-ink'
            )}
          >
            <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-full', fileName ? 'bg-ink text-white' : 'bg-[#ECFDF3] text-emerald')} aria-hidden>
              <HIcon icon={fileName ? Tick01Icon : FilePlusIcon} size={20} />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">
                {fileName || 'Drop your file here or browse'}
              </span>
              <span className="tnum mt-0.5 block font-mono text-xs text-muted-foreground">
                .xlsx or .csv
              </span>
            </span>
          </div>
          <Input
            ref={fileRef}
            id="new-question-file"
            type="file"
            accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
            onChange={(e) => onFile(e.target.files?.[0])}
            className="sr-only"
            tabIndex={-1}
            aria-hidden
          />
          {uploading && <p className="text-sm text-muted-foreground" aria-live="polite">Extracting…</p>}
          {msg && <p className="text-xs text-muted-foreground" aria-live="polite">{msg}</p>}
        </CardContent>
      </Card>
    </div>
  );
}

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="mt-0.5">{children}</div>
    </div>
  );
}
