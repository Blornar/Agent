import * as React from 'react';
import { cn } from '@/lib/utils';

const variants: Record<string, string> = {
  default: 'bg-indigo-500/20 text-indigo-200 border border-indigo-400/60',
  success: 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/60',
  warning: 'bg-amber-500/20 text-amber-200 border border-amber-400/60',
  neutral: 'bg-slate-700/40 text-slate-300 border border-slate-600/60'
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: keyof typeof variants;
}

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-3 py-1 text-xs font-medium uppercase tracking-wide',
        variants[variant] ?? variants.default,
        className
      )}
      {...props}
    />
  );
}
