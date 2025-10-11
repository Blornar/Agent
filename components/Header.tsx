'use client';

import { Button } from '@/components/ui/button';
import { Settings } from 'lucide-react';

interface HeaderProps {
  onOpenSettings: () => void;
}

export function Header({ onOpenSettings }: HeaderProps) {
  return (
    <header className="flex flex-col gap-3 text-slate-300 md:flex-row md:items-center md:justify-between">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-100">Agent Delivery Coach</h1>
        <p className="text-base text-slate-400">
          Partner with an AI coach that collaborates over MCP to elevate your Jira delivery flows.
        </p>
      </div>
      <div className="flex items-center gap-2 self-start md:self-auto">
        <Button variant="outline" size="lg" onClick={onOpenSettings} aria-haspopup="dialog">
          <Settings className="h-4 w-4" aria-hidden="true" />
          Settings
        </Button>
      </div>
    </header>
  );
}
