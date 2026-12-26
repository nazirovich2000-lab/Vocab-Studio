import React, { useRef, useState } from 'react';
import { ArrowLeft, Highlighter, RotateCcw, Trophy } from 'lucide-react';
import { parseMarkedText, parseUnderlinedText } from '../lib/utils';
import { ReaderLaunch } from '../types';

interface ReaderQuizViewProps {
  launch: ReaderLaunch;
  onComplete: () => void;
  onExit: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export function ReaderQuizView({ launch, onComplete, onExit }: ReaderQuizViewProps) {
  const [highlightMode, setHighlightMode] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const passageRef = useRef<HTMLDivElement>(null);

  const total = launch.questions.length;
  const currentQ = launch.questions[currentIdx];
  const progressPct = total > 0 ? Math.round(((finished ? total : currentIdx) / total) * 100) : 0;
  const paragraphs = launch.passageText.split(/\n+/).filter(Boolean);

  const handlePassageMouseUp = () => {
    if (!highlightMode) return;
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !passageRef.current) return;
    const range = sel.getRangeAt(0);
    if (!passageRef.current.contains(range.commonAncestorContainer)) return;
    try {
      const span = document.createElement('span');
      span.className = 'user-highlight';
      span.title = 'Click to remove highlight';
      range.surroundContents(span);
      sel.removeAllRanges();
    } catch {
      sel.removeAllRanges();
    }
  };

  const handlePassageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.classList.contains('user-highlight')) {
      const parent = target.parentNode;
      if (parent) {
        while (target.firstChild) {
          parent.insertBefore(target.firstChild, target);
        }
        parent.removeChild(target);
        parent.normalize();
      }
    }
  };

  const handleAnswer = (optIdx: number) => {
    if (selectedIdx !== null || !currentQ) return;
    setSelectedIdx(optIdx);
    if (optIdx === currentQ.a) {
      setScore((s) => s + 1);
    }
  };

  const handleNext = () => {
    if (currentIdx + 1 >= total) {
      setFinished(true);
      onComplete();
    } else {
      setCurrentIdx((i) => i + 1);
      setSelectedIdx(null);
    }
  };

  const handleRestart = () => {
    setCurrentIdx(0);
    setSelectedIdx(null);
    setScore(0);
    setFinished(false);
  };

  const renderUnderlined = (text: string) =>
    parseUnderlinedText(text).map((seg, i) =>
      seg.underlined ? (
        <span key={i} className="underline decoration-[var(--mango)] decoration-[3px] underline-offset-4 font-bold">
          {seg.text}
        </span>
      ) : (
        <React.Fragment key={i}>{seg.text}</React.Fragment>
      ),
    );

  return (
    <div className="quiet-enter space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-2">
          <button
            type="button"
            onClick={onExit}
            className="btn-tactile btn-surface inline-flex h-9 items-center gap-1.5 px-3 text-[13px]"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.4} />
            <span>Back</span>
          </button>
          <h1 className="font-display text-[28px] sm:text-[32px] font-extrabold leading-tight text-[var(--text-primary)]">
            {launch.title}
          </h1>
          {launch.sourceLabel && (
            <p className="text-[13px] font-bold text-[var(--sky)]">{launch.sourceLabel}</p>
          )}
        </div>

        <button
          type="button"
          onClick={() => setHighlightMode((v) => !v)}
          className={`btn-tactile inline-flex h-[42px] items-center gap-2 px-4 text-[13.5px] ${
            highlightMode ? 'btn-mango' : 'btn-surface'
          }`}
        >
          <Highlighter className="h-4 w-4" strokeWidth={2.3} />
          <span>{highlightMode ? 'Highlighter on' : 'Highlight passage'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
        {/* Passage Column */}
        <article className="sticker-card p-6 sm:p-8 lg:sticky lg:top-6 lg:max-h-[calc(100vh-110px)] lg:overflow-y-auto">
          <div className="flex items-center justify-between pb-3.5 mb-5 border-b-2 border-dashed border-[var(--border-hairline)]">
            <span className="text-[11.5px] font-extrabold uppercase tracking-[0.1em] text-[var(--mango)]">
              Context Passage
            </span>
            {highlightMode && (
              <span className="text-[11.5px] font-bold text-[var(--sky)]">
                Drag to mark · Tap to clear
              </span>
            )}
          </div>
          <div
            ref={passageRef}
            onMouseUp={handlePassageMouseUp}
            onClick={handlePassageClick}
            className="editorial-passage text-[16px] sm:text-[16.5px] leading-[1.82] text-[var(--text-primary)] space-y-4 select-text"
          >
            {paragraphs.map((para, pIdx) => (
              <p key={pIdx}>
                {parseMarkedText(para).map((seg, sIdx) =>
                  seg.highlighted ? (
                    <mark key={sIdx}>{seg.text}</mark>
                  ) : (
                    <React.Fragment key={sIdx}>{seg.text}</React.Fragment>
                  ),
                )}
              </p>
            ))}
          </div>
        </article>

        {/* Questions Column */}
        <section className="sticker-card p-6 sm:p-8 space-y-6">
          {!finished && currentQ ? (
            <>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[12.5px] font-extrabold text-[var(--text-secondary)] tabular-nums">
                  <span>Question {currentIdx + 1} of {total}</span>
                  <span className="text-[var(--mint)]">Score {score}</span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full border-2 border-[var(--border-hairline)] bg-[var(--bg-canvas-deep)]">
                  <div
                    className="h-full rounded-full bg-[var(--mango)] transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              <p className="text-[16.5px] leading-[1.62] font-bold text-[var(--text-primary)]">
                {renderUnderlined(currentQ.q)}
              </p>

              <div className="space-y-3">
                {currentQ.o.map((opt, idx) => {
                  const isAnswered = selectedIdx !== null;
                  const isChosen = selectedIdx === idx;
                  const isCorrect = idx === currentQ.a;
                  let cls = 'btn-tactile btn-surface hover:border-[var(--mango-border)]';
                  if (isAnswered) {
                    if (isCorrect) {
                      cls = 'btn-tactile btn-mint jackpot-pop';
                    } else if (isChosen) {
                      cls = 'btn-tactile btn-coral';
                    } else {
                      cls =
                        'rounded-[16px] border-2 border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)] opacity-50';
                    }
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={isAnswered}
                      onClick={() => handleAnswer(idx)}
                      className={`w-full flex items-start gap-3 px-4 py-3.5 text-left text-[14.5px] font-bold leading-snug transition-all ${cls}`}
                    >
                      <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[8px] border-2 border-current/25 text-[12px] font-extrabold tabular-nums">
                        {OPTION_LETTERS[idx] ?? idx + 1}
                      </span>
                      <span className="flex-1">{renderUnderlined(opt)}</span>
                    </button>
                  );
                })}
              </div>

              {selectedIdx !== null && (
                <div className="space-y-4 border-t-2 border-dashed border-[var(--border-hairline)] pt-5">
                  <div className="space-y-1.5">
                    <p
                      className={`text-[14px] font-extrabold ${
                        selectedIdx === currentQ.a ? 'text-[var(--mint)]' : 'text-[var(--coral)]'
                      }`}
                    >
                      {selectedIdx === currentQ.a ? 'Spot on!' : 'Missed that one'}
                    </p>
                    {currentQ.w && (
                      <p className="text-[14px] leading-relaxed text-[var(--text-secondary)]">
                        {currentQ.w}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="btn-tactile btn-mango w-full h-[46px] text-[14.5px]"
                  >
                    {currentIdx + 1 >= total ? 'View results' : 'Next question'}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="py-8 text-center space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[18px] bg-[var(--mango)] text-[var(--mango-ink)] shadow-[0_5px_0_var(--mango-lip)] jackpot-pop">
                <Trophy className="h-7 w-7" strokeWidth={2.4} />
              </div>
              <p className="text-[12px] font-extrabold uppercase tracking-[0.12em] text-[var(--mango)]">
                Drill Complete
              </p>
              <p className="font-display tabular-nums text-[48px] font-extrabold leading-none text-[var(--text-primary)]">
                {score} / {total}
              </p>
              <p className="text-[14.5px] font-bold text-[var(--mint)]">
                {total > 0 ? `${Math.round((score / total) * 100)}% accuracy` : 'No questions available.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
                <button
                  type="button"
                  onClick={handleRestart}
                  className="btn-tactile btn-mango inline-flex h-[46px] items-center gap-2 px-6 text-[14px]"
                >
                  <RotateCcw className="h-4 w-4" strokeWidth={2.4} />
                  <span>Try again</span>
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
        </section>
      </div>
    </div>
  );
}
