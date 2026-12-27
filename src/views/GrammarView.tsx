import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Flame,
  GitMerge,
  GraduationCap,
  Link2,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  Type,
} from 'lucide-react';
import {
  EXAM_PREP,
  GRAMMAR_BANK,
  GRAMMAR_LEVELS,
  GRAMMAR_SECTIONS,
  IDIOMS_QUIZ,
} from '../data';
import { formatQuestion, parseUnderlinedText } from '../lib/utils';
import { LS } from '../lib/storage';
import { DifficultyLevel, FormattedQuestion, RawQuestion } from '../types';

interface GrammarViewProps {
  onStudyTick: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

const SECTION_THEMES = [
  { color: 'var(--mango)', soft: 'var(--mango-soft)', border: 'var(--mango-border)', lip: 'var(--mango-lip)', ink: 'var(--mango-ink)' },
  { color: 'var(--mint)', soft: 'var(--mint-soft)', border: 'var(--mint-border)', lip: 'var(--mint-lip)', ink: 'var(--mint-ink)' },
  { color: 'var(--coral)', soft: 'var(--coral-soft)', border: 'var(--coral-border)', lip: 'var(--coral-lip)', ink: 'var(--coral-ink)' },
  { color: 'var(--sky)', soft: 'var(--sky-soft)', border: 'var(--sky-border)', lip: 'var(--sky-lip)', ink: 'var(--sky-ink)' },
  { color: 'var(--grape)', soft: 'var(--grape-soft)', border: 'var(--grape-border)', lip: 'var(--grape-lip)', ink: '#180F2E' },
  { color: '#FF8A5B', soft: 'rgba(255, 138, 91, 0.14)', border: 'rgba(255, 138, 91, 0.46)', lip: '#A94B27', ink: '#291005' },
];

const LEVEL_THEMES: Record<DifficultyLevel, { bg: string; ink: string; lip: string; soft: string; border: string }> = {
  easy: { bg: 'var(--mint)', ink: 'var(--mint-ink)', lip: 'var(--mint-lip)', soft: 'var(--mint-soft)', border: 'var(--mint-border)' },
  medium: { bg: 'var(--mango)', ink: 'var(--mango-ink)', lip: 'var(--mango-lip)', soft: 'var(--mango-soft)', border: 'var(--mango-border)' },
  hard: { bg: 'var(--coral)', ink: 'var(--coral-ink)', lip: 'var(--coral-lip)', soft: 'var(--coral-soft)', border: 'var(--coral-border)' },
};

function getSectionIcon(sectionId: number) {
  switch (sectionId) {
    case 0:
      return Link2;
    case 1:
      return Type;
    case 2:
      return ArrowLeftRight;
    case 3:
      return SlidersHorizontal;
    case 4:
      return GitMerge;
    case 5:
      return GraduationCap;
    default:
      return Sparkles;
  }
}

function getLevelIcon(level: DifficultyLevel) {
  switch (level) {
    case 'easy':
      return Shield;
    case 'medium':
      return SlidersHorizontal;
    case 'hard':
      return Flame;
  }
}

const PART_SIZE = 10;
function getParts(sectionId: number, level: DifficultyLevel) {
  const n = getRawQuestions(sectionId, level).length;
  const starts: number[] = [];
  for (let i = 0; i < n; i += PART_SIZE) starts.push(i);
  if (starts.length > 1 && n - starts[starts.length - 1] < 5) starts.pop();
  return starts.map((st, i) => ({ start: st, end: i === starts.length - 1 ? n : starts[i + 1] }));
}

function getRawQuestions(sectionId: number, level: DifficultyLevel): RawQuestion[] {
  if (sectionId === 0) return IDIOMS_QUIZ[level] ?? [];
  if (sectionId === 5) return EXAM_PREP[level] ?? [];
  return GRAMMAR_BANK[String(sectionId)]?.[level] ?? [];
}

export function GrammarView({ onStudyTick }: GrammarViewProps) {
  const [selectedSectionId, setSelectedSectionId] = useState<number | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<DifficultyLevel | null>(null);
  const [questions, setQuestions] = useState<FormattedQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [pickedIdx, setPickedIdx] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [partLevel, setPartLevel] = useState<DifficultyLevel | null>(null);
  const [selectedPart, setSelectedPart] = useState<number | null>(null);

  const selectedSection = useMemo(
    () => GRAMMAR_SECTIONS.find((s) => s.id === selectedSectionId) ?? null,
    [selectedSectionId],
  );

  const startQuiz = (secId: number, lvl: DifficultyLevel, part: number | null = null) => {
    const all = getRawQuestions(secId, lvl);
    let raw = all;
    if (part === -1) raw = [...all].sort(() => Math.random() - 0.5).slice(0, 20);
    else if (part !== null) {
      const pp = getParts(secId, lvl)[part];
      if (pp) raw = all.slice(pp.start, pp.end);
    }
    setSelectedPart(part);
    const formatted = raw.map(formatQuestion);
    setSelectedSectionId(secId);
    setSelectedLevel(lvl);
    setQuestions(formatted);
    setCurrentIdx(0);
    setPickedIdx(null);
    setScore(0);
    setFinished(false);
  };

  const handleAnswer = (optIdx: number) => {
    if (pickedIdx !== null || !questions[currentIdx]) return;
    setPickedIdx(optIdx);
    if (optIdx === questions[currentIdx].a) {
      setScore((s) => s + 1);
    }
    onStudyTick();
  };

  const handleNext = () => {
    if (currentIdx + 1 >= questions.length) {
      if (selectedSectionId !== null && selectedLevel && selectedPart !== null && selectedPart >= 0) {
        const key = `${selectedSectionId}:${selectedLevel}:${selectedPart}`;
        const pct = Math.round((score / questions.length) * 100);
        const best = LS.get<Record<string, number>>('grammarBest', {});
        if ((best[key] ?? -1) < pct) {
          best[key] = pct;
          LS.set('grammarBest', best);
        }
      }
      setFinished(true);
    } else {
      setCurrentIdx((i) => i + 1);
      setPickedIdx(null);
    }
  };

  const renderUnderlined = (text: string) =>
    parseUnderlinedText(text).map((seg, i) =>
      seg.underlined ? (
        <span
          key={i}
          className="underline decoration-[var(--mango)] decoration-[3px] underline-offset-4 font-bold"
        >
          {seg.text}
        </span>
      ) : (
        <React.Fragment key={i}>{seg.text}</React.Fragment>
      ),
    );

  // Active Quiz View
  if (selectedSection && selectedLevel && questions.length > 0) {
    const q = questions[currentIdx];
    const progressPct = Math.round(((finished ? questions.length : currentIdx) / questions.length) * 100);
    const lvlLabel = GRAMMAR_LEVELS.find((l) => l.id === selectedLevel)?.label ?? selectedLevel;
    const lvlTheme = LEVEL_THEMES[selectedLevel];

    return (
      <div className="quiet-enter mx-auto max-w-[720px] space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setSelectedLevel(null)}
              className="btn-tactile btn-surface inline-flex h-9 items-center gap-1.5 px-3 text-[13px]"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.4} />
              <span>{selectedSection.title}</span>
            </button>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-[28px] sm:text-[32px] font-extrabold leading-tight text-[var(--text-primary)]">
                {selectedSection.title}
              </h1>
              <span
                className="rounded-full border-2 px-3 py-0.5 text-[12px] font-extrabold"
                style={{ backgroundColor: lvlTheme.soft, borderColor: lvlTheme.border, color: lvlTheme.bg }}
              >
                {lvlLabel}
              </span>
            </div>
          </div>

          <span className="tabular-nums rounded-full border-2 border-[var(--mint-border)] bg-[var(--mint-soft)] px-3.5 py-1 text-[13px] font-extrabold text-[var(--mint)]">
            Score {score} / {questions.length}
          </span>
        </div>

        <div className="sticker-card p-6 sm:p-8 space-y-6">
          {!finished && q ? (
            <>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[12.5px] font-extrabold text-[var(--text-secondary)] tabular-nums">
                  <span>Question {currentIdx + 1} of {questions.length}</span>
                  <span className="text-[var(--mango)]">{progressPct}%</span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full border-2 border-[var(--border-hairline)] bg-[var(--bg-canvas-deep)]">
                  <div
                    className="h-full rounded-full bg-[var(--mango)] transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              <p className="text-[17px] leading-[1.68] font-bold text-[var(--text-primary)]">
                {renderUnderlined(q.q)}
              </p>

              <div className="space-y-3">
                {q.o.map((opt, idx) => {
                  const isAnswered = pickedIdx !== null;
                  const isChosen = pickedIdx === idx;
                  const isCorrect = idx === q.a;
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
                      className={`w-full flex items-start gap-3 px-4 py-3.5 text-left text-[15px] font-bold leading-snug transition-all ${cls}`}
                    >
                      <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[8px] border-2 border-current/25 text-[12px] font-extrabold tabular-nums">
                        {OPTION_LETTERS[idx] ?? idx + 1}
                      </span>
                      <span className="flex-1">{renderUnderlined(opt)}</span>
                    </button>
                  );
                })}
              </div>

              {pickedIdx !== null && (
                <div className="space-y-4 border-t-2 border-dashed border-[var(--border-hairline)] pt-5">
                  <div className="space-y-1.5">
                    <p
                      className={`text-[14px] font-extrabold ${
                        pickedIdx === q.a ? 'text-[var(--mint)]' : 'text-[var(--coral)]'
                      }`}
                    >
                      {pickedIdx === q.a ? 'Nailed it!' : 'Not quite — here is why:'}
                    </p>
                    {q.w && (
                      <p className="text-[14.5px] leading-relaxed text-[var(--text-secondary)]">
                        {q.w}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="btn-tactile btn-mango w-full h-[48px] text-[15px]"
                  >
                    {currentIdx + 1 >= questions.length ? 'See final score' : 'Next question'}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="py-6 text-center space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[18px] bg-[var(--mango)] text-[var(--mango-ink)] shadow-[0_5px_0_var(--mango-lip)] jackpot-pop">
                <Trophy className="h-7 w-7" strokeWidth={2.4} />
              </div>
              <p className="text-[12px] font-extrabold uppercase tracking-[0.12em] text-[var(--mango)]">
                Drill Complete
              </p>
              <p className="font-display tabular-nums text-[52px] font-extrabold leading-none text-[var(--text-primary)]">
                {score} / {questions.length}
              </p>
              <p className="text-[15px] font-bold text-[var(--mint)]">
                {Math.round((score / questions.length) * 100)}% accuracy
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => startQuiz(selectedSection.id, selectedLevel, selectedPart)}
                  className="btn-tactile btn-mango inline-flex h-[46px] items-center gap-2 px-6 text-[14.5px]"
                >
                  <RotateCcw className="h-4 w-4" strokeWidth={2.4} />
                  <span>Try again</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedLevel(null);
                    setPartLevel(null);
                    setSelectedSectionId(null);
                  }}
                  className="btn-tactile btn-surface h-[46px] px-5 text-[14px]"
                >
                  All sections
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Part Picker View
  if (selectedSection && partLevel) {
    const lt = LEVEL_THEMES[partLevel];
    const parts = getParts(selectedSection.id, partLevel);
    const best = LS.get<Record<string, number>>('grammarBest', {});
    const lvlLabel = GRAMMAR_LEVELS.find((l) => l.id === partLevel)?.label ?? partLevel;
    return (
      <div className="quiet-enter mx-auto max-w-[760px] space-y-6">
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setPartLevel(null)}
            className="btn-tactile btn-surface inline-flex h-9 items-center gap-1.5 px-3 text-[13px]"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.4} />
            <span>{selectedSection.title}</span>
          </button>
          <h1 className="font-display text-[28px] sm:text-[32px] font-extrabold leading-tight text-[var(--text-primary)]">
            {lvlLabel} · choose a part
          </h1>
          <p className="text-[14px] font-medium text-[var(--text-secondary)]">
            {parts.length} parts of about {PART_SIZE} questions. Your best score is saved on each part.
          </p>
        </div>
        <button
          type="button"
          onClick={() => startQuiz(selectedSection.id, partLevel, -1)}
          className="btn-tactile btn-mango inline-flex h-[46px] items-center gap-2 px-6 text-[14.5px]"
        >
          <span>🎲 Random 20 from all</span>
        </button>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {parts.map((p, i) => {
            const b = best[`${selectedSection.id}:${partLevel}:${i}`];
            return (
              <button
                key={i}
                type="button"
                onClick={() => startQuiz(selectedSection.id, partLevel, i)}
                className="sticker-card sticker-press flex flex-col gap-1 p-4 text-left"
                style={{ borderColor: lt.border }}
              >
                <span className="font-display text-[18px] font-extrabold text-[var(--text-primary)]">Part {i + 1}</span>
                <span className="text-[12.5px] font-medium text-[var(--text-secondary)]">
                  Questions {p.start + 1}–{p.end}
                </span>
                <span
                  className="tabular-nums mt-1 inline-block w-fit rounded-full border px-2 py-0.5 text-[11.5px] font-extrabold"
                  style={{ backgroundColor: lt.soft, borderColor: lt.border, color: lt.bg }}
                >
                  {b === undefined ? 'Not done' : `Best ${b}%`}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Level Selector View
  if (selectedSection) {
    const SectionIcon = getSectionIcon(selectedSection.id);
    const theme = SECTION_THEMES[selectedSection.id % SECTION_THEMES.length];
    return (
      <div className="quiet-enter mx-auto max-w-[740px] space-y-6">
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setSelectedSectionId(null)}
            className="btn-tactile btn-surface inline-flex h-9 items-center gap-1.5 px-3 text-[13px]"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.4} />
            <span>All grammar rules</span>
          </button>

          <div className="flex items-center gap-3.5 pt-1">
            <span
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] border-2 border-white/25 -rotate-2"
              style={{
                backgroundColor: theme.color,
                color: theme.ink,
                boxShadow: `0 4px 0 ${theme.lip}`,
              }}
            >
              <SectionIcon className="h-6 w-6" strokeWidth={2.4} />
            </span>
            <div>
              <h1 className="font-display text-[32px] font-extrabold leading-tight text-[var(--text-primary)]">
                {selectedSection.title}
              </h1>
              <p className="text-[14px] font-medium text-[var(--text-secondary)]">
                {selectedSection.subtitle}
              </p>
            </div>
          </div>
        </div>

        {/* Sticky Notebook "Remember" Card */}
        {selectedSection.remember && (
          <div className="relative sticker-card border-[var(--mango-border)] bg-[var(--mango-soft)] px-6 py-5 space-y-1.5">
            <span className="washi-tape" aria-hidden="true" />
            <p className="text-[11.5px] font-extrabold uppercase tracking-[0.1em] text-[var(--mango)]">
              Quick note to remember
            </p>
            <p className="text-[14.5px] font-medium leading-relaxed text-[var(--text-primary)]">
              {selectedSection.remember}
            </p>
          </div>
        )}

        <div className="space-y-3.5">
          {GRAMMAR_LEVELS.map((lvl) => {
            const count = getRawQuestions(selectedSection.id, lvl.id).length;
            const LevelIcon = getLevelIcon(lvl.id);
            const lt = LEVEL_THEMES[lvl.id];
            return (
              <button
                key={lvl.id}
                type="button"
                onClick={() => setPartLevel(lvl.id)}
                className="sticker-card sticker-press group w-full flex items-center justify-between gap-4 px-5 py-4 text-left"
                style={{ borderColor: lt.border }}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] border-2 border-white/20"
                    style={{
                      backgroundColor: lt.bg,
                      color: lt.ink,
                      boxShadow: `0 4px 0 ${lt.lip}`,
                    }}
                  >
                    <LevelIcon className="h-5 w-5" strokeWidth={2.4} />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-[20px] font-extrabold text-[var(--text-primary)]">
                      {lvl.label}
                    </p>
                    <p className="text-[13px] font-medium text-[var(--text-secondary)]">
                      {lvl.description}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className="tabular-nums rounded-full border px-2.5 py-1 text-[12px] font-extrabold"
                    style={{ backgroundColor: lt.soft, borderColor: lt.border, color: lt.bg }}
                  >
                    {count} Qs
                  </span>
                  <ArrowRight className="h-4 w-4 text-[var(--text-muted)] transition-transform group-hover:translate-x-1" strokeWidth={2.4} />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Grammar Home Grid
  return (
    <div className="quiet-enter space-y-8">
      <header className="space-y-1.5">
        <p className="text-[12px] font-extrabold uppercase tracking-[0.12em] text-[var(--mint)]">
          Rulebook &amp; Practice
        </p>
        <h1 className="font-display text-[clamp(2.1rem,4.2vw,2.8rem)] font-extrabold leading-[1.08] text-[var(--text-primary)]">
          Grammar Drills
        </h1>
        <p className="max-w-[560px] text-[15px] text-[var(--text-secondary)]">
          Six playful drill packs across Easy, Medium, and Hard — built around real Digital SAT writing traps.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {GRAMMAR_SECTIONS.map((sec, idx) => {
          const Icon = getSectionIcon(sec.id);
          const theme = SECTION_THEMES[idx % SECTION_THEMES.length];
          const totalQ = GRAMMAR_LEVELS.reduce(
            (sum, lvl) => sum + getRawQuestions(sec.id, lvl.id).length,
            0,
          );
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => setSelectedSectionId(sec.id)}
              className="sticker-card sticker-press group flex flex-col justify-between p-6 text-left"
              style={{ borderColor: theme.border }}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="flex h-11 w-11 items-center justify-center rounded-[15px] border-2 border-white/25 -rotate-2 transition-transform group-hover:rotate-0"
                    style={{
                      backgroundColor: theme.color,
                      color: theme.ink,
                      boxShadow: `0 4px 0 ${theme.lip}`,
                    }}
                  >
                    <Icon className="h-5 w-5" strokeWidth={2.4} />
                  </span>
                  <span
                    className="tabular-nums rounded-full border px-2.5 py-0.5 text-[11.5px] font-extrabold"
                    style={{ backgroundColor: theme.soft, borderColor: theme.border, color: theme.color }}
                  >
                    {totalQ} Qs
                  </span>
                </div>

                <div className="space-y-1">
                  <h2 className="font-display text-[23px] font-extrabold leading-snug text-[var(--text-primary)]">
                    {sec.title}
                  </h2>
                  <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                    {sec.subtitle}
                  </p>
                </div>
              </div>

              <div className="mt-5 pt-3.5 border-t-2 border-dashed border-[var(--border-hairline)] flex items-center justify-between text-[12.5px] font-extrabold">
                <span className="text-[var(--text-muted)]">Easy · Medium · Hard</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" style={{ color: theme.color }} strokeWidth={2.5} />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
