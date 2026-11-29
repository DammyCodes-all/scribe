import { Link } from 'react-router-dom';
import { useStore } from '../store';
import { CANDIDATE_SCRIPT_ID } from '../seed/scripts';
import { objectiveScore } from '../store';
import StatusBadge from '../components/StatusBadge';
import { Button } from '@/components/ui/button';

export default function CandidateSubmitted() {
  const { scripts, questions } = useStore();
  const script = scripts.find((s) => s.id === CANDIDATE_SCRIPT_ID);
  const obj = script ? objectiveScore(script, questions) : 0;
  const objTotal = questions.filter((q) => q.type === 'mcq').length;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {/* Page head — registry rule */}
      <div>
        <div className="registry-eyebrow">Candidate · Receipt</div>
        <h1 className="registry-title mt-1 font-display text-[34px]">Submission received</h1>
        <p className="mt-1 text-sm text-ink2">Your answers are locked. Thank you.</p>
        <div className="registry-rule" />
      </div>

      {/* Success wash — calm confirmation */}
      <div className="rounded-[14px] border border-emerald/20 bg-[#ECFDF3] p-5 shadow-registry">
        <div className="flex items-center gap-2">
          <span className="status-dot bg-emerald" aria-hidden />
          <h2 className="font-display text-lg font-semibold text-ink">Submission received</h2>
        </div>
        <p className="mt-1 text-sm text-ink2">Your answers are locked. Thank you.</p>
      </div>

      {/* Receipt — stamp-led */}
      <div className="card card-pad">
        <div className="registry-eyebrow">Time-stamped submission receipt</div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="stamp">Script ID: {script?.id ?? CANDIDATE_SCRIPT_ID}</span>
        </div>
        <div className="tnum mt-1.5 font-mono text-xs text-muted-foreground">{script ? new Date(script.submittedAt).toLocaleString() : ''}</div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card card-pad">
          <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Objective score</div>
          <div className="tnum mt-1 font-display text-3xl font-semibold text-ink">{obj} <span className="text-base font-normal text-muted-foreground">/ {objTotal}</span></div>
          <div className="mt-1 text-xs text-muted-foreground">shown immediately</div>
        </div>
        <div className="card card-pad">
          <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Theory score</div>
          <div className="mt-1 text-lg font-semibold text-ink">Pending lecturer review.</div>
          {script && <div className="mt-2"><StatusBadge status={script.status} /></div>}
        </div>
      </div>

      <Button variant="accent" size="lg" asChild className="w-full sm:w-auto">
        <Link to="/pipeline">See how your answers are scored</Link>
      </Button>
    </div>
  );
}
