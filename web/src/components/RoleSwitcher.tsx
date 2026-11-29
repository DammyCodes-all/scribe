import { useStore } from '../store';
import type { Role } from '../types';

// Candidate + lecturer only. Administrator uses a dedicated URL (/admin/*); not a visible button.
const ROLES: { value: Role; label: string }[] = [
  { value: 'candidate', label: 'Candidate' },
  { value: 'lecturer', label: 'Lecturer' },
];

export default function RoleSwitcher() {
  const { role, setRole } = useStore();
  return (
    <label className="flex items-center gap-1 text-xs text-gray-600">
      <span className="sr-only">Role</span>
      <select
        value={role === 'administrator' ? 'lecturer' : role}
        onChange={(e) => setRole(e.target.value as Role)}
        className="rounded border border-gray-300 bg-white px-2 py-1 text-sm"
        aria-label="Role switcher"
      >
        {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
      </select>
    </label>
  );
}
