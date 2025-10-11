import * as React from 'react';
import type { ToolInvocationStatus } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { AlertTriangle, Check, RefreshCw } from 'lucide-react';

interface ToolChipProps {
  tool: ToolInvocationStatus;
}

export function ToolChip({ tool }: ToolChipProps) {
  const { status } = tool;
  const icon =
    status === 'succeeded' ? (
      <Check className="h-3.5 w-3.5" aria-hidden="true" />
    ) : status === 'failed' ? (
      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
    ) : (
      <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
    );
  const label = React.useMemo(
    () => tool.name.replace(/[_-]/g, ' ').replace(/\s+/g, ' ').trim(),
    [tool.name]
  );

  return (
    <Badge
      variant={status === 'failed' ? 'neutral' : status === 'succeeded' ? 'success' : 'default'}
      className={cn(
        'flex items-center gap-1.5 rounded-full border border-indigo-400/50 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-100 shadow-inner',
        status === 'failed' && 'border-rose-500/60 bg-rose-500/10 text-rose-100',
        status === 'succeeded' && 'border-emerald-500/60 bg-emerald-500/10 text-emerald-100'
      )}
    >
      {icon}
      <span className="uppercase tracking-wide text-[0.65rem]">
        {label}
        {tool.detail ? ` · ${tool.detail}` : ''}
      </span>
    </Badge>
  );
}
