'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = 'text', ...props }, ref) => {
    return (
      <input
        ref={ref}
        type={type}
        className={cn(
          'h-11 w-full rounded-2xl border border-slate-700/80 bg-slate-950/80 px-4 text-sm text-slate-100 shadow-inner shadow-black/20 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/60 placeholder:text-slate-500 disabled:cursor-not-allowed disabled:opacity-50',
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';
