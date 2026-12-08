import React, { useMemo, useState } from 'react';
import {
  ALL_QUESTIONS,
  MATH_QUESTIONS,
  REASONING_QUESTIONS,
  GS_QUESTIONS,
  SUBJECT_MAP,
  getChaptersBySubject,
  getQuestionsBySubject,
} from '../data';
import {
  SubjectId,
  TestAttemptRecord,
  TestDifficultyTier,
  TestLaunchConfig,
  TestMode,
  TestSubjectScope,
  WeaknessDiagnosticReport,
} from '../types/exam';
import {
  CURATED_TESTS,
  buildLaunchConfigFromTemplate,
  estimateExamTimeSec,
} from '../utils/testBuilder';
import { SubjectSwitcher } from './SubjectSwitcher';
import {
  Play,
  Timer,
  BookOpen,
  SlidersHorizontal,
  Target,
  TrendingUp,
  CheckCircle2,
  Trash2,
  Sparkles,
  FileDown,
  AlertTriangle,
  HardDrive,
} from 'lucide-react';

interface MockTestHubSectionProps {
  testScope: TestSubjectScope;
  onChangeTestScope: (scope: TestSubjectScope) => void;
  attempts: TestAttemptRecord[];
  allSubjectReports: Record<SubjectId, WeaknessDiagnosticReport>;
  onStartTest: (config: TestLaunchConfig, offsetSeed?: number) => void;
  onDeleteAttempt: (attemptId: string) => void;
  onClearAllAttempts: () => void;
  onOpenWeaknessPlan: (subject?: SubjectId) => void;
  onOpenPdfStudio: () => void;
}

function getScopeDisplayName(scope: TestSubjectScope): string {
  if (scope === 'combined') return '3-Subject CBT';
  return SUBJECT_MAP[scope].shortName;
}

export const MockTestHubSection: React.FC<MockTestHubSectionProps> = ({
  testScope,
  onChangeTestScope,
  attempts,
  allSubjectReports,
  onStartTest,
  onDeleteAttempt,
  onClearAllAttempts,
  onOpenWeaknessPlan,
  onOpenPdfStudio,
}) => {
  const [selectedMode, setSelectedMode] = useState<TestMode>('exam');
  const [historyFilter, setHistoryFilter] = useState<'all' | TestSubjectScope>('all');
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  // Custom Test Builder state
  const [customDifficulty, setCustomDifficulty] = useState<TestDifficultyTier>('Medium');
  const [customCount, setCustomCount] = useState<number>(20);
  const [customChapterId, setCustomChapterId] = useState<string>('all');
  const [customMathCount, setCustomMathCount] = useState<number>(15);
  const [customReasCount, setCustomReasCount] = useState<number>(15);
  const [customGsCount, setCustomGsCount] = useState<number>(15);

  const handleScopeChange = (next: TestSubjectScope) => {
    onChangeTestScope(next);
    setCustomChapterId('all');
  };

  const scopeQuestions = useMemo(() => {
    if (testScope === 'combined') return ALL_QUESTIONS;
    return getQuestionsBySubject(testScope);
  }, [testScope]);

  const scopeChapters = useMemo(() => {
    if (testScope === 'combined') return [];
    return getChaptersBySubject(testScope);
  }, [testScope]);

  const tierCounts = useMemo(() => {
    return {
      easy: scopeQuestions.filter((q) => q.difficulty === 'Easy').length,
      medium: scopeQuestions.filter((q) => q.difficulty === 'Moderate').length,
      hard: scopeQuestions.filter((q) => q.difficulty === 'Challenging').length,
    };
  }, [scopeQuestions]);

  const scopedTemplates = useMemo(
    () => CURATED_TESTS.filter((t) => t.subjectScope === testScope),
    [testScope]
  );

  const easyTests = useMemo(
    () => scopedTemplates.filter((t) => t.tier === 'Easy'),
    [scopedTemplates]
  );
  const mediumTests = useMemo(
    () => scopedTemplates.filter((t) => t.tier === 'Medium'),
    [scopedTemplates]
  );
  const hardTests = useMemo(
    () => scopedTemplates.filter((t) => t.tier === 'Hard'),
    [scopedTemplates]
  );

  const activeReport: WeaknessDiagnosticReport | null =
    testScope === 'combined' ? null : allSubjectReports[testScope];

  const combinedStats = useMemo(() => {
    const reports = [allSubjectReports.math, allSubjectReports.reasoning, allSubjectReports.gs];
    const totalSolved = reports.reduce((s, r) => s + r.totalQuestionsSolved, 0);
    const activeReports = reports.filter((r) => r.totalQuestionsSolved > 0);
    const avgReadiness =
      activeReports.length > 0
        ? Math.round(activeReports.reduce((s, r) => s + r.readinessScore, 0) / activeReports.length)
        : 0;
    const avgAccuracy =
      activeReports.length > 0
        ? Math.round(
            (activeReports.reduce((s, r) => s + r.overallAccuracyPct, 0) / activeReports.length) *
              10
          ) / 10
        : 0;
    const combinedTestsCount = attempts.filter((a) => a.subjectScope === 'combined').length;
    return { totalSolved, avgReadiness, avgAccuracy, combinedTestsCount };
  }, [allSubjectReports, attempts]);

  const filteredAttempts = useMemo(() => {
    if (historyFilter === 'all') return attempts;
    return attempts.filter((a) => (a.subjectScope ?? 'math') === historyFilter);
  }, [attempts, historyFilter]);

  const handleLaunchCustomTest = () => {
    if (testScope === 'combined') {
      const total = customMathCount + customReasCount + customGsCount;
      const timeLimitSec =
        estimateExamTimeSec(customMathCount, customDifficulty, 'math') +
        estimateExamTimeSec(customReasCount, customDifficulty, 'reasoning') +
        estimateExamTimeSec(customGsCount, customDifficulty, 'gs');
      const config: TestLaunchConfig = {
        id: `custom-combined-${customDifficulty.toLowerCase()}-${Date.now()}`,
        subjectScope: 'combined',
        title: `Custom 3-Subject CBT (${customDifficulty} · ${total} Qs)`,
        subtitle: `Custom full-exam simulation: ${customMathCount} Math + ${customReasCount} Reasoning + ${customGsCount} General Studies.`,
        difficultyTier: customDifficulty,
        mode: selectedMode,
        chapterScope: `${customMathCount} Math + ${customReasCount} Reas + ${customGsCount} GS`,
        chapterIds: [],
        questionCount: total,
        timeLimitSec,
        sectionCounts: {
          math: customMathCount,
          reasoning: customReasCount,
          gs: customGsCount,
        },
      };
      onStartTest(config, Math.floor(Math.random() * 5));
      return;
    }

    const chapterObj = scopeChapters.find((c) => c.id === customChapterId);
    const subjectMeta = SUBJECT_MAP[testScope];
    const scopeLabel = chapterObj
      ? `Ch. ${chapterObj.order}: ${chapterObj.shortName}`
      : `All ${scopeChapters.length} ${subjectMeta.shortName} Chapters`;

    const config: TestLaunchConfig = {
      id: `custom-${testScope}-${customDifficulty.toLowerCase()}-${Date.now()}`,
      subjectScope: testScope,
      title: `Custom ${subjectMeta.shortName} ${customDifficulty} Test — ${scopeLabel}`,
      subtitle: `Custom ${customCount}-question ${customDifficulty.toLowerCase()} drill (${subjectMeta.name}) in ${
        selectedMode === 'exam' ? 'Timed RRB CBT Mode (-1/3 penalty)' : 'Untimed Practice Mode'
      }.`,
      difficultyTier: customDifficulty,
      mode: selectedMode,
      chapterScope: scopeLabel,
      chapterIds: chapterObj ? [chapterObj.id] : [],
      questionCount: customCount,
      timeLimitSec: estimateExamTimeSec(customCount, customDifficulty, testScope),
    };
    onStartTest(config, Math.floor(Math.random() * 5));
  };

  const handleLaunchWeakDrill = () => {
    const targetSubject: SubjectId = testScope === 'combined' ? 'math' : testScope;
    const subjReport = allSubjectReports[targetSubject];
    if (subjReport.topWeakChapters.length === 0) return;
    const focusIds = subjReport.topWeakChapters.slice(0, 3).map((c) => c.chapterId);
    const focusNames = subjReport.topWeakChapters
      .slice(0, 3)
      .map((c) => c.shortName)
      .join(', ');
    const config: TestLaunchConfig = {
      id: `weak-drill-${targetSubject}-${Date.now()}`,
      subjectScope: targetSubject,
      title: `${SUBJECT_MAP[targetSubject].shortName} Weakness Recovery — ${focusNames}`,
      subtitle: 'Targeted drill prioritizing your missed questions and weakest chapters.',
      difficultyTier: 'Mixed',
      mode: selectedMode,
      chapterScope: focusNames,
      chapterIds: focusIds,
      questionIds: subjReport.allMissedQuestionIds.slice(0, 15),
      questionCount: 15,
      timeLimitSec: estimateExamTimeSec(15, 'Medium', targetSubject),
    };
    onStartTest(config, 0);
  };

  const renderTierSection = (
    tierTitle: string,
    tierSubtitle: string,
    tierKey: 'Easy' | 'Medium' | 'Hard',
    templates: typeof CURATED_TESTS,
    accentText: string,
    accentBg: string,
    questionPoolCount: number
  ) => {
    if (templates.length === 0) return null;
    return (
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-2 border-b border-[#E2E8F0]">
          <div>
            <div className="flex items-center gap-2.5">
              <span className={`text-xs font-bold uppercase tracking-wider ${accentText}`}>
                {tierKey} Level
              </span>
              <span className="text-xs text-[#64748B] font-mono tabular-nums">
                · {questionPoolCount} questions available
              </span>
            </div>
            <h2 className="font-display text-lg font-bold text-[#0F172A] mt-0.5">{tierTitle}</h2>
            <p className="text-xs text-[#475569] mt-0.5">{tierSubtitle}</p>
          </div>
          <span className="text-xs text-[#64748B] font-mono tabular-nums">
            {selectedMode === 'exam' ? 'Timed · +1 / -0.33' : 'Untimed · Instant Check'}
          </span>
        </div>

        <div
          className={`grid grid-cols-1 ${
            templates.length === 1 ? 'md:grid-cols-2' : templates.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'
          } gap-4`}
        >
          {templates.map((tpl) => {
            const past = attempts.filter((a) => a.title === tpl.title);
            const bestAcc = past.length > 0 ? Math.max(...past.map((p) => p.accuracyPct)) : null;

            return (
              <div
                key={tpl.id}
                className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between hover:border-[#CBD5E1] transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#64748B] mb-2 tabular-nums">
                    <span className={`font-semibold ${accentText}`}>{tpl.badgeTag}</span>
                    {bestAcc !== null ? (
                      <span className="text-[#15803D] font-semibold">Best {bestAcc}%</span>
                    ) : (
                      <span>Not attempted</span>
                    )}
                  </div>
                  <h3 className="font-display text-sm font-bold text-[#0F172A] leading-snug">
                    {tpl.title}
                  </h3>
                  <p className="text-xs text-[#475569] mt-1.5 leading-relaxed">{tpl.subtitle}</p>
                  <div className="mt-3 text-[11px] text-[#64748B]">
                    Scope: <span className="font-medium text-[#334155]">{tpl.chapterScope}</span>
                  </div>
                </div>

                <div className="mt-5 pt-3.5 border-t border-[#F1F5F9] flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#64748B]">
                    {selectedMode === 'exam'
                      ? `${Math.round(tpl.examTimeSec / 60)} min CBT`
                      : 'Untimed practice'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onStartTest(buildLaunchConfigFromTemplate(tpl, selectedMode), tpl.offsetSeed)
                    }
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${accentBg} text-white hover:opacity-95`}
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Start Test
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  };

  return (
    <div className="space-y-8">
      {/* Subject Switcher + Compact Local Storage Note */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <SubjectSwitcher variant="tests" value={testScope} onChange={handleScopeChange} />
        <div className="inline-flex items-center gap-2 text-xs text-[#475569]">
          <HardDrive className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
          <span>
            Saved locally in this browser ·{' '}
            <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
              {attempts.length}
            </span>{' '}
            {attempts.length === 1 ? 'test' : 'tests'} recorded
          </span>
        </div>
      </div>

      {/* Hero: Test Center Header + Mode Switcher */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
          <div className="max-w-2xl">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] mb-2">
              {testScope === 'combined'
                ? 'Full 3-Subject RRB CBT Simulator · 2025–2026 Pattern'
                : `RRB 2025–2026 ${SUBJECT_MAP[testScope].name} CBT Test Center`}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
              {testScope === 'combined'
                ? 'Combined Mathematics + Reasoning + General Studies Mocks'
                : `Practice Easy, Medium & Hard ${SUBJECT_MAP[testScope].name} Tests`}
            </h1>
            <p className="text-sm text-[#475569] mt-2 leading-relaxed">
              {testScope === 'combined'
                ? `Simulate complete Railway Recruitment Board CBT papers combining Mathematics (${MATH_QUESTIONS.length} Qs), Reasoning (${REASONING_QUESTIONS.length} Qs), and General Studies (${GS_QUESTIONS.length} Qs) with authentic section switching and -1/3 negative marking.`
                : `Train on ${scopeQuestions.length} verified 2025–2026 ${SUBJECT_MAP[testScope].name} questions across ${scopeChapters.length} chapters. Every completed test updates your subject Weakness Diagnostic and 7-Day Recovery Plan.`}
            </p>
          </div>

          {/* Mode Toggle */}
          <div className="shrink-0 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 w-full lg:w-80">
            <div className="text-xs font-semibold text-[#0F172A] mb-2.5">Select Test Mode</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSelectedMode('exam')}
                className={`flex flex-col items-start p-2.5 rounded-lg border text-left transition-all ${
                  selectedMode === 'exam'
                    ? 'bg-[#0F172A] text-white border-[#0F172A]'
                    : 'bg-white text-[#334155] border-[#E2E8F0] hover:border-[#CBD5E1]'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                  <Timer className="w-3.5 h-3.5" />
                  RRB Exam
                </span>
                <span
                  className={`text-[10px] mt-1 ${
                    selectedMode === 'exam' ? 'text-[#CBD5E1]' : 'text-[#64748B]'
                  }`}
                >
                  Timed · +1 / -0.33
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedMode('practice')}
                className={`flex flex-col items-start p-2.5 rounded-lg border text-left transition-all ${
                  selectedMode === 'practice'
                    ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                    : 'bg-white text-[#334155] border-[#E2E8F0] hover:border-[#CBD5E1]'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                  <BookOpen className="w-3.5 h-3.5" />
                  Practice
                </span>
                <span
                  className={`text-[10px] mt-1 ${
                    selectedMode === 'practice' ? 'text-[#DBEAFE]' : 'text-[#64748B]'
                  }`}
                >
                  Untimed · Instant Sol.
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Performance Summary Strip */}
        <div className="mt-6 pt-6 border-t border-[#E2E8F0] grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <div className="text-[11px] font-medium text-[#64748B]">
              {testScope === 'combined' ? '3-Subject Avg Readiness' : `${SUBJECT_MAP[testScope].shortName} Readiness`}
            </div>
            <div className="font-mono text-2xl font-bold text-[#0F172A] mt-0.5 tabular-nums">
              {testScope === 'combined'
                ? combinedStats.totalSolved > 0
                  ? `${combinedStats.avgReadiness}/100`
                  : '—'
                : activeReport && activeReport.totalTestsTaken > 0
                  ? `${activeReport.readinessScore}/100`
                  : '—'}
            </div>
            <div className="text-[11px] text-[#64748B] mt-0.5">
              {testScope === 'combined'
                ? `${combinedStats.combinedTestsCount} combined mocks taken`
                : activeReport?.readinessLabel}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-medium text-[#64748B]">
              {testScope === 'combined' ? 'Total Solved (All 3)' : 'Questions Solved'}
            </div>
            <div className="font-mono text-2xl font-bold text-[#0F172A] mt-0.5 tabular-nums">
              {testScope === 'combined'
                ? combinedStats.totalSolved
                : activeReport?.totalQuestionsSolved ?? 0}
            </div>
            <div className="text-[11px] text-[#64748B] mt-0.5 font-mono tabular-nums">
              Pool: {scopeQuestions.length} Qs
            </div>
          </div>

          <div>
            <div className="text-[11px] font-medium text-[#64748B]">
              {testScope === 'combined' ? 'Overall Accuracy' : `${SUBJECT_MAP[testScope].shortName} Accuracy`}
            </div>
            <div className="font-mono text-2xl font-bold text-[#0F172A] mt-0.5 tabular-nums">
              {testScope === 'combined'
                ? combinedStats.totalSolved > 0
                  ? `${combinedStats.avgAccuracy}%`
                  : '—'
                : activeReport && activeReport.totalQuestionsSolved > 0
                  ? `${activeReport.overallAccuracyPct}%`
                  : '—'}
            </div>
            <div className="text-[11px] text-[#64748B] mt-0.5">
              {testScope === 'combined'
                ? 'Across Math, Reas & GS'
                : activeReport && activeReport.totalQuestionsSolved > 0
                  ? `Avg ${activeReport.overallAvgTimeSec}s / Q`
                  : 'Complete 1 test to track'}
            </div>
          </div>

          <div className="flex flex-col justify-center">
            {activeReport && activeReport.topWeakChapters.length > 0 ? (
              <button
                type="button"
                onClick={handleLaunchWeakDrill}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#FFF7ED] border border-[#FED7AA] text-[#C2410C] text-xs font-semibold hover:bg-[#FFEDD5] transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                Drill {SUBJECT_MAP[testScope as SubjectId].shortName} Weak Areas
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  onOpenWeaknessPlan(testScope === 'combined' ? 'math' : testScope)
                }
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] text-[#0F172A] text-xs font-semibold hover:bg-[#E2E8F0] transition-colors"
              >
                <Target className="w-3.5 h-3.5 shrink-0" />
                View Weaknesses & Plan
              </button>
            )}
          </div>
        </div>
      </div>

      {/* EASY / MEDIUM / HARD CURATED MOCK SECTIONS */}
      {renderTierSection(
        testScope === 'combined'
          ? 'Easy 3-Subject CBT — Foundation Warm-Up'
          : `Easy ${SUBJECT_MAP[testScope].shortName} Tests — Foundation & Speed`,
        testScope === 'combined'
          ? 'Balanced 45-question full-exam warm-up across Math, Reasoning, and General Studies.'
          : 'Core direct-concept 2025–2026 RRB CBT-1 questions. Target 90%+ accuracy with zero silly errors.',
        'Easy',
        easyTests,
        'text-[#15803D]',
        'bg-[#15803D]',
        tierCounts.easy
      )}

      {renderTierSection(
        testScope === 'combined'
          ? 'Medium 3-Subject CBT — Authentic NTPC, ALP & Group D Mocks'
          : `Medium ${SUBJECT_MAP[testScope].shortName} Tests — CBT-1 Standard`,
        testScope === 'combined'
          ? 'Full TCS-pattern multi-subject CBT simulations with realistic subject weights and -1/3 negative marking.'
          : 'Exact 2025–2026 RRB CBT-1 shift difficulty with multi-step reasoning and applied concepts.',
        'Medium',
        mediumTests,
        'text-[#1D4ED8]',
        'bg-[#1D4ED8]',
        tierCounts.medium
      )}

      {renderTierSection(
        testScope === 'combined'
          ? 'Hard 3-Subject CBT — CBT-2 Rank-Decider Simulation'
          : `Hard ${SUBJECT_MAP[testScope].shortName} Tests — CBT-2 & JE Rank-Deciders`,
        testScope === 'combined'
          ? 'High-difficulty 3-subject simulation testing advanced Math, tricky Reasoning traps, and deep NCERT/Budget GS.'
          : 'Challenging multi-concept and trap questions modeled on RRB NTPC CBT-2, ALP CBT-2, and JE shifts.',
        'Hard',
        hardTests,
        'text-[#B91C1C]',
        'bg-[#0F172A]',
        tierCounts.hard
      )}

      {/* Custom Test Builder */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <SlidersHorizontal className="w-4 h-4 text-[#1D4ED8]" />
          <h2 className="font-display text-base font-bold text-[#0F172A]">
            {testScope === 'combined'
              ? 'Custom 3-Subject Combined CBT Builder'
              : `Custom ${SUBJECT_MAP[testScope].name} Test Builder`}
          </h2>
        </div>

        {testScope === 'combined' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1.5">
                Difficulty Level
              </label>
              <select
                value={customDifficulty}
                onChange={(e) => setCustomDifficulty(e.target.value as TestDifficultyTier)}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
                <option value="Mixed">Mixed (All Levels)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1.5">
                Math Questions
              </label>
              <select
                value={customMathCount}
                onChange={(e) => setCustomMathCount(Number(e.target.value))}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] font-mono tabular-nums focus:outline-none focus:border-[#1D4ED8]"
              >
                <option value={10}>10 Qs</option>
                <option value={15}>15 Qs</option>
                <option value={20}>20 Qs</option>
                <option value={25}>25 Qs</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1.5">
                Reasoning Questions
              </label>
              <select
                value={customReasCount}
                onChange={(e) => setCustomReasCount(Number(e.target.value))}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] font-mono tabular-nums focus:outline-none focus:border-[#1D4ED8]"
              >
                <option value={10}>10 Qs</option>
                <option value={15}>15 Qs</option>
                <option value={20}>20 Qs</option>
                <option value={25}>25 Qs</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1.5">
                General Studies Qs
              </label>
              <select
                value={customGsCount}
                onChange={(e) => setCustomGsCount(Number(e.target.value))}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] font-mono tabular-nums focus:outline-none focus:border-[#1D4ED8]"
              >
                <option value={10}>10 Qs</option>
                <option value={15}>15 Qs</option>
                <option value={20}>20 Qs</option>
                <option value={25}>25 Qs</option>
              </select>
            </div>

            <div>
              <button
                type="button"
                onClick={handleLaunchCustomTest}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B] transition-colors"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Launch ({customMathCount + customReasCount + customGsCount} Qs)
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1.5">
                Difficulty Level
              </label>
              <select
                value={customDifficulty}
                onChange={(e) => setCustomDifficulty(e.target.value as TestDifficultyTier)}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
                <option value="Mixed">Mixed (All Levels)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1.5">
                Chapter Focus ({SUBJECT_MAP[testScope].shortName})
              </label>
              <select
                value={customChapterId}
                onChange={(e) => setCustomChapterId(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]"
              >
                <option value="all">All {scopeChapters.length} Chapters (Balanced)</option>
                {scopeChapters.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    Ch. {ch.order}: {ch.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1.5">
                Question Count
              </label>
              <select
                value={customCount}
                onChange={(e) => setCustomCount(Number(e.target.value))}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] font-mono tabular-nums focus:outline-none focus:border-[#1D4ED8]"
              >
                <option value={10}>10 Questions</option>
                <option value={15}>15 Questions</option>
                <option value={20}>20 Questions</option>
                <option value={30}>30 Questions</option>
              </select>
            </div>

            <div>
              <button
                type="button"
                onClick={handleLaunchCustomTest}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-[#1E40AF] transition-colors"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Launch Custom Test
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Recent Test Attempts History */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              Completed Tests ({filteredAttempts.length})
            </h2>
            <p className="text-xs text-[#64748B]">
              Stored locally in your browser · feeds directly into your Weakness Diagnostics & 7-Day Plans
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Subject Filter */}
            <div className="inline-flex items-center bg-[#F1F5F9] rounded-lg p-0.5 text-[11px] font-semibold">
              {(['all', 'math', 'reasoning', 'gs', 'combined'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setHistoryFilter(f)}
                  className={`px-2.5 py-1 rounded-md transition-colors ${
                    historyFilter === f
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  {f === 'all' ? 'All' : getScopeDisplayName(f)}
                </button>
              ))}
            </div>

            {attempts.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  onOpenWeaknessPlan(testScope === 'combined' ? 'math' : testScope)
                }
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:underline px-2"
              >
                <TrendingUp className="w-3.5 h-3.5" />
                Weaknesses
              </button>
            )}

            {attempts.length > 0 &&
              (confirmClearAll ? (
                <span className="inline-flex items-center gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllAttempts();
                      setConfirmClearAll(false);
                    }}
                    className="px-2.5 py-1 rounded-md bg-[#DC2626] text-white font-semibold hover:bg-[#B91C1C]"
                  >
                    Confirm Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="px-2 py-1 rounded-md border border-[#CBD5E1] text-[#475569]"
                  >
                    Cancel
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(true)}
                  className="text-xs font-medium text-[#64748B] hover:text-[#DC2626] px-2"
                >
                  Clear History
                </button>
              ))}
          </div>
        </div>

        {filteredAttempts.length === 0 ? (
          <div className="p-8 text-center">
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#F1F5F9] text-[#64748B] mb-3">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-[#0F172A]">
              {attempts.length === 0
                ? 'No tests completed yet'
                : 'No completed tests in this subject filter'}
            </p>
            <p className="text-xs text-[#64748B] mt-1 max-w-md mx-auto">
              Start an Easy, Medium, Hard, or Combined 3-Subject CBT mock above to unlock your
              subject-wise Weakness Diagnostic and personalized 7-day study plan.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                  <th className="py-2.5 px-4">Test</th>
                  <th className="py-2.5 px-3">Subject</th>
                  <th className="py-2.5 px-3">Level · Mode</th>
                  <th className="py-2.5 px-3 text-right">Net Score</th>
                  <th className="py-2.5 px-3 text-right">Accuracy</th>
                  <th className="py-2.5 px-3 text-right">C / W / S</th>
                  <th className="py-2.5 px-3 text-right">Date</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-xs">
                {filteredAttempts.slice(0, 15).map((att) => {
                  const scope = att.subjectScope ?? 'math';
                  const scopeColor =
                    scope === 'math'
                      ? 'text-[#1D4ED8]'
                      : scope === 'reasoning'
                        ? 'text-[#7C3AED]'
                        : scope === 'gs'
                          ? 'text-[#0F766E]'
                          : 'text-[#0F172A]';
                  return (
                    <tr key={att.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#0F172A]">{att.title}</div>
                        <div className="text-[11px] text-[#64748B]">{att.chapterScope}</div>
                      </td>
                      <td className={`py-3 px-3 font-semibold whitespace-nowrap ${scopeColor}`}>
                        {getScopeDisplayName(scope)}
                      </td>
                      <td className="py-3 px-3 text-[#475569] whitespace-nowrap">
                        <span className="font-medium text-[#0F172A]">{att.difficultyTier}</span> ·{' '}
                        {att.mode === 'exam' ? 'Exam' : 'Practice'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold text-[#0F172A] tabular-nums whitespace-nowrap">
                        {att.netScore.toFixed(2)} / {att.maxScore}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            att.accuracyPct >= 75
                              ? 'text-[#15803D]'
                              : att.accuracyPct >= 55
                                ? 'text-[#B45309]'
                                : 'text-[#DC2626]'
                          }`}
                        >
                          {att.accuracyPct}%
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-[#475569] tabular-nums whitespace-nowrap">
                        <span className="text-[#15803D]">{att.correct}</span> /{' '}
                        <span className="text-[#DC2626]">{att.wrong}</span> / {att.skipped}
                      </td>
                      <td className="py-3 px-3 text-right text-[#64748B] whitespace-nowrap">
                        {new Date(att.createdAtMs).toLocaleDateString('en-GB', {
                          day: '2-digit',
                          month: 'short',
                        })}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteAttempt(att.id)}
                          aria-label="Delete test attempt"
                          className="p-1.5 rounded-md text-[#94A3B8] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Secondary Link to Offline PDF Compendium */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-5 py-4">
        <div className="flex items-start gap-2.5 text-xs text-[#475569]">
          <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
          <span>
            Want offline revision? Export the All-in-One 3-Subject Master PDF, subject-wise PDFs, or
            any of the 42 individual chapter PDFs with complete English solutions and graphs.
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenPdfStudio}
          className="shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:underline"
        >
          <FileDown className="w-3.5 h-3.5" />
          Open PDF Studio
        </button>
      </div>
    </div>
  );
};
