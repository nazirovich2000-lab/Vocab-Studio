import { createClient, SupabaseClient, type User } from '@supabase/supabase-js';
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

// ---------------------------------------------------------------------------
// Feedback + Creator dashboard data.
// Public visitors can INSERT only. Reading/updating/deleting is allowed only for the
// owner, enforced by Row Level Security in the database (see supabase/schema.sql).
// ---------------------------------------------------------------------------
export const OWNER_EMAIL = 'nazirovich2000@gmail.com';

export type FeedbackCategory =
  | 'general'
  | 'suggestion'
  | 'complaint'
  | 'bug'
  | 'feature'
  | 'improvement'
  | 'other';

export const FEEDBACK_CATEGORIES: { id: FeedbackCategory; label: string }[] = [
  { id: 'general', label: 'General feedback' },
  { id: 'suggestion', label: 'Suggestion' },
  { id: 'complaint', label: 'Complaint' },
  { id: 'bug', label: 'Bug report' },
  { id: 'feature', label: 'Feature request' },
  { id: 'improvement', label: 'Website improvement idea' },
  { id: 'other', label: 'Other' },
];

export function categoryLabel(id: string): string {
  return FEEDBACK_CATEGORIES.find((c) => c.id === id)?.label ?? id;
}

export interface FeedbackRow {
  id: string;
  created_at: string;
  category: FeedbackCategory;
  message: string;
  name: string | null;
  sender_email: string | null;
  is_read: boolean;
}

export interface FeedbackStats {
  total: number;
  unread: number;
  bug: number;
  feature: number;
}

/** UI hint only. The real access check happens in the database. */
export function isOwnerUser(user: User | null): boolean {
  return Boolean(user?.email && user.email.toLowerCase() === OWNER_EMAIL);
}

export async function submitFeedback(input: {
  category: FeedbackCategory;
  message: string;
  name: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Feedback is not available right now.' };
  const message = input.message.trim();
  if (message.length < 3) return { ok: false, error: 'Please write a little more.' };
  if (message.length > 2000) return { ok: false, error: 'Message is too long (max 2000 characters).' };
  const { error } = await supabase.from('feedback').insert({
    category: input.category,
    message,
    name: input.name.trim().slice(0, 80) || null,
  });
  if (error) {
    if (String(error.message).includes('rate_limited')) {
      return { ok: false, error: 'You are sending messages too quickly. Please try again in a few minutes.' };
    }
    return { ok: false, error: 'Could not send. Please try again in a moment.' };
  }
  return { ok: true };
}

export async function fetchFeedback(): Promise<{ rows: FeedbackRow[]; error?: string }> {
  if (!supabase) return { rows: [], error: 'Not connected.' };
  const { data, error } = await supabase
    .from('feedback')
    .select('id, created_at, category, message, name, sender_email, is_read')
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) return { rows: [], error: 'Could not load messages.' };
  return { rows: (data ?? []) as FeedbackRow[] };
}

export async function fetchFeedbackStats(): Promise<FeedbackStats | null> {
  if (!supabase) return null;
  const client = supabase;
  const count = async (apply?: (q: any) => any): Promise<number> => {
    let q: any = client.from('feedback').select('id', { count: 'exact', head: true });
    if (apply) q = apply(q);
    const { count: c, error } = await q;
    if (error) throw error;
    return c ?? 0;
  };
  try {
    const [total, unread, bug, feature] = await Promise.all([
      count(),
      count((q) => q.eq('is_read', false)),
      count((q) => q.eq('category', 'bug')),
      count((q) => q.eq('category', 'feature')),
    ]);
    return { total, unread, bug, feature };
  } catch {
    return null;
  }
}

export async function setFeedbackRead(id: string, isRead: boolean): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.from('feedback').update({ is_read: isRead }).eq('id', id);
  return !error;
}

export async function deleteFeedback(id: string): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.from('feedback').delete().eq('id', id);
  return !error;
}
