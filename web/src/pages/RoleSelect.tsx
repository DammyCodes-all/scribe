import { useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import type { Role } from '../types';
import { CANDIDATE_SCRIPT_ID } from '../seed/scripts';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

// Separate login / auth page. Candidate + lecturer only.
// Administrator uses a dedicated URL (/admin/*) — NOT a visible button for everyone.
const CARDS: { role: Role; title: string; to: string }[] = [
  { role: 'candidate', title: 'Enter as Candidate', to: '/candidate' },
  { role: 'lecturer', title: 'Enter as Lecturer', to: '/lecturer' },
];

export default function RoleSelect() {
  const { setRole, scripts } = useStore();
  const navigate = useNavigate();
  // When a candidate is done with the evaluation, their script ID appears on lecturer login.
  const submitted = scripts.find((s) => s.id === CANDIDATE_SCRIPT_ID || s.submittedByCandidate);

  return (
    <Card className="mx-auto max-w-md">
      <CardHeader className="text-center">
        <CardTitle>Log in</CardTitle>
        <p className="text-sm text-gray-500">Demo login — no real authentication.</p>
      </CardHeader>
      <CardContent className="grid gap-3">
        {CARDS.map((c) => (
          <Button
            key={c.role}
            variant="outline"
            className="h-auto py-4 text-lg"
            onClick={() => { setRole(c.role); navigate(c.to); }}
          >
            <span className="flex flex-col items-center">
              {c.title}
              {c.role === 'lecturer' && submitted && (
                <span className="mt-1 block text-xs font-normal text-gray-500">
                  Candidate evaluation submitted — script ID: <span className="font-mono text-navy">{submitted.id}</span>
                </span>
              )}
            </span>
          </Button>
        ))}
      </CardContent>
    </Card>
  );
}
