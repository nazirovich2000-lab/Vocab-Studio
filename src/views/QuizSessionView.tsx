import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Dices, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { SlotOption, SlotSpinner } from '../components/SlotSpinner';
import { buildGeneralItems, buildSatItems } from '../data';
import { LS } from '../lib/storage';
import { shuffle } from '../lib/utils';
import { GameItem, GeneralWord, QuizLaunch, QuizStat } from '../types';

interface QuizSessionViewProps {
  launch: QuizLaunch;
  extraGeneral: GeneralWord[];
  bestScore: number;
  onUpdateBest: (kind: 'g' | 's', score: number) => void;
  onStudyTick: () => void;
  onExit: () => void;
}

const ROUND_SECONDS = 60;

interface ActiveQuestion {
  item: GameItem;
  options: GameItem[];
}

export function QuizSessionView({
  launch,
  extraGeneral,
  bestScore,
  onUpdateBest,
  onStudyTick,
  onExit,
}: QuizSessionViewProps) {
  const pool = useMemo(() => {
    if (launch.kind === 'g') return buildGeneralItems(extraGeneral);
    const hasFilter = Boolean(launch.setKeys && launch.setKeys.length > 0);
    const base = buildSatItems(hasFilter);
    if (!hasFilter) return base;
    const keySet = new Set(launch.setKeys);
    const filtered = base.filter((item) => item.key && keySet.has(item.key));
    return filtered.length >= 4 ? filtered : base;
  }, [launch.kind, launch.setKeys, extraGeneral]);

  const topicOptions = useMemo<SlotOption[]>(() => {
    const counts = new Map<string, number>();
    for (const item of pool) {
      counts.set(item.t, (counts.get(item.t) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([topic, count]) => ({
        id: topic,
        label: topic,
        meta: `${count} ${count === 1 ? 'word' : 'words'}`,
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [pool]);

  const [phase, setPhase] = useState<'spin' | 'playing' | 'done'>('spin');
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
  const [spinnerKey, setSpinnerKey] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [question, setQuestion] = useState<ActiveQuestion | null>(null);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [missed, setMissed] = useState<GameItem[]>([]);
  const advanceTimerRef = useRef<number | null>(null);
  const usedIdsRef = useRef<Set<string>>(new Set());
  const roundQueueRef = useRef<GameItem[]>([]);

  const clearAdvanceTimer = () => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  };

  useEffect(() => () => clearAdvanceTimer(), []);

  // Build weighted round queue: prioritize up to 20 items from the landed topic, then remainder
  const buildRoundQueue = useCallback(
    (topic: string | null) => {
      const gn = LS.get<number>('gn', 0);
      const stats = LS.get<Record<string, QuizStat>>('qs', {});

      const rank = (items: GameItem[]) =>
        items
          .map((item) => {
            const st = stats[item.id];
            const age = st ? gn - st.l : 999;
            const missWeight = st ? st.w * 25 : 0;
            const jitter = Math.random() * 50;
            return { item, weight: Math.min(age, 120) + missWeight + jitter };
          })
          .sort((a, b) => b.weight - a.weight)
          .map((x) => x.item);

      if (topic) {
        const focus = rank(pool.filter((i) => i.t === topic)).slice(0, 20);
        const rest = rank(pool.filter((i) => i.t !== topic));
        return [...focus, ...rest];
      }
      return rank(pool);
    },
    [pool],
  );

  const nextQuestion = useCallback((): ActiveQuestion | null => {
    if (pool.length < 4) return null;
    const gn = LS.get<number>('gn', 0) + 1;
    LS.set('gn', gn);

    let queue = roundQueueRef.current;
    let pick = queue.find((item) => !usedIdsRef.current.has(item.id));
    if (!pick) {
      usedIdsRef.current.clear();
      queue = shuffle(pool);
      roundQueueRef.current = queue;
      pick = queue[0];
    }
    usedIdsRef.current.add(pick.id);

    const sameTopic = pool.filter(
      (x) =>
        x.id !== pick.id &&
        x.t === pick.t &&
        x.en.toLowerCase() !== pick.en.toLowerCase(),
    );
    const others = pool.filter(
      (x) =>
        x.id !== pick.id &&
        x.t !== pick.t &&
        x.en.toLowerCase() !== pick.en.toLowerCase(),
    );
    const distractors = [...shuffle(sameTopic), ...shuffle(others)].slice(0, 3);

    return {
      item: pick,
      options: shuffle([pick, ...distractors]),
    };
  }, [pool]);

  const startGame = useCallback(
    (topicOverride?: string | null) => {
      clearAdvanceTimer();
      const chosenTopic = topicOverride !== undefined ? topicOverride : selectedTopic;
      setSelectedTopic(chosenTopic ?? null);
      usedIdsRef.current.clear();
      roundQueueRef.current = buildRoundQueue(chosenTopic ?? null);
      setScore(0);
      setAnswered(0);
      setMissed([]);
      setPickedId(null);
      setTimeLeft(ROUND_SECONDS);
      setQuestion(nextQuestion());
      setPhase('playing');
    },
    [selectedTopic, buildRoundQueue, nextQuestion],
  );

  const openSpinner = () => {
    clearAdvanceTimer();
    setSpinnerKey((k) => k + 1);
    setPhase('spin');
  };

  useEffect(() => {
    if (phase !== 'playing') return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearAdvanceTimer();
          setPhase('done');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase === 'done') {
      if (score > bestScore) {
        onUpdateBest(launch.kind, score);
      }
      onStudyTick();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const handlePick = (opt: GameItem) => {
    if (phase !== 'playing' || !question || pickedId !== null) return;
    setPickedId(opt.id);
    setAnswered((a) => a + 1);
    const isCorrect = opt.id === question.item.id;
    const gn = LS.get<number>('gn', 0);
    const stats = LS.get<Record<string, QuizStat>>('qs', {});
    const prev = stats[question.item.id] ?? { l: 0, w: 0 };
    stats[question.item.id] = {
      l: gn,
      w: isCorrect ? Math.max(0, prev.w - 1) : prev.w + 1,
    };
    LS.set('qs', stats);

    if (isCorrect) {
      setScore((s) => s + 1);
      onStudyTick();
    } else {
      setMissed((prevMissed) =>
        prevMissed.some((m) => m.id === question.item.id)
          ? prevMissed
          : [...prevMissed, question.item],
      );
    }

    advanceTimerRef.current = window.setTimeout(() => {
      setPickedId(null);
      setQuestion(nextQuestion());
    }, isCorrect ? 260 : 720);
  };

  const title =
    launch.title ?? (launch.kind === 'g' ? 'General English Sprint' : 'SAT Vocab Sprint');
  const subtitle =
    launch.kind === 'g'
      ? 'Match everyday Russian prompts to the English word before the buzzer!'
      : 'Match sharp SAT definitions to the exact word before 60 seconds fly by!';

  const newRecord = phase === 'done' && score > bestScore && score > 0;

  return (
    <div className="quiet-enter mx-auto max-w-[700px] space-y-6 py-2">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            clearAdvanceTimer();
            onExit();
          }}
          className="btn-tactile btn-surface inline-flex h-10 items-center gap-1.5 px-3.5 text-[13.5px]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2.4} />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-2">
          {selectedTopic && phase === 'playing' && (
            <span className="hidden sm:inline-flex items-center rounded-full border border-[var(--mango-border)] bg-[var(--mango-soft)] px-3 py-1 text-[11.5px] font-extrabold text-[var(--mango)] truncate max-w-[180px]">
              {selectedTopic}
            </span>
          )}
          <span className="tabular-nums rounded-full border-2 border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1 text-[12px] font-extrabold text-[var(--text-secondary)]">
            Best {Math.max(bestScore, score)}
          </span>
        </div>
      </div>

      {/* SLOT-MACHINE TOPIC SPINNER PHASE */}
      {phase === 'spin' && (
        <div className="space-y-4">
          <div className="text-center space-y-1">
            <p className="text-[12px] font-extrabold uppercase tracking-[0.12em] text-[var(--coral)]">
              60-Second Arcade Sprint
            </p>
            <h1 className="font-display text-[clamp(1.75rem,3.6vw,2.35rem)] font-extrabold text-[var(--text-primary)]">
              {title}
            </h1>
          </div>

          <SlotSpinner
            key={spinnerKey}
            options={
              topicOptions.length > 0
                ? topicOptions
                : [{ id: 'all', label: title, meta: `${pool.length} words` }]
            }
            titleSpinning="Spinning..."
            titleLanded="Today's topic"
            subtitle={subtitle}
            actionLabel="Start (60s)"
            autoSpin={true}
            onLand={(picked) => setSelectedTopic(picked.id === 'all' ? null : picked.id)}
            onStart={(picked) => startGame(picked.id === 'all' ? null : picked.id)}
          />

          <div className="text-center">
            <button
              type="button"
              onClick={() => startGame(null)}
              className="text-[13px] font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)] underline underline-offset-4 transition-colors"
            >
              Skip spin and mix all {pool.length} words
            </button>
          </div>
        </div>
      )}

      {/* ACTIVE 60-SECOND ROUND */}
      {phase === 'playing' && question && (
        <div className="space-y-5">
          <div className="sticker-card p-4 space-y-2.5">
            <div className="flex items-center justify-between text-[15px] font-extrabold tabular-nums">
              <span className="flex items-center gap-2 text-[var(--text-primary)]">
                <span className="rounded-full bg-[var(--mint-soft)] border border-[var(--mint-border)] px-3 py-0.5 text-[var(--mint)]">
                  Score {score}
                </span>
                <span className="text-[13px] font-bold text-[var(--text-muted)]">
                  / {answered}
                </span>
              </span>
              <span
                className={`rounded-full border-2 px-3.5 py-0.5 text-[15px] font-extrabold ${
                  timeLeft <= 10
                    ? 'border-[var(--coral-lip)] bg-[var(--coral)] text-[var(--coral-ink)] animate-pulse'
                    : 'border-[var(--mango-border)] bg-[var(--mango-soft)] text-[var(--mango)]'
                }`}
              >
                {timeLeft}s
              </span>
            </div>

            <div className="h-3.5 w-full overflow-hidden rounded-full border-2 border-[var(--border-hairline)] bg-[var(--bg-canvas-deep)]">
              <div
                className={`h-full rounded-full transition-all duration-1000 linear ${
                  timeLeft <= 10 ? 'bg-[var(--coral)]' : 'bg-[var(--mango)]'
                }`}
                style={{ width: `${(timeLeft / ROUND_SECONDS) * 100}%` }}
              />
            </div>
          </div>

          <div className="sticker-card p-7 sm:p-9 space-y-2.5 text-center border-[var(--border-strong)]">
            <span className="inline-flex rounded-full border border-[var(--sky-border)] bg-[var(--sky-soft)] px-3 py-0.5 text-[11.5px] font-extrabold uppercase tracking-[0.06em] text-[var(--sky)]">
              {question.item.t}
            </span>
            <h2
              className={`${
                question.item.def
                  ? 'font-display text-[22px] sm:text-[26px] leading-[1.35]'
                  : 'font-display text-[32px] sm:text-[40px] leading-[1.12]'
              } font-extrabold text-[var(--text-primary)] pt-1`}
            >
              {question.item.ru}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {question.options.map((opt) => {
              const isAnswered = pickedId !== null;
              const isChosen = pickedId === opt.id;
              const isCorrect = opt.id === question.item.id;

              let btnClass = 'btn-tactile btn-surface hover:border-[var(--mango-border)]';
              if (isAnswered) {
                if (isCorrect) {
                  btnClass = 'btn-tactile btn-mint jackpot-pop';
                } else if (isChosen) {
                  btnClass = 'btn-tactile btn-coral';
                } else {
                  btnClass =
                    'rounded-[16px] border-2 border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)] opacity-45';
                }
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => handlePick(opt)}
                  className={`px-5 py-4 text-left font-display text-[21px] font-extrabold leading-snug transition-all ${btnClass}`}
                >
                  {opt.en}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* CELEBRATORY END SCREEN */}
      {phase === 'done' && (
        <div className="space-y-6">
          <div className="sticker-card relative p-8 sm:p-10 text-center space-y-4 border-[var(--mango-border)]">
            <span className="washi-tape" aria-hidden="true" />
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[18px] border-2 border-white/25 bg-[var(--mango)] text-[var(--mango-ink)] shadow-[0_5px_0_var(--mango-lip)] jackpot-pop">
              {newRecord ? <Trophy className="h-7 w-7" strokeWidth={2.4} /> : <Sparkles className="h-7 w-7" strokeWidth={2.4} />}
            </div>

            <div className="space-y-1">
              <p className="text-[12px] font-extrabold uppercase tracking-[0.12em] text-[var(--mango)]">
                {newRecord ? 'New personal best!' : "Time's up!"}
              </p>
              <p className="font-display tabular-nums text-[60px] font-extrabold leading-none text-[var(--text-primary)]">
                {score}
              </p>
              <p className="text-[14.5px] font-bold text-[var(--text-secondary)] tabular-nums pt-1">
                {answered} answered · Best {Math.max(bestScore, score)}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={openSpinner}
                className="btn-tactile btn-mango inline-flex h-[48px] items-center gap-2 px-6 text-[14.5px]"
              >
                <Dices className="h-4 w-4" strokeWidth={2.4} />
                <span>Spin again</span>
              </button>
              <button
                type="button"
                onClick={() => startGame(selectedTopic)}
                className="btn-tactile btn-sky inline-flex h-[48px] items-center gap-2 px-5 text-[14.5px]"
              >
                <RotateCcw className="h-4 w-4" strokeWidth={2.4} />
                <span>Play again</span>
              </button>
              <button
                type="button"
                onClick={onExit}
                className="btn-tactile btn-surface h-[48px] px-5 text-[14px]"
              >
                Done
              </button>
            </div>
          </div>

          {missed.length > 0 && (
            <div className="sticker-card overflow-hidden">
              <div className="flex items-center justify-between border-b-2 border-dashed border-[var(--border-hairline)] px-5 py-4">
                <h3 className="font-display text-[19px] font-extrabold text-[var(--text-primary)]">
                  Missed notebook
                </h3>
                <span className="tabular-nums rounded-full border border-[var(--coral-border)] bg-[var(--coral-soft)] px-2.5 py-0.5 text-[12px] font-extrabold text-[var(--coral)]">
                  {missed.length}
                </span>
              </div>
              <div className="divide-y divide-[var(--border-hairline)]">
                {missed.map((item) => (
                  <div key={item.id} className="px-5 py-3.5 space-y-0.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-display text-[20px] font-extrabold text-[var(--coral)]">
                        {item.en}
                      </span>
                      <span className="text-[11.5px] font-bold text-[var(--text-muted)]">{item.t}</span>
                    </div>
                    <p className="text-[13.5px] text-[var(--text-secondary)]">{item.ru}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
