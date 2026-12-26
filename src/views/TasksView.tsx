import React, { useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { DAY_NAMES, todayWeekdayIndex } from '../lib/storage';
import { TaskItem } from '../types';

interface TasksViewProps {
  plan: Record<number, TaskItem[]>;
  onUpdatePlan: (next: Record<number, TaskItem[]>) => void;
}

export function TasksView({ plan, onUpdatePlan }: TasksViewProps) {
  const todayIdx = todayWeekdayIndex();
  const [selectedDay, setSelectedDay] = useState<number>(todayIdx);
  const [draft, setDraft] = useState('');

  const items = plan[selectedDay] ?? [];
  const completed = items.filter((i) => i.d === 1).length;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    const nextDay = [...items, { t: text, d: 0 }];
    onUpdatePlan({ ...plan, [selectedDay]: nextDay });
    setDraft('');
  };

  const handleToggle = (idx: number) => {
    const nextDay = items.map((item, i) =>
      i === idx ? { ...item, d: item.d === 1 ? 0 : 1 } : item,
    );
    onUpdatePlan({ ...plan, [selectedDay]: nextDay });
  };

  const handleDelete = (idx: number) => {
    const nextDay = items.filter((_, i) => i !== idx);
    onUpdatePlan({ ...plan, [selectedDay]: nextDay });
  };

  return (
    <div className="quiet-enter mx-auto max-w-[780px] space-y-7">
      <header className="space-y-1.5">
        <p className="text-[12px] font-extrabold uppercase tracking-[0.12em] text-[var(--grape)]">
          Weekly Notebook
        </p>
        <h1 className="font-display text-[clamp(2.1rem,4.2vw,2.8rem)] font-extrabold leading-[1.08] text-[var(--text-primary)]">
          Study Tasks
        </h1>
        <p className="text-[15px] text-[var(--text-secondary)]">
          Scribble down a quick plan for the week and enjoy crossing things off.
        </p>
      </header>

      {/* Chunky Day Selector Tabs */}
      <div className="flex items-center gap-2.5 overflow-x-auto pb-1.5 hide-scrollbar">
        {DAY_NAMES.map((day, idx) => {
          const dayItems = plan[idx] ?? [];
          const dayDone = dayItems.filter((i) => i.d === 1).length;
          const active = selectedDay === idx;
          const isToday = idx === todayIdx;
          return (
            <button
              key={day}
              type="button"
              onClick={() => setSelectedDay(idx)}
              className={`sticker-press shrink-0 rounded-[16px] border-2 px-4 py-2.5 text-left min-w-[100px] ${
                active
                  ? 'border-[var(--mango)] bg-[var(--mango)] text-[var(--mango-ink)] shadow-[0_4px_0_var(--mango-lip)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] shadow-[0_3px_0_rgba(10,8,14,0.35)]'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5 text-[13.5px] font-extrabold">
                <span>{day.slice(0, 3)}</span>
                {isToday && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-[0.04em] ${
                      active ? 'bg-black/15 text-[var(--mango-ink)]' : 'bg-[var(--mango-soft)] text-[var(--mango)]'
                    }`}
                  >
                    Today
                  </span>
                )}
              </div>
              <div
                className={`mt-1 tabular-nums text-[11.5px] font-bold ${
                  active ? 'opacity-80' : 'text-[var(--text-muted)]'
                }`}
              >
                {dayItems.length === 0 ? 'Wide open' : `${dayDone}/${dayItems.length} done`}
              </div>
            </button>
          );
        })}
      </div>

      {/* Checklist Sticker Notebook */}
      <section className="relative sticker-card overflow-hidden">
        <span className="washi-tape" aria-hidden="true" />
        <div className="flex items-center justify-between border-b-2 border-dashed border-[var(--border-hairline)] px-6 py-5">
          <h2 className="font-display text-[25px] font-extrabold text-[var(--text-primary)]">
            {DAY_NAMES[selectedDay]}
          </h2>
          <span className="tabular-nums rounded-full border border-[var(--mint-border)] bg-[var(--mint-soft)] px-3 py-1 text-[12px] font-extrabold text-[var(--mint)]">
            {completed} / {items.length} done
          </span>
        </div>

        <form onSubmit={handleAdd} className="flex items-center gap-2.5 border-b-2 border-dashed border-[var(--border-hairline)] p-4 sm:px-6">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={`Add something for ${DAY_NAMES[selectedDay]}...`}
            className="h-[44px] flex-1 rounded-[14px] border-2 border-[var(--border-hairline)] bg-[var(--bg-canvas-deep)] px-4 text-[14.5px] font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--mango)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            className="btn-tactile btn-mango inline-flex h-[44px] items-center gap-1.5 px-5 text-[14px] disabled:opacity-40 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" strokeWidth={2.6} />
            <span>Add</span>
          </button>
        </form>

        {items.length === 0 ? (
          <div className="px-6 py-12 text-center text-[14.5px] font-medium text-[var(--text-muted)]">
            Nothing penciled in for {DAY_NAMES[selectedDay]} yet. Drop a task above!
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-hairline)]">
            {items.map((item, idx) => {
              const done = item.d === 1;
              return (
                <div
                  key={`${selectedDay}-${idx}`}
                  className="flex items-center justify-between gap-3 px-6 py-4 transition-colors hover:bg-[var(--bg-elevated)]/60"
                >
                  <button
                    type="button"
                    onClick={() => handleToggle(idx)}
                    className="flex flex-1 items-center gap-3.5 text-left min-w-0"
                  >
                    <span
                      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition-all ${
                        done
                          ? 'border-[var(--mint-lip)] bg-[var(--mint)] text-[var(--mint-ink)] shadow-[0_2px_0_var(--mint-lip)]'
                          : 'border-[var(--border-strong)] bg-[var(--bg-canvas-deep)]'
                      }`}
                    >
                      {done && <Check className="h-4 w-4" strokeWidth={3} />}
                    </span>
                    <span
                      className={`text-[15.5px] font-semibold leading-snug break-words ${
                        done ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {item.t}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(idx)}
                    aria-label="Delete task"
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] text-[var(--text-muted)] hover:bg-[var(--coral-soft)] hover:text-[var(--coral)] transition-colors"
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={2.2} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
