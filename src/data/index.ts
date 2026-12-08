import { CHAPTERS as RAW_MATH_CHAPTERS, ALL_EXAMS, EXAM_SCHEDULES_2025_2026 } from './chapters';
import { REASONING_CHAPTERS } from './reasoningChapters';
import { GS_CHAPTERS } from './gsChapters';
import { QUESTIONS_PART_1 } from './questionsPart1';
import { QUESTIONS_PART_2 } from './questionsPart2';
import { QUESTIONS_PART_3 } from './questionsPart3';
import { QUESTIONS_PART_4 } from './questionsPart4';
import { QUESTIONS_PRACTICE_MEDIUM } from './questionsPracticeMedium';
import { QUESTIONS_PRACTICE_HARD } from './questionsPracticeHard';
import { REASONING_QUESTIONS_1 } from './reasoningQuestions1';
import { REASONING_QUESTIONS_2 } from './reasoningQuestions2';
import { GS_QUESTIONS_1 } from './gsQuestions1';
import { GS_QUESTIONS_2 } from './gsQuestions2';
import { ChapterMeta, MathQuestion, SubjectId, SubjectMeta, SubjectScope } from '../types/exam';

export const SUBJECTS: SubjectMeta[] = [
  {
    id: 'math',
    name: 'Mathematics',
    shortName: 'Math',
    description: 'Arithmetic, Commercial Math, Time-Motion, Algebra, Geometry, Mensuration, Trig & DI',
    formulaLabel: 'Core Formulas',
    trickLabel: 'Shortcut Trick',
    accentHex: '#1D4ED8',
    accentTextClass: 'text-[#1D4ED8]',
    accentBgSoftClass: 'bg-[#EFF6FF]',
  },
  {
    id: 'reasoning',
    name: 'Reasoning',
    shortName: 'Reasoning',
    description: 'Series, Coding-Decoding, Analogy, Syllogism, Seating, Blood Relations & Critical Logic',
    formulaLabel: 'Core Logic Rules',
    trickLabel: 'Quick-Solve Trick',
    accentHex: '#7C3AED',
    accentTextClass: 'text-[#7C3AED]',
    accentBgSoftClass: 'bg-[#F5F3FF]',
  },
  {
    id: 'gs',
    name: 'General Studies',
    shortName: 'General Studies',
    description: 'NCERT Physics/Chem/Bio, Polity, History, Geography, Economy, Railways & 2025–26 CA',
    formulaLabel: 'Key Revision Facts',
    trickLabel: 'Memory Hook',
    accentHex: '#0F766E',
    accentTextClass: 'text-[#0F766E]',
    accentBgSoftClass: 'bg-[#F0FDFA]',
  },
];

export const SUBJECT_MAP: Record<SubjectId, SubjectMeta> = {
  math: SUBJECTS[0],
  reasoning: SUBJECTS[1],
  gs: SUBJECTS[2],
};

// Normalize all chapters with explicit `subject`
export const MATH_CHAPTERS: ChapterMeta[] = RAW_MATH_CHAPTERS.map((ch) => ({
  ...ch,
  subject: 'math',
}));

export const ALL_CHAPTERS: ChapterMeta[] = [
  ...MATH_CHAPTERS,
  ...REASONING_CHAPTERS,
  ...GS_CHAPTERS,
];

// Backward-compatible alias (all 42 chapters when resolving by ID, or use getChaptersBySubject)
export const CHAPTERS: ChapterMeta[] = ALL_CHAPTERS;

const normalizeQuestions = (list: MathQuestion[], subject: SubjectId): MathQuestion[] =>
  list.map((q) => ({
    ...q,
    subject: q.subject ?? subject,
    sourceType: q.sourceType ?? 'shift-pyq',
  }));

export const MATH_QUESTIONS: MathQuestion[] = normalizeQuestions(
  [
    ...QUESTIONS_PART_1,
    ...QUESTIONS_PART_2,
    ...QUESTIONS_PART_3,
    ...QUESTIONS_PART_4,
    ...QUESTIONS_PRACTICE_MEDIUM,
    ...QUESTIONS_PRACTICE_HARD,
  ],
  'math'
);

export const REASONING_QUESTIONS: MathQuestion[] = normalizeQuestions(
  [...REASONING_QUESTIONS_1, ...REASONING_QUESTIONS_2],
  'reasoning'
);

export const GS_QUESTIONS: MathQuestion[] = normalizeQuestions(
  [...GS_QUESTIONS_1, ...GS_QUESTIONS_2],
  'gs'
);

export const ALL_QUESTIONS: MathQuestion[] = [
  ...MATH_QUESTIONS,
  ...REASONING_QUESTIONS,
  ...GS_QUESTIONS,
];

export const SHIFT_PYQ_QUESTIONS: MathQuestion[] = ALL_QUESTIONS.filter(
  (q) => q.sourceType === 'shift-pyq'
);

export const SIMILAR_PRACTICE_QUESTIONS: MathQuestion[] = ALL_QUESTIONS.filter(
  (q) => q.sourceType === 'similar-practice'
);

export function getChaptersBySubject(scope: SubjectScope): ChapterMeta[] {
  if (scope === 'all') return ALL_CHAPTERS;
  if (scope === 'math') return MATH_CHAPTERS;
  if (scope === 'reasoning') return REASONING_CHAPTERS;
  return GS_CHAPTERS;
}

export function getQuestionsBySubject(scope: SubjectScope): MathQuestion[] {
  if (scope === 'all') return ALL_QUESTIONS;
  if (scope === 'math') return MATH_QUESTIONS;
  if (scope === 'reasoning') return REASONING_QUESTIONS;
  return GS_QUESTIONS;
}

export function getSubjectLabel(scope: SubjectScope | 'combined'): string {
  if (scope === 'all') return 'All 3 Subjects (Math + Reasoning + GS)';
  if (scope === 'combined') return 'Combined 3-Subject CBT';
  return SUBJECT_MAP[scope].name;
}

export {
  REASONING_CHAPTERS,
  GS_CHAPTERS,
  ALL_EXAMS,
  EXAM_SCHEDULES_2025_2026,
};
