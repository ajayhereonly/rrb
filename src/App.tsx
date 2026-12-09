import React, { useMemo, useState } from 'react';
import {
  ALL_CHAPTERS,
  ALL_QUESTIONS,
  RAJASTHAN_QUESTIONS,
  RRB_QUESTIONS,
  getDefaultSubjectForTrack,
  getChaptersBySubject,
} from './data';
import {
  ChapterMeta,
  ExamTrack,
  MathQuestion,
  PdfExportConfig,
  PdfProgressState,
  SubjectId,
  SubjectScope,
  TestLaunchConfig,
  TestSubjectScope,
  WeaknessDiagnosticReport,
} from './types/exam';
import { StudyStoreProvider, useStudyStore } from './context/StudyStoreContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginPortal } from './components/LoginPortal';
import { TopBar, ActiveTab } from './components/TopBar';
import { DailyBriefingBanner } from './components/DailyBriefingBanner';
import { MockTestHubSection } from './components/MockTestHubSection';
import { TestArenaView } from './components/TestArenaView';
import { TimetableRoutineSection } from './components/TimetableRoutineSection';
import { CurrentAffairsSection } from './components/CurrentAffairsSection';
import { WeaknessPlanSection } from './components/WeaknessPlanSection';
import { WeightageAnalyticsSection } from './components/WeightageAnalyticsSection';
import { ChapterBankSection } from './components/ChapterBankSection';
import { PdfStudioSection } from './components/PdfStudioSection';
import { PdfProgressOverlay, PdfToastMessage } from './components/PdfProgressOverlay';
import { SettingsModal } from './components/SettingsModal';
import { AiGeneratorModal } from './components/AiGeneratorModal';
import { GmailConfirmModal } from './components/GmailConfirmModal';
import { selectQuestionsForTest } from './utils/testBuilder';
import { computeWeaknessReport } from './utils/weaknessEngine';
import { buildDailyTargetEmailDraft } from './utils/gmailClient';
import { t } from './utils/i18n';
import {
  buildAllInOneMasterPdfConfig,
  buildSingleChapterPdfConfig,
  buildSubjectMasterPdfConfig,
  generateCompendiumPdf,
  generateWeakAreaRecoveryPdf,
} from './utils/pdfGenerator';
import {
  Globe,
  Landmark,
  Loader2,
  Smartphone,
  Sparkles,
  Train,
} from 'lucide-react';

interface ActiveTestSession {
  runKey: number;
  config: TestLaunchConfig;
  questions: MathQuestion[];
  offsetSeed: number;
}

const AppWorkspace: React.FC = () => {
  const {
    user,
    preferences,
    updatePreferences,
    attempts,
    bookmarkedIds,
    completedPlanTasks,
    selectedAnswers,
    aiQuestions,
    yesterdayLog,
    saveTestAttempt,
    deleteTestAttempt,
    clearAllAttempts,
    toggleBookmark,
    togglePlanTask,
    selectPracticeAnswer,
    markTodayEmailSent,
  } = useStudyStore();

  const lang = preferences.language;
  const mobileMode = preferences.mobileMode;

  const [examTrack, setExamTrack] = useState<ExamTrack>('rrb');
  const [activeTab, setActiveTab] = useState<ActiveTab>('tests');
  const [activeSubject, setActiveSubject] = useState<SubjectId>('math');
  const [testScope, setTestScope] = useState<TestSubjectScope>('math');
  const [analyticsScope, setAnalyticsScope] = useState<SubjectScope>('all');
  const [selectedChapterId, setSelectedChapterId] = useState<string>(ALL_CHAPTERS[0].id);
  const [activeTest, setActiveTest] = useState<ActiveTestSession | null>(null);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [gmailModalOpen, setGmailModalOpen] = useState(false);

  const [pdfProgress, setPdfProgress] = useState<PdfProgressState>({
    active: false,
    stage: '',
    percent: 0,
    detail: '',
  });
  const [pdfToast, setPdfToast] = useState<PdfToastMessage | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);

  // Merge verified bank questions with user's cloud-saved AI questions
  const combinedQuestionPool = useMemo(() => {
    const seen = new Set(ALL_QUESTIONS.map((q) => q.id));
    const extras = aiQuestions.filter((q) => !seen.has(q.id));
    return [...ALL_QUESTIONS, ...extras];
  }, [aiQuestions]);

  // Per-subject Weakness Diagnostics & 7-Day Plans across all 7 subjects (RRB + Rajasthan)
  const allSubjectReports: Record<SubjectId, WeaknessDiagnosticReport> = useMemo(
    () => ({
      math: computeWeaknessReport(attempts, combinedQuestionPool, 'math'),
      reasoning: computeWeaknessReport(attempts, combinedQuestionPool, 'reasoning'),
      gs: computeWeaknessReport(attempts, combinedQuestionPool, 'gs'),
      'raj-gk': computeWeaknessReport(attempts, combinedQuestionPool, 'raj-gk'),
      'raj-cdp': computeWeaknessReport(attempts, combinedQuestionPool, 'raj-cdp'),
      'raj-math-sci': computeWeaknessReport(attempts, combinedQuestionPool, 'raj-math-sci'),
      'raj-cet-lang': computeWeaknessReport(attempts, combinedQuestionPool, 'raj-cet-lang'),
    }),
    [attempts, combinedQuestionPool]
  );

  // Build Gmail daily target + yesterday recap email draft when modal opens
  const emailDraft = useMemo(() => {
    if (!user?.email) return null;
    const trackSubjects: SubjectId[] =
      examTrack === 'rajasthan'
        ? ['raj-gk', 'raj-cdp', 'raj-math-sci', 'raj-cet-lang']
        : ['math', 'reasoning', 'gs'];
    const weakNames = trackSubjects
      .flatMap((s) => allSubjectReports[s].topWeakChapters.slice(0, 2).map((c) => c.shortName))
      .slice(0, 4);
    return buildDailyTargetEmailDraft({
      userEmail: user.email,
      userName: user.displayName || 'Aspirant',
      preferences,
      yesterdayLog,
      weakChapterNames: weakNames,
    });
  }, [user, preferences, yesterdayLog, allSubjectReports, examTrack]);

  const handleSwitchExamTrack = (nextTrack: ExamTrack) => {
    if (nextTrack === examTrack) return;
    setExamTrack(nextTrack);
    const defaultSubj = getDefaultSubjectForTrack(nextTrack);
    setActiveSubject(defaultSubj);
    setTestScope(defaultSubj);
    setAnalyticsScope('all');
    const firstCh = getChaptersBySubject(defaultSubj, nextTrack)[0];
    if (firstCh) setSelectedChapterId(firstCh.id);
  };

  const runPdfExport = async (config: PdfExportConfig) => {
    if (pdfProgress.active) return;
    setPdfError(null);
    setPdfToast(null);
    try {
      const result = await generateCompendiumPdf(combinedQuestionPool, config, (state) => {
        setPdfProgress(state);
      });
      setPdfProgress({ active: false, stage: '', percent: 0, detail: '' });
      setPdfToast(result);
    } catch (err) {
      console.error('PDF generation failed:', err);
      setPdfProgress({ active: false, stage: '', percent: 0, detail: '' });
      setPdfError('Unable to generate PDF. Please try again with fewer chapters.');
    }
  };

  const handleDownloadAllInOnePdf = () =>
    runPdfExport(buildAllInOneMasterPdfConfig(examTrack));

  const handleDownloadSubjectMasterPdf = (subject: SubjectId) =>
    runPdfExport(buildSubjectMasterPdfConfig(subject));

  const handleDownloadScopePdf = (scope: SubjectScope) => {
    if (scope === 'all') {
      handleDownloadAllInOnePdf();
    } else {
      handleDownloadSubjectMasterPdf(scope);
    }
  };

  const handleDownloadChapterPdf = (chapter: ChapterMeta) =>
    runPdfExport(buildSingleChapterPdfConfig(chapter));

  const handleDownloadWeakRecoveryPdf = async (subject: SubjectId) => {
    if (pdfProgress.active) return;
    setPdfError(null);
    setPdfToast(null);
    try {
      const result = await generateWeakAreaRecoveryPdf(
        allSubjectReports[subject],
        combinedQuestionPool,
        (state) => setPdfProgress(state)
      );
      setPdfProgress({ active: false, stage: '', percent: 0, detail: '' });
      setPdfToast(result);
    } catch (err) {
      console.error('Recovery PDF generation failed:', err);
      setPdfProgress({ active: false, stage: '', percent: 0, detail: '' });
      setPdfError('Unable to generate Weak-Area Recovery PDF. Please try again.');
    }
  };

  const handleStartTest = (config: TestLaunchConfig, offsetSeed = 0) => {
    const hydratedConfig: TestLaunchConfig = {
      ...config,
      examTrack: config.examTrack ?? examTrack,
    };
    const selectedQs = selectQuestionsForTest(combinedQuestionPool, hydratedConfig, offsetSeed);
    setActiveTest({
      runKey: Date.now(),
      config: hydratedConfig,
      questions: selectedQs,
      offsetSeed,
    });
    setActiveTab('tests');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRetakeActiveTest = () => {
    if (!activeTest) return;
    const nextSeed = activeTest.offsetSeed + 1;
    const selectedQs = selectQuestionsForTest(combinedQuestionPool, activeTest.config, nextSeed);
    setActiveTest({
      runKey: Date.now(),
      config: activeTest.config,
      questions: selectedQs,
      offsetSeed: nextSeed,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectChapterFromAnywhere = (chapterId: string) => {
    const found = ALL_CHAPTERS.find((c) => c.id === chapterId);
    if (found) {
      const chTrack: ExamTrack = found.examTrack ?? 'rrb';
      setExamTrack(chTrack);
      if (found.subject) setActiveSubject(found.subject);
    }
    setSelectedChapterId(chapterId);
    setActiveTest(null);
    setActiveTab('chapters');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenWeaknessPlan = (subject?: SubjectId) => {
    if (subject) {
      const nextTrack: ExamTrack = subject.startsWith('raj-') ? 'rajasthan' : 'rrb';
      setExamTrack(nextTrack);
      setActiveSubject(subject);
    }
    setActiveTest(null);
    setActiveTab('weakness');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectTab = (tab: ActiveTab) => {
    setActiveTest(null);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className={`min-h-screen flex flex-col bg-canvas text-ink ${mobileMode ? 'pb-20' : ''}`}>
      <TopBar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {/* Workspace Context Bar: Exam Track Switcher + Bilingual / Mobile / AI Quick Controls */}
      {!activeTest && (
        <div className="bg-surface/80 border-b border-hairline">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
            {/* Primary Exam Track Segmented Toggle */}
            <div className="inline-flex items-center p-1 rounded-xl bg-surface-muted border border-hairline">
              <button
                type="button"
                onClick={() => handleSwitchExamTrack('rrb')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  examTrack === 'rrb'
                    ? 'bg-brand text-white shadow-xs'
                    : 'text-secondary hover:text-ink'
                }`}
              >
                <Train className="w-3.5 h-3.5" />
                <span>{t(lang, 'trackRrb')}</span>
                <span className="hidden md:inline font-mono text-[10px] opacity-85">
                  ({RRB_QUESTIONS.length})
                </span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchExamTrack('rajasthan')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  examTrack === 'rajasthan'
                    ? 'bg-brand text-white shadow-xs'
                    : 'text-secondary hover:text-ink'
                }`}
              >
                <Landmark className="w-3.5 h-3.5" />
                <span>{t(lang, 'trackRajasthan')}</span>
                <span className="hidden md:inline font-mono text-[10px] opacity-85">
                  ({RAJASTHAN_QUESTIONS.length})
                </span>
              </button>
            </div>

            {/* Quick Action Strip: Bilingual Toggle + Mobile Mode + AI Question Generator */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  void updatePreferences({ language: lang === 'en' ? 'hi' : 'en' })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-hairline bg-surface text-xs font-semibold text-ink hover:border-brand transition-colors cursor-pointer"
                title="Switch website language (English / Hindi)"
              >
                <Globe className="w-3.5 h-3.5 text-brand" />
                <span>{lang === 'en' ? 'EN · हिन्दी' : 'हिन्दी · EN'}</span>
              </button>

              <button
                type="button"
                onClick={() => void updatePreferences({ mobileMode: !mobileMode })}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  mobileMode
                    ? 'bg-accent-soft border-accent/40 text-accent'
                    : 'bg-surface border-hairline text-secondary hover:text-ink'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {mobileMode
                    ? lang === 'hi'
                      ? 'मोबाइल मोड चालू'
                      : 'Mobile View On'
                    : lang === 'hi'
                      ? 'मोबाइल मोड'
                      : 'Mobile View'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setAiModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-soft border border-brand/25 text-brand text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{t(lang, 'aiGenerateBtn')}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <main
        className={`flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 ${
          mobileMode ? 'py-4 space-y-4' : 'py-6 sm:py-8 space-y-6'
        }`}
      >
        {activeTest ? (
          <TestArenaView
            key={activeTest.runKey}
            config={activeTest.config}
            questions={activeTest.questions}
            onSaveAttempt={saveTestAttempt}
            onExitToHub={() => {
              setActiveTest(null);
              setActiveTab('tests');
            }}
            onOpenWeaknessPlan={handleOpenWeaknessPlan}
            onRetakeTest={handleRetakeActiveTest}
          />
        ) : (
          <>
            {activeTab !== 'timetable' && (
              <DailyBriefingBanner
                onOpenEmailModal={() => setGmailModalOpen(true)}
                onOpenTimetable={() => handleSelectTab('timetable')}
              />
            )}

            {activeTab === 'tests' && (
              <MockTestHubSection
                examTrack={examTrack}
                testScope={testScope}
                onChangeTestScope={(scope) => {
                  setTestScope(scope);
                  if (scope !== 'combined') setActiveSubject(scope);
                }}
                attempts={attempts}
                allSubjectReports={allSubjectReports}
                onStartTest={handleStartTest}
                onDeleteAttempt={deleteTestAttempt}
                onClearAllAttempts={clearAllAttempts}
                onOpenWeaknessPlan={handleOpenWeaknessPlan}
                onOpenPdfStudio={() => handleSelectTab('pdf')}
                onOpenAiGenerator={() => setAiModalOpen(true)}
              />
            )}

            {activeTab === 'timetable' && (
              <TimetableRoutineSection
                onOpenEmailModal={() => setGmailModalOpen(true)}
              />
            )}

            {activeTab === 'current-affairs' && (
              <CurrentAffairsSection
                onStartTest={handleStartTest}
                onOpenAiGenerator={() => setAiModalOpen(true)}
              />
            )}

            {activeTab === 'weakness' && (
              <WeaknessPlanSection
                examTrack={examTrack}
                activeSubject={activeSubject}
                onChangeSubject={setActiveSubject}
                allSubjectReports={allSubjectReports}
                completedTaskIds={completedPlanTasks}
                onToggleTask={togglePlanTask}
                onStartTest={handleStartTest}
                onDownloadWeakPdf={handleDownloadWeakRecoveryPdf}
                onOpenChapterBank={handleSelectChapterFromAnywhere}
                pdfBusy={pdfProgress.active}
              />
            )}

            {activeTab === 'analytics' && (
              <WeightageAnalyticsSection
                examTrack={examTrack}
                analyticsScope={analyticsScope}
                onChangeAnalyticsScope={setAnalyticsScope}
                onSelectChapter={handleSelectChapterFromAnywhere}
                onExportScopePdf={handleDownloadScopePdf}
                isGeneratingPdf={pdfProgress.active}
              />
            )}

            {activeTab === 'chapters' && (
              <ChapterBankSection
                examTrack={examTrack}
                activeSubject={activeSubject}
                onChangeSubject={setActiveSubject}
                selectedChapterId={selectedChapterId}
                onSelectChapterId={setSelectedChapterId}
                bookmarkedIds={bookmarkedIds}
                onToggleBookmark={toggleBookmark}
                selectedAnswers={selectedAnswers}
                onSelectAnswer={selectPracticeAnswer}
                onDownloadChapterPdf={handleDownloadChapterPdf}
                onOpenAiGenerator={() => setAiModalOpen(true)}
                isGeneratingPdf={pdfProgress.active}
              />
            )}

            {activeTab === 'pdf' && (
              <PdfStudioSection
                examTrack={examTrack}
                onDownloadAllInOnePdf={handleDownloadAllInOnePdf}
                onDownloadSubjectMasterPdf={handleDownloadSubjectMasterPdf}
                onDownloadChapterPdf={handleDownloadChapterPdf}
                onDownloadCustomPdf={runPdfExport}
                isGeneratingPdf={pdfProgress.active}
              />
            )}
          </>
        )}
      </main>

      <footer className="border-t border-hairline bg-surface py-5 mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted">
          <span>
            {t(lang, 'brandName')} · RRB Railways 2023–2026 ({RRB_QUESTIONS.length} Qs) · Rajasthan
            REET L2 / 2nd Grade / CET ({RAJASTHAN_QUESTIONS.length} Qs)
          </span>
          <span>
            {combinedQuestionPool.length} Total Questions · Bilingual EN / हिन्दी · Cloud Synced
          </span>
        </div>
      </footer>

      {/* Modals & Overlays */}
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />

      <AiGeneratorModal
        open={aiModalOpen}
        initialTrack={examTrack}
        initialSubject={activeSubject}
        onClose={() => setAiModalOpen(false)}
        onLaunchPractice={(cfg) => {
          setAiModalOpen(false);
          handleStartTest(cfg, 0);
        }}
      />

      <GmailConfirmModal
        open={gmailModalOpen}
        draft={emailDraft}
        lang={lang}
        onClose={() => setGmailModalOpen(false)}
        onSentSuccess={markTodayEmailSent}
      />

      <PdfProgressOverlay
        progress={pdfProgress}
        toast={pdfToast}
        errorMessage={pdfError}
        onDismissToast={() => setPdfToast(null)}
        onDismissError={() => setPdfError(null)}
      />
    </div>
  );
};

const AppGate: React.FC = () => {
  const { authReady, user } = useStudyStore();

  if (!authReady) {
    return (
      <div className="min-h-screen bg-canvas text-ink flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-brand" />
        <p className="text-xs font-semibold text-secondary">
          Loading ParikshaPrep Pro workspace...
        </p>
      </div>
    );
  }

  if (!user) {
    return <LoginPortal />;
  }

  return <AppWorkspace />;
};

export function App() {
  return (
    <ErrorBoundary>
      <StudyStoreProvider>
        <AppGate />
      </StudyStoreProvider>
    </ErrorBoundary>
  );
}

export default App;
