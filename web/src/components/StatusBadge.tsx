import type { ScriptStatus } from '../types';
import { cn } from '@/lib/utils';

// Two-colour status language. Emerald = resolved, ink = needs you,
// hollow = untouched. Meaning comes from dot + word, never from hue variety.
const MAP: Record<ScriptStatus, { label: string; dot: string; cls: string }> = {
  auto: { label: 'Auto-accepted', dot: 'bg-emerald', cls: 'border-emerald/40 bg-[#ECFDF3] text-[#074E37]' },
  review: { label: 'Needs review', dot: 'bg-ink', cls: 'border-line bg-white text-ink' },
  flagged: { label: 'Flagged · similarity', dot: 'bg-ink', cls: 'border-slate-300 bg-slate-100 text-ink' },
  reviewed: { label: 'Reviewed', dot: 'bg-emerald', cls: 'border-line bg-white text-muted-foreground' },
};

export default function StatusBadge({ status }: { status: ScriptStatus | string }) {
  const m = MAP[status as ScriptStatus] ?? { label: String(status), dot: 'bg-slate-400', cls: 'border-line bg-white text-ink2' };
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium', m.cls)}>
      <span className={cn('status-dot', m.dot)} aria-hidden />
      {m.label}
    </span>
  );
}
