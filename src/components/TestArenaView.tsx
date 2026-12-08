import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ALL_CHAPTERS, SUBJECT_MAP } from '../data';
import {
  MathQuestion,
  QuestionResponseRecord,
  SubjectId,
  TestAttemptRecord,
  TestLaunchConfig,
} from '../types/exam';
import {
  Clock,
  Flag,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  AlertCircle,
  RotateCcw,
  Target,
  ArrowLeft,
  Lightbulb,
  BookOpen,
} from 'lucide-react';

interface TestArenaViewProps {
  config: TestLaunchConfig;
  questions: MathQuestion[];
  onSaveAttempt: (attempt: TestAttemptRecord) => TestAttemptRecord;
  onExitToHub: () => void;
  onOpenWeaknessPlan: (subject?: SubjectId) => void;
  onRetakeTest: () => void;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const;

function formatClock(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const TestArenaView: React.FC<TestArenaViewProps> = ({
  config,
  questions,
  onSaveAttempt,
  onExitToHub,
  onOpenWeaknessPlan,
  onRetakeTest,
}) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [markedForReview, setMarkedForReview] = useState<Record<string, boolean>>({});
  const [revealedInPractice, setRevealedInPractice] = useState<Record<string, boolean>>({});
  const [timeSpentById, setTimeSpentById] = useState<Record<string, number>>({});
  const [elapsedSec, setElapsedSec] = useState(0);
  const [remainingSec, setRemainingSec] = useState(config.timeLimitSec);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [submittedAttempt, setSubmittedAttempt] = useState<TestAttemptRecord | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong' | 'skipped' | 'correct'>('all');
  const [paletteSection, setPaletteSection] = useState<'all' | SubjectId>('all');

  const submittedRef = useRef(false);
  const chapterNameMap = useMemo(
    () => new Map(ALL_CHAPTERS.map((c) => [c.id, c.shortName])),
    []
  );

  // Detect whether this test spans multiple subjects (Combined 3-Subject CBT)
  const subjectSections = useMemo(() => {
    const order: SubjectId[] = ['math', 'reasoning', 'gs'];
    const sections = order
      .map((subj) => {
        const indices: number[] = [];
        questions.forEach((q, idx) => {
          if ((q.subject ?? 'math') === subj) indices.push(idx);
        });
        return {
          subject: subj,
          label: SUBJECT_MAP[subj].shortName,
          fullLabel: SUBJECT_MAP[subj].name,
          indices,
        };
      })
      .filter((s) => s.indices.length > 0);
    return sections;
  }, [questions]);

  const isMultiSubject = subjectSections.length > 1;
  const currentQuestion = questions[currentIdx];

  // Timer tick (counts elapsed & per-question time; auto-submits in Exam Mode when clock hits 0)
  useEffect(() => {
    if (submittedAttempt) return;
    const interval = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
      if (currentQuestion) {
        setTimeSpentById((prev) => ({
          ...prev,
          [currentQuestion.id]: (prev[currentQuestion.id] || 0) + 1,
        }));
      }
      if (config.mode === 'exam') {
        setRemainingSec((prev) => {
          if (prev <= 1) {
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [submittedAttempt, currentQuestion, config.mode]);

  const finalizeSubmit = () => {
    if (submittedRef.current) return;
    submittedRef.current = true;

    const responses: QuestionResponseRecord[] = questions.map((q) => ({
      questionId: q.id,
      subject: q.subject ?? 'math',
      chapterId: q.chapterId,
      subTopic: q.subTopic,
      difficulty: q.difficulty,
      selectedIndex: answers[q.id] ?? -1,
      correctIndex: q.correctIndex,
      timeSpentSec: timeSpentById[q.id] || 0,
    }));

    let correct = 0;
    let wrong = 0;
    let skipped = 0;
    for (const r of responses) {
      if (r.selectedIndex === -1) skipped++;
      else if (r.selectedIndex === r.correctIndex) correct++;
      else wrong++;
    }

    const attempted = correct + wrong;
    const netScore =
      config.mode === 'exam'
        ? Math.round((correct - wrong / 3) * 100) / 100
        : correct;
    const accuracyPct = attempted > 0 ? Math.round((correct / attempted) * 1000) / 10 : 0;
    const avgTimePerQSec =
      questions.length > 0 ? Math.round(elapsedSec / questions.length) : 0;

    const attemptPayload: TestAttemptRecord = {
      id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      subjectScope: config.subjectScope,
      title: config.title,
      difficultyTier: config.difficultyTier,
      mode: config.mode,
      chapterScope: config.chapterScope,
      durationSec: elapsedSec,
      totalQuestions: questions.length,
      attempted,
      correct,
      wrong,
      skipped,
      netScore,
      maxScore: questions.length,
      accuracyPct,
      avgTimePerQSec,
      responses,
      createdAtMs: Date.now(),
    };

    const saved = onSaveAttempt(attemptPayload);
    setSubmittedAttempt(saved);
  };

  // Trigger auto-submit when Exam Mode timer reaches 0
  useEffect(() => {
    if (config.mode === 'exam' && remainingSec === 0 && !submittedAttempt) {
      finalizeSubmit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remainingSec, config.mode, submittedAttempt]);

  const handleSelectOption = (optionIdx: number) => {
    if (!currentQuestion || submittedAttempt) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optionIdx }));
    if (config.mode === 'practice') {
      setRevealedInPractice((prev) => ({ ...prev, [currentQuestion.id]: true }));
    }
  };

  const handleClearResponse = () => {
    if (!currentQuestion) return;
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[currentQuestion.id];
      return next;
    });
    setRevealedInPractice((prev) => {
      const next = { ...prev };
      delete next[currentQuestion.id];
      return next;
    });
  };

  const handleToggleMark = () => {
    if (!currentQuestion) return;
    setMarkedForReview((prev) => ({
      ...prev,
      [currentQuestion.id]: !prev[currentQuestion.id],
    }));
  };

  const handleSectionJump = (sec: 'all' | SubjectId) => {
    setPaletteSection(sec);
    if (sec !== 'all') {
      const found = subjectSections.find((s) => s.subject === sec);
      if (found && found.indices.length > 0) {
        setCurrentIdx(found.indices[0]);
      }
    }
  };

  const answeredCount = Object.keys(answers).length;
  const markedCount = Object.values(markedForReview).filter(Boolean).length;

  // =========================================================================
  // COMPLETED TEST SCORECARD & FULL SOLUTION REVIEW
  // =========================================================================
  if (submittedAttempt) {
    // Sectional Breakdown (for Combined 3-Subject CBT)
    const sectionalSummary = subjectSections.map((sec) => {
      const secResps = submittedAttempt.responses.filter((r) => r.subject === sec.subject);
      const c = secResps.filter((r) => r.selectedIndex === r.correctIndex).length;
      const w = secResps.filter((r) => r.selectedIndex !== -1 && r.selectedIndex !== r.correctIndex).length;
      const s = secResps.filter((r) => r.selectedIndex === -1).length;
      const att = c + w;
      const net = config.mode === 'exam' ? Math.round((c - w / 3) * 100) / 100 : c;
      const acc = att > 0 ? Math.round((c / att) * 1000) / 10 : 0;
      return {
        subject: sec.subject,
        name: sec.fullLabel,
        total: secResps.length,
        correct: c,
        wrong: w,
        skipped: s,
        netScore: net,
        accuracyPct: acc,
      };
    });

    // Chapter breakdown for this single attempt
    const chapterMap = new Map<
      string,
      { name: string; subject: SubjectId; total: number; correct: number; wrong: number; skipped: number }
    >();
    for (const r of submittedAttempt.responses) {
      const prev = chapterMap.get(r.chapterId) || {
        name: chapterNameMap.get(r.chapterId) || r.chapterId,
        subject: r.subject,
        total: 0,
        correct: 0,
        wrong: 0,
        skipped: 0,
      };
      prev.total++;
      if (r.selectedIndex === -1) prev.skipped++;
      else if (r.selectedIndex === r.correctIndex) prev.correct++;
      else prev.wrong++;
      chapterMap.set(r.chapterId, prev);
    }
    const chapterRows = Array.from(chapterMap.values()).sort(
      (a, b) => b.wrong + b.skipped - (a.wrong + a.skipped)
    );

    const reviewItems = questions
      .map((q, idx) => {
        const resp = submittedAttempt.responses[idx];
        const status =
          resp.selectedIndex === -1
            ? 'skipped'
            : resp.selectedIndex === resp.correctIndex
              ? 'correct'
              : 'wrong';
        return { q, idx, resp, status };
      })
      .filter((item) => reviewFilter === 'all' || item.status === reviewFilter);

    const defaultPlanSubject: SubjectId =
      config.subjectScope === 'combined'
        ? sectionalSummary.slice().sort((a, b) => a.accuracyPct - b.accuracyPct)[0]?.subject ?? 'math'
        : config.subjectScope;

    return (
      <div className="space-y-6">
        {/* Scorecard Header */}
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-[#15803D] mb-1">
                Test Completed · Saved to Browser History
              </div>
              <h1 className="font-display text-2xl font-bold text-[#0F172A]">
                {submittedAttempt.title}
              </h1>
              <p className="text-xs text-[#64748B] mt-1">
                {submittedAttempt.difficultyTier} Level ·{' '}
                {submittedAttempt.mode === 'exam'
                  ? 'Timed RRB CBT Mode (+1 / -0.33)'
                  : 'Untimed Practice Mode'}{' '}
                · Total Time: {formatClock(submittedAttempt.durationSec)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenWeaknessPlan(defaultPlanSubject)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-[#1E40AF] transition-colors"
              >
                <Target className="w-3.5 h-3.5" />
                View Weaknesses & 7-Day Plan
              </button>
              <button
                type="button"
                onClick={onRetakeTest}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] text-xs font-semibold hover:bg-[#F8FAFC] transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Retake
              </button>
              <button
                type="button"
                onClick={onExitToHub}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] text-xs font-semibold hover:text-[#0F172A] transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                All Tests
              </button>
            </div>
          </div>

          {/* Key Scorecard KPIs */}
          <div className="mt-6 pt-6 border-t border-[#E2E8F0] grid grid-cols-2 sm:grid-cols-5 gap-4">
            <div>
              <div className="text-[11px] text-[#64748B] font-medium">Net Score</div>
              <div className="font-mono text-2xl font-bold text-[#0F172A] mt-0.5 tabular-nums">
                {submittedAttempt.netScore.toFixed(2)}
                <span className="text-sm text-[#64748B] font-normal">
                  /{submittedAttempt.maxScore}
                </span>
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#64748B] font-medium">Accuracy</div>
              <div
                className={`font-mono text-2xl font-bold mt-0.5 tabular-nums ${
                  submittedAttempt.accuracyPct >= 75
                    ? 'text-[#15803D]'
                    : submittedAttempt.accuracyPct >= 55
                      ? 'text-[#B45309]'
                      : 'text-[#DC2626]'
                }`}
              >
                {submittedAttempt.accuracyPct}%
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#64748B] font-medium">Correct</div>
              <div className="font-mono text-2xl font-bold text-[#15803D] mt-0.5 tabular-nums">
                {submittedAttempt.correct}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#64748B] font-medium">Wrong (-1/3)</div>
              <div className="font-mono text-2xl font-bold text-[#DC2626] mt-0.5 tabular-nums">
                {submittedAttempt.wrong}
                {submittedAttempt.mode === 'exam' && submittedAttempt.wrong > 0 && (
                  <span className="text-xs font-normal text-[#DC2626] ml-1">
                    (-{(submittedAttempt.wrong / 3).toFixed(2)})
                  </span>
                )}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#64748B] font-medium">Skipped · Pace</div>
              <div className="font-mono text-2xl font-bold text-[#475569] mt-0.5 tabular-nums">
                {submittedAttempt.skipped}
                <span className="text-xs font-normal text-[#64748B] ml-1.5">
                  ({submittedAttempt.avgTimePerQSec}s/Q)
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 3-Subject Sectional Scorecard (for Combined CBT Mocks) */}
        {isMultiSubject && (
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                3-Subject Sectional Scorecard
              </h2>
              <span className="text-xs text-[#64748B]">
                Click any subject to open its dedicated Weakness Diagnostic & 7-Day Plan
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {sectionalSummary.map((sec) => {
                const meta = SUBJECT_MAP[sec.subject];
                return (
                  <button
                    key={sec.subject}
                    type="button"
                    onClick={() => onOpenWeaknessPlan(sec.subject)}
                    className="text-left border border-[#E2E8F0] rounded-xl p-4 hover:border-[#CBD5E1] hover:bg-[#F8FAFC] transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className={`text-xs font-bold uppercase tracking-wider ${meta.accentTextClass}`}>
                        {sec.name}
                      </span>
                      <span className="font-mono text-xs text-[#64748B] tabular-nums">
                        {sec.total} Qs
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between">
                      <span className="font-mono text-xl font-bold text-[#0F172A] tabular-nums">
                        {sec.netScore.toFixed(2)}/{sec.total}
                      </span>
                      <span
                        className={`font-mono text-sm font-bold tabular-nums ${
                          sec.accuracyPct >= 75
                            ? 'text-[#15803D]'
                            : sec.accuracyPct >= 55
                              ? 'text-[#B45309]'
                              : 'text-[#DC2626]'
                        }`}
                      >
                        {sec.accuracyPct}% acc
                      </span>
                    </div>
                    <div className="mt-2 pt-2 border-t border-[#F1F5F9] flex items-center justify-between text-[11px] text-[#64748B] font-mono tabular-nums">
                      <span>
                        <span className="text-[#15803D]">{sec.correct} C</span> ·{' '}
                        <span className="text-[#DC2626]">{sec.wrong} W</span> · {sec.skipped} S
                      </span>
                      <span className="text-[#1D4ED8] font-sans font-semibold">Plan →</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Chapter-Wise Breakdown */}
        <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E2E8F0]">
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              Chapter-Wise Breakdown (This Test)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                  <th className="py-2.5 px-4">Chapter</th>
                  {isMultiSubject && <th className="py-2.5 px-3">Subject</th>}
                  <th className="py-2.5 px-3 text-right">Questions</th>
                  <th className="py-2.5 px-3 text-right">Correct</th>
                  <th className="py-2.5 px-3 text-right">Wrong</th>
                  <th className="py-2.5 px-3 text-right">Skipped</th>
                  <th className="py-2.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {chapterRows.map((row) => {
                  const att = row.correct + row.wrong;
                  const acc = att > 0 ? Math.round((row.correct / att) * 100) : 0;
                  const needsWork = row.wrong > 0 || row.skipped > 0;
                  return (
                    <tr key={`${row.subject}-${row.name}`}>
                      <td className="py-2.5 px-4 font-semibold text-[#0F172A]">{row.name}</td>
                      {isMultiSubject && (
                        <td className={`py-2.5 px-3 font-medium ${SUBJECT_MAP[row.subject].accentTextClass}`}>
                          {SUBJECT_MAP[row.subject].shortName}
                        </td>
                      )}
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">{row.total}</td>
                      <td className="py-2.5 px-3 text-right font-mono text-[#15803D] tabular-nums">
                        {row.correct}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-[#DC2626] tabular-nums">
                        {row.wrong}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-[#64748B] tabular-nums">
                        {row.skipped}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        {needsWork ? (
                          <span className="text-[#DC2626] font-semibold">
                            Needs Review ({acc}%)
                          </span>
                        ) : (
                          <span className="text-[#15803D] font-semibold">Strong (100%)</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Full Solution Review */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              Step-by-Step Solution Review
            </h2>
            <div className="inline-flex items-center bg-[#F1F5F9] rounded-lg p-1 text-xs font-medium">
              {(['all', 'wrong', 'skipped', 'correct'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setReviewFilter(tab)}
                  className={`px-3 py-1 rounded-md capitalize transition-colors ${
                    reviewFilter === tab
                      ? 'bg-white text-[#0F172A] shadow-xs font-semibold'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {reviewItems.map(({ q, idx, resp, status }) => {
            const qSubj = q.subject ?? 'math';
            const subjMeta = SUBJECT_MAP[qSubj];
            return (
              <div key={q.id} className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 font-medium text-[#475569]">
                    <span className="font-mono font-bold text-[#0F172A]">Q{idx + 1}.</span>
                    <span className={`font-semibold ${subjMeta.accentTextClass}`}>
                      {subjMeta.shortName}
                    </span>
                    <span>·</span>
                    <span>{chapterNameMap.get(q.chapterId)}</span>
                    <span>·</span>
                    <span>{q.subTopic}</span>
                    <span>·</span>
                    <span className="font-mono text-[#64748B]">{resp.timeSpentSec}s</span>
                  </div>
                  <div className="inline-flex items-center gap-1.5 font-semibold">
                    {status === 'correct' && (
                      <span className="inline-flex items-center gap-1 text-[#15803D]">
                        <CheckCircle2 className="w-4 h-4" /> Correct
                      </span>
                    )}
                    {status === 'wrong' && (
                      <span className="inline-flex items-center gap-1 text-[#DC2626]">
                        <XCircle className="w-4 h-4" /> Wrong (Marked {OPTION_LABELS[resp.selectedIndex]})
                      </span>
                    )}
                    {status === 'skipped' && (
                      <span className="inline-flex items-center gap-1 text-[#64748B]">
                        <AlertCircle className="w-4 h-4" /> Skipped
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-sm font-medium text-[#0F172A] leading-relaxed">
                  {q.questionText}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, optIdx) => {
                    const isRight = optIdx === q.correctIndex;
                    const isPickedWrong = optIdx === resp.selectedIndex && !isRight;
                    return (
                      <div
                        key={optIdx}
                        className={`px-3.5 py-2.5 rounded-lg border text-xs flex items-center gap-2 ${
                          isRight
                            ? 'bg-[#F0FDF4] border-[#86EFAC] text-[#14532D] font-semibold'
                            : isPickedWrong
                              ? 'bg-[#FEF2F2] border-[#FCA5A5] text-[#991B1B] font-semibold'
                              : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#475569]'
                        }`}
                      >
                        <span className="font-mono font-bold">({OPTION_LABELS[optIdx]})</span>
                        <span>{opt}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 space-y-2.5 text-xs">
                  <div>
                    <div className="font-semibold text-[#0F172A] mb-1">Step-by-Step Solution</div>
                    <ol className="list-decimal list-inside space-y-1 text-[#334155]">
                      {q.stepByStep.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ol>
                  </div>
                  <div className="pt-2 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-start gap-3">
                    <div className="flex-1 text-[#1E3A8A]">
                      <span className="font-semibold inline-flex items-center gap-1 mr-1">
                        <Lightbulb className="w-3.5 h-3.5" /> {subjMeta.trickLabel}:
                      </span>
                      {q.shortcutTrick}
                    </div>
                    <div className="text-[#475569] font-mono text-[11px] bg-white px-2.5 py-1 rounded border border-[#E2E8F0]">
                      {q.formula}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // =========================================================================
  // ACTIVE TEST INTERFACE (TIMED CBT EXAM OR UNTIMED PRACTICE)
  // =========================================================================
  if (!currentQuestion) {
    return (
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-8 text-center">
        <p className="text-sm font-semibold text-[#0F172A]">No questions found for this test.</p>
        <button
          type="button"
          onClick={onExitToHub}
          className="mt-4 px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold"
        >
          Back to Mock Tests
        </button>
      </div>
    );
  }

  const currentSubject: SubjectId = currentQuestion.subject ?? 'math';
  const currentSubjectMeta = SUBJECT_MAP[currentSubject];
  const selectedOpt = answers[currentQuestion.id];
  const showPracticeFeedback =
    config.mode === 'practice' && Boolean(revealedInPractice[currentQuestion.id]);
  const isTimeLow = config.mode === 'exam' && remainingSec <= 120;

  const visiblePaletteIndices =
    paletteSection === 'all'
      ? questions.map((_, i) => i)
      : subjectSections.find((s) => s.subject === paletteSection)?.indices ?? [];

  return (
    <div className="space-y-4">
      {/* Top Test Bar */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#64748B]">
            <span className="font-semibold text-[#0F172A]">{config.title}</span>
            <span>·</span>
            <span>{config.difficultyTier}</span>
            <span>·</span>
            <span>{config.mode === 'exam' ? 'Exam (-1/3)' : 'Practice'}</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-mono text-sm font-bold tabular-nums ${
              isTimeLow
                ? 'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]'
                : 'bg-[#F1F5F9] text-[#0F172A]'
            }`}
          >
            <Clock className="w-4 h-4" />
            {config.mode === 'exam' ? formatClock(remainingSec) : formatClock(elapsedSec)}
          </div>

          {!confirmSubmit ? (
            <button
              type="button"
              onClick={() => setConfirmSubmit(true)}
              className="px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B] transition-colors"
            >
              Submit Test
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={finalizeSubmit}
                className="px-3.5 py-2 rounded-lg bg-[#DC2626] text-white text-xs font-semibold hover:bg-[#B91C1C]"
              >
                Confirm ({answeredCount}/{questions.length})
              </button>
              <button
                type="button"
                onClick={() => setConfirmSubmit(false)}
                className="px-2.5 py-2 rounded-lg border border-[#CBD5E1] text-xs font-medium text-[#475569] hover:text-[#0F172A]"
              >
                Cancel
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onExitToHub}
            className="text-xs font-medium text-[#64748B] hover:text-[#0F172A]"
          >
            Exit
          </button>
        </div>
      </div>

      {/* Main CBT Grid: Question Area + Palette Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Question Card */}
        <div className="lg:col-span-8 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-5">
          {/* Question Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F1F5F9] text-xs text-[#64748B]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono font-bold text-sm text-[#0F172A] tabular-nums">
                Question {currentIdx + 1} / {questions.length}
              </span>
              <span>·</span>
              <span className={`font-semibold ${currentSubjectMeta.accentTextClass}`}>
                {currentSubjectMeta.shortName}
              </span>
              <span>·</span>
              <span className="font-medium text-[#334155]">
                {chapterNameMap.get(currentQuestion.chapterId)}
              </span>
              <span>·</span>
              <span>{currentQuestion.subTopic}</span>
            </div>
            <div className="font-mono text-[11px]">
              {currentQuestion.exam} {currentQuestion.year}
            </div>
          </div>

          {/* Question Text */}
          <div className="text-base font-medium text-[#0F172A] leading-relaxed">
            {currentQuestion.questionText}
          </div>

          {/* 4 Options */}
          <div className="space-y-2.5">
            {currentQuestion.options.map((option, optIdx) => {
              const isSelected = selectedOpt === optIdx;
              const isCorrect = optIdx === currentQuestion.correctIndex;

              let optionStyle =
                'border-[#E2E8F0] bg-white hover:border-[#94A3B8] text-[#0F172A]';
              if (showPracticeFeedback) {
                if (isCorrect) {
                  optionStyle = 'border-[#22C55E] bg-[#F0FDF4] text-[#14532D] font-semibold';
                } else if (isSelected && !isCorrect) {
                  optionStyle = 'border-[#EF4444] bg-[#FEF2F2] text-[#991B1B] font-semibold';
                } else {
                  optionStyle = 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]';
                }
              } else if (isSelected) {
                optionStyle = 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1E3A8A] font-semibold';
              }

              return (
                <button
                  key={optIdx}
                  type="button"
                  onClick={() => handleSelectOption(optIdx)}
                  className={`w-full text-left px-4 py-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 text-sm ${optionStyle}`}
                >
                  <div className="flex items-start gap-3">
                    <span className="font-mono text-xs font-bold mt-0.5">
                      ({OPTION_LABELS[optIdx]})
                    </span>
                    <span>{option}</span>
                  </div>
                  {showPracticeFeedback && isCorrect && (
                    <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                  )}
                  {showPracticeFeedback && isSelected && !isCorrect && (
                    <XCircle className="w-4 h-4 text-[#DC2626] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Practice Mode Instant Feedback */}
          {showPracticeFeedback && (
            <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 space-y-2.5 text-xs">
              <div className="font-semibold text-[#0F172A] flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-[#1D4ED8]" />
                Instant Solution & {currentSubjectMeta.trickLabel}
              </div>
              <ol className="list-decimal list-inside space-y-1 text-[#334155]">
                {currentQuestion.stepByStep.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
              <div className="pt-2 border-t border-[#E2E8F0] text-[#1E3A8A]">
                <span className="font-semibold">{currentSubjectMeta.trickLabel}: </span>
                {currentQuestion.shortcutTrick}
              </div>
            </div>
          )}

          {/* Question Footer Controls */}
          <div className="pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleMark}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors ${
                  markedForReview[currentQuestion.id]
                    ? 'bg-[#FEF3C7] border-[#F59E0B] text-[#92400E]'
                    : 'bg-white border-[#CBD5E1] text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                {markedForReview[currentQuestion.id] ? 'Marked' : 'Mark for Review'}
              </button>

              {selectedOpt !== undefined && (
                <button
                  type="button"
                  onClick={handleClearResponse}
                  className="px-3 py-2 rounded-lg border border-[#E2E8F0] text-xs font-medium text-[#64748B] hover:text-[#0F172A]"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F172A] disabled:opacity-40 hover:bg-[#F8FAFC]"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Prev
              </button>
              {currentIdx < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-[#1E40AF]"
                >
                  Save & Next
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmSubmit(true)}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-[#15803D] text-white text-xs font-semibold hover:bg-[#166534]"
                >
                  Finish Test
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right: Question Palette */}
        <aside className="lg:col-span-4 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[#0F172A]">Question Palette</h3>
            <span className="font-mono text-xs text-[#64748B] tabular-nums">
              {answeredCount}/{questions.length} answered
            </span>
          </div>

          {/* Combined 3-Subject Section Jump Bar */}
          {isMultiSubject && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-[#64748B]">Jump by CBT Section</div>
              <div className="grid grid-cols-4 gap-1 bg-[#F1F5F9] p-1 rounded-lg">
                <button
                  type="button"
                  onClick={() => handleSectionJump('all')}
                  className={`py-1.5 rounded-md text-[11px] font-semibold transition-colors ${
                    paletteSection === 'all'
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  All ({questions.length})
                </button>
                {subjectSections.map((sec) => (
                  <button
                    key={sec.subject}
                    type="button"
                    onClick={() => handleSectionJump(sec.subject)}
                    className={`py-1.5 rounded-md text-[11px] font-semibold transition-colors ${
                      paletteSection === sec.subject
                        ? `bg-white shadow-xs ${SUBJECT_MAP[sec.subject].accentTextClass}`
                        : 'text-[#64748B] hover:text-[#0F172A]'
                    }`}
                  >
                    {sec.label === 'General Studies' ? 'GS' : sec.label} ({sec.indices.length})
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-5 gap-2">
            {visiblePaletteIndices.map((idx) => {
              const q = questions[idx];
              const isCurrent = idx === currentIdx;
              const isAnswered = answers[q.id] !== undefined;
              const isMarked = Boolean(markedForReview[q.id]);

              let btnClass = 'bg-[#F8FAFC] border-[#E2E8F0] text-[#475569]';
              if (isMarked) {
                btnClass = 'bg-[#FEF3C7] border-[#F59E0B] text-[#92400E]';
              } else if (isAnswered) {
                btnClass = 'bg-[#1D4ED8] border-[#1D4ED8] text-white';
              }
              if (isCurrent) {
                btnClass += ' ring-2 ring-[#0F172A] ring-offset-1';
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  className={`h-9 rounded-lg border font-mono text-xs font-semibold transition-all tabular-nums ${btnClass}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-[#F1F5F9] grid grid-cols-2 gap-2 text-[11px] text-[#64748B]">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-[#1D4ED8]" />
              Answered ({answeredCount})
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-[#FEF3C7] border border-[#F59E0B]" />
              Review ({markedCount})
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-[#F8FAFC] border border-[#E2E8F0]" />
              Unanswered ({questions.length - answeredCount})
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded border-2 border-[#0F172A]" />
              Current
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
