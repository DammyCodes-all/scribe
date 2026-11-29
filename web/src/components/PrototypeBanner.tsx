// Persistent banner required on every page (spec §2).
export const PROTOTYPE_BANNER = 'Prototype: simulated data and scoring.';

export default function PrototypeBanner() {
  return (
    <div role="note" className="bg-amber-100 px-4 py-1 text-center text-sm text-amber-900">
      {PROTOTYPE_BANNER}
    </div>
  );
}
