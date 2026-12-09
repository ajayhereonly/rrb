import React, { useMemo, useState } from 'react';
import {
  SUBJECT_MAP,
  getChaptersBySubject,
  getDefaultSubjectForTrack,
  getQuestionsBySubject,
  getQuestionsByTrack,
  getSubjectsByTrack,
} from '../data';
import {
  ExamTrack,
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
import { useStudyStore } from '../context/StudyStoreContext';
import { SubjectSwitcher } from './SubjectSwitcher';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Cloud,
  FileDown,
  Play,
  SlidersHorizontal,
  Sparkles,
  Target,
  Timer,
  Trash2,
  TrendingUp,
} from 'lucide-react';

interface MockTestHubSectionProps {
  examTrack: ExamTrack;
  testScope: TestSubjectScope;
  onChangeTestScope: (scope: TestSubjectScope) => void;
  attempts: TestAttemptRecord[];
  allSubjectReports: Record<SubjectId, WeaknessDiagnosticReport>;
  onStartTest: (config: TestLaunchConfig, offsetSeed?: number) => void;
  onDeleteAttempt: (attemptId: string) => void;
  onClearAllAttempts: () => void;
  onOpenWeaknessPlan: (subject?: SubjectId) => void;
  onOpenPdfStudio: () => void;
  onOpenAiGenerator: () => void;
}

function getScopeDisplayName(scope: TestSubjectScope, lang: 'en' | 'hi'): string {
  if (scope === 'combined') return lang === 'hi' ? 'संयुक्त मॉक' : 'Combined CBT';
  const meta = SUBJECT_MAP[scope];
  return lang === 'hi' && meta.hiName ? meta.hiName.split(' ')[0] : meta.shortName;
}

export const MockTestHubSection: React.FC<MockTestHubSectionProps> = ({
  examTrack,
  testScope,
  onChangeTestScope,
  attempts,
  allSubjectReports,
  onStartTest,
  onDeleteAttempt,
  onClearAllAttempts,
  onOpenWeaknessPlan,
  onOpenPdfStudio,
  onOpenAiGenerator,
}) => {
  const { preferences, aiQuestions } = useStudyStore();
  const lang = preferences.language;
  const trackSubjects = useMemo(() => getSubjectsByTrack(examTrack), [examTrack]);
  const defaultTrackSubject = getDefaultSubjectForTrack(examTrack);

  const [selectedMode, setSelectedMode] = useState<TestMode>('practice');
  const [historyFilter, setHistoryFilter] = useState<'all' | TestSubjectScope>('all');
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  // Custom Test Builder state
  const [customDifficulty, setCustomDifficulty] = useState<TestDifficultyTier>('Medium');
  const [customCount, setCustomCount] = useState<number>(15);
  const [customChapterId, setCustomChapterId] = useState<string>('all');
  const [customMathCount, setCustomMathCount] = useState<number>(15);
  const [customReasCount, setCustomReasCount] = useState<number>(15);
  const [customGsCount, setCustomGsCount] = useState<number>(15);

  const handleScopeChange = (next: TestSubjectScope) => {
    onChangeTestScope(next);
    setCustomChapterId('all');
  };

  const trackAiQuestions = useMemo(
    () => aiQuestions.filter((q) => (q.examTrack ?? 'rrb') === examTrack),
    [aiQuestions, examTrack]
  );

  const scopeQuestions = useMemo(() => {
    if (testScope === 'combined') return getQuestionsByTrack(examTrack);
    return getQuestionsBySubject(testScope, examTrack);
  }, [testScope, examTrack]);

  const scopeChapters = useMemo(() => {
    if (testScope === 'combined') return [];
    return getChaptersBySubject(testScope, examTrack);
  }, [testScope, examTrack]);

  const tierCounts = useMemo(
    () => ({
      easy: scopeQuestions.filter((q) => q.difficulty === 'Easy').length,
      medium: scopeQuestions.filter((q) => q.difficulty === 'Moderate').length,
      hard: scopeQuestions.filter((q) => q.difficulty === 'Challenging').length,
    }),
    [scopeQuestions]
  );

  const scopedTemplates = useMemo(
    () =>
      CURATED_TESTS.filter(
        (t) => (t.examTrack ?? 'rrb') === examTrack && t.subjectScope === testScope
      ),
    [examTrack, testScope]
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
    const reports = trackSubjects.map((s) => allSubjectReports[s.id]);
    const totalSolved = reports.reduce((s, r) => s + r.totalQuestionsSolved, 0);
    const activeReports = reports.filter((r) => r.totalQuestionsSolved > 0);
    const avgReadiness =
      activeReports.length > 0
        ? Math.round(
            activeReports.reduce((s, r) => s + r.readinessScore, 0) / activeReports.length
          )
        : 0;
    const avgAccuracy =
      activeReports.length > 0
        ? Math.round(
            (activeReports.reduce((s, r) => s + r.overallAccuracyPct, 0) /
              activeReports.length) *
              10
          ) / 10
        : 0;
    const combinedTestsCount = attempts.filter(
      (a) => (a.examTrack ?? 'rrb') === examTrack && a.subjectScope === 'combined'
    ).length;
    return { totalSolved, avgReadiness, avgAccuracy, combinedTestsCount };
  }, [allSubjectReports, attempts, trackSubjects, examTrack]);

  const filteredAttempts = useMemo(() => {
    if (historyFilter === 'all') return attempts;
    return attempts.filter((a) => (a.subjectScope ?? 'math') === historyFilter);
  }, [attempts, historyFilter]);

  const handleLaunchCustomTest = () => {
    if (testScope === 'combined') {
      if (examTrack === 'rajasthan') {
        const total = Math.max(10, customCount);
        const perSubj = Math.max(3, Math.floor(total / 4));
        const config: TestLaunchConfig = {
          id: `custom-raj-combined-${Date.now()}`,
          examTrack: 'rajasthan',
          subjectScope: 'combined',
          title: `Custom Rajasthan Full Mock (${customDifficulty} · ${perSubj * 4} Qs)`,
          subtitle: `Balanced Rajasthan GK, CDP/RTE, Math & Science, and CET Language/ICT mock.`,
          difficultyTier: customDifficulty,
          mode: selectedMode,
          chapterScope: 'All 4 Rajasthan Sections',
          chapterIds: [],
          questionCount: perSubj * 4,
          timeLimitSec: perSubj * 4 * 55,
          adaptiveMasteryLoop: selectedMode === 'practice',
          sectionCounts: {
            'raj-gk': perSubj,
            'raj-cdp': perSubj,
            'raj-math-sci': perSubj,
            'raj-cet-lang': perSubj,
          },
        };
        onStartTest(config, Math.floor(Math.random() * 5));
        return;
      }

      const total = customMathCount + customReasCount + customGsCount;
      const timeLimitSec =
        estimateExamTimeSec(customMathCount, customDifficulty, 'math') +
        estimateExamTimeSec(customReasCount, customDifficulty, 'reasoning') +
        estimateExamTimeSec(customGsCount, customDifficulty, 'gs');
      const config: TestLaunchConfig = {
        id: `custom-combined-${customDifficulty.toLowerCase()}-${Date.now()}`,
        examTrack: 'rrb',
        subjectScope: 'combined',
        title: `Custom 3-Subject RRB CBT (${customDifficulty} · ${total} Qs)`,
        subtitle: `Custom full-exam simulation: ${customMathCount} Math + ${customReasCount} Reasoning + ${customGsCount} General Studies.`,
        difficultyTier: customDifficulty,
        mode: selectedMode,
        chapterScope: `${customMathCount} Math + ${customReasCount} Reas + ${customGsCount} GS`,
        chapterIds: [],
        questionCount: total,
        timeLimitSec,
        adaptiveMasteryLoop: selectedMode === 'practice',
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
      examTrack,
      subjectScope: testScope,
      title: `Custom ${subjectMeta.shortName} ${customDifficulty} Test — ${scopeLabel}`,
      subtitle: `Custom ${customCount}-question ${customDifficulty.toLowerCase()} drill (${subjectMeta.name}) in ${
        selectedMode === 'exam'
          ? 'Timed CBT Mode (-1/3 penalty)'
          : 'Adaptive Concept-Mastery Practice Mode'
      }.`,
      difficultyTier: customDifficulty,
      mode: selectedMode,
      chapterScope: scopeLabel,
      chapterIds: chapterObj ? [chapterObj.id] : [],
      questionCount: customCount,
      timeLimitSec: estimateExamTimeSec(customCount, customDifficulty, testScope),
      adaptiveMasteryLoop: selectedMode === 'practice',
    };
    onStartTest(config, Math.floor(Math.random() * 5));
  };

  const handleLaunchWeakDrill = () => {
    const targetSubject: SubjectId =
      testScope === 'combined' ? defaultTrackSubject : testScope;
    const subjReport = allSubjectReports[targetSubject];
    if (subjReport.topWeakChapters.length === 0) return;
    const focusIds = subjReport.topWeakChapters.slice(0, 3).map((c) => c.chapterId);
    const focusNames = subjReport.topWeakChapters
      .slice(0, 3)
      .map((c) => c.shortName)
      .join(', ');
    const config: TestLaunchConfig = {
      id: `weak-drill-${targetSubject}-${Date.now()}`,
      examTrack,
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
      adaptiveMasteryLoop: selectedMode === 'practice',
    };
    onStartTest(config, 0);
  };

  const handlePracticeAiBank = () => {
    if (trackAiQuestions.length === 0) return;
    const qs = trackAiQuestions.slice(0, 20);
    onStartTest(
      {
        id: `ai-bank-practice-${Date.now()}`,
        examTrack,
        subjectScope: testScope === 'combined' ? defaultTrackSubject : testScope,
        title:
          lang === 'hi'
            ? `सहेजे गए AI अभ्यास प्रश्न (${qs.length} प्रश्न)`
            : `Saved Cloud AI Practice Set (${qs.length} Qs)`,
        subtitle:
          lang === 'hi'
            ? 'आपके द्वारा AI से बनाए गए नए अभ्यास प्रश्नों का कॉन्सेप्ट-मास्टरी सत्र।'
            : 'Re-practice your custom AI-generated questions with instant bilingual solutions.',
        difficultyTier: 'Mixed',
        mode: 'practice',
        chapterScope: 'Cloud AI Bank',
        chapterIds: [],
        customQuestions: qs,
        questionCount: qs.length,
        timeLimitSec: qs.length * 60,
        adaptiveMasteryLoop: true,
      },
      0
    );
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
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-2 border-b border-hairline">
          <div>
            <div className="flex items-center gap-2 text-xs">
              <span className={`font-bold uppercase tracking-wider ${accentText}`}>
                {tierKey} Level
              </span>
              <span className="text-muted font-mono tabular-nums">
                · {questionPoolCount} {lang === 'hi' ? 'प्रश्न उपलब्ध' : 'questions available'}
              </span>
            </div>
            <h2 className="font-display text-lg font-bold text-ink mt-0.5">{tierTitle}</h2>
            <p className="text-xs text-secondary mt-0.5">{tierSubtitle}</p>
          </div>
          <span className="text-xs text-muted font-mono tabular-nums">
            {selectedMode === 'exam'
              ? 'Timed · +1 / -0.33'
              : lang === 'hi'
                ? 'कॉन्सेप्ट-मास्टरी प्रैक्टिस लूप'
                : 'Concept-Mastery Practice Loop'}
          </span>
        </div>

        <div
          className={`grid grid-cols-1 ${
            templates.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'
          } gap-4`}
        >
          {templates.map((tpl) => {
            const past = attempts.filter((a) => a.title === tpl.title);
            const bestAcc = past.length > 0 ? Math.max(...past.map((p) => p.accuracyPct)) : null;

            return (
              <div
                key={tpl.id}
                className="bg-surface border border-hairline rounded-2xl p-5 flex flex-col justify-between hover:border-brand/50 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-muted mb-2 tabular-nums">
                    <span className={`font-semibold ${accentText}`}>{tpl.badgeTag}</span>
                    {bestAcc !== null ? (
                      <span className="text-accent font-semibold">Best {bestAcc}%</span>
                    ) : (
                      <span>{lang === 'hi' ? 'नया टेस्ट' : 'Not attempted'}</span>
                    )}
                  </div>
                  <h3 className="font-display text-sm font-bold text-ink leading-snug">
                    {tpl.title}
                  </h3>
                  <p className="text-xs text-secondary mt-1.5 leading-relaxed">{tpl.subtitle}</p>
                  <div className="mt-3 text-[11px] text-muted">
                    {lang === 'hi' ? 'दायरा: ' : 'Scope: '}
                    <span className="font-medium text-ink">{tpl.chapterScope}</span>
                  </div>
                </div>

                <div className="mt-5 pt-3.5 border-t border-hairline flex items-center justify-between gap-2">
                  <span className="text-[11px] text-muted">
                    {selectedMode === 'exam'
                      ? `${Math.round(tpl.examTimeSec / 60)} min CBT`
                      : lang === 'hi'
                        ? 'समान प्रश्न अभ्यास लूप'
                        : 'Adaptive Practice'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onStartTest(buildLaunchConfigFromTemplate(tpl, selectedMode), tpl.offsetSeed)
                    }
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-opacity cursor-pointer ${accentBg} text-white hover:opacity-95`}
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    {lang === 'hi' ? 'शुरू करें' : 'Start Test'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  };

  const trackTitle =
    examTrack === 'rajasthan'
      ? lang === 'hi'
        ? 'राजस्थान REET लेवल-2 · RPSC 2nd ग्रेड · RSMSSB CET टेस्ट सेंटर'
        : 'Rajasthan REET Level 2 · RPSC 2nd Grade · RSMSSB CET Test Center'
      : lang === 'hi'
        ? 'RRB रेलवे 2023–2026 CBT टेस्ट एवं कॉन्सेप्ट-मास्टरी केंद्र'
        : 'RRB Railways 2023–2026 CBT Test & Concept-Mastery Hub';

  return (
    <div className="space-y-7">
      {/* Subject Switcher + Cloud Sync Status */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <SubjectSwitcher
          examTrack={examTrack}
          variant="tests"
          value={testScope}
          onChange={handleScopeChange}
        />
        <div className="inline-flex items-center gap-2 text-xs text-secondary">
          <Cloud className="w-3.5 h-3.5 text-brand shrink-0" />
          <span>
            {lang === 'hi' ? 'क्लाउड सिंक सक्रिय · ' : 'Synced to Firestore · '}
            <span className="font-mono font-semibold text-ink tabular-nums">
              {attempts.length}
            </span>{' '}
            {lang === 'hi' ? 'पूर्ण टेस्ट' : attempts.length === 1 ? 'test recorded' : 'tests recorded'}
          </span>
        </div>
      </div>

      {/* Hero: Test Center Header + Mode Switcher */}
      <div className="bg-surface border border-hairline rounded-2xl p-5 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
          <div className="max-w-2xl">
            <div className="text-xs font-semibold uppercase tracking-wider text-brand mb-1.5">
              {trackTitle}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              {testScope === 'combined'
                ? examTrack === 'rajasthan'
                  ? lang === 'hi'
                    ? 'संयुक्त REET L2, 2nd ग्रेड एवं CET फुल मॉक टेस्ट'
                    : 'Combined Rajasthan REET L2, 2nd Grade & CET Mocks'
                  : lang === 'hi'
                    ? 'संयुक्त गणित + तर्कशक्ति + सामान्य अध्ययन (2023–26) मॉक्स'
                    : 'Combined Math + Reasoning + GS (2023–2026) CBT Mocks'
                : lang === 'hi'
                  ? `${SUBJECT_MAP[testScope].hiName || SUBJECT_MAP[testScope].name} — आसान, मध्यम व कठिन टेस्ट`
                  : `Practice Easy, Medium & Hard ${SUBJECT_MAP[testScope].name} Tests`}
            </h1>
            <p className="text-xs sm:text-sm text-secondary mt-2 leading-relaxed">
              {lang === 'hi'
                ? `इस पूल में ${scopeQuestions.length} सत्यापित PYQ प्रश्न शामिल हैं। प्रैक्टिस मोड में यदि आपका प्रश्न गलत होता है और आप समाधान देखते हैं, तो अगला प्रश्न स्वतः उसी कॉन्सेप्ट का समान अभ्यास प्रश्न आएगा।`
                : `Train on ${scopeQuestions.length} verified PYQ questions (including 2023–2026 shifts). In Practice Mode, whenever you miss a question and view its solution, clicking Next automatically queues a matching-concept reinforcement question until you master it.`}
            </p>
          </div>

          {/* Mode Toggle */}
          <div className="shrink-0 bg-surface-muted/60 border border-hairline rounded-2xl p-4 w-full lg:w-80">
            <div className="text-xs font-semibold text-ink mb-2.5">
              {lang === 'hi' ? 'टेस्ट मोड चुनें' : 'Select Test Mode'}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSelectedMode('practice')}
                className={`flex flex-col items-start p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  selectedMode === 'practice'
                    ? 'bg-brand text-white border-brand'
                    : 'bg-surface text-ink border-hairline hover:border-brand/50'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                  <BookOpen className="w-3.5 h-3.5" />
                  {lang === 'hi' ? 'कॉन्सेप्ट प्रैक्टिस' : 'Practice Loop'}
                </span>
                <span
                  className={`text-[10px] mt-1 ${
                    selectedMode === 'practice' ? 'text-white/85' : 'text-muted'
                  }`}
                >
                  {lang === 'hi' ? 'गलत पर समान अगला प्रश्न' : 'Similar Q after mistake'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedMode('exam')}
                className={`flex flex-col items-start p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  selectedMode === 'exam'
                    ? 'bg-accent text-white border-accent'
                    : 'bg-surface text-ink border-hairline hover:border-accent/50'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                  <Timer className="w-3.5 h-3.5" />
                  {lang === 'hi' ? 'समयबद्ध परीक्षा' : 'Timed Exam'}
                </span>
                <span
                  className={`text-[10px] mt-1 ${
                    selectedMode === 'exam' ? 'text-white/85' : 'text-muted'
                  }`}
                >
                  Timed · +1 / -0.33
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Performance Summary Strip */}
        <div className="mt-6 pt-5 border-t border-hairline grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <div className="text-[11px] font-medium text-muted">
              {testScope === 'combined'
                ? lang === 'hi'
                  ? 'औसत तैयारी स्कोर'
                  : 'Track Avg Readiness'
                : `${SUBJECT_MAP[testScope].shortName} Readiness`}
            </div>
            <div className="font-mono text-2xl font-bold text-ink mt-0.5 tabular-nums">
              {testScope === 'combined'
                ? combinedStats.totalSolved > 0
                  ? `${combinedStats.avgReadiness}/100`
                  : '—'
                : activeReport && activeReport.totalTestsTaken > 0
                  ? `${activeReport.readinessScore}/100`
                  : '—'}
            </div>
            <div className="text-[11px] text-muted mt-0.5">
              {testScope === 'combined'
                ? `${combinedStats.combinedTestsCount} combined mocks taken`
                : activeReport?.readinessLabel}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-medium text-muted">
              {lang === 'hi' ? 'हल किए गए प्रश्न' : 'Questions Solved'}
            </div>
            <div className="font-mono text-2xl font-bold text-ink mt-0.5 tabular-nums">
              {testScope === 'combined'
                ? combinedStats.totalSolved
                : activeReport?.totalQuestionsSolved ?? 0}
            </div>
            <div className="text-[11px] text-muted mt-0.5 font-mono tabular-nums">
              Pool: {scopeQuestions.length} Qs
            </div>
          </div>

          <div>
            <div className="text-[11px] font-medium text-muted">
              {lang === 'hi' ? 'सटीकता दर' : 'Overall Accuracy'}
            </div>
            <div className="font-mono text-2xl font-bold text-accent mt-0.5 tabular-nums">
              {testScope === 'combined'
                ? combinedStats.totalSolved > 0
                  ? `${combinedStats.avgAccuracy}%`
                  : '—'
                : activeReport && activeReport.totalQuestionsSolved > 0
                  ? `${activeReport.overallAccuracyPct}%`
                  : '—'}
            </div>
            <div className="text-[11px] text-muted mt-0.5">
              {activeReport && activeReport.totalQuestionsSolved > 0
                ? `Avg ${activeReport.overallAvgTimeSec}s / Q`
                : lang === 'hi'
                  ? '1 टेस्ट पूरा करें'
                  : 'Complete 1 test to track'}
            </div>
          </div>

          <div className="flex flex-col justify-center gap-2">
            {activeReport && activeReport.topWeakChapters.length > 0 ? (
              <button
                type="button"
                onClick={handleLaunchWeakDrill}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                {lang === 'hi' ? 'कमज़ोर अध्याय अभ्यास' : 'Drill Weak Areas'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  onOpenWeaknessPlan(
                    testScope === 'combined' ? defaultTrackSubject : testScope
                  )
                }
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-brand-soft border border-brand/25 text-brand text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
              >
                <Target className="w-3.5 h-3.5 shrink-0" />
                {lang === 'hi' ? '7-दिवसीय सुधार योजना' : 'View Weaknesses & Plan'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* On-Demand AI Question Studio Banner */}
      <div className="bg-surface border border-brand/30 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-soft text-brand flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-ink">
              {lang === 'hi'
                ? 'AI से नए परीक्षा-स्तरीय अभ्यास प्रश्न बनाएँ'
                : 'On-Demand AI Practice Question Generator'}
            </h2>
            <p className="text-xs text-secondary mt-0.5">
              {lang === 'hi'
                ? `किसी भी अध्याय, कठिनाई स्तर और परीक्षा (${examTrack === 'rajasthan' ? 'REET L2 / 2nd ग्रेड / CET' : 'RRB NTPC / ALP / Group D'}) के लिए तुरंत नए द्विभाषी प्रश्न बनाएँ।`
                : `Generate fresh bilingual exam-calibrated MCQs for any ${
                    examTrack === 'rajasthan'
                      ? 'REET L2, RPSC 2nd Grade or CET'
                      : 'RRB NTPC, ALP, JE or Group D'
                  } chapter on demand.`}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {trackAiQuestions.length > 0 && (
            <button
              type="button"
              onClick={handlePracticeAiBank}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-hairline bg-surface-muted/60 text-xs font-semibold text-ink hover:border-brand cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 text-accent" />
              {lang === 'hi'
                ? `सहेजे AI प्रश्न (${trackAiQuestions.length})`
                : `Practice Saved AI (${trackAiQuestions.length})`}
            </button>
          )}
          <button
            type="button"
            onClick={onOpenAiGenerator}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand text-white text-xs font-semibold hover:opacity-95 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {lang === 'hi' ? 'AI प्रश्न बनाएँ' : 'Generate AI Questions'}
          </button>
        </div>
      </div>

      {/* EASY / MEDIUM / HARD CURATED MOCK SECTIONS */}
      {renderTierSection(
        testScope === 'combined'
          ? examTrack === 'rajasthan'
            ? 'Easy Full Rajasthan Mock — Foundation Warm-Up'
            : 'Easy 3-Subject RRB CBT — Foundation Warm-Up'
          : `Easy ${SUBJECT_MAP[testScope].shortName} Tests — Foundation & Speed`,
        'Direct-concept verified PYQs designed for 90%+ accuracy and speed building.',
        'Easy',
        easyTests,
        'text-accent',
        'bg-accent',
        tierCounts.easy
      )}

      {renderTierSection(
        testScope === 'combined'
          ? examTrack === 'rajasthan'
            ? 'Medium Full Rajasthan Mock — REET L2, 2nd Grade & CET Standard'
            : 'Medium 3-Subject RRB CBT — Authentic NTPC, ALP & Group D Mocks'
          : `Medium ${SUBJECT_MAP[testScope].shortName} Tests — Official Exam Standard`,
        'Authentic 2023–2026 exam difficulty with multi-step reasoning and applied concepts.',
        'Medium',
        mediumTests,
        'text-brand',
        'bg-brand',
        tierCounts.medium
      )}

      {renderTierSection(
        testScope === 'combined'
          ? examTrack === 'rajasthan'
            ? 'Hard Full Rajasthan Mock — Merit Rank-Decider Paper'
            : 'Hard 3-Subject RRB CBT — CBT-2 Rank-Decider Simulation'
          : `Hard ${SUBJECT_MAP[testScope].shortName} Tests — Rank-Decider & Trap Drills`,
        'Challenging multi-concept and statement-based questions for top-percentile prep.',
        'Hard',
        hardTests,
        'text-rose-600 dark:text-rose-400',
        'bg-rose-600',
        tierCounts.hard
      )}

      {/* Custom Test Builder */}
      <section className="bg-surface border border-hairline rounded-2xl p-5 sm:p-6">
        <div className="flex items-center gap-2 mb-4">
          <SlidersHorizontal className="w-4 h-4 text-brand" />
          <h2 className="font-display text-base font-bold text-ink">
            {testScope === 'combined'
              ? lang === 'hi'
                ? 'कस्टम संयुक्त मॉक बिल्डर'
                : 'Custom Combined Mock Builder'
              : lang === 'hi'
                ? `कस्टम ${SUBJECT_MAP[testScope].hiName || SUBJECT_MAP[testScope].name} टेस्ट बिल्डर`
                : `Custom ${SUBJECT_MAP[testScope].name} Test Builder`}
          </h2>
        </div>

        {testScope === 'combined' && examTrack === 'rrb' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
            <div>
              <label className="block text-xs font-medium text-secondary mb-1.5">
                Difficulty Level
              </label>
              <select
                value={customDifficulty}
                onChange={(e) => setCustomDifficulty(e.target.value as TestDifficultyTier)}
                className="w-full rounded-xl border border-hairline bg-surface px-3 py-2 text-xs font-medium text-ink"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
                <option value="Mixed">Mixed (All Levels)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary mb-1.5">Math Qs</label>
              <select
                value={customMathCount}
                onChange={(e) => setCustomMathCount(Number(e.target.value))}
                className="w-full rounded-xl border border-hairline bg-surface px-3 py-2 text-xs font-mono text-ink"
              >
                <option value={10}>10 Qs</option>
                <option value={15}>15 Qs</option>
                <option value={20}>20 Qs</option>
                <option value={25}>25 Qs</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary mb-1.5">
                Reasoning Qs
              </label>
              <select
                value={customReasCount}
                onChange={(e) => setCustomReasCount(Number(e.target.value))}
                className="w-full rounded-xl border border-hairline bg-surface px-3 py-2 text-xs font-mono text-ink"
              >
                <option value={10}>10 Qs</option>
                <option value={15}>15 Qs</option>
                <option value={20}>20 Qs</option>
                <option value={25}>25 Qs</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-secondary mb-1.5">GS Qs</label>
              <select
                value={customGsCount}
                onChange={(e) => setCustomGsCount(Number(e.target.value))}
                className="w-full rounded-xl border border-hairline bg-surface px-3 py-2 text-xs font-mono text-ink"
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
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand text-white text-xs font-semibold hover:opacity-95 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Launch ({customMathCount + customReasCount + customGsCount} Qs)
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-xs font-medium text-secondary mb-1.5">
                Difficulty Level
              </label>
              <select
                value={customDifficulty}
                onChange={(e) => setCustomDifficulty(e.target.value as TestDifficultyTier)}
                className="w-full rounded-xl border border-hairline bg-surface px-3 py-2 text-xs font-medium text-ink"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
                <option value="Mixed">Mixed (All Levels)</option>
              </select>
            </div>

            {testScope !== 'combined' && (
              <div>
                <label className="block text-xs font-medium text-secondary mb-1.5">
                  Chapter Focus ({SUBJECT_MAP[testScope].shortName})
                </label>
                <select
                  value={customChapterId}
                  onChange={(e) => setCustomChapterId(e.target.value)}
                  className="w-full rounded-xl border border-hairline bg-surface px-3 py-2 text-xs font-medium text-ink"
                >
                  <option value="all">All {scopeChapters.length} Chapters (Balanced)</option>
                  {scopeChapters.map((ch) => (
                    <option key={ch.id} value={ch.id}>
                      Ch. {ch.order}: {lang === 'hi' && ch.hiName ? ch.hiName : ch.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-secondary mb-1.5">
                Question Count
              </label>
              <select
                value={customCount}
                onChange={(e) => setCustomCount(Number(e.target.value))}
                className="w-full rounded-xl border border-hairline bg-surface px-3 py-2 text-xs font-mono text-ink"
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
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand text-white text-xs font-semibold hover:opacity-95 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                {lang === 'hi' ? 'कस्टम टेस्ट शुरू करें' : 'Launch Custom Test'}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Recent Test Attempts History */}
      <section className="bg-surface border border-hairline rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              {lang === 'hi'
                ? `पूर्ण किए गए टेस्ट (${filteredAttempts.length})`
                : `Completed Tests (${filteredAttempts.length})`}
            </h2>
            <p className="text-xs text-muted">
              {lang === 'hi'
                ? 'आपके क्लाउड खाते में सुरक्षित · कमज़ोर अध्याय रिपोर्ट व 7-दिवसीय योजना को अपडेट करता है'
                : 'Synced to your cloud profile · updates Weakness Diagnostics & 7-Day Plans automatically'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center bg-surface-muted rounded-lg p-0.5 text-[11px] font-semibold">
              {(['all', ...trackSubjects.map((s) => s.id), 'combined'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setHistoryFilter(f)}
                  className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                    historyFilter === f
                      ? 'bg-surface text-brand shadow-xs'
                      : 'text-secondary hover:text-ink'
                  }`}
                >
                  {f === 'all' ? (lang === 'hi' ? 'सभी' : 'All') : getScopeDisplayName(f, lang)}
                </button>
              ))}
            </div>

            {attempts.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  onOpenWeaknessPlan(
                    testScope === 'combined' ? defaultTrackSubject : testScope
                  )
                }
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline px-2 cursor-pointer"
              >
                <TrendingUp className="w-3.5 h-3.5" />
                {lang === 'hi' ? 'विश्लेषण' : 'Weaknesses'}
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
                    className="px-2.5 py-1 rounded-md bg-rose-600 text-white font-semibold cursor-pointer"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="px-2 py-1 rounded-md border border-hairline text-secondary cursor-pointer"
                  >
                    Cancel
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(true)}
                  className="text-xs font-medium text-muted hover:text-rose-600 px-2 cursor-pointer"
                >
                  Clear History
                </button>
              ))}
          </div>
        </div>

        {filteredAttempts.length === 0 ? (
          <div className="p-8 text-center">
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-muted text-muted mb-3">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-ink">
              {attempts.length === 0
                ? lang === 'hi'
                  ? 'अभी कोई टेस्ट पूरा नहीं किया गया'
                  : 'No tests completed yet'
                : 'No completed tests in this filter'}
            </p>
            <p className="text-xs text-muted mt-1 max-w-md mx-auto">
              Start an Easy, Medium, Hard, or Combined mock above to unlock your personalized
              Weakness Diagnostic, 7-day study plan, and Yesterday&apos;s Learning Recap.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-hairline bg-surface-muted/50 text-[11px] font-semibold text-muted uppercase tracking-wider">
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
              <tbody className="divide-y divide-hairline text-xs">
                {filteredAttempts.slice(0, 15).map((att) => {
                  const scope = att.subjectScope ?? 'math';
                  return (
                    <tr key={att.id} className="hover:bg-surface-muted/40">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-ink">{att.title}</div>
                        <div className="text-[11px] text-muted">{att.chapterScope}</div>
                      </td>
                      <td className="py-3 px-3 font-semibold text-brand whitespace-nowrap">
                        {getScopeDisplayName(scope, lang)}
                      </td>
                      <td className="py-3 px-3 text-secondary whitespace-nowrap">
                        <span className="font-medium text-ink">{att.difficultyTier}</span> ·{' '}
                        {att.mode === 'exam' ? 'Exam' : 'Practice'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold text-ink tabular-nums whitespace-nowrap">
                        {att.netScore.toFixed(2)} / {att.maxScore}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            att.accuracyPct >= 75
                              ? 'text-accent'
                              : att.accuracyPct >= 55
                                ? 'text-amber-600'
                                : 'text-rose-600'
                          }`}
                        >
                          {att.accuracyPct}%
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-secondary tabular-nums whitespace-nowrap">
                        <span className="text-accent">{att.correct}</span> /{' '}
                        <span className="text-rose-600">{att.wrong}</span> / {att.skipped}
                      </td>
                      <td className="py-3 px-3 text-right text-muted whitespace-nowrap">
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
                          className="p-1.5 rounded-md text-muted hover:text-rose-600 transition-colors cursor-pointer"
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface border border-hairline rounded-2xl px-5 py-4">
        <div className="flex items-start gap-2.5 text-xs text-secondary">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>
            {lang === 'hi'
              ? 'ऑफ़लाइन रिवीजन के लिए PDF स्टूडियो में ऑल-इन-वन मास्टर PDF, विषय-वार PDF या किसी भी अध्याय की सॉल्व्ड PDF डाउनलोड करें।'
              : 'Want offline revision? Export the All-in-One Master PDF, subject-wise PDFs, or individual chapter PDFs with full step-by-step solutions and weightage graphs.'}
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenPdfStudio}
          className="shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline cursor-pointer"
        >
          <FileDown className="w-3.5 h-3.5" />
          {lang === 'hi' ? 'PDF स्टूडियो खोलें' : 'Open PDF Studio'}
        </button>
      </div>
    </div>
  );
};
