'use client';

import { useState } from 'react';
import type { ProposalChange } from '@/lib/types';

interface ProposalsListProps {
  proposals: ProposalChange[];
  onApply: (proposal: ProposalChange) => Promise<void>;
}

export function ProposalsList({ proposals, onApply }: ProposalsListProps) {
  const [open, setOpen] = useState(true);

  if (!proposals.length) {
    return null;
  }

  return (
    <section className="w-full rounded-2xl border border-slate-800 bg-slate-900/70 p-4 shadow-lg">
      <button
        type="button"
        onClick={() => setOpen((previous) => !previous)}
        className="mb-3 flex w-full items-center justify-between text-left text-sm font-semibold text-slate-200"
      >
        Pending Jira changes
        <span className="text-xs uppercase text-slate-400">{open ? 'Hide' : 'Show'}</span>
      </button>
      {open ? (
        <ul className="space-y-3">
          {proposals.map((proposal) => (
            <li key={proposal.id} className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
              <div className="flex items-center justify-between text-sm font-semibold text-slate-100">
                <span>{proposal.summary}</span>
                <span className="text-xs uppercase text-slate-400">{proposal.status ?? 'idle'}</span>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-xs text-slate-300">{proposal.details}</p>
              <div className="mt-3 flex items-center gap-2 text-xs text-slate-400">
                <button
                  type="button"
                  onClick={() => onApply(proposal)}
                  disabled={proposal.status === 'applying'}
                  className="rounded-lg border border-emerald-500/60 bg-emerald-500/20 px-3 py-1 font-semibold text-emerald-200 hover:bg-emerald-500/30 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Apply changes
                </button>
                <span>Dry run friendly – review carefully before applying.</span>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
