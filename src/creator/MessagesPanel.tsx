import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, Inbox, RefreshCw, Search, Trash2 } from 'lucide-react';
import { FEEDBACK_CATEGORIES, FeedbackRow, categoryLabel } from '../lib/supabase';

export function timeAgo(iso: string): string {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} d ago`;
  return new Date(iso).toLocaleDateString();
}

const fieldClass =
  'h-[42px] rounded-2xl border-2 border-[var(--border-hairline)] bg-transparent px-3 text-[14px] text-[var(--text-primary)] outline-none focus:border-[var(--mango)]';

interface MessagesPanelProps {
  rows: FeedbackRow[];
  loading: boolean;
  error: string | null;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onToggleRead: (row: FeedbackRow) => void;
  onDelete: (id: string) => void;
  onRefresh: () => void;
}

export function MessagesPanel({
  rows,
  loading,
  error,
  selectedId,
  onSelect,
  onToggleRead,
  onDelete,
  onRefresh,
}: MessagesPanelProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState<'all' | 'unread' | 'read'>('all');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (category !== 'all' && r.category !== category) return false;
      if (status === 'unread' && r.is_read) return false;
      if (status === 'read' && !r.is_read) return false;
      if (!q) return true;
      return (
        r.message.toLowerCase().includes(q) ||
        (r.name ?? '').toLowerCase().includes(q) ||
        (r.sender_email ?? '').toLowerCase().includes(q)
      );
    });
  }, [rows, query, category, status]);

  const selected = rows.find((r) => r.id === selectedId) ?? null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative min-w-[200px] flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            strokeWidth={2.3}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search messages"
            aria-label="Search messages"
            className={`${fieldClass} w-full pl-9`}
          />
        </label>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Filter by category"
          className={fieldClass}
        >
          <option value="all">All categories</option>
          {FEEDBACK_CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
        <div className="flex gap-1.5" role="group" aria-label="Filter by status">
          {(['all', 'unread', 'read'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatus(s)}
              aria-pressed={status === s}
              className={`btn-tactile h-[38px] px-3.5 text-[13px] capitalize ${status === s ? 'btn-mango' : 'btn-surface'}`}
            >
              {s}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="btn-tactile btn-surface inline-flex h-[38px] items-center gap-1.5 px-3 text-[13px]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} strokeWidth={2.4} />
          <span>Refresh</span>
        </button>
      </div>

      {error && <p className="text-[13px] font-bold text-[var(--coral)]">{error}</p>}

      <div className="grid gap-4 lg:grid-cols-[minmax(300px,380px)_1fr] lg:items-start">
        {/* LIST */}
        <div className={`${selected ? 'hidden lg:block' : ''} sticker-card divide-y divide-[var(--border-hairline)] overflow-hidden`}>
          <div className="px-4 py-2.5 text-[12.5px] font-bold text-[var(--text-muted)]">
            {filtered.length} of {rows.length} messages
          </div>
          {!loading && filtered.length === 0 && (
            <div className="flex flex-col items-center gap-2 px-4 py-12 text-center text-[14px] text-[var(--text-secondary)]">
              <Inbox className="h-7 w-7 text-[var(--text-muted)]" strokeWidth={2} />
              {rows.length === 0 ? 'No messages yet.' : 'No messages match your filters.'}
            </div>
          )}
          <ul className="max-h-[68vh] divide-y divide-[var(--border-hairline)] overflow-y-auto">
            {filtered.map((r) => {
              const active = r.id === selectedId;
              return (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDelete(false);
                      onSelect(r.id);
                    }}
                    aria-current={active ? 'true' : undefined}
                    className={`flex w-full gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[color-mix(in_srgb,var(--text-primary)_7%,transparent)] ${active ? 'bg-[color-mix(in_srgb,var(--text-primary)_11%,transparent)]' : ''}`}
                  >
                    <span
                      className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--mango)] text-[14px] font-extrabold text-[#1b1330]"
                      aria-hidden="true"
                    >
                      {(r.name?.trim()[0] ?? 'A').toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1 space-y-0.5">
                      <span className="flex items-center justify-between gap-2">
                        <span className={`truncate text-[14px] text-[var(--text-primary)] ${r.is_read ? 'font-semibold' : 'font-extrabold'}`}>
                          {r.name?.trim() || 'Anonymous'}
                        </span>
                        <span className="shrink-0 text-[11.5px] font-bold text-[var(--text-muted)]">
                          {timeAgo(r.created_at)}
                        </span>
                      </span>
                      <span className="block text-[11.5px] font-extrabold uppercase tracking-wide text-[var(--text-muted)]">
                        {categoryLabel(r.category)}
                      </span>
                      <span className={`line-clamp-2 block text-[13.5px] ${r.is_read ? 'text-[var(--text-secondary)]' : 'font-semibold text-[var(--text-primary)]'}`}>
                        {r.message}
                      </span>
                    </span>
                    {!r.is_read && (
                      <span
                        className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--mango)]"
                        aria-label="Unread"
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* DETAIL */}
        <div className={`${selected ? '' : 'hidden lg:block'}`}>
          {selected ? (
            <article className="sticker-card space-y-5 p-5 sm:p-6">
              <button
                type="button"
                onClick={() => {
                  setConfirmDelete(false);
                  onSelect(null);
                }}
                className="btn-tactile btn-surface inline-flex h-9 items-center gap-1.5 px-3 text-[13px] lg:hidden"
              >
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.4} />
                <span>All messages</span>
              </button>
              <header className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-[22px] font-extrabold text-[var(--text-primary)]">
                    {selected.name?.trim() || 'Anonymous'}
                  </h2>
                  <span className="rounded-full border-2 border-[var(--border-hairline)] px-2.5 py-0.5 text-[12px] font-extrabold text-[var(--text-secondary)]">
                    {categoryLabel(selected.category)}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[12px] font-extrabold ${selected.is_read ? 'border-2 border-[var(--border-hairline)] text-[var(--text-muted)]' : 'bg-[var(--mango)] text-[#1b1330]'}`}
                  >
                    {selected.is_read ? 'Read' : 'Unread'}
                  </span>
                </div>
                <p className="text-[13px] font-medium text-[var(--text-muted)]">
                  {new Date(selected.created_at).toLocaleString()}
                  {selected.sender_email ? ` · signed in as ${selected.sender_email}` : ''}
                </p>
              </header>
              <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-[var(--text-primary)]">
                {selected.message}
              </p>
              <div className="flex flex-wrap gap-2 border-t-2 border-dashed border-[var(--border-hairline)] pt-4">
                <button
                  type="button"
                  onClick={() => onToggleRead(selected)}
                  className="btn-tactile btn-surface inline-flex h-[38px] items-center gap-1.5 px-4 text-[13px]"
                >
                  <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
                  <span>{selected.is_read ? 'Mark as unread' : 'Mark as read'}</span>
                </button>
                {confirmDelete ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDelete(false);
                        onDelete(selected.id);
                      }}
                      className="btn-tactile btn-surface h-[38px] px-4 text-[13px] text-[var(--coral)]"
                    >
                      Yes, delete permanently
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="btn-tactile btn-surface h-[38px] px-4 text-[13px]"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="btn-tactile btn-surface inline-flex h-[38px] items-center gap-1.5 px-4 text-[13px] text-[var(--coral)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={2.4} />
                    <span>Delete</span>
                  </button>
                )}
              </div>
            </article>
          ) : (
            <div className="sticker-card hidden items-center justify-center px-6 py-20 text-center text-[14px] text-[var(--text-muted)] lg:flex">
              Select a message to read it.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
