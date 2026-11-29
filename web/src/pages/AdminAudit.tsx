import { useMemo, useState } from 'react';
import { useStore } from '../store';

export default function AdminAudit() {
  const { audit } = useStore();
  const [filter, setFilter] = useState('all');
  const actions = useMemo(() => Array.from(new Set(audit.map((a) => a.action))).sort(), [audit]);
  const rows = useMemo(() => (filter === 'all' ? audit : audit.filter((a) => a.action === filter)), [audit, filter]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-navy">Audit log</h1>
        <label className="text-sm text-gray-600">
          Filter by action{' '}
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="rounded border border-gray-300 px-2 py-1">
            <option value="all">all</option>
            {actions.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </label>
      </div>
      <p className="text-xs text-gray-500">Append-only. Entries cannot be edited or deleted. Newest first.</p>
      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr><th className="px-4 py-2">Timestamp</th><th className="px-4 py-2">Role</th><th className="px-4 py-2">Action</th><th className="px-4 py-2">Target</th><th className="px-4 py-2">Detail</th></tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-gray-400">No audit entries yet.</td></tr>
            ) : rows.map((a) => (
              <tr key={a.id} className="border-t border-gray-100">
                <td className="px-4 py-2 text-gray-500">{new Date(a.ts).toLocaleString()}</td>
                <td className="px-4 py-2">{a.role}</td>
                <td className="px-4 py-2 font-medium">{a.action}</td>
                <td className="px-4 py-2">{a.target}</td>
                <td className="px-4 py-2 text-gray-600">{a.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
