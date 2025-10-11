'use client';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, LogIn, Settings } from 'lucide-react';

interface HeaderProps {
  onOpenSettings: () => void;
  onOpenJiraConnect: () => void;
  jiraConnected: boolean;
  jiraSite?: string | null;
}

export function Header({ onOpenSettings, onOpenJiraConnect, jiraConnected, jiraSite }: HeaderProps) {
  return (
    <header className="flex flex-col gap-3 text-slate-300 md:flex-row md:items-center md:justify-between">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-100">Agent Delivery Coach</h1>
        <p className="text-base text-slate-400">
          Partner with an AI coach that collaborates over MCP to elevate your Jira delivery flows.
        </p>
        {jiraConnected ? (
          <div className="mt-2 flex items-center gap-2 text-sm text-emerald-300">
            <Badge variant="success">Jira connected</Badge>
            {jiraSite ? <span className="text-emerald-200/90">{jiraSite}</span> : null}
          </div>
        ) : null}
      </div>
      <div className="flex items-center gap-2 self-start md:self-auto">
        <Button
          variant={jiraConnected ? 'default' : 'outline'}
          size="lg"
          onClick={onOpenJiraConnect}
          aria-haspopup="dialog"
        >
          {jiraConnected ? (
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          ) : (
            <LogIn className="h-4 w-4" aria-hidden="true" />
          )}
          {jiraConnected ? 'Jira connected' : 'Connect Jira'}
        </Button>
        <Button variant="outline" size="lg" onClick={onOpenSettings} aria-haspopup="dialog">
          <Settings className="h-4 w-4" aria-hidden="true" />
          Settings
        </Button>
      </div>
    </header>
  );
}
