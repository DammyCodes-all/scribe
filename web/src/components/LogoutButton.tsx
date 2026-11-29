import { useNavigate } from 'react-router-dom';
import { useStore } from '../store';

// Always-available logout (demo, no real auth). Returns to the login role selector.
export default function LogoutButton({ className = '' }: { className?: string }) {
  const { logout } = useStore();
  const navigate = useNavigate();
  return (
    <button
      onClick={() => { logout(); navigate('/'); }}
      className={`rounded border border-gray-300 px-2 py-1 text-xs text-gray-700 hover:bg-gray-100 ${className}`}
    >
      Logout
    </button>
  );
}
