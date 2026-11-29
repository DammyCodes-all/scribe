import { useMemo } from 'react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useStore } from '../store';
import { grade } from '../scoring';
import TooltipComp from '../components/Tooltip';
import { useToast } from '../components/Toast';

const TOTAL = 35;

export default function LecturerResults() {
  const { scripts, totalFor, objectiveScore, canRelease, reviewRemaining, releaseResults, released, role } = useStore();
  const { toast } = useToast();

  const rows = useMemo(() => scripts.map((s) => {
    const objective = objectiveScore(s);
    const total = totalFor(s.id);
    const pct = Math.round((total / TOTAL) * 100);
    return { id: s.id, objective, theory: total - objective, total, pct, grade: grade(pct) };
  }), [scripts, totalFor, objectiveScore]);

  const stats = useMemo(() => {
    if (rows.length === 0) return { mean: 0, highest: 0, lowest: 0, pass: 0 };
    const totals = rows.map((r) => r.total);
    const passes = rows.filter((r) => r.pct >= 40).length;
    return {
      mean: +(totals.reduce((a, b) => a + b, 0) / totals.length).toFixed(1),
      highest: Math.max(...totals),
      lowest: Math.min(...totals),
      pass: Math.round((passes / rows.length) * 100),
    };
  }, [rows]);

  const dist = useMemo(() => {
    const order = ['A', 'B', 'C', 'D', 'E', 'F'];
    return order.map((g) => ({ grade: g, count: rows.filter((r) => r.grade === g).length }));
  }, [rows]);

  function onRelease() { releaseResults(); toast('Results released.', 'success'); }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold text-navy">Results & release</h1>
        <TooltipComp text={canRelease ? 'All flagged / review-needed answers reviewed' : `${reviewRemaining} answer${reviewRemaining === 1 ? '' : 's'} still need review`}>
          <span>
            <button onClick={onRelease} disabled={!canRelease || released}
              className="rounded-lg bg-navy px-4 py-2 font-medium text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40">
              {released ? 'Results released' : 'Release results'}
            </button>
          </span>
        </TooltipComp>
      </div>

      {released && <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">✓ Results released. Table is locked. Candidates can now view results.</div>}
      {!canRelease && !released && <p className="text-sm text-amber-700">Release disabled: {reviewRemaining} answer{reviewRemaining === 1 ? '' : 's'} still need review.</p>}
      {role === 'candidate' && !released && <p className="text-sm text-gray-500">Candidate “view result” is available only after release.</p>}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Mean" value={stats.mean} />
        <Stat label="Highest" value={stats.highest} />
        <Stat label="Lowest" value={stats.lowest} />
        <Stat label="Pass rate" value={`${stats.pass}%`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-lg border border-gray-200 bg-white p-4 lg:col-span-2">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr><th className="px-3 py-2">Script</th><th className="px-3 py-2">Objective /5</th><th className="px-3 py-2">Theory /30</th><th className="px-3 py-2">Total /35</th><th className="px-3 py-2">%</th><th className="px-3 py-2">Grade</th></tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={6} className="px-3 py-6 text-center text-gray-400">No scripts.</td></tr>
              ) : rows.map((r) => (
                <tr key={r.id} className="border-t border-gray-100">
                  <td className="px-3 py-2 font-mono">{r.id}</td>
                  <td className="px-3 py-2">{r.objective}</td>
                  <td className="px-3 py-2">{r.theory}</td>
                  <td className="px-3 py-2">{r.total}</td>
                  <td className="px-3 py-2">{r.pct}</td>
                  <td className="px-3 py-2 font-medium">{r.grade}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <h2 className="mb-2 text-sm font-semibold text-navy">Score distribution by grade</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dist}>
                <XAxis dataKey="grade" /><YAxis allowDecimals={false} /><Tooltip />
                <Bar dataKey="count" fill="#2A9D8F" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-1 text-xs text-gray-400">A≥70 B≥60 C≥50 D≥45 E≥40 F&lt;40</p>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return <div className="rounded-lg border border-gray-200 bg-white p-4"><div className="text-sm text-gray-500">{label}</div><div className="mt-1 text-2xl font-semibold text-navy">{value}</div></div>;
}
