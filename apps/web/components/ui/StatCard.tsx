import { ReactNode } from 'react';
import { Card } from './Card';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string;
  hint?: string;
  icon?: ReactNode;
  trend?: { value: string; positive?: boolean };
  accent?: 'brand' | 'emerald' | 'amber' | 'sky' | 'violet' | 'rose';
}

const accentStyles: Record<string, string> = {
  brand: 'bg-brand-50 text-brand-600 ring-brand-600/15 dark:bg-brand-500/10 dark:text-brand-300 dark:ring-brand-500/25',
  emerald: 'bg-emerald-50 text-emerald-600 ring-emerald-600/15 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/25',
  amber: 'bg-amber-50 text-amber-600 ring-amber-600/15 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/25',
  sky: 'bg-sky-50 text-sky-600 ring-sky-600/15 dark:bg-sky-500/10 dark:text-sky-300 dark:ring-sky-500/25',
  violet: 'bg-violet-50 text-violet-600 ring-violet-600/15 dark:bg-violet-500/10 dark:text-violet-300 dark:ring-violet-500/25',
  rose: 'bg-rose-50 text-rose-600 ring-rose-600/15 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/25',
};

export function StatCard({ label, value, hint, icon, trend, accent = 'brand' }: StatCardProps) {
  return (
    <Card hover className="group p-5">
      <div className="flex items-start justify-between">
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-muted">{label}</p>
          <p className="tnum mt-1.5 font-display text-[27px] font-semibold leading-none tracking-tight text-foreground">
            {value}
          </p>
          {(hint || trend) && (
            <div className="mt-2.5 flex items-center gap-1.5 text-xs">
              {trend && (
                <span
                  className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-medium ring-1 ring-inset ${
                    trend.positive === false
                      ? 'bg-red-50 text-red-600 ring-red-600/15 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/25'
                      : 'bg-emerald-50 text-emerald-600 ring-emerald-600/15 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/25'
                  }`}
                >
                  {trend.positive === false ? (
                    <ArrowDownRight size={12} />
                  ) : (
                    <ArrowUpRight size={12} />
                  )}
                  {trend.value}
                </span>
              )}
              {hint && <span className="text-subtle">{hint}</span>}
            </div>
          )}
        </div>
        {icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset transition-transform duration-200 group-hover:scale-105 ${accentStyles[accent]}`}
          >
            {icon}
          </div>
        )}
      </div>
    </Card>
  );
}
