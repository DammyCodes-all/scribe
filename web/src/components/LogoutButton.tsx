import { useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import { Button } from './ui/button';

// Always-available logout (demo, no real auth). Returns to the login role selector.
export default function LogoutButton({ className = '' }: { className?: string }) {
  const { logout } = useStore();
  const navigate = useNavigate();
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => { logout(); navigate('/'); }}
      className={className}
    >
      Logout
    </Button>
  );
}
