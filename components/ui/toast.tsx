'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import { AlertTriangle, Check, Info } from 'lucide-react';
import { nanoid } from 'nanoid';

export type ToastVariant = 'default' | 'success' | 'destructive';

export interface ToastMessage {
  id: string;
  title?: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number;
}

interface ToastContextValue {
  toasts: ToastMessage[];
  publish: (toast: Omit<ToastMessage, 'id'>) => void;
  dismiss: (id: string) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastMessage[]>([]);

  const publish = React.useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : nanoid();
    setToasts((current) => [...current, { id, ...toast }]);
  }, []);

  const dismiss = React.useCallback((id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  React.useEffect(() => {
    if (!toasts.length) return;
    const timers = toasts.map((toast) =>
      window.setTimeout(() => {
        dismiss(toast.id);
      }, toast.duration ?? 5000)
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [toasts, dismiss]);

  return (
    <ToastContext.Provider value={{ toasts, publish, dismiss }}>
      {children}
      <div className="pointer-events-none fixed bottom-6 right-6 z-[60] flex w-full max-w-sm flex-col gap-3">
        {toasts.map((toast) => (
          <Toast key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = React.useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return {
    toast: context.publish
  };
}

function Toast({ toast, onDismiss }: { toast: ToastMessage; onDismiss: (id: string) => void }) {
  const { id, title, description, variant = 'default' } = toast;
  const Icon = variant === 'destructive' ? AlertTriangle : variant === 'success' ? Check : Info;

  return (
    <div
      className={cn(
        'pointer-events-auto flex w-full items-start gap-3 rounded-2xl border px-4 py-3 shadow-soft backdrop-blur-sm',
        variant === 'destructive'
          ? 'border-rose-500/50 bg-rose-500/10 text-rose-100'
          : variant === 'success'
            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-100'
            : 'border-slate-700/60 bg-slate-900/80 text-slate-100'
      )}
      role={variant === 'destructive' ? 'alert' : 'status'}
      aria-live="polite"
    >
      <Icon className="mt-1 h-4 w-4" aria-hidden="true" />
      <div className="flex-1 space-y-1">
        {title ? <p className="text-sm font-medium">{title}</p> : null}
        {description ? <p className="text-sm text-slate-300">{description}</p> : null}
      </div>
      <button
        type="button"
        className="ml-auto text-xs text-slate-400 transition hover:text-slate-200"
        onClick={() => onDismiss(id)}
      >
        Close
      </button>
    </div>
  );
}
