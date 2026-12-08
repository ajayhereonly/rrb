import { CHAPTERS, ALL_EXAMS, EXAM_SCHEDULES_2025_2026 } from './chapters';
import { QUESTIONS_PART_1 } from './questionsPart1';
import { QUESTIONS_PART_2 } from './questionsPart2';
import { QUESTIONS_PART_3 } from './questionsPart3';
import { QUESTIONS_PART_4 } from './questionsPart4';
import { QUESTIONS_PRACTICE_MEDIUM } from './questionsPracticeMedium';
import { QUESTIONS_PRACTICE_HARD } from './questionsPracticeHard';
import { MathQuestion } from '../types/exam';

export const SHIFT_PYQ_QUESTIONS: MathQuestion[] = [
  ...QUESTIONS_PART_1,
  ...QUESTIONS_PART_2,
  ...QUESTIONS_PART_3,
  ...QUESTIONS_PART_4,
];

export const SIMILAR_PRACTICE_QUESTIONS: MathQuestion[] = [
  ...QUESTIONS_PRACTICE_MEDIUM,
  ...QUESTIONS_PRACTICE_HARD,
];

export const ALL_QUESTIONS: MathQuestion[] = [
  ...SHIFT_PYQ_QUESTIONS,
  ...SIMILAR_PRACTICE_QUESTIONS,
];

export { CHAPTERS, ALL_EXAMS, EXAM_SCHEDULES_2025_2026 };
