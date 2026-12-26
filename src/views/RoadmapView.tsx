import React from 'react';
import { ArrowRight, Check, MapPin, Flag } from 'lucide-react';
import {
  BOOKS,
  ROAD_REGIONS,
  computeRoadState,
  getBookName,
} from '../data';

const TRACK_COLORS = [
  { color: 'var(--mango)', soft: 'var(--mango-soft)', border: 'var(--mango-border)', lip: 'var(--mango-lip)', ink: 'var(--mango-ink)' },
  { color: 'var(--mint)', soft: 'var(--mint-soft)', border: 'var(--mint-border)', lip: 'var(--mint-lip)', ink: 'var(--mint-ink)' },
  { color: 'var(--coral)', soft: 'var(--coral-soft)', border: 'var(--coral-border)', lip: 'var(--coral-lip)', ink: 'var(--coral-ink)' },
  { color: 'var(--sky)', soft: 'var(--sky-soft)', border: 'var(--sky-border)', lip: 'var(--sky-lip)', ink: 'var(--sky-ink)' },
];

interface RoadmapViewProps {
  bdone: Set<string>;
  onOpenSet: (book: number, set: number) => void;
}

export function RoadmapView({ bdone, onOpenSet }: RoadmapViewProps) {
  const road = computeRoadState(bdone);
  const current = road.nodes[road.currentIndex];
  const pctTotal = road.nodes.length
    ? Math.round((road.completedCount / road.nodes.length) * 100)
    : 0;

  const sections = BOOKS.map((book, idx) => {
    const nodes = road.nodes.filter((n) => n.book === book.id);
    const doneInBook = nodes.filter((n) => n.ratio >= 0.8).length;
    const regions = Array.from(new Set(nodes.map((n) => n.regionIndex))).map(
      (rIdx) => ROAD_REGIONS[rIdx]
    );
    return { book, nodes, doneInBook, regions, theme: TRACK_COLORS[idx % TRACK_COLORS.length] };
  });

  return (
    <div className="quiet-enter space-y-8 pb-24">
      {/* Header */}
      <header className="space-y-4">
        <div className="space-y-1.5">
          <p className="text-[12px] font-extrabold uppercase tracking-[0.12em] text-[var(--sky)]">
            World Tour
          </p>
          <h1 className="font-display text-[clamp(2.1rem,4.2vw,2.8rem)] font-extrabold leading-[1.1] text-[var(--text-primary)]">
            Roadmap
          </h1>
          <p className="text-[15px] text-[var(--text-secondary)]">
            <span className="tabular-nums font-bold text-[var(--text-primary)]">{road.completedCount}</span> of{' '}
            <span className="tabular-nums font-bold text-[var(--text-primary)]">{road.nodes.length}</span> stops stamped across four decks. Hit 80% mastery to stamp a set complete.
          </p>
        </div>

        <div className="sticker-card p-4 max-w-[460px] space-y-2">
          <div className="flex items-center justify-between text-[12px] font-extrabold">
            <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
              <Flag className="h-3.5 w-3.5 text-[var(--mango)]" strokeWidth={2.4} />
              Journey progress
            </span>
            <span className="tabular-nums text-[var(--mint)]">{pctTotal}%</span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full border-2 border-[var(--border-hairline)] bg-[var(--bg-canvas-deep)]">
            <div
              className="h-full rounded-full bg-[var(--mint)] transition-all duration-300"
              style={{ width: `${pctTotal}%` }}
            />
          </div>
        </div>
      </header>

      {/* Deck Tracks — Clean Grid, Zero Background Watermarks */}
      <div className="space-y-10">
        {sections.map(({ book, nodes, doneInBook, regions, theme }) => (
          <section key={book.id} className="space-y-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b-2 border-dashed border-[var(--border-hairline)] pb-3">
              <div className="flex items-center gap-3">
                <span
                  className="h-4 w-4 rounded-[6px] shrink-0"
                  style={{ backgroundColor: theme.color }}
                  aria-hidden="true"
                />
                <div>
                  <h2 className="font-display text-[25px] font-extrabold text-[var(--text-primary)] leading-tight">
                    {book.name}
                  </h2>
                  <p className="text-[13px] font-medium text-[var(--text-muted)]">{book.subtitle}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 text-[12.5px] font-bold">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-[var(--text-secondary)]">
                  <MapPin className="h-3.5 w-3.5" style={{ color: theme.color }} strokeWidth={2.2} />
                  <span>{regions.map((r) => r.name).join(' · ')}</span>
                </span>
                <span
                  className="tabular-nums rounded-full border px-2.5 py-1 font-extrabold"
                  style={{
                    backgroundColor: theme.soft,
                    borderColor: theme.border,
                    color: theme.color,
                  }}
                >
                  {doneInBook} / {nodes.length}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 md:grid-cols-5">
              {nodes.map((node) => {
                const isDone = node.ratio >= 0.8;
                const isCurrent = node.globalIndex === road.currentIndex && !isDone;
                const pct = Math.round(node.ratio * 100);
                const region = ROAD_REGIONS[node.regionIndex];

                return (
                  <button
                    key={node.key}
                    type="button"
                    onClick={() => onOpenSet(node.book, node.set)}
                    className={`sticker-press group flex flex-col justify-between rounded-[20px] border-2 p-4 text-left shadow-[0_5px_0_rgba(10,8,14,0.45)] ${
                      isCurrent
                        ? 'border-[var(--mango)] bg-[var(--mango-soft)] ring-2 ring-[var(--mango)]/30'
                        : isDone
                        ? 'border-[var(--mint-border)] bg-[var(--mint-soft)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-[11px] border-2 text-[12px] font-extrabold tabular-nums ${
                          isDone
                            ? 'border-[var(--mint-lip)] bg-[var(--mint)] text-[var(--mint-ink)]'
                            : isCurrent
                            ? 'border-[var(--mango-lip)] bg-[var(--mango)] text-[var(--mango-ink)]'
                            : 'border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {isDone ? <Check className="h-4 w-4" strokeWidth={2.8} /> : node.globalIndex + 1}
                      </span>
                      <span className="rounded-[7px] bg-[var(--bg-canvas-deep)] px-1.5 py-0.5 text-[10.5px] font-extrabold tracking-[0.06em] text-[var(--text-muted)]">
                        {region.code}
                      </span>
                    </div>

                    <div className="mt-4 space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-display text-[19px] font-extrabold text-[var(--text-primary)]">
                          Set {node.set}
                        </span>
                        <span
                          className="tabular-nums text-[12px] font-extrabold"
                          style={{ color: isDone ? 'var(--mint)' : isCurrent ? 'var(--mango)' : 'var(--text-muted)' }}
                        >
                          {pct}%
                        </span>
                      </div>
                      <p className="tabular-nums text-[11.5px] font-semibold text-[var(--text-muted)]">
                        {node.mastered} / {node.total} words
                      </p>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-canvas-deep)]">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: isDone ? 'var(--mint)' : isCurrent ? 'var(--mango)' : theme.color,
                          }}
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {/* Container-Aligned Bottom Action Dock */}
      <div className="sticky bottom-[76px] z-20 lg:bottom-5">
        <div className="sticker-card flex flex-col gap-3 border-[var(--mango-border)] bg-[var(--bg-elevated)]/95 px-5 py-4 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-1">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-[var(--mango)]">
              Up next
            </p>
            <p className="truncate text-[15px] font-bold text-[var(--text-primary)]">
              <span className="font-display text-[20px] font-extrabold mr-1.5">Set {current.set}</span>
              <span className="text-[var(--text-muted)]">·</span>{' '}
              <span className="text-[var(--text-secondary)]">{getBookName(current.book)}</span>
            </p>
            <div className="flex items-center gap-1 pt-0.5">
              {Array.from({ length: 5 }, (_, idx) => {
                const filled = idx < Math.round(current.ratio * 5);
                return (
                  <span
                    key={idx}
                    className={`h-1.5 w-6 rounded-full ${filled ? 'bg-[var(--mint)]' : 'bg-[var(--bg-canvas-deep)]'}`}
                  />
                );
              })}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenSet(current.book, current.set)}
            className="btn-tactile btn-mango inline-flex h-[46px] items-center justify-center gap-2 px-5 text-[14.5px] whitespace-nowrap shrink-0"
          >
            <span>Continue Set {current.set}</span>
            <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
          </button>
        </div>
      </div>
    </div>
  );
}
