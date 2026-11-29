import { Link } from 'react-router-dom';
import HIcon from '../components/HIcon';
import { ArrowLeft01Icon } from '@hugeicons/core-free-icons';

// Spec §6.13. Evaluation figures are NEVER faked.
const ROWS: { category: string; criteria: string }[] = [
  { category: 'Agreement with lecturer', criteria: 'Pearson, QWK, MAE, RMSE' },
  { category: 'Review workload', criteria: '% flagged, override rate' },
  { category: 'Efficiency', criteria: 'Marking time, turnaround' },
  { category: 'Reliability', criteria: 'Stress test, recovery after power loss' },
  { category: 'Integrity', criteria: 'Flag rate on copied vs paraphrased answers' },
  { category: 'Usability', criteria: 'SUS' },
  { category: 'Cost', criteria: 'Marking hours, printing' },
];

export default function Evaluation() {
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      {/* Page head — registry rule */}
      <div>
        <p className="registry-eyebrow">Reference · Evaluation · CBT-TQS</p>
        <h1 className="registry-title font-display text-[28px] text-ink">Evaluation plan</h1>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-ink2">
          Planned criteria to be measured during the pilot. <strong>No evaluation figures are fabricated.</strong>
        </p>
        <div className="registry-rule" />
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead className="font-mono">
            <tr><th scope="col">Category</th><th scope="col">Criteria</th><th scope="col">Value</th></tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr key={r.category}>
                <td className="font-medium text-ink">{r.category}</td>
                <td className="text-ink2">{r.criteria}</td>
                <td><span className="rounded-full border border-line bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-ink">To be measured during pilot</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card card-pad text-sm leading-relaxed text-ink2">
        <strong className="text-ink">Technology Acceptance Model (TAM).</strong> Perceived <em>usefulness</em> and
        perceived <em>ease of use</em> will be measured with TAM items during the pilot; values are
        placeholders labelled “To be measured during pilot.”
      </div>

      <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink2 underline-offset-4 hover:underline">
        <span aria-hidden="true" className="inline-flex">
          <HIcon icon={ArrowLeft01Icon} size={14} />
        </span>
        Back to home
      </Link>
    </div>
  );
}
