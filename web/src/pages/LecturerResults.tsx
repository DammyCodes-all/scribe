import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip as ChartTooltip, XAxis, YAxis } from 'recharts';
import { useStore } from '../store';
import { grade } from '../scoring';
import { useToast } from '../components/Toast';
import HIcon from '../components/HIcon';
import { ArrowLeft01Icon, CheckmarkBadge01Icon, Tick01Icon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/ui/button';
import StatCard from '../components/StatCard';
import EmptyState from '../components/EmptyState';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip as UiTooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const TOTAL = 35;

// Logic unchanged — restyled to the Senate Registry system.
// Release gating, grade boundaries, stats, lock behaviour all identical.
export default function LecturerResults() {
  const navigate = useNavigate();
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

  const gateReason = canRelease
    ? 'All flagged / review-needed answers reviewed'
    : `${reviewRemaining} answer${reviewRemaining === 1 ? '' : 's'} still need review`;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Page head — registry rule */}
      <div>
        <div className="registry-eyebrow">Lecturer · Results · CSC 201</div>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <h1 className="registry-title text-[32px]">Results &amp; release</h1>
          <Button variant="outline" onClick={() => navigate('/lecturer')}><span aria-hidden><HIcon icon={ArrowLeft01Icon} size={16} /></span> Back</Button>
        </div>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <p className="tnum font-mono text-xs text-muted-foreground" aria-live="polite">{gateReason}</p>
          <div className="flex flex-col items-stretch gap-1.5">
            <TooltipProvider>
              <UiTooltip>
                <TooltipTrigger asChild>
                  <span className="inline-flex">
                    <Button
                      variant={canRelease && !released ? 'accent' : 'outline'}
                      onClick={onRelease}
                      disabled={!canRelease || released}
                      className="w-full sm:w-auto"
                    >
                      <span aria-hidden><HIcon icon={CheckmarkBadge01Icon} size={16} /></span> {released ? 'Results released' : 'Release results'}
                    </Button>
                  </span>
                </TooltipTrigger>
                <TooltipContent>{gateReason}</TooltipContent>
              </UiTooltip>
            </TooltipProvider>
            {!released && (
              <p className={`text-xs ${canRelease ? 'text-muted-foreground' : 'font-medium text-ink'}`} aria-live="polite">
                {canRelease
                  ? 'All flagged / review-needed answers reviewed'
                  : `Release disabled: ${reviewRemaining} answer${reviewRemaining === 1 ? '' : 's'} still need review.`}
              </p>
            )}
          </div>
        </div>
        <p className="mt-1 text-[15px] text-ink2">
          {rows.length === 0
            ? 'No scripts yet — totals and grades land here once marking finishes.'
            : `${rows.length} script${rows.length === 1 ? '' : 's'} · ${reviewRemaining} answer${reviewRemaining === 1 ? '' : 's'} awaiting review · release ${released ? 'unlocked' : 'locked'}.`}
          {' '}Objective /5 · theory /30 · total /35. Release unlocks only after every flagged answer is reviewed.
        </p>
        <div className="registry-rule" />
      </div>

      {released && <p className="border-l-2 border-emerald pl-3 text-[13px] text-ink2" role="status"><span aria-hidden className="mr-1 inline-block align-[-2px]"><HIcon icon={Tick01Icon} size={14} /></span>Results released. Table is locked. Candidates can now view results.</p>}
      {role === 'candidate' && !released && <p className="text-sm text-muted-foreground">Candidate “view result” is available only after release.</p>}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Mean" value={stats.mean} />
        <StatCard label="Highest" value={stats.highest} />
        <StatCard label="Lowest" value={stats.lowest} />
        <StatCard label="Pass rate" value={`${stats.pass}%`} />
      </div>

      {rows.length === 0 ? (
        <EmptyState art="results" title="No scripts yet">
          When scripts are marked, totals, grades, and the distribution land here.
        </EmptyState>
      ) : (
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-line hover:bg-transparent">
                  <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">Script</TableHead>
                  <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">Objective /5</TableHead>
                  <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">Theory /30</TableHead>
                  <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">Total /35</TableHead>
                  <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">%</TableHead>
                  <TableHead className="px-4 py-3 font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">Grade</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="tnum">
                {rows.map((r) => (
                  <TableRow key={r.id} className="border-line">
                    <TableCell className="px-4 py-4 font-mono">{r.id}</TableCell>
                    <TableCell className="px-4 py-4">{r.objective}</TableCell>
                    <TableCell className="px-4 py-4">{r.theory}</TableCell>
                    <TableCell className="px-4 py-4">{r.total}</TableCell>
                    <TableCell className="px-4 py-4">{r.pct}</TableCell>
                    <TableCell className="px-4 py-4 font-medium">{r.grade}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Score distribution by grade</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dist}>
                  <CartesianGrid stroke="#EAECF0" vertical={false} />
                  <XAxis dataKey="grade" tick={{ fill: '#667085', fontSize: 12 }} tickLine={false} axisLine={{ stroke: '#EAECF0' }} />
                  <YAxis allowDecimals={false} tick={{ fill: '#667085', fontSize: 12 }} tickLine={false} axisLine={{ stroke: '#EAECF0' }} />
                  <ChartTooltip cursor={{ fill: '#F2F4F7' }} />
                  <Bar dataKey="count" fill="#0E7C5B" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="tnum mt-1 font-mono text-xs text-muted-foreground">A≥70 B≥60 C≥50 D≥45 E≥40 F&lt;40</p>
          </CardContent>
        </Card>
      </div>
      )}
    </div>
  );
}
