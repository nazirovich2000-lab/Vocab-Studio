import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Volume2,
  Check,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { CORE_SECTIONS, CORE_WORDS } from '../data';
import { speakWord } from '../lib/utils';

const CHIP_PALETTE = [
  { color: 'var(--mango)', soft: 'var(--mango-soft)', border: 'var(--mango-border)', lip: 'var(--mango-lip)', ink: 'var(--mango-ink)' },
  { color: 'var(--sky)', soft: 'var(--sky-soft)', border: 'var(--sky-border)', lip: 'var(--sky-lip)', ink: 'var(--sky-ink)' },
  { color: 'var(--mint)', soft: 'var(--mint-soft)', border: 'var(--mint-border)', lip: 'var(--mint-lip)', ink: 'var(--mint-ink)' },
  { color: 'var(--coral)', soft: 'var(--coral-soft)', border: 'var(--coral-border)', lip: 'var(--coral-lip)', ink: 'var(--coral-ink)' },
  { color: 'var(--grape)', soft: 'var(--grape-soft)', border: 'var(--grape-border)', lip: 'var(--grape-lip)', ink: '#180F2E' },
];

interface CoreVocabViewProps {
  known: Set<number>;
  tough: Set<number>;
  onRate: (wordIndex: number, rating: 'bad' | 'unsure' | 'good') => void;
  onResetSection: (indices: number[]) => void;
  onBack: () => void;
  returnLabel: string;
}

export function CoreVocabView({
  known,
  tough,
  onRate,
  onResetSection,
  onBack,
  returnLabel,
}: CoreVocabViewProps) {
  const [selectedSection, setSelectedSection] = useState<number>(-1);
  const [viewMode, setViewMode] = useState<'cards' | 'words'>('cards');
  const [hideMastered, setHideMastered] = useState(false);
  const [hideTricky, setHideTricky] = useState(false);
  const [queue, setQueue] = useState<number[]>([]);
  const [history, setHistory] = useState<number[]>([]);
  const [flipped, setFlipped] = useState(false);
  const [sessionTotal, setSessionTotal] = useState(0);
  const [confirmReset, setConfirmReset] = useState(false);

  const sectionIndices = useMemo(() => {
    if (selectedSection === -1) return CORE_WORDS.map((_, i) => i);
    return CORE_WORDS.map((w, i) => (w.section === selectedSection ? i : -1)).filter((i) => i >= 0);
  }, [selectedSection]);

  const sectionMasteredCount = useMemo(
    () => sectionIndices.filter((i) => known.has(i)).length,
    [sectionIndices, known],
  );
  const sectionTrickyCount = useMemo(
    () => sectionIndices.filter((i) => tough.has(i)).length,
    [sectionIndices, tough],
  );
  const sectionPct = sectionIndices.length
    ? Math.round((sectionMasteredCount / sectionIndices.length) * 100)
    : 0;

  const rebuildQueue = useCallback(() => {
    const filtered = sectionIndices.filter((i) => {
      if (hideMastered && known.has(i)) return false;
      if (hideTricky && tough.has(i)) return false;
      return true;
    });
    setQueue(filtered);
    setHistory([]);
    setFlipped(false);
    setSessionTotal(filtered.length);
  }, [sectionIndices, hideMastered, hideTricky, known, tough]);

  useEffect(() => {
    rebuildQueue();
    setConfirmReset(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSection, hideMastered, hideTricky]);

  const currentIdx = queue.length > 0 ? queue[0] : -1;
  const currentWord = currentIdx >= 0 ? CORE_WORDS[currentIdx] : null;
  const doneCount = Math.max(0, sessionTotal - queue.length);
  const progressPct = sessionTotal > 0 ? Math.min(100, Math.round((doneCount / sessionTotal) * 100)) : 0;

  const handleRate = useCallback(
    (rating: 'bad' | 'unsure' | 'good') => {
      if (currentIdx < 0) return;
      onRate(currentIdx, rating);
      setHistory((h) => [...h, currentIdx]);
      setQueue((prev) => {
        const rest = prev.slice(1);
        if (rating === 'bad') {
          const insertAt = Math.min(2, rest.length);
          const next = [...rest];
          next.splice(insertAt, 0, currentIdx);
          return next;
        }
        if (rating === 'unsure') {
          return [...rest, currentIdx];
        }
        return rest;
      });
      setFlipped(false);
    },
    [currentIdx, onRate],
  );

  const handleBackCard = useCallback(() => {
    if (history.length === 0) return;
    const prevIdx = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setQueue((prev) => [prevIdx, ...prev.filter((x) => x !== prevIdx)]);
    setFlipped(false);
  }, [history]);

  const handleSkip = useCallback(() => {
    if (queue.length <= 1) return;
    setQueue((prev) => [...prev.slice(1), prev[0]]);
    setFlipped(false);
  }, [queue.length]);

  useEffect(() => {
    if (viewMode !== 'cards') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space' || e.code === 'Enter') {
        if (currentWord) {
          e.preventDefault();
          setFlipped((f) => !f);
        }
      } else if (e.key === '1' && flipped && currentWord) {
        e.preventDefault();
        handleRate('bad');
      } else if (e.key === '2' && flipped && currentWord) {
        e.preventDefault();
        handleRate('unsure');
      } else if (e.key === '3' && flipped && currentWord) {
        e.preventDefault();
        handleRate('good');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewMode, flipped, currentWord, handleRate]);

  const activeSectionName =
    selectedSection === -1
      ? 'All core sections'
      : CORE_SECTIONS.find((s) => s.id === selectedSection)?.name ?? 'Section';

  const visibleListWords = useMemo(() => {
    return sectionIndices.filter((i) => {
      if (hideMastered && known.has(i)) return false;
      if (hideTricky && tough.has(i)) return false;
      return true;
    });
  }, [sectionIndices, hideMastered, hideTricky, known, tough]);

  return (
    <div className="quiet-enter space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <button
            type="button"
            onClick={onBack}
            className="btn-tactile btn-surface inline-flex h-9 items-center gap-1.5 px-3 text-[13px]"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.4} />
            <span>Back to {returnLabel}</span>
          </button>
          <h1 className="font-display text-[clamp(2rem,4vw,2.6rem)] font-extrabold leading-tight text-[var(--text-primary)]">
            Core Context
          </h1>
          <p className="text-[14.5px] text-[var(--text-secondary)]">
            139 essential SAT words across 12 colorful stacks with Russian hints and audio.
          </p>
        </div>

        <div className="inline-flex rounded-[15px] border-2 border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1">
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            className={`rounded-[11px] px-4 py-1.5 text-[13px] font-extrabold transition-all ${
              viewMode === 'cards'
                ? 'bg-[var(--mango)] text-[var(--mango-ink)] shadow-[0_2px_0_var(--mango-lip)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Cards
          </button>
          <button
            type="button"
            onClick={() => setViewMode('words')}
            className={`rounded-[11px] px-4 py-1.5 text-[13px] font-extrabold transition-all ${
              viewMode === 'words'
                ? 'bg-[var(--sky)] text-[var(--sky-ink)] shadow-[0_2px_0_var(--sky-lip)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Word list
          </button>
        </div>
      </div>

      {/* Colorful Section Filter Chips */}
      <div className="space-y-3">
        <div className="flex items-center gap-2.5 overflow-x-auto pb-1.5 hide-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedSection(-1)}
            className="sticker-press shrink-0 rounded-[16px] border-2 px-4 py-2.5 text-left min-w-[126px]"
            style={{
              backgroundColor: selectedSection === -1 ? 'var(--mango-soft)' : 'var(--bg-surface)',
              borderColor: selectedSection === -1 ? 'var(--mango)' : 'var(--border-hairline)',
              boxShadow: selectedSection === -1 ? '0 4px 0 var(--mango-lip)' : '0 3px 0 rgba(10,8,14,0.35)',
            }}
          >
            <div className="flex items-baseline justify-between gap-2 text-[12.5px] font-extrabold">
              <span className="text-[var(--text-primary)]">All words</span>
              <span className="tabular-nums text-[11px] text-[var(--mango)]">
                {CORE_WORDS.length}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-canvas-deep)]">
              <div
                className="h-full rounded-full bg-[var(--mango)]"
                style={{
                  width: `${Math.round((known.size / Math.max(1, CORE_WORDS.length)) * 100)}%`,
                }}
              />
            </div>
          </button>

          {CORE_SECTIONS.map((sec, sIdx) => {
            const idxs = CORE_WORDS.map((w, i) => (w.section === sec.id ? i : -1)).filter(
              (i) => i >= 0,
            );
            const done = idxs.filter((i) => known.has(i)).length;
            const pct = idxs.length ? Math.round((done / idxs.length) * 100) : 0;
            const active = selectedSection === sec.id;
            const theme = CHIP_PALETTE[sIdx % CHIP_PALETTE.length];
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setSelectedSection(sec.id)}
                className="sticker-press shrink-0 rounded-[16px] border-2 px-4 py-2.5 text-left min-w-[144px]"
                style={{
                  backgroundColor: active ? theme.soft : 'var(--bg-surface)',
                  borderColor: active ? theme.color : 'var(--border-hairline)',
                  boxShadow: active ? `0 4px 0 ${theme.lip}` : '0 3px 0 rgba(10,8,14,0.35)',
                }}
              >
                <div className="flex items-baseline justify-between gap-2 text-[12.5px] font-extrabold">
                  <span className="truncate text-[var(--text-primary)]">{sec.name}</span>
                  <span className="tabular-nums text-[11px] shrink-0" style={{ color: theme.color }}>
                    {done}/{idxs.length}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-canvas-deep)]">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${pct}%`, backgroundColor: theme.color }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* Summary & filter toggles */}
        <div className="sticker-card flex flex-wrap items-center justify-between gap-4 px-4 py-3 text-[13px]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-bold text-[var(--text-secondary)] tabular-nums">
            <span className="text-[var(--text-primary)]">{activeSectionName}</span>
            <span className="text-[var(--mint)]">Mastered {sectionMasteredCount}/{sectionIndices.length} ({sectionPct}%)</span>
            <span className="text-[var(--coral)]">Tricky {sectionTrickyCount}</span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex cursor-pointer items-center gap-2 text-[12.5px] font-bold text-[var(--text-secondary)] select-none">
              <input
                type="checkbox"
                checked={hideMastered}
                onChange={(e) => setHideMastered(e.target.checked)}
                className="h-4 w-4 accent-[var(--mint)] rounded"
              />
              <span>Hide mastered</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-[12.5px] font-bold text-[var(--text-secondary)] select-none">
              <input
                type="checkbox"
                checked={hideTricky}
                onChange={(e) => setHideTricky(e.target.checked)}
                className="h-4 w-4 accent-[var(--coral)] rounded"
              />
              <span>Hide tricky</span>
            </label>

            {confirmReset ? (
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetSection(sectionIndices);
                    setConfirmReset(false);
                    rebuildQueue();
                  }}
                  className="text-[12.5px] font-extrabold text-[var(--coral)] hover:underline"
                >
                  Confirm reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="text-[12.5px] font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1 text-[12.5px] font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={2.2} />
                <span>Restart</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {viewMode === 'cards' ? (
        <div className="mx-auto max-w-[650px] space-y-5 pt-2">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[13px] font-extrabold text-[var(--text-secondary)] tabular-nums">
              <span>
                {currentWord ? `Card ${Math.min(doneCount + 1, sessionTotal)} / ${sessionTotal}` : `${sessionTotal} / ${sessionTotal}`}
              </span>
              <span className="text-[var(--mango)]">{progressPct}%</span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full border-2 border-[var(--border-hairline)] bg-[var(--bg-canvas-deep)]">
              <div
                className="h-full rounded-full bg-[var(--mango)] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {currentWord ? (
            <>
              <div className="card-stage">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setFlipped((f) => !f)}
                  onKeyDown={(e) => {
                    if (e.key === ' ' || e.key === 'Enter') {
                      e.preventDefault();
                      setFlipped((f) => !f);
                    }
                  }}
                  aria-label={flipped ? 'Show word front' : 'Reveal definition'}
                  className={`card-inner min-h-[320px] sm:min-h-[360px] w-full cursor-pointer select-none ${
                    flipped ? 'is-flipped' : ''
                  }`}
                >
                  {/* Sunny Mango Front Card */}
                  <div className="card-face absolute inset-0 flex flex-col justify-between rounded-[28px] border-[3px] border-white/30 bg-[var(--mango)] p-7 sm:p-10 text-[var(--mango-ink)] shadow-[0_10px_0_var(--mango-lip)]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-black/10 px-3 py-1 text-[11.5px] font-extrabold uppercase tracking-[0.06em]">
                        {CORE_SECTIONS.find((s) => s.id === currentWord.section)?.name ?? 'Core Word'}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          speakWord(currentWord.word);
                        }}
                        aria-label="Pronounce word"
                        className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-black/15 bg-white/35 text-[var(--mango-ink)] transition-transform hover:scale-105 active:scale-95"
                      >
                        <Volume2 className="h-5 w-5" strokeWidth={2.4} />
                      </button>
                    </div>

                    <div className="text-center space-y-2.5 py-6">
                      <h2 className="font-display text-[clamp(2.3rem,5.5vw,3.3rem)] font-extrabold leading-[1.06]">
                        {currentWord.word}
                      </h2>
                      {(known.has(currentIdx) || tough.has(currentIdx)) && (
                        <span className="inline-flex rounded-full bg-black/12 px-3 py-0.5 text-[12px] font-extrabold">
                          {known.has(currentIdx) ? 'Previously mastered' : 'Marked tricky'}
                        </span>
                      )}
                    </div>

                    <p className="text-center text-[12.5px] font-extrabold opacity-70">
                      Tap card or hit Space to flip
                    </p>
                  </div>

                  {/* Deep Plum-Ink Back Card */}
                  <div className="card-face card-face-back absolute inset-0 flex flex-col justify-between rounded-[28px] border-[3px] border-[var(--mango-border)] bg-[#231C2E] p-7 sm:p-10 text-[#FFF7EB] shadow-[0_10px_0_#0D0A12]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-[22px] font-extrabold text-[var(--mango)]">
                        {currentWord.word}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          speakWord(currentWord.word);
                        }}
                        aria-label="Pronounce word"
                        className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white/15 bg-white/10 text-[#FFF7EB] transition-transform hover:scale-105 active:scale-95"
                      >
                        <Volume2 className="h-4 w-4" strokeWidth={2.3} />
                      </button>
                    </div>

                    <div className="space-y-4 py-4">
                      <div>
                        <p className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-[#C8BFD6] mb-1">
                          Russian
                        </p>
                        <p className="text-[20px] font-extrabold text-[var(--mango)]">
                          {currentWord.ru}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-[#C8BFD6] mb-1">
                          Meaning
                        </p>
                        <p className="text-[16px] leading-relaxed font-medium text-[#FFF7EB]">
                          {currentWord.def}
                        </p>
                      </div>
                      {currentWord.example && (
                        <div className="border-t-2 border-dashed border-white/15 pt-3">
                          <p className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-[#C8BFD6] mb-1">
                            In a sentence
                          </p>
                          <p className="italic text-[15px] leading-relaxed text-[#E2DBF0]">
                            &ldquo;{currentWord.example}&rdquo;
                          </p>
                        </div>
                      )}
                    </div>

                    <p className="text-center text-[12px] font-bold text-[#9E92B4]">
                      Rate below or press 1, 2, or 3
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => handleRate('bad')}
                  disabled={!flipped}
                  className="btn-tactile btn-coral px-3 py-3.5 text-[14px] disabled:opacity-35"
                >
                  Didn&apos;t know
                  <span className="ml-1.5 text-[11px] opacity-75 tabular-nums hidden sm:inline">1</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRate('unsure')}
                  disabled={!flipped}
                  className="btn-tactile btn-surface px-3 py-3.5 text-[14px] disabled:opacity-35"
                >
                  Not sure
                  <span className="ml-1.5 text-[11px] opacity-70 tabular-nums hidden sm:inline">2</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRate('good')}
                  disabled={!flipped}
                  className="btn-tactile btn-mint px-3 py-3.5 text-[14px] disabled:opacity-35"
                >
                  Know it
                  <span className="ml-1.5 text-[11px] opacity-75 tabular-nums hidden sm:inline">3</span>
                </button>
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={handleBackCard}
                  disabled={history.length === 0}
                  className="btn-tactile btn-surface inline-flex h-10 items-center gap-1 px-4 text-[13px] disabled:opacity-35"
                >
                  <ChevronLeft className="h-4 w-4" strokeWidth={2.4} />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  onClick={handleSkip}
                  disabled={queue.length <= 1}
                  className="btn-tactile btn-surface inline-flex h-10 items-center gap-1 px-4 text-[13px] disabled:opacity-35"
                >
                  <span>Skip</span>
                  <ChevronRight className="h-4 w-4" strokeWidth={2.4} />
                </button>
              </div>
            </>
          ) : (
            <div className="sticker-card p-10 text-center space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[18px] bg-[var(--mint)] text-[var(--mint-ink)] shadow-[0_5px_0_var(--mint-lip)]">
                <Sparkles className="h-7 w-7" strokeWidth={2.4} />
              </div>
              <h2 className="font-display text-[28px] font-extrabold text-[var(--text-primary)]">
                Stack complete!
              </h2>
              <p className="text-[14.5px] text-[var(--text-secondary)] max-w-[360px] mx-auto">
                {sessionTotal === 0
                  ? 'No cards match those filters right now.'
                  : 'You flipped through every card in this stack.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setHideMastered(false);
                    setHideTricky(false);
                    rebuildQueue();
                  }}
                  className="btn-tactile btn-mango h-[46px] px-6 text-[14px]"
                >
                  Flip again
                </button>
                <button
                  type="button"
                  onClick={onBack}
                  className="btn-tactile btn-surface h-[46px] px-5 text-[14px]"
                >
                  Back to {returnLabel}
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {visibleListWords.length === 0 ? (
            <div className="sticker-card p-8 text-center text-[14.5px] font-bold text-[var(--text-muted)]">
              No words match your current filters.
            </div>
          ) : (
            visibleListWords.map((idx) => {
              const w = CORE_WORDS[idx];
              const isKnown = known.has(idx);
              const isTough = tough.has(idx);
              return (
                <div
                  key={w.id}
                  className={`sticker-card flex flex-col gap-2.5 px-5 py-4 sm:flex-row sm:items-start sm:justify-between ${
                    isKnown ? 'border-[var(--mint-border)]' : isTough ? 'border-[var(--coral-border)]' : ''
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-display text-[22px] font-extrabold text-[var(--text-primary)]">
                        {w.word}
                      </span>
                      <span className="rounded-full bg-[var(--mango-soft)] border border-[var(--mango-border)] px-2.5 py-0.5 text-[12.5px] font-bold text-[var(--mango)]">
                        {w.ru}
                      </span>
                      {isKnown && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--mint-soft)] px-2 py-0.5 text-[11px] font-extrabold text-[var(--mint)]">
                          <Check className="h-3 w-3" strokeWidth={2.8} />
                          Mastered
                        </span>
                      )}
                      {!isKnown && isTough && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--coral-soft)] px-2 py-0.5 text-[11px] font-extrabold text-[var(--coral)]">
                          <AlertCircle className="h-3 w-3" strokeWidth={2.6} />
                          Tricky
                        </span>
                      )}
                    </div>
                    <p className="text-[14px] text-[var(--text-secondary)]">{w.def}</p>
                    {w.example && (
                      <p className="italic text-[13.5px] text-[var(--text-muted)]">
                        “{w.example}”
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0 sm:pt-1">
                    <button
                      type="button"
                      onClick={() => speakWord(w.word)}
                      aria-label={`Pronounce ${w.word}`}
                      className="btn-tactile btn-surface inline-flex h-9 w-9 items-center justify-center rounded-[12px]"
                    >
                      <Volume2 className="h-4 w-4 text-[var(--sky)]" strokeWidth={2.2} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRate(idx, isKnown ? 'unsure' : 'good')}
                      className={`btn-tactile rounded-[12px] px-3 py-1.5 text-[12px] ${
                        isKnown ? 'btn-mint' : 'btn-surface'
                      }`}
                    >
                      {isKnown ? 'Known' : 'Mark known'}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
