import { useMemo, useState } from 'react';
import { useStore } from '../store';
import EmptyState from '../components/EmptyState';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export default function AdminAudit() {
  const { audit } = useStore();
  const [filter, setFilter] = useState('all');
  const actions = useMemo(() => Array.from(new Set(audit.map((a) => a.action))).sort(), [audit]);
  const rows = useMemo(() => (filter === 'all' ? audit : audit.filter((a) => a.action === filter)), [audit, filter]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Page head — registry rule */}
      <div>
        <div className="registry-eyebrow">Administrator · Audit log</div>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="registry-title mt-1 text-[32px]">Audit log</h1>
        </div>
        <p className="mt-1 text-[15px] text-ink2">
          {rows.length} {rows.length === 1 ? 'entry' : 'entries'} · newest first — every consequential action.
        </p>
        <p className="mt-3 border-l-2 border-ink pl-3 text-[13px] text-ink2">
          Append-only — entries cannot be edited or deleted.
        </p>
        <div className="registry-rule" />
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <div className="grid gap-1.5">
          <Label htmlFor="audit-filter">Filter by action</Label>
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger id="audit-filter" className="w-56">
              <SelectValue placeholder="all" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">all</SelectItem>
              {actions.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          art="paper"
          title="No audit entries yet"
        >
          {filter === 'all'
            ? 'Every consequential action lands here, newest first — nothing recorded so far.'
            : `Nothing recorded for “${filter}” yet — try a different action filter.`}
        </EmptyState>
      ) : (
      <div className="overflow-x-auto rounded-[14px] border border-line bg-white shadow-registry">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="px-5 py-3.5 font-mono text-[11px] uppercase tracking-[0.08em]">Timestamp</TableHead>
              <TableHead className="px-5 py-3.5 font-mono text-[11px] uppercase tracking-[0.08em]">Role</TableHead>
              <TableHead className="px-5 py-3.5 font-mono text-[11px] uppercase tracking-[0.08em]">Action</TableHead>
              <TableHead className="px-5 py-3.5 font-mono text-[11px] uppercase tracking-[0.08em]">Target</TableHead>
              <TableHead className="px-5 py-3.5 font-mono text-[11px] uppercase tracking-[0.08em]">Detail</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((a) => (
              <TableRow key={a.id}>
                <TableCell className="whitespace-nowrap px-5 py-4 font-mono text-[13px] text-muted-foreground tnum">{new Date(a.ts).toLocaleString()}</TableCell>
                <TableCell className="px-5 py-4 text-ink2">{a.role}</TableCell>
                <TableCell className="px-5 py-4 font-medium">{a.action}</TableCell>
                <TableCell className="px-5 py-4 font-mono text-[13px] tnum">{a.target}</TableCell>
                <TableCell className="px-5 py-4 text-ink2">{a.detail}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      )}
    </div>
  );
}
