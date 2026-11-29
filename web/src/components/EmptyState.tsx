import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

// Crafted empty states — line-art in ink with a single emerald resolution mark.
// No emojis, no gray boxes with small text. Used everywhere a list can be empty.

function QueueArt() {
  return (
    <svg viewBox="0 0 160 120" className="h-28 w-40" aria-hidden>
      <circle cx="80" cy="60" r="54" fill="#F2F4F7" />
      <path d="M38 72h84l-9 24H47l-9-24z" fill="#fff" stroke="#101828" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M38 72h84" stroke="#101828" strokeWidth="2.5" />
      <rect x="60" y="30" width="40" height="38" rx="4" fill="#fff" stroke="#101828" strokeWidth="2.5" />
      <line x1="68" y1="42" x2="92" y2="42" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" />
      <line x1="68" y1="50" x2="92" y2="50" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" />
      <line x1="68" y1="58" x2="84" y2="58" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" />
      <circle cx="106" cy="38" r="11" fill="#0E7C5B" />
      <path d="M101 38l3.5 3.5L111 34" stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ResultsArt() {
  return (
    <svg viewBox="0 0 160 120" className="h-28 w-40" aria-hidden>
      <circle cx="80" cy="60" r="54" fill="#F2F4F7" />
      <line x1="44" y1="92" x2="116" y2="92" stroke="#101828" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="52" y="64" width="14" height="28" rx="2" fill="#fff" stroke="#101828" strokeWidth="2.5" />
      <rect x="73" y="50" width="14" height="42" rx="2" fill="#0E7C5B" />
      <rect x="94" y="72" width="14" height="20" rx="2" fill="#fff" stroke="#101828" strokeWidth="2.5" />
      <circle cx="112" cy="38" r="4" fill="#0E7C5B" />
    </svg>
  );
}

function PaperArt() {
  return (
    <svg viewBox="0 0 160 120" className="h-28 w-40" aria-hidden>
      <circle cx="80" cy="60" r="54" fill="#F2F4F7" />
      <rect x="58" y="26" width="44" height="56" rx="4" fill="#fff" stroke="#101828" strokeWidth="2.5" />
      <path d="M92 26v10h10" fill="none" stroke="#101828" strokeWidth="2.5" strokeLinejoin="round" />
      <line x1="66" y1="48" x2="86" y2="48" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" />
      <line x1="66" y1="56" x2="86" y2="56" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" />
      <line x1="66" y1="64" x2="78" y2="64" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" />
      <circle cx="104" cy="78" r="12" fill="#fff" stroke="#101828" strokeWidth="2.5" />
      <line x1="104" y1="78" x2="114" y2="88" stroke="#101828" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="104" cy="78" r="4" fill="#0E7C5B" />
    </svg>
  );
}

const ART = { queue: QueueArt, results: ResultsArt, paper: PaperArt } as const;

export default function EmptyState({
  art = 'paper',
  title,
  children,
  action,
  className,
}: {
  art?: keyof typeof ART;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const Art = ART[art];
  return (
    <div className={cn('card flex flex-col items-center px-6 py-10 text-center sm:py-12', className)}>
      <Art />
      <h2 className="mt-5 font-display text-[22px] font-bold tracking-tight">{title}</h2>
      {children && <div className="mt-2 max-w-md text-sm leading-relaxed text-ink2">{children}</div>}
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}
