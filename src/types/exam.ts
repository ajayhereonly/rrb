export type ExamTrack = 'rrb' | 'rajasthan';

export type RrbSubjectId = 'math' | 'reasoning' | 'gs';
export type RajasthanSubjectId = 'raj-gk' | 'raj-cdp' | 'raj-math-sci' | 'raj-cet-lang';
export type SubjectId = RrbSubjectId | RajasthanSubjectId;

export type SubjectScope = SubjectId | 'all';

export type TestSubjectScope = SubjectId | 'combined';

export type ExamName =
  | 'RRB NTPC'
  | 'RRB ALP'
  | 'RRB Technician'
  | 'RRB JE'
  | 'RRB Group D'
  | 'REET Level 2'
  | 'RPSC 2nd Grade'
  | 'RSMSSB CET Grad';

export type ExamStage = 'CBT-1' | 'CBT-2' | 'CBT' | 'Paper-1' | 'Paper-2' | 'Mains';

export type ExamYear = 2023 | 2024 | 2025 | 2026;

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
  | 'Current Affairs & Tech (2025–2026)'
  // Rajasthan Track categories
  | 'Rajasthan History, Culture & Geography'
  | 'Rajasthan Polity, Schemes & Economy'
  | 'Child Development, Psychology & RTE'
  | 'REET & 2nd Grade Mathematics'
  | 'REET & 2nd Grade Science'
  | 'CET Reasoning, ICT & Bilingual Skills';

export type PriorityTier = 'Very High' | 'High' | 'Medium';

export type DifficultyLevel = 'Easy' | 'Moderate' | 'Challenging';

export type TestDifficultyTier = 'Easy' | 'Medium' | 'Hard' | 'Mixed';

export type TestMode = 'exam' | 'practice';

export type QuestionSourceType = 'shift-pyq' | 'similar-practice' | 'ai-generated';

export type AppLanguage = 'en' | 'hi';

export type ThemePresetId =
  | 'royal-indigo'
  | 'deep-slate-dark'
  | 'navy-saffron'
  | 'teal-editorial'
  | 'custom';

export type FontPairingId =
  | 'outfit-jakarta'
  | 'manrope-public'
  | 'fraunces-serif'
  | 'bricolage-manrope';

export interface UserPreferences {
  themeId: ThemePresetId;
  customPrimary: string;
  customAccent: string;
  fontPairing: FontPairingId;
  language: AppLanguage;
  mobileMode: boolean;
  targetExamId: string;
  targetExamDate: string; // YYYY-MM-DD
  dailyGoalMinutes: number;
  dailyGoalQuestions: number;
  gmailAutoPrompt: boolean;
}

export interface DailyStudyLog {
  dateKey: string; // YYYY-MM-DD
  uid: string;
  completedRoutineIds: string[];
  studyMinutes: number;
  questionsSolved: number;
  correctAnswers: number;
  chaptersStudied: string[];
  conceptsMastered: string[];
  emailSent: boolean;
}

export interface SubjectMeta {
  id: SubjectId;
  examTrack: ExamTrack;
  name: string;
  hiName: string;
  shortName: string;
  hiShortName: string;
  description: string;
  hiDescription: string;
  formulaLabel: string;
  hiFormulaLabel: string;
  trickLabel: string;
  hiTrickLabel: string;
  accentHex: string;
  accentTextClass: string;
  accentBgSoftClass: string;
}

export interface ChapterMeta {
  id: string;
  examTrack?: ExamTrack; // defaults to 'rrb'
  subject?: SubjectId; // defaults to 'math'
  order: number;
  name: string;
  hiName?: string;
  shortName: string;
  category: MathCategory;
  priorityTier: PriorityTier;
  avgPerShift: string;
  summary: string;
  hiSummary?: string;
  coreFormulas: {
    label: string;
    expression: string;
  }[];
}

export interface ExamScheduleEntry {
  id: string;
  examTrack?: ExamTrack;
  exam: ExamName;
  cycle: string;
  stage: ExamStage;
  dateRange: string;
  yearLabel: '2023–2024' | '2025' | '2026' | '2025–2026' | '2023–2026';
  mathQuestionsPerPaper: number;
  reasoningQuestionsPerPaper?: number;
  gsQuestionsPerPaper?: number;
  shiftsConducted: string;
  primaryFocus: string;
}

export interface MathQuestion {
  id: string;
  examTrack?: ExamTrack; // defaults to 'rrb'
  subject?: SubjectId; // defaults to 'math'
  chapterId: string;
  subTopic: string;
  exam: ExamName;
  stage: ExamStage;
  examDate: string;
  year: ExamYear;
  shift: ExamShift;
  difficulty: DifficultyLevel;
  sourceType?: QuestionSourceType;
  monthKey?: string; // e.g. '2026-12' for Monthly Current Affairs
  questionText: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  stepByStep: string[];
  shortcutTrick: string;
  formula: string;
  // Optional bilingual Hindi fields (native or cached AI translation)
  hiQuestionText?: string;
  hiOptions?: [string, string, string, string];
  hiStepByStep?: string[];
  hiShortcutTrick?: string;
}

export interface MonthlyCurrentAffairItem {
  id: string;
  monthKey: string; // '2026-01' .. '2026-12'
  monthLabel: string;
  hiMonthLabel: string;
  category:
    | 'National'
    | 'Rajasthan'
    | 'Railways & Infrastructure'
    | 'Science & Defence'
    | 'Economy & Budget'
    | 'Sports & Awards';
  examRelevance: ('RRB' | 'REET' | '2nd Grade' | 'CET Grad')[];
  headline: string;
  hiHeadline: string;
  keyFact: string;
  hiKeyFact: string;
  mcq: MathQuestion;
}

export type PdfOutputMode = 'full-solved' | 'practice-workbook';

export interface PdfExportConfig {
  title: string;
  subtitle: string;
  filename: string;
  examTrack?: ExamTrack;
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
  uid?: string;
  examTrack?: ExamTrack;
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
  examTrack?: ExamTrack;
  subjectScope: TestSubjectScope;
  title: string;
  subtitle: string;
  difficultyTier: TestDifficultyTier;
  mode: TestMode;
  chapterScope: string;
  chapterIds: string[];
  questionIds?: string[];
  customQuestions?: MathQuestion[]; // optional explicit AI or CA question set
  questionCount: number;
  timeLimitSec: number;
  sectionCounts?: Partial<Record<SubjectId, number>>;
  adaptiveMasteryLoop?: boolean; // wrong -> view solution -> next similar question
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
  weaknessScore: number;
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
  readinessScore: number;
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
