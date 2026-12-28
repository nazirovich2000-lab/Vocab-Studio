import React, { useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { Camera, Cloud, LogOut, Moon, RotateCcw, Sun } from 'lucide-react';
import { sanitizeSafeHttpUrl } from '../lib/supabase';
import { ThemeMode } from '../types';

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

interface ProfileViewProps {
  userName: string;
  userGoal: string;
  avatar: string;
  theme: ThemeMode;
  knownCoreCount: number;
  bdoneCount: number;
  bestSat: number;
  bestGeneral: number;
  streak: number;
  authUser: User | null;
  authConfigured: boolean;
  authBusy: boolean;
  authError: string | null;
  onGoogleSignIn: () => void;
  onSignOut: () => void;
  onUpdateName: (name: string) => void;
  onUpdateGoal: (goal: string) => void;
  onUpdateAvatar: (dataUrl: string) => void;
  onChangeTheme: (theme: ThemeMode) => void;
  onResetAllProgress: () => void;
  isOwner: boolean;
  onOpenFeedback: () => void;
  onOpenCreator: () => void;
}

export function ProfileView({
  userName,
  userGoal,
  avatar,
  theme,
  knownCoreCount,
  bdoneCount,
  bestSat,
  bestGeneral,
  streak,
  authUser,
  authConfigured,
  authBusy,
  authError,
  onGoogleSignIn,
  onSignOut,
  onUpdateName,
  onUpdateGoal,
  onUpdateAvatar,
  onChangeTheme,
  onResetAllProgress,
  isOwner,
  onOpenFeedback,
  onOpenCreator,
}: ProfileViewProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const initials = (userName.trim() || 'F')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  const authAvatarUrl = sanitizeSafeHttpUrl(authUser?.user_metadata?.avatar_url);
  const authDisplayName =
    typeof authUser?.user_metadata?.full_name === 'string' && authUser.user_metadata.full_name.trim()
      ? authUser.user_metadata.full_name.trim()
      : authUser?.email ?? 'Google Account';

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 200;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        onUpdateAvatar(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const stats = [
    { label: 'Coins earned', value: knownCoreCount * 10, color: 'var(--mango)', soft: 'var(--mango-soft)', border: 'var(--mango-border)' },
    { label: 'Core words known', value: knownCoreCount, color: 'var(--mint)', soft: 'var(--mint-soft)', border: 'var(--mint-border)' },
    { label: 'Vocabook mastered', value: bdoneCount, color: 'var(--sky)', soft: 'var(--sky-soft)', border: 'var(--sky-border)' },
    { label: 'Best SAT sprint', value: bestSat, color: 'var(--coral)', soft: 'var(--coral-soft)', border: 'var(--coral-border)' },
    { label: 'Best General sprint', value: bestGeneral, color: 'var(--grape)', soft: 'var(--grape-soft)', border: 'var(--grape-border)' },
    { label: 'Day streak', value: streak, color: 'var(--mango)', soft: 'var(--mango-soft)', border: 'var(--mango-border)' },
  ];

  return (
    <div className="quiet-enter mx-auto max-w-[780px] space-y-8">
      <header className="space-y-1.5">
        <p className="text-[12px] font-extrabold uppercase tracking-[0.12em] text-[var(--mango)]">
          Sticker Card &amp; Settings
        </p>
        <h1 className="font-display text-[clamp(2.1rem,4.2vw,2.8rem)] font-extrabold leading-[1.08] text-[var(--text-primary)]">
          Profile
        </h1>
      </header>

      {/* Identity Sticker */}
      <section className="relative sticker-card p-6 sm:p-7 space-y-6">
        <span className="washi-tape" aria-hidden="true" />
        <div className="flex flex-wrap items-center gap-5">
          <div className="relative">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              aria-label="Upload profile photo"
              className="group relative h-[84px] w-[84px] overflow-hidden rounded-[24px] border-[3px] border-[var(--mango)] bg-[var(--mango-soft)] flex items-center justify-center shadow-[0_5px_0_var(--mango-lip)] -rotate-2 hover:rotate-0 transition-transform"
            >
              {avatar ? (
                <img src={avatar} alt={userName} className="h-full w-full object-cover" />
              ) : (
                <span className="font-display text-[30px] font-extrabold text-[var(--mango)]">
                  {initials}
                </span>
              )}
              <span className="absolute inset-0 flex items-center justify-center bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity">
                <Camera className="h-5 w-5 text-white" strokeWidth={2.2} />
              </span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          <div className="space-y-1">
            <h2 className="font-display text-[28px] font-extrabold leading-tight text-[var(--text-primary)]">
              {userName || 'Friend'}
            </h2>
            <p className="text-[14px] font-bold text-[var(--text-secondary)]">
              Aiming for{' '}
              <span className="tabular-nums rounded-full border border-[var(--mint-border)] bg-[var(--mint-soft)] px-2.5 py-0.5 text-[var(--mint)]">
                {userGoal || '1500+'}
              </span>
            </p>
            <div className="flex items-center gap-3 pt-1 text-[12.5px] font-extrabold">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="text-[var(--mango)] hover:underline"
              >
                Change photo
              </button>
              {avatar && (
                <button
                  type="button"
                  onClick={() => onUpdateAvatar('')}
                  className="text-[var(--text-muted)] hover:text-[var(--coral)]"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-5 border-t-2 border-dashed border-[var(--border-hairline)]">
          <label className="space-y-1.5">
            <span className="block text-[12.5px] font-extrabold text-[var(--text-secondary)]">
              Display name
            </span>
            <input
              type="text"
              value={userName}
              onChange={(e) => onUpdateName(e.target.value)}
              placeholder="Your name"
              className="h-[44px] w-full rounded-[14px] border-2 border-[var(--border-hairline)] bg-[var(--bg-canvas-deep)] px-4 text-[14.5px] font-bold text-[var(--text-primary)] focus:border-[var(--mango)] focus:outline-none"
            />
          </label>

          <label className="space-y-1.5">
            <span className="block text-[12.5px] font-extrabold text-[var(--text-secondary)]">
              Target SAT score
            </span>
            <input
              type="text"
              value={userGoal}
              onChange={(e) => onUpdateGoal(e.target.value)}
              placeholder="1500+"
              className="h-[44px] w-full rounded-[14px] border-2 border-[var(--border-hairline)] bg-[var(--bg-canvas-deep)] px-4 text-[14.5px] font-bold text-[var(--text-primary)] tabular-nums focus:border-[var(--mango)] focus:outline-none"
            />
          </label>
        </div>
      </section>

      {/* Account & Streak Sync */}
      <section className="sticker-card p-6 sm:p-7 space-y-4 border-[var(--sky-border)]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5 min-w-0">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] border-2 border-white/20 bg-[var(--sky)] text-[var(--sky-ink)] shadow-[0_4px_0_var(--sky-lip)]">
              <Cloud className="h-5 w-5" strokeWidth={2.4} />
            </span>
            <div className="min-w-0 space-y-0.5">
              <h2 className="font-display text-[21px] font-extrabold leading-tight text-[var(--text-primary)]">
                Streak Sync
              </h2>
              <p className="text-[13.5px] text-[var(--text-secondary)]">
                {authUser
                  ? 'Your daily streak syncs automatically and stays backed up on this device.'
                  : 'Sign in with Google to back up your streak across devices. Local progress stays saved either way.'}
              </p>
            </div>
          </div>

          {authUser ? (
            <button
              type="button"
              disabled={authBusy}
              onClick={onSignOut}
              className="btn-tactile btn-surface inline-flex h-[46px] shrink-0 items-center justify-center gap-2 px-5 text-[14px] disabled:opacity-50 whitespace-nowrap"
            >
              <LogOut className="h-4 w-4" strokeWidth={2.3} />
              <span>{authBusy ? 'Signing out...' : 'Sign out'}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={authBusy}
              onClick={onGoogleSignIn}
              className="btn-tactile inline-flex h-[48px] shrink-0 items-center justify-center gap-2.5 border-2 border-[#E4DEC9] bg-white px-5 text-[14.5px] text-[#1F1A24] shadow-[0_4px_0_#C8BEA8] hover:bg-[#FAF7F0] active:shadow-[0_1px_0_#C8BEA8] disabled:opacity-50 whitespace-nowrap"
            >
              <GoogleMark />
              <span>{authBusy ? 'Connecting...' : 'Sign in with Google'}</span>
            </button>
          )}
        </div>

        {authUser && (
          <div className="flex flex-wrap items-center gap-3 rounded-[16px] border-2 border-[var(--mint-border)] bg-[var(--mint-soft)] px-4 py-3">
            {authAvatarUrl ? (
              <img
                src={authAvatarUrl}
                alt={authDisplayName}
                className="h-9 w-9 rounded-full border-2 border-[var(--mint)] object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--mint)] text-[14px] font-extrabold text-[var(--mint-ink)]">
                {authDisplayName.slice(0, 1).toUpperCase()}
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-[14px] font-extrabold text-[var(--text-primary)]">
                {authDisplayName}
              </p>
              {authUser.email && authDisplayName !== authUser.email && (
                <p className="truncate text-[12.5px] font-medium text-[var(--text-secondary)]">
                  {authUser.email}
                </p>
              )}
            </div>
          </div>
        )}

        {authError && (
          <p
            role="alert"
            className="rounded-[14px] border-2 border-[var(--coral-border)] bg-[var(--coral-soft)] px-4 py-2.5 text-[13px] font-bold text-[var(--coral)]"
          >
            {authError}
          </p>
        )}

        {!authUser && !authConfigured && !authError && (
          <p className="text-[12.5px] font-semibold text-[var(--text-muted)]">
            Running in local-only mode until Supabase is connected.
          </p>
        )}
      </section>

      {/* Colorful 2x3 Stats Sticker Grid */}
      <section className="space-y-3">
        <h2 className="font-display text-[22px] font-extrabold text-[var(--text-primary)]">
          High scores &amp; totals
        </h2>
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3">
          {stats.map((s) => (
            <div
              key={s.label}
              className="sticker-card p-5 space-y-1.5"
              style={{ borderColor: s.border, backgroundColor: s.soft }}
            >
              <p className="text-[12px] font-extrabold text-[var(--text-secondary)]">{s.label}</p>
              <p
                className="font-display tabular-nums text-[34px] font-extrabold leading-none"
                style={{ color: s.color }}
              >
                {s.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Feedback */}
      <section className="sticker-card space-y-3 p-6">
        <div className="space-y-0.5">
          <h3 className="font-display text-[20px] font-extrabold text-[var(--text-primary)]">Feedback</h3>
          <p className="text-[13.5px] text-[var(--text-secondary)]">
            Share an idea, report a problem, or just say hi. Your message goes straight to the creator.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onOpenFeedback}
            className="btn-tactile btn-mango inline-flex h-[42px] items-center px-5 text-[14px]"
          >
            💬 Send feedback
          </button>
          {isOwner && (
            <button
              type="button"
              onClick={onOpenCreator}
              className="btn-tactile btn-surface inline-flex h-[42px] items-center px-5 text-[14px]"
            >
              🛠️ Creator dashboard
            </button>
          )}
        </div>
      </section>

      {/* Appearance & Reset */}
      <section className="sticker-card divide-y-2 divide-dashed divide-[var(--border-hairline)]">
        <div className="flex flex-wrap items-center justify-between gap-4 p-6">
          <div className="space-y-0.5">
            <h3 className="font-display text-[20px] font-extrabold text-[var(--text-primary)]">
              Appearance
            </h3>
            <p className="text-[13.5px] text-[var(--text-secondary)]">
              Pick between warm twilight arcade or cream sticker notebook.
            </p>
          </div>
          <div className="inline-flex rounded-[15px] border-2 border-[var(--border-hairline)] bg-[var(--bg-canvas-deep)] p-1">
            <button
              type="button"
              onClick={() => onChangeTheme('dark')}
              className={`inline-flex items-center gap-1.5 rounded-[11px] px-4 py-2 text-[13px] font-extrabold transition-all ${
                theme === 'dark'
                  ? 'bg-[var(--mango)] text-[var(--mango-ink)] shadow-[0_2px_0_var(--mango-lip)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Moon className="h-4 w-4" strokeWidth={2.4} />
              <span>Dark arcade</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTheme('light')}
              className={`inline-flex items-center gap-1.5 rounded-[11px] px-4 py-2 text-[13px] font-extrabold transition-all ${
                theme === 'light'
                  ? 'bg-[var(--mango)] text-[var(--mango-ink)] shadow-[0_2px_0_var(--mango-lip)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Sun className="h-4 w-4" strokeWidth={2.4} />
              <span>Warm paper</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 p-6">
          <div className="space-y-0.5">
            <h3 className="font-display text-[20px] font-extrabold text-[var(--text-primary)]">
              Reset word progress
            </h3>
            <p className="text-[13.5px] text-[var(--text-secondary)]">
              Clears mastered and tricky marks across Core Context and Vocabook.
            </p>
          </div>
          {confirmReset ? (
            <div className="inline-flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onResetAllProgress();
                  setConfirmReset(false);
                }}
                className="btn-tactile btn-coral h-[40px] px-4 text-[13px]"
              >
                Yes, reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="btn-tactile btn-surface h-[40px] px-4 text-[13px]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="btn-tactile btn-surface inline-flex h-[42px] items-center gap-1.5 px-4 text-[13.5px] text-[var(--coral)]"
            >
              <RotateCcw className="h-4 w-4" strokeWidth={2.3} />
              <span>Reset progress</span>
            </button>
          )}
        </div>
      </section>

      <p className="text-[12.5px] font-bold text-[var(--text-muted)]">
        {authUser
          ? 'Streak syncs with your Google account and stays saved on this device.'
          : 'Everything stays saved right here on your device.'}
      </p>
    </div>
  );
}
