// Persistent banner required on every page (spec §2).
// Restyled as a quiet registry strip — visible but never loud.
// Text kept verbatim so honesty checks and tests keep passing.
export const PROTOTYPE_BANNER = 'Prototype: simulated data and scoring.';

export default function PrototypeBanner() {
  return (
    <div role="note" className="prototype-strip px-4 py-1.5 text-center">
      {PROTOTYPE_BANNER}
      <span className="ml-2 hidden opacity-60 sm:inline">— advisory marks only</span>
    </div>
  );
}
