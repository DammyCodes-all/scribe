import { Link, Outlet, useLocation } from 'react-router-dom';
import PrototypeBanner from './PrototypeBanner';

import { useStore } from '../store';
import LogoutButton from './LogoutButton';
import ResetDemoButton from './ResetDemoButton';

export default function AppShell() {
  const { scoringOnline } = useStore();
  const { pathname } = useLocation();
  const inExam = pathname === '/candidate/exam';
  const loggedOut = pathname === '/' || pathname.startsWith('/login');

  return (
    <div className="flex min-h-screen flex-col bg-paper font-sans text-ink">
      <PrototypeBanner />
      <header className="app-navbar">
        <div className="mx-auto flex min-h-14 w-full max-w-content flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-2">
          <Link to="/" className="app-navbar-brand font-display text-[18px] font-bold tracking-tight" aria-label="Scribe home">
            Scribe<span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-emerald align-middle" aria-hidden />
          </Link>
          {!inExam && (
            <div className="flex items-center gap-1.5">
              <span
                className="hidden items-center gap-1.5 rounded-full border border-line bg-white px-2.5 py-1 text-xs text-ink2 md:inline-flex"
                title="Scoring service"
              >
                <span className={`status-dot ${scoringOnline ? 'bg-emerald' : 'bg-slate-400'}`} />
                {scoringOnline ? 'Scoring online' : 'Scoring offline'}
              </span>
              {!loggedOut && <LogoutButton />}
            </div>
          )}
        </div>
      </header>
      <main className={`mx-auto w-full max-w-content flex-1 px-4 pb-24 ${inExam ? 'pt-4' : 'py-8'}`}>
        <Outlet />
      </main>
      <footer className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white">
        <div className="mx-auto flex h-16 w-full max-w-content items-center justify-center gap-x-2 px-4 text-xs text-muted-foreground">
          <span className="hidden truncate sm:inline">Scribe · CBT-TQS prototype · Suggested marks are advisory. Final marks are set by the lecturer.</span>
          <span className="truncate sm:hidden">Scribe · CBT-TQS prototype</span>
          <span aria-hidden className="shrink-0">·</span>
          <Link to="/styleguide" className="shrink-0 underline-offset-4 hover:underline">Styleguide</Link>
          <span aria-hidden className="shrink-0">·</span>
          <span className="shrink-0"><ResetDemoButton /></span>
        </div>
      </footer>
    </div>
  );
}
