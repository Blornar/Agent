'use client';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { ProposalChange } from '@/lib/types';
import { AlertTriangle, Check, MessageSquare, RefreshCw } from 'lucide-react';

interface ProposalCardProps {
  proposal: ProposalChange;
  onApprove: (proposal: ProposalChange) => void;
  onEdit: (proposal: ProposalChange) => void;
  onDismiss: (proposal: ProposalChange) => void;
}

export function ProposalCard({ proposal, onApprove, onDismiss, onEdit }: ProposalCardProps) {
  const confidenceVariant = proposal.confidence === 'high' ? 'success' : proposal.confidence === 'low' ? 'warning' : 'neutral';
  const confidenceLabel = proposal.confidence ? `${proposal.confidence} confidence` : 'confidence pending';
  const isApplying = proposal.status === 'applying';
  const isFailed = proposal.status === 'failed';
  const isApplied = proposal.status === 'applied';

  return (
    <Card className="space-y-4 rounded-2xl border border-slate-800/80 bg-slate-900/70 p-4 shadow-soft sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-indigo-200/70">{proposal.issueKey ?? 'Jira'}</p>
          <h3 className="text-lg font-semibold text-slate-100">{proposal.title ?? proposal.summary}</h3>
          <p className="mt-1 text-sm leading-6 text-slate-400">{proposal.summary}</p>
        </div>
        <Badge variant={confidenceVariant} className="self-start">
          {confidenceLabel}
        </Badge>
      </div>
      <div className="rounded-2xl border border-slate-800/70 bg-slate-950/60 p-3 sm:p-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-slate-400">Diff preview</p>
        <pre className="max-h-44 overflow-auto whitespace-pre-wrap text-xs leading-6 text-slate-300">
          {proposal.diff ?? proposal.details}
        </pre>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
        {isApplying ? (
          <span className="inline-flex items-center gap-2 text-indigo-200">
            <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> Applying change…
          </span>
        ) : null}
        {isApplied ? (
          <span className="inline-flex items-center gap-2 text-emerald-200">
            <Check className="h-3.5 w-3.5" aria-hidden="true" /> Applied successfully
          </span>
        ) : null}
        {isFailed ? (
          <span className="inline-flex items-center gap-2 text-rose-200">
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" /> Application failed
          </span>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          onClick={() => onApprove(proposal)}
          disabled={isApplying || isApplied}
        >
          <Check className="h-4 w-4" aria-hidden="true" />
          Approve
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => onEdit(proposal)}
          disabled={isApplying}
        >
          <MessageSquare className="h-4 w-4" aria-hidden="true" />
          Edit
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => onDismiss(proposal)}
          disabled={isApplying}
        >
          Dismiss
        </Button>
      </div>
    </Card>
  );
}
