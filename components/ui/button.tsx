'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

const baseStyles =
  'inline-flex items-center justify-center gap-2 rounded-full border border-transparent px-4 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 disabled:cursor-not-allowed disabled:opacity-60';

const variantStyles: Record<string, string> = {
  default: 'bg-indigo-500 text-white hover:bg-indigo-400 active:bg-indigo-600 shadow-soft',
  outline:
    'border border-indigo-400/40 bg-transparent text-indigo-200 hover:border-indigo-300 hover:bg-indigo-500/10',
  ghost: 'bg-transparent text-slate-300 hover:bg-slate-800/60',
  destructive:
    'bg-rose-600 text-white hover:bg-rose-500 focus-visible:ring-rose-400 disabled:bg-rose-700/50 disabled:text-rose-100'
};

const sizeStyles: Record<string, string> = {
  default: 'h-10',
  sm: 'h-9 px-3',
  lg: 'h-11 px-5',
  icon: 'h-10 w-10'
};

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof variantStyles;
  size?: keyof typeof sizeStyles;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'default', ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          baseStyles,
          variantStyles[variant] ?? variantStyles.default,
          sizeStyles[size] ?? sizeStyles.default,
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
