import { useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import type { Role } from '../types';
import { CANDIDATE_SCRIPT_ID } from '../seed/scripts';
import HIcon from '../components/HIcon';
import { ArrowRight01Icon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

// Separate login / auth page. Candidate + lecturer only.
// Administrator uses a dedicated URL (/admin/*) — NOT a visible button for everyone.
const CARDS: { role: Role; eyebrow: string; title: string; hint: string; to: string }[] = [
  { role: 'candidate', eyebrow: 'Candidate', title: 'Enter as Candidate', hint: 'Timed exam · autosave · recovery', to: '/candidate' },
  { role: 'lecturer', eyebrow: 'Lecturer', title: 'Enter as Lecturer', hint: 'Review scripts · set final marks', to: '/lecturer' },
];

export default function RoleSelect() {
  const { setRole, scripts } = useStore();
  const navigate = useNavigate();
  // When a candidate is done with the evaluation, their script ID appears on lecturer login.
  const submitted = scripts.find((s) => s.id === CANDIDATE_SCRIPT_ID || s.submittedByCandidate);

  return (
    <div className="mx-auto max-w-md space-y-5">
      {/* Page head — registry rule */}
      <div>
        <div className="registry-eyebrow">Scribe · Sign in</div>
        <h1 className="registry-title mt-1 font-display text-[34px]">Log in</h1>
        <p className="mt-1 text-sm text-ink2">Demo login — no real authentication.</p>
        <div className="registry-rule" />
      </div>

      <Card>
        <CardContent className="grid gap-3 p-5">
          {CARDS.map((c) => (
            <Button
              key={c.role}
              variant="outline"
              className="h-auto w-full justify-start px-4 py-4 text-left"
              onClick={() => { setRole(c.role); navigate(c.to); }}
            >
              <span className="flex w-full flex-col items-start gap-0.5">
                <span className="registry-eyebrow">{c.eyebrow}</span>
                <span className="flex w-full items-center justify-between gap-2 text-lg font-semibold">
                  {c.title}
                  <span aria-hidden="true" className="text-muted-foreground"><HIcon icon={ArrowRight01Icon} size={16} /></span>
                </span>
                <span className="text-xs font-normal text-muted-foreground">{c.hint}</span>
                {c.role === 'lecturer' && submitted && (
                  <span className="mt-1 block text-xs font-normal text-muted-foreground">
                    Candidate evaluation submitted — script ID: <span className="stamp">{submitted.id}</span>
                  </span>
                )}
              </span>
            </Button>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
