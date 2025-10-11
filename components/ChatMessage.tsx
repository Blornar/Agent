'use client';

import { motion } from 'framer-motion';
import { useMemo } from 'react';
import type { ChatMessage as ChatMessageType } from '@/lib/types';

interface ChatMessageProps {
  message: ChatMessageType;
}

function formatTimestamp(timestamp: number) {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function ChatMessage({ message }: ChatMessageProps) {
  const tone = useMemo(() => {
    if (message.role === 'assistant') return 'bg-slate-800/70 border border-slate-700';
    if (message.role === 'user') return 'bg-indigo-500/20 border border-indigo-500/40';
    return 'bg-slate-900/70 border border-slate-800';
  }, [message.role]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className={`rounded-2xl px-4 py-3 text-sm leading-6 backdrop-blur ${tone}`}
    >
      <div className="mb-1 flex items-center justify-between text-xs text-slate-400">
        <span className="font-medium uppercase tracking-wide">
          {message.role === 'assistant' ? 'Coach' : 'You'}
        </span>
        <span>{formatTimestamp(message.createdAt)}</span>
      </div>
      <div className="whitespace-pre-wrap break-words text-slate-100">
        {message.content || <span className="text-slate-500">…</span>}
      </div>
      {message.status === 'error' ? (
        <p className="mt-2 text-xs text-rose-400">Something went wrong.</p>
      ) : null}
    </motion.div>
  );
}
