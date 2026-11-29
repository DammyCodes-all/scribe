import type { ScriptStatus } from '../types';
import { Badge } from '@/components/ui/badge';

const MAP: Record<ScriptStatus, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline'; cls: string }> = {
  auto: { label: 'Auto-accepted', variant: 'outline', cls: 'border-green-300 bg-green-100 text-green-800' },
  review: { label: 'Needs review', variant: 'outline', cls: 'border-amber-300 bg-amber-100 text-amber-800' },
  flagged: { label: 'Flagged: similarity', variant: 'outline', cls: 'border-red-300 bg-red-100 text-red-800' },
  reviewed: { label: 'Reviewed', variant: 'outline', cls: 'border-blue-300 bg-blue-100 text-blue-800' },
};

export default function StatusBadge({ status }: { status: ScriptStatus | string }) {
  const m = MAP[status as ScriptStatus] ?? { label: String(status), variant: 'outline' as const, cls: '' };
  return <Badge variant={m.variant} className={m.cls}>{m.label}</Badge>;
}
