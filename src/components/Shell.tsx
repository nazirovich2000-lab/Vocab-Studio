import React from 'react';
import {
  Home,
  Route,
  BookOpen,
  PenLine,
  Timer,
  CheckSquare,
  User,
  Flame,
  Sparkles,
} from 'lucide-react';
import { TabId } from '../types';

interface NavItem {
  id: TabId;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string; strokeWidth?: number }>;
  activeBg: string;
  activeText: string;
  activeLip: string;
  dotColor: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'home',
    label: 'Home',
    shortLabel: 'Home',
    icon: Home,
    activeBg: 'bg-[var(--mango)]',
    activeText: 'text-[var(--mango-ink)]',
    activeLip: 'shadow-[0_4px_0_var(--mango-lip)]',
    dotColor: 'bg-[var(--mango)]',
  },
  {
    id: 'roadmap',
    label: 'Roadmap',
    shortLabel: 'Map',
    icon: Route,
    activeBg: 'bg-[var(--sky)]',
    activeText: 'text-[var(--sky-ink)]',
    activeLip: 'shadow-[0_4px_0_var(--sky-lip)]',
    dotColor: 'bg-[var(--sky)]',
  },
  {
    id: 'vocabook',
    label: 'Vocabook',
    shortLabel: 'Decks',
    icon: BookOpen,
    activeBg: 'bg-[var(--mango)]',
    activeText: 'text-[var(--mango-ink)]',
    activeLip: 'shadow-[0_4px_0_var(--mango-lip)]',
    dotColor: 'bg-[var(--mango)]',
  },
  {
    id: 'grammar',
    label: 'Grammar',
    shortLabel: 'Rules',
    icon: PenLine,
    activeBg: 'bg-[var(--mint)]',
    activeText: 'text-[var(--mint-ink)]',
    activeLip: 'shadow-[0_4px_0_var(--mint-lip)]',
    dotColor: 'bg-[var(--mint)]',
  },
  {
    id: 'games',
    label: 'Games',
    shortLabel: 'Arcade',
    icon: Timer,
    activeBg: 'bg-[var(--coral)]',
    activeText: 'text-[var(--coral-ink)]',
    activeLip: 'shadow-[0_4px_0_var(--coral-lip)]',
    dotColor: 'bg-[var(--coral)]',
  },
  {
    id: 'tasks',
    label: 'Tasks',
    shortLabel: 'Tasks',
    icon: CheckSquare,
    activeBg: 'bg-[var(--grape)]',
    activeText: 'text-[#180F2E]',
    activeLip: 'shadow-[0_4px_0_var(--grape-lip)]',
    dotColor: 'bg-[var(--grape)]',
  },
  {
    id: 'profile',
    label: 'Profile',
    shortLabel: 'Me',
    icon: User,
    activeBg: 'bg-[var(--bg-paper)]',
    activeText: 'text-[var(--ink-paper)]',
    activeLip: 'shadow-[0_4px_0_var(--lip-neutral)]',
    dotColor: 'bg-[var(--mango)]',
  },
];

interface ShellProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  streak: number;
  masteredTotal: number;
  totalWords: number;
  hideChrome?: boolean;
  children: React.ReactNode;
}

export function Shell({
  activeTab,
  onSelectTab,
  streak,
  masteredTotal,
  totalWords,
  hideChrome = false,
  children,
}: ShellProps) {
  const masteredPct = totalWords ? Math.min(100, Math.round((masteredTotal / totalWords) * 100)) : 0;
  const filledPips = Math.min(5, Math.max(streak > 0 ? 1 : 0, Math.round((masteredTotal / Math.max(1, totalWords)) * 5)));
  const streakPips = Math.min(5, streak);

  if (hideChrome) {
    return (
      <div className="min-h-screen text-[var(--text-primary)]">
        <main className="mx-auto w-full max-w-[1060px] px-4 py-5 sm:px-8 lg:px-10 lg:py-9">
          {children}
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen text-[var(--text-primary)]">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-[244px] lg:shrink-0 lg:flex-col lg:border-r-2 lg:border-[var(--border-hairline)] lg:bg-[var(--bg-canvas-deep)]/85 lg:backdrop-blur-md lg:sticky lg:top-0 lg:h-screen">
        {/* Sticker Wordmark */}
        <div className="px-5 pt-7 pb-5">
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="group flex w-full items-center gap-3 rounded-[18px] p-1.5 text-left transition-transform hover:scale-[1.015] active:scale-[0.98]"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] border-2 border-white/25 bg-[var(--mango)] text-[var(--mango-ink)] shadow-[0_4px_0_var(--mango-lip)] -rotate-3 transition-transform group-hover:rotate-0">
              <Sparkles className="h-5 w-5" strokeWidth={2.4} />
            </span>
            <span className="flex flex-col leading-tight min-w-0">
              <span className="font-display text-[19px] font-extrabold tracking-[-0.03em] text-[var(--text-primary)] truncate">
                Vocab Studio
              </span>
              <span className="text-[11px] font-bold tracking-[0.06em] uppercase text-[var(--text-muted)]">
                Sunday Arcade
              </span>
            </span>
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3.5 space-y-1.5 overflow-y-auto hide-scrollbar" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`group flex w-full items-center justify-between rounded-[16px] px-3.5 py-2.5 text-[14px] font-bold transition-all whitespace-nowrap ${
                  active
                    ? `${item.activeBg} ${item.activeText} ${item.activeLip} border-2 border-white/20 -translate-y-[1px]`
                    : 'text-[var(--text-secondary)] border-2 border-transparent hover:bg-[var(--bg-surface)] hover:border-[var(--border-hairline)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 transition-transform ${
                      active ? 'nav-pop' : 'group-hover:scale-110'
                    }`}
                    strokeWidth={active ? 2.4 : 2}
                  />
                  <span>{item.label}</span>
                </span>
                {active && (
                  <span
                    className="h-2 w-2 rounded-full bg-current opacity-65"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Notebook Footer Progress Sticker */}
        <div className="p-4">
          <div className="sticker-card p-4 space-y-3 bg-[var(--bg-surface)]">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[var(--text-secondary)]">
                <Flame className="h-4 w-4 text-[var(--mango)]" strokeWidth={2.2} />
                <span>Streak</span>
              </span>
              <span className="tabular-nums font-display text-[17px] font-extrabold text-[var(--mango)]">
                {streak}d
              </span>
            </div>

            <div className="flex items-center gap-1.5" aria-label={`Streak pips: ${streakPips} of 5`}>
              {Array.from({ length: 5 }, (_, idx) => (
                <span
                  key={idx}
                  className={`h-2 flex-1 rounded-full border transition-colors ${
                    idx < streakPips
                      ? 'border-[var(--mango-lip)] bg-[var(--mango)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)]'
                  }`}
                />
              ))}
            </div>

            <div className="pt-1 border-t border-dashed border-[var(--border-hairline)] space-y-1.5">
              <div className="flex items-center justify-between text-[11.5px] font-semibold">
                <span className="text-[var(--text-muted)]">Notebook</span>
                <span className="tabular-nums text-[var(--text-secondary)]">
                  {masteredTotal} / {totalWords}
                </span>
              </div>
              <div className="flex items-center gap-1">
                {Array.from({ length: 5 }, (_, idx) => (
                  <span
                    key={idx}
                    className={`h-1.5 flex-1 rounded-full transition-colors ${
                      idx < filledPips ? 'bg-[var(--mint)]' : 'bg-[var(--bg-elevated)]'
                    }`}
                  />
                ))}
                <span className="tabular-nums text-[10.5px] font-bold text-[var(--mint)] pl-1">
                  {masteredPct}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Top Header */}
        <header className="flex items-center justify-between border-b-2 border-[var(--border-hairline)] bg-[var(--bg-canvas-deep)]/90 px-4 py-3 backdrop-blur-md lg:hidden sticky top-0 z-30">
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="flex items-center gap-2.5"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-[11px] border-2 border-white/25 bg-[var(--mango)] text-[var(--mango-ink)] shadow-[0_3px_0_var(--mango-lip)] -rotate-3">
              <Sparkles className="h-4 w-4" strokeWidth={2.4} />
            </span>
            <span className="font-display text-[17px] font-extrabold tracking-[-0.025em] text-[var(--text-primary)]">
              Vocab Studio
            </span>
          </button>

          <span className="inline-flex items-center gap-1 rounded-full border-2 border-[var(--mango-border)] bg-[var(--mango-soft)] px-2.5 py-1 text-[12px] font-extrabold text-[var(--mango)] tabular-nums">
            <Flame className="h-3.5 w-3.5" strokeWidth={2.4} />
            {streak}d
          </span>
        </header>

        <main className="mx-auto w-full max-w-[1000px] flex-1 px-4 py-6 pb-28 sm:px-8 lg:px-11 lg:py-10 lg:pb-16">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-[var(--border-hairline)] bg-[var(--bg-canvas-deep)]/95 backdrop-blur-md lg:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <div className="mx-auto flex h-[64px] max-w-[600px] items-center justify-around gap-1 px-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[14px] py-1.5 transition-all ${
                  active
                    ? `${item.activeBg} ${item.activeText} shadow-[0_3px_0_rgba(10,8,14,0.4)] -translate-y-0.5`
                    : 'text-[var(--text-muted)]'
                }`}
              >
                <Icon
                  className={`h-[18px] w-[18px] ${active ? 'nav-pop' : ''}`}
                  strokeWidth={active ? 2.4 : 1.9}
                />
                <span className="text-[10px] font-extrabold leading-none truncate">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
