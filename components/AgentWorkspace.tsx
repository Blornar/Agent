'use client';

import * as React from 'react';
import { nanoid } from 'nanoid';
import { Header } from '@/components/Header';
import { Chat } from '@/components/Chat';
import { HowItWorks } from '@/components/HowItWorks';
import { ProposalCard } from '@/components/ProposalCard';
import { ProposalSkeleton } from '@/components/ProposalSkeleton';
import { ChatMessage } from '@/lib/types';
import type { ProposalChange, ToolInvocationStatus, AgentStreamEvent } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';
import { RefreshCw } from 'lucide-react';

const DEFAULT_SYSTEM_PROMPT =
  'You are a delivery coach. Use MCP (Jira) to analyze sprints, backlog, WIP, issue health, story size, and acceptance quality. Propose concrete, high-leverage improvements. For write actions (creating subtasks, editing descriptions, linking epics), always produce a plan first and request confirmation. Prefer small, incremental changes; keep audit trails.';

type SettingsState = {
  model: string;
  temperature: number;
  systemPrompt: string;
  mcpMode: string;
};

export function AgentWorkspace() {
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [tools, setTools] = React.useState<ToolInvocationStatus[]>([]);
  const [proposals, setProposals] = React.useState<ProposalChange[]>([]);
  const [sessionId] = React.useState(() => crypto.randomUUID());
  const [settings, setSettings] = React.useState<SettingsState>({
    model: 'gpt-4o-mini',
    temperature: 0.2,
    systemPrompt: DEFAULT_SYSTEM_PROMPT,
    mcpMode: process.env.NEXT_PUBLIC_MCP_MODE ?? 'atlassian'
  });
  const [isStreaming, setIsStreaming] = React.useState(false);
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const { toast } = useToast();

  const sortedMessages = React.useMemo(
    () => [...messages].sort((a, b) => a.createdAt - b.createdAt),
    [messages]
  );

  const handleStream = React.useCallback(
    async (response: Response) => {
      if (!response.ok && !response.body) {
        throw new Error(`Agent request failed (${response.status})`);
      }

      if (!response.body) {
        const message = await response.text();
        throw new Error(message || 'No response body to stream.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const events = buffer.split('\n');
        buffer = events.pop() ?? '';

        for (const event of events) {
          if (!event.trim()) continue;
          try {
            const parsed = JSON.parse(event) as AgentStreamEvent;
            if (parsed.type === 'message') {
              setMessages((current) => {
                const existing = current.find((message) => message.id === parsed.id);
                if (existing) {
                  return current.map((message) =>
                    message.id === parsed.id
                      ? {
                          ...message,
                          content: `${message.content}${parsed.delta}`,
                          status: parsed.done ? 'complete' : 'streaming'
                        }
                      : message
                  );
                }
                return [
                  ...current,
                  {
                    id: parsed.id,
                    role: parsed.role,
                    content: parsed.delta,
                    createdAt: Date.now(),
                    status: parsed.done ? 'complete' : 'streaming'
                  }
                ];
              });
            } else if (parsed.type === 'tool-status') {
              setTools((current) => {
                const next = current.filter((tool) => tool.id !== parsed.id);
                next.push({
                  id: parsed.id,
                  name: parsed.name,
                  status: parsed.status,
                  detail: parsed.detail
                });
                return next;
              });
            } else if (parsed.type === 'proposal') {
              setProposals((current) => {
                const exists = current.find((proposal) => proposal.id === parsed.proposal.id);
                if (exists) {
                  return current.map((proposal) =>
                    proposal.id === parsed.proposal.id ? parsed.proposal : proposal
                  );
                }
                return [...current, parsed.proposal];
              });
            } else if (parsed.type === 'error') {
              toast({
                title: 'Agent error',
                description: parsed.message,
                variant: 'destructive'
              });
            }
          } catch (error) {
            console.error('Failed to parse agent event', error);
          }
        }
      }

      setIsStreaming(false);
    },
    [toast]
  );

  const handleSend = React.useCallback(
    async (prompt: string) => {
      const userMessage: ChatMessage = {
        id: nanoid(),
        role: 'user',
        content: prompt,
        createdAt: Date.now(),
        status: 'complete'
      };
      setMessages((current) => [...current, userMessage]);
      setIsStreaming(true);
      setTools([]);

      try {
        const response = await fetch('/api/agent', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            prompt,
            sessionId,
            options: {
              model: settings.model,
              temperature: settings.temperature,
              systemPrompt: settings.systemPrompt
            }
          })
        });

        await handleStream(response);
      } catch (error) {
        console.error(error);
        toast({
          title: 'Message failed',
          description: 'The coach ran into a problem. Try again in a moment.',
          variant: 'destructive'
        });
        setMessages((current) =>
          current.map((message) =>
            message.id === userMessage.id
              ? { ...message, status: 'error', content: `${message.content}\n\n(Error sending message)` }
              : message
          )
        );
        setIsStreaming(false);
      }
    },
    [handleStream, sessionId, settings, toast]
  );

  async function handleApprove(proposal: ProposalChange) {
    setProposals((current) =>
      current.map((item) =>
        item.id === proposal.id ? { ...item, status: 'applying' } : item
      )
    );
    setIsStreaming(true);
    setTools([]);

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: `Apply proposal ${proposal.id}`,
          sessionId,
          options: {
            model: settings.model,
            temperature: settings.temperature,
            systemPrompt: settings.systemPrompt
          },
          approvePlan: true
        })
      });

      await handleStream(response);
      setProposals((current) =>
        current.map((item) =>
          item.id === proposal.id ? { ...item, status: 'applied', approved: true } : item
        )
      );
      toast({
        title: 'Change approved',
        description: `${proposal.issueKey ?? 'Jira change'} is being applied.`,
        variant: 'success'
      });
    } catch (error) {
      console.error(error);
      toast({
        title: 'Apply failed',
        description: 'Unable to apply that proposal. Check logs and retry.',
        variant: 'destructive'
      });
      setProposals((current) =>
        current.map((item) =>
          item.id === proposal.id ? { ...item, status: 'failed' } : item
        )
      );
      setIsStreaming(false);
    }
  }

  function handleEdit(proposal: ProposalChange) {
    toast({
      title: 'Edit coming soon',
      description: `Open the chat to refine ${proposal.issueKey ?? proposal.title ?? proposal.id}.`
    });
  }

  function handleDismiss(proposal: ProposalChange) {
    setProposals((current) => current.filter((item) => item.id !== proposal.id));
    toast({
      title: 'Proposal dismissed',
      description: `${proposal.issueKey ?? proposal.title ?? proposal.id} hidden from the queue.`
    });
  }

  function handleSettingsSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const nextSettings: SettingsState = {
      model: String(formData.get('model') ?? settings.model),
      temperature: Number(formData.get('temperature') ?? settings.temperature),
      systemPrompt: String(formData.get('systemPrompt') ?? settings.systemPrompt),
      mcpMode: String(formData.get('mcpMode') ?? settings.mcpMode)
    };
    setSettings(nextSettings);
    setSettingsOpen(false);
    toast({
      title: 'Settings updated',
      description: 'New defaults will apply to the next conversation turn.',
      variant: 'success'
    });
  }

  return (
    <main className="relative isolate flex min-h-0 flex-1 flex-col">
      <div className="absolute inset-0 -z-10 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950" aria-hidden="true" />
      <div className="relative mx-auto flex w-full max-w-screen-xl flex-1 flex-col gap-8 px-4 py-10 sm:px-6 lg:px-10 lg:py-14 xl:max-w-7xl 2xl:max-w-screen-2xl">
        <Header onOpenSettings={() => setSettingsOpen(true)} />
        <section className="grid min-h-0 flex-1 gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] xl:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)] 2xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <Chat messages={sortedMessages} tools={tools} isStreaming={isStreaming} onSend={handleSend} />
          <div className="flex flex-col gap-6">
            <Card className="shadow-soft">
              <CardHeader className="flex flex-row items-start justify-between gap-4">
                <div>
                  <CardTitle>Pending Jira changes</CardTitle>
                  <p className="text-sm text-slate-400">Review MCP proposals before they land in Jira.</p>
                </div>
                <Badge variant="neutral">{proposals.length} pending</Badge>
              </CardHeader>
              <CardContent className="space-y-4">
                {proposals.length === 0 && isStreaming ? (
                  <div className="space-y-3">
                    <ProposalSkeleton />
                    <ProposalSkeleton />
                  </div>
                ) : null}
                {proposals.length === 0 && !isStreaming ? (
                  <div className="flex flex-col items-center justify-center gap-4 rounded-3xl border border-dashed border-slate-800/80 bg-slate-900/40 px-6 py-10 text-center">
                    <div className="h-20 w-20 rounded-full bg-gradient-to-br from-indigo-500/30 to-cyan-500/30" aria-hidden="true" />
                    <div className="space-y-2">
                      <h3 className="text-base font-medium text-slate-100">No proposals yet</h3>
                      <p className="text-sm text-slate-400">
                        Ask the coach for backlog improvements or sprint hygiene tweaks to see proposals here.
                      </p>
                    </div>
                  </div>
                ) : null}
                <div className="grid gap-4">
                  {proposals.map((proposal) => (
                    <ProposalCard
                      key={proposal.id}
                      proposal={proposal}
                      onApprove={handleApprove}
                      onEdit={handleEdit}
                      onDismiss={handleDismiss}
                    />
                  ))}
                </div>
              </CardContent>
            </Card>
            <HowItWorks />
          </div>
        </section>
      </div>
      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className="bg-slate-900">
          <DialogHeader>
            <DialogTitle>Session settings</DialogTitle>
            <DialogDescription>
              Tune model preferences and the system prompt used for upcoming turns.
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={handleSettingsSubmit}>
            <div className="grid gap-2">
              <label className="text-sm font-medium text-slate-200" htmlFor="model">
                Model
              </label>
              <Input id="model" name="model" defaultValue={settings.model} placeholder="gpt-4o-mini" />
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium text-slate-200" htmlFor="temperature">
                Temperature
              </label>
              <Input
                id="temperature"
                name="temperature"
                type="number"
                min={0}
                max={1}
                step={0.1}
                defaultValue={settings.temperature}
              />
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium text-slate-200" htmlFor="mcpMode">
                MCP mode
              </label>
              <Input id="mcpMode" name="mcpMode" defaultValue={settings.mcpMode} />
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium text-slate-200" htmlFor="systemPrompt">
                System prompt
              </label>
              <Textarea id="systemPrompt" name="systemPrompt" defaultValue={settings.systemPrompt} rows={6} />
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setSettingsOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Save changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </main>
  );
}
