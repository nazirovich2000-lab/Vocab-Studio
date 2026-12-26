import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { StreakData } from '../types';

export const SUPABASE_PROJECT_REF = 'hkgtojaobulpahmnzaik';
const DEFAULT_SUPABASE_URL = `https://${SUPABASE_PROJECT_REF}.supabase.co`;
const DEFAULT_REDIRECT_URL = 'https://www.vocabstudio.live';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_HISTORY_DAYS = 90;

export function sanitizeSafeHttpUrl(raw: unknown): string {
  if (typeof raw !== 'string' || !raw.trim()) return '';
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

function getValidatedHttpsUrl(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string' || !raw.trim()) return fallback;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'https:') {
      return parsed.toString().replace(/\/$/, '');
    }
    return fallback;
  } catch {
    return fallback;
  }
}

function getAnonKey(): string {
  const raw = typeof import.meta.env.VITE_SUPABASE_ANON_KEY === 'string'
    ? import.meta.env.VITE_SUPABASE_ANON_KEY.trim()
    : '';
  if (!raw || raw === 'MY_SUPABASE_ANON_KEY' || raw.includes('placeholder')) {
    return '';
  }
  return raw;
}

export const SUPABASE_URL = getValidatedHttpsUrl(
  import.meta.env.VITE_SUPABASE_URL,
  DEFAULT_SUPABASE_URL,
);
export const SUPABASE_REDIRECT_URL = getValidatedHttpsUrl(
  import.meta.env.VITE_SUPABASE_REDIRECT_URL,
  DEFAULT_REDIRECT_URL,
);
const SUPABASE_ANON_KEY = getAnonKey();

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export async function signInWithGoogle(): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) {
    return {
      ok: false,
      error: `Set VITE_SUPABASE_ANON_KEY for project ${SUPABASE_PROJECT_REF} to enable Google sign-in.`,
    };
  }
  try {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: SUPABASE_REDIRECT_URL,
      },
    });
    if (error) {
      return { ok: false, error: 'Could not start Google sign-in. Please try again.' };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Network error starting Google sign-in. Please try again.' };
  }
}

export async function signOutSupabase(): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: true };
  try {
    const { error } = await supabase.auth.signOut();
    if (error) {
      return { ok: false, error: 'Could not sign out cleanly. Please try again.' };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Network error signing out. Please try again.' };
  }
}

export function sanitizeStreakData(raw: unknown): StreakData {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const obj = raw as Record<string, unknown>;
  const out: StreakData = {};
  if (typeof obj.d === 'string' && DATE_RE.test(obj.d)) out.d = obj.d;
  if (typeof obj.l === 'string' && DATE_RE.test(obj.l)) out.l = obj.l;
  if (typeof obj.c === 'number' && Number.isFinite(obj.c) && obj.c >= 0) {
    out.c = Math.floor(obj.c);
  }
  if (typeof obj.n === 'number' && Number.isFinite(obj.n) && obj.n >= 0) {
    out.n = Math.floor(obj.n);
  }
  return out;
}

export function sanitizeStreakHistory(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const unique = new Set<string>();
  for (const item of raw) {
    if (typeof item === 'string' && DATE_RE.test(item)) {
      unique.add(item);
    }
  }
  return Array.from(unique).sort().slice(-MAX_HISTORY_DAYS);
}

export function mergeStreakState(
  localSd: StreakData,
  localSh: string[],
  remoteSd: StreakData,
  remoteSh: string[],
): { sd: StreakData; sh: string[]; localIsNewer: boolean } {
  const mergedHistory = sanitizeStreakHistory([...localSh, ...remoteSh]);

  const lLocal = localSd.l ?? '';
  const lRemote = remoteSd.l ?? '';
  const nLocal = localSd.n ?? 0;
  const nRemote = remoteSd.n ?? 0;

  let mergedL: string | undefined;
  let mergedN = 0;

  if (lLocal > lRemote) {
    mergedL = lLocal || undefined;
    mergedN = nLocal;
  } else if (lRemote > lLocal) {
    mergedL = lRemote || undefined;
    mergedN = nRemote;
  } else if (lLocal) {
    mergedL = lLocal;
    mergedN = Math.max(nLocal, nRemote);
  }

  const dLocal = localSd.d ?? '';
  const dRemote = remoteSd.d ?? '';
  let mergedD: string | undefined;
  let mergedC = 0;

  if (dLocal > dRemote) {
    mergedD = dLocal || undefined;
    mergedC = localSd.c ?? 0;
  } else if (dRemote > dLocal) {
    mergedD = dRemote || undefined;
    mergedC = remoteSd.c ?? 0;
  } else if (dLocal) {
    mergedD = dLocal;
    mergedC = Math.max(localSd.c ?? 0, remoteSd.c ?? 0);
  }

  const sd: StreakData = {
    ...(mergedD ? { d: mergedD } : {}),
    ...(mergedC > 0 ? { c: mergedC } : {}),
    ...(mergedL ? { l: mergedL } : {}),
    ...(mergedN > 0 ? { n: mergedN } : {}),
  };

  const localIsNewer =
    mergedHistory.length > sanitizeStreakHistory(remoteSh).length ||
    (sd.l ?? '') > lRemote ||
    (sd.n ?? 0) > nRemote ||
    (sd.d ?? '') > dRemote ||
    ((sd.d ?? '') === dRemote && (sd.c ?? 0) > (remoteSd.c ?? 0));

  return { sd, sh: mergedHistory, localIsNewer };
}

export async function fetchRemoteStreak(
  userId: string,
): Promise<{ sd: StreakData; sh: string[] } | null> {
  if (!supabase || !userId) return null;
  try {
    const { data, error } = await supabase
      .from('user_streaks')
      .select('streak_data, streak_history')
      .eq('user_id', userId)
      .maybeSingle();

    if (error || !data) return null;
    return {
      sd: sanitizeStreakData(data.streak_data),
      sh: sanitizeStreakHistory(data.streak_history),
    };
  } catch {
    return null;
  }
}

export async function pushRemoteStreak(
  userId: string,
  sd: StreakData,
  sh: string[],
): Promise<boolean> {
  if (!supabase || !userId) return false;
  try {
    const safeSd = sanitizeStreakData(sd);
    const safeSh = sanitizeStreakHistory(sh);
    const { error } = await supabase.from('user_streaks').upsert(
      {
        user_id: userId,
        streak_data: safeSd,
        streak_history: safeSh,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' },
    );
    return !error;
  } catch {
    return false;
  }
}
