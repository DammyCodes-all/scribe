import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useStore } from '../store';
import { useToast } from '../components/Toast';
import StatusBadge from '../components/StatusBadge';
import type { Score } from '../types';
import HighlightedAnswer from '../components/HighlightedAnswer';
import RubricPoints from '../components/RubricPoints';

export default function LecturerReview() {
  const { scriptId } = useParams();
  const { scripts, questions, scoresFor, approve, override, scriptStatus } = useStore();
  const { toast } = useToast();
  const [tab, setTab] = useState(0);
  const [overriding, setOverriding] = useState(false);
  const [overrideVal, setOverrideVal] = useState('');
  const [comment, setComment] = useState('');
  const [matchLink, setMatchLink] = useState<string | null>(null);

  const script = scripts.find((s) => s.id === scriptId);
  const theoryQs = questions.filter((q) => q.type === 'theory');
  const q = theoryQs[tab];
  if (!script || !q) return <p className="text-gray-500">Script not found.</p>;

  const score = scoresFor(script.id).find((s) => s.questionId === q.id);
  const answer = (script.answers[q.id] as string) ?? '';
  const max = q.marks;
  const status = scriptStatus(script.id);
  const integrityFlag = score?.flags.find((f) => f.startsWith('Integrity'));
  const matchId = integrityFlag?.match(/SCR-\d+/)?.[0];
  const matchingScript = matchId ? scripts.find((s) => s.id === matchId) : undefined;

  function doApprove() {
    approve(script!.id, q!.id);
    toast('Mark approved.', 'success');
  }
  function doOverride() {
    const val = Number(overrideVal);
    if (overrideVal === '' || Number.isNaN(val) || val < 0 || val > max) { toast(`Override must be 0–${max}.`, 'error'); return; }
    if (!comment.trim()) { toast('A comment is mandatory on override.', 'error'); return; }
    override(script!.id, q!.id, val, comment.trim());
    setOverriding(false); setOverrideVal(''); setComment('');
    toast('Override saved.', 'success');
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold text-navy">Review {script.id}</h1>
          <StatusBadge status={status} />
        </div>
        <Link to="/lecturer" className="rounded border px-3 py-1 text-sm hover:bg-gray-50">← Dashboard</Link>
      </div>
      <p className="text-sm text-gray-600">Suggested marks are advisory. Final marks are set by the lecturer. Blind marking; no candidate names.</p>

      {/* Question tabs */}
      <div className="flex gap-1 border-b border-gray-200">
        {theoryQs.map((t, i) => (
          <button key={t.id} onClick={() => { setTab(i); setMatchLink(null); }}
            className={`px-4 py-2 text-sm font-medium ${i === tab ? 'border-b-2 border-teal text-teal' : 'text-gray-500'}`}>
            {t.id}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Candidate answer (left) */}
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <h2 className="mb-1 font-semibold text-navy">Candidate answer</h2>
          <p className="mb-2 text-xs text-gray-500">{q.text} · {max} marks</p>
          {/* highlight matching sentences for each covered rubric point */}
          <MatchHighlight answer={answer} score={score} />
        </div>

        {/* Model answer + rubric (right) */}
        <div className="space-y-3 rounded-lg border border-gray-200 bg-white p-4">
          <div>
            <h2 className="mb-1 font-semibold text-navy">Model answer</h2>
            <p className="text-sm text-gray-700">{q.modelAnswer}</p>
          </div>
          <div>
            <h2 className="mb-1 font-semibold text-navy">Rubric</h2>
            <RubricPoints rubric={q.rubric ?? []} points={score?.points} />
          </div>
        </div>
      </div>

      {/* Panel */}
      <div className="rounded-lg border border-gray-200 bg-white p-4">
        <div className="flex flex-wrap gap-4 text-sm">
          <span>K = <strong>{(score?.K ?? 0).toFixed(2)}</strong></span>
          <span>S = <strong>{(score?.S ?? 0).toFixed(2)}</strong></span>
          <span>Suggested = <strong>{score?.suggested ?? 0}</strong> / {max}</span>
          <span>Final = <strong>{score?.final ?? '—'}</strong></span>
          <span>θ = {q.theta ?? 0.6}</span>
          <span className={`rounded px-2 py-0.5 text-xs ${score?.source === 'fallback' ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`}>
            {score?.source === 'fallback' ? 'Offline fallback' : `Scored by ${score?.source === 'cache' ? 'cache' : 'SBERT service'}`}
          </span>
          {score?.reviewed && <span className="rounded bg-blue-100 px-2 py-0.5 text-xs text-blue-800">Reviewed</span>}
        </div>

        {score && score.flags.length > 0 && (
          <div className="mt-3 rounded border border-amber-200 bg-amber-50 p-3 text-sm">
            <div className="font-medium text-amber-800">Flag reason (plain English)</div>
            <ul className="mt-1 list-disc pl-5 text-amber-800">{score.flags.map((f, i) => <li key={i}>{f}</li>)}</ul>
            {matchId && matchingScript && (
              <button onClick={() => setMatchLink(matchingScript.id)} className="mt-2 text-xs underline">See matching script {matchingScript.id} side by side</button>
            )}
          </div>
        )}
      </div>

      {/* Similarity side-by-side */}
      {matchLink && matchingScript && (
        <div className="rounded-lg border border-red-200 bg-white p-4">
          <h3 className="mb-2 font-semibold text-navy">Similarity match: {script.id} vs {matchingScript.id}</h3>
          <div className="grid gap-3 lg:grid-cols-2 text-sm">
            <Box title={script.id}><pre className="whitespace-pre-wrap">{answer || '(empty)'}</pre></Box>
            <Box title={matchingScript.id}><pre className="whitespace-pre-wrap">{(matchingScript.answers[q.id] as string) || '(empty)'}</pre></Box>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={doApprove} className="rounded-lg bg-teal px-4 py-2 font-medium text-white hover:opacity-90">Approve suggested mark</button>
        <button onClick={() => { setOverriding((o) => !o); setOverrideVal(String(score?.final ?? score?.suggested ?? 0)); }} className="rounded-lg border border-navy px-4 py-2 font-medium text-navy hover:bg-gray-50">Override</button>
      </div>

      {overriding && (
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-sm">Mark (0–{max})<input type="number" min={0} max={max} step={0.5} value={overrideVal} onChange={(e) => setOverrideVal(e.target.value)} className="ml-2 w-24 rounded border border-gray-300 px-2 py-1" /></label>
          </div>
          <label className="mt-3 block text-sm">Comment (mandatory on override)
            <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={2} className="mt-1 w-full rounded border border-gray-300 p-2" placeholder="Why are you overriding?" />
          </label>
          <div className="mt-3 flex gap-2">
            <button onClick={doOverride} className="rounded bg-teal px-4 py-1.5 text-white">Save override</button>
            <button onClick={() => setOverriding(false)} className="rounded border px-4 py-1.5">Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}

function Box({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="rounded border border-gray-200 p-2"><div className="mb-1 text-xs text-gray-500">{title}</div>{children}</div>;
}

function MatchHighlight({ answer, score }: { answer: string; score?: Score }) {
  if (!answer.trim()) return <p className="italic text-gray-400">(empty answer)</p>;
  const matches = (score?.points ?? []).filter((p) => p.covered && p.bestSentence);
  return (
    <div>
      <HighlightedAnswer answer={answer} match={matches[0]?.bestSentence} />
      {matches.length > 0 && (
        <ul className="mt-2 space-y-1 text-xs">
          {matches.map((m, i) => (
            <li key={i} className="rounded bg-green-50 px-2 py-1"><span className="rounded bg-green-200">{m.bestSentence}</span> → covers rubric point</li>
          ))}
        </ul>
      )}
    </div>
  );
}
