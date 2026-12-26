import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Layers,
  Search,
  Shuffle,
  Timer,
  Volume2,
  X,
} from 'lucide-react';
import {
  ALL_BOOK_INDICES,
  BOOKS,
  BOOK_QUIZZES,
  PASSAGES,
  VOCAB_BOOK,
  dedupeBookIndices,
  getBookName,
  getBookSets,
  getChunkedGroups,
  getSetIndices,
  getTopicGroups,
} from '../data';
import { formatQuestion, parseMarkedText, speakWord } from '../lib/utils';
import { FlashcardLaunch, ReaderLaunch } from '../types';

const DECK_THEME = [
  { color: 'var(--mango)', soft: 'var(--mango-soft)', border: 'var(--mango-border)', lip: 'var(--mango-lip)', ink: 'var(--mango-ink)' },
  { color: 'var(--mint)', soft: 'var(--mint-soft)', border: 'var(--mint-border)', lip: 'var(--mint-lip)', ink: 'var(--mint-ink)' },
  { color: 'var(--coral)', soft: 'var(--coral-soft)', border: 'var(--coral-border)', lip: 'var(--coral-lip)', ink: 'var(--coral-ink)' },
  { color: 'var(--sky)', soft: 'var(--sky-soft)', border: 'var(--sky-border)', lip: 'var(--sky-lip)', ink: 'var(--sky-ink)' },
];

interface VocabookViewProps {
  bdone: Set<string>;
  bru: Record<string, string>;
  activeSetKey: string | null;
  onSelectSetKey: (key: string | null) => void;
  onToggleMastered: (wordLower: string) => void;
  onRemoveRussian: (book: number, set: number) => void;
  onLaunchFlashcards: (launch: FlashcardLaunch) => void;
  onLaunchReader: (launch: ReaderLaunch) => void;
  onLaunchQuiz: (setKeys?: string[], title?: string, returnSetKey?: string) => void;
  onOpenCoreVocab: () => void;
  onToast: (msg: string) => void;
}

export function VocabookView({
  bdone,
  bru,
  activeSetKey,
  onSelectSetKey,
  onToggleMastered,
  onRemoveRussian,
  onLaunchFlashcards,
  onLaunchReader,
  onLaunchQuiz,
  onOpenCoreVocab,
  onToast,
}: VocabookViewProps) {
  const [activeBook, setActiveBook] = useState<number>(0);
  const [partIndex, setPartIndex] = useState<number>(0);
  const [selectedSets, setSelectedSets] = useState<Set<string>>(new Set());
  const [browseMode, setBrowseMode] = useState<'sets' | 'topics'>('sets');
  const [topicLevel, setTopicLevel] = useState<0 | 1 | 2>(1);
  const [selectedGroups, setSelectedGroups] = useState<Set<number>>(new Set());
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showPassageInline, setShowPassageInline] = useState<boolean>(false);

  const deckStats = useMemo(
    () =>
      BOOKS.map((b, idx) => {
        const entries = VOCAB_BOOK.filter((r) => r.book === b.id);
        const mastered = entries.filter((r) => bdone.has(r.word.toLowerCase())).length;
        return {
          ...b,
          total: entries.length,
          mastered,
          pct: entries.length ? Math.round((mastered / entries.length) * 100) : 0,
          theme: DECK_THEME[idx % DECK_THEME.length],
        };
      }),
    [bdone]
  );

  const currentBookSets = useMemo(() => getBookSets(activeBook), [activeBook]);
  const groupCount = Math.min(5, currentBookSets.length);
  const lo = Math.floor((partIndex * currentBookSets.length) / groupCount);
  const hi = Math.floor(((partIndex + 1) * currentBookSets.length) / groupCount);
  const visibleSets = currentBookSets.slice(lo, hi);

  const topicGroups = useMemo(() => {
    if (topicLevel === 0) {
      return BOOKS.map((b) => ({
        id: `book-${b.id}`,
        name: b.name,
        subtitle: b.subtitle,
        indices: ALL_BOOK_INDICES.filter((i) => VOCAB_BOOK[i].book === b.id),
      }));
    }
    if (topicLevel === 1) return getTopicGroups();
    return getChunkedGroups();
  }, [topicLevel]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;
    const tokens = q.split(/\s+/).filter((t) => t.length >= 2);
    if (!tokens.length) return null;
    const scored = VOCAB_BOOK.map((entry, idx) => {
      const w = entry.word.toLowerCase();
      const d = entry.def.toLowerCase();
      const e = entry.example.toLowerCase();
      const a = (entry.antonym || '').toLowerCase();
      let score = 0;
      for (const tk of tokens) {
        if (w.includes(tk)) score += 4;
        if (d.includes(tk)) score += 3;
        if (a.includes(tk)) score += 1;
        if (e.includes(tk)) score += 1;
      }
      return { idx, score };
    })
      .filter((x) => x.score >= 3)
      .sort((a, b) => b.score - a.score)
      .slice(0, 40)
      .map((x) => x.idx);
    return dedupeBookIndices(scored);
  }, [searchQuery]);

  const toggleSetPick = (key: string) => {
    setSelectedSets((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleGroupPick = (idx: number) => {
    setSelectedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  // ---------------- SET DETAIL VIEW ----------------
  if (activeSetKey) {
    const [b, s] = activeSetKey.split(':').map(Number);
    const theme = DECK_THEME[b % DECK_THEME.length];
    const indices = getSetIndices(b, s);
    const masteredCount = indices.filter((i) => bdone.has(VOCAB_BOOK[i].word.toLowerCase())).length;
    const hasRussian = indices.some((i) => Boolean(bru[VOCAB_BOOK[i].word.toLowerCase()]));
    const passageText = PASSAGES[activeSetKey] || '';
    const quizRaw = BOOK_QUIZZES[activeSetKey] || [];
    const pct = indices.length ? Math.round((masteredCount / indices.length) * 100) : 0;

    return (
      <div className="quiet-enter space-y-6">
        <button
          type="button"
          onClick={() => {
            setShowPassageInline(false);
            onSelectSetKey(null);
          }}
          className="btn-tactile btn-surface inline-flex h-10 items-center gap-1.5 px-3.5 text-[13.5px]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2.4} />
          <span>{getBookName(b)}</span>
        </button>

        <header className="sticker-card p-6 sm:p-7 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span
                className="inline-flex rounded-full border px-2.5 py-0.5 text-[11.5px] font-extrabold mb-2"
                style={{ backgroundColor: theme.soft, borderColor: theme.border, color: theme.color }}
              >
                {getBookName(b)}
              </span>
              <h1 className="font-display text-[36px] font-extrabold leading-none text-[var(--text-primary)]">
                Set {s}
              </h1>
            </div>
            <div className="tabular-nums text-[14px] font-extrabold text-[var(--mint)]">
              {masteredCount} / {indices.length} mastered ({pct}%)
            </div>
          </div>

          <div className="h-3 w-full max-w-[380px] overflow-hidden rounded-full border-2 border-[var(--border-hairline)] bg-[var(--bg-canvas-deep)]">
            <div
              className="h-full rounded-full bg-[var(--mint)] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() =>
                onLaunchFlashcards({
                  title: `${getBookName(b)} · Set ${s}`,
                  indices,
                  returnTo: 'set',
                  returnSetKey: activeSetKey,
                })
              }
              className="btn-tactile btn-mango inline-flex h-[44px] items-center gap-2 px-5 text-[14px] whitespace-nowrap"
            >
              <Layers className="h-4 w-4" strokeWidth={2.4} />
              <span>Flashcards</span>
            </button>

            <button
              type="button"
              disabled={!quizRaw.length}
              onClick={() => {
                if (!quizRaw.length) {
                  onToast('No saved quiz for this set yet.');
                  return;
                }
                onLaunchReader({
                  title: `${getBookName(b)} · Set ${s}`,
                  passageText,
                  questions: quizRaw.map((item) =>
                    formatQuestion([
                      item[0],
                      item[1],
                      item[2],
                      `Correct answer: ${'ABCD'[item[2]]}. ${item[1][item[2]]}`,
                      true,
                    ])
                  ),
                  sourceLabel: 'Reading + Quiz',
                  returnTo: 'set',
                });
              }}
              className="btn-tactile btn-surface inline-flex h-[44px] items-center gap-2 px-4 text-[14px] disabled:opacity-40 whitespace-nowrap"
            >
              <BookOpen className="h-4 w-4 text-[var(--sky)]" strokeWidth={2.3} />
              <span>Reading + Quiz{quizRaw.length ? ` (${quizRaw.length})` : ''}</span>
            </button>

            <button
              type="button"
              onClick={() => onLaunchQuiz([activeSetKey], `${getBookName(b)} · Set ${s}`, activeSetKey)}
              className="btn-tactile btn-sky inline-flex h-[44px] items-center gap-2 px-4 text-[14px] whitespace-nowrap"
            >
              <Timer className="h-4 w-4" strokeWidth={2.4} />
              <span>60s Quiz</span>
            </button>

            {passageText && (
              <button
                type="button"
                onClick={() => setShowPassageInline((prev) => !prev)}
                className="btn-tactile btn-surface inline-flex h-[44px] items-center px-4 text-[13.5px] whitespace-nowrap"
              >
                <span>{showPassageInline ? 'Hide passage' : 'Read passage'}</span>
              </button>
            )}

            {hasRussian && (
              <button
                type="button"
                onClick={() => onRemoveRussian(b, s)}
                className="btn-tactile btn-surface inline-flex h-[44px] items-center gap-1.5 px-3.5 text-[13px] text-[var(--text-muted)] whitespace-nowrap"
              >
                <X className="h-3.5 w-3.5" />
                <span>Clear RU</span>
              </button>
            )}
          </div>
        </header>

        {showPassageInline && passageText && (
          <article className="sticker-card p-6 sm:p-7 space-y-3">
            <p className="text-[12px] font-extrabold uppercase tracking-[0.1em] text-[var(--mango)]">
              Context Passage
            </p>
            <div className="editorial-passage max-w-[68ch] text-[15.5px] leading-[1.85] text-[var(--text-primary)]">
              {parseMarkedText(passageText).map((seg, idx) =>
                seg.highlighted ? <mark key={idx}>{seg.text}</mark> : <React.Fragment key={idx}>{seg.text}</React.Fragment>
              )}
            </div>
          </article>
        )}

        {/* Word Cards List */}
        <div className="grid grid-cols-1 gap-3">
          {indices.map((i) => {
            const entry = VOCAB_BOOK[i];
            const lower = entry.word.toLowerCase();
            const isMastered = bdone.has(lower);
            const ru = bru[lower];

            return (
              <div
                key={entry.id}
                className={`sticker-card flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between sm:gap-6 ${
                  isMastered ? 'border-[var(--mint-border)]' : ''
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="font-display text-[23px] font-extrabold leading-tight text-[var(--text-primary)]">
                      {entry.word}
                    </h3>
                    {ru && (
                      <span className="rounded-full bg-[var(--mango-soft)] border border-[var(--mango-border)] px-2.5 py-0.5 text-[12.5px] font-bold text-[var(--mango)]">
                        {ru}
                      </span>
                    )}
                    {isMastered && (
                      <span className="rounded-full bg-[var(--mint-soft)] border border-[var(--mint-border)] px-2 py-0.5 text-[11px] font-extrabold text-[var(--mint)]">
                        Mastered
                      </span>
                    )}
                  </div>

                  <p className="text-[14.5px] text-[var(--text-primary)]/90 leading-relaxed">
                    {entry.def}
                  </p>

                  {entry.antonym && (
                    <p className="text-[13px] font-medium text-[var(--text-muted)]">
                      Antonym: <span className="text-[var(--coral)] font-bold">{entry.antonym}</span>
                    </p>
                  )}

                  {entry.example && (
                    <p className="pt-1 text-[13.5px] italic text-[var(--text-secondary)] leading-relaxed">
                      “{entry.example}”
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (!speakWord(entry.word)) onToast('Speech synthesis is unavailable.');
                    }}
                    aria-label={`Pronounce ${entry.word}`}
                    className="btn-tactile btn-surface flex h-10 w-10 items-center justify-center rounded-[13px]"
                  >
                    <Volume2 className="h-4 w-4 text-[var(--sky)]" strokeWidth={2.2} />
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleMastered(lower)}
                    aria-pressed={isMastered}
                    aria-label={`Mark ${entry.word} as mastered`}
                    className={`btn-tactile flex h-10 w-10 items-center justify-center rounded-[13px] ${
                      isMastered ? 'btn-mint' : 'btn-surface text-[var(--text-muted)]'
                    }`}
                  >
                    <Check className="h-4 w-4" strokeWidth={2.8} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ---------------- MAIN VOCABOOK VIEW ----------------
  const activeSelectionCount = selectedSets.size;
  const activeSelectionLabel = activeSelectionCount
    ? `${activeSelectionCount} ${activeSelectionCount === 1 ? 'set' : 'sets'}`
    : getBookName(activeBook);
  const currentDeckTheme = DECK_THEME[activeBook % DECK_THEME.length];

  const handleLaunchDeckFlashcards = () => {
    const indices = activeSelectionCount
      ? ALL_BOOK_INDICES.filter((i) => selectedSets.has(`${VOCAB_BOOK[i].book}:${VOCAB_BOOK[i].set}`))
      : ALL_BOOK_INDICES.filter((i) => VOCAB_BOOK[i].book === activeBook);
    onLaunchFlashcards({
      title: activeSelectionLabel,
      indices,
      returnTo: 'vocabook',
    });
  };

  const handleRandomSet = () => {
    const keys = Array.from(new Set(VOCAB_BOOK.map((r) => `${r.book}:${r.set}`)));
    onSelectSetKey(keys[Math.floor(Math.random() * keys.length)]);
  };

  return (
    <div className="quiet-enter space-y-7">
      <header className="space-y-2">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[12px] font-extrabold uppercase tracking-[0.12em] text-[var(--mango)]">
              Sticker Decks
            </p>
            <h1 className="font-display text-[clamp(2.1rem,4.2vw,2.8rem)] font-extrabold leading-[1.08] text-[var(--text-primary)]">
              Vocabook
            </h1>
          </div>

          <button
            type="button"
            onClick={onOpenCoreVocab}
            className="btn-tactile btn-sky inline-flex h-[42px] items-center gap-2 self-start sm:self-auto px-4 text-[13.5px] whitespace-nowrap"
          >
            <Layers className="h-4 w-4" strokeWidth={2.3} />
            <span>Core Context (139)</span>
          </button>
        </div>
        <p className="text-[15px] text-[var(--text-secondary)]">
          <span className="tabular-nums font-bold text-[var(--text-primary)]">{VOCAB_BOOK.length}</span> words across four themed decks. Mix sets, spin a quiz, or flip cards.
        </p>
      </header>

      {/* Search Bar */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
          strokeWidth={2.2}
        />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search any word, meaning, or vibe..."
          aria-label="Search Vocabook"
          className="h-[48px] w-full rounded-[18px] border-2 border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-11 pr-11 text-[14.5px] font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--mango)] focus:outline-none shadow-[0_4px_0_rgba(10,8,14,0.35)]"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Live Search Results */}
      {searchResults !== null && (
        <section className="sticker-card space-y-3 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[13.5px] font-bold text-[var(--text-secondary)]">
              <span className="tabular-nums text-[var(--mango)]">{searchResults.length}</span>{' '}
              {searchResults.length === 1 ? 'match' : 'matches'} for “{searchQuery.trim()}”
            </p>
            {searchResults.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  onLaunchFlashcards({
                    title: `Search: ${searchQuery.trim()}`,
                    indices: searchResults,
                    returnTo: 'vocabook',
                  })
                }
                className="btn-tactile btn-mango inline-flex h-[36px] items-center gap-1.5 px-3.5 text-[12.5px] whitespace-nowrap"
              >
                <Layers className="h-3.5 w-3.5" strokeWidth={2.4} />
                <span>Study these</span>
              </button>
            )}
          </div>
          {searchResults.length === 0 ? (
            <p className="text-[13.5px] text-[var(--text-muted)]">
              No luck on that one — try a shorter keyword or synonym.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)] max-h-[360px] overflow-y-auto pr-1">
              {searchResults.map((idx) => {
                const entry = VOCAB_BOOK[idx];
                const isDone = bdone.has(entry.word.toLowerCase());
                return (
                  <div key={entry.id} className="flex items-start justify-between gap-4 py-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-[19px] font-extrabold text-[var(--text-primary)]">
                          {entry.word}
                        </span>
                        <span className="text-[12px] font-bold text-[var(--text-muted)]">
                          {getBookName(entry.book)} · Set {entry.set}
                        </span>
                        {isDone && (
                          <span className="rounded-full bg-[var(--mint-soft)] px-2 py-0.5 text-[10.5px] font-extrabold text-[var(--mint)]">
                            Mastered
                          </span>
                        )}
                      </div>
                      <p className="text-[13.5px] text-[var(--text-secondary)]">{entry.def}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => speakWord(entry.word)}
                      aria-label={`Pronounce ${entry.word}`}
                      className="btn-tactile btn-surface flex h-8 w-8 shrink-0 items-center justify-center rounded-[11px]"
                    >
                      <Volume2 className="h-3.5 w-3.5 text-[var(--sky)]" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Mode Switcher + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-[16px] border-2 border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1">
          <button
            type="button"
            onClick={() => setBrowseMode('sets')}
            className={`rounded-[12px] px-4 py-2 text-[13px] font-extrabold transition-all whitespace-nowrap ${
              browseMode === 'sets'
                ? 'bg-[var(--mango)] text-[var(--mango-ink)] shadow-[0_2px_0_var(--mango-lip)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Decks &amp; Sets
          </button>
          <button
            type="button"
            onClick={() => {
              setBrowseMode('topics');
              setSelectedGroups(new Set());
            }}
            className={`rounded-[12px] px-4 py-2 text-[13px] font-extrabold transition-all whitespace-nowrap ${
              browseMode === 'topics'
                ? 'bg-[var(--sky)] text-[var(--sky-ink)] shadow-[0_2px_0_var(--sky-lip)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Topics &amp; Mix
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleLaunchDeckFlashcards}
            className="btn-tactile btn-mango inline-flex h-[42px] items-center gap-1.5 px-4 text-[13.5px] whitespace-nowrap"
          >
            <Layers className="h-4 w-4" strokeWidth={2.4} />
            <span>Flashcards · {activeSelectionLabel}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onLaunchQuiz(
                selectedSets.size ? Array.from(selectedSets) : undefined,
                selectedSets.size ? `${selectedSets.size} selected sets` : 'All Vocabook words'
              )
            }
            className="btn-tactile btn-coral inline-flex h-[42px] items-center gap-1.5 px-4 text-[13.5px] whitespace-nowrap"
          >
            <Timer className="h-4 w-4" strokeWidth={2.4} />
            <span>60s Quiz</span>
          </button>

          <button
            type="button"
            onClick={handleRandomSet}
            className="btn-tactile btn-surface inline-flex h-[42px] items-center gap-1.5 px-3.5 text-[13.5px] whitespace-nowrap"
          >
            <Shuffle className="h-4 w-4 text-[var(--grape)]" strokeWidth={2.2} />
            <span>Random</span>
          </button>
        </div>
      </div>

      {browseMode === 'sets' ? (
        <div className="space-y-6">
          {/* Colorful Deck Selector Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {deckStats.map((d) => {
              const active = activeBook === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => {
                    setActiveBook(d.id);
                    setPartIndex(0);
                  }}
                  aria-pressed={active}
                  className="sticker-press flex flex-col gap-3 rounded-[20px] border-2 px-4 py-4 text-left transition-all"
                  style={{
                    backgroundColor: active ? d.theme.soft : 'var(--bg-surface)',
                    borderColor: active ? d.theme.color : d.theme.border,
                    boxShadow: active
                      ? `0 5px 0 ${d.theme.lip}`
                      : '0 4px 0 rgba(10, 8, 14, 0.4)',
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-display text-[17px] font-extrabold leading-tight text-[var(--text-primary)]">
                      {d.name}
                    </span>
                    <span
                      className="tabular-nums rounded-full px-2 py-0.5 text-[11px] font-extrabold shrink-0"
                      style={{ backgroundColor: d.theme.color, color: d.theme.ink }}
                    >
                      {d.total}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-canvas-deep)]">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${d.pct}%`, backgroundColor: d.theme.color }}
                      />
                    </div>
                    <p className="tabular-nums text-[11.5px] font-bold text-[var(--text-secondary)]">
                      {d.mastered} mastered · <span style={{ color: d.theme.color }}>{d.pct}%</span>
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Part Sub-Filters + Selected Counter */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            {groupCount > 1 && (
              <div className="flex flex-wrap items-center gap-2">
                {Array.from({ length: groupCount }, (_, g) => {
                  const sStart = Math.floor((g * currentBookSets.length) / groupCount) + 1;
                  const sEnd = Math.floor(((g + 1) * currentBookSets.length) / groupCount);
                  const active = g === partIndex;
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setPartIndex(g)}
                      aria-pressed={active}
                      className="btn-tactile rounded-full border-2 px-3.5 py-1.5 text-[12.5px] font-extrabold tabular-nums whitespace-nowrap"
                      style={
                        active
                          ? {
                              backgroundColor: currentDeckTheme.color,
                              color: currentDeckTheme.ink,
                              borderColor: 'rgba(255,255,255,0.2)',
                              boxShadow: `0 3px 0 ${currentDeckTheme.lip}`,
                            }
                          : {
                              backgroundColor: 'var(--bg-surface)',
                              color: 'var(--text-secondary)',
                              borderColor: 'var(--border-hairline)',
                              boxShadow: '0 3px 0 rgba(10,8,14,0.35)',
                            }
                      }
                    >
                      Sets {sStart}–{sEnd}
                    </button>
                  );
                })}
              </div>
            )}

            {selectedSets.size > 0 && (
              <button
                type="button"
                onClick={() => setSelectedSets(new Set())}
                className="text-[12.5px] font-extrabold text-[var(--coral)] hover:underline underline-offset-4"
              >
                Clear {selectedSets.size} picked
              </button>
            )}
          </div>

          {/* Set Grid */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {visibleSets.map((setNum) => {
              const key = `${activeBook}:${setNum}`;
              const ix = getSetIndices(activeBook, setNum);
              const mastered = ix.filter((i) => bdone.has(VOCAB_BOOK[i].word.toLowerCase())).length;
              const pct = ix.length ? Math.round((mastered / ix.length) * 100) : 0;
              const checked = selectedSets.has(key);

              return (
                <div
                  key={key}
                  className="sticker-card flex flex-col justify-between gap-4 p-5 transition-all"
                  style={{
                    borderColor: checked ? currentDeckTheme.color : 'var(--border-hairline)',
                    backgroundColor: checked ? currentDeckTheme.soft : 'var(--bg-surface)',
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-[24px] font-extrabold leading-tight text-[var(--text-primary)]">
                        Set {setNum}
                      </h3>
                      <p className="mt-1 tabular-nums text-[12.5px] font-bold text-[var(--text-muted)]">
                        {ix.length} words · {mastered} mastered
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleSetPick(key)}
                      aria-pressed={checked}
                      aria-label={`Select Set ${setNum}`}
                      className={`btn-tactile flex h-8 w-8 shrink-0 items-center justify-center rounded-[11px] border-2 ${
                        checked ? 'btn-mango' : 'bg-[var(--bg-elevated)] border-[var(--border-strong)] text-transparent'
                      }`}
                    >
                      <Check className="h-4 w-4" strokeWidth={2.8} />
                    </button>
                  </div>

                  <div className="space-y-3">
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-canvas-deep)]">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: pct >= 80 ? 'var(--mint)' : currentDeckTheme.color,
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectSetKey(key)}
                        className="btn-tactile btn-surface inline-flex h-[38px] items-center px-4 text-[13px] whitespace-nowrap"
                      >
                        Open set
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onLaunchFlashcards({
                            title: `${getBookName(activeBook)} · Set ${setNum}`,
                            indices: ix,
                            returnTo: 'vocabook',
                          })
                        }
                        className="text-[13px] font-extrabold hover:underline underline-offset-4 whitespace-nowrap"
                        style={{ color: currentDeckTheme.color }}
                      >
                        Flip cards
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Topic Level Control */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-[15px] border-2 border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1">
              {(['Books', 'Topics', 'Groups'] as const).map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    setTopicLevel(idx as 0 | 1 | 2);
                    setSelectedGroups(new Set());
                  }}
                  className={`rounded-[11px] px-3.5 py-1.5 text-[13px] font-extrabold transition-all whitespace-nowrap ${
                    topicLevel === idx
                      ? 'bg-[var(--sky)] text-[var(--sky-ink)] shadow-[0_2px_0_var(--sky-lip)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {selectedGroups.size > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const combined = dedupeBookIndices(
                      Array.from(selectedGroups).flatMap((k) => topicGroups[k]?.indices ?? [])
                    );
                    onLaunchFlashcards({
                      title: `${selectedGroups.size} selected groups`,
                      indices: combined,
                      returnTo: 'vocabook',
                    });
                  }}
                  className="btn-tactile btn-mango inline-flex h-[40px] items-center gap-1.5 px-4 text-[13px] whitespace-nowrap"
                >
                  <span>Study picked ({selectedGroups.size})</span>
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  onLaunchFlashcards({
                    title: 'All Vocabook Words',
                    indices: ALL_BOOK_INDICES,
                    returnTo: 'vocabook',
                  })
                }
                className="btn-tactile btn-surface inline-flex h-[40px] items-center gap-1.5 px-4 text-[13px] whitespace-nowrap"
              >
                <span>Mix all ({VOCAB_BOOK.length})</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {topicGroups.map((g, idx) => {
              const checked = selectedGroups.has(idx);
              const t = DECK_THEME[idx % DECK_THEME.length];
              const mastered = g.indices.filter((i) =>
                bdone.has(VOCAB_BOOK[i].word.toLowerCase())
              ).length;
              const pct = g.indices.length ? Math.round((mastered / g.indices.length) * 100) : 0;

              return (
                <div
                  key={g.id}
                  className="sticker-card flex flex-col justify-between gap-4 p-5 transition-all"
                  style={{
                    borderColor: checked ? t.color : 'var(--border-hairline)',
                    backgroundColor: checked ? t.soft : 'var(--bg-surface)',
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display text-[20px] font-extrabold leading-tight text-[var(--text-primary)] truncate">
                        {g.name}
                      </h3>
                      <p className="mt-1 tabular-nums text-[12.5px] font-bold text-[var(--text-muted)]">
                        {g.indices.length} words · {mastered} mastered
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleGroupPick(idx)}
                      aria-pressed={checked}
                      aria-label={`Select ${g.name}`}
                      className={`btn-tactile flex h-8 w-8 shrink-0 items-center justify-center rounded-[11px] border-2 ${
                        checked ? 'btn-mango' : 'bg-[var(--bg-elevated)] border-[var(--border-strong)] text-transparent'
                      }`}
                    >
                      <Check className="h-4 w-4" strokeWidth={2.8} />
                    </button>
                  </div>

                  <div className="space-y-3">
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-canvas-deep)]">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%`, backgroundColor: t.color }}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onLaunchFlashcards({
                          title: g.name,
                          indices: g.indices,
                          returnTo: 'vocabook',
                        })
                      }
                      className="btn-tactile btn-surface inline-flex h-[38px] items-center px-4 text-[13px] whitespace-nowrap"
                    >
                      Flip cards
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
