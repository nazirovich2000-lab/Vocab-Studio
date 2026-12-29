import React from 'react';
import { BookOpen, Gamepad2, Layers, Map, PenLine, ShieldCheck } from 'lucide-react';
import { ARTICLES, CORE_WORDS, EXAM_PREP, GRAMMAR_BANK, IDIOMS_QUIZ, VOCAB_BOOK } from '../data';
import { isSupabaseConfigured } from '../lib/supabase';
import { ALLOW_GUEST_ACCESS, WelcomePage } from '../lib/welcomeRoute';

interface WelcomeViewProps {
  page: WelcomePage;
  authBusy: boolean;
  authError: string | null;
  onGoogleSignIn: () => void;
  onNavigate: (page: WelcomePage) => void;
  onContinueAsGuest: () => void;
}

const countGrammar = () => {
  const sum = (rec: Record<string, unknown[]>) => Object.values(rec).reduce((a, l) => a + l.length, 0);
  let n = sum(IDIOMS_QUIZ as Record<string, unknown[]>) + sum(EXAM_PREP as Record<string, unknown[]>);
  for (const lv of Object.values(GRAMMAR_BANK)) n += sum(lv as Record<string, unknown[]>);
  return n;
};

const fmt = (n: number) => n.toLocaleString('en-US');

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8l4-3.1z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z" />
    </svg>
  );
}

function Brand({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-2.5" aria-label="VocabStudio home">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--mango)] font-display text-[17px] font-extrabold text-[#1b1330]">
        V
      </span>
      <span className="font-display text-[20px] font-extrabold text-[var(--text-primary)]">VocabStudio</span>
    </button>
  );
}

const rise = (i: number): React.CSSProperties => ({ animationDelay: `${i * 90}ms` });

function Landing({ onNavigate, onContinueAsGuest }: Pick<WelcomeViewProps, 'onNavigate' | 'onContinueAsGuest'>) {
  const words = VOCAB_BOOK.length + CORE_WORDS.length;
  const features = [
    { icon: Map, title: 'Vocabulary roadmap', text: 'Follow organised word sets step by step and watch your progress grow.' },
    { icon: Layers, title: 'Flashcards & quizzes', text: 'Practise each set with flashcards, quick quizzes and 60-second sprints.' },
    { icon: BookOpen, title: 'Reading & articles', text: 'See your words in context with reading passages and articles.' },
    { icon: PenLine, title: 'Grammar practice', text: 'Train Easy, Medium and Hard questions in short, focused parts.' },
    { icon: Gamepad2, title: 'Games & daily streak', text: 'Stay motivated with games and a streak that rewards daily practice.' },
  ];
  return (
    <div className="mx-auto w-full max-w-[1080px] px-5 pb-16 sm:px-8">
      <header className="flex items-center justify-between py-5 welcome-rise">
        <Brand onClick={() => onNavigate('landing')} />
        <button
          type="button"
          onClick={() => onNavigate('signin')}
          className="btn-tactile btn-surface inline-flex h-[40px] items-center px-5 text-[14px]"
        >
          Sign In
        </button>
      </header>

      <section className="grid items-center gap-10 py-10 sm:py-16 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-6">
          <p className="welcome-rise text-[13px] font-extrabold uppercase tracking-[0.14em] text-[var(--mango)]" style={rise(0)}>
            VocabStudio
          </p>
          <h1
            className="welcome-rise font-display text-[40px] font-extrabold leading-[1.05] text-[var(--text-primary)] sm:text-[56px]"
            style={rise(1)}
          >
            Build Your Vocabulary. <span className="text-[var(--mango)]">Improve Your English.</span>
          </h1>
          <p className="welcome-rise max-w-[520px] text-[16.5px] leading-relaxed text-[var(--text-secondary)]" style={rise(2)}>
            Learn, discover, and master English vocabulary through organized resources, useful videos, and engaging
            learning tools.
          </p>
          <div className="welcome-rise flex flex-wrap items-center gap-3" style={rise(3)}>
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="btn-tactile btn-mango inline-flex h-[52px] items-center px-8 text-[16px]"
            >
              Get Started
            </button>
            <button
              type="button"
              onClick={() => onNavigate('signin')}
              className="btn-tactile btn-surface inline-flex h-[52px] items-center px-7 text-[16px]"
            >
              Sign In
            </button>
          </div>
          {ALLOW_GUEST_ACCESS && (
            <button
              type="button"
              onClick={onContinueAsGuest}
              className="welcome-rise text-[13.5px] font-bold text-[var(--text-muted)] underline-offset-4 hover:underline"
              style={rise(4)}
            >
              Continue without an account
            </button>
          )}
        </div>

        {/* Example card: a real word from the app, shown as an illustration */}
        <div className="welcome-rise mx-auto w-full max-w-[380px]" style={rise(2)} aria-hidden="true">
          <div className="sticker-card space-y-5 p-7">
            <div className="flex items-center justify-between text-[11.5px] font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
              <span>Example flashcard</span>
              <span className="rounded-full border-2 border-[var(--border-hairline)] px-2.5 py-0.5">Set 4</span>
            </div>
            <div className="font-display text-[38px] font-extrabold text-[var(--text-primary)]">Tenacity</div>
            <p className="text-[16px] text-[var(--text-secondary)]">Persistence, determination</p>
            <p className="border-t-2 border-dashed border-[var(--border-hairline)] pt-4 text-[14px] italic text-[var(--text-muted)]">
              “His tenacity in building a treehouse was admirable.”
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-6 py-8" aria-labelledby="offer-title">
        <h2 id="offer-title" className="welcome-rise font-display text-[26px] font-extrabold text-[var(--text-primary)] sm:text-[30px]">
          What you can do on VocabStudio
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => {
            const Icon = f.icon;
            return (
              <li key={f.title} className="welcome-rise sticker-card space-y-2.5 p-5" style={rise(i)}>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--mango)] text-[#1b1330]">
                  <Icon className="h-5 w-5" strokeWidth={2.4} />
                </span>
                <h3 className="font-display text-[18px] font-extrabold text-[var(--text-primary)]">{f.title}</h3>
                <p className="text-[14px] leading-relaxed text-[var(--text-secondary)]">{f.text}</p>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="welcome-rise py-6">
        <p className="text-center text-[14px] font-bold text-[var(--text-secondary)]">
          Inside: {fmt(words)} vocabulary words · {fmt(ARTICLES.length)} articles · {fmt(countGrammar())} grammar
          questions
        </p>
      </section>

      <section className="welcome-rise sticker-card flex flex-col items-center gap-4 p-8 text-center">
        <h2 className="font-display text-[24px] font-extrabold text-[var(--text-primary)]">Ready to begin?</h2>
        <p className="max-w-[460px] text-[14.5px] text-[var(--text-secondary)]">
          Create your free account with Google in a few seconds and keep your streak on every device.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('register')}
          className="btn-tactile btn-mango inline-flex h-[50px] items-center px-8 text-[15.5px]"
        >
          Get Started
        </button>
      </section>

      <footer className="pt-10 text-center text-[12.5px] text-[var(--text-muted)]">
        <a href="privacy.html" className="underline-offset-4 hover:underline">
          Privacy Policy
        </a>
      </footer>
    </div>
  );
}

function AuthCard({
  page,
  authBusy,
  authError,
  onGoogleSignIn,
  onNavigate,
  onContinueAsGuest,
}: WelcomeViewProps) {
  const isRegister = page === 'register';
  const bullets = [
    'Follow the vocabulary roadmap, one set at a time',
    'Practise with flashcards, quizzes and games',
    'Read articles and passages that use your words',
    'Drill grammar and keep a daily streak',
  ];
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[560px] flex-col px-5 pb-10 sm:px-8">
      <header className="flex items-center justify-between py-5 welcome-rise">
        <Brand onClick={() => onNavigate('landing')} />
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="text-[13.5px] font-bold text-[var(--text-muted)] hover:underline"
        >
          Back
        </button>
      </header>

      <main className="welcome-rise sticker-card my-auto space-y-6 p-6 sm:p-8" style={rise(1)}>
        {isRegister ? (
          <>
            <div className="space-y-3">
              <h1 className="font-display text-[30px] font-extrabold leading-tight text-[var(--text-primary)] sm:text-[34px]">
                Welcome to VocabStudio!
              </h1>
              <p className="text-[15px] leading-relaxed text-[var(--text-secondary)]">
                VocabStudio is a platform designed to help you improve your English vocabulary and learning experience.
                Explore vocabulary sets, practise with flashcards and quizzes, read articles, and develop your English
                skills at your own pace.
              </p>
            </div>
            <ul className="space-y-2">
              {bullets.map((b) => (
                <li key={b} className="flex items-start gap-2.5 text-[14px] text-[var(--text-primary)]">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--mango)] text-[11px] font-extrabold text-[#1b1330]">
                    ✓
                  </span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="space-y-3">
            <h1 className="font-display text-[30px] font-extrabold leading-tight text-[var(--text-primary)] sm:text-[34px]">
              Welcome back
            </h1>
            <p className="text-[15px] leading-relaxed text-[var(--text-secondary)]">
              Sign in to continue where you left off. Your streak and account stay in sync.
            </p>
          </div>
        )}

        <div className="space-y-3">
          <button
            type="button"
            onClick={onGoogleSignIn}
            disabled={authBusy || !isSupabaseConfigured}
            className="btn-tactile btn-surface inline-flex h-[52px] w-full items-center justify-center gap-3 text-[15.5px] disabled:opacity-60"
          >
            <GoogleMark />
            <span>{authBusy ? 'Opening Google…' : 'Continue with Google'}</span>
          </button>
          {!isSupabaseConfigured && (
            <p className="text-center text-[13px] font-bold text-[var(--coral)]">Sign-in is not available right now.</p>
          )}
          {authError && <p className="text-center text-[13px] font-bold text-[var(--coral)]">{authError}</p>}
          <p className="flex items-start justify-center gap-1.5 text-center text-[12.5px] leading-snug text-[var(--text-muted)]">
            <ShieldCheck className="mt-px h-3.5 w-3.5 shrink-0" strokeWidth={2.3} />
            <span>
              No password needed. We use your Google name and email only to create your account and sync your streak.{' '}
              <a href="privacy.html" className="underline underline-offset-2">
                Privacy Policy
              </a>
            </span>
          </p>
        </div>

        <p className="border-t-2 border-dashed border-[var(--border-hairline)] pt-5 text-center text-[14px] text-[var(--text-secondary)]">
          {isRegister ? 'Already have an account? ' : 'New to VocabStudio? '}
          <button
            type="button"
            onClick={() => onNavigate(isRegister ? 'signin' : 'register')}
            className="font-extrabold text-[var(--mango)] hover:underline"
          >
            {isRegister ? 'Sign in' : 'Create an account'}
          </button>
        </p>
      </main>

      {ALLOW_GUEST_ACCESS && (
        <button
          type="button"
          onClick={onContinueAsGuest}
          className="mt-5 self-center text-[13px] font-bold text-[var(--text-muted)] underline-offset-4 hover:underline"
        >
          Continue without an account
        </button>
      )}
    </div>
  );
}

export function WelcomeView(props: WelcomeViewProps) {
  return (
    <div className="relative min-h-screen overflow-x-hidden text-[var(--text-primary)]">
      <div
        className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[900px] -translate-x-1/2 rounded-full opacity-[0.16] blur-[110px]"
        style={{ background: 'var(--mango)' }}
        aria-hidden="true"
      />
      <div className="relative">
        {props.page === 'landing' ? (
          <Landing onNavigate={props.onNavigate} onContinueAsGuest={props.onContinueAsGuest} />
        ) : (
          <AuthCard {...props} />
        )}
      </div>
    </div>
  );
}
