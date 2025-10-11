'use client';

import type { ToolInvocationStatus } from '@/lib/types';

interface ToolChipProps {
  tool: ToolInvocationStatus;
}

const colors: Record<ToolInvocationStatus['status'], string> = {
  pending: 'bg-slate-800 text-slate-200 border border-slate-700',
  running: 'bg-indigo-500/20 text-indigo-200 border border-indigo-500/60',
  succeeded: 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/60',
  failed: 'bg-rose-500/20 text-rose-200 border border-rose-500/60'
};

export function ToolChip({ tool }: ToolChipProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide ${colors[tool.status]}`}
    >
      {tool.name}
      <span className="font-normal lowercase text-slate-300">
        {tool.status}
      </span>
    </span>
  );
}
