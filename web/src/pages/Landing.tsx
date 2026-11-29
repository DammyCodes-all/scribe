import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import HIcon from '../components/HIcon';
import { ArrowRight01Icon } from '@hugeicons/core-free-icons';

// Public home — centered Persuade hero + confident bento features. Login is a separate page (/login).
const CONTRIBUTIONS = [
  { n: '01', t: 'One platform', d: 'Objectives and theory together, from exam sitting to released results.' },
  { n: '02', t: 'Faster, more consistent marking', d: 'Suggestions do the first pass; the lecturer always decides.' },
  { n: '03', t: 'Secure storage', d: 'Scripts, marks, and history kept in one place.' },
  { n: '04', t: 'Broader assessment', d: 'Theory questions count alongside objectives, not instead of them.' },
];

const FEATURES = [
  { t: 'Question bank + rubrics', d: 'Theory questions with model answers, rubric points, and keywords. Rubric edits re-score instantly.' },
  { t: 'Autosave + recovery', d: 'Answers save as candidates type. After a power cut, the session restores with nothing lost.' },
  { t: 'Assisted scoring', d: 'Keyword + Sentence-BERT suggestions with plain-English reasons. Advisory only — the lecturer decides.', hot: true },
  { t: 'Lecturer review queue', d: 'Anonymous scripts in one queue. Approve a suggestion or override it with a comment.' },
  { t: 'Integrity check', d: 'Copied answers are flagged with the matching script for side-by-side comparison.' },
  { t: 'Audit log', d: 'Every action appended, newest first. Nothing edited, nothing deleted.' },
];

export default function Landing() {
  return (
    <div className="mx-auto max-w-4xl space-y-12 py-8">
      {/* Hero — Persuade mode: centered Sora display, one-sentence problem, single accent CTA */}
      <section className="mx-auto max-w-2xl space-y-6 px-4 pt-12 text-center sm:pt-16">
        <p className="registry-eyebrow">Scribe · CBT-TQS prototype · CSC 201</p>
        <h1 className="font-display text-[44px] font-bold leading-[48px] tracking-[-0.02em] text-ink sm:text-[56px] sm:leading-[60px]">
          Scribe
        </h1>
        <p className="mx-auto max-w-xl text-lg leading-relaxed text-ink2">
          Theory answers are still marked on paper long after the objectives are done — so results
          arrive late, marking varies, and records scatter.
        </p>
        <div>
          <Button variant="accent" size="lg" asChild className="w-full min-[480px]:w-auto">
            <Link to="/login" className="inline-flex items-center justify-center gap-2">
              Log in
              <span aria-hidden="true" className="inline-flex">
                <HIcon icon={ArrowRight01Icon} size={16} />
              </span>
            </Link>
          </Button>
        </div>
      </section>

      <div className="alert alert-info" role="note">
        Suggested marks are advisory. Final marks are set by the lecturer.
      </div>

      {/* Problem */}
      <section aria-labelledby="problem-h">
        <h2 id="problem-h" className="font-display text-xl font-semibold text-ink">
          The problem
        </h2>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink2">
          Most CBT centres run objective questions on machines while theory answers are marked on
          paper. The result is delayed results, inconsistent marking, and fragmented records.
        </p>
      </section>

      {/* Aim + contributions */}
      <section aria-labelledby="aim-h">
        <h2 id="aim-h" className="font-display text-xl font-semibold text-ink">
          Aim and contributions
        </h2>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink2">
          Aim: enhance the CBT centre by integrating theory question support into the exam platform.
        </p>
        <ol className="mt-5 grid gap-4 sm:grid-cols-2">
          {CONTRIBUTIONS.map((c) => (
            <li key={c.n} className="card card-pad">
              <p className="font-mono text-xs text-muted-foreground tnum">{c.n}</p>
              <p className="mt-1 font-semibold text-ink">{c.t}</p>
              <p className="mt-1 text-sm leading-relaxed text-ink2">{c.d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* What it does — kept meanings: candidates, assisted scoring, lecturers */}
      <section aria-labelledby="does-h">
        <h2 id="does-h" className="font-display text-xl font-semibold text-ink">
          What it does
        </h2>
        <Card className="mt-5">
          <CardContent className="p-6 pt-6 sm:p-7 sm:pt-7">
            <ul className="space-y-3 text-sm leading-relaxed text-ink2">
              <li><strong className="text-ink">Candidates</strong> sit a Section A (objective) + Section B (theory) exam with autosave, recovery and a timer.</li>
              <li><strong className="text-ink">Assisted scoring</strong> suggests marks (keyword + Sentence-BERT, advisory only) with a scoring pipeline you can inspect.</li>
              <li><strong className="text-ink">Lecturers</strong> review, approve or override with a comment, and release results. Blind marking; append-only audit log.</li>
            </ul>
          </CardContent>
        </Card>
      </section>

      {/* Features — confident bento: assisted-scoring cell emphasized, generous padding, real rhythm */}
      <section aria-labelledby="features-h">
        <h2 id="features-h" className="font-display text-xl font-semibold text-ink">
          Features
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <Card
              key={f.t}
              className={cn(
                f.hot && 'border-ink bg-ink text-white shadow-lift sm:col-span-2 lg:col-span-2'
              )}
            >
              <CardHeader className={cn('pb-2', f.hot && 'p-6 pb-2 sm:p-8 sm:pb-3')}>
                {f.hot && <div className="h-[3px] w-14 bg-emerald" aria-hidden="true" />}
                <CardTitle className={cn('text-base', f.hot && 'text-xl text-white')}>{f.t}</CardTitle>
              </CardHeader>
              <CardContent className={cn(f.hot && 'p-6 pt-0 sm:p-8 sm:pt-0 sm:text-[15px]')}>
                <p className={cn('text-sm leading-relaxed', f.hot ? 'max-w-md text-white/85 sm:text-[15px]' : 'text-ink2')}>{f.d}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Team */}
      <section aria-labelledby="team-h">
        <h2 id="team-h" className="font-display text-xl font-semibold text-ink">
          Team
        </h2>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink2">
          Built in the Department of Computer Science, Lagos State University, Ojo. Supervisor:
          Dr. K.A. Sotonwa.
        </p>
      </section>

      {/* Read further — quiet outline links; the hero CTA stays the only accent */}
      <section aria-labelledby="further-h">
        <h2 id="further-h" className="font-display text-xl font-semibold text-ink">
          Read further
        </h2>
        <div className="mt-4 flex flex-col gap-2 min-[480px]:flex-row">
          <Button variant="outline" asChild className="w-full min-[480px]:w-auto">
            <Link to="/architecture" className="inline-flex items-center justify-center gap-2">
              Architecture &amp; activity flow
              <span aria-hidden="true" className="inline-flex">
                <HIcon icon={ArrowRight01Icon} size={14} />
              </span>
            </Link>
          </Button>
          <Button variant="outline" asChild className="w-full min-[480px]:w-auto">
            <Link to="/evaluation" className="inline-flex items-center justify-center gap-2">
              Evaluation plan
              <span aria-hidden="true" className="inline-flex">
                <HIcon icon={ArrowRight01Icon} size={14} />
              </span>
            </Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
