import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Layers,
  PenLine,
  Timer,
  Flame,
  Route,
  Dices,
} from 'lucide-react';
import {
  ARTICLES,
  BOOKS,
  CORE_WORDS,
  VOCAB_BOOK,
  computeRoadState,
  getBookName,
} from '../data';
import { todayKey } from '../lib/storage';
import { TabId } from '../types';

const DECK_THEME = [
  { color: 'var(--mango)', soft: 'var(--mango-soft)', border: 'var(--mango-border)', lip: 'var(--mango-lip)' },
  { color: 'var(--mint)', soft: 'var(--mint-soft)', border: 'var(--mint-border)', lip: 'var(--mint-lip)' },
  { color: 'var(--coral)', soft: 'var(--coral-soft)', border: 'var(--coral-border)', lip: 'var(--coral-lip)' },
  { color: 'var(--sky)', soft: 'var(--sky-soft)', border: 'var(--sky-border)', lip: 'var(--sky-lip)' },
];

interface HomeViewProps {
  userName: string;
  streak: number;
  streakHistory: string[];
  bdone: Set<string>;
  knownCore: Set<number>;
  bestSat: number;
  onContinueSet: (book: number, set: number) => void;
  onQuickQuiz: () => void;
  onOpenCoreVocab: () => void;
  onNavigate: (tab: TabId) => void;
}

export function HomeView({
  userName,
  streak,
  streakHistory,
  bdone,
  knownCore,
  bestSat,
  onContinueSet,
  onQuickQuiz,
  onOpenCoreVocab,
  onNavigate,
}: HomeViewProps) {
  const road = computeRoadState(bdone);
  const current = road.nodes[road.currentIndex];
  const currentDeck = getBookName(current.book);
  const currentBookTheme = DECK_THEME[current.book] || DECK_THEME[0];
  const overallPct = VOCAB_BOOK.length
    ? Math.round((bdone.size / VOCAB_BOOK.length) * 100)
    : 0;
  const currentSetPct = current.total
    ? Math.round((current.mastered / current.total) * 100)
    : 0;

  const historySet = new Set(streakHistory);
  const today = todayKey();
  const last14 = Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - 13 + i);
    const key = d.toLocaleDateString('en-CA');
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return { key, label, active: historySet.has(key), isToday: key === today };
  });

  const deckSummaries = BOOKS.map((book, idx) => {
    const words = VOCAB_BOOK.filter((w) => w.book === book.id);
    const mastered = words.filter((w) => bdone.has(w.word.toLowerCase())).length;
    const pct = words.length ? Math.round((mastered / words.length) * 100) : 0;
    return { ...book, total: words.length, mastered, pct, theme: DECK_THEME[idx % DECK_THEME.length] };
  });

  const setTotalInBook = road.nodes.filter((n) => n.book === current.book).length;
  const displayName = userName?.trim() || 'friend';

  return (
    <div className="quiet-enter space-y-8">
      {/* Warm Human Header */}
      <header className="space-y-1.5">
        <p className="text-[12px] font-extrabold uppercase tracking-[0.12em] text-[var(--mango)]">
          Sunday Study Desk
        </p>
        <h1 className="font-display text-[clamp(2.1rem,4.4vw,3rem)] font-extrabold leading-[1.08] text-[var(--text-primary)] [text-wrap:balance]">
          Hey {displayName}, ready to roll?
        </h1>
        <p className="text-[15px] text-[var(--text-secondary)]">
          Flip a few cards, spin a 60-second topic, or knock out your next set.
        </p>
      </header>

      {/* Above-the-fold Hero Sticker Card */}
      <section
        aria-label="Current study session"
        className="relative sticker-card p-6 sm:p-8 bg-[var(--bg-surface)] border-[var(--border-strong)]"
      >
        <span className="washi-tape" aria-hidden="true" />
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3.5 max-w-[540px]">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center rounded-full border-2 px-3 py-0.5 text-[12px] font-extrabold"
                style={{
                  backgroundColor: currentBookTheme.soft,
                  borderColor: currentBookTheme.border,
                  color: currentBookTheme.color,
                }}
              >
                {currentDeck}
              </span>
              <span className="tabular-nums text-[13px] font-bold text-[var(--text-secondary)]">
                Set {current.set} of {setTotalInBook}
              </span>
              <span className="text-[var(--text-muted)]" aria-hidden="true">·</span>
              <span className="tabular-nums text-[13px] font-bold text-[var(--mint)]">
                {current.mastered} / {current.total} mastered
              </span>
            </div>

            <h2 className="font-display text-[clamp(1.75rem,3.4vw,2.35rem)] font-extrabold leading-[1.1] text-[var(--text-primary)]">
              Pick up at Set {current.set}
            </h2>

            <p className="text-[14.5px] leading-relaxed text-[var(--text-secondary)]">
              Knock out the flashcards, skim the context passage, and keep the streak warm with a quick 60-second quiz sprint.
            </p>

            {/* Chunky Set Progress Bar + Pips */}
            <div className="pt-1 space-y-2 max-w-[380px]">
              <div className="h-3 w-full overflow-hidden rounded-full border-2 border-[var(--border-hairline)] bg-[var(--bg-canvas-deep)]">
                <div
                  className="h-full rounded-full bg-[var(--mint)] transition-all duration-300"
                  style={{ width: `${currentSetPct}%` }}
                />
              </div>
              <p className="tabular-nums text-[12px] font-bold text-[var(--text-muted)]">
                {currentSetPct}% done in this set · {road.completedCount} / {road.nodes.length} sets cleared overall
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center lg:shrink-0">
            <button
              type="button"
              onClick={() => onContinueSet(current.book, current.set)}
              className="btn-tactile btn-mango inline-flex h-[52px] items-center justify-center gap-2 px-6 text-[15px] whitespace-nowrap"
            >
              <span>Continue Set {current.set}</span>
              <ArrowRight className="h-4 w-4" strokeWidth={2.6} />
            </button>

            <button
              type="button"
              onClick={onQuickQuiz}
              className="btn-tactile btn-sky inline-flex h-[52px] items-center justify-center gap-2 px-5 text-[15px] whitespace-nowrap"
            >
              <Dices className="h-4 w-4" strokeWidth={2.4} />
              <span>60s Quiz</span>
            </button>
          </div>
        </div>
      </section>

      {/* Colorful 2x2 Sticker Module Grid */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2" aria-label="Study sections">
        <button
          type="button"
          onClick={() => onNavigate('vocabook')}
          className="sticker-card sticker-press group flex flex-col justify-between p-5 sm:p-6 text-left border-[var(--mango-border)] bg-[var(--bg-surface)]"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="flex h-11 w-11 items-center justify-center rounded-[15px] border-2 border-white/20 bg-[var(--mango)] text-[var(--mango-ink)] shadow-[0_4px_0_var(--mango-lip)] -rotate-2 transition-transform group-hover:rotate-0">
                <BookOpen className="h-5 w-5" strokeWidth={2.3} />
              </span>
              <span className="tabular-nums rounded-full border border-[var(--mango-border)] bg-[var(--mango-soft)] px-2.5 py-1 text-[11.5px] font-extrabold text-[var(--mango)]">
                {VOCAB_BOOK.length} words
              </span>
            </div>
            <div>
              <h3 className="font-display text-[23px] font-extrabold text-[var(--text-primary)]">
                Vocabook
              </h3>
              <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                Panda Core, Ivy Vault, Advanced Orbit &amp; Tashkent Real Exam with passages and drills.
              </p>
            </div>
          </div>
          <div className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-extrabold text-[var(--mango)]">
            <span>Open sticker decks</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" strokeWidth={2.6} />
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenCoreVocab}
          className="sticker-card sticker-press group flex flex-col justify-between p-5 sm:p-6 text-left border-[var(--sky-border)] bg-[var(--bg-surface)]"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="flex h-11 w-11 items-center justify-center rounded-[15px] border-2 border-white/20 bg-[var(--sky)] text-[var(--sky-ink)] shadow-[0_4px_0_var(--sky-lip)] rotate-2 transition-transform group-hover:rotate-0">
                <Layers className="h-5 w-5" strokeWidth={2.3} />
              </span>
              <span className="tabular-nums rounded-full border border-[var(--sky-border)] bg-[var(--sky-soft)] px-2.5 py-1 text-[11.5px] font-extrabold text-[var(--sky)]">
                {knownCore.size} / {CORE_WORDS.length}
              </span>
            </div>
            <div>
              <h3 className="font-display text-[23px] font-extrabold text-[var(--text-primary)]">
                Core Context
              </h3>
              <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                12 snappy sections with Russian hints, definitions, examples, and tap-to-hear audio.
              </p>
            </div>
          </div>
          <div className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-extrabold text-[var(--sky)]">
            <span>Flip flashcards</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" strokeWidth={2.6} />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('grammar')}
          className="sticker-card sticker-press group flex flex-col justify-between p-5 sm:p-6 text-left border-[var(--mint-border)] bg-[var(--bg-surface)]"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="flex h-11 w-11 items-center justify-center rounded-[15px] border-2 border-white/20 bg-[var(--mint)] text-[var(--mint-ink)] shadow-[0_4px_0_var(--mint-lip)] -rotate-1 transition-transform group-hover:rotate-0">
                <PenLine className="h-5 w-5" strokeWidth={2.3} />
              </span>
              <span className="tabular-nums rounded-full border border-[var(--mint-border)] bg-[var(--mint-soft)] px-2.5 py-1 text-[11.5px] font-extrabold text-[var(--mint)]">
                6 sections
              </span>
            </div>
            <div>
              <h3 className="font-display text-[23px] font-extrabold text-[var(--text-primary)]">
                Grammar Drills
              </h3>
              <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                Idioms, tricky pairs, tone, transitions, and Tashkent real exam favorites across 3 tiers.
              </p>
            </div>
          </div>
          <div className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-extrabold text-[var(--mint)]">
            <span>Practice rules</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" strokeWidth={2.6} />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('games')}
          className="sticker-card sticker-press group flex flex-col justify-between p-5 sm:p-6 text-left border-[var(--coral-border)] bg-[var(--bg-surface)]"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="flex h-11 w-11 items-center justify-center rounded-[15px] border-2 border-white/20 bg-[var(--coral)] text-[var(--coral-ink)] shadow-[0_4px_0_var(--coral-lip)] rotate-2 transition-transform group-hover:rotate-0">
                <Timer className="h-5 w-5" strokeWidth={2.3} />
              </span>
              <span className="tabular-nums rounded-full border border-[var(--coral-border)] bg-[var(--coral-soft)] px-2.5 py-1 text-[11.5px] font-extrabold text-[var(--coral)]">
                Best {bestSat} · {ARTICLES.length} reads
              </span>
            </div>
            <div>
              <h3 className="font-display text-[23px] font-extrabold text-[var(--text-primary)]">
                Games &amp; Library
              </h3>
              <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                60-second General &amp; SAT sprints with the topic reel spinner, plus {ARTICLES.length} articles.
              </p>
            </div>
          </div>
          <div className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-extrabold text-[var(--coral)]">
            <span>Enter the arcade</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" strokeWidth={2.6} />
          </div>
        </button>
      </section>

      {/* Deck Scoreboard + 14-Day Stamp Grid */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="sticker-card p-6 lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b-2 border-dashed border-[var(--border-hairline)]">
            <h3 className="font-display text-[20px] font-extrabold text-[var(--text-primary)]">
              Deck scoreboard
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('roadmap')}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sky-border)] bg-[var(--sky-soft)] px-3 py-1 text-[12px] font-extrabold text-[var(--sky)] hover:brightness-110 transition-all"
            >
              <Route className="h-3.5 w-3.5" strokeWidth={2.2} />
              <span>Roadmap</span>
            </button>
          </div>

          <div className="space-y-4">
            {deckSummaries.map((d) => (
              <div key={d.id} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-3 w-3 shrink-0 rounded-[4px]"
                      style={{ backgroundColor: d.theme.color }}
                      aria-hidden="true"
                    />
                    <span className="text-[14.5px] font-bold text-[var(--text-primary)] truncate">
                      {d.name}
                    </span>
                  </span>
                  <span className="tabular-nums text-[12.5px] font-bold text-[var(--text-secondary)] shrink-0">
                    {d.mastered} / {d.total} · <span style={{ color: d.theme.color }}>{d.pct}%</span>
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-canvas-deep)] border border-[var(--border-hairline)]">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${d.pct}%`, backgroundColor: d.theme.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="sticker-card p-6 lg:col-span-5 flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-display text-[20px] font-extrabold text-[var(--text-primary)]">
                Streak stamps
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-[11px] bg-[var(--mango-soft)] border border-[var(--mango-border)] text-[var(--mango)]">
                <Flame className="h-4 w-4" strokeWidth={2.4} />
              </span>
            </div>
            <div className="flex items-baseline gap-2 pt-1">
              <span className="font-display tabular-nums text-[44px] font-extrabold leading-none text-[var(--mango)]">
                {streak}
              </span>
              <span className="text-[14.5px] font-bold text-[var(--text-secondary)]">
                {streak === 1 ? 'day running' : 'days running'}
              </span>
            </div>
            <p className="text-[13px] text-[var(--text-muted)]">
              Flip 5 flashcards a day to stamp another square.
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="grid grid-cols-7 gap-2">
              {last14.map((day) => (
                <div
                  key={day.key}
                  title={day.label}
                  className={`aspect-square rounded-[9px] border-2 transition-transform hover:scale-105 ${
                    day.active
                      ? 'border-[var(--mint-lip)] bg-[var(--mint)] shadow-[0_2px_0_var(--mint-lip)]'
                      : day.isToday
                      ? 'border-[var(--mango)] bg-[var(--mango-soft)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)]'
                  }`}
                />
              ))}
            </div>
            <div className="flex items-center justify-between text-[11.5px] font-bold text-[var(--text-muted)] tabular-nums">
              <span>2 weeks ago</span>
              <span className="text-[var(--mint)]">{overallPct}% total</span>
              <span>Today</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
