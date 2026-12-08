import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  Clock,
  CheckCircle2,
  XCircle,
  Bookmark,
  Flag,
  ChevronLeft,
  ChevronRight,
  Send,
  AlertTriangle,
  Eye,
  Lightbulb,
  ArrowLeft,
  TrendingUp,
  RotateCcw,
  MinusCircle,
} from 'lucide-react';
import { CHAPTERS } from '../data';
import {
  MathQuestion,
  QuestionResponseRecord,
  TestAttemptRecord,
  TestLaunchConfig,
} from '../types/exam';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

function formatTimer(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface TestArenaViewProps {
  config?: TestLaunchConfig;
  questions: MathQuestion[];
  reviewAttempt?: TestAttemptRecord | null;
  bookmarkedIds: string[];
  onToggleBookmark: (questionId: string) => void;
  onCompleteAttempt: (attempt: Omit<TestAttemptRecord, 'uid'>) => Promise<TestAttemptRecord>;
  onExit: () => void;
  onOpenWeaknessPlan: () => void;
  onRetake?: () => void;
}

export const TestArenaView: React.FC<TestArenaViewProps> = ({
  config,
  questions,
  reviewAttempt,
  bookmarkedIds,
  onToggleBookmark,
  onCompleteAttempt,
  onExit,
  onOpenWeaknessPlan,
  onRetake,
}) => {
  const isReviewOnly = Boolean(reviewAttempt);
  const [completedRecord, setCompletedRecord] = useState<TestAttemptRecord | null>(
    reviewAttempt || null
  );
  const [reviewFilter, setReviewFilter] = useState<
    'all' | 'wrong' | 'skipped' | 'slow' | 'correct'
  >('all');

  // Active CBT test states
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [markedIds, setMarkedIds] = useState<Set<string>>(() => new Set());
  const [visitedIds, setVisitedIds] = useState<Set<string>>(
    () => new Set(questions[0] ? [questions[0].id] : [])
  );
  const [checkedIds, setCheckedIds] = useState<Set<string>>(() => new Set());
  const [timePerQ, setTimePerQ] = useState<Record<string, number>>({});
  const [elapsedSec, setElapsedSec] = useState(0);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const submittedRef = useRef(false);
  const currentQuestion = questions[currentIdx];

  const isExamMode = config?.mode === 'exam';
  const timeLimitSec = config?.timeLimitSec || questions.length * 60;
  const remainingSec = Math.max(0, timeLimitSec - elapsedSec);

  const chapterNameMap = useMemo(
    () => new Map(CHAPTERS.map((c) => [c.id, c.shortName])),
    []
  );
  const questionById = useMemo(
    () => new Map(questions.map((q) => [q.id, q])),
    [questions]
  );

  // Sync reviewAttempt prop changes
  useEffect(() => {
    if (reviewAttempt) {
      setCompletedRecord(reviewAttempt);
    }
  }, [reviewAttempt]);

  const handleFinalizeSubmit = useCallback(async () => {
    if (submittedRef.current || !config) return;
    submittedRef.current = true;
    setSubmitting(true);
    setShowSubmitModal(false);

    const responses: QuestionResponseRecord[] = questions.map((q) => ({
      questionId: q.id,
      chapterId: q.chapterId,
      subTopic: q.subTopic,
      difficulty: q.difficulty,
      selectedIndex: typeof answers[q.id] === 'number' ? answers[q.id] : -1,
      correctIndex: q.correctIndex,
      timeSpentSec: timePerQ[q.id] || 0,
    }));

    const correct = responses.filter((r) => r.selectedIndex === r.correctIndex).length;
    const wrong = responses.filter(
      (r) => r.selectedIndex >= 0 && r.selectedIndex !== r.correctIndex
    ).length;
    const attempted = correct + wrong;
    const skipped = responses.length - attempted;
    const penalty = config.mode === 'exam' ? wrong / 3 : 0;
    const netScore = Number((correct - penalty).toFixed(2));
    const maxScore = responses.length;
    const accuracyPct =
      attempted > 0 ? Number(((correct / attempted) * 100).toFixed(1)) : 0;
    const avgTimePerQSec =
      responses.length > 0 ? Number((elapsedSec / responses.length).toFixed(1)) : 0;

    const attemptPayload: Omit<TestAttemptRecord, 'uid'> = {
      id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      title: config.title,
      difficultyTier: config.difficultyTier,
      mode: config.mode,
      chapterScope: config.chapterScope,
      durationSec: elapsedSec,
      totalQuestions: responses.length,
      attempted,
      correct,
      wrong,
      skipped,
      netScore,
      maxScore,
      accuracyPct,
      avgTimePerQSec,
      responses,
      createdAtMs: Date.now(),
    };

    try {
      const saved = await onCompleteAttempt(attemptPayload);
      setCompletedRecord(saved);
    } finally {
      setSubmitting(false);
    }
  }, [answers, config, elapsedSec, onCompleteAttempt, questions, timePerQ]);

  // 1-second timer tick for active test + per-question timing
  useEffect(() => {
    if (completedRecord || isReviewOnly || !currentQuestion) return;

    const interval = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
      setTimePerQ((prev) => ({
        ...prev,
        [currentQuestion.id]: (prev[currentQuestion.id] || 0) + 1,
      }));
    }, 1000);

    return () => window.clearInterval(interval);
  }, [completedRecord, isReviewOnly, currentQuestion]);

  // Auto-submit when countdown hits 0 in Exam Mode
  useEffect(() => {
    if (
      !completedRecord &&
      !isReviewOnly &&
      isExamMode &&
      remainingSec === 0 &&
      elapsedSec > 0 &&
      !submittedRef.current
    ) {
      void handleFinalizeSubmit();
    }
  }, [
    completedRecord,
    elapsedSec,
    handleFinalizeSubmit,
    isExamMode,
    isReviewOnly,
    remainingSec,
  ]);

  const navigateTo = (idx: number) => {
    if (idx < 0 || idx >= questions.length) return;
    setCurrentIdx(idx);
    const target = questions[idx];
    if (target) {
      setVisitedIds((prev) => {
        const next = new Set(prev);
        next.add(target.id);
        return next;
      });
    }
  };

  const handleSelectOption = (optIndex: number) => {
    if (!currentQuestion) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optIndex }));
  };

  const handleClearResponse = () => {
    if (!currentQuestion) return;
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[currentQuestion.id];
      return next;
    });
  };

  const handleMarkAndNext = () => {
    if (!currentQuestion) return;
    setMarkedIds((prev) => {
      const next = new Set(prev);
      next.add(currentQuestion.id);
      return next;
    });
    if (currentIdx < questions.length - 1) {
      navigateTo(currentIdx + 1);
    }
  };

  const handleToggleCheckAnswer = () => {
    if (!currentQuestion) return;
    setCheckedIds((prev) => {
      const next = new Set(prev);
      next.add(currentQuestion.id);
      return next;
    });
  };

  // =========================================================================
  // SCORECARD & DETAILED SOLUTION REVIEW VIEW
  // =========================================================================
  if (completedRecord) {
    const chapterSummary = new Map<
      string,
      { chapterId: string; name: string; total: number; correct: number; wrong: number; skipped: number }
    >();
    for (const r of completedRecord.responses) {
      const cur = chapterSummary.get(r.chapterId) || {
        chapterId: r.chapterId,
        name: chapterNameMap.get(r.chapterId) || r.chapterId,
        total: 0,
        correct: 0,
        wrong: 0,
        skipped: 0,
      };
      cur.total++;
      if (r.selectedIndex === r.correctIndex) cur.correct++;
      else if (r.selectedIndex >= 0) cur.wrong++;
      else cur.skipped++;
      chapterSummary.set(r.chapterId, cur);
    }
    const chapterRows = Array.from(chapterSummary.values()).sort(
      (a, b) => a.correct / a.total - b.correct / b.total
    );

    const filteredResponses = completedRecord.responses.filter((r) => {
      const isCorrect = r.selectedIndex === r.correctIndex;
      const isSkipped = r.selectedIndex < 0;
      const isWrong = !isSkipped && !isCorrect;
      if (reviewFilter === 'wrong') return isWrong;
      if (reviewFilter === 'skipped') return isSkipped;
      if (reviewFilter === 'correct') return isCorrect;
      if (reviewFilter === 'slow') return r.timeSpentSec >= 60;
      return true;
    });

    const negLost =
      completedRecord.mode === 'exam' ? Number((completedRecord.wrong / 3).toFixed(2)) : 0;

    return (
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Mock Test Center
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            {onRetake && !isReviewOnly && (
              <button
                type="button"
                onClick={onRetake}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Retake Test
              </button>
            )}
            <button
              type="button"
              onClick={onOpenWeaknessPlan}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-blue-800 transition-colors cursor-pointer"
            >
              <TrendingUp className="w-3.5 h-3.5" />
              View Updated Weakness & 7-Day Plan
            </button>
          </div>
        </div>

        {/* Scorecard Summary Card */}
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#1D4ED8]">
            {completedRecord.difficultyTier} Tier ·{' '}
            {completedRecord.mode === 'exam'
              ? 'Timed RRB Exam Mode (+1 / -0.33)'
              : 'Untimed Practice Mode'}
          </p>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
            {completedRecord.title}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Scope: {completedRecord.chapterScope} · Completed in{' '}
            {formatTimer(completedRecord.durationSec)}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-5 border-t border-slate-100">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Net Score
              </p>
              <p className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-0.5">
                {completedRecord.netScore.toFixed(2)}
                <span className="text-sm font-normal text-slate-400">
                  {' '}
                  / {completedRecord.maxScore}
                </span>
              </p>
              {negLost > 0 && (
                <p className="text-[11px] text-rose-700 mt-0.5">
                  -{negLost} negative penalty
                </p>
              )}
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Accuracy
              </p>
              <p
                className={`text-2xl font-bold font-mono tabular-nums mt-0.5 ${
                  completedRecord.accuracyPct >= 75
                    ? 'text-[#047857]'
                    : completedRecord.accuracyPct >= 55
                      ? 'text-[#B45309]'
                      : 'text-rose-700'
                }`}
              >
                {completedRecord.accuracyPct}%
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {completedRecord.attempted} of {completedRecord.totalQuestions} attempted
              </p>
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Breakdown
              </p>
              <div className="flex items-center gap-3 mt-1.5 text-xs font-mono font-semibold tabular-nums">
                <span className="inline-flex items-center gap-1 text-[#047857]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {completedRecord.correct}
                </span>
                <span className="inline-flex items-center gap-1 text-rose-700">
                  <XCircle className="w-3.5 h-3.5" />
                  {completedRecord.wrong}
                </span>
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <MinusCircle className="w-3.5 h-3.5" />
                  {completedRecord.skipped}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">Correct · Wrong · Skipped</p>
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Avg Time / Q
              </p>
              <p className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-0.5">
                {completedRecord.avgTimePerQSec}s
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Target pace: &lt; 55s / Q
              </p>
            </div>
          </div>
        </div>

        {/* Chapter-Wise Performance in This Test */}
        <div className="mt-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h2 className="text-sm font-bold text-slate-900">
              Chapter-Wise Breakdown (Weakest First)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider">
                  <th className="px-5 py-2.5 font-semibold">Chapter</th>
                  <th className="px-4 py-2.5 font-semibold">Total</th>
                  <th className="px-4 py-2.5 font-semibold">Correct</th>
                  <th className="px-4 py-2.5 font-semibold">Wrong</th>
                  <th className="px-4 py-2.5 font-semibold">Skipped</th>
                  <th className="px-5 py-2.5 font-semibold text-right">Score Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {chapterRows.map((row) => {
                  const pct = Math.round((row.correct / row.total) * 100);
                  return (
                    <tr key={row.chapterId}>
                      <td className="px-5 py-2.5 font-semibold text-slate-900">{row.name}</td>
                      <td className="px-4 py-2.5 font-mono text-slate-600">{row.total}</td>
                      <td className="px-4 py-2.5 font-mono text-[#047857] font-semibold">
                        {row.correct}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-rose-700 font-semibold">
                        {row.wrong}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-500">{row.skipped}</td>
                      <td className="px-5 py-2.5 font-mono font-bold text-right">
                        <span
                          className={
                            pct >= 75
                              ? 'text-[#047857]'
                              : pct >= 50
                                ? 'text-[#B45309]'
                                : 'text-rose-700'
                          }
                        >
                          {pct}%
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Solution Review Filter Bar */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900">
            Detailed Solutions & Shortcut Tricks ({filteredResponses.length})
          </h2>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: `All (${completedRecord.responses.length})` },
                { id: 'wrong', label: `Wrong (${completedRecord.wrong})` },
                { id: 'skipped', label: `Skipped (${completedRecord.skipped})` },
                { id: 'slow', label: 'Slow (>=60s)' },
                { id: 'correct', label: `Correct (${completedRecord.correct})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setReviewFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  reviewFilter === f.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Question-by-Question Review List */}
        <div className="mt-4 space-y-4">
          {filteredResponses.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
              No questions match this filter.
            </div>
          ) : (
            filteredResponses.map((resp, idx) => {
              const q = questionById.get(resp.questionId);
              if (!q) return null;
              const isCorrect = resp.selectedIndex === resp.correctIndex;
              const isSkipped = resp.selectedIndex < 0;
              const isBookmarked = bookmarkedIds.includes(q.id);

              return (
                <article
                  key={`${q.id}-${idx}`}
                  className="bg-white border border-slate-200 rounded-xl p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {isCorrect ? (
                        <span className="inline-flex items-center gap-1 font-bold text-[#047857]">
                          <CheckCircle2 className="w-4 h-4" />
                          Correct
                        </span>
                      ) : isSkipped ? (
                        <span className="inline-flex items-center gap-1 font-bold text-slate-500">
                          <MinusCircle className="w-4 h-4" />
                          Skipped
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-bold text-rose-700">
                          <XCircle className="w-4 h-4" />
                          Wrong
                        </span>
                      )}
                      <span className="text-slate-300">·</span>
                      <span className="font-semibold text-[#1D4ED8]">
                        {chapterNameMap.get(q.chapterId) || q.chapterId}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="text-slate-600">{q.subTopic}</span>
                      <span className="text-slate-300">·</span>
                      <span className="font-mono text-slate-500">
                        {resp.timeSpentSec}s spent
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleBookmark(q.id)}
                      className={`inline-flex items-center gap-1 text-xs font-medium cursor-pointer ${
                        isBookmarked ? 'text-amber-700' : 'text-slate-400 hover:text-slate-700'
                      }`}
                    >
                      <Bookmark
                        className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-amber-500 text-amber-500' : ''}`}
                      />
                      {isBookmarked ? 'Saved' : 'Save'}
                    </button>
                  </div>

                  <p className="text-sm sm:text-base font-semibold text-slate-900 mt-3 leading-relaxed">
                    {q.questionText}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
                    {q.options.map((opt, oi) => {
                      const isAns = oi === q.correctIndex;
                      const isPicked = oi === resp.selectedIndex;
                      let style = 'border-slate-200 bg-slate-50/50 text-slate-700';
                      if (isAns) {
                        style = 'border-emerald-300 bg-emerald-50 text-emerald-950 font-semibold';
                      } else if (isPicked && !isAns) {
                        style = 'border-rose-300 bg-rose-50 text-rose-900 font-semibold';
                      }
                      return (
                        <div
                          key={oi}
                          className={`px-3 py-2 rounded-lg border text-xs flex items-center justify-between gap-2 ${style}`}
                        >
                          <span>
                            ({OPTION_LETTERS[oi]}) {opt}
                          </span>
                          {isAns && <span className="text-[11px] font-bold">Correct</span>}
                          {isPicked && !isAns && (
                            <span className="text-[11px] font-bold">Your Choice</span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-4 pt-3.5 border-t border-slate-100 space-y-2.5 text-xs">
                    <div>
                      <p className="font-bold text-slate-900 mb-1">Step-by-Step Solution:</p>
                      <ol className="list-decimal list-inside space-y-1 text-slate-700">
                        {q.stepByStep.map((st, si) => (
                          <li key={si}>{st}</li>
                        ))}
                      </ol>
                    </div>
                    <div className="bg-amber-50/80 border border-amber-200 rounded-lg px-3 py-2 text-amber-950">
                      <span className="font-bold inline-flex items-center gap-1 mr-1.5">
                        <Lightbulb className="w-3.5 h-3.5 text-amber-700" />
                        Shortcut Trick:
                      </span>
                      {q.shortcutTrick}
                    </div>
                    <p className="font-mono text-[11px] text-slate-500">
                      Formula: {q.formula}
                    </p>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>
    );
  }

  // =========================================================================
  // ACTIVE CBT TEST ARENA VIEW
  // =========================================================================
  if (!currentQuestion || !config) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="text-sm text-slate-600 mb-4">No questions available for this test configuration.</p>
        <button
          type="button"
          onClick={onExit}
          className="px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer"
        >
          Return to Mock Tests
        </button>
      </div>
    );
  }

  const selectedOpt = answers[currentQuestion.id];
  const isPracticeRevealed = !isExamMode && checkedIds.has(currentQuestion.id);
  const answeredCount = Object.keys(answers).length;
  const markedCount = markedIds.size;
  const notVisitedCount = questions.length - visitedIds.size;
  const notAnsweredVisitedCount = Math.max(0, visitedIds.size - answeredCount);
  const isLowTime = isExamMode && remainingSec <= 120;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Sticky CBT Header Bar */}
      <div className="bg-white border border-slate-200 rounded-xl px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <span className="text-[#1D4ED8]">{config.difficultyTier} Section</span>
            <span>·</span>
            <span>
              {isExamMode ? 'Timed RRB Exam (+1 / -1/3)' : 'Untimed Practice Mode'}
            </span>
          </div>
          <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate mt-0.5">
            {config.title}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <div
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border font-mono text-sm font-bold tabular-nums ${
              isLowTime
                ? 'border-rose-300 bg-rose-50 text-rose-700'
                : 'border-slate-200 bg-slate-50 text-slate-900'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>{isExamMode ? formatTimer(remainingSec) : formatTimer(elapsedSec)}</span>
          </div>

          <button
            type="button"
            onClick={() => setShowSubmitModal(true)}
            disabled={submitting}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-blue-800 transition-colors cursor-pointer disabled:opacity-60"
          >
            <Send className="w-3.5 h-3.5" />
            Submit Test
          </button>
        </div>
      </div>

      {/* Main Two-Column CBT Arena */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Question Area */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono font-bold text-slate-900">
                Question {currentIdx + 1} of {questions.length}
              </span>
              <span className="text-slate-300">·</span>
              <span className="font-semibold text-[#1D4ED8]">
                {chapterNameMap.get(currentQuestion.chapterId) || currentQuestion.chapterId}
              </span>
              <span className="text-slate-300">·</span>
              <span className="text-slate-600">{currentQuestion.subTopic}</span>
            </div>

            <div className="flex items-center gap-3 text-xs">
              <span className="font-mono text-slate-500 tabular-nums">
                Q Time: {formatTimer(timePerQ[currentQuestion.id] || 0)}
              </span>
              <button
                type="button"
                onClick={() => onToggleBookmark(currentQuestion.id)}
                className="inline-flex items-center gap-1 text-slate-500 hover:text-amber-700 cursor-pointer"
                title="Bookmark question"
              >
                <Bookmark
                  className={`w-4 h-4 ${
                    bookmarkedIds.includes(currentQuestion.id)
                      ? 'fill-amber-500 text-amber-500'
                      : ''
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Question Stem */}
          <p className="text-base sm:text-lg font-semibold text-slate-900 leading-relaxed mt-5">
            {currentQuestion.questionText}
          </p>

          {/* Options */}
          <div className="mt-5 space-y-2.5">
            {currentQuestion.options.map((opt, oi) => {
              const isSelected = selectedOpt === oi;
              const isCorrectOpt = oi === currentQuestion.correctIndex;

              let btnClass =
                'border-slate-200 bg-white text-slate-800 hover:border-blue-300 hover:bg-blue-50/30';
              if (isPracticeRevealed) {
                if (isCorrectOpt) {
                  btnClass = 'border-emerald-400 bg-emerald-50 text-emerald-950 font-semibold';
                } else if (isSelected && !isCorrectOpt) {
                  btnClass = 'border-rose-400 bg-rose-50 text-rose-900 font-semibold';
                }
              } else if (isSelected) {
                btnClass = 'border-[#1D4ED8] bg-blue-50 text-slate-950 font-semibold';
              }

              return (
                <button
                  key={oi}
                  type="button"
                  onClick={() => handleSelectOption(oi)}
                  className={`w-full text-left px-4 py-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${btnClass}`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-7 h-7 rounded-lg text-xs font-mono font-bold flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-[#1D4ED8] text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {OPTION_LETTERS[oi]}
                    </span>
                    <span className="text-sm sm:text-base">{opt}</span>
                  </div>
                  {isPracticeRevealed && isCorrectOpt && (
                    <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0" />
                  )}
                  {isPracticeRevealed && isSelected && !isCorrectOpt && (
                    <XCircle className="w-4 h-4 text-rose-700 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Practice Mode Instant Check Answer */}
          {!isExamMode && (
            <div className="mt-4">
              {!isPracticeRevealed ? (
                <button
                  type="button"
                  onClick={handleToggleCheckAnswer}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-300 bg-emerald-50 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 transition-colors cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Check Answer & Shortcut Trick
                </button>
              ) : (
                <div className="mt-3 p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5 text-xs">
                  <p className="font-bold text-[#047857]">
                    Correct Answer: ({OPTION_LETTERS[currentQuestion.correctIndex]}){' '}
                    {currentQuestion.options[currentQuestion.correctIndex]}
                  </p>
                  <ol className="list-decimal list-inside space-y-1 text-slate-700">
                    {currentQuestion.stepByStep.map((s, si) => (
                      <li key={si}>{s}</li>
                    ))}
                  </ol>
                  <div className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-amber-950">
                    <span className="font-bold">Shortcut Trick: </span>
                    {currentQuestion.shortcutTrick}
                  </div>
                  <p className="font-mono text-[11px] text-slate-500">
                    Formula: {currentQuestion.formula}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Action Footer */}
          <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => navigateTo(currentIdx - 1)}
                disabled={currentIdx === 0}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </button>
              <button
                type="button"
                onClick={handleClearResponse}
                disabled={selectedOpt === undefined}
                className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                Clear Response
              </button>
              <button
                type="button"
                onClick={handleMarkAndNext}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-amber-300 bg-amber-50 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                Mark for Review & Next
              </button>
            </div>

            {currentIdx < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => navigateTo(currentIdx + 1)}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
              >
                Save & Next
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowSubmitModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-blue-800 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                Finish & Submit
              </button>
            )}
          </div>
        </div>

        {/* Right: Official RRB Question Palette */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h2 className="text-sm font-bold text-slate-900">Question Palette</h2>
            <button
              type="button"
              onClick={onExit}
              className="text-xs text-slate-500 hover:text-rose-700 cursor-pointer"
            >
              Exit Test
            </button>
          </div>

          {/* Dual-Coded Legend */}
          <div className="grid grid-cols-2 gap-2.5 my-4 text-xs">
            <div className="flex items-center gap-2 text-slate-700">
              <span className="w-6 h-6 rounded-md bg-emerald-600 text-white font-mono text-[11px] font-bold flex items-center justify-center">
                {answeredCount}
              </span>
              <span>Answered</span>
            </div>
            <div className="flex items-center gap-2 text-slate-700">
              <span className="w-6 h-6 rounded-md bg-amber-500 text-white font-mono text-[11px] font-bold flex items-center justify-center">
                {markedCount}
              </span>
              <span>Marked</span>
            </div>
            <div className="flex items-center gap-2 text-slate-700">
              <span className="w-6 h-6 rounded-md bg-rose-100 border border-rose-300 text-rose-800 font-mono text-[11px] font-bold flex items-center justify-center">
                {notAnsweredVisitedCount}
              </span>
              <span>Not Answered</span>
            </div>
            <div className="flex items-center gap-2 text-slate-700">
              <span className="w-6 h-6 rounded-md bg-slate-100 border border-slate-200 text-slate-600 font-mono text-[11px] font-bold flex items-center justify-center">
                {notVisitedCount}
              </span>
              <span>Not Visited</span>
            </div>
          </div>

          {/* Number Grid */}
          <div className="grid grid-cols-5 gap-2 pt-3 border-t border-slate-100">
            {questions.map((q, idx) => {
              const isCurrent = idx === currentIdx;
              const isAnswered = typeof answers[q.id] === 'number';
              const isMarked = markedIds.has(q.id);
              const isVisited = visitedIds.has(q.id);

              let cellStyle = 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200';
              if (isMarked) {
                cellStyle = 'bg-amber-500 border-amber-600 text-white';
              } else if (isAnswered) {
                cellStyle = 'bg-emerald-600 border-emerald-700 text-white';
              } else if (isVisited) {
                cellStyle = 'bg-rose-50 border-rose-300 text-rose-800';
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => navigateTo(idx)}
                  className={`h-9 rounded-lg border font-mono text-xs font-bold transition-all cursor-pointer ${cellStyle} ${
                    isCurrent ? 'ring-2 ring-offset-1 ring-[#1D4ED8]' : ''
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </aside>
      </div>

      {/* Submit Confirmation Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center gap-2.5 text-slate-900">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
              <h2 className="text-base font-bold">Submit Test & Analyze Weaknesses?</h2>
            </div>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              Once submitted, your score, per-question timing, and weak chapters will be recorded and used to update your 7-day study plan.
            </p>

            <div className="grid grid-cols-3 gap-3 my-5 text-center bg-slate-50 border border-slate-200 rounded-lg p-3">
              <div>
                <p className="text-[11px] text-slate-500">Answered</p>
                <p className="text-lg font-mono font-bold text-[#047857]">{answeredCount}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Skipped</p>
                <p className="text-lg font-mono font-bold text-slate-700">
                  {questions.length - answeredCount}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Marked</p>
                <p className="text-lg font-mono font-bold text-amber-700">{markedCount}</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Continue Test
              </button>
              <button
                type="button"
                onClick={() => void handleFinalizeSubmit()}
                disabled={submitting}
                className="px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-blue-800 cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Submitting...' : 'Confirm & View Scorecard'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
