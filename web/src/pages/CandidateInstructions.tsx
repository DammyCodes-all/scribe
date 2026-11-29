import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import { COURSE } from '../seed/questions';
import { wordCount } from '../scoring';
import WordCounter from '../components/WordCounter';

import { removeKey, DRAFT_KEY } from '../storage';

export default function CandidateInstructions() {
  const navigate = useNavigate();
  const { setRole, addAudit } = useStore();
  const [demoTimer, setDemoTimer] = useState<30 | 5>(30);
  const [practice, setPractice] = useState(false);
  const [practiceText, setPracticeText] = useState('');

  function start() {
    setRole('candidate');
    removeKey(DRAFT_KEY);
    addAudit('exam start', 'LASU/DEMO/001', `Demo timer ${demoTimer} min`);
    navigate(`/candidate/exam?timer=${demoTimer}`);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-navy">Exam instructions</h1>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-5">
        <h2 className="font-semibold text-navy">Exam details</h2>
        <ul className="mt-2 space-y-1 text-sm text-gray-700">
          <li><strong>Course:</strong> {COURSE} (demo)</li>
          <li><strong>Candidate exam number:</strong> LASU/DEMO/001</li>
          <li><strong>Duration:</strong> 30 minutes (demo timer configurable)</li>
          <li><strong>Section A:</strong> 5 MCQs, 1 mark each (5 marks)</li>
          <li><strong>Section B:</strong> 3 theory questions, 10 marks each (30 marks)</li>
          <li><strong>Total:</strong> 35 marks</li>
        </ul>
        <p className="mt-3 text-xs text-gray-500">Theory answers are plain text. Theory marks are advisory and pending lecturer review.</p>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-5">
        <button onClick={() => setPractice((p) => !p)} className="font-medium text-teal hover:underline">
          {practice ? 'Hide practice mode' : 'Practice mode'}
        </button>
        {practice && (
          <div className="mt-3">
            <p className="mb-2 text-sm text-gray-600">One-question typing practice (not scored).</p>
            <p className="mb-2 text-sm font-medium text-navy">Practice: Differentiate between a compiler and an interpreter.</p>
            <textarea
              value={practiceText}
              onChange={(e) => setPracticeText(e.target.value)}
              rows={4}
              className="w-full rounded border border-gray-300 p-2 text-base"
              placeholder="Type your answer…"
            />
            <div className="mt-1"><WordCounter count={wordCount(practiceText)} /></div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white p-5">
        <label className="text-sm text-gray-700">
          <strong>Demo timer:</strong>{' '}
          <select value={demoTimer} onChange={(e) => setDemoTimer(Number(e.target.value) as 30 | 5)} className="rounded border border-gray-300 px-2 py-1">
            <option value={30}>30 min (default)</option>
            <option value={5}>5 min</option>
          </select>
        </label>
        <button onClick={start} className="rounded-lg bg-navy px-5 py-2.5 font-medium text-white hover:opacity-90">Start Exam</button>
      </div>
    </div>
  );
}
