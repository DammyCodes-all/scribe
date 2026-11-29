import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import StatusBadge from '../components/StatusBadge';

import { CANDIDATE_SCRIPT_ID } from '../seed/scripts';
import { useExams } from '../examStore';
import { isOngoing } from '../examTypes';

// Simplified lecturer dashboard (spec §6.6 trimmed per request):
// show ONLY the candidate evaluation that was actually run, with its script ID.
export default function LecturerDashboard() {
  const { scripts, scoresFor, objectiveScore, theoryQuestions, scriptStatus } = useStore();
  const navigate = useNavigate();
  const { exams } = useExams();

  const theoryMax = theoryQuestions.reduce((s, q) => s + q.marks, 0);

  // Ongoing = published + now between startAt and endAt.
  const now = new Date();
  const ongoing = exams.filter((e) => isOngoing(e, now));

  // Only the candidate evaluation I run — not seed scripts.
  const mine = scripts.filter((s) => s.id === CANDIDATE_SCRIPT_ID || s.submittedByCandidate);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-navy">Lecturer dashboard</h1>
        <div className="flex items-center gap-2">
          
          
          
        </div>
      </div>

      {/* Ongoing exam banner + prominent Create Exam */}
      <section className="rounded-lg border border-gray-200 bg-white p-4">
        {ongoing.length > 0 ? (
          <div className="rounded-lg border border-green-200 bg-green-50 p-4">
            <div className="font-semibold text-green-800">Ongoing exam</div>
            <ul className="mt-2 space-y-2">
              {ongoing.map((e) => {
                const minsLeft = Math.max(0, Math.ceil((new Date(e.endAt).getTime() - now.getTime()) / 60000));
                return (
                  <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span>
                      <strong>{e.courseCode} - {e.title}</strong>{' · '}
                      ends at {new Date(e.endAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}{', '}
                      <strong>{minsLeft} minute{minsLeft === 1 ? '' : 's'} left</strong>
                    </span>
                    <button onClick={() => navigate(`/lecturer/exams`, { state: { view: e.id } })} className="rounded-lg bg-teal px-3 py-1.5 text-sm font-medium text-white hover:opacity-90">View</button>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          <div className="text-sm text-gray-600">No ongoing exam</div>
        )}
        <div className="mt-4">
          <Link to="/lecturer/exams/new" className="inline-block rounded-lg bg-navy px-4 py-2 font-medium text-white hover:opacity-90">Create Exam</Link>
        </div>
      </section>
      <div className="rounded-lg border border-teal/30 bg-teal/5 px-4 py-2 text-sm text-gray-700">
        Suggested marks are advisory. Final marks are set by the lecturer.
      </div>

      {mine.length === 0 ? (
        <div className="rounded-lg border border-gray-200 bg-white p-6 text-center">
          <p className="text-gray-600">No candidate evaluation yet.</p>
          <p className="mt-1 text-sm text-gray-500">
            When a candidate finishes the exam, their <strong>script ID</strong> appears here. Ask a
            candidate to complete the evaluation, then review.
          </p>
        </div>
      ) : (
        mine.map((s) => {
          const scs = scoresFor(s.id);
          const theorySuggested = scs.reduce((sum, x) => sum + (x.final ?? x.suggested), 0);
          const status = scriptStatus(s.id);
          return (
            <div key={s.id} className="rounded-lg border border-gray-200 bg-white p-5">
              {/* Script ID prominent */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs uppercase tracking-wide text-gray-400">Script ID</div>
                  <div className="font-mono text-2xl font-semibold text-navy">{s.id}</div>
                  <div className="text-xs text-gray-500">
                    {s.submittedAt ? new Date(s.submittedAt).toLocaleString() : ''}
                  </div>
                </div>
                <StatusBadge status={status} />
              </div>

              <div className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
                <div className="rounded bg-gray-50 p-3"><div className="text-gray-500">Objective /5</div><div className="text-xl font-semibold">{objectiveScore(s)}</div></div>
                <div className="rounded bg-gray-50 p-3"><div className="text-gray-500">Theory suggested /{theoryMax}</div><div className="text-xl font-semibold">{theorySuggested}</div></div>
                <div className="rounded bg-gray-50 p-3"><div className="text-gray-500">Total /35</div><div className="text-xl font-semibold">{objectiveScore(s) + theorySuggested}</div></div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button onClick={() => navigate(`/lecturer/review/${s.id}`)} className="rounded-lg bg-teal px-4 py-2 font-medium text-white hover:opacity-90">
                  Review {s.id}
                </button>
                <Link to="/lecturer/results" className="rounded-lg border px-4 py-2 hover:bg-gray-50">Results & release</Link>
              </div>
            </div>
          );
        })
      )}

      

      <p className="text-xs text-gray-400">Blind marking: scripts are anonymous; no candidate names.</p>
    </div>
  );
}
