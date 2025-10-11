'use client';

import { FormEvent, useState } from 'react';

interface PromptBoxProps {
  disabled?: boolean;
  onSend: (prompt: string) => Promise<void> | void;
}

export function PromptBox({ disabled, onSend }: PromptBoxProps) {
  const [value, setValue] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;
    setValue('');
    await onSend(trimmed);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex items-center gap-2 rounded-2xl border border-slate-700 bg-slate-900/70 p-2 text-sm shadow-xl backdrop-blur"
    >
      <textarea
        value={value}
        onChange={(event) => setValue(event.target.value)}
        className="max-h-32 min-h-[48px] flex-1 resize-none border-0 bg-transparent px-3 py-2 text-slate-100 focus:outline-none"
        placeholder="Ask your delivery coach…"
        disabled={disabled}
        rows={1}
      />
      <button
        type="submit"
        className="rounded-xl bg-indigo-500 px-4 py-2 font-semibold text-white shadow-md transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-40"
        disabled={disabled}
      >
        Send
      </button>
    </form>
  );
}
