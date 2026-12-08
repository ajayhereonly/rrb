import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  onSnapshot,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import { QuestionResponseRecord, TestAttemptRecord } from '../types/exam';

const LS_ATTEMPTS_KEY = 'rrb_math_2025_2026_attempts_v1';
const LS_BOOKMARKS_KEY = 'rrb_math_2025_2026_bookmarks_v1';
const LS_PLAN_TASKS_KEY = 'rrb_math_2025_2026_plan_tasks_v1';

interface AuthSyncContextValue {
  user: User | null;
  authLoading: boolean;
  syncing: boolean;
  syncError: string | null;
  attempts: TestAttemptRecord[];
  bookmarkedIds: string[];
  completedPlanTasks: string[];
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  saveTestAttempt: (attempt: Omit<TestAttemptRecord, 'uid'>) => Promise<TestAttemptRecord>;
  deleteTestAttempt: (attemptId: string) => Promise<void>;
  toggleBookmark: (questionId: string) => Promise<void>;
  togglePlanTask: (taskId: string) => Promise<void>;
  clearSyncError: () => void;
}

const AuthSyncContext = createContext<AuthSyncContextValue | null>(null);

function safeReadLocal<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteLocal<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in restricted iframe environments
  }
}

function sanitizeStringArray(arr: string[], maxLen: number, maxItemLen: number): string[] {
  const unique = Array.from(
    new Set(
      arr
        .map((s) => String(s).trim().slice(0, maxItemLen))
        .filter((s) => s.length > 0)
    )
  );
  return unique.slice(0, maxLen);
}

function sanitizeAttemptId(rawId: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned || `att_${Date.now()}`;
}

function sanitizeResponses(responses: QuestionResponseRecord[]): QuestionResponseRecord[] {
  return responses.slice(0, 50).map((r) => ({
    questionId: String(r.questionId || 'Q').slice(0, 64),
    chapterId: String(r.chapterId || 'unknown').slice(0, 64),
    subTopic: String(r.subTopic || 'General').slice(0, 100),
    difficulty:
      r.difficulty === 'Easy' || r.difficulty === 'Moderate' || r.difficulty === 'Challenging'
        ? r.difficulty
        : 'Moderate',
    selectedIndex: Number.isInteger(r.selectedIndex)
      ? Math.max(-1, Math.min(3, r.selectedIndex))
      : -1,
    correctIndex:
      r.correctIndex === 0 || r.correctIndex === 1 || r.correctIndex === 2 || r.correctIndex === 3
        ? r.correctIndex
        : 0,
    timeSpentSec: Math.max(0, Math.min(3600, Math.round(Number(r.timeSpentSec) || 0))),
  }));
}

function parseTimestampMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

export const AuthSyncProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [attempts, setAttempts] = useState<TestAttemptRecord[]>(() =>
    safeReadLocal<TestAttemptRecord[]>(LS_ATTEMPTS_KEY, [])
  );
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() =>
    safeReadLocal<string[]>(LS_BOOKMARKS_KEY, [])
  );
  const [completedPlanTasks, setCompletedPlanTasks] = useState<string[]>(() =>
    safeReadLocal<string[]>(LS_PLAN_TASKS_KEY, [])
  );

  const profileEnsuredRef = useRef<string | null>(null);

  const ensureUserProfile = useCallback(
    async (
      firebaseUser: User,
      initialBookmarks?: string[],
      initialPlanTasks?: string[]
    ): Promise<{ bookmarkedIds: string[]; completedPlanTasks: string[] }> => {
      const userPath = `users/${firebaseUser.uid}`;
      const userRef = doc(db, 'users', firebaseUser.uid);

      try {
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          const data = snap.data();
          const remoteBookmarks = Array.isArray(data.bookmarkedIds)
            ? (data.bookmarkedIds as string[])
            : [];
          const remoteTasks = Array.isArray(data.completedPlanTasks)
            ? (data.completedPlanTasks as string[])
            : [];

          const mergedBookmarks = sanitizeStringArray(
            [...remoteBookmarks, ...(initialBookmarks || [])],
            250,
            64
          );
          const mergedTasks = sanitizeStringArray(
            [...remoteTasks, ...(initialPlanTasks || [])],
            100,
            80
          );

          const needsUpdate =
            mergedBookmarks.length !== remoteBookmarks.length ||
            mergedTasks.length !== remoteTasks.length;

          if (needsUpdate) {
            await updateDoc(userRef, {
              displayName: (firebaseUser.displayName || 'RRB Aspirant').slice(0, 120),
              email: (firebaseUser.email || '').slice(0, 200),
              bookmarkedIds: mergedBookmarks,
              completedPlanTasks: mergedTasks,
              updatedAt: serverTimestamp(),
            });
          }

          profileEnsuredRef.current = firebaseUser.uid;
          return { bookmarkedIds: mergedBookmarks, completedPlanTasks: mergedTasks };
        }

        const safeBookmarks = sanitizeStringArray(initialBookmarks || [], 250, 64);
        const safeTasks = sanitizeStringArray(initialPlanTasks || [], 100, 80);

        await setDoc(userRef, {
          uid: firebaseUser.uid,
          displayName: (firebaseUser.displayName || 'RRB Aspirant').slice(0, 120),
          email: (firebaseUser.email || '').slice(0, 200),
          bookmarkedIds: safeBookmarks,
          completedPlanTasks: safeTasks,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        profileEnsuredRef.current = firebaseUser.uid;
        return { bookmarkedIds: safeBookmarks, completedPlanTasks: safeTasks };
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, userPath);
        throw err;
      }
    },
    []
  );

  const pushAttemptToFirestore = useCallback(
    async (firebaseUser: User, record: TestAttemptRecord) => {
      const safeId = sanitizeAttemptId(record.id);
      const attemptPath = `users/${firebaseUser.uid}/testAttempts/${safeId}`;
      const responses = sanitizeResponses(record.responses);
      if (responses.length === 0) return;

      const totalQuestions = Math.max(1, Math.min(50, responses.length));
      const correct = responses.filter((r) => r.selectedIndex === r.correctIndex).length;
      const wrong = responses.filter(
        (r) => r.selectedIndex >= 0 && r.selectedIndex !== r.correctIndex
      ).length;
      const attempted = correct + wrong;
      const skipped = totalQuestions - attempted;

      const payload = {
        id: safeId,
        uid: firebaseUser.uid,
        title: String(record.title || 'RRB Math Mock Test').slice(0, 140),
        difficultyTier: record.difficultyTier,
        mode: record.mode,
        chapterScope: String(record.chapterScope || 'All 16 Chapters').slice(0, 120),
        durationSec: Math.max(0, Math.min(14400, Math.round(record.durationSec || 0))),
        totalQuestions,
        attempted,
        correct,
        wrong,
        skipped,
        netScore: Math.max(-50, Math.min(50, Number(record.netScore.toFixed(2)))),
        maxScore: Math.max(1, Math.min(50, totalQuestions)),
        accuracyPct: Math.max(0, Math.min(100, Number(record.accuracyPct.toFixed(1)))),
        avgTimePerQSec: Math.max(0, Math.min(3600, Number(record.avgTimePerQSec.toFixed(1)))),
        responses,
        createdAt: serverTimestamp(),
      };

      try {
        if (profileEnsuredRef.current !== firebaseUser.uid) {
          await ensureUserProfile(firebaseUser);
        }
        await setDoc(doc(db, 'users', firebaseUser.uid, 'testAttempts', safeId), payload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, attemptPath);
        throw err;
      }
    },
    [ensureUserProfile]
  );

  useEffect(() => {
    let unsubAttempts: (() => void) | null = null;
    let unsubProfile: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (unsubAttempts) {
        unsubAttempts();
        unsubAttempts = null;
      }
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }

      setUser(firebaseUser);
      setSyncError(null);

      if (!firebaseUser) {
        profileEnsuredRef.current = null;
        setAttempts(safeReadLocal<TestAttemptRecord[]>(LS_ATTEMPTS_KEY, []));
        setBookmarkedIds(safeReadLocal<string[]>(LS_BOOKMARKS_KEY, []));
        setCompletedPlanTasks(safeReadLocal<string[]>(LS_PLAN_TASKS_KEY, []));
        setAuthLoading(false);
        return;
      }

      setSyncing(true);
      try {
        const localBookmarks = safeReadLocal<string[]>(LS_BOOKMARKS_KEY, []);
        const localTasks = safeReadLocal<string[]>(LS_PLAN_TASKS_KEY, []);
        const localGuestAttempts = safeReadLocal<TestAttemptRecord[]>(LS_ATTEMPTS_KEY, []).filter(
          (a) => a.uid === 'guest'
        );

        const merged = await ensureUserProfile(firebaseUser, localBookmarks, localTasks);
        setBookmarkedIds(merged.bookmarkedIds);
        setCompletedPlanTasks(merged.completedPlanTasks);

        // Migrate any guest attempts taken before sign-in
        if (localGuestAttempts.length > 0) {
          for (const guestAttempt of localGuestAttempts.slice(0, 10)) {
            try {
              await pushAttemptToFirestore(firebaseUser, {
                ...guestAttempt,
                uid: firebaseUser.uid,
              });
            } catch {
              // Non-fatal if already migrated or invalid
            }
          }
          safeWriteLocal<TestAttemptRecord[]>(LS_ATTEMPTS_KEY, []);
        }

        // Subscribe to profile updates
        const userRef = doc(db, 'users', firebaseUser.uid);
        unsubProfile = onSnapshot(
          userRef,
          (snap) => {
            if (snap.exists()) {
              const data = snap.data();
              if (Array.isArray(data.bookmarkedIds)) {
                setBookmarkedIds(data.bookmarkedIds as string[]);
              }
              if (Array.isArray(data.completedPlanTasks)) {
                setCompletedPlanTasks(data.completedPlanTasks as string[]);
              }
            }
          },
          (err) => {
            handleFirestoreError(err, OperationType.GET, `users/${firebaseUser.uid}`);
            setSyncError('Could not sync profile changes. Working with latest loaded data.');
          }
        );

        // Subscribe to test attempts (uses single-field uid filter; sorted client-side)
        const attemptsQuery = query(
          collection(db, 'users', firebaseUser.uid, 'testAttempts'),
          where('uid', '==', firebaseUser.uid),
          limit(50)
        );

        unsubAttempts = onSnapshot(
          attemptsQuery,
          (snapshot) => {
            const loaded: TestAttemptRecord[] = snapshot.docs.map((docSnap) => {
              const d = docSnap.data();
              return {
                id: String(d.id || docSnap.id),
                uid: String(d.uid || firebaseUser.uid),
                title: String(d.title || 'RRB Math Mock Test'),
                difficultyTier: (d.difficultyTier || 'Mixed') as TestAttemptRecord['difficultyTier'],
                mode: (d.mode || 'exam') as TestAttemptRecord['mode'],
                chapterScope: String(d.chapterScope || 'All 16 Chapters'),
                durationSec: Number(d.durationSec || 0),
                totalQuestions: Number(d.totalQuestions || 0),
                attempted: Number(d.attempted || 0),
                correct: Number(d.correct || 0),
                wrong: Number(d.wrong || 0),
                skipped: Number(d.skipped || 0),
                netScore: Number(d.netScore || 0),
                maxScore: Number(d.maxScore || 0),
                accuracyPct: Number(d.accuracyPct || 0),
                avgTimePerQSec: Number(d.avgTimePerQSec || 0),
                responses: Array.isArray(d.responses)
                  ? (d.responses as QuestionResponseRecord[])
                  : [],
                createdAtMs: parseTimestampMs(d.createdAt),
              };
            });

            loaded.sort((a, b) => b.createdAtMs - a.createdAtMs);
            setAttempts(loaded);
            setSyncing(false);
          },
          (err) => {
            handleFirestoreError(
              err,
              OperationType.LIST,
              `users/${firebaseUser.uid}/testAttempts`
            );
            setSyncError('Unable to load cloud test history right now.');
            setSyncing(false);
          }
        );
      } catch {
        setSyncError('Cloud sync could not initialize. Your progress stays saved locally.');
        setSyncing(false);
      } finally {
        setAuthLoading(false);
      }
    });

    return () => {
      unsubAuth();
      if (unsubAttempts) unsubAttempts();
      if (unsubProfile) unsubProfile();
    };
  }, [ensureUserProfile, pushAttemptToFirestore]);

  const signInWithGoogle = useCallback(async () => {
    setSyncError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign-in was cancelled.';
      if (!message.includes('popup-closed-by-user')) {
        setSyncError('Google sign-in could not complete. Please allow popups and try again.');
      }
    }
  }, []);

  const signOut = useCallback(async () => {
    setSyncError(null);
    try {
      await firebaseSignOut(auth);
    } catch {
      setSyncError('Could not sign out right now.');
    }
  }, []);

  const saveTestAttempt = useCallback(
    async (attemptInput: Omit<TestAttemptRecord, 'uid'>): Promise<TestAttemptRecord> => {
      const safeId = sanitizeAttemptId(attemptInput.id);
      const record: TestAttemptRecord = {
        ...attemptInput,
        id: safeId,
        uid: user ? user.uid : 'guest',
      };

      if (!user) {
        setAttempts((prev) => {
          const updated = [record, ...prev].slice(0, 50);
          safeWriteLocal(LS_ATTEMPTS_KEY, updated);
          return updated;
        });
        return record;
      }

      setSyncing(true);
      try {
        await pushAttemptToFirestore(user, record);
        setSyncError(null);
      } catch {
        setSyncError('Test saved locally, but cloud sync failed. Check your connection.');
        setAttempts((prev) => [record, ...prev.filter((a) => a.id !== record.id)].slice(0, 50));
      } finally {
        setSyncing(false);
      }

      return record;
    },
    [user, pushAttemptToFirestore]
  );

  const deleteTestAttempt = useCallback(
    async (attemptId: string) => {
      if (!user) {
        setAttempts((prev) => {
          const updated = prev.filter((a) => a.id !== attemptId);
          safeWriteLocal(LS_ATTEMPTS_KEY, updated);
          return updated;
        });
        return;
      }

      const path = `users/${user.uid}/testAttempts/${attemptId}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'testAttempts', attemptId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
        setSyncError('Could not remove that test record from cloud storage.');
      }
    },
    [user]
  );

  const toggleBookmark = useCallback(
    async (questionId: string) => {
      const next = bookmarkedIds.includes(questionId)
        ? bookmarkedIds.filter((id) => id !== questionId)
        : sanitizeStringArray([questionId, ...bookmarkedIds], 250, 64);

      setBookmarkedIds(next);

      if (!user) {
        safeWriteLocal(LS_BOOKMARKS_KEY, next);
        return;
      }

      const path = `users/${user.uid}`;
      try {
        if (profileEnsuredRef.current !== user.uid) {
          await ensureUserProfile(user, next, completedPlanTasks);
        } else {
          await updateDoc(doc(db, 'users', user.uid), {
            displayName: (user.displayName || 'RRB Aspirant').slice(0, 120),
            email: (user.email || '').slice(0, 200),
            bookmarkedIds: next,
            completedPlanTasks: sanitizeStringArray(completedPlanTasks, 100, 80),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
        setSyncError('Bookmark updated locally; cloud sync will retry.');
      }
    },
    [bookmarkedIds, completedPlanTasks, user, ensureUserProfile]
  );

  const togglePlanTask = useCallback(
    async (taskId: string) => {
      const next = completedPlanTasks.includes(taskId)
        ? completedPlanTasks.filter((id) => id !== taskId)
        : sanitizeStringArray([...completedPlanTasks, taskId], 100, 80);

      setCompletedPlanTasks(next);

      if (!user) {
        safeWriteLocal(LS_PLAN_TASKS_KEY, next);
        return;
      }

      const path = `users/${user.uid}`;
      try {
        if (profileEnsuredRef.current !== user.uid) {
          await ensureUserProfile(user, bookmarkedIds, next);
        } else {
          await updateDoc(doc(db, 'users', user.uid), {
            displayName: (user.displayName || 'RRB Aspirant').slice(0, 120),
            email: (user.email || '').slice(0, 200),
            bookmarkedIds: sanitizeStringArray(bookmarkedIds, 250, 64),
            completedPlanTasks: next,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
        setSyncError('Study checklist updated locally; cloud sync will retry.');
      }
    },
    [completedPlanTasks, bookmarkedIds, user, ensureUserProfile]
  );

  const clearSyncError = useCallback(() => setSyncError(null), []);

  return (
    <AuthSyncContext.Provider
      value={{
        user,
        authLoading,
        syncing,
        syncError,
        attempts,
        bookmarkedIds,
        completedPlanTasks,
        signInWithGoogle,
        signOut,
        saveTestAttempt,
        deleteTestAttempt,
        toggleBookmark,
        togglePlanTask,
        clearSyncError,
      }}
    >
      {children}
    </AuthSyncContext.Provider>
  );
};

export function useAuthSync(): AuthSyncContextValue {
  const ctx = useContext(AuthSyncContext);
  if (!ctx) {
    throw new Error('useAuthSync must be used within an AuthSyncProvider');
  }
  return ctx;
}
