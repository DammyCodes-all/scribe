import { Link } from 'react-router-dom';
import { useStore } from '../store';
import { CANDIDATE_SCRIPT_ID } from '../seed/scripts';
import { objectiveScore } from '../store';
import StatusBadge from '../components/StatusBadge';

export default function CandidateSubmitted() {
  const { scripts, questions } = useStore();
  const script = scripts.find((s) => s.id === CANDIDATE_SCRIPT_ID);
  const obj = script ? objectiveScore(script, questions) : 0;
  const objTotal = questions.filter((q) => q.type === 'mcq').length;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="rounded-lg border border-green-200 bg-green-50 p-5">
        <h1 className="text-xl font-semibold text-green-800">Submission received</h1>
        <p className="mt-1 text-sm text-green-700">Your answers are locked. Thank you.</p>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-5">
        <div className="text-sm text-gray-500">Time-stamped submission receipt</div>
        <div className="mt-1 font-mono text-lg text-navy">Script ID: {script?.id ?? CANDIDATE_SCRIPT_ID}</div>
        <div className="text-xs text-gray-500">{script ? new Date(script.submittedAt).toLocaleString() : ''}</div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-gray-200 bg-white p-5">
          <div className="text-sm text-gray-500">Objective score</div>
          <div className="mt-1 text-2xl font-semibold text-navy">{obj} / {objTotal}</div>
          <div className="text-xs text-gray-400">shown immediately</div>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white p-5">
          <div className="text-sm text-gray-500">Theory score</div>
          <div className="mt-1 text-lg font-semibold text-amber-700">Pending lecturer review.</div>
          {script && <div className="mt-1"><StatusBadge status={script.status} /></div>}
        </div>
      </div>

      <Link to="/pipeline" className="inline-block rounded-lg bg-teal px-5 py-2.5 font-medium text-white hover:opacity-90">
        See how your answers are scored
      </Link>
    </div>
  );
}
