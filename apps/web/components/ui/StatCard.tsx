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
  brand: 'bg-brand-500/10 text-brand-600 ring-brand-500/25 dark:text-brand-300',
  emerald: 'bg-emerald-500/10 text-emerald-600 ring-emerald-500/25 dark:text-emerald-300',
  amber: 'bg-amber-500/10 text-amber-600 ring-amber-500/25 dark:text-amber-300',
  sky: 'bg-sky-500/10 text-sky-600 ring-sky-500/25 dark:text-sky-300',
  violet: 'bg-violet-500/10 text-violet-600 ring-violet-500/25 dark:text-violet-300',
  rose: 'bg-rose-500/10 text-rose-600 ring-rose-500/25 dark:text-rose-300',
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
                      ? 'bg-red-500/10 text-red-600 ring-red-500/20 dark:text-red-300'
                      : 'bg-emerald-500/10 text-emerald-600 ring-emerald-500/20 dark:text-emerald-300'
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
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset transition-transform duration-200 group-hover:scale-110 ${accentStyles[accent]}`}
          >
            {icon}
          </div>
        )}
      </div>
    </Card>
  );
}
