import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookMarked,
  Check,
  Dices,
  Search,
  Timer,
  Trophy,
  X,
} from 'lucide-react';
import { SlotOption, SlotSpinner } from '../components/SlotSpinner';
import {
  ARTICLES,
  ARTICLE_TYPES,
  buildGeneralItems,
  buildSatItems,
} from '../data';
import { stripEmojis } from '../lib/utils';
import { GeneralWord, RawArticle } from '../types';

interface GamesViewProps {
  bestGeneral: number;
  bestSat: number;
  extraGeneral: GeneralWord[];
  arRead: Set<number>;
  onToggleArticleRead: (id: number) => void;
  onStartQuiz: (kind: 'g' | 's') => void;
}

export function GamesView({
  bestGeneral,
  bestSat,
  extraGeneral,
  arRead,
  onToggleArticleRead,
  onStartQuiz,
}: GamesViewProps) {
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<number>(-1);
  const [tagFilter, setTagFilter] = useState<string>('');
  const [showSpinner, setShowSpinner] = useState(false);
  const [pickedArticle, setPickedArticle] = useState<RawArticle | null>(null);
  const [visibleCount, setVisibleCount] = useState(30);

  const generalCount = useMemo(() => buildGeneralItems(extraGeneral).length, [extraGeneral]);
  const satCount = useMemo(() => buildSatItems(false).length, []);

  const topTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const art of ARTICLES) {
      for (const tag of art[3]) {
        const clean = tag.trim();
        if (!clean) continue;
        counts.set(clean, (counts.get(clean) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7)
      .map(([tag]) => tag);
  }, []);

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ARTICLES.filter((art) => {
      if (typeFilter !== -1 && art[1] !== typeFilter) return false;
      if (tagFilter && !art[3].includes(tagFilter)) return false;
      if (q) {
        const title = art[2].toLowerCase();
        const teaser = art[4].toLowerCase();
        const tags = art[3].join(' ').toLowerCase();
        if (!title.includes(q) && !teaser.includes(q) && !tags.includes(q)) return false;
      }
      return true;
    });
  }, [searchQuery, typeFilter, tagFilter]);

  const spinPool = useMemo(() => {
    const unread = filteredArticles.filter((a) => !arRead.has(a[0]));
    return unread.length > 0 ? unread : filteredArticles;
  }, [filteredArticles, arRead]);

  const articleSlotOptions = useMemo<SlotOption[]>(
    () =>
      spinPool.slice(0, 40).map((art) => ({
        id: String(art[0]),
        label: stripEmojis(art[2]) || `Article #${art[0]}`,
        meta: ARTICLE_TYPES[art[1]] ?? 'Post',
      })),
    [spinPool],
  );

  return (
    <div className="quiet-enter space-y-8">
      <header className="space-y-1.5">
        <p className="text-[12px] font-extrabold uppercase tracking-[0.12em] text-[var(--coral)]">
          Sunday Arcade
        </p>
        <h1 className="font-display text-[clamp(2.1rem,4.2vw,2.8rem)] font-extrabold leading-[1.08] text-[var(--text-primary)]">
          Games &amp; Library
        </h1>
        <p className="max-w-[560px] text-[15px] text-[var(--text-secondary)]">
          Pull the topic reel for a 60-second sprint or spin up a fresh read from all {ARTICLES.length} @articles365 posts.
        </p>
      </header>

      {/* 3-Card Arcade Hub */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <button
          type="button"
          onClick={() => onStartQuiz('g')}
          className="sticker-card sticker-press group flex flex-col justify-between p-6 text-left border-[var(--mango-border)] bg-[var(--bg-surface)]"
        >
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="flex h-12 w-12 items-center justify-center rounded-[16px] border-2 border-white/25 bg-[var(--mango)] text-[var(--mango-ink)] shadow-[0_4px_0_var(--mango-lip)] -rotate-2 transition-transform group-hover:rotate-0">
                <Dices className="h-6 w-6" strokeWidth={2.4} />
              </span>
              <span className="tabular-nums inline-flex items-center gap-1 rounded-full border border-[var(--mango-border)] bg-[var(--mango-soft)] px-2.5 py-1 text-[11.5px] font-extrabold text-[var(--mango)]">
                <Trophy className="h-3 w-3" strokeWidth={2.4} />
                {bestGeneral}
              </span>
            </div>
            <div>
              <h2 className="font-display text-[25px] font-extrabold text-[var(--text-primary)]">
                General English
              </h2>
              <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                Spin the reel and race a 60-second sprint on everyday Russian-to-English prompts.
              </p>
            </div>
          </div>
          <div className="mt-6 pt-3.5 border-t-2 border-dashed border-[var(--border-hairline)] flex items-center justify-between text-[13px] font-extrabold">
            <span className="tabular-nums text-[var(--text-muted)]">{generalCount} words</span>
            <span className="text-[var(--mango)]">Spin &amp; play</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onStartQuiz('s')}
          className="sticker-card sticker-press group flex flex-col justify-between p-6 text-left border-[var(--mint-border)] bg-[var(--bg-surface)]"
        >
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="flex h-12 w-12 items-center justify-center rounded-[16px] border-2 border-white/25 bg-[var(--mint)] text-[var(--mint-ink)] shadow-[0_4px_0_var(--mint-lip)] rotate-2 transition-transform group-hover:rotate-0">
                <Timer className="h-6 w-6" strokeWidth={2.4} />
              </span>
              <span className="tabular-nums inline-flex items-center gap-1 rounded-full border border-[var(--mint-border)] bg-[var(--mint-soft)] px-2.5 py-1 text-[11.5px] font-extrabold text-[var(--mint)]">
                <Trophy className="h-3 w-3" strokeWidth={2.4} />
                {bestSat}
              </span>
            </div>
            <div>
              <h2 className="font-display text-[25px] font-extrabold text-[var(--text-primary)]">
                SAT Vocab
              </h2>
              <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                Fast 60-second recall pulling sharp definitions straight from all four Vocabook decks.
              </p>
            </div>
          </div>
          <div className="mt-6 pt-3.5 border-t-2 border-dashed border-[var(--border-hairline)] flex items-center justify-between text-[13px] font-extrabold">
            <span className="tabular-nums text-[var(--text-muted)]">{satCount} words</span>
            <span className="text-[var(--mint)]">Spin &amp; play</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setLibraryOpen((o) => !o)}
          className="sticker-card sticker-press group flex flex-col justify-between p-6 text-left transition-all"
          style={{
            borderColor: libraryOpen ? 'var(--sky)' : 'var(--sky-border)',
            backgroundColor: libraryOpen ? 'var(--sky-soft)' : 'var(--bg-surface)',
          }}
        >
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="flex h-12 w-12 items-center justify-center rounded-[16px] border-2 border-white/25 bg-[var(--sky)] text-[var(--sky-ink)] shadow-[0_4px_0_var(--sky-lip)] -rotate-1 transition-transform group-hover:rotate-0">
                <BookMarked className="h-6 w-6" strokeWidth={2.4} />
              </span>
              <span className="tabular-nums rounded-full border border-[var(--sky-border)] bg-[var(--sky-soft)] px-2.5 py-1 text-[11.5px] font-extrabold text-[var(--sky)]">
                {arRead.size} read
              </span>
            </div>
            <div>
              <h2 className="font-display text-[25px] font-extrabold text-[var(--text-primary)]">
                Article Archive
              </h2>
              <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                Browse {ARTICLES.length} @articles365 posts or let the reel pick tonight&apos;s read.
              </p>
            </div>
          </div>
          <div className="mt-6 pt-3.5 border-t-2 border-dashed border-[var(--border-hairline)] flex items-center justify-between text-[13px] font-extrabold">
            <span className="tabular-nums text-[var(--text-muted)]">{ARTICLES.length} posts</span>
            <span className="text-[var(--sky)]">
              {libraryOpen ? 'Hide archive' : 'Open archive'}
            </span>
          </div>
        </button>
      </section>

      {/* Expandable Article Archive */}
      {libraryOpen && (
        <section className="sticker-card space-y-5 p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-[440px]">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" strokeWidth={2.2} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setVisibleCount(30);
                }}
                placeholder="Search titles, tags, or excerpts..."
                className="h-[44px] w-full rounded-[15px] border-2 border-[var(--border-hairline)] bg-[var(--bg-canvas-deep)] pl-10 pr-9 text-[14px] font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--sky)] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setShowSpinner((s) => !s);
                if (!showSpinner) setPickedArticle(null);
              }}
              className="btn-tactile btn-mango inline-flex h-[44px] items-center justify-center gap-2 px-5 text-[13.5px] whitespace-nowrap"
            >
              <Dices className="h-4 w-4" strokeWidth={2.4} />
              <span>{showSpinner ? 'Hide spinner' : 'Random pick reel'}</span>
            </button>
          </div>

          {/* Compact Article SlotSpinner */}
          {showSpinner && articleSlotOptions.length > 0 && (
            <SlotSpinner
              compact
              autoSpin
              options={articleSlotOptions}
              titleSpinning="Digging through the stack..."
              titleLanded="Tonight's read"
              actionLabel="Spotlight article"
              onLand={(picked) => {
                const match = spinPool.find((a) => String(a[0]) === picked.id) ?? null;
                setPickedArticle(match);
              }}
              onStart={(picked) => {
                const match = spinPool.find((a) => String(a[0]) === picked.id) ?? null;
                setPickedArticle(match);
                setShowSpinner(false);
              }}
            />
          )}

          {/* Type & Tag Filter Chips */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setTypeFilter(-1)}
                className={`btn-tactile rounded-full border-2 px-3.5 py-1.5 text-[12.5px] font-extrabold ${
                  typeFilter === -1
                    ? 'btn-sky'
                    : 'btn-surface text-[var(--text-secondary)]'
                }`}
              >
                All formats
              </button>
              {ARTICLE_TYPES.map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setTypeFilter(idx)}
                  className={`btn-tactile rounded-full border-2 px-3.5 py-1.5 text-[12.5px] font-extrabold ${
                    typeFilter === idx
                      ? 'btn-sky'
                      : 'btn-surface text-[var(--text-secondary)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {topTags.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {topTags.map((tag) => {
                  const active = tagFilter === tag;
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setTagFilter(active ? '' : tag)}
                      className={`rounded-full border-2 px-3 py-1 text-[12px] font-bold transition-colors ${
                        active
                          ? 'border-[var(--mango)] bg-[var(--mango-soft)] text-[var(--mango)]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {stripEmojis(tag)}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Spotlight Pick Card */}
          {pickedArticle && (
            <div className="rounded-[20px] border-2 border-[var(--mango)] bg-[var(--mango-soft)] p-5 space-y-2.5 jackpot-pop">
              <div className="flex items-center justify-between gap-2 text-[12px] font-extrabold text-[var(--mango)]">
                <span>Spotlight pick · {ARTICLE_TYPES[pickedArticle[1]] ?? 'Post'}</span>
                <button
                  type="button"
                  onClick={() => setPickedArticle(null)}
                  className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Dismiss
                </button>
              </div>
              <h3 className="font-display text-[23px] font-extrabold leading-snug text-[var(--text-primary)]">
                {stripEmojis(pickedArticle[2])}
              </h3>
              {pickedArticle[4] && (
                <p className="text-[14px] leading-relaxed text-[var(--text-secondary)]">
                  {stripEmojis(pickedArticle[4])}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={`https://t.me/articles365/${pickedArticle[0]}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-tactile btn-mango inline-flex h-[40px] items-center gap-1.5 px-4 text-[13.5px]"
                >
                  <span>Open article</span>
                  <ArrowUpRight className="h-4 w-4" strokeWidth={2.4} />
                </a>
                <button
                  type="button"
                  onClick={() => onToggleArticleRead(pickedArticle[0])}
                  className={`btn-tactile inline-flex h-[40px] items-center gap-1.5 px-4 text-[13.5px] ${
                    arRead.has(pickedArticle[0]) ? 'btn-mint' : 'btn-surface'
                  }`}
                >
                  <Check className="h-4 w-4" strokeWidth={2.4} />
                  <span>{arRead.has(pickedArticle[0]) ? 'Marked read' : 'Mark as read'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Results Count */}
          <div className="flex items-center justify-between border-b-2 border-dashed border-[var(--border-hairline)] pb-2 text-[12.5px] font-bold text-[var(--text-muted)] tabular-nums">
            <span>
              Showing {Math.min(visibleCount, filteredArticles.length)} of {filteredArticles.length}
            </span>
            <span className="text-[var(--mint)]">{arRead.size} read total</span>
          </div>

          {/* Article Ledger */}
          <div className="divide-y divide-[var(--border-hairline)]">
            {filteredArticles.slice(0, visibleCount).map((art) => {
              const [id, typeIdx, title, tags, teaser] = art;
              const isRead = arRead.has(id);
              return (
                <div
                  key={id}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11.5px] font-bold text-[var(--text-muted)]">
                      <span className="rounded-full bg-[var(--bg-elevated)] px-2 py-0.5 text-[var(--sky)]">
                        {ARTICLE_TYPES[typeIdx] ?? 'Post'}
                      </span>
                      {tags.length > 0 && (
                        <span>{tags.slice(0, 3).map(stripEmojis).filter(Boolean).join(' · ')}</span>
                      )}
                      {isRead && (
                        <span className="rounded-full bg-[var(--mint-soft)] px-2 py-0.5 text-[var(--mint)]">
                          Read
                        </span>
                      )}
                    </div>
                    <h3 className="font-display text-[20px] font-extrabold leading-snug text-[var(--text-primary)]">
                      {stripEmojis(title)}
                    </h3>
                    {teaser && (
                      <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)] line-clamp-2">
                        {stripEmojis(teaser)}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0 sm:pt-1">
                    <button
                      type="button"
                      onClick={() => onToggleArticleRead(id)}
                      className={`btn-tactile inline-flex h-9 items-center gap-1 rounded-[12px] px-3 text-[12px] ${
                        isRead ? 'btn-mint' : 'btn-surface'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
                      <span>{isRead ? 'Read' : 'Mark'}</span>
                    </button>
                    <a
                      href={`https://t.me/articles365/${id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-tactile btn-surface inline-flex h-9 items-center gap-1 rounded-[12px] px-3 text-[12px]"
                    >
                      <span>Open</span>
                      <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2.2} />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredArticles.length === 0 && (
            <p className="py-8 text-center text-[14px] font-bold text-[var(--text-muted)]">
              Nothing matches that filter — try loosening your search.
            </p>
          )}

          {visibleCount < filteredArticles.length && (
            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + 30)}
                className="btn-tactile btn-surface h-[44px] px-6 text-[13.5px]"
              >
                Load more ({filteredArticles.length - visibleCount} left)
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
