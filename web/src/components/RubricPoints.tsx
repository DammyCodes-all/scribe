import type { RubricPoint, ScorePoint } from '../types';

/** Rubric points: covered = emerald wash, missed = heavier gray. */
export default function RubricPoints({ rubric, points }: { rubric: RubricPoint[]; points?: ScorePoint[] }) {
  const byId = new Map((points ?? []).map((p) => [p.rubricId, p]));
  return (
    <ul className="space-y-1.5">
      {rubric.map((rp) => {
        const p = byId.get(rp.id);
        const cls = p ? (p.covered ? 'border-emerald/40 bg-[#ECFDF3]' : 'border-slate-300 bg-slate-100') : 'border-line';
        return (
          <li key={rp.id} className={`rounded border px-3 py-2 text-sm ${cls}`}>
            <div className="flex items-start justify-between gap-2">
              <span>{rp.text}</span>
              <span className="shrink-0 text-xs text-gray-500">{rp.marks} mark{rp.marks === 1 ? '' : 's'}</span>
            </div>
            {p && (
              <div className="mt-1 text-xs text-gray-500">
                similarity {p.similarity.toFixed(2)}{p.uncertain ? ' · uncertain' : ''}{p.covered ? ' · covered' : ' · missed'}
                {p.bestSentence ? <span className="block italic">“{p.bestSentence}”</span> : null}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
