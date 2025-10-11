'use client';

import * as React from 'react';
import type { ChatMessage, ToolInvocationStatus } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ToolChip } from '@/components/ToolChip';
import { ChatMessageBubble } from '@/components/ChatMessageBubble';
import { ChatMessageSkeleton } from '@/components/ChatMessageSkeleton';
import { Send, RefreshCw } from 'lucide-react';

interface ChatProps {
  messages: ChatMessage[];
  tools: ToolInvocationStatus[];
  isStreaming: boolean;
  onSend: (prompt: string) => Promise<void>;
}

export function Chat({ messages, tools, isStreaming, onSend }: ChatProps) {
  const [prompt, setPrompt] = React.useState('');
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  const handleSubmit = React.useCallback(async () => {
    const value = prompt.trim();
    if (!value) return;
    setPrompt('');
    textareaRef.current?.setAttribute('style', 'height:auto');
    await onSend(value);
  }, [onSend, prompt]);

  React.useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isStreaming]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSubmit();
    }
  };

  const handleInput = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    setPrompt(event.target.value);
    const textarea = event.target;
    textarea.style.height = 'auto';
    textarea.style.height = `${textarea.scrollHeight}px`;
  };

  return (
    <Card className="flex h-full flex-col shadow-soft">
      <CardHeader className="p-4 pb-0 sm:p-6 sm:pb-0">
        <div className="flex items-start justify-between gap-4">
          <div>
            <CardTitle>Conversation</CardTitle>
            <p className="text-sm text-slate-400">Chat with your Jira delivery coach powered by OpenAI.</p>
          </div>
          {isStreaming ? (
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-400/50 bg-indigo-500/10 px-3 py-1 text-xs font-medium uppercase tracking-widest text-indigo-100">
              <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> Thinking…
            </span>
          ) : null}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {tools.map((tool) => (
            <ToolChip key={tool.id} tool={tool} />
          ))}
        </div>
      </CardHeader>
      <CardContent className="flex min-h-0 flex-1 flex-col gap-4 p-4 pt-3 sm:p-6 sm:pt-4">
        <div
          ref={scrollRef}
          className="flex-1 space-y-6 overflow-y-auto rounded-3xl border border-slate-800/60 bg-slate-950/60 p-4 sm:p-6"
          aria-live="polite"
        >
          {messages.length === 0 ? <ChatMessageSkeleton /> : null}
          {messages.map((message) => (
            <ChatMessageBubble key={message.id} message={message} />
          ))}
        </div>
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            handleSubmit();
          }}
        >
          <label htmlFor="prompt" className="sr-only">
            Send a message
          </label>
          <Textarea
            id="prompt"
            ref={textareaRef}
            value={prompt}
            placeholder="Ask about delivery risks, Jira focus areas, or sprint health…"
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            disabled={isStreaming}
            aria-label="Message the coach"
          />
          <div className="flex items-center justify-between text-xs text-slate-500">
            <p>Press Enter to send, Shift + Enter for a new line.</p>
            <Button type="submit" disabled={isStreaming || !prompt.trim()}>
              {isStreaming ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Sending
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Send
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
