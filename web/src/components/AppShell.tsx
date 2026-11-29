import { Link, Outlet } from 'react-router-dom';
import PrototypeBanner from './PrototypeBanner';

import { useStore } from '../store';
import LogoutButton from './LogoutButton';



export default function AppShell() {
  const { scoringOnline } = useStore();

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-navy">
      <PrototypeBanner />
      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-content items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-4">
            <Link to="/" className="text-lg font-semibold text-navy">Scribe</Link>
          </div>
          <div className="flex items-center gap-3">
            <LogoutButton />
            <span className="hidden items-center gap-1 text-xs text-gray-500 sm:flex" title="Scoring service">
              <span className={`h-2 w-2 rounded-full ${scoringOnline ? 'bg-green-500' : 'bg-amber-500'}`} />
              scoring {scoringOnline ? 'online' : 'offline'}
            </span>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-content px-4 py-6">
        <Outlet />
      </main>
      <footer className="mx-auto max-w-content px-4 py-6 text-center text-xs text-gray-400">
        Scribe · CBT-TQS prototype · Suggested marks are advisory. Final marks are set by the lecturer.
      </footer>
    </div>
  );
}
