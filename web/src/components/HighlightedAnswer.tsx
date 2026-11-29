import { splitSentences } from '../scoring';

/** Render answer, highlighting matching sentences in green. */
export default function HighlightedAnswer({ answer, match }: { answer: string; match?: string }) {
  if (!answer.trim()) return <p className="italic text-gray-400">(empty answer)</p>;
  const sentences = splitSentences(answer);
  const target = (match ?? '').trim().toLowerCase();
  return (
    <p className="whitespace-pre-wrap leading-relaxed text-gray-800">
      {sentences.map((s, i) => {
        const hit = target.length > 0 && s.trim().toLowerCase() === target;
        return (
          <span key={i} className={hit ? 'rounded bg-emerald/15 px-0.5' : undefined}>
            {s}{' '}
          </span>
        );
      })}
    </p>
  );
}
