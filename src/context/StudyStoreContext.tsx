import React, { createContext, useContext, useState, useCallback, useEffect, useMemo } from 'react';
import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  logoutFromGoogle,
  OperationType,
  signInWithGooglePopup,
  subscribeToAuth,
} from '../firebase';
import {
  DailyStudyLog,
  MathQuestion,
  TestAttemptRecord,
  UserPreferences,
} from '../types/exam';
import { HindiTranslationPayload } from '../utils/i18n';
import {
  loadHindiCache,
  saveHindiCache,
  translateQuestionsBatchToHindi,
} from '../utils/aiClient';

export const DEFAULT_PREFERENCES: UserPreferences = {
  themeId: 'royal-indigo',
  customPrimary: '#4338CA',
  customAccent: '#059669',
  fontPairing: 'outfit-jakarta',
  language: 'en',
  mobileMode: false,
  targetExamId: 'rrb-ntpc-ug-2027',
  targetExamDate: '2027-01-02',
  dailyGoalMinutes: 180,
  dailyGoalQuestions: 60,
  gmailAutoPrompt: true,
};

const LS_ANSWERS_KEY = 'parikshaprep_practice_answers_v2';

export function formatLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayDateKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return formatLocalDateKey(d);
}

function darkenHex(hex: string, factor = 0.85): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function hexToSoftRgba(hex: string, alpha = 0.11): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return 'rgba(67, 56, 202, 0.1)';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function applyPreferencesToDocument(prefs: UserPreferences): void {
  const root = document.documentElement;
  root.setAttribute('data-theme', prefs.themeId);
  root.setAttribute('data-font', prefs.fontPairing);
  root.setAttribute('lang', prefs.language);

  if (prefs.themeId === 'deep-slate-dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }

  if (prefs.mobileMode) {
    root.classList.add('mobile-compact');
  } else {
    root.classList.remove('mobile-compact');
  }

  if (prefs.themeId === 'custom') {
    root.style.setProperty('--color-primary', prefs.customPrimary);
    root.style.setProperty('--color-primary-hover', darkenHex(prefs.customPrimary, 0.84));
    root.style.setProperty('--color-primary-soft', hexToSoftRgba(prefs.customPrimary, 0.11));
    root.style.setProperty('--color-accent', prefs.customAccent);
    root.style.setProperty('--color-accent-soft', hexToSoftRgba(prefs.customAccent, 0.11));
  } else {
    root.style.removeProperty('--color-primary');
    root.style.removeProperty('--color-primary-hover');
    root.style.removeProperty('--color-primary-soft');
    root.style.removeProperty('--color-accent');
    root.style.removeProperty('--color-accent-soft');
  }
}

interface StudyStoreContextValue {
  user: User | null;
  authReady: boolean;
  isLoggingIn: boolean;
  loginError: string | null;
  loginWithGoogle: (forceConsent?: boolean) => Promise<void>;
  logout: () => Promise<void>;
  preferences: UserPreferences;
  updatePreferences: (patch: Partial<UserPreferences>) => Promise<void>;
  lastEmailSentDate: string;
  markTodayEmailSent: () => Promise<void>;
  attempts: TestAttemptRecord[];
  bookmarkedIds: string[];
  completedPlanTasks: string[];
  selectedAnswers: Record<string, number>;
  dailyLogs: DailyStudyLog[];
  todayLog: DailyStudyLog | null;
  yesterdayLog: DailyStudyLog | null;
  aiQuestions: MathQuestion[];
  hindiCache: Record<string, HindiTranslationPayload>;
  saveTestAttempt: (attempt: TestAttemptRecord) => TestAttemptRecord;
  deleteTestAttempt: (attemptId: string) => void;
  clearAllAttempts: () => void;
  toggleBookmark: (questionId: string) => void;
  togglePlanTask: (taskId: string) => void;
  selectPracticeAnswer: (questionId: string, optionIdx: number) => void;
  toggleRoutineBlock: (blockId: string, durationMin: number) => Promise<void>;
  recordConceptMastered: (conceptLabel: string, chapterName: string) => Promise<void>;
  saveAiQuestions: (questions: MathQuestion[]) => Promise<void>;
  deleteAiQuestion: (questionId: string) => Promise<void>;
  translateQuestionsToHindi: (questions: MathQuestion[]) => Promise<void>;
}

const StudyStoreContext = createContext<StudyStoreContextValue | null>(null);

export const StudyStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [profileReady, setProfileReady] = useState(false);

  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [lastEmailSentDate, setLastEmailSentDate] = useState<string>('');
  const [attempts, setAttempts] = useState<TestAttemptRecord[]>([]);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [completedPlanTasks, setCompletedPlanTasks] = useState<string[]>([]);
  const [dailyLogs, setDailyLogs] = useState<DailyStudyLog[]>([]);
  const [aiQuestions, setAiQuestions] = useState<MathQuestion[]>([]);
  const [hindiCache, setHindiCache] = useState<Record<string, HindiTranslationPayload>>(() =>
    loadHindiCache()
  );
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>(() => {
    try {
      const raw = window.localStorage.getItem(LS_ANSWERS_KEY);
      return raw ? (JSON.parse(raw) as Record<string, number>) : {};
    } catch {
      return {};
    }
  });

  // Apply visual theme, fonts, language & mobile mode immediately on change
  useEffect(() => {
    applyPreferencesToDocument(preferences);
  }, [preferences]);

  // Subscribe to Firebase Auth
  useEffect(() => {
    const unsub = subscribeToAuth((firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setProfileReady(false);
        setAttempts([]);
        setBookmarkedIds([]);
        setCompletedPlanTasks([]);
        setDailyLogs([]);
        setAiQuestions([]);
        setLastEmailSentDate('');
      }
    });
    return () => unsub();
  }, []);

  // Ensure /users/{uid} exists first, then subscribe to profile doc
  useEffect(() => {
    if (!user) return;
    let unsubProfile: (() => void) | undefined;
    let cancelled = false;

    const initUserProfile = async () => {
      const userRef = doc(db, 'users', user.uid);
      try {
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          await setDoc(userRef, {
            uid: user.uid,
            displayName: (user.displayName || 'Aspirant').slice(0, 120),
            email: (user.email || '').slice(0, 200),
            photoURL: (user.photoURL || '').slice(0, 500),
            preferences: DEFAULT_PREFERENCES,
            bookmarkedIds: [],
            completedPlanTasks: [],
            lastEmailSentDate: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        if (cancelled) return;
        setProfileReady(true);

        unsubProfile = onSnapshot(
          userRef,
          (docSnap) => {
            if (!docSnap.exists()) return;
            const data = docSnap.data();
            if (data.preferences) {
              setPreferences({
                ...DEFAULT_PREFERENCES,
                ...data.preferences,
              });
            }
            if (Array.isArray(data.bookmarkedIds)) {
              setBookmarkedIds(data.bookmarkedIds);
            }
            if (Array.isArray(data.completedPlanTasks)) {
              setCompletedPlanTasks(data.completedPlanTasks);
            }
            if (typeof data.lastEmailSentDate === 'string') {
              setLastEmailSentDate(data.lastEmailSentDate);
            }
          },
          (err) => {
            console.error('Profile snapshot error:', err);
          }
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
      }
    };

    void initUserProfile();

    return () => {
      cancelled = true;
      unsubProfile?.();
    };
  }, [user]);

  // Subscribe to subcollections ONLY after /users/{uid} exists
  useEffect(() => {
    if (!user || !profileReady) return;

    const attemptsQ = query(
      collection(db, 'users', user.uid, 'attempts'),
      where('uid', '==', user.uid),
      orderBy('createdAtMs', 'desc'),
      limit(50)
    );
    const unsubAttempts = onSnapshot(
      attemptsQ,
      (snap) => {
        const list: TestAttemptRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id || d.id),
            uid: String(data.uid || user.uid),
            examTrack: (data.examTrack || 'rrb') as TestAttemptRecord['examTrack'],
            subjectScope: data.subjectScope as TestAttemptRecord['subjectScope'],
            title: String(data.title || 'Mock Test'),
            difficultyTier: data.difficultyTier as TestAttemptRecord['difficultyTier'],
            mode: data.mode as TestAttemptRecord['mode'],
            chapterScope: String(data.chapterScope || ''),
            durationSec: Number(data.durationSec || 0),
            totalQuestions: Number(data.totalQuestions || 0),
            attempted: Number(data.attempted || 0),
            correct: Number(data.correct || 0),
            wrong: Number(data.wrong || 0),
            skipped: Number(data.skipped || 0),
            netScore: Number(data.netScore || 0),
            maxScore: Number(data.maxScore || 1),
            accuracyPct: Number(data.accuracyPct || 0),
            avgTimePerQSec: Number(data.avgTimePerQSec || 0),
            responses: Array.isArray(data.responses) ? data.responses : [],
            createdAtMs: Number(data.createdAtMs || Date.now()),
          };
        });
        setAttempts(list);
      },
      (err) => console.error('Attempts listener error:', err)
    );

    const logsQ = query(
      collection(db, 'users', user.uid, 'dailyLogs'),
      where('uid', '==', user.uid),
      orderBy('dateKey', 'desc'),
      limit(14)
    );
    const unsubLogs = onSnapshot(
      logsQ,
      (snap) => {
        const logs: DailyStudyLog[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            dateKey: String(data.dateKey || d.id),
            uid: String(data.uid || user.uid),
            completedRoutineIds: Array.isArray(data.completedRoutineIds)
              ? data.completedRoutineIds
              : [],
            studyMinutes: Number(data.studyMinutes || 0),
            questionsSolved: Number(data.questionsSolved || 0),
            correctAnswers: Number(data.correctAnswers || 0),
            chaptersStudied: Array.isArray(data.chaptersStudied) ? data.chaptersStudied : [],
            conceptsMastered: Array.isArray(data.conceptsMastered) ? data.conceptsMastered : [],
            emailSent: Boolean(data.emailSent),
          };
        });
        setDailyLogs(logs);
      },
      (err) => console.error('DailyLogs listener error:', err)
    );

    const aiQ = query(
      collection(db, 'users', user.uid, 'aiQuestions'),
      where('uid', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(60)
    );
    const unsubAi = onSnapshot(
      aiQ,
      (snap) => {
        const list: MathQuestion[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id || d.id),
            examTrack: (data.examTrack || 'rrb') as MathQuestion['examTrack'],
            subject: (data.subject || 'math') as MathQuestion['subject'],
            chapterId: String(data.chapterId || 'number-system'),
            subTopic: String(data.subTopic || 'AI Practice'),
            exam: (data.exam || 'RRB NTPC') as MathQuestion['exam'],
            stage: 'CBT-1',
            examDate: 'AI Practice',
            year: (Number(data.year) || 2026) as MathQuestion['year'],
            shift: 'Shift 1',
            difficulty: (data.difficulty || 'Moderate') as MathQuestion['difficulty'],
            sourceType: 'ai-generated',
            questionText: String(data.questionText || ''),
            options: (Array.isArray(data.options) && data.options.length === 4
              ? data.options
              : ['A', 'B', 'C', 'D']) as [string, string, string, string],
            correctIndex: (Number(data.correctIndex) || 0) as 0 | 1 | 2 | 3,
            stepByStep: Array.isArray(data.stepByStep) ? data.stepByStep : [],
            shortcutTrick: String(data.shortcutTrick || ''),
            formula: String(data.formula || ''),
            hiQuestionText: typeof data.hiQuestionText === 'string' ? data.hiQuestionText : undefined,
            hiOptions:
              Array.isArray(data.hiOptions) && data.hiOptions.length === 4
                ? (data.hiOptions as [string, string, string, string])
                : undefined,
            hiStepByStep: Array.isArray(data.hiStepByStep) ? data.hiStepByStep : undefined,
            hiShortcutTrick:
              typeof data.hiShortcutTrick === 'string' ? data.hiShortcutTrick : undefined,
          };
        });
        setAiQuestions(list);
      },
      (err) => console.error('AI questions listener error:', err)
    );

    return () => {
      unsubAttempts();
      unsubLogs();
      unsubAi();
    };
  }, [user, profileReady]);

  const loginWithGoogle = useCallback(async (forceConsent = false) => {
    setIsLoggingIn(true);
    setLoginError(null);
    try {
      await signInWithGooglePopup(forceConsent);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      setLoginError(msg);
    } finally {
      setIsLoggingIn(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await logoutFromGoogle();
  }, []);

  const updatePreferences = useCallback(
    async (patch: Partial<UserPreferences>) => {
      const merged: UserPreferences = {
        ...preferences,
        ...patch,
        dailyGoalMinutes: Math.max(15, Math.min(720, Number(patch.dailyGoalMinutes ?? preferences.dailyGoalMinutes) || 180)),
        dailyGoalQuestions: Math.max(5, Math.min(500, Number(patch.dailyGoalQuestions ?? preferences.dailyGoalQuestions) || 60)),
      };
      setPreferences(merged);
      if (!user) return;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          preferences: merged,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.error('Failed saving preferences:', err);
      }
    },
    [preferences, user]
  );

  // Helper to ensure today's DailyStudyLog doc exists before updating
  const upsertTodayLog = useCallback(
    async (
      mode: 'routine' | 'activity' | 'email',
      updater: (current: DailyStudyLog) => DailyStudyLog
    ) => {
      if (!user || !profileReady) return;
      const dateKey = formatLocalDateKey();
      const logRef = doc(db, 'users', user.uid, 'dailyLogs', dateKey);
      const existingSnap = await getDoc(logRef);

      const base: DailyStudyLog = existingSnap.exists()
        ? {
            dateKey,
            uid: user.uid,
            completedRoutineIds: Array.isArray(existingSnap.data().completedRoutineIds)
              ? existingSnap.data().completedRoutineIds
              : [],
            studyMinutes: Number(existingSnap.data().studyMinutes || 0),
            questionsSolved: Number(existingSnap.data().questionsSolved || 0),
            correctAnswers: Number(existingSnap.data().correctAnswers || 0),
            chaptersStudied: Array.isArray(existingSnap.data().chaptersStudied)
              ? existingSnap.data().chaptersStudied
              : [],
            conceptsMastered: Array.isArray(existingSnap.data().conceptsMastered)
              ? existingSnap.data().conceptsMastered
              : [],
            emailSent: Boolean(existingSnap.data().emailSent),
          }
        : {
            dateKey,
            uid: user.uid,
            completedRoutineIds: [],
            studyMinutes: 0,
            questionsSolved: 0,
            correctAnswers: 0,
            chaptersStudied: [],
            conceptsMastered: [],
            emailSent: false,
          };

      const next = updater(base);

      try {
        if (!existingSnap.exists()) {
          await setDoc(logRef, {
            ...next,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else if (mode === 'routine') {
          await updateDoc(logRef, {
            completedRoutineIds: next.completedRoutineIds.slice(0, 30),
            studyMinutes: Math.min(1440, next.studyMinutes),
            updatedAt: serverTimestamp(),
          });
        } else if (mode === 'activity') {
          await updateDoc(logRef, {
            questionsSolved: Math.min(1000, next.questionsSolved),
            correctAnswers: Math.min(1000, next.correctAnswers),
            chaptersStudied: next.chaptersStudied.slice(0, 50),
            conceptsMastered: next.conceptsMastered.slice(0, 100),
            studyMinutes: Math.min(1440, next.studyMinutes),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(logRef, {
            emailSent: true,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        console.error('Failed updating dailyLog:', err);
      }
    },
    [user, profileReady]
  );

  const saveTestAttempt = useCallback(
    (attempt: TestAttemptRecord): TestAttemptRecord => {
      const safeId = attempt.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
      const track =
        attempt.examTrack ??
        (attempt.subjectScope.startsWith('raj-') ? 'rajasthan' : 'rrb');

      const normalized: TestAttemptRecord = {
        ...attempt,
        id: safeId,
        uid: user?.uid,
        examTrack: track,
        totalQuestions: Math.max(1, Math.min(150, attempt.totalQuestions)),
        maxScore: Math.max(1, Math.min(300, attempt.maxScore)),
      };

      setAttempts((prev) => [normalized, ...prev.filter((a) => a.id !== safeId)].slice(0, 50));

      if (user && profileReady) {
        const ref = doc(db, 'users', user.uid, 'attempts', safeId);
        void setDoc(ref, {
          id: safeId,
          uid: user.uid,
          examTrack: track,
          subjectScope: normalized.subjectScope,
          title: normalized.title.slice(0, 190),
          difficultyTier: normalized.difficultyTier,
          mode: normalized.mode,
          chapterScope: (normalized.chapterScope || 'All Chapters').slice(0, 190),
          durationSec: Math.max(0, Math.min(21600, Math.round(normalized.durationSec))),
          totalQuestions: normalized.totalQuestions,
          attempted: Math.max(0, Math.min(150, normalized.attempted)),
          correct: Math.max(0, Math.min(150, normalized.correct)),
          wrong: Math.max(0, Math.min(150, normalized.wrong)),
          skipped: Math.max(0, Math.min(150, normalized.skipped)),
          netScore: Math.max(-100, Math.min(300, Number(normalized.netScore.toFixed(2)))),
          maxScore: normalized.maxScore,
          accuracyPct: Math.max(0, Math.min(100, Number(normalized.accuracyPct.toFixed(1)))),
          avgTimePerQSec: Math.max(0, Math.min(3600, Number(normalized.avgTimePerQSec.toFixed(1)))),
          responses: normalized.responses.slice(0, 150),
          createdAtMs: normalized.createdAtMs,
          createdAt: serverTimestamp(),
        }).catch((err) => {
          console.error('Failed saving test attempt:', err);
        });

        // Also update today's DailyStudyLog for tomorrow's "What You Learned Yesterday" recap
        const distinctChapters = Array.from(
          new Set(normalized.responses.map((r) => r.chapterId))
        );
        const solvedMin = Math.max(1, Math.round(normalized.durationSec / 60));
        void upsertTodayLog('activity', (cur) => ({
          ...cur,
          questionsSolved: cur.questionsSolved + normalized.attempted,
          correctAnswers: cur.correctAnswers + normalized.correct,
          studyMinutes: cur.studyMinutes + solvedMin,
          chaptersStudied: Array.from(new Set([...cur.chaptersStudied, ...distinctChapters])),
        }));
      }

      return normalized;
    },
    [user, profileReady, upsertTodayLog]
  );

  const deleteTestAttempt = useCallback(
    (attemptId: string) => {
      setAttempts((prev) => prev.filter((a) => a.id !== attemptId));
      if (!user) return;
      void deleteDoc(doc(db, 'users', user.uid, 'attempts', attemptId)).catch((err) =>
        console.error('Delete attempt error:', err)
      );
    },
    [user]
  );

  const clearAllAttempts = useCallback(() => {
    const ids = attempts.map((a) => a.id);
    setAttempts([]);
    if (!user || ids.length === 0) return;
    const batch = writeBatch(db);
    ids.slice(0, 50).forEach((id) => {
      batch.delete(doc(db, 'users', user.uid, 'attempts', id));
    });
    void batch.commit().catch((err) => console.error('Clear attempts error:', err));
  }, [attempts, user]);

  const toggleBookmark = useCallback(
    (questionId: string) => {
      const next = bookmarkedIds.includes(questionId)
        ? bookmarkedIds.filter((id) => id !== questionId)
        : [questionId, ...bookmarkedIds].slice(0, 390);
      setBookmarkedIds(next);
      if (!user) return;
      void updateDoc(doc(db, 'users', user.uid), {
        bookmarkedIds: next,
        updatedAt: serverTimestamp(),
      }).catch((err) => console.error('Toggle bookmark error:', err));
    },
    [bookmarkedIds, user]
  );

  const togglePlanTask = useCallback(
    (taskId: string) => {
      const next = completedPlanTasks.includes(taskId)
        ? completedPlanTasks.filter((id) => id !== taskId)
        : [...completedPlanTasks, taskId].slice(0, 240);
      setCompletedPlanTasks(next);
      if (!user) return;
      void updateDoc(doc(db, 'users', user.uid), {
        completedPlanTasks: next,
        updatedAt: serverTimestamp(),
      }).catch((err) => console.error('Toggle plan task error:', err));
    },
    [completedPlanTasks, user]
  );

  const selectPracticeAnswer = useCallback((questionId: string, optionIdx: number) => {
    setSelectedAnswers((prev) => {
      const next = { ...prev, [questionId]: optionIdx };
      try {
        window.localStorage.setItem(LS_ANSWERS_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  }, []);

  const toggleRoutineBlock = useCallback(
    async (blockId: string, durationMin: number) => {
      await upsertTodayLog('routine', (cur) => {
        const exists = cur.completedRoutineIds.includes(blockId);
        const completedRoutineIds = exists
          ? cur.completedRoutineIds.filter((id) => id !== blockId)
          : [...cur.completedRoutineIds, blockId];
        const studyMinutes = Math.max(
          0,
          cur.studyMinutes + (exists ? -durationMin : durationMin)
        );
        return {
          ...cur,
          completedRoutineIds,
          studyMinutes,
        };
      });
    },
    [upsertTodayLog]
  );

  const recordConceptMastered = useCallback(
    async (conceptLabel: string, chapterName: string) => {
      await upsertTodayLog('activity', (cur) => ({
        ...cur,
        questionsSolved: cur.questionsSolved + 1,
        correctAnswers: cur.correctAnswers + 1,
        studyMinutes: cur.studyMinutes + 2,
        chaptersStudied: Array.from(new Set([...cur.chaptersStudied, chapterName])).slice(0, 50),
        conceptsMastered: Array.from(new Set([...cur.conceptsMastered, conceptLabel])).slice(0, 100),
      }));
    },
    [upsertTodayLog]
  );

  const markTodayEmailSent = useCallback(async () => {
    const todayKey = formatLocalDateKey();
    setLastEmailSentDate(todayKey);
    if (!user) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        lastEmailSentDate: todayKey,
        updatedAt: serverTimestamp(),
      });
      await upsertTodayLog('email', (cur) => ({ ...cur, emailSent: true }));
    } catch (err) {
      console.error('Failed marking email sent:', err);
    }
  }, [user, upsertTodayLog]);

  const saveAiQuestions = useCallback(
    async (questions: MathQuestion[]) => {
      if (!user || !profileReady || questions.length === 0) return;
      for (const q of questions.slice(0, 10)) {
        const safeId = q.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
        const payload: Record<string, unknown> = {
          id: safeId,
          uid: user.uid,
          examTrack: q.examTrack ?? 'rrb',
          subject: q.subject ?? 'math',
          chapterId: q.chapterId.slice(0, 80),
          subTopic: q.subTopic.slice(0, 120),
          exam: q.exam.slice(0, 80),
          year: Math.max(2023, Math.min(2027, q.year || 2026)),
          difficulty: q.difficulty,
          questionText: q.questionText.slice(0, 1180),
          options: q.options.map((o) => o.slice(0, 290)),
          correctIndex: q.correctIndex,
          stepByStep: q.stepByStep.slice(0, 14).map((s) => s.slice(0, 195)),
          shortcutTrick: (q.shortcutTrick || '').slice(0, 590),
          formula: (q.formula || '').slice(0, 390),
          createdAt: serverTimestamp(),
        };
        if (q.hiQuestionText) payload.hiQuestionText = q.hiQuestionText.slice(0, 1450);
        if (q.hiOptions && q.hiOptions.length === 4) {
          payload.hiOptions = q.hiOptions.map((o) => o.slice(0, 195));
        }
        if (q.hiStepByStep && q.hiStepByStep.length > 0) {
          payload.hiStepByStep = q.hiStepByStep.slice(0, 14).map((s) => s.slice(0, 195));
        }
        if (q.hiShortcutTrick) payload.hiShortcutTrick = q.hiShortcutTrick.slice(0, 790);

        try {
          await setDoc(doc(db, 'users', user.uid, 'aiQuestions', safeId), payload);
        } catch (err) {
          console.error('Failed saving AI question:', err);
        }
      }
    },
    [user, profileReady]
  );

  const deleteAiQuestion = useCallback(
    async (questionId: string) => {
      setAiQuestions((prev) => prev.filter((q) => q.id !== questionId));
      if (!user) return;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'aiQuestions', questionId));
      } catch (err) {
        console.error('Delete AI question error:', err);
      }
    },
    [user]
  );

  const translateQuestionsToHindi = useCallback(
    async (questions: MathQuestion[]) => {
      const missing = questions.filter((q) => !q.hiQuestionText && !hindiCache[q.id]);
      if (missing.length === 0) return;
      try {
        const translated = await translateQuestionsBatchToHindi(missing);
        if (Object.keys(translated).length > 0) {
          setHindiCache((prev) => {
            const next = { ...prev, ...translated };
            saveHindiCache(next);
            return next;
          });
        }
      } catch (err) {
        console.error('Hindi translation batch error:', err);
      }
    },
    [hindiCache]
  );

  const todayKey = formatLocalDateKey();
  const yesterdayKey = getYesterdayDateKey();

  const todayLog = useMemo(
    () => dailyLogs.find((l) => l.dateKey === todayKey) ?? null,
    [dailyLogs, todayKey]
  );
  const yesterdayLog = useMemo(
    () => dailyLogs.find((l) => l.dateKey === yesterdayKey) ?? null,
    [dailyLogs, yesterdayKey]
  );

  return (
    <StudyStoreContext.Provider
      value={{
        user,
        authReady,
        isLoggingIn,
        loginError,
        loginWithGoogle,
        logout,
        preferences,
        updatePreferences,
        lastEmailSentDate,
        markTodayEmailSent,
        attempts,
        bookmarkedIds,
        completedPlanTasks,
        selectedAnswers,
        dailyLogs,
        todayLog,
        yesterdayLog,
        aiQuestions,
        hindiCache,
        saveTestAttempt,
        deleteTestAttempt,
        clearAllAttempts,
        toggleBookmark,
        togglePlanTask,
        selectPracticeAnswer,
        toggleRoutineBlock,
        recordConceptMastered,
        saveAiQuestions,
        deleteAiQuestion,
        translateQuestionsToHindi,
      }}
    >
      {children}
    </StudyStoreContext.Provider>
  );
};

export function useStudyStore(): StudyStoreContextValue {
  const ctx = useContext(StudyStoreContext);
  if (!ctx) {
    throw new Error('useStudyStore must be used within a StudyStoreProvider');
  }
  return ctx;
}
