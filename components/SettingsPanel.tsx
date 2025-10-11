'use client';

import { useState } from 'react';

type Settings = {
  model: string;
  temperature: number;
  systemPrompt: string;
  mcpMode: string;
};

interface SettingsPanelProps {
  settings: Settings;
  onChange: (settings: Partial<Settings>) => void;
}

export function SettingsPanel({ settings, onChange }: SettingsPanelProps) {
  const [open, setOpen] = useState(false);

  return (
    <aside className="relative">
      <button
        type="button"
        onClick={() => setOpen((previous) => !previous)}
        className="rounded-xl border border-slate-700 bg-slate-900/60 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-slate-800"
      >
        Settings
      </button>
      {open ? (
        <div className="absolute right-0 z-10 mt-2 w-80 rounded-2xl border border-slate-700 bg-slate-900/95 p-4 text-sm shadow-2xl">
          <div className="mb-4">
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-400">
              Model
            </label>
            <input
              type="text"
              value={settings.model}
              onChange={(event) => onChange({ model: event.target.value })}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-slate-100"
            />
          </div>
          <div className="mb-4">
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-400">
              Temperature
            </label>
            <input
              type="number"
              min={0}
              max={2}
              step={0.1}
              value={settings.temperature}
              onChange={(event) => onChange({ temperature: Number(event.target.value) })}
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-slate-100"
            />
          </div>
          <div className="mb-4">
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-400">
              System prompt
            </label>
            <textarea
              value={settings.systemPrompt}
              onChange={(event) => onChange({ systemPrompt: event.target.value })}
              className="h-32 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-slate-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-400">
              MCP mode
            </label>
            <input
              type="text"
              value={settings.mcpMode}
              readOnly
              className="w-full cursor-not-allowed rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-slate-400"
            />
          </div>
        </div>
      ) : null}
    </aside>
  );
}
