import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { Shell } from './components/Shell';
import { Toast } from './components/Toast';
import { VOCAB_BOOK, CORE_WORDS, getSetIndices } from './data';
import {
  LS,
  applyTheme,
  computeStreak,
  getInitialTheme,
  recordStudyTick,
} from './lib/storage';
import {
  fetchRemoteStreak,
  isSupabaseConfigured,
  mergeStreakState,
  pushRemoteStreak,
  signInWithGoogle,
  signOutSupabase,
  supabase,
  isOwnerUser,
} from './lib/supabase';
import {
  FlashcardLaunch,
  GeneralWord,
  QuizLaunch,
  ReaderLaunch,
  StreakData,
  TabId,
  TaskItem,
  ThemeMode,
} from './types';
import { HomeView } from './views/HomeView';
import { RoadmapView } from './views/RoadmapView';
import { VocabookView } from './views/VocabookView';
import { CoreVocabView } from './views/CoreVocabView';
import { FlashcardSessionView } from './views/FlashcardSessionView';
import { ReaderQuizView } from './views/ReaderQuizView';
import { QuizSessionView } from './views/QuizSessionView';
import { GrammarView } from './views/GrammarView';
import { GamesView } from './views/GamesView';
import { TasksView } from './views/TasksView';
import { ProfileView } from './views/ProfileView';
import { FeedbackModal } from './components/FeedbackModal';
import { WelcomeView } from './views/WelcomeView';
import {
  ALLOW_GUEST_ACCESS,
  ENTERED_KEY,
  WelcomePage,
  parseWelcomeHash,
  welcomeHash,
} from './lib/welcomeRoute';
import { CreatorApp } from './creator/CreatorApp';
import { CreatorSection, creatorHash, parseCreatorHash } from './lib/creatorRoute';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [activeSetKey, setActiveSetKey] = useState<string | null>(null);
  const [coreVocabOpen, setCoreVocabOpen] = useState(false);
  const [coreReturnTab, setCoreReturnTab] = useState<TabId>('home');

  const [flashcardLaunch, setFlashcardLaunch] = useState<FlashcardLaunch | null>(null);
  const [readerLaunch, setReaderLaunch] = useState<ReaderLaunch | null>(null);
  const [quizLaunch, setQuizLaunch] = useState<QuizLaunch | null>(null);

  const [theme, setTheme] = useState<ThemeMode>(() => getInitialTheme());
  const [userName, setUserName] = useState<string>(() => LS.get<string>('name', 'Friend'));
  const [userGoal, setUserGoal] = useState<string>(() => LS.get<string>('goal', '1500+'));
  const [avatar, setAvatar] = useState<string>(() => LS.get<string>('avatar', ''));

  const [knownCore, setKnownCore] = useState<Set<number>>(
    () => new Set(LS.get<number[]>('known', [])),
  );
  const [toughCore, setToughCore] = useState<Set<number>>(
    () => new Set(LS.get<number[]>('tough', [])),
  );

  const [bdone, setBdone] = useState<Set<string>>(() => new Set(LS.get<string[]>('bk', [])));
  const [btough, setBtough] = useState<Set<string>>(() => new Set(LS.get<string[]>('bt', [])));
  const [bru, setBru] = useState<Record<string, string>>(
    () => LS.get<Record<string, string>>('bru', {}),
  );

  const [arRead, setArRead] = useState<Set<number>>(() => new Set(LS.get<number[]>('ar', [])));
  const [plan, setPlan] = useState<Record<number, TaskItem[]>>(
    () => LS.get<Record<number, TaskItem[]>>('plan', {}),
  );

  const [bestSat, setBestSat] = useState<number>(() => LS.get<number>('bests', 0));
  const [bestGeneral, setBestGeneral] = useState<number>(() => LS.get<number>('bestg', 0));
  const [extraGeneral] = useState<GeneralWord[]>(() => LS.get<GeneralWord[]>('xg', []));

  const [streak, setStreak] = useState<number>(() => computeStreak(LS.get<StreakData>('sd', {})));
  const [streakHistory, setStreakHistory] = useState<string[]>(() => LS.get<string[]>('sh', []));

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [welcomePage, setWelcomePage] = useState<WelcomePage | null>(() =>
    typeof window === 'undefined' ? null : parseWelcomeHash(window.location.hash),
  );
  const [entered, setEntered] = useState<boolean>(() => LS.get<boolean>(ENTERED_KEY, false));
  const [creatorSection, setCreatorSection] = useState<CreatorSection | null>(() =>
    typeof window === 'undefined' ? null : parseCreatorHash(window.location.hash),
  );
  const [authError, setAuthError] = useState<string | null>(null);
  const syncedUserRef = useRef<string | null>(null);

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
      toastTimerRef.current = null;
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const syncStreakForUser = useCallback(async (user: User) => {
    if (syncedUserRef.current === user.id) return;
    syncedUserRef.current = user.id;

    const localSd = LS.get<StreakData>('sd', {});
    const localSh = LS.get<string[]>('sh', []);
    const remote = await fetchRemoteStreak(user.id);

    if (!remote) {
      if (localSd.l || localSd.c || localSh.length > 0) {
        await pushRemoteStreak(user.id, localSd, localSh);
      }
      return;
    }

    const merged = mergeStreakState(localSd, localSh, remote.sd, remote.sh);
    LS.set('sd', merged.sd);
    LS.set('sh', merged.sh);
    setStreak(computeStreak(merged.sd));
    setStreakHistory(merged.sh);

    if (merged.localIsNewer) {
      await pushRemoteStreak(user.id, merged.sd, merged.sh);
    }
  }, []);

  useEffect(() => {
    if (!authUser) return;
    LS.set(ENTERED_KEY, true);
    setEntered(true);
    if (parseWelcomeHash(window.location.hash) !== null) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      setWelcomePage(null);
    }
  }, [authUser]);

  useEffect(() => {
    try {
      const ret = sessionStorage.getItem('vs_after_login');
      if (ret) {
        sessionStorage.removeItem('vs_after_login');
        if (ret.startsWith('#/creator')) window.location.hash = ret;
      }
    } catch {
      /* ignore */
    }
    const onHash = () => {
      setCreatorSection(parseCreatorHash(window.location.hash));
      setWelcomePage(parseWelcomeHash(window.location.hash));
    };
    window.addEventListener('hashchange', onHash);
    onHash();
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return;
    }
    let active = true;
    const client = supabase;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setAuthReady(true);
        const user = data.session?.user ?? null;
        setAuthUser(user);
        if (user) {
          void syncStreakForUser(user);
          // Ask the auth server whether this session is still valid (revoked / deleted users are signed out).
          void client.auth
            .getUser()
            .then(({ error }) => {
              if (!active || !error) return;
              const status = (error as { status?: number }).status;
              if (status === 401 || status === 403) {
                void client.auth.signOut();
                setAuthUser(null);
              }
            })
            .catch(() => {
              /* offline: keep the session, it will be checked next time */
            });
        }
      })
      .catch(() => {
        // Keep localStorage fallback silently on network issues
        if (active) setAuthReady(true);
      });

    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      const user = session?.user ?? null;
      setAuthUser(user);
      setAuthError(null);
      if (user) {
        if (event === 'SIGNED_IN') {
          syncedUserRef.current = null;
        }
        void syncStreakForUser(user);
      } else {
        syncedUserRef.current = null;
      }
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, [syncStreakForUser]);

  const handleGoogleSignIn = useCallback(async () => {
    setAuthError(null);
    setAuthBusy(true);
    const res = await signInWithGoogle();
    setAuthBusy(false);
    if (!res.ok) {
      setAuthError(res.error ?? 'Could not sign in with Google.');
      showToast(isSupabaseConfigured ? 'Google sign-in failed.' : 'Supabase key not set yet.');
    }
  }, [showToast]);

  const handleSignOut = useCallback(async () => {
    setAuthError(null);
    setAuthBusy(true);
    const res = await signOutSupabase();
    setAuthBusy(false);
    if (!res.ok) {
      setAuthError(res.error ?? 'Could not sign out.');
      return;
    }
    setAuthUser(null);
    syncedUserRef.current = null;
    showToast('Signed out. Local progress is still saved.');
  }, [showToast]);

  const triggerStudyTick = useCallback(() => {
    const res = recordStudyTick();
    setStreak(res.streak);
    if (res.unlockedToday) {
      setStreakHistory(res.streakHistory);
      showToast(`Streak extended to ${res.streak} ${res.streak === 1 ? 'day' : 'days'}.`);
    }
    if (authUser) {
      void pushRemoteStreak(authUser.id, res.streakData, res.streakHistory);
    }
  }, [showToast, authUser]);

  const handleSelectTab = (tab: TabId) => {
    setFlashcardLaunch(null);
    setReaderLaunch(null);
    setQuizLaunch(null);
    setCoreVocabOpen(false);
    setActiveTab(tab);
    if (tab !== 'vocabook') {
      setActiveSetKey(null);
    }
    window.scrollTo({ top: 0 });
  };

  const handleOpenSet = (book: number, setNum: number) => {
    setActiveSetKey(`${book}:${setNum}`);
    setCoreVocabOpen(false);
    setFlashcardLaunch(null);
    setReaderLaunch(null);
    setQuizLaunch(null);
    setActiveTab('vocabook');
    window.scrollTo({ top: 0 });
  };

  const handleOpenCoreVocab = (from: TabId) => {
    setCoreReturnTab(from);
    setCoreVocabOpen(true);
    window.scrollTo({ top: 0 });
  };

  const handleRateCoreWord = useCallback(
    (wordIndex: number, rating: 'bad' | 'unsure' | 'good') => {
      setKnownCore((prevKnown) => {
        const nextKnown = new Set(prevKnown);
        setToughCore((prevTough) => {
          const nextTough = new Set(prevTough);
          if (rating === 'good') {
            nextKnown.add(wordIndex);
            nextTough.delete(wordIndex);
          } else if (rating === 'bad') {
            nextKnown.delete(wordIndex);
            nextTough.add(wordIndex);
          } else {
            nextKnown.delete(wordIndex);
          }
          LS.set('tough', Array.from(nextTough));
          return nextTough;
        });
        LS.set('known', Array.from(nextKnown));
        return nextKnown;
      });
      triggerStudyTick();
    },
    [triggerStudyTick],
  );

  const handleResetCoreSection = useCallback(
    (indices: number[]) => {
      const idxSet = new Set(indices);
      setKnownCore((prev) => {
        const next = new Set(Array.from(prev).filter((i) => !idxSet.has(i)));
        LS.set('known', Array.from(next));
        return next;
      });
      setToughCore((prev) => {
        const next = new Set(Array.from(prev).filter((i) => !idxSet.has(i)));
        LS.set('tough', Array.from(next));
        return next;
      });
      showToast('Section progress reset.');
    },
    [showToast],
  );

  const handleRateBookWord = useCallback(
    (word: string, rating: 'bad' | 'unsure' | 'good') => {
      const lower = word.toLowerCase();
      setBdone((prevDone) => {
        const nextDone = new Set(prevDone);
        setBtough((prevTough) => {
          const nextTough = new Set(prevTough);
          if (rating === 'good') {
            nextDone.add(lower);
            nextTough.delete(lower);
          } else if (rating === 'bad') {
            nextDone.delete(lower);
            nextTough.add(lower);
            const dk = LS.get<Record<string, number>>('dk', {});
            dk[lower] = (dk[lower] ?? 0) + 1;
            LS.set('dk', dk);
          } else {
            nextDone.delete(lower);
          }
          LS.set('bt', Array.from(nextTough));
          return nextTough;
        });
        LS.set('bk', Array.from(nextDone));
        return nextDone;
      });
      triggerStudyTick();
    },
    [triggerStudyTick],
  );

  const handleToggleMastered = useCallback(
    (wordLower: string) => {
      setBdone((prev) => {
        const next = new Set(prev);
        if (next.has(wordLower)) {
          next.delete(wordLower);
        } else {
          next.add(wordLower);
          setBtough((prevT) => {
            const nextT = new Set(prevT);
            nextT.delete(wordLower);
            LS.set('bt', Array.from(nextT));
            return nextT;
          });
          triggerStudyTick();
        }
        LS.set('bk', Array.from(next));
        return next;
      });
    },
    [triggerStudyTick],
  );

  const handleRemoveRussian = useCallback(
    (book: number, setNum: number) => {
      const indices = getSetIndices(book, setNum);
      setBru((prev) => {
        const next = { ...prev };
        for (const i of indices) {
          delete next[VOCAB_BOOK[i].word.toLowerCase()];
        }
        LS.set('bru', next);
        return next;
      });
      showToast('Saved Russian translations cleared for this set.');
    },
    [showToast],
  );

  const handleToggleArticleRead = useCallback(
    (id: number) => {
      setArRead((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else {
          next.add(id);
          triggerStudyTick();
        }
        LS.set('ar', Array.from(next));
        return next;
      });
    },
    [triggerStudyTick],
  );

  const handleUpdatePlan = useCallback((next: Record<number, TaskItem[]>) => {
    setPlan(next);
    LS.set('plan', next);
  }, []);

  const handleUpdateBest = useCallback((kind: 'g' | 's', score: number) => {
    if (kind === 'g') {
      setBestGeneral(score);
      LS.set('bestg', score);
    } else {
      setBestSat(score);
      LS.set('bests', score);
    }
  }, []);

  const handleUpdateName = useCallback((val: string) => {
    setUserName(val);
    LS.set('name', val);
  }, []);

  const handleUpdateGoal = useCallback((val: string) => {
    setUserGoal(val);
    LS.set('goal', val);
  }, []);

  const handleUpdateAvatar = useCallback((val: string) => {
    setAvatar(val);
    LS.set('avatar', val);
  }, []);

  const handleChangeTheme = useCallback((next: ThemeMode) => {
    setTheme(next);
    LS.set('theme', next);
    applyTheme(next);
  }, []);

  const handleResetAllProgress = useCallback(() => {
    setKnownCore(new Set());
    setToughCore(new Set());
    setBdone(new Set());
    setBtough(new Set());
    LS.set('known', []);
    LS.set('tough', []);
    LS.set('bk', []);
    LS.set('bt', []);
    LS.set('dk', {});
    showToast('Word progress has been reset.');
  }, [showToast]);

  const inFocusSession = Boolean(flashcardLaunch || readerLaunch || quizLaunch);
  const masteredTotal = bdone.size + knownCore.size;
  const totalWords = VOCAB_BOOK.length + CORE_WORDS.length;

  const returnLabelMap: Record<TabId, string> = {
    home: 'Home',
    roadmap: 'Roadmap',
    vocabook: 'Vocabook',
    grammar: 'Grammar',
    games: 'Games',
    tasks: 'Tasks',
    profile: 'Profile',
  };

  const needsWelcome =
    !creatorSection && !authUser && (!ALLOW_GUEST_ACCESS || !entered || welcomePage !== null);
  if (needsWelcome) {
    if (!authReady) {
      return (
        <div className="flex min-h-screen items-center justify-center text-[14px] font-bold text-[var(--text-secondary)]">
          Loading…
        </div>
      );
    }
    return (
      <WelcomeView
        page={welcomePage ?? 'landing'}
        authBusy={authBusy}
        authError={authError}
        onGoogleSignIn={handleGoogleSignIn}
        onNavigate={(p) => {
          window.location.hash = welcomeHash(p);
          window.scrollTo({ top: 0 });
        }}
        onContinueAsGuest={() => {
          LS.set(ENTERED_KEY, true);
          setEntered(true);
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
          setWelcomePage(null);
        }}
      />
    );
  }

  if (creatorSection) {
    return (
      <CreatorApp
        section={creatorSection}
        authUser={authUser}
        authReady={authReady}
        authBusy={authBusy}
        authError={authError}
        onGoogleSignIn={handleGoogleSignIn}
        onSignOut={handleSignOut}
        onNavigate={(s) => {
          window.location.hash = creatorHash(s);
        }}
        onExit={() => {
          window.location.hash = '';
        }}
      />
    );
  }

  return (
    <>
      <Shell
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        streak={streak}
        masteredTotal={masteredTotal}
        totalWords={totalWords}
        hideChrome={inFocusSession}
      >
        {flashcardLaunch ? (
          <FlashcardSessionView
            launch={flashcardLaunch}
            bdone={bdone}
            btough={btough}
            bru={bru}
            onRateWord={handleRateBookWord}
            onExit={() => {
              const target = flashcardLaunch.returnTo;
              const retSet = flashcardLaunch.returnSetKey ?? null;
              setFlashcardLaunch(null);
              if (target === 'set' && retSet) {
                setActiveTab('vocabook');
                setActiveSetKey(retSet);
              } else if (target === 'home' || target === 'roadmap' || target === 'vocabook') {
                setActiveTab(target);
              }
            }}
          />
        ) : readerLaunch ? (
          <ReaderQuizView
            launch={readerLaunch}
            onComplete={triggerStudyTick}
            onExit={() => {
              const target = readerLaunch.returnTo;
              setReaderLaunch(null);
              if (target === 'roadmap') setActiveTab('roadmap');
              else setActiveTab('vocabook');
            }}
          />
        ) : quizLaunch ? (
          <QuizSessionView
            launch={quizLaunch}
            extraGeneral={extraGeneral}
            bestScore={quizLaunch.kind === 'g' ? bestGeneral : bestSat}
            onUpdateBest={handleUpdateBest}
            onStudyTick={triggerStudyTick}
            onExit={() => {
              const retTab = quizLaunch.returnTo;
              const retSet = quizLaunch.returnSetKey ?? null;
              setQuizLaunch(null);
              setActiveTab(retTab);
              if (retSet) setActiveSetKey(retSet);
            }}
          />
        ) : coreVocabOpen ? (
          <CoreVocabView
            known={knownCore}
            tough={toughCore}
            onRate={handleRateCoreWord}
            onResetSection={handleResetCoreSection}
            onBack={() => {
              setCoreVocabOpen(false);
              setActiveTab(coreReturnTab);
            }}
            returnLabel={returnLabelMap[coreReturnTab]}
          />
        ) : activeTab === 'home' ? (
          <HomeView
            userName={userName || 'Friend'}
            streak={streak}
            streakHistory={streakHistory}
            bdone={bdone}
            knownCore={knownCore}
            bestSat={bestSat}
            onContinueSet={handleOpenSet}
            onQuickQuiz={() => {
              setQuizLaunch({
                kind: 's',
                title: 'SAT Vocab Sprint',
                returnTo: 'home',
              });
              window.scrollTo({ top: 0 });
            }}
            onOpenCoreVocab={() => handleOpenCoreVocab('home')}
            onNavigate={handleSelectTab}
          />
        ) : activeTab === 'roadmap' ? (
          <RoadmapView bdone={bdone} onOpenSet={handleOpenSet} />
        ) : activeTab === 'vocabook' ? (
          <VocabookView
            bdone={bdone}
            bru={bru}
            activeSetKey={activeSetKey}
            onSelectSetKey={setActiveSetKey}
            onToggleMastered={handleToggleMastered}
            onRemoveRussian={handleRemoveRussian}
            onLaunchFlashcards={(launch) => {
              setFlashcardLaunch(launch);
              window.scrollTo({ top: 0 });
            }}
            onLaunchReader={(launch) => {
              setReaderLaunch(launch);
              window.scrollTo({ top: 0 });
            }}
            onLaunchQuiz={(setKeys, title, returnSetKey) => {
              setQuizLaunch({
                kind: 's',
                setKeys,
                title,
                returnTo: 'vocabook',
                returnSetKey,
              });
              window.scrollTo({ top: 0 });
            }}
            onOpenCoreVocab={() => handleOpenCoreVocab('vocabook')}
            onToast={showToast}
          />
        ) : activeTab === 'grammar' ? (
          <GrammarView onStudyTick={triggerStudyTick} />
        ) : activeTab === 'games' ? (
          <GamesView
            bestGeneral={bestGeneral}
            bestSat={bestSat}
            extraGeneral={extraGeneral}
            arRead={arRead}
            onToggleArticleRead={handleToggleArticleRead}
            onStartQuiz={(kind) => {
              setQuizLaunch({
                kind,
                title: kind === 'g' ? 'General English Sprint' : 'SAT Vocab Sprint',
                returnTo: 'games',
              });
              window.scrollTo({ top: 0 });
            }}
          />
        ) : activeTab === 'tasks' ? (
          <TasksView plan={plan} onUpdatePlan={handleUpdatePlan} />
        ) : (
          <ProfileView
            userName={userName}
            userGoal={userGoal}
            avatar={avatar}
            theme={theme}
            knownCoreCount={knownCore.size}
            bdoneCount={bdone.size}
            bestSat={bestSat}
            bestGeneral={bestGeneral}
            streak={streak}
            authUser={authUser}
            authConfigured={isSupabaseConfigured}
            authBusy={authBusy}
            authError={authError}
            onGoogleSignIn={handleGoogleSignIn}
            onSignOut={handleSignOut}
            onUpdateName={handleUpdateName}
            onUpdateGoal={handleUpdateGoal}
            onUpdateAvatar={handleUpdateAvatar}
            onChangeTheme={handleChangeTheme}
            onResetAllProgress={handleResetAllProgress}
            isOwner={isOwnerUser(authUser)}
            onOpenFeedback={() => setFeedbackOpen(true)}
            onOpenCreator={() => {
              window.location.hash = creatorHash('overview');
            }}
          />
        )}
      </Shell>

      {!inFocusSession && (
        <button
          type="button"
          onClick={() => setFeedbackOpen(true)}
          className="btn-tactile btn-mango fixed bottom-[92px] right-4 z-40 inline-flex h-[44px] items-center gap-2 px-4 text-[13.5px] shadow-lg lg:bottom-6 lg:right-6"
        >
          <span aria-hidden="true">💬</span>
          <span>Send Feedback</span>
        </button>
      )}
      <FeedbackModal open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />

      <Toast message={toastMsg} />
    </>
  );
}
