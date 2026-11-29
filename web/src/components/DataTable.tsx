import type { ReactNode } from 'react';

export interface Column<T> { key: string; header: string; render?: (row: T) => ReactNode; sortable?: boolean; }

export default function DataTable<T>({ columns, rows, empty }: { columns: Column<T>[]; rows: T[]; empty?: string }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="bg-gray-50 text-gray-600">
          <tr>{columns.map((c) => <th key={c.key} className="px-4 py-2 font-medium">{c.header}</th>)}</tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr><td colSpan={columns.length} className="px-4 py-6 text-center text-gray-400">{empty ?? 'No data'}</td></tr>
          ) : (
            rows.map((row, i) => (
              <tr key={i} className="border-t border-gray-100 hover:bg-gray-50">
                {columns.map((c) => <td key={c.key} className="px-4 py-2">{c.render ? c.render(row) : (row as Record<string, unknown>)[c.key] as ReactNode}</td>)}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
