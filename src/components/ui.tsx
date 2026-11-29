import type { ReactNode } from 'react';
import { Loader2, AlertTriangle, Inbox } from 'lucide-react';
import type { Verdict } from '../lib/types';
import { VERDICT_META } from '../lib/api';

export function VerdictBadge({ verdict, small }: { verdict: Verdict; small?: boolean }) {
  const m = VERDICT_META[verdict];
  return (
    <span
      data-verdict={verdict}
      className={`inline-flex items-center justify-center rounded border font-mono uppercase tracking-wider ${m.text} ${m.border} ${m.bg} ${small ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1 text-[11px]'}`}
    >
      {m.label}
    </span>
  );
}

export function CategoryChip({ category }: { category: string }) {
  return (
    <span className="inline-flex items-center rounded border border-inf/25 bg-inf/5 px-1.5 py-0.5 font-mono text-[10px] tracking-wider text-inf/90">
      {category}
    </span>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-mute">
      <Loader2 className="h-5 w-5 animate-spin text-neon" />
      <span className="font-mono text-xs uppercase tracking-widest">{label || 'Loading'}</span>
    </div>
  );
}

export function ErrorNote({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="panel flex flex-col items-start gap-3 rounded-lg border-danger/30 p-4 sm:flex-row sm:items-center">
      <AlertTriangle className="h-5 w-5 shrink-0 text-danger" />
      <p className="flex-1 text-sm text-fog">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="rounded border border-danger/40 px-3 py-1.5 font-mono text-xs uppercase tracking-wider text-danger transition hover:bg-danger/10">
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, note, action }: { title: string; note?: string; action?: ReactNode }) {
  return (
    <div className="panel flex flex-col items-center gap-3 rounded-lg p-10 text-center">
      <Inbox className="h-8 w-8 text-mute" />
      <p className="font-display text-lg text-bright">{title}</p>
      {note && <p className="max-w-md text-sm text-mute">{note}</p>}
      {action}
    </div>
  );
}

export function SectionTag({ children, tone = 'neon' }: { children: ReactNode; tone?: 'neon' | 'inf' | 'danger' }) {
  const c = tone === 'inf' ? 'text-inf border-inf/30 bg-inf/5' : tone === 'danger' ? 'text-danger border-danger/30 bg-danger/5' : 'text-neon border-neon/30 bg-neon/5';
  return <span className={`mono-label inline-flex items-center gap-2 rounded-full border px-3 py-1.5 ${c}`}>{children}</span>;
}

export function PageShell({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 ${className}`}>{children}</div>;
}
