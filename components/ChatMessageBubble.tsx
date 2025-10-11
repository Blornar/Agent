import type { ChatMessage } from '@/lib/types';
import { cn } from '@/lib/utils';
import { AlertTriangle } from 'lucide-react';

interface ChatMessageBubbleProps {
  message: ChatMessage;
}

export function ChatMessageBubble({ message }: ChatMessageBubbleProps) {
  const isUser = message.role === 'user';
  const isError = message.status === 'error';
  const time = new Date(message.createdAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit'
  });

  return (
    <article
      className={cn('flex flex-col gap-2 text-sm', isUser ? 'items-end text-right' : 'items-start text-left')}
      aria-live="polite"
    >
      <div className="flex items-center gap-3 text-xs uppercase tracking-widest text-slate-400">
        <span>{isUser ? 'You' : 'Coach'}</span>
        <span aria-hidden="true">•</span>
        <time dateTime={new Date(message.createdAt).toISOString()}>{time}</time>
      </div>
      <div
        className={cn(
          'max-w-full whitespace-pre-wrap rounded-3xl border border-transparent px-5 py-4 text-sm leading-6 shadow-soft sm:max-w-2xl xl:max-w-3xl 2xl:max-w-4xl',
          isUser
            ? 'bg-indigo-500 text-white'
            : 'bg-slate-950/80 text-slate-100 border-slate-800/80',
          isError && 'border-rose-500/60 text-rose-100'
        )}
      >
        {isError ? (
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-1 h-4 w-4" aria-hidden="true" />
            <p>{message.content}</p>
          </div>
        ) : (
          <p>{message.content}</p>
        )}
        {message.status === 'streaming' ? (
          <span className="ml-1 inline-block h-4 w-1 animate-pulse rounded bg-indigo-200 align-middle" aria-hidden="true" />
        ) : null}
      </div>
    </article>
  );
}
