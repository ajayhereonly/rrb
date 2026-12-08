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
  | 'Statistics & DI';

export type PriorityTier = 'Very High' | 'High' | 'Medium';

export type DifficultyLevel = 'Easy' | 'Moderate' | 'Challenging';

export type TestDifficultyTier = 'Easy' | 'Medium' | 'Hard' | 'Mixed';

export type TestMode = 'exam' | 'practice';

export type QuestionSourceType = 'shift-pyq' | 'similar-practice';

export interface ChapterMeta {
  id: string;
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
  shiftsConducted: string;
  primaryFocus: string;
}

export interface MathQuestion {
  id: string;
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
  chapterId: string;
  subTopic: string;
  difficulty: DifficultyLevel;
  selectedIndex: number; // -1 for skipped, 0..3 for chosen option
  correctIndex: 0 | 1 | 2 | 3;
  timeSpentSec: number;
}

export interface TestAttemptRecord {
  id: string;
  uid: string;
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
  title: string;
  subtitle: string;
  difficultyTier: TestDifficultyTier;
  mode: TestMode;
  chapterScope: string;
  chapterIds: string[]; // empty = all chapters
  questionIds?: string[]; // optional explicit question list
  questionCount: number;
  timeLimitSec: number; // used in exam mode
}

export type MasteryStatus =
  | 'Critical Weakness'
  | 'Needs Speed & Accuracy'
  | 'Developing'
  | 'Strong'
  | 'Unattempted';

export interface ChapterDiagnostic {
  chapterId: string;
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
