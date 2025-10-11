'use client';

import { useCallback, useMemo, useState } from 'react';
import { nanoid } from 'nanoid';
import { PromptBox } from './PromptBox';
import { ChatMessage } from './ChatMessage';
import { ToolChip } from './ToolChip';
import { SettingsPanel } from './SettingsPanel';
import { ProposalsList } from './ProposalsList';
import type {
  AgentStreamEvent,
  ChatMessage as ChatMessageType,
  ProposalChange,
  ToolInvocationStatus
} from '@/lib/types';

const DEFAULT_SYSTEM_PROMPT =
  'You are a delivery coach. Use MCP (Jira) to analyze sprints, backlog, WIP, issue health, story size, and acceptance quality. Propose concrete, high-leverage improvements. For write actions (creating subtasks, editing descriptions, linking epics), always produce a plan first and request confirmation. Prefer small, incremental changes; keep audit trails.';

interface SettingsState {
  model: string;
  temperature: number;
  systemPrompt: string;
  mcpMode: string;
}

export function ChatClient() {
  const [messages, setMessages] = useState<ChatMessageType[]>([]);
  const [tools, setTools] = useState<ToolInvocationStatus[]>([]);
  const [proposals, setProposals] = useState<ProposalChange[]>([]);
  const [sessionId] = useState(() => crypto.randomUUID());
  const [settings, setSettings] = useState<SettingsState>({
    model: 'gpt-4.1-mini',
    temperature: 0.2,
    systemPrompt: DEFAULT_SYSTEM_PROMPT,
    mcpMode: process.env.NEXT_PUBLIC_MCP_MODE ?? 'atlassian'
  });
  const [isStreaming, setIsStreaming] = useState(false);

  const sortedMessages = useMemo(
    () => [...messages].sort((a, b) => a.createdAt - b.createdAt),
    [messages]
  );

  const handleStream = useCallback(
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
              throw new Error(parsed.message);
            }
          } catch (error) {
            console.error('Failed to parse agent event', error);
          }
        }
      }

      setIsStreaming(false);
    },
    []
  );

  const handleSend = useCallback(
    async (prompt: string) => {
      const userMessage: ChatMessageType = {
        id: nanoid(),
        role: 'user',
        content: prompt,
        createdAt: Date.now(),
        status: 'complete'
      };
      setMessages((current) => [...current, userMessage]);
      setIsStreaming(true);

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
        setMessages((current) =>
          current.map((message) =>
            message.id === userMessage.id
              ? { ...message, status: 'error' }
              : message
          )
        );
        setIsStreaming(false);
      }
    },
    [handleStream, sessionId, settings]
  );

  async function handleApply(proposal: ProposalChange) {
    setProposals((current) =>
      current.map((item) =>
        item.id === proposal.id ? { ...item, status: 'applying' } : item
      )
    );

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
    } catch (error) {
      console.error(error);
      setProposals((current) =>
        current.map((item) =>
          item.id === proposal.id
            ? { ...item, status: 'failed' }
            : item
        )
      );
      setIsStreaming(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col gap-6 p-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-white">Jira Delivery Coach</h1>
        <SettingsPanel settings={settings} onChange={(value) => setSettings((current) => ({ ...current, ...value }))} />
      </header>
      <main className="grid flex-1 gap-6 md:grid-cols-[2fr_1fr]">
        <section className="flex flex-col gap-4 rounded-3xl border border-slate-800 bg-slate-900/60 p-6 shadow-2xl">
          <div className="flex flex-wrap gap-2">
            {tools.map((tool) => (
              <ToolChip key={tool.id} tool={tool} />
            ))}
          </div>
          <div className="flex-1 space-y-4 overflow-y-auto rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
            {sortedMessages.map((message) => (
              <ChatMessage key={message.id} message={message} />
            ))}
            {isStreaming ? (
              <div className="text-xs text-slate-500">Coach is thinking…</div>
            ) : null}
          </div>
          <PromptBox onSend={handleSend} disabled={isStreaming} />
        </section>
        <div className="flex flex-col gap-4">
          <ProposalsList proposals={proposals} onApply={handleApply} />
          <section className="rounded-3xl border border-slate-800 bg-slate-900/60 p-6 text-sm text-slate-300 shadow-2xl">
            <h2 className="mb-2 text-lg font-semibold text-white">How it works</h2>
            <p className="mb-2">
              Your prompts are routed to the server where the OpenAI Responses API calls Jira via MCP.
              The agent plans improvements first and requires your confirmation before applying any Jira mutations.
            </p>
            <p className="text-xs text-slate-500">
              API keys stay on the server. The browser only receives streaming text and proposal metadata.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
