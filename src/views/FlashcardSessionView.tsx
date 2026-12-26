import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, RotateCcw, Sparkles, Volume2 } from 'lucide-react';
import { VOCAB_BOOK, getBookName } from '../data';
import { speakWord } from '../lib/utils';
import { FlashcardLaunch } from '../types';

interface FlashcardSessionViewProps {
  launch: FlashcardLaunch;
  bdone: Set<string>;
  btough: Set<string>;
  bru: Record<string, string>;
  onRateWord: (word: string, rating: 'bad' | 'unsure' | 'good') => void;
  onExit: () => void;
}

export function FlashcardSessionView({
  launch,
  bdone,
  btough,
  bru,
  onRateWord,
  onExit,
}: FlashcardSessionViewProps) {
  const [hideMastered, setHideMastered] = useState(false);
  const [hideTricky, setHideTricky] = useState(false);
  const [queue, setQueue] = useState<number[]>(launch.indices);
  const [history, setHistory] = useState<number[]>([]);
  const [flipped, setFlipped] = useState(false);
  const [sessionTotal, setSessionTotal] = useState(launch.indices.length);

  const rebuildQueue = useCallback(
    (hm: boolean, ht: boolean) => {
      const next = launch.indices.filter((idx) => {
        const key = VOCAB_BOOK[idx].word.toLowerCase();
        if (hm && bdone.has(key)) return false;
        if (ht && btough.has(key)) return false;
        return true;
      });
      setQueue(next);
      setHistory([]);
      setFlipped(false);
      setSessionTotal(next.length);
    },
    [launch.indices, bdone, btough],
  );

  const currentIdx = queue.length > 0 ? queue[0] : -1;
  const entry = currentIdx >= 0 ? VOCAB_BOOK[currentIdx] : null;
  const lower = entry ? entry.word.toLowerCase() : '';
  const ruText = lower ? bru[lower] : undefined;
  const doneCount = Math.max(0, sessionTotal - queue.length);
  const progressPct =
    sessionTotal > 0 ? Math.min(100, Math.round((doneCount / sessionTotal) * 100)) : 0;

  const handleRate = useCallback(
    (rating: 'bad' | 'unsure' | 'good') => {
      if (!entry || currentIdx < 0) return;
      onRateWord(entry.word, rating);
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
    [entry, currentIdx, onRateWord],
  );

  const handleBack = useCallback(() => {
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
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space' || e.code === 'Enter') {
        if (entry) {
          e.preventDefault();
          setFlipped((f) => !f);
        }
      } else if (e.key === '1' && flipped && entry) {
        e.preventDefault();
        handleRate('bad');
      } else if (e.key === '2' && flipped && entry) {
        e.preventDefault();
        handleRate('unsure');
      } else if (e.key === '3' && flipped && entry) {
        e.preventDefault();
        handleRate('good');
      } else if (e.key === 'Escape') {
        onExit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [entry, flipped, handleRate, onExit]);

  return (
    <div className="quiet-enter mx-auto max-w-[680px] space-y-6 py-2">
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onExit}
          className="btn-tactile btn-surface inline-flex h-10 items-center gap-1.5 px-3.5 text-[13.5px]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2.4} />
          <span>Exit cards</span>
        </button>

        <div className="flex flex-wrap items-center gap-4 text-[12.5px] font-bold text-[var(--text-secondary)]">
          <label className="inline-flex cursor-pointer items-center gap-2 select-none">
            <input
              type="checkbox"
              checked={hideMastered}
              onChange={(e) => {
                const next = e.target.checked;
                setHideMastered(next);
                rebuildQueue(next, hideTricky);
              }}
              className="h-4 w-4 accent-[var(--mint)]"
            />
            <span>Hide mastered</span>
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2 select-none">
            <input
              type="checkbox"
              checked={hideTricky}
              onChange={(e) => {
                const next = e.target.checked;
                setHideTricky(next);
                rebuildQueue(hideMastered, next);
              }}
              className="h-4 w-4 accent-[var(--coral)]"
            />
            <span>Hide tricky</span>
          </label>
        </div>
      </div>

      {/* Title & chunky progress bar */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h1 className="font-display text-[28px] sm:text-[32px] font-extrabold leading-tight text-[var(--text-primary)]">
              {launch.title}
            </h1>
            {launch.subtitle && (
              <p className="text-[13.5px] font-medium text-[var(--text-secondary)] mt-0.5">{launch.subtitle}</p>
            )}
          </div>
          <span className="tabular-nums rounded-full border border-[var(--mango-border)] bg-[var(--mango-soft)] px-3 py-1 text-[12.5px] font-extrabold text-[var(--mango)]">
            {entry ? `${Math.min(doneCount + 1, sessionTotal)} / ${sessionTotal}` : `${sessionTotal} / ${sessionTotal}`}
          </span>
        </div>

        <div className="h-3 w-full overflow-hidden rounded-full border-2 border-[var(--border-hairline)] bg-[var(--bg-canvas-deep)]">
          <div
            className="h-full rounded-full bg-[var(--mango)] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {entry ? (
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
              className={`card-inner min-h-[340px] sm:min-h-[385px] w-full cursor-pointer select-none ${
                flipped ? 'is-flipped' : ''
              }`}
            >
              {/* Iconic Sunny Mango Front Card */}
              <div className="card-face absolute inset-0 flex flex-col justify-between rounded-[28px] border-[3px] border-white/30 bg-[var(--mango)] p-7 sm:p-10 text-[var(--mango-ink)] shadow-[0_10px_0_var(--mango-lip)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-black/10 px-3 py-1 text-[11.5px] font-extrabold uppercase tracking-[0.06em]">
                    {getBookName(entry.book)} · Set {entry.set}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      speakWord(entry.word);
                    }}
                    aria-label="Pronounce word"
                    className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-black/15 bg-white/35 text-[var(--mango-ink)] transition-transform hover:scale-105 active:scale-95"
                  >
                    <Volume2 className="h-5 w-5" strokeWidth={2.4} />
                  </button>
                </div>

                <div className="text-center space-y-2.5 py-8">
                  <h2 className="font-display text-[clamp(2.3rem,5.5vw,3.45rem)] font-extrabold leading-[1.06]">
                    {entry.word}
                  </h2>
                  {bdone.has(lower) && (
                    <span className="inline-flex rounded-full bg-black/12 px-3 py-0.5 text-[12px] font-extrabold">
                      Previously mastered
                    </span>
                  )}
                  {!bdone.has(lower) && btough.has(lower) && (
                    <span className="inline-flex rounded-full bg-black/12 px-3 py-0.5 text-[12px] font-extrabold">
                      Marked tricky
                    </span>
                  )}
                </div>

                <p className="text-center text-[12.5px] font-extrabold opacity-70">
                  Tap card or press Space to flip
                </p>
              </div>

              {/* Deep Plum-Ink Back Card */}
              <div className="card-face card-face-back absolute inset-0 flex flex-col justify-between rounded-[28px] border-[3px] border-[var(--mango-border)] bg-[#231C2E] p-7 sm:p-10 text-[#FFF7EB] shadow-[0_10px_0_#0D0A12]">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#C8BFD6]">
                      {getBookName(entry.book)} · Set {entry.set}
                    </span>
                    <h3 className="font-display text-[25px] font-extrabold leading-tight text-[var(--mango)] truncate">
                      {entry.word}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      speakWord(entry.word);
                    }}
                    aria-label="Pronounce word"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-white/15 bg-white/10 text-[#FFF7EB] transition-transform hover:scale-105 active:scale-95"
                  >
                    <Volume2 className="h-4 w-4" strokeWidth={2.3} />
                  </button>
                </div>

                <div className="space-y-4 py-4">
                  {ruText && (
                    <div>
                      <p className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-[#C8BFD6] mb-1">
                        Russian
                      </p>
                      <p className="text-[18px] font-extrabold text-[var(--mango)]">{ruText}</p>
                    </div>
                  )}

                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-[#C8BFD6] mb-1">
                      Meaning
                    </p>
                    <p className="text-[16px] leading-relaxed font-medium text-[#FFF7EB]">
                      {entry.def}
                    </p>
                  </div>

                  {entry.antonym && (
                    <div>
                      <p className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-[#C8BFD6] mb-1">
                        Antonym
                      </p>
                      <p className="text-[14.5px] font-bold text-[var(--coral)]">{entry.antonym}</p>
                    </div>
                  )}

                  {entry.example && (
                    <div className="border-t-2 border-dashed border-white/15 pt-3">
                      <p className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-[#C8BFD6] mb-1">
                        In a sentence
                      </p>
                      <p className="italic text-[15px] leading-relaxed text-[#E2DBF0]">
                        &ldquo;{entry.example}&rdquo;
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
              onClick={handleBack}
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
              : 'You finished every card in this session.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setHideMastered(false);
                setHideTricky(false);
                rebuildQueue(false, false);
              }}
              className="btn-tactile btn-mango inline-flex h-[46px] items-center gap-2 px-6 text-[14px]"
            >
              <RotateCcw className="h-4 w-4" strokeWidth={2.4} />
              <span>Restart</span>
            </button>
            <button
              type="button"
              onClick={onExit}
              className="btn-tactile btn-surface h-[46px] px-5 text-[14px]"
            >
              Back
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
