import React, { useMemo, useState } from 'react';
import {
  ALL_CHAPTERS,
  ALL_QUESTIONS,
  GS_QUESTIONS,
  MATH_QUESTIONS,
  REASONING_QUESTIONS,
} from './data';
import {
  ChapterMeta,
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
import { TopBar, ActiveTab } from './components/TopBar';
import { MockTestHubSection } from './components/MockTestHubSection';
import { TestArenaView } from './components/TestArenaView';
import { WeaknessPlanSection } from './components/WeaknessPlanSection';
import { WeightageAnalyticsSection } from './components/WeightageAnalyticsSection';
import { ChapterBankSection } from './components/ChapterBankSection';
import { PdfStudioSection } from './components/PdfStudioSection';
import { PdfProgressOverlay, PdfToastMessage } from './components/PdfProgressOverlay';
import { selectQuestionsForTest } from './utils/testBuilder';
import { computeWeaknessReport } from './utils/weaknessEngine';
import {
  buildAllInOneMasterPdfConfig,
  buildSingleChapterPdfConfig,
  buildSubjectMasterPdfConfig,
  generateCompendiumPdf,
  generateWeakAreaRecoveryPdf,
} from './utils/pdfGenerator';

interface ActiveTestSession {
  runKey: number;
  config: TestLaunchConfig;
  questions: MathQuestion[];
  offsetSeed: number;
}

const AppWorkspace: React.FC = () => {
  const {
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
  } = useStudyStore();

  const [activeTab, setActiveTab] = useState<ActiveTab>('tests');
  const [activeSubject, setActiveSubject] = useState<SubjectId>('math');
  const [testScope, setTestScope] = useState<TestSubjectScope>('math');
  const [analyticsScope, setAnalyticsScope] = useState<SubjectScope>('all');
  const [selectedChapterId, setSelectedChapterId] = useState<string>(ALL_CHAPTERS[0].id);
  const [activeTest, setActiveTest] = useState<ActiveTestSession | null>(null);

  const [pdfProgress, setPdfProgress] = useState<PdfProgressState>({
    active: false,
    stage: '',
    percent: 0,
    detail: '',
  });
  const [pdfToast, setPdfToast] = useState<PdfToastMessage | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);

  // Per-subject Weakness Diagnostics & 7-Day Plans (all 3 subjects updated live from attempts)
  const allSubjectReports: Record<SubjectId, WeaknessDiagnosticReport> = useMemo(
    () => ({
      math: computeWeaknessReport(attempts, ALL_QUESTIONS, 'math'),
      reasoning: computeWeaknessReport(attempts, ALL_QUESTIONS, 'reasoning'),
      gs: computeWeaknessReport(attempts, ALL_QUESTIONS, 'gs'),
    }),
    [attempts]
  );

  const runPdfExport = async (config: PdfExportConfig) => {
    if (pdfProgress.active) return;
    setPdfError(null);
    setPdfToast(null);
    try {
      const result = await generateCompendiumPdf(ALL_QUESTIONS, config, (state) => {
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

  const handleDownloadAllInOnePdf = () => runPdfExport(buildAllInOneMasterPdfConfig());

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
        ALL_QUESTIONS,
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
    const selectedQs = selectQuestionsForTest(ALL_QUESTIONS, config, offsetSeed);
    setActiveTest({
      runKey: Date.now(),
      config,
      questions: selectedQs,
      offsetSeed,
    });
    setActiveTab('tests');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRetakeActiveTest = () => {
    if (!activeTest) return;
    const nextSeed = activeTest.offsetSeed + 1;
    const selectedQs = selectQuestionsForTest(ALL_QUESTIONS, activeTest.config, nextSeed);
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
    if (found?.subject) {
      setActiveSubject(found.subject);
    }
    setSelectedChapterId(chapterId);
    setActiveTest(null);
    setActiveTab('chapters');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenWeaknessPlan = (subject?: SubjectId) => {
    if (subject) setActiveSubject(subject);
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
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <TopBar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onDownloadMasterPdf={handleDownloadAllInOnePdf}
        isGeneratingPdf={pdfProgress.active}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9">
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
            {activeTab === 'tests' && (
              <MockTestHubSection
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
              />
            )}

            {activeTab === 'weakness' && (
              <WeaknessPlanSection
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
                analyticsScope={analyticsScope}
                onChangeAnalyticsScope={setAnalyticsScope}
                onSelectChapter={handleSelectChapterFromAnywhere}
                onExportScopePdf={handleDownloadScopePdf}
                isGeneratingPdf={pdfProgress.active}
              />
            )}

            {activeTab === 'chapters' && (
              <ChapterBankSection
                activeSubject={activeSubject}
                onChangeSubject={setActiveSubject}
                selectedChapterId={selectedChapterId}
                onSelectChapterId={setSelectedChapterId}
                bookmarkedIds={bookmarkedIds}
                onToggleBookmark={toggleBookmark}
                selectedAnswers={selectedAnswers}
                onSelectAnswer={selectPracticeAnswer}
                onDownloadChapterPdf={handleDownloadChapterPdf}
                isGeneratingPdf={pdfProgress.active}
              />
            )}

            {activeTab === 'pdf' && (
              <PdfStudioSection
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

      <footer className="border-t border-[#E2E8F0] bg-white py-5 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#64748B]">
          <span>
            RRB 2025–2026 Exam Archive · Mathematics ({MATH_QUESTIONS.length}) · Reasoning (
            {REASONING_QUESTIONS.length}) · General Studies ({GS_QUESTIONS.length})
          </span>
          <span>
            All 42 Chapters · {ALL_QUESTIONS.length} Verified English Questions · Saved Locally
          </span>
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
};

export function App() {
  return (
    <StudyStoreProvider>
      <AppWorkspace />
    </StudyStoreProvider>
  );
}

export default App;
