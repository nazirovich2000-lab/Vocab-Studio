import React from 'react';
import { Sparkles } from 'lucide-react';

interface ToastProps {
  message: string | null;
}

export function Toast({ message }: ToastProps) {
  if (!message) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-24 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-[18px] border-2 border-[var(--mango-border)] bg-[var(--bg-elevated)] px-4 py-2.5 text-[13.5px] font-bold text-[var(--text-primary)] shadow-[0_6px_0_rgba(10,8,14,0.55)] quiet-enter lg:bottom-8 whitespace-nowrap"
    >
      <Sparkles className="h-4 w-4 text-[var(--mango)] shrink-0" strokeWidth={2.4} />
      <span>{message}</span>
    </div>
  );
}
