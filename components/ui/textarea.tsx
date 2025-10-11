'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={cn(
          'min-h-[100px] w-full resize-none rounded-2xl border border-slate-700/80 bg-slate-950/80 px-4 py-3 text-sm text-slate-100 shadow-inner shadow-black/20 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/60 placeholder:text-slate-500 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[120px]',
          className
        )}
        {...props}
      />
    );
  }
);
Textarea.displayName = 'Textarea';
