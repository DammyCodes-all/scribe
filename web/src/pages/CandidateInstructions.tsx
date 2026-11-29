import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import { COURSE } from '../seed/questions';
import { wordCount } from '../scoring';
import WordCounter from '../components/WordCounter';
import HIcon from '../components/HIcon';
import { PlayIcon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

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
      {/* Page head — registry rule */}
      <div>
        <div className="registry-eyebrow">Candidate · Instructions · CSC 201</div>
        <h1 className="registry-title mt-1 font-display text-[34px]">Exam instructions</h1>
        <p className="mt-1 text-sm text-ink2">Read what to expect, try practice mode, then start your timed exam.</p>
        <div className="registry-rule" />
      </div>

      {/* What to expect */}
      <div className="card card-pad">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold">Exam details</h2>
          <span className="stamp">LASU/DEMO/001</span>
        </div>
        <ul className="mt-3 space-y-1.5 text-sm text-ink2">
          <li><strong className="font-semibold text-ink">Course:</strong> {COURSE} (demo)</li>
          <li><strong className="font-semibold text-ink">Candidate exam number:</strong> <span className="tnum font-mono">LASU/DEMO/001</span></li>
          <li><strong className="font-semibold text-ink">Duration:</strong> <span className="tnum">30 minutes</span> (demo timer configurable)</li>
          <li><strong className="font-semibold text-ink">Section A:</strong> <span className="tnum">5 MCQs, 1 mark each (5 marks)</span></li>
          <li><strong className="font-semibold text-ink">Section B:</strong> <span className="tnum">3 theory questions, 10 marks each (30 marks)</span></li>
          <li><strong className="font-semibold text-ink">Total:</strong> <span className="tnum">35 marks</span></li>
        </ul>
        <p className="mt-3 border-l-2 border-ink pl-3 text-[13px] text-ink2">Theory answers are plain text. Theory marks are advisory and pending lecturer review.</p>
      </div>

      {/* Practice mode — quiet box, not scored */}
      <div className="card card-pad">
        <Button variant="ghost" onClick={() => setPractice((p) => !p)} aria-expanded={practice} className="px-0 font-semibold text-ink hover:bg-transparent hover:text-emerald">
          {practice ? 'Hide practice mode' : 'Practice mode'}
        </Button>
        {practice && (
          <div className="mt-3 border-t border-line pt-3">
            <p className="mb-2 text-sm text-muted-foreground">One-question typing practice (not scored).</p>
            <p className="mb-2 text-sm font-semibold text-ink">Practice: Differentiate between a compiler and an interpreter.</p>
            <Label htmlFor="practice-answer" className="sr-only">Practice answer</Label>
            <Textarea
              id="practice-answer"
              value={practiceText}
              onChange={(e) => setPracticeText(e.target.value)}
              rows={4}
              placeholder="Type your answer…"
            />
            <div className="mt-1.5"><WordCounter count={wordCount(practiceText)} /></div>
          </div>
        )}
      </div>

      {/* Timer option + the one accent action */}
      <div className="card card-pad flex flex-wrap items-center justify-between gap-3">
        <div className="grid gap-1.5">
          <Label htmlFor="demo-timer">Demo timer</Label>
          <select
            id="demo-timer"
            value={demoTimer}
            onChange={(e) => setDemoTimer(Number(e.target.value) as 30 | 5)}
            className="tnum w-44 rounded-[10px] border border-line bg-white px-2 py-2 text-sm"
          >
            <option value={30}>30 min (default)</option>
            <option value={5}>5 min</option>
          </select>
        </div>
        <Button variant="accent" size="lg" onClick={start} className="w-full sm:w-auto"><span aria-hidden="true"><HIcon icon={PlayIcon} size={16} /></span>Start Exam</Button>
      </div>
    </div>
  );
}
