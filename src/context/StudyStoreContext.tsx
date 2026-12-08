import React, { createContext, useContext, useState, useCallback } from 'react';
import { TestAttemptRecord } from '../types/exam';

const LS_ATTEMPTS_KEY = 'rrb_archive_2025_2026_attempts_v2';
const LS_LEGACY_ATTEMPTS_KEY = 'rrb_math_2025_2026_attempts_v1';
const LS_BOOKMARKS_KEY = 'rrb_math_2025_2026_bookmarks_v1';
const LS_PLAN_TASKS_KEY = 'rrb_archive_2025_2026_plan_tasks_v2';
const LS_ANSWERS_KEY = 'rrb_math_2025_2026_answers';

interface StudyStoreContextValue {
  attempts: TestAttemptRecord[];
  bookmarkedIds: string[];
  completedPlanTasks: string[];
  selectedAnswers: Record<string, number>;
  saveTestAttempt: (attempt: TestAttemptRecord) => TestAttemptRecord;
  deleteTestAttempt: (attemptId: string) => void;
  clearAllAttempts: () => void;
  toggleBookmark: (questionId: string) => void;
  togglePlanTask: (taskId: string) => void;
  selectPracticeAnswer: (questionId: string, optionIdx: number) => void;
}

const StudyStoreContext = createContext<StudyStoreContextValue | null>(null);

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

function loadInitialAttempts(): TestAttemptRecord[] {
  const v2 = safeReadLocal<TestAttemptRecord[] | null>(LS_ATTEMPTS_KEY, null);
  if (v2 && Array.isArray(v2)) return v2;

  // Migrate any existing math attempts cleanly
  const legacy = safeReadLocal<Array<Record<string, unknown>>>(LS_LEGACY_ATTEMPTS_KEY, []);
  if (!Array.isArray(legacy) || legacy.length === 0) return [];

  const migrated: TestAttemptRecord[] = legacy.map((item) => {
    const rawResponses = Array.isArray(item.responses)
      ? (item.responses as Array<Record<string, unknown>>)
      : [];
    return {
      id: String(item.id || `att_${Date.now()}`),
      subjectScope: 'math',
      title: String(item.title || 'RRB Math Mock Test'),
      difficultyTier: (item.difficultyTier || 'Mixed') as TestAttemptRecord['difficultyTier'],
      mode: (item.mode || 'exam') as TestAttemptRecord['mode'],
      chapterScope: String(item.chapterScope || 'All Chapters'),
      durationSec: Number(item.durationSec || 0),
      totalQuestions: Number(item.totalQuestions || rawResponses.length),
      attempted: Number(item.attempted || 0),
      correct: Number(item.correct || 0),
      wrong: Number(item.wrong || 0),
      skipped: Number(item.skipped || 0),
      netScore: Number(item.netScore || 0),
      maxScore: Number(item.maxScore || rawResponses.length),
      accuracyPct: Number(item.accuracyPct || 0),
      avgTimePerQSec: Number(item.avgTimePerQSec || 0),
      responses: rawResponses.map((r) => ({
        questionId: String(r.questionId || ''),
        subject: 'math' as const,
        chapterId: String(r.chapterId || ''),
        subTopic: String(r.subTopic || 'General'),
        difficulty: (r.difficulty || 'Moderate') as 'Easy' | 'Moderate' | 'Challenging',
        selectedIndex: Number(r.selectedIndex ?? -1),
        correctIndex: (Number(r.correctIndex ?? 0) as 0 | 1 | 2 | 3),
        timeSpentSec: Number(r.timeSpentSec || 0),
      })),
      createdAtMs: Number(item.createdAtMs || Date.now()),
    };
  });

  safeWriteLocal(LS_ATTEMPTS_KEY, migrated);
  return migrated;
}

export const StudyStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [attempts, setAttempts] = useState<TestAttemptRecord[]>(() => loadInitialAttempts());
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() =>
    safeReadLocal<string[]>(LS_BOOKMARKS_KEY, [])
  );
  const [completedPlanTasks, setCompletedPlanTasks] = useState<string[]>(() =>
    safeReadLocal<string[]>(LS_PLAN_TASKS_KEY, [])
  );
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>(() =>
    safeReadLocal<Record<string, number>>(LS_ANSWERS_KEY, {})
  );

  const saveTestAttempt = useCallback((attempt: TestAttemptRecord): TestAttemptRecord => {
    setAttempts((prev) => {
      const updated = [attempt, ...prev.filter((a) => a.id !== attempt.id)].slice(0, 80);
      safeWriteLocal(LS_ATTEMPTS_KEY, updated);
      return updated;
    });
    return attempt;
  }, []);

  const deleteTestAttempt = useCallback((attemptId: string) => {
    setAttempts((prev) => {
      const updated = prev.filter((a) => a.id !== attemptId);
      safeWriteLocal(LS_ATTEMPTS_KEY, updated);
      return updated;
    });
  }, []);

  const clearAllAttempts = useCallback(() => {
    setAttempts([]);
    safeWriteLocal(LS_ATTEMPTS_KEY, []);
  }, []);

  const toggleBookmark = useCallback((questionId: string) => {
    setBookmarkedIds((prev) => {
      const next = prev.includes(questionId)
        ? prev.filter((id) => id !== questionId)
        : [questionId, ...prev].slice(0, 400);
      safeWriteLocal(LS_BOOKMARKS_KEY, next);
      return next;
    });
  }, []);

  const togglePlanTask = useCallback((taskId: string) => {
    setCompletedPlanTasks((prev) => {
      const next = prev.includes(taskId)
        ? prev.filter((id) => id !== taskId)
        : [...prev, taskId].slice(0, 200);
      safeWriteLocal(LS_PLAN_TASKS_KEY, next);
      return next;
    });
  }, []);

  const selectPracticeAnswer = useCallback((questionId: string, optionIdx: number) => {
    setSelectedAnswers((prev) => {
      const next = { ...prev, [questionId]: optionIdx };
      safeWriteLocal(LS_ANSWERS_KEY, next);
      return next;
    });
  }, []);

  return (
    <StudyStoreContext.Provider
      value={{
        attempts,
        bookmarkedIds,
        completedPlanTasks,
        selectedAnswers,
        saveTestAttempt,
        deleteTestAttempt,
        clearAllAttempts,
        toggleBookmark,
        togglePlanTask,
        selectPracticeAnswer,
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
