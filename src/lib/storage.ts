import { StreakData, TaskItem, QuizStat, GeneralWord, ThemeMode } from '../types';

export const LS = {
  get<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  },
  set<T>(key: string, value: T): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore quota errors
    }
  },
  remove(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch {
      // ignore
    }
  },
};

export interface PersistedState {
  known: number[];
  tough: number[];
  bk: string[];
  bt: string[];
  bru: Record<string, string>;
  dk: Record<string, number>;
  ar: number[];
  sd: StreakData;
  sh: string[];
  plan: Record<number, TaskItem[]>;
  name: string;
  goal: string;
  avatar: string;
  bests: number;
  bestg: number;
  gn: number;
  qs: Record<string, QuizStat>;
  xg: GeneralWord[];
  theme: ThemeMode;
}

export const DEFAULT_THEME: ThemeMode = 'dark';

export function todayKey(): string {
  return new Date().toLocaleDateString('en-CA');
}

export function yesterdayKey(): string {
  return new Date(Date.now() - 86400000).toLocaleDateString('en-CA');
}

export function computeStreak(sd: StreakData): number {
  if (!sd.l) return 0;
  return sd.l === todayKey() || sd.l === yesterdayKey() ? sd.n || 0 : 0;
}

export function todayWeekdayIndex(): number {
  return (new Date().getDay() + 6) % 7;
}

export const DAY_NAMES = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export function recordStudyTick(): {
  streak: number;
  unlockedToday: boolean;
  streakData: StreakData;
  streakHistory: string[];
} {
  const sd = LS.get<StreakData>('sd', {});
  const t = todayKey();
  const next: StreakData = { ...sd };
  if (next.d !== t) {
    next.d = t;
    next.c = 0;
  }
  next.c = (next.c || 0) + 1;
  let unlockedToday = false;
  let hist = LS.get<string[]>('sh', []);
  if (next.c === 5 && next.l !== t) {
    next.n = next.l === yesterdayKey() ? (next.n || 0) + 1 : 1;
    next.l = t;
    unlockedToday = true;
    if (!hist.includes(t)) {
      hist = [...hist, t].slice(-90);
      LS.set('sh', hist);
    }
  }
  LS.set('sd', next);
  return {
    streak: computeStreak(next),
    unlockedToday,
    streakData: next,
    streakHistory: hist,
  };
}

export function applyTheme(theme: ThemeMode): void {
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', theme === 'dark' ? '#0C0D10' : '#F8F7F4');
  }
}

export function getInitialTheme(): ThemeMode {
  const saved = LS.get<string | null>('theme', null);
  return saved === 'light' ? 'light' : 'dark';
}
