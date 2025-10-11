import * as React from 'react';
import { cn } from '@/lib/utils';

export interface SeparatorProps extends React.HTMLAttributes<HTMLDivElement> {}

export function Separator({ className, orientation = 'horizontal', ...props }: SeparatorProps & { orientation?: 'horizontal' | 'vertical' }) {
  return (
    <div
      role="presentation"
      className={cn(
        'bg-slate-700/60',
        orientation === 'horizontal' ? 'h-px w-full' : 'h-full w-px',
        className
      )}
      {...props}
    />
  );
}
