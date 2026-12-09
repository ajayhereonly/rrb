import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ALL_CHAPTERS, ALL_QUESTIONS, SUBJECT_MAP } from '../data';
import {
  MathQuestion,
  QuestionResponseRecord,
  SubjectId,
  TestAttemptRecord,
  TestLaunchConfig,
} from '../types/exam';
import { useStudyStore } from '../context/StudyStoreContext';
import { generateSimilarAiQuestion } from '../utils/aiClient';
import { getLocalizedQuestionText, t } from '../utils/i18n';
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
  Brain,
  Sparkles,
  Loader2,
  Globe,
  Grid,
  X,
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
const ALL_SUBJECT_ORDER: SubjectId[] = [
  'math',
  'reasoning',
  'gs',
  'raj-gk',
  'raj-cdp',
  'raj-math-sci',
  'raj-cet-lang',
];

function formatClock(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const TestArenaView: React.FC<TestArenaViewProps> = ({
  config,
  questions: initialQuestions,
  onSaveAttempt,
  onExitToHub,
  onOpenWeaknessPlan,
  onRetakeTest,
}) => {
  const {
    preferences,
    updatePreferences,
    hindiCache,
    translateQuestionsToHindi,
    recordConceptMastered,
    saveAiQuestions,
  } = useStudyStore();

  const lang = preferences.language;
  const isMobileMode = preferences.mobileMode;

  const [activeQuestions, setActiveQuestions] = useState<MathQuestion[]>(initialQuestions);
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
  const [mobilePaletteOpen, setMobilePaletteOpen] = useState(false);

  // Concept-Mastery Loop state (Wrong -> Read Solution -> Similar Question Next)
  const [conceptLoopEnabled, setConceptLoopEnabled] = useState<boolean>(
    config.mode === 'practice' && (config.adaptiveMasteryLoop ?? true)
  );
  const [queuedForParent, setQueuedForParent] = useState<Record<string, boolean>>({});
  const [reinforcementMeta, setReinforcementMeta] = useState<
    Record<string, { subTopic: string; chapterName: string; isAi: boolean }>
  >({});
  const [masteredFeedback, setMasteredFeedback] = useState<string | null>(null);
  const [loadingSimilar, setLoadingSimilar] = useState(false);
  const [similarError, setSimilarError] = useState<string | null>(null);
  const [translatingHindi, setTranslatingHindi] = useState(false);

  const submittedRef = useRef(false);
  const chapterNameMap = useMemo(
    () =>
      new Map(
        ALL_CHAPTERS.map((c) => [c.id, lang === 'hi' && c.hiName ? c.hiName : c.shortName])
      ),
    [lang]
  );

  // Reset if initialQuestions prop changes (e.g., retake)
  useEffect(() => {
    setActiveQuestions(initialQuestions);
  }, [initialQuestions]);

  // Multi-subject sections (works for both RRB and Rajasthan Combined Mocks)
  const subjectSections = useMemo(() => {
    return ALL_SUBJECT_ORDER.map((subj) => {
      const indices: number[] = [];
      activeQuestions.forEach((q, idx) => {
        if ((q.subject ?? 'math') === subj) indices.push(idx);
      });
      return {
        subject: subj,
        label: lang === 'hi' ? SUBJECT_MAP[subj].hiShortName : SUBJECT_MAP[subj].shortName,
        fullLabel: lang === 'hi' ? SUBJECT_MAP[subj].hiName : SUBJECT_MAP[subj].name,
        indices,
      };
    }).filter((s) => s.indices.length > 0);
  }, [activeQuestions, lang]);

  const isMultiSubject = subjectSections.length > 1;
  const currentQuestion = activeQuestions[currentIdx];

  // Auto-translate active question if user is in Hindi mode and question lacks native Hindi
  useEffect(() => {
    if (!currentQuestion || lang !== 'hi') return;
    if (currentQuestion.hiQuestionText || hindiCache[currentQuestion.id]) return;
    let active = true;
    setTranslatingHindi(true);
    void translateQuestionsToHindi([currentQuestion]).finally(() => {
      if (active) setTranslatingHindi(false);
    });
    return () => {
      active = false;
    };
  }, [currentQuestion, lang, hindiCache, translateQuestionsToHindi]);

  // Timer tick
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
        setRemainingSec((prev) => (prev <= 1 ? 0 : prev - 1));
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [submittedAttempt, currentQuestion, config.mode]);

  const finalizeSubmit = () => {
    if (submittedRef.current) return;
    submittedRef.current = true;

    const responses: QuestionResponseRecord[] = activeQuestions.map((q) => ({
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
      config.mode === 'exam' ? Math.round((correct - wrong / 3) * 100) / 100 : correct;
    const accuracyPct = attempted > 0 ? Math.round((correct / attempted) * 1000) / 10 : 0;
    const avgTimePerQSec =
      activeQuestions.length > 0 ? Math.round(elapsedSec / activeQuestions.length) : 0;

    const attemptPayload: TestAttemptRecord = {
      id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      examTrack:
        config.examTrack ??
        (config.subjectScope.startsWith('raj-') ? 'rajasthan' : 'rrb'),
      subjectScope: config.subjectScope,
      title: config.title,
      difficultyTier: config.difficultyTier,
      mode: config.mode,
      chapterScope: config.chapterScope,
      durationSec: elapsedSec,
      totalQuestions: activeQuestions.length,
      attempted,
      correct,
      wrong,
      skipped,
      netScore,
      maxScore: activeQuestions.length,
      accuracyPct,
      avgTimePerQSec,
      responses,
      createdAtMs: Date.now(),
    };

    const saved = onSaveAttempt(attemptPayload);
    setSubmittedAttempt(saved);
  };

  useEffect(() => {
    if (config.mode === 'exam' && remainingSec === 0 && !submittedAttempt) {
      finalizeSubmit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remainingSec, config.mode, submittedAttempt]);

  const handleSelectOption = (optionIdx: number) => {
    if (!currentQuestion || submittedAttempt) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optionIdx }));
    setSimilarError(null);
    if (config.mode === 'practice') {
      setRevealedInPractice((prev) => ({ ...prev, [currentQuestion.id]: true }));
      const isRight = optionIdx === currentQuestion.correctIndex;
      const reinf = reinforcementMeta[currentQuestion.id];
      if (isRight && reinf) {
        setMasteredFeedback(reinf.subTopic);
        void recordConceptMastered(reinf.subTopic, reinf.chapterName);
      } else if (isRight) {
        setMasteredFeedback(null);
      }
    }
  };

  /**
   * Queues a matching-concept reinforcement question right after the current question
   * (Pulls unseen bank Q first for instant zero-latency speed, or generates a fresh bilingual AI question!)
   */
  const queueSimilarQuestionNext = async (forceAi = false) => {
    if (!currentQuestion || loadingSimilar) return;
    setLoadingSimilar(true);
    setSimilarError(null);
    setMasteredFeedback(null);

    const existingIds = new Set(activeQuestions.map((q) => q.id));
    const chapterName = chapterNameMap.get(currentQuestion.chapterId) || currentQuestion.chapterId;

    try {
      let nextQ: MathQuestion | undefined;

      if (!forceAi) {
        // Priority 1: Same chapter + same subTopic unseen question
        nextQ = ALL_QUESTIONS.find(
          (q) =>
            !existingIds.has(q.id) &&
            q.chapterId === currentQuestion.chapterId &&
            q.subTopic.toLowerCase() === currentQuestion.subTopic.toLowerCase()
        );
        // Priority 2: Same chapter + same difficulty unseen question
        if (!nextQ) {
          nextQ = ALL_QUESTIONS.find(
            (q) =>
              !existingIds.has(q.id) &&
              q.chapterId === currentQuestion.chapterId &&
              q.difficulty === currentQuestion.difficulty
          );
        }
      }

      let isAi = false;
      if (!nextQ) {
        nextQ = await generateSimilarAiQuestion(currentQuestion, chapterName);
        isAi = true;
        // Persist AI-generated question to user's Firestore bank silently
        void saveAiQuestions([nextQ]);
      }

      const insertAt = currentIdx + 1;
      setActiveQuestions((prev) => [
        ...prev.slice(0, insertAt),
        nextQ!,
        ...prev.slice(insertAt),
      ]);
      setQueuedForParent((prev) => ({ ...prev, [currentQuestion.id]: true }));
      setReinforcementMeta((prev) => ({
        ...prev,
        [nextQ!.id]: {
          subTopic: currentQuestion.subTopic,
          chapterName,
          isAi,
        },
      }));
      setCurrentIdx(insertAt);
    } catch (err) {
      setSimilarError(
        err instanceof Error ? err.message : 'Could not load a similar question right now.'
      );
    } finally {
      setLoadingSimilar(false);
    }
  };

  const handleNextQuestion = () => {
    if (!currentQuestion) return;
    setMasteredFeedback(null);
    const selectedOpt = answers[currentQuestion.id];
    const wasWrongAndRevealed =
      config.mode === 'practice' &&
      conceptLoopEnabled &&
      revealedInPractice[currentQuestion.id] &&
      selectedOpt !== undefined &&
      selectedOpt !== currentQuestion.correctIndex &&
      !queuedForParent[currentQuestion.id];

    if (wasWrongAndRevealed) {
      void queueSimilarQuestionNext(false);
      return;
    }

    if (currentIdx < activeQuestions.length - 1) {
      setCurrentIdx((i) => i + 1);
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
    const sectionalSummary = subjectSections.map((sec) => {
      const secResps = submittedAttempt.responses.filter((r) => r.subject === sec.subject);
      const c = secResps.filter((r) => r.selectedIndex === r.correctIndex).length;
      const w = secResps.filter(
        (r) => r.selectedIndex !== -1 && r.selectedIndex !== r.correctIndex
      ).length;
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

    const reviewItems = activeQuestions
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
        ? sectionalSummary.slice().sort((a, b) => a.accuracyPct - b.accuracyPct)[0]?.subject ??
          (config.examTrack === 'rajasthan' ? 'raj-gk' : 'math')
        : config.subjectScope;

    return (
      <div className="space-y-6">
        <div className="bg-surface border border-hairline rounded-2xl p-5 sm:p-7">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-accent mb-1">
                {lang === 'hi'
                  ? 'टेस्ट पूर्ण · क्लाउड में सुरक्षित किया गया'
                  : 'Test Completed · Synced to Cloud Profile'}
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-ink">
                {submittedAttempt.title}
              </h1>
              <p className="text-xs text-muted mt-1">
                {submittedAttempt.difficultyTier} ·{' '}
                {submittedAttempt.mode === 'exam'
                  ? 'Timed CBT Mode (+1 / -0.33)'
                  : 'Concept-Mastery Practice Mode'}{' '}
                · {formatClock(submittedAttempt.durationSec)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenWeaknessPlan(defaultPlanSubject)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand text-white text-xs font-semibold hover:opacity-95 cursor-pointer"
              >
                <Target className="w-3.5 h-3.5" />
                {lang === 'hi' ? 'कमज़ोरी और 7-दिन प्लान देखें' : 'Weaknesses & 7-Day Plan'}
              </button>
              <button
                type="button"
                onClick={onRetakeTest}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-hairline bg-surface text-ink text-xs font-semibold hover:bg-surface-muted cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {lang === 'hi' ? 'पुनः दें' : 'Retake'}
              </button>
              <button
                type="button"
                onClick={onExitToHub}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-hairline bg-surface-muted/50 text-secondary text-xs font-semibold hover:text-ink cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {lang === 'hi' ? 'सभी टेस्ट' : 'All Tests'}
              </button>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-hairline grid grid-cols-2 sm:grid-cols-5 gap-4">
            <div>
              <div className="text-[11px] text-muted font-medium">
                {lang === 'hi' ? 'नेट स्कोर' : 'Net Score'}
              </div>
              <div className="font-mono text-2xl font-bold text-ink mt-0.5 tabular-nums">
                {submittedAttempt.netScore.toFixed(2)}
                <span className="text-sm text-muted font-normal">/{submittedAttempt.maxScore}</span>
              </div>
            </div>
            <div>
              <div className="text-[11px] text-muted font-medium">
                {lang === 'hi' ? 'सटीकता' : 'Accuracy'}
              </div>
              <div
                className={`font-mono text-2xl font-bold mt-0.5 tabular-nums ${
                  submittedAttempt.accuracyPct >= 75
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : submittedAttempt.accuracyPct >= 55
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {submittedAttempt.accuracyPct}%
              </div>
            </div>
            <div>
              <div className="text-[11px] text-muted font-medium">
                {lang === 'hi' ? 'सही' : 'Correct'}
              </div>
              <div className="font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 tabular-nums">
                {submittedAttempt.correct}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-muted font-medium">
                {lang === 'hi' ? 'गलत (-1/3)' : 'Wrong (-1/3)'}
              </div>
              <div className="font-mono text-2xl font-bold text-rose-600 dark:text-rose-400 mt-0.5 tabular-nums">
                {submittedAttempt.wrong}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-muted font-medium">
                {lang === 'hi' ? 'छोड़े · गति' : 'Skipped · Pace'}
              </div>
              <div className="font-mono text-2xl font-bold text-secondary mt-0.5 tabular-nums">
                {submittedAttempt.skipped}
                <span className="text-xs font-normal text-muted ml-1">
                  ({submittedAttempt.avgTimePerQSec}s/Q)
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Sectional Breakdown */}
        {isMultiSubject && (
          <div className="bg-surface border border-hairline rounded-2xl p-5">
            <h2 className="text-base font-bold text-ink mb-3">
              {lang === 'hi' ? 'विषय-वार स्कोरकार्ड' : 'Sectional Scorecard'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {sectionalSummary.map((sec) => {
                const meta = SUBJECT_MAP[sec.subject];
                return (
                  <button
                    key={sec.subject}
                    type="button"
                    onClick={() => onOpenWeaknessPlan(sec.subject)}
                    className="text-left border border-hairline rounded-xl p-4 hover:border-brand bg-surface-muted/30 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className={`text-xs font-bold ${meta.accentTextClass}`}>
                        {sec.name}
                      </span>
                      <span className="font-mono text-xs text-muted">{sec.total} Qs</span>
                    </div>
                    <div className="flex items-baseline justify-between">
                      <span className="font-mono text-lg font-bold text-ink tabular-nums">
                        {sec.netScore.toFixed(2)}/{sec.total}
                      </span>
                      <span className="font-mono text-sm font-bold text-accent tabular-nums">
                        {sec.accuracyPct}%
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Chapter Table */}
        <div className="bg-surface border border-hairline rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-hairline">
            <h2 className="text-sm font-bold text-ink">
              {lang === 'hi' ? 'अध्याय-वार विश्लेषण' : 'Chapter-Wise Breakdown'}
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-hairline bg-surface-muted/50 text-[11px] font-semibold text-muted uppercase">
                  <th className="py-2.5 px-4">{lang === 'hi' ? 'अध्याय' : 'Chapter'}</th>
                  <th className="py-2.5 px-3 text-right">Qs</th>
                  <th className="py-2.5 px-3 text-right">{lang === 'hi' ? 'सही' : 'Correct'}</th>
                  <th className="py-2.5 px-3 text-right">{lang === 'hi' ? 'गलत' : 'Wrong'}</th>
                  <th className="py-2.5 px-4 text-right">{lang === 'hi' ? 'स्थिति' : 'Status'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {chapterRows.map((row) => {
                  const att = row.correct + row.wrong;
                  const acc = att > 0 ? Math.round((row.correct / att) * 100) : 0;
                  const needsWork = row.wrong > 0 || row.skipped > 0;
                  return (
                    <tr key={`${row.subject}-${row.name}`}>
                      <td className="py-2.5 px-4 font-semibold text-ink">{row.name}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">{row.total}</td>
                      <td className="py-2.5 px-3 text-right font-mono text-emerald-600 dark:text-emerald-400">
                        {row.correct}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-rose-600 dark:text-rose-400">
                        {row.wrong}
                      </td>
                      <td className="py-2.5 px-4 text-right font-semibold">
                        {needsWork ? (
                          <span className="text-rose-600 dark:text-rose-400">Review ({acc}%)</span>
                        ) : (
                          <span className="text-emerald-600 dark:text-emerald-400">Strong (100%)</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Solution Review */}
        <div className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-ink">
              {lang === 'hi' ? 'विस्तृत हल समीक्षा' : 'Step-by-Step Solution Review'}
            </h2>
            <div className="inline-flex items-center bg-surface-muted rounded-lg p-1 text-xs font-medium">
              {(['all', 'wrong', 'skipped', 'correct'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setReviewFilter(tab)}
                  className={`px-3 py-1 rounded-md capitalize transition-colors cursor-pointer ${
                    reviewFilter === tab
                      ? 'bg-surface text-ink shadow-xs font-semibold'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {reviewItems.map(({ q, idx, resp, status }) => {
            const loc = getLocalizedQuestionText(q, lang, hindiCache);
            const subjMeta = SUBJECT_MAP[q.subject ?? 'math'];
            return (
              <div
                key={q.id}
                className="bg-surface border border-hairline rounded-2xl p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5 text-muted">
                    <span className="font-mono font-bold text-ink">Q{idx + 1}.</span>
                    <span className={`font-semibold ${subjMeta.accentTextClass}`}>
                      {lang === 'hi' ? subjMeta.hiShortName : subjMeta.shortName}
                    </span>
                    <span>·</span>
                    <span>{q.subTopic}</span>
                    <span>·</span>
                    <span className="font-mono">{resp.timeSpentSec}s</span>
                  </div>
                  <div className="font-semibold">
                    {status === 'correct' && (
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="w-4 h-4" /> Correct
                      </span>
                    )}
                    {status === 'wrong' && (
                      <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                        <XCircle className="w-4 h-4" /> Wrong ({OPTION_LABELS[resp.selectedIndex]})
                      </span>
                    )}
                    {status === 'skipped' && (
                      <span className="inline-flex items-center gap-1 text-muted">
                        <AlertCircle className="w-4 h-4" /> Skipped
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-sm font-medium text-ink leading-relaxed">{loc.questionText}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {loc.options.map((opt, optIdx) => {
                    const isRight = optIdx === q.correctIndex;
                    const isPickedWrong = optIdx === resp.selectedIndex && !isRight;
                    return (
                      <div
                        key={optIdx}
                        className={`px-3 py-2 rounded-lg border text-xs flex items-center gap-2 ${
                          isRight
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 text-emerald-900 dark:text-emerald-200 font-semibold'
                            : isPickedWrong
                              ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-400 text-rose-900 dark:text-rose-200 font-semibold'
                              : 'bg-surface-muted/40 border-hairline text-secondary'
                        }`}
                      >
                        <span className="font-mono font-bold">({OPTION_LABELS[optIdx]})</span>
                        <span>{opt}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="bg-surface-muted/50 border border-hairline rounded-xl p-3.5 space-y-2 text-xs">
                  <ol className="list-decimal list-inside space-y-1 text-secondary">
                    {loc.stepByStep.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ol>
                  <div className="pt-2 border-t border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="text-brand font-medium">
                      <Lightbulb className="w-3.5 h-3.5 inline mr-1" />
                      {loc.shortcutTrick}
                    </div>
                    <div className="font-mono text-[11px] text-muted bg-surface px-2 py-0.5 rounded border border-hairline">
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
  // ACTIVE TEST INTERFACE (TIMED CBT EXAM OR CONCEPT-MASTERY PRACTICE)
  // =========================================================================
  if (!currentQuestion) {
    return (
      <div className="bg-surface border border-hairline rounded-2xl p-8 text-center">
        <p className="text-sm font-semibold text-ink">No questions found for this test.</p>
        <button
          type="button"
          onClick={onExitToHub}
          className="mt-4 px-4 py-2 rounded-lg bg-brand text-white text-xs font-semibold cursor-pointer"
        >
          Back to Mock Tests
        </button>
      </div>
    );
  }

  const currentSubject: SubjectId = currentQuestion.subject ?? 'math';
  const currentSubjectMeta = SUBJECT_MAP[currentSubject];
  const loc = getLocalizedQuestionText(currentQuestion, lang, hindiCache);
  const selectedOpt = answers[currentQuestion.id];
  const showPracticeFeedback =
    config.mode === 'practice' && Boolean(revealedInPractice[currentQuestion.id]);
  const isWrongRevealed =
    showPracticeFeedback &&
    selectedOpt !== undefined &&
    selectedOpt !== currentQuestion.correctIndex;
  const isTimeLow = config.mode === 'exam' && remainingSec <= 120;
  const activeReinf = reinforcementMeta[currentQuestion.id];

  const visiblePaletteIndices =
    paletteSection === 'all'
      ? activeQuestions.map((_, i) => i)
      : subjectSections.find((s) => s.subject === paletteSection)?.indices ?? [];

  const renderPaletteGrid = () => (
    <div className="space-y-3">
      {isMultiSubject && (
        <div className="flex flex-wrap gap-1 bg-surface-muted p-1 rounded-lg">
          <button
            type="button"
            onClick={() => handleSectionJump('all')}
            className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
              paletteSection === 'all' ? 'bg-surface text-ink shadow-xs' : 'text-muted'
            }`}
          >
            All ({activeQuestions.length})
          </button>
          {subjectSections.map((sec) => (
            <button
              key={sec.subject}
              type="button"
              onClick={() => handleSectionJump(sec.subject)}
              className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                paletteSection === sec.subject
                  ? 'bg-surface text-brand shadow-xs'
                  : 'text-muted'
              }`}
            >
              {sec.label} ({sec.indices.length})
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-5 gap-2">
        {visiblePaletteIndices.map((idx) => {
          const q = activeQuestions[idx];
          const isCurrent = idx === currentIdx;
          const isAnswered = answers[q.id] !== undefined;
          const isMarked = Boolean(markedForReview[q.id]);
          const isReinf = Boolean(reinforcementMeta[q.id]);

          let btnClass = 'bg-surface-muted/60 border-hairline text-secondary';
          if (isMarked) {
            btnClass = 'bg-amber-100 dark:bg-amber-950/50 border-amber-500 text-amber-800 dark:text-amber-300';
          } else if (isAnswered) {
            btnClass = 'bg-brand border-brand text-white';
          }
          if (isCurrent) {
            btnClass += ' ring-2 ring-offset-1 ring-ink';
          }

          return (
            <button
              key={q.id}
              type="button"
              onClick={() => {
                setCurrentIdx(idx);
                setMobilePaletteOpen(false);
              }}
              className={`h-9 rounded-lg border font-mono text-xs font-semibold transition-all tabular-nums relative cursor-pointer ${btnClass}`}
            >
              {idx + 1}
              {isReinf && (
                <span
                  className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-accent border border-white"
                  title="Concept Reinforcement Question"
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className={isMobileMode ? 'space-y-2.5' : 'space-y-4'}>
      {/* Top Test Bar — compact on Mobile Mode */}
      <div
        className={`bg-surface border border-hairline rounded-2xl flex flex-wrap items-center justify-between gap-2 ${
          isMobileMode ? 'px-3 py-2' : 'px-4 sm:px-5 py-3'
        }`}
      >
        <div className="min-w-0 flex items-center gap-2">
          <button
            type="button"
            onClick={onExitToHub}
            className="text-xs font-semibold text-muted hover:text-ink cursor-pointer"
          >
            ← {isMobileMode ? '' : lang === 'hi' ? 'बाहर' : 'Exit'}
          </button>
          <span className="text-xs font-bold text-ink truncate max-w-[180px] sm:max-w-xs">
            {config.title}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {/* Practice Mode Concept-Mastery Loop Toggle */}
          {config.mode === 'practice' && (
            <button
              type="button"
              onClick={() => setConceptLoopEnabled((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                conceptLoopEnabled
                  ? 'bg-accent-soft border-accent text-accent'
                  : 'bg-surface border-hairline text-muted'
              }`}
              title="When ON, getting a question wrong queues a similar concept question next"
            >
              <Brain className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {conceptLoopEnabled ? t(lang, 'conceptLoopOn') : t(lang, 'conceptLoopOff')}
              </span>
              <span className="sm:hidden">{conceptLoopEnabled ? 'Loop ON' : 'Loop OFF'}</span>
            </button>
          )}

          {/* Quick EN / हिन्दी Switcher inside Arena */}
          <button
            type="button"
            onClick={() =>
              void updatePreferences({ language: lang === 'en' ? 'hi' : 'en' })
            }
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-hairline bg-surface-muted/40 text-[11px] font-semibold text-ink hover:border-brand cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-brand" />
            {lang === 'en' ? 'हिन्दी' : 'EN'}
          </button>

          {/* Timer */}
          <div
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-mono text-xs font-bold tabular-nums ${
              isTimeLow
                ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-300'
                : 'bg-surface-muted text-ink'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            {config.mode === 'exam' ? formatClock(remainingSec) : formatClock(elapsedSec)}
          </div>

          {/* Mobile Palette Drawer Trigger */}
          {isMobileMode && (
            <button
              type="button"
              onClick={() => setMobilePaletteOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-hairline bg-surface text-[11px] font-semibold text-ink cursor-pointer"
            >
              <Grid className="w-3.5 h-3.5 text-brand" />
              {answeredCount}/{activeQuestions.length}
            </button>
          )}

          {!confirmSubmit ? (
            <button
              type="button"
              onClick={() => setConfirmSubmit(true)}
              className="px-3 py-1.5 rounded-lg bg-brand text-white text-xs font-semibold hover:opacity-95 cursor-pointer"
            >
              {lang === 'hi' ? 'सबमिट' : 'Submit'}
            </button>
          ) : (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={finalizeSubmit}
                className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer"
              >
                {lang === 'hi' ? `पुष्टि (${answeredCount})` : `Confirm (${answeredCount})`}
              </button>
              <button
                type="button"
                onClick={() => setConfirmSubmit(false)}
                className="px-2 py-1.5 rounded-lg border border-hairline text-xs text-muted cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Arena Grid */}
      <div className={isMobileMode ? 'space-y-3' : 'grid grid-cols-1 lg:grid-cols-12 gap-5 items-start'}>
        {/* Question Card */}
        <div
          className={`${isMobileMode ? 'p-3.5 space-y-3' : 'lg:col-span-8 p-5 sm:p-6 space-y-4'} bg-surface border border-hairline rounded-2xl`}
        >
          {/* Reinforcement Banner if this is a follow-up Concept-Mastery question */}
          {activeReinf && (
            <div className="px-3 py-2 rounded-xl bg-brand-soft border border-brand/25 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-brand font-semibold">
                <Brain className="w-4 h-4 shrink-0" />
                <span>
                  {lang === 'hi'
                    ? `कॉन्सेप्ट पक्का करें (समान प्रश्न): ${activeReinf.subTopic}`
                    : `Concept-Mastery Reinforcement: ${activeReinf.subTopic}`}
                </span>
              </div>
              {activeReinf.isAi && (
                <span className="text-[10px] font-bold uppercase tracking-wide text-accent">
                  AI Similar
                </span>
              )}
            </div>
          )}

          {/* Mastered Confirmation */}
          {masteredFeedback && (
            <div className="px-3 py-2 rounded-xl bg-accent-soft border border-accent/30 text-accent text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                {t(lang, 'conceptMasteredBanner')} ({masteredFeedback})
              </span>
            </div>
          )}

          {/* Question Metadata Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-hairline text-xs text-muted">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono font-bold text-ink tabular-nums">
                Q{currentIdx + 1}/{activeQuestions.length}
              </span>
              <span>·</span>
              <span className={`font-semibold ${currentSubjectMeta.accentTextClass}`}>
                {lang === 'hi' ? currentSubjectMeta.hiShortName : currentSubjectMeta.shortName}
              </span>
              <span>·</span>
              <span className="font-medium text-secondary truncate max-w-[180px] sm:max-w-none">
                {currentQuestion.subTopic}
              </span>
            </div>
            <div className="flex items-center gap-2 font-mono text-[11px]">
              {translatingHindi && (
                <span className="inline-flex items-center gap-1 text-brand font-sans">
                  <Loader2 className="w-3 h-3 animate-spin" /> {t(lang, 'translating')}
                </span>
              )}
              <span>
                {currentQuestion.exam} {currentQuestion.year}
              </span>
            </div>
          </div>

          {/* Question Text */}
          <div
            className={`${
              isMobileMode ? 'text-[14px] leading-snug' : 'text-[15.5px] leading-relaxed'
            } font-medium text-ink`}
          >
            {loc.questionText}
          </div>

          {/* 4 Options — tight thumb-friendly fit in Mobile Mode */}
          <div className={isMobileMode ? 'space-y-2' : 'space-y-2.5'}>
            {loc.options.map((option, optIdx) => {
              const isSelected = selectedOpt === optIdx;
              const isCorrect = optIdx === currentQuestion.correctIndex;

              let optionStyle =
                'border-hairline bg-surface hover:border-brand/60 text-ink';
              if (showPracticeFeedback) {
                if (isCorrect) {
                  optionStyle =
                    'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-semibold';
                } else if (isSelected && !isCorrect) {
                  optionStyle =
                    'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 font-semibold';
                } else {
                  optionStyle = 'border-hairline bg-surface-muted/30 text-muted';
                }
              } else if (isSelected) {
                optionStyle = 'border-brand bg-brand-soft text-brand font-semibold';
              }

              return (
                <button
                  key={optIdx}
                  type="button"
                  onClick={() => handleSelectOption(optIdx)}
                  className={`w-full text-left rounded-xl border transition-all flex items-center justify-between gap-2.5 cursor-pointer ${
                    isMobileMode
                      ? 'px-3 py-2.5 min-h-[44px] text-[13px]'
                      : 'px-4 py-3.5 min-h-[48px] text-sm'
                  } ${optionStyle}`}
                >
                  <div className="flex items-start gap-2.5">
                    <span className="font-mono text-xs font-bold mt-0.5 shrink-0">
                      ({OPTION_LABELS[optIdx]})
                    </span>
                    <span className="leading-snug">{option}</span>
                  </div>
                  {showPracticeFeedback && isCorrect && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  )}
                  {showPracticeFeedback && isSelected && !isCorrect && (
                    <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Practice Mode Instant Solution + Concept-Mastery Loop Trigger */}
          {showPracticeFeedback && (
            <div className="bg-surface-muted/60 border border-hairline rounded-xl p-3.5 sm:p-4 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-ink flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-brand" />
                  {lang === 'hi' ? 'विस्तृत हल एवं शॉर्टकट ट्रिक' : 'Step-by-Step Solution & Trick'}
                </div>
                <button
                  type="button"
                  disabled={loadingSimilar}
                  onClick={() => void queueSimilarQuestionNext(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-brand/30 bg-brand-soft text-brand text-[11px] font-semibold hover:opacity-90 cursor-pointer disabled:opacity-60"
                >
                  <Sparkles className="w-3 h-3" />
                  {lang === 'hi' ? 'AI से समान प्रश्न बनाएँ' : 'Generate AI Similar Q'}
                </button>
              </div>

              <ol className="list-decimal list-inside space-y-1 text-secondary leading-relaxed">
                {loc.stepByStep.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>

              <div className="pt-2 border-t border-hairline text-brand font-medium">
                <Lightbulb className="w-3.5 h-3.5 inline mr-1" />
                {loc.shortcutTrick}
              </div>

              {/* Explicit Concept-Mastery Action when user got it wrong */}
              {isWrongRevealed && (
                <div className="pt-2.5 border-t border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <span className="text-[11px] text-secondary">
                    {lang === 'hi'
                      ? 'हल समझ आ गया? अब उसी कॉन्सेप्ट का एक और प्रश्न हल करें ताकि गलती दोबारा न हो।'
                      : 'Understood the solution? Immediately test yourself on a matching-concept question.'}
                  </span>
                  <button
                    type="button"
                    disabled={loadingSimilar}
                    onClick={() => void queueSimilarQuestionNext(false)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-accent text-white text-xs font-semibold hover:opacity-95 disabled:opacity-60 shrink-0 cursor-pointer"
                  >
                    {loadingSimilar ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>{t(lang, 'generatingSimilar')}</span>
                      </>
                    ) : (
                      <>
                        <Brain className="w-3.5 h-3.5" />
                        <span>{t(lang, 'understoodPracticeSimilar')}</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {similarError && (
                <p className="text-[11px] text-rose-600 dark:text-rose-400">{similarError}</p>
              )}
            </div>
          )}

          {/* Bottom Controls */}
          <div className="pt-3 border-t border-hairline flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleToggleMark}
                className={`inline-flex items-center gap-1 px-3 py-2 min-h-[40px] rounded-lg border text-xs font-semibold cursor-pointer ${
                  markedForReview[currentQuestion.id]
                    ? 'bg-amber-100 dark:bg-amber-950/40 border-amber-500 text-amber-800 dark:text-amber-300'
                    : 'bg-surface border-hairline text-secondary hover:text-ink'
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                {isMobileMode ? '' : markedForReview[currentQuestion.id] ? 'Marked' : 'Review'}
              </button>

              {selectedOpt !== undefined && (
                <button
                  type="button"
                  onClick={handleClearResponse}
                  className="px-2.5 py-2 min-h-[40px] rounded-lg border border-hairline text-xs font-medium text-muted hover:text-ink cursor-pointer"
                >
                  {lang === 'hi' ? 'साफ़' : 'Clear'}
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 px-3.5 py-2 min-h-[42px] rounded-lg border border-hairline text-xs font-semibold text-ink disabled:opacity-40 hover:bg-surface-muted cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                {lang === 'hi' ? 'पिछला' : 'Prev'}
              </button>

              {currentIdx < activeQuestions.length - 1 ||
              (isWrongRevealed && conceptLoopEnabled && !queuedForParent[currentQuestion.id]) ? (
                <button
                  type="button"
                  disabled={loadingSimilar}
                  onClick={handleNextQuestion}
                  className="inline-flex items-center gap-1 px-4 py-2 min-h-[42px] rounded-lg bg-brand text-white text-xs font-semibold hover:opacity-95 disabled:opacity-60 cursor-pointer"
                >
                  {loadingSimilar ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <>
                      <span>
                        {isWrongRevealed && conceptLoopEnabled && !queuedForParent[currentQuestion.id]
                          ? lang === 'hi'
                            ? 'समान प्रश्न →'
                            : 'Similar Next'
                          : lang === 'hi'
                            ? 'अगला प्रश्न'
                            : 'Save & Next'}
                      </span>
                      <ChevronRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmSubmit(true)}
                  className="inline-flex items-center gap-1 px-4 py-2 min-h-[42px] rounded-lg bg-accent text-white text-xs font-semibold hover:opacity-95 cursor-pointer"
                >
                  {lang === 'hi' ? 'टेस्ट समाप्त करें' : 'Finish Test'}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Desktop Question Palette Sidebar (hidden in compact Mobile Mode — uses slide-up drawer instead) */}
        {!isMobileMode && (
          <aside className="lg:col-span-4 bg-surface border border-hairline rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-ink">
                {lang === 'hi' ? 'प्रश्न पैलेट' : 'Question Palette'}
              </h3>
              <span className="font-mono text-xs text-muted tabular-nums">
                {answeredCount}/{activeQuestions.length}
              </span>
            </div>

            {renderPaletteGrid()}

            <div className="pt-3 border-t border-hairline grid grid-cols-2 gap-2 text-[11px] text-muted">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-brand" />
                Answered ({answeredCount})
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-amber-400" />
                Review ({markedCount})
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-surface-muted border border-hairline" />
                Pending ({activeQuestions.length - answeredCount})
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-accent" />
                Similar Loop
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Mobile Slide-Up Question Palette Sheet */}
      {isMobileMode && mobilePaletteOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-end justify-center"
          onClick={() => setMobilePaletteOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-surface border-t border-hairline rounded-t-2xl p-4 max-h-[70vh] overflow-y-auto space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-ink">
                {lang === 'hi' ? 'प्रश्न पैलेट' : 'Question Palette'} ({answeredCount}/{activeQuestions.length})
              </h3>
              <button
                type="button"
                onClick={() => setMobilePaletteOpen(false)}
                className="w-8 h-8 rounded-lg border border-hairline flex items-center justify-center text-secondary cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderPaletteGrid()}
          </div>
        </div>
      )}
    </div>
  );
};
