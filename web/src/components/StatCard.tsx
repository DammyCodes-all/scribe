import { Card, CardContent } from '@/components/ui/card';

export default function StatCard({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="text-sm text-gray-500">{label}</div>
        <div className="mt-1 text-2xl font-semibold text-navy">{value}</div>
        {hint && <div className="mt-1 text-xs text-gray-400">{hint}</div>}
      </CardContent>
    </Card>
  );
}
