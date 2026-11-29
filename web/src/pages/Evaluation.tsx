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
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-2xl font-semibold text-navy">Evaluation plan</h1>
      <p className="text-sm text-gray-600">
        Planned criteria to be measured during the pilot. <strong>No evaluation figures are fabricated.</strong>
      </p>
      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr><th className="px-4 py-2">Category</th><th className="px-4 py-2">Criteria</th><th className="px-4 py-2">Value</th></tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr key={r.category} className="border-t border-gray-100">
                <td className="px-4 py-2 font-medium">{r.category}</td>
                <td className="px-4 py-2 text-gray-600">{r.criteria}</td>
                <td className="px-4 py-2"><span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs text-amber-800">To be measured during pilot</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="rounded-lg border border-gray-200 bg-white p-4 text-sm text-gray-600">
        <strong className="text-navy">Technology Acceptance Model (TAM).</strong> Perceived <em>usefulness</em> and
        perceived <em>ease of use</em> will be measured with TAM items during the pilot; values are
        placeholders labelled “To be measured during pilot.”
      </div>
    </div>
  );
}
