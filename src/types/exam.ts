export type SubjectId = 'math' | 'reasoning' | 'gs';

export type SubjectScope = SubjectId | 'all';

export type TestSubjectScope = SubjectId | 'combined';

export type ExamName =
  | 'RRB NTPC'
  | 'RRB ALP'
  | 'RRB Technician'
  | 'RRB JE'
  | 'RRB Group D';

export type ExamStage = 'CBT-1' | 'CBT-2' | 'CBT';

export type ExamYear = 2025 | 2026;

export type ExamShift = 'Shift 1' | 'Shift 2' | 'Shift 3';

export type MathCategory =
  | 'Number System & Arithmetic Core'
  | 'Commercial Arithmetic'
  | 'Time & Motion'
  | 'Advanced Mathematics'
  | 'Statistics & DI'
  // Reasoning categories
  | 'Verbal & Pattern Logic'
  | 'Analytical & Deductive Logic'
  | 'Arrangement & Spatial Logic'
  | 'Mathematical & Data Logic'
  // General Studies categories
  | 'General Science (NCERT)'
  | 'Indian Polity, History & Geography'
  | 'Economy, Static & Railway GK'
  | 'Current Affairs & Tech (2025–2026)';

export type PriorityTier = 'Very High' | 'High' | 'Medium';

export type DifficultyLevel = 'Easy' | 'Moderate' | 'Challenging';

export type TestDifficultyTier = 'Easy' | 'Medium' | 'Hard' | 'Mixed';

export type TestMode = 'exam' | 'practice';

export type QuestionSourceType = 'shift-pyq' | 'similar-practice';

export interface SubjectMeta {
  id: SubjectId;
  name: string;
  shortName: string;
  description: string;
  formulaLabel: string; // e.g., 'Core Formulas' | 'Core Logic Rules' | 'Key Revision Facts'
  trickLabel: string; // e.g., 'Shortcut Trick' | 'Quick-Solve Trick' | 'Memory Hook'
  accentHex: string;
  accentTextClass: string;
  accentBgSoftClass: string;
}

export interface ChapterMeta {
  id: string;
  subject?: SubjectId; // defaults to 'math' for existing math chapters
  order: number;
  name: string;
  shortName: string;
  category: MathCategory;
  priorityTier: PriorityTier;
  avgPerShift: string;
  summary: string;
  coreFormulas: {
    label: string;
    expression: string;
  }[];
}

export interface ExamScheduleEntry {
  id: string;
  exam: ExamName;
  cycle: string;
  stage: ExamStage;
  dateRange: string;
  yearLabel: '2025' | '2026' | '2025–2026';
  mathQuestionsPerPaper: number;
  reasoningQuestionsPerPaper?: number;
  gsQuestionsPerPaper?: number;
  shiftsConducted: string;
  primaryFocus: string;
}

export interface MathQuestion {
  id: string;
  subject?: SubjectId; // defaults to 'math' when omitted in legacy math banks
  chapterId: string;
  subTopic: string;
  exam: ExamName;
  stage: ExamStage;
  examDate: string;
  year: ExamYear;
  shift: ExamShift;
  difficulty: DifficultyLevel;
  sourceType?: QuestionSourceType;
  questionText: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  stepByStep: string[];
  shortcutTrick: string;
  formula: string;
}

export type PdfOutputMode = 'full-solved' | 'practice-workbook';

export interface PdfExportConfig {
  title: string;
  subtitle: string;
  filename: string;
  subjectScope?: SubjectScope;
  selectedExams: ExamName[];
  selectedYears: ExamYear[];
  selectedChapterIds: string[];
  includeCover: boolean;
  includeAnalyticsGraphs: boolean;
  includeFormulaSheets: boolean;
  outputMode: PdfOutputMode;
}

export interface PdfProgressState {
  active: boolean;
  stage: string;
  percent: number;
  detail: string;
}

// --- Interactive Mock Tests, Attempts & Weakness Diagnostics ---

export interface QuestionResponseRecord {
  questionId: string;
  subject: SubjectId;
  chapterId: string;
  subTopic: string;
  difficulty: DifficultyLevel;
  selectedIndex: number; // -1 for skipped, 0..3 for chosen option
  correctIndex: 0 | 1 | 2 | 3;
  timeSpentSec: number;
}

export interface TestAttemptRecord {
  id: string;
  subjectScope: TestSubjectScope;
  title: string;
  difficultyTier: TestDifficultyTier;
  mode: TestMode;
  chapterScope: string;
  durationSec: number;
  totalQuestions: number;
  attempted: number;
  correct: number;
  wrong: number;
  skipped: number;
  netScore: number;
  maxScore: number;
  accuracyPct: number;
  avgTimePerQSec: number;
  responses: QuestionResponseRecord[];
  createdAtMs: number;
}

export interface TestLaunchConfig {
  id: string;
  subjectScope: TestSubjectScope;
  title: string;
  subtitle: string;
  difficultyTier: TestDifficultyTier;
  mode: TestMode;
  chapterScope: string;
  chapterIds: string[]; // empty = all chapters in subjectScope
  questionIds?: string[]; // optional explicit question list
  questionCount: number;
  timeLimitSec: number; // used in exam mode
  sectionCounts?: { math: number; reasoning: number; gs: number }; // for combined 3-subject CBT mocks
}

export type MasteryStatus =
  | 'Critical Weakness'
  | 'Needs Speed & Accuracy'
  | 'Developing'
  | 'Strong'
  | 'Unattempted';

export interface ChapterDiagnostic {
  chapterId: string;
  subject: SubjectId;
  chapterOrder: number;
  chapterName: string;
  shortName: string;
  category: MathCategory;
  priorityTier: PriorityTier;
  seen: number;
  attempted: number;
  correct: number;
  wrong: number;
  skipped: number;
  accuracyPct: number;
  avgTimeSec: number;
  negativeMarksLost: number;
  weaknessScore: number; // 0 (strong) to 100 (critical weakness)
  status: MasteryStatus;
  weakSubTopics: {
    subTopic: string;
    seen: number;
    wrong: number;
    skipped: number;
    accuracyPct: number;
  }[];
  missedQuestionIds: string[];
}

export interface DifficultyTierStat {
  tier: 'Easy' | 'Medium' | 'Hard';
  sourceDifficulty: DifficultyLevel;
  seen: number;
  attempted: number;
  correct: number;
  wrong: number;
  skipped: number;
  accuracyPct: number;
  avgTimeSec: number;
}

export interface StudyPlanTask {
  id: string;
  label: string;
  detail: string;
  durationMin: number;
  type: 'formula' | 'drill' | 'review' | 'timed-test';
}

export interface StudyDayPlan {
  dayNumber: number;
  dayLabel: string;
  title: string;
  objective: string;
  focusChapterIds: string[];
  focusChapterNames: string[];
  focusSubTopics: string[];
  targetDifficulty: TestDifficultyTier;
  recommendedMode: TestMode;
  tasks: StudyPlanTask[];
  drillConfig: TestLaunchConfig;
}

export interface WeaknessDiagnosticReport {
  subject: SubjectId;
  totalTestsTaken: number;
  totalQuestionsSolved: number;
  overallAccuracyPct: number;
  overallAvgTimeSec: number;
  totalNegativeMarksLost: number;
  readinessScore: number; // 0 to 100
  readinessLabel: string;
  chapterDiagnostics: ChapterDiagnostic[];
  topWeakChapters: ChapterDiagnostic[];
  topStrongChapters: ChapterDiagnostic[];
  topWeakSubTopics: {
    subTopic: string;
    chapterId: string;
    chapterName: string;
    seen: number;
    wrongOrSkipped: number;
    accuracyPct: number;
    avgTimeSec: number;
  }[];
  difficultyBreakdown: DifficultyTierStat[];
  scoreProgression: {
    index: number;
    label: string;
    dateLabel: string;
    accuracyPct: number;
    netScorePct: number;
    difficultyTier: TestDifficultyTier;
  }[];
  allMissedQuestionIds: string[];
  sevenDayPlan: StudyDayPlan[];
}
