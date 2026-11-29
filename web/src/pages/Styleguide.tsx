import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import StatusBadge from '../components/StatusBadge';
import HIcon from '../components/HIcon';
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Cancel01Icon,
  CheckmarkBadge01Icon,
  ChevronDownIcon,
  Clock01Icon,
  Delete02Icon,
  EyeIcon,
  Logout01Icon,
  PlusSignIcon,
  RefreshIcon,
  Tick01Icon,
  ZapIcon,
} from '@hugeicons/core-free-icons';

// Live showroom of the Scribe registry system. Not part of the demo flow;
// linked from the footer so the panel (and future builders) can see every
// token and primitive in one place.
const COLORS: { name: string; hex: string; use: string; dark?: boolean }[] = [
  { name: 'Paper', hex: '#FAFAF9', use: 'App ground' },
  { name: 'Surface White', hex: '#FFFFFF', use: 'Cards, header, inputs' },
  { name: 'Slate Tint', hex: '#F2F4F7', use: 'Unresolved surfaces, hover' },
  { name: 'Hairline', hex: '#EAECF0', use: 'Borders, dividers' },
  { name: 'Registry Ink', hex: '#101828', use: 'Titles, structure, needs-you states', dark: true },
  { name: 'Ink Secondary', hex: '#344054', use: 'Secondary text', dark: true },
  { name: 'Muted', hex: '#667085', use: 'Eyebrows, hints, captions', dark: true },
  { name: 'Senate Emerald', hex: '#0E7C5B', use: 'Resolved states + one action per surface', dark: true },
  { name: 'Emerald Wash', hex: '#ECFDF3', use: 'Resolved tint' },
  { name: 'Emerald Deep', hex: '#074E37', use: 'Text on emerald wash', dark: true },
];

// The icon set in use across the app — Hugeicons stroke icons only.
const ICON_SET: { name: string; use: string; icon: Parameters<typeof HIcon>[0]['icon'] }[] = [
  { name: 'ArrowLeft01Icon', use: 'Back-to-home links', icon: ArrowLeft01Icon },
  { name: 'ArrowRight01Icon', use: 'Forward links, flow steps, Log in CTA', icon: ArrowRight01Icon },
  { name: 'ChevronDownIcon', use: 'Layer separators, disclosures', icon: ChevronDownIcon },
  { name: 'Tick01Icon', use: 'Confirmations, saved state', icon: Tick01Icon },
  { name: 'Cancel01Icon', use: 'Dismiss, close dialogs', icon: Cancel01Icon },
  { name: 'Clock01Icon', use: 'Timer, time remaining', icon: Clock01Icon },
  { name: 'ZapIcon', use: 'Instant re-score, live scoring', icon: ZapIcon },
  { name: 'EyeIcon', use: 'View, inspect, reveal', icon: EyeIcon },
  { name: 'PlusSignIcon', use: 'Add question, add rubric point', icon: PlusSignIcon },
  { name: 'Delete02Icon', use: 'Delete with confirmation', icon: Delete02Icon },
  { name: 'Logout01Icon', use: 'Log out, switch role', icon: Logout01Icon },
  { name: 'RefreshIcon', use: 'Retry, re-score, reload', icon: RefreshIcon },
  { name: 'CheckmarkBadge01Icon', use: 'Reviewed, resolved, released', icon: CheckmarkBadge01Icon },
];

export default function Styleguide() {
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <div className="registry-eyebrow">Reference · Design system</div>
        <h1 className="registry-title mt-1 text-[28px]">Styleguide</h1>
        <p className="mt-1 text-sm text-ink2">
          The Senate Registry — paper ground, ink serif titles, tabular numerals, one emerald action.
        </p>
        <div className="registry-rule" />
      </div>

      {/* Color */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold">Color</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {COLORS.map((c) => (
            <div key={c.hex} className="card overflow-hidden">
              <div className="h-16 border-b border-line" style={{ background: c.hex }} />
              <div className="p-3">
                <div className="text-sm font-semibold">{c.name}</div>
                <div className="tnum font-mono text-xs text-muted-foreground">{c.hex}</div>
                <div className="mt-1 text-xs text-ink2">{c.use}</div>
              </div>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Rules: <strong>The Two-Colour Rule</strong> — ink carries structure, emerald marks the resolved and the one action. Grays are neutrals, never signals.
        </p>
      </section>

      {/* Type */}
      <section className="card card-pad space-y-4">
        <h2 className="font-display text-xl font-semibold">Typography</h2>
        <div className="space-y-3">
          <div>
            <div className="registry-eyebrow mb-1">Display · Sora Bold, tight</div>
            <p className="font-display text-[40px] font-bold leading-tight tracking-tight">Suggested marks are advisory</p>
          </div>
          <div>
            <div className="registry-eyebrow mb-1">Headline · 28px bold</div>
            <p className="registry-title text-[28px]">Review SCR-009</p>
          </div>
          <div>
            <div className="registry-eyebrow mb-1">Title · 20px</div>
            <p className="text-xl font-semibold">Candidate answer</p>
          </div>
          <div>
            <div className="registry-eyebrow mb-1">Body · 15px / 24</div>
            <p className="text-[15px]">The lecturer always has the final say. Every suggestion ships with its reason and an override path.</p>
          </div>
          <div>
            <div className="registry-eyebrow mb-1">Label · Fira Code uppercase</div>
            <p className="registry-eyebrow">Lecturer · Review · CSC 201</p>
          </div>
          <p className="text-xs text-muted-foreground">Numbers are tabular: <span className="tnum font-mono">SCR-009 · 7.5 / 10 · 27:41 · 96%</span></p>
        </div>
      </section>

      {/* Page head pattern */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold">Page head pattern</h2>
        <div className="card card-pad">
          <div className="registry-eyebrow">Lecturer · Review · CSC 201</div>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <span className="registry-title text-[28px]">Review</span>
            <span className="stamp">SCR-009</span>
            <StatusBadge status="review" />
          </div>
          <p className="mt-1 text-sm text-ink2">Question 2 of 3 · 1 reviewed. You have the final say.</p>
          <div className="registry-rule" />
        </div>
      </section>

      {/* Buttons */}
      <section className="card card-pad space-y-4">
        <h2 className="font-display text-xl font-semibold">Buttons</h2>
        <div className="flex flex-wrap gap-2">
          <Button>Primary (ink)</Button>
          <Button variant="accent">Accent — one forward action</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Danger outline</Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm">Small</Button>
          <Button size="lg">Large</Button>
          <Button disabled>Disabled</Button>
        </div>
      </section>

      {/* Status */}
      <section className="card card-pad space-y-4">
        <h2 className="font-display text-xl font-semibold">Status — dot + word, never colour alone</h2>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status="auto" />
          <StatusBadge status="review" />
          <StatusBadge status="flagged" />
          <StatusBadge status="reviewed" />
          <Badge>Generic badge</Badge>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="stamp">SCR-009</span>
          <span className="text-xs text-muted-foreground">Receipt-stamp IDs — mono, dotted gray border, stamped not headed.</span>
        </div>
      </section>

      {/* Icons — Hugeicons only. No emojis, no text glyphs standing in for icons. */}
      <section className="card card-pad space-y-4">
        <h2 className="font-display text-xl font-semibold">Icons — Hugeicons only</h2>
        <p className="text-sm leading-relaxed text-ink2">
          Every icon in the app comes from <span className="font-mono text-[13px]">@hugeicons/core-free-icons</span> via
          the <span className="font-mono text-[13px]">HIcon</span> primitive. Decorative icons are wrapped in{' '}
          <span className="font-mono text-[13px]">aria-hidden</span>. These are the icons in use:
        </p>
        <ul className="grid gap-2 sm:grid-cols-2">
          {ICON_SET.map((entry) => (
            <li key={entry.name} className="flex items-center gap-3 rounded-[10px] border border-line bg-white px-3 py-2.5">
              <span aria-hidden="true" className="inline-flex shrink-0 text-ink">
                <HIcon icon={entry.icon} size={18} />
              </span>
              <span className="min-w-0">
                <span className="block truncate font-mono text-xs text-ink">{entry.name}</span>
                <span className="block text-xs text-muted-foreground">{entry.use}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Cards, inputs, table, alerts */}
      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Card title (serif)</CardTitle>
            <CardDescription>14px radius · hairline · rest shadow.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-1.5">
              <Label htmlFor="sg-mark">Final mark</Label>
              <Input id="sg-mark" type="number" defaultValue={7.5} className="tnum" />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="sg-reason">Record reason</Label>
              <Textarea id="sg-reason" rows={2} defaultValue="e.g. Partial credit — explained translation but missed execution." />
            </div>
          </CardContent>
        </Card>
        <div className="space-y-4">
          <div className="alert alert-info">Advisory strip — suggested marks are advisory. Final marks are set by the lecturer.</div>
          <div className="alert alert-success">Final mark recorded and audit-logged.</div>
          <div className="alert alert-warning">Needs review — keyword and meaning disagree.</div>
          <div className="alert alert-danger">Flagged — similar to SCR-004. Compare before deciding.</div>
        </div>
      </section>

      <section className="table-wrap">
        <table className="data-table">
          <thead>
            <tr><th>Script</th><th>Theory /30</th><th>Total /35</th><th>Status</th></tr>
          </thead>
          <tbody>
            <tr><td className="font-mono">SCR-009</td><td>22.5</td><td>27.5</td><td><StatusBadge status="review" /></td></tr>
            <tr><td className="font-mono">SCR-001</td><td>26.0</td><td>31.0</td><td><StatusBadge status="auto" /></td></tr>
          </tbody>
        </table>
      </section>

      {/* Data rules + don'ts */}
      <section className="card card-pad space-y-2 text-sm">
        <h2 className="font-display text-xl font-semibold">Data rules — show only the job's data</h2>
        <ul className="list-disc space-y-1 pl-5 text-ink2">
          <li>Candidate sees progress + time + words. Never K/S/θ.</li>
          <li>Lecturer sees decision + reason + Approve / Set final mark. Internals hide behind “Why this suggestion?”.</li>
          <li>θ lives in Admin only — it never appears on the review screen.</li>
        </ul>
        <h2 className="pt-2 font-display text-xl font-semibold">Don'ts</h2>
        <ul className="list-disc space-y-1 pl-5 text-ink2">
          <li>Don't use rainbow fills, gradient text, or glass for status.</li>
          <li>Don't invent evaluation numbers — “To be measured during pilot” stays.</li>
          <li>Don't remove the prototype strip, advisory language, or release gating for looks.</li>
        </ul>
      </section>
    </div>
  );
}
