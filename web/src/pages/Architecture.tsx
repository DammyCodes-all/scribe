import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import HIcon from '../components/HIcon';
import { ArrowLeft01Icon, ArrowRight01Icon, ChevronDownIcon } from '@hugeicons/core-free-icons';

// Spec §6.12 — four-layer diagram + activity flow + proposed vs prototype.
const LAYERS = [
  { t: 'Presentation', d: 'Candidate terminal · lecturer dashboard · admin console', color: 'bg-navy' },
  { t: 'Application', d: 'Exam engine (sessions, timer, autosave) · auth & roles · REST API (Flask) · objective auto-marking', color: 'bg-teal' },
  { t: 'Theory Support Module', d: 'Pre-processing → keyword/synonym matcher → semantic matcher (SBERT) → rubric scorer → integrity check → confidence decision', color: 'bg-teal' },
  { t: 'Data', d: 'Local PostgreSQL · audit log · cloud backup', color: 'bg-navy' },
];
const FLOW = ['login', 'exam session', 'Section A', 'Section B', 'submit', 'objective marking + theory scoring', 'confidence decision', 'confident → provisional mark  /  not → lecturer review', 'results compiled', 'release'];

export default function Architecture() {
  return (
    <div className="mx-auto max-w-4xl space-y-10">
      {/* Page head — registry rule */}
      <div>
        <p className="registry-eyebrow">Reference · Architecture · CBT-TQS</p>
        <h1 className="registry-title font-display text-[28px] text-ink">Architecture &amp; activity flow</h1>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-ink2">
          How the proposed system and this prototype are organised, and how a script moves from
          login to released results.
        </p>
        <div className="registry-rule" />
      </div>

      <section aria-labelledby="layers-h">
        <h2 id="layers-h" className="font-display text-lg font-semibold text-ink">
          Four-layer architecture
        </h2>
        <div className="mt-4 flex flex-col items-stretch gap-2">
          {LAYERS.map((l, i) => (
            <div key={l.t}>
              <div
                className={cn(
                  'rounded-[14px] px-6 py-5 text-white shadow-registry sm:px-7 sm:py-6',
                  i === 2 ? 'bg-emerald' : 'bg-ink'
                )}
              >
                <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-white/70">
                  Layer {i + 1}
                </p>
                <p className="mt-1 font-display text-lg font-semibold">{l.t}</p>
                <div className="mt-3 h-[3px] w-14 bg-white/40" aria-hidden="true" />
                <p className="mt-3 text-sm leading-relaxed text-white/85">{l.d}</p>
              </div>
              {i < LAYERS.length - 1 && (
                <div className="flex justify-center py-1 text-ink2" aria-hidden="true">
                  <HIcon icon={ChevronDownIcon} size={16} />
                </div>
              )}
            </div>
          ))}
        </div>
        <p className="mt-4 max-w-2xl text-xs leading-relaxed text-muted-foreground">
          In this prototype the application uses React state + localStorage instead of PostgreSQL, and a
          small hosted Python scoring service instead of Flask on a local server. Suggested marks are advisory.
        </p>
      </section>

      <section aria-labelledby="flow-h">
        <h2 id="flow-h" className="font-display text-lg font-semibold text-ink">
          Activity flow
        </h2>
        <ol className="mt-4 flex flex-wrap items-center gap-2">
          {FLOW.map((f, i) => (
            <li key={f} className="flex items-center gap-2">
              <span className="rounded-full border border-line bg-white px-3 py-1.5 text-[13px] text-ink2 shadow-registry">
                {f}
              </span>
              {i < FLOW.length - 1 && (
                <span className="inline-flex text-ink2" aria-hidden="true">
                  <HIcon icon={ArrowRight01Icon} size={14} />
                </span>
              )}
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="compare-h">
        <h2 id="compare-h" className="font-display text-lg font-semibold text-ink">
          Proposed system vs this prototype
        </h2>
        <div className="table-wrap mt-4">
          <table className="data-table">
            <thead className="font-mono">
              <tr><th scope="col">Aspect</th><th scope="col">Proposed system</th><th scope="col">This prototype</th></tr>
            </thead>
            <tbody>
              <tr><td className="font-medium text-ink">Application</td><td>Flask on the centre's local server</td><td>Small hosted Python scoring service + static React site</td></tr>
              <tr><td className="font-medium text-ink">Data</td><td>Local PostgreSQL</td><td>React state + localStorage (no database)</td></tr>
              <tr><td className="font-medium text-ink">Network</td><td>Local network</td><td>Public internet</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink2 underline-offset-4 hover:underline">
        <span aria-hidden="true" className="inline-flex">
          <HIcon icon={ArrowLeft01Icon} size={14} />
        </span>
        Back to home
      </Link>
    </div>
  );
}
