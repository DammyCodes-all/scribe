// Spec §6.11 — static cards, pulsing status dot, labelled "simulated."
function Card({ name, status, detail, color }: { name: string; status: string; detail?: string; color: string }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <div className="flex items-center gap-2">
        <span className={`h-3 w-3 rounded-full ${color} animate-pulse`} />
        <span className="font-medium text-navy">{name}</span>
      </div>
      <div className="mt-1 text-sm text-gray-700">{status}</div>
      {detail && <div className="mt-1 text-xs text-gray-500">{detail}</div>}
      <div className="mt-2 text-xs uppercase tracking-wide text-gray-400">simulated</div>
    </div>
  );
}

export default function AdminStatus() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold text-navy">System status</h1>
      <p className="text-sm text-gray-600">Simulated for the prototype; no real infrastructure.</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card name="Local server" status="online" color="bg-green-500" />
        <Card name="PostgreSQL" status="connected" color="bg-green-500" />
        <Card name="Scoring service" status="idle" color="bg-teal" />
        <Card name="Last cloud backup" status="today, 03:00" detail="syncs when online" color="bg-blue-500" />
        <Card name="UPS / power backup" status="standby" color="bg-amber-500" />
      </div>
    </div>
  );
}
