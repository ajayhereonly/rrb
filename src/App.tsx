import { useCallback, useEffect, useMemo, useState } from 'react';
import { ALL_QUESTIONS, CHAPTERS, SHIFT_PYQ_QUESTIONS } from './data';
import {
  ChapterMeta,
  MathQuestion,
  PdfExportConfig,
  PdfProgressState,
  TestAttemptRecord,
  TestLaunchConfig,
} from './types/exam';
import {
  buildMasterPdfConfig,
  buildSingleChapterPdfConfig,
  generateCompendiumPdf,
  generateWeakAreaRecoveryPdf,
} from './utils/pdfGenerator';
import { selectQuestionsForTest } from './utils/testBuilder';
import { computeWeaknessReport } from './utils/weaknessEngine';
import { AuthSyncProvider, useAuthSync } from './context/AuthSyncContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ActiveTab, TopBar } from './components/TopBar';
import { MockTestHubSection } from './components/MockTestHubSection';
import { TestArenaView } from './components/TestArenaView';
import { WeaknessPlanSection } from './components/WeaknessPlanSection';
import { WeightageAnalyticsSection } from './components/WeightageAnalyticsSection';
import { ChapterBankSection } from './components/ChapterBankSection';
import { PdfStudioSection } from './components/PdfStudioSection';
import { PdfProgressOverlay, PdfToastMessage } from './components/PdfProgressOverlay';

const ANSWERS_KEY = 'rrb_math_2025_2026_answers';

function loadJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

interface ActiveTestSession {
  key: string;
  config: TestLaunchConfig;
  questions: MathQuestion[];
  offsetSeed: number;
}

function AppShell() {
  const {
    user,
    attempts,
    bookmarkedIds,
    completedPlanTasks,
    saveTestAttempt,
    deleteTestAttempt,
    toggleBookmark,
    togglePlanTask,
  } = useAuthSync();

  const [activeTab, setActiveTab] = useState<ActiveTab>('mock-tests');
  const [selectedChapterId, setSelectedChapterId] = useState<string>(CHAPTERS[0].id);

  const [activeSession, setActiveSession] = useState<ActiveTestSession | null>(null);
  const [reviewingAttempt, setReviewingAttempt] = useState<TestAttemptRecord | null>(null);

  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>(() =>
    loadJsonStorage<Record<string, number>>(ANSWERS_KEY, {})
  );

  const [pdfProgress, setPdfProgress] = useState<PdfProgressState>({
    active: false,
    stage: '',
    percent: 0,
    detail: '',
  });
  const [pdfToast, setPdfToast] = useState<PdfToastMessage | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(ANSWERS_KEY, JSON.stringify(selectedAnswers));
    } catch {
      // Ignore storage quota issues
    }
  }, [selectedAnswers]);

  const weaknessReport = useMemo(
    () => computeWeaknessReport(attempts, ALL_QUESTIONS),
    [attempts]
  );

  const runPdfExport = useCallback(async (config: PdfExportConfig) => {
    setPdfError(null);
    setPdfToast(null);
    try {
      const result = await generateCompendiumPdf(ALL_QUESTIONS, config, (state) => {
        setPdfProgress(state);
      });
      setPdfProgress({ active: false, stage: '', percent: 0, detail: '' });
      setPdfToast(result);
    } catch (err) {
      setPdfProgress({ active: false, stage: '', percent: 0, detail: '' });
      setPdfError(
        err instanceof Error
          ? err.message
          : 'Unable to compile PDF. Please retry or select fewer chapters.'
      );
    }
  }, []);

  const handleDownloadMasterPdf = useCallback(() => {
    void runPdfExport(buildMasterPdfConfig());
  }, [runPdfExport]);

  const handleDownloadChapterPdf = useCallback(
    (chapter: ChapterMeta) => {
      void runPdfExport(buildSingleChapterPdfConfig(chapter));
    },
    [runPdfExport]
  );

  const handleDownloadRecoveryPdf = useCallback(async () => {
    setPdfError(null);
    setPdfToast(null);
    try {
      const result = await generateWeakAreaRecoveryPdf(
        weaknessReport,
        ALL_QUESTIONS,
        user?.displayName || user?.email || 'RRB Aspirant',
        (state) => setPdfProgress(state)
      );
      setPdfProgress({ active: false, stage: '', percent: 0, detail: '' });
      setPdfToast(result);
    } catch (err) {
      setPdfProgress({ active: false, stage: '', percent: 0, detail: '' });
      setPdfError(
        err instanceof Error
          ? err.message
          : 'Unable to generate Weak-Area Recovery PDF right now.'
      );
    }
  }, [weaknessReport, user]);

  const handleSelectChapterFromAnywhere = useCallback((chapterId: string) => {
    setActiveSession(null);
    setReviewingAttempt(null);
    setSelectedChapterId(chapterId);
    setActiveTab('chapters');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectTab = useCallback((tab: ActiveTab) => {
    setActiveSession(null);
    setReviewingAttempt(null);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleStartTest = useCallback(
    (config: TestLaunchConfig, offsetSeed = 0) => {
      const selectedQs = selectQuestionsForTest(ALL_QUESTIONS, config, offsetSeed);
      setReviewingAttempt(null);
      setActiveSession({
        key: `${config.id}_${Date.now()}`,
        config,
        questions: selectedQs,
        offsetSeed,
      });
      setActiveTab('mock-tests');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const handleReviewAttempt = useCallback((attempt: TestAttemptRecord) => {
    setActiveSession(null);
    setReviewingAttempt(attempt);
    setActiveTab('mock-tests');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleRetakeActiveSession = useCallback(() => {
    if (!activeSession) return;
    handleStartTest(activeSession.config, activeSession.offsetSeed + 1);
  }, [activeSession, handleStartTest]);

  const handleSelectAnswer = useCallback((questionId: string, optionIdx: number) => {
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: optionIdx }));
  }, []);

  const reviewQuestions = useMemo(() => {
    if (!reviewingAttempt) return [];
    const map = new Map(ALL_QUESTIONS.map((q) => [q.id, q]));
    return reviewingAttempt.responses
      .map((r) => map.get(r.questionId))
      .filter((q): q is MathQuestion => Boolean(q));
  }, [reviewingAttempt]);

  const isInArena = Boolean(activeSession || reviewingAttempt);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <TopBar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onDownloadMasterPdf={handleDownloadMasterPdf}
        isGeneratingPdf={pdfProgress.active}
      />

      <main className="flex-1 w-full">
        {isInArena ? (
          <TestArenaView
            key={activeSession ? activeSession.key : `review_${reviewingAttempt?.id}`}
            config={activeSession?.config}
            questions={activeSession ? activeSession.questions : reviewQuestions}
            reviewAttempt={reviewingAttempt}
            bookmarkedIds={bookmarkedIds}
            onToggleBookmark={(qId) => void toggleBookmark(qId)}
            onCompleteAttempt={saveTestAttempt}
            onExit={() => {
              setActiveSession(null);
              setReviewingAttempt(null);
            }}
            onOpenWeaknessPlan={() => handleSelectTab('weakness-plan')}
            onRetake={activeSession ? handleRetakeActiveSession : undefined}
          />
        ) : (
          <>
            {activeTab === 'mock-tests' && (
              <MockTestHubSection
                questions={ALL_QUESTIONS}
                attempts={attempts}
                weaknessReport={weaknessReport}
                onStartTest={handleStartTest}
                onReviewAttempt={handleReviewAttempt}
                onDeleteAttempt={(id) => void deleteTestAttempt(id)}
                onOpenWeaknessPlan={() => handleSelectTab('weakness-plan')}
              />
            )}

            {activeTab === 'weakness-plan' && (
              <WeaknessPlanSection
                report={weaknessReport}
                completedPlanTasks={completedPlanTasks}
                onTogglePlanTask={(taskId) => void togglePlanTask(taskId)}
                onStartDrill={(cfg) => handleStartTest(cfg, 0)}
                onDownloadRecoveryPdf={() => void handleDownloadRecoveryPdf()}
                onOpenMockTests={() => handleSelectTab('mock-tests')}
              />
            )}

            {activeTab === 'analytics' && (
              <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-8 sm:py-10">
                <WeightageAnalyticsSection
                  allQuestions={SHIFT_PYQ_QUESTIONS}
                  onSelectChapter={handleSelectChapterFromAnywhere}
                  onDownloadMasterPdf={handleDownloadMasterPdf}
                  isGeneratingPdf={pdfProgress.active}
                />
              </div>
            )}

            {activeTab === 'chapters' && (
              <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-8 sm:py-10">
                <ChapterBankSection
                  allQuestions={ALL_QUESTIONS}
                  selectedChapterId={selectedChapterId}
                  onSelectChapterId={setSelectedChapterId}
                  onDownloadChapterPdf={handleDownloadChapterPdf}
                  isGeneratingPdf={pdfProgress.active}
                  bookmarkedIds={bookmarkedIds}
                  onToggleBookmark={(qId) => void toggleBookmark(qId)}
                  selectedAnswers={selectedAnswers}
                  onSelectAnswer={handleSelectAnswer}
                />
              </div>
            )}

            {activeTab === 'pdf-studio' && (
              <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-8 sm:py-10">
                <PdfStudioSection
                  allQuestions={ALL_QUESTIONS}
                  isGeneratingPdf={pdfProgress.active}
                  onDownloadMasterPdf={handleDownloadMasterPdf}
                  onDownloadChapterPdf={handleDownloadChapterPdf}
                  onDownloadCustomPdf={runPdfExport}
                />
              </div>
            )}
          </>
        )}
      </main>

      <footer className="border-t border-[#E2E8F0] bg-white mt-12">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#64748B]">
          <div>
            <span className="font-semibold text-[#0F172A]">RRB Math Archive</span> · English-Only
            2025–2026 Mock Test &amp; Compendium Platform ({ALL_QUESTIONS.length} Verified Questions
            across ALP, Technician, NTPC, JE &amp; Group D)
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => handleSelectTab('mock-tests')}
              className="hover:text-[#0F172A] transition-colors cursor-pointer"
            >
              Mock Tests
            </button>
            <button
              type="button"
              onClick={() => handleSelectTab('weakness-plan')}
              className="hover:text-[#0F172A] transition-colors cursor-pointer"
            >
              7-Day Plan
            </button>
            <button
              type="button"
              onClick={() => handleSelectTab('analytics')}
              className="hover:text-[#0F172A] transition-colors cursor-pointer"
            >
              Weightage Graphs
            </button>
            <button
              type="button"
              onClick={handleDownloadMasterPdf}
              disabled={pdfProgress.active}
              className="font-semibold text-[#1D4ED8] hover:underline disabled:opacity-50 cursor-pointer"
            >
              Download Master PDF
            </button>
          </div>
        </div>
      </footer>

      <PdfProgressOverlay
        progress={pdfProgress}
        toast={pdfToast}
        errorMessage={pdfError}
        onDismissToast={() => setPdfToast(null)}
        onDismissError={() => setPdfError(null)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthSyncProvider>
        <AppShell />
      </AuthSyncProvider>
    </ErrorBoundary>
  );
}
