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
    <div className="mx-auto max-w-4xl space-y-6">
      <h1 className="text-2xl font-semibold text-navy">Architecture & activity flow</h1>

      <section>
        <h2 className="mb-3 font-semibold text-navy">Four-layer architecture</h2>
        <div className="flex flex-col items-stretch gap-2">
          {LAYERS.map((l, i) => (
            <div key={l.t}>
              <div className={`rounded-lg ${l.color} px-5 py-4 text-white shadow`}>
                <div className="font-semibold">{l.t}</div>
                <div className="mt-1 text-sm text-white/85">{l.d}</div>
              </div>
              {i < LAYERS.length - 1 && <div className="py-1 text-center text-gray-400">▼</div>}
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-gray-500">
          In this prototype the application uses React state + localStorage instead of PostgreSQL, and a
          small hosted Python scoring service instead of Flask on a local server. Suggested marks are advisory.
        </p>
      </section>

      <section>
        <h2 className="mb-3 font-semibold text-navy">Activity flow</h2>
        <ol className="flex flex-wrap items-center gap-2 text-xs">
          {FLOW.map((f, i) => (
            <li key={f} className="flex items-center gap-2">
              <span className="rounded-full bg-gray-100 px-3 py-1.5 text-gray-700">{f}</span>
              {i < FLOW.length - 1 && <span className="text-gray-300">→</span>}
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h2 className="mb-3 font-semibold text-navy">Proposed system vs this prototype</h2>
        <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-600"><tr><th className="px-4 py-2">Aspect</th><th className="px-4 py-2">Proposed system</th><th className="px-4 py-2">This prototype</th></tr></thead>
            <tbody>
              <tr className="border-t border-gray-100"><td className="px-4 py-2 font-medium">Application</td><td className="px-4 py-2">Flask on the centre's local server</td><td className="px-4 py-2">Small hosted Python scoring service + static React site</td></tr>
              <tr className="border-t border-gray-100"><td className="px-4 py-2 font-medium">Data</td><td className="px-4 py-2">Local PostgreSQL</td><td className="px-4 py-2">React state + localStorage (no database)</td></tr>
              <tr className="border-t border-gray-100"><td className="px-4 py-2 font-medium">Network</td><td className="px-4 py-2">Local network</td><td className="px-4 py-2">Public internet</td></tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
