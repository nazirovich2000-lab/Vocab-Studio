import React from 'react';
import { Bug, Inbox, Lightbulb, Mail } from 'lucide-react';
import { FeedbackRow, FeedbackStats, categoryLabel } from '../lib/supabase';
import { timeAgo } from './MessagesPanel';

interface OverviewPanelProps {
  stats: FeedbackStats | null;
  rows: FeedbackRow[];
  loading: boolean;
  onOpenMessage: (id: string) => void;
  onOpenMessages: () => void;
}

export function OverviewPanel({ stats, rows, loading, onOpenMessage, onOpenMessages }: OverviewPanelProps) {
  const cards = [
    { label: 'Total feedback', value: stats?.total, icon: Inbox, tone: 'text-[var(--text-primary)]' },
    { label: 'Unread messages', value: stats?.unread, icon: Mail, tone: 'text-[var(--mango)]' },
    { label: 'Bug reports', value: stats?.bug, icon: Bug, tone: 'text-[var(--coral)]' },
    { label: 'Feature requests', value: stats?.feature, icon: Lightbulb, tone: 'text-[var(--text-primary)]' },
  ];
  const recent = rows.slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="sticker-card space-y-2 p-4 sm:p-5">
              <div className="flex items-center justify-between text-[12.5px] font-extrabold uppercase tracking-wide text-[var(--text-muted)]">
                <span>{c.label}</span>
                <Icon className={`h-4 w-4 ${c.tone}`} strokeWidth={2.4} />
              </div>
              <div className={`font-display text-[34px] font-extrabold leading-none tabular-nums ${c.tone}`}>
                {c.value === undefined ? (loading ? '…' : '–') : c.value}
              </div>
            </div>
          );
        })}
      </div>

      <section className="sticker-card overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4">
          <h2 className="font-display text-[18px] font-extrabold text-[var(--text-primary)]">Recent feedback</h2>
          <button
            type="button"
            onClick={onOpenMessages}
            className="text-[13px] font-extrabold text-[var(--mango)] hover:underline"
          >
            Open Messages
          </button>
        </div>
        {recent.length === 0 ? (
          <p className="border-t-2 border-dashed border-[var(--border-hairline)] px-5 py-8 text-center text-[14px] text-[var(--text-secondary)]">
            {loading ? 'Loading…' : 'No feedback yet. New messages will appear here.'}
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border-hairline)] border-t-2 border-dashed border-[var(--border-hairline)]">
            {recent.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => onOpenMessage(r.id)}
                  className="flex w-full items-start gap-3 px-5 py-3.5 text-left hover:bg-[color-mix(in_srgb,var(--text-primary)_7%,transparent)]"
                >
                  <span
                    className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${r.is_read ? 'bg-transparent' : 'bg-[var(--mango)]'}`}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2 text-[12.5px] font-bold text-[var(--text-muted)]">
                      <span className="truncate">
                        {r.name?.trim() || 'Anonymous'} · {categoryLabel(r.category)}
                      </span>
                      <span className="shrink-0">{timeAgo(r.created_at)}</span>
                    </span>
                    <span className="line-clamp-2 block text-[14px] text-[var(--text-primary)]">{r.message}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
