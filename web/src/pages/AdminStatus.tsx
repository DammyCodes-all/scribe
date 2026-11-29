// Spec §6.11 — static status list, pulsing status dot, labelled "simulated."
import { cn } from '@/lib/utils';

const SERVICES: { name: string; status: string; detail?: string; live: boolean }[] = [
  { name: 'Local server', status: 'online', live: true },
  { name: 'PostgreSQL', status: 'connected', live: true },
  { name: 'Scoring service', status: 'idle', live: false },
  { name: 'Last cloud backup', status: 'today, 03:00', detail: 'syncs when online', live: false },
  { name: 'UPS / power backup', status: 'standby', live: false },
];

export default function AdminStatus() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Page head — registry rule */}
      <div>
        <div className="registry-eyebrow">Administrator · System status</div>
        <h1 className="registry-title mt-1 text-[32px]">System status</h1>
        <p className="mt-1 text-[15px] text-ink2">
          {SERVICES.length} services · simulated for the prototype; no real infrastructure.
        </p>
        <div className="registry-rule" />
      </div>
      <div className="card divide-y divide-line overflow-hidden">
        {SERVICES.map((s) => (
          <div key={s.name} className="flex flex-wrap items-center gap-x-3 gap-y-1 p-5">
            <span className={cn('status-dot h-2 w-2 animate-pulse opacity-70', s.live ? 'bg-emerald' : 'bg-slate-400')} aria-hidden />
            <span className="font-display text-base font-semibold text-ink">{s.name}</span>
            <span className="font-mono text-sm tnum text-ink2">{s.status}</span>
            {s.detail && <span className="text-xs text-muted-foreground">{s.detail}</span>}
            <span className="ml-auto font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">simulated</span>
          </div>
        ))}
      </div>
    </div>
  );
}
