import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  ArrowLeft,
  BarChart3,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Settings,
  Users,
} from 'lucide-react';
import {
  FeedbackRow,
  FeedbackStats,
  deleteFeedback,
  fetchFeedback,
  fetchFeedbackStats,
  isOwnerUser,
  setFeedbackRead,
} from '../lib/supabase';
import { CREATOR_SECTIONS, CreatorSection, creatorHash } from '../lib/creatorRoute';
import { MessagesPanel } from './MessagesPanel';
import { OverviewPanel } from './OverviewPanel';

interface CreatorAppProps {
  section: CreatorSection;
  authUser: User | null;
  authReady: boolean;
  authBusy: boolean;
  authError: string | null;
  onGoogleSignIn: () => void;
  onSignOut: () => void;
  onNavigate: (section: CreatorSection) => void;
  onExit: () => void;
}

const NAV: { id: CreatorSection; label: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }>; soon?: boolean }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'messages', label: 'Messages', icon: MessageSquare },
  { id: 'analytics', label: 'Website Analytics', icon: BarChart3, soon: true },
  { id: 'activity', label: 'User Activity', icon: Users, soon: true },
  { id: 'content', label: 'Content Management', icon: FolderKanban, soon: true },
  { id: 'reports', label: 'Reports', icon: FileText, soon: true },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const SOON_TEXT: Record<string, string> = {
  analytics:
    'Visitor and page-view analytics are not collected by the website yet, so nothing is shown here instead of invented numbers.',
  activity:
    'Per-user activity is not recorded on the server yet. Learning progress currently stays on each learner’s own device.',
  content:
    'Vocabulary sets, passages, articles and grammar questions are edited in the project files for now. An editor can be added here later.',
  reports: 'Reports will appear here once analytics and activity data exist.',
};

function Gate({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center p-4 text-[var(--text-primary)]">
      <div className="sticker-card w-full max-w-[440px] space-y-4 p-7 text-center">
        <div className="text-[36px]">🔒</div>
        <h1 className="font-display text-[24px] font-extrabold">{title}</h1>
        {children}
      </div>
    </div>
  );
}

export function CreatorApp({
  section,
  authUser,
  authReady,
  authBusy,
  authError,
  onGoogleSignIn,
  onSignOut,
  onNavigate,
  onExit,
}: CreatorAppProps) {
  const owner = isOwnerUser(authUser);
  const [rows, setRows] = useState<FeedbackRow[]>([]);
  const [stats, setStats] = useState<FeedbackStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const alive = useRef(true);

  const reload = useCallback(async () => {
    setLoading(true);
    const [list, st] = await Promise.all([fetchFeedback(), fetchFeedbackStats()]);
    if (!alive.current) return;
    setRows(list.rows);
    setError(list.error ?? null);
    setStats(st);
    setLoading(false);
  }, []);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    if (!owner) return;
    void reload();
    const t = window.setInterval(() => {
      void fetchFeedbackStats().then((s) => alive.current && s && setStats(s));
    }, 60_000);
    return () => window.clearInterval(t);
  }, [owner, reload]);

  const refreshStats = useCallback(async () => {
    const s = await fetchFeedbackStats();
    if (alive.current && s) setStats(s);
  }, []);

  const handleToggleRead = useCallback(
    async (row: FeedbackRow) => {
      const next = !row.is_read;
      setRows((p) => p.map((r) => (r.id === row.id ? { ...r, is_read: next } : r)));
      if (!(await setFeedbackRead(row.id, next))) {
        setRows((p) => p.map((r) => (r.id === row.id ? { ...r, is_read: row.is_read } : r)));
        setError('Could not update the message.');
      }
      void refreshStats();
    },
    [refreshStats],
  );

  const handleSelect = useCallback(
    (id: string | null) => {
      setSelectedId(id);
      const row = rows.find((r) => r.id === id);
      if (row && !row.is_read) void handleToggleRead(row);
    },
    [rows, handleToggleRead],
  );

  const handleDelete = useCallback(
    async (id: string) => {
      if (await deleteFeedback(id)) {
        setRows((p) => p.filter((r) => r.id !== id));
        setSelectedId(null);
      } else {
        setError('Could not delete the message.');
      }
      void refreshStats();
    },
    [refreshStats],
  );

  if (!authReady) {
    return (
      <Gate title="Checking your session…">
        <p className="text-[14px] text-[var(--text-secondary)]">One moment.</p>
      </Gate>
    );
  }

  if (!authUser) {
    return (
      <Gate title="Creator sign in">
        <p className="text-[14px] text-[var(--text-secondary)]">
          This area is private. Sign in with the owner’s Google account.
        </p>
        {authError && <p className="text-[13px] font-bold text-[var(--coral)]">{authError}</p>}
        <button
          type="button"
          onClick={() => {
            try {
              sessionStorage.setItem('vs_after_login', creatorHash(section));
            } catch {
              /* ignore */
            }
            onGoogleSignIn();
          }}
          disabled={authBusy}
          className="btn-tactile btn-mango inline-flex h-[46px] items-center px-6 text-[14.5px] disabled:opacity-60"
        >
          {authBusy ? 'Opening Google…' : 'Sign in with Google'}
        </button>
        <div>
          <button type="button" onClick={onExit} className="text-[13px] font-bold text-[var(--text-muted)] hover:underline">
            Back to website
          </button>
        </div>
      </Gate>
    );
  }

  if (!owner) {
    return (
      <Gate title="Access denied">
        <p className="text-[14px] text-[var(--text-secondary)]">This area is only for the owner of VocabStudio.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" onClick={onExit} className="btn-tactile btn-mango inline-flex h-[42px] items-center px-5 text-[14px]">
            Back to website
          </button>
          <button type="button" onClick={onSignOut} className="btn-tactile btn-surface inline-flex h-[42px] items-center px-5 text-[14px]">
            Sign out
          </button>
        </div>
      </Gate>
    );
  }

  const unread = stats?.unread ?? rows.filter((r) => !r.is_read).length;
  const current = NAV.find((n) => n.id === section) ?? NAV[0];

  const body = () => {
    if (section === 'overview')
      return (
        <OverviewPanel
          stats={stats}
          rows={rows}
          loading={loading}
          onOpenMessage={(id) => {
            onNavigate('messages');
            handleSelect(id);
          }}
          onOpenMessages={() => onNavigate('messages')}
        />
      );
    if (section === 'messages')
      return (
        <MessagesPanel
          rows={rows}
          loading={loading}
          error={error}
          selectedId={selectedId}
          onSelect={handleSelect}
          onToggleRead={handleToggleRead}
          onDelete={handleDelete}
          onRefresh={() => void reload()}
        />
      );
    if (section === 'settings')
      return (
        <div className="sticker-card max-w-[560px] space-y-4 p-6">
          <div className="space-y-1">
            <h2 className="font-display text-[18px] font-extrabold">Owner account</h2>
            <p className="text-[14px] text-[var(--text-secondary)]">{authUser.email}</p>
          </div>
          <p className="text-[13px] text-[var(--text-muted)]">
            Only this verified Google account can read, update or delete feedback. Access is enforced by the database, not
            by this page.
          </p>
          <button
            type="button"
            onClick={onSignOut}
            className="btn-tactile btn-surface inline-flex h-[42px] items-center gap-2 px-5 text-[14px]"
          >
            <LogOut className="h-4 w-4" strokeWidth={2.3} />
            <span>Sign out</span>
          </button>
        </div>
      );
    return (
      <div className="sticker-card max-w-[560px] space-y-3 p-8 text-center">
        <span className="mx-auto inline-block rounded-full border-2 border-[var(--border-hairline)] px-3 py-1 text-[12px] font-extrabold uppercase tracking-wide text-[var(--text-muted)]">
          Coming soon
        </span>
        <h2 className="font-display text-[22px] font-extrabold">{current.label}</h2>
        <p className="text-[14px] text-[var(--text-secondary)]">{SOON_TEXT[section]}</p>
      </div>
    );
  };

  return (
    <div className="min-h-screen text-[var(--text-primary)] lg:grid lg:grid-cols-[250px_1fr]">
      {/* Sidebar (desktop) */}
      <aside className="hidden border-r-2 border-[var(--border-hairline)] p-5 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
        <div className="mb-6 space-y-0.5 px-2">
          <div className="font-display text-[20px] font-extrabold">VocabStudio</div>
          <div className="text-[12px] font-extrabold uppercase tracking-wider text-[var(--mango)]">Creator</div>
        </div>
        <nav className="flex-1 space-y-1" aria-label="Creator navigation">
          {NAV.map((n) => {
            const Icon = n.icon;
            const active = n.id === section;
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => onNavigate(n.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-[14px] font-bold transition-colors ${active ? 'bg-[var(--mango)] text-[#1b1330]' : 'text-[var(--text-secondary)] hover:bg-[color-mix(in_srgb,var(--text-primary)_7%,transparent)]'}`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={2.3} />
                <span className="flex-1">{n.label}</span>
                {n.id === 'messages' && unread > 0 && (
                  <span className="rounded-full bg-[var(--coral)] px-2 py-0.5 text-[11.5px] font-extrabold text-white" aria-label={`${unread} unread`}>
                    {unread}
                  </span>
                )}
                {n.soon && <span className="text-[10.5px] font-extrabold uppercase tracking-wide opacity-60">Soon</span>}
              </button>
            );
          })}
        </nav>
        <div className="space-y-2 border-t-2 border-dashed border-[var(--border-hairline)] pt-4">
          <div className="truncate px-2 text-[12px] font-bold text-[var(--text-muted)]">{authUser.email}</div>
          <button type="button" onClick={onExit} className="btn-tactile btn-surface inline-flex h-[38px] w-full items-center justify-center gap-2 text-[13px]">
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.4} />
            <span>Back to website</span>
          </button>
        </div>
      </aside>

      <div className="min-w-0">
        {/* Top bar (mobile) */}
        <div className="sticky top-0 z-20 border-b-2 border-[var(--border-hairline)] bg-[var(--bg-base,transparent)] backdrop-blur lg:hidden">
          <div className="flex items-center justify-between px-4 pt-3">
            <div className="font-display text-[18px] font-extrabold">
              VocabStudio <span className="text-[var(--mango)]">Creator</span>
            </div>
            <button type="button" onClick={onExit} className="btn-tactile btn-surface inline-flex h-9 items-center gap-1.5 px-3 text-[12.5px]">
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.4} />
              <span>Site</span>
            </button>
          </div>
          <nav className="flex gap-2 overflow-x-auto px-4 py-3" aria-label="Creator navigation">
            {NAV.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => onNavigate(n.id)}
                aria-current={n.id === section ? 'page' : undefined}
                className={`btn-tactile h-[36px] shrink-0 whitespace-nowrap px-3.5 text-[13px] ${n.id === section ? 'btn-mango' : 'btn-surface'}`}
              >
                {n.label}
                {n.id === 'messages' && unread > 0 ? ` (${unread})` : ''}
              </button>
            ))}
          </nav>
        </div>

        <main className="mx-auto w-full max-w-[1100px] space-y-6 p-4 sm:p-6 lg:p-9">
          <header className="space-y-1">
            <h1 className="font-display text-[28px] font-extrabold leading-tight sm:text-[32px]">{current.label}</h1>
            <p className="text-[14px] text-[var(--text-secondary)]">
              {section === 'overview' && 'A quick look at the feedback you have received.'}
              {section === 'messages' && 'Private inbox. Only you can read these messages.'}
              {section === 'settings' && 'Your creator account.'}
              {current.soon && 'This section is planned.'}
            </p>
          </header>
          {body()}
        </main>
      </div>
    </div>
  );
}
