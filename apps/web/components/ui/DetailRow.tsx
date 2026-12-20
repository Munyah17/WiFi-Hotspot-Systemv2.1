import { ReactNode } from 'react';

/** Label/value row used inside View modals across the data tables. */
export function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-line/50 py-2.5 last:border-0">
      <dt className="shrink-0 text-[12px] font-medium uppercase tracking-wide text-subtle">{label}</dt>
      <dd className="min-w-0 truncate text-right text-[13.5px] text-foreground">{children}</dd>
    </div>
  );
}

export function DetailList({ children }: { children: ReactNode }) {
  return <dl className="rounded-lg border border-line/70 bg-raised/30 px-4 py-1">{children}</dl>;
}
