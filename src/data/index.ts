import {
  CHAPTERS as RAW_MATH_CHAPTERS,
  ALL_EXAMS,
  RRB_EXAMS,
  RAJASTHAN_EXAMS,
  EXAM_SCHEDULES_2025_2026,
} from './chapters';
import { REASONING_CHAPTERS } from './reasoningChapters';
import { GS_CHAPTERS } from './gsChapters';
import { RAJASTHAN_CHAPTERS } from './rajasthanChapters';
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
import { RRB_QUESTIONS_2023_2024 } from './rrbQuestions2023_2024';
import { RAJASTHAN_QUESTIONS } from './rajasthanQuestions';
import {
  AppLanguage,
  ChapterMeta,
  ExamName,
  ExamTrack,
  MathQuestion,
  SubjectId,
  SubjectMeta,
  SubjectScope,
} from '../types/exam';

export const RRB_SUBJECTS: SubjectMeta[] = [
  {
    id: 'math',
    examTrack: 'rrb',
    name: 'Mathematics',
    hiName: 'गणित (Mathematics)',
    shortName: 'Math',
    hiShortName: 'गणित',
    description: 'Arithmetic, Commercial Math, Time-Motion, Algebra, Geometry, Mensuration, Trig & DI',
    hiDescription: 'अंकगणित, लाभ-हानि, समय-दूरी, बीजगणित, ज्यामिति, क्षेत्रमिति, त्रिकोणमिति व DI',
    formulaLabel: 'Core Formulas',
    hiFormulaLabel: 'मुख्य सूत्र',
    trickLabel: 'Shortcut Trick',
    hiTrickLabel: 'शॉर्टकट ट्रिक',
    accentHex: '#4338CA',
    accentTextClass: 'text-indigo-700 dark:text-indigo-300',
    accentBgSoftClass: 'bg-indigo-50 dark:bg-indigo-950/40',
  },
  {
    id: 'reasoning',
    examTrack: 'rrb',
    name: 'Reasoning',
    hiName: 'तर्कशक्ति (Reasoning)',
    shortName: 'Reasoning',
    hiShortName: 'तर्कशक्ति',
    description: 'Series, Coding-Decoding, Analogy, Syllogism, Seating, Blood Relations & Critical Logic',
    hiDescription: 'श्रृंखला, कोडिंग-डिकोडिंग, सादृश्यता, न्याय निगमन, बैठक व्यवस्था व रक्त संबंध',
    formulaLabel: 'Core Logic Rules',
    hiFormulaLabel: 'मुख्य तर्क नियम',
    trickLabel: 'Quick-Solve Trick',
    hiTrickLabel: 'त्वरित ट्रिक',
    accentHex: '#7C3AED',
    accentTextClass: 'text-violet-700 dark:text-violet-300',
    accentBgSoftClass: 'bg-violet-50 dark:bg-violet-950/40',
  },
  {
    id: 'gs',
    examTrack: 'rrb',
    name: 'General Studies',
    hiName: 'सामान्य अध्ययन (GS)',
    shortName: 'General Studies',
    hiShortName: 'सामान्य अध्ययन',
    description: 'NCERT Physics/Chem/Bio, Polity, History, Geography, Economy, Railways & 2023–26 CA',
    hiDescription: 'NCERT विज्ञान, राजव्यवस्था, इतिहास, भूगोल, अर्थव्यवस्था, रेलवे GK व करंट अफेयर्स',
    formulaLabel: 'Key Revision Facts',
    hiFormulaLabel: 'मुख्य रिवीजन तथ्य',
    trickLabel: 'Memory Hook',
    hiTrickLabel: 'याद रखने की ट्रिक',
    accentHex: '#059669',
    accentTextClass: 'text-emerald-700 dark:text-emerald-300',
    accentBgSoftClass: 'bg-emerald-50 dark:bg-emerald-950/40',
  },
];

export const RAJASTHAN_SUBJECTS: SubjectMeta[] = [
  {
    id: 'raj-gk',
    examTrack: 'rajasthan',
    name: 'Rajasthan GK & Culture',
    hiName: 'राजस्थान GK एवं संस्कृति',
    shortName: 'Rajasthan GK',
    hiShortName: 'राजस्थान GK',
    description: 'Rajasthan History, Integration, Geography, Rivers, Polity, Schemes, Forts & Folk Culture',
    hiDescription: 'राजस्थान का इतिहास, एकीकरण, भूगोल, नदियाँ, राजव्यवस्था, योजनाएँ, दुर्ग एवं लोक संस्कृति',
    formulaLabel: 'Key Revision Facts',
    hiFormulaLabel: 'मुख्य तथ्य',
    trickLabel: 'Memory Hook',
    hiTrickLabel: 'याद रखने की ट्रिक',
    accentHex: '#B45309',
    accentTextClass: 'text-amber-700 dark:text-amber-300',
    accentBgSoftClass: 'bg-amber-50 dark:bg-amber-950/40',
  },
  {
    id: 'raj-cdp',
    examTrack: 'rajasthan',
    name: 'CDP, Psychology & RTE',
    hiName: 'बाल विकास, मनोविज्ञान व RTE',
    shortName: 'CDP & RTE',
    hiShortName: 'मनोविज्ञान व RTE',
    description: 'REET L2 & 2nd Grade Educational Psychology, Learning Theories, RTE 2009, NEP 2020 & Pedagogy',
    hiDescription: 'रीट लेवल-2 व 2nd ग्रेड शिक्षा मनोविज्ञान, अधिगम सिद्धांत, RTE 2009, NEP 2020 व शिक्षण विधियाँ',
    formulaLabel: 'Core Theories & Sections',
    hiFormulaLabel: 'प्रमुख सिद्धांत व धाराएँ',
    trickLabel: 'Pedagogy Hook',
    hiTrickLabel: 'शिक्षण सूत्र',
    accentHex: '#0284C7',
    accentTextClass: 'text-sky-700 dark:text-sky-300',
    accentBgSoftClass: 'bg-sky-50 dark:bg-sky-950/40',
  },
  {
    id: 'raj-math-sci',
    examTrack: 'rajasthan',
    name: 'Math & Science (L2 / 2nd Gr)',
    hiName: 'गणित एवं विज्ञान (L2 / 2nd Gr)',
    shortName: 'Math & Science',
    hiShortName: 'गणित व विज्ञान',
    description: 'REET Level 2 & RPSC 2nd Grade Mathematics, NCERT Physics, Chemistry & Human Biology',
    hiDescription: 'रीट लेवल-2 व RPSC 2nd ग्रेड गणित, भौतिकी, रसायन विज्ञान एवं जीव विज्ञान',
    formulaLabel: 'Core Formulas & Laws',
    hiFormulaLabel: 'मुख्य सूत्र व नियम',
    trickLabel: 'Shortcut Trick',
    hiTrickLabel: 'शॉर्टकट ट्रिक',
    accentHex: '#4338CA',
    accentTextClass: 'text-indigo-700 dark:text-indigo-300',
    accentBgSoftClass: 'bg-indigo-50 dark:bg-indigo-950/40',
  },
  {
    id: 'raj-cet-lang',
    examTrack: 'rajasthan',
    name: 'CET ICT, Hindi & English',
    hiName: 'CET कंप्यूटर, हिंदी व अंग्रेजी',
    shortName: 'CET ICT & Lang',
    hiShortName: 'CET भाषा व ICT',
    description: 'RSMSSB CET Graduation Reasoning, Computer ICT, Hindi Vyakaran & General English Grammar',
    hiDescription: 'RSMSSB CET स्नातक तर्कशक्ति, कंप्यूटर ICT, सामान्य हिंदी व्याकरण एवं अंग्रेजी ग्रामर',
    formulaLabel: 'Grammar & ICT Rules',
    hiFormulaLabel: 'व्याकरण व ICT नियम',
    trickLabel: 'Quick-Solve Rule',
    hiTrickLabel: 'त्वरित नियम',
    accentHex: '#059669',
    accentTextClass: 'text-emerald-700 dark:text-emerald-300',
    accentBgSoftClass: 'bg-emerald-50 dark:bg-emerald-950/40',
  },
];

export const SUBJECTS: SubjectMeta[] = [...RRB_SUBJECTS, ...RAJASTHAN_SUBJECTS];

export const SUBJECT_MAP: Record<SubjectId, SubjectMeta> = SUBJECTS.reduce(
  (acc, meta) => {
    acc[meta.id] = meta;
    return acc;
  },
  {} as Record<SubjectId, SubjectMeta>
);

// Normalize chapters with explicit examTrack + subject
export const MATH_CHAPTERS: ChapterMeta[] = RAW_MATH_CHAPTERS.map((ch) => ({
  ...ch,
  examTrack: 'rrb',
  subject: 'math',
}));

const NORM_REASONING_CHAPTERS: ChapterMeta[] = REASONING_CHAPTERS.map((ch) => ({
  ...ch,
  examTrack: 'rrb',
  subject: 'reasoning',
}));

const NORM_GS_CHAPTERS: ChapterMeta[] = GS_CHAPTERS.map((ch) => ({
  ...ch,
  examTrack: 'rrb',
  subject: 'gs',
}));

export const RRB_CHAPTERS: ChapterMeta[] = [
  ...MATH_CHAPTERS,
  ...NORM_REASONING_CHAPTERS,
  ...NORM_GS_CHAPTERS,
];

export const ALL_CHAPTERS: ChapterMeta[] = [...RRB_CHAPTERS, ...RAJASTHAN_CHAPTERS];

// Backward-compatible alias
export const CHAPTERS: ChapterMeta[] = ALL_CHAPTERS;

const normalizeQuestions = (
  list: MathQuestion[],
  subject: SubjectId,
  examTrack: ExamTrack
): MathQuestion[] =>
  list.map((q) => ({
    ...q,
    examTrack: q.examTrack ?? examTrack,
    subject: q.subject ?? subject,
    sourceType: q.sourceType ?? 'shift-pyq',
  }));

const rrb2324Math = RRB_QUESTIONS_2023_2024.filter((q) => q.subject === 'math');
const rrb2324Reas = RRB_QUESTIONS_2023_2024.filter((q) => q.subject === 'reasoning');
const rrb2324Gs = RRB_QUESTIONS_2023_2024.filter((q) => q.subject === 'gs');

export const MATH_QUESTIONS: MathQuestion[] = normalizeQuestions(
  [
    ...QUESTIONS_PART_1,
    ...QUESTIONS_PART_2,
    ...QUESTIONS_PART_3,
    ...QUESTIONS_PART_4,
    ...QUESTIONS_PRACTICE_MEDIUM,
    ...QUESTIONS_PRACTICE_HARD,
    ...rrb2324Math,
  ],
  'math',
  'rrb'
);

export const REASONING_QUESTIONS: MathQuestion[] = normalizeQuestions(
  [...REASONING_QUESTIONS_1, ...REASONING_QUESTIONS_2, ...rrb2324Reas],
  'reasoning',
  'rrb'
);

export const GS_QUESTIONS: MathQuestion[] = normalizeQuestions(
  [...GS_QUESTIONS_1, ...GS_QUESTIONS_2, ...rrb2324Gs],
  'gs',
  'rrb'
);

export const RRB_QUESTIONS: MathQuestion[] = [
  ...MATH_QUESTIONS,
  ...REASONING_QUESTIONS,
  ...GS_QUESTIONS,
];

export const NORM_RAJASTHAN_QUESTIONS: MathQuestion[] = RAJASTHAN_QUESTIONS.map((q) => ({
  ...q,
  examTrack: 'rajasthan',
  sourceType: q.sourceType ?? 'shift-pyq',
}));

export const ALL_QUESTIONS: MathQuestion[] = [
  ...RRB_QUESTIONS,
  ...NORM_RAJASTHAN_QUESTIONS,
];

export const SHIFT_PYQ_QUESTIONS: MathQuestion[] = ALL_QUESTIONS.filter(
  (q) => q.sourceType === 'shift-pyq'
);

export const SIMILAR_PRACTICE_QUESTIONS: MathQuestion[] = ALL_QUESTIONS.filter(
  (q) => q.sourceType === 'similar-practice'
);

export function getSubjectsByTrack(track: ExamTrack): SubjectMeta[] {
  return track === 'rrb' ? RRB_SUBJECTS : RAJASTHAN_SUBJECTS;
}

export function getDefaultSubjectForTrack(track: ExamTrack): SubjectId {
  return track === 'rrb' ? 'math' : 'raj-gk';
}

export function getExamsByTrack(track: ExamTrack): ExamName[] {
  return track === 'rrb' ? RRB_EXAMS : RAJASTHAN_EXAMS;
}

export function getChaptersByTrack(track: ExamTrack): ChapterMeta[] {
  return track === 'rrb' ? RRB_CHAPTERS : RAJASTHAN_CHAPTERS;
}

export function getQuestionsByTrack(track: ExamTrack): MathQuestion[] {
  return track === 'rrb' ? RRB_QUESTIONS : NORM_RAJASTHAN_QUESTIONS;
}

export function getChaptersBySubject(scope: SubjectScope, track?: ExamTrack): ChapterMeta[] {
  if (scope === 'all') {
    return track ? getChaptersByTrack(track) : ALL_CHAPTERS;
  }
  return ALL_CHAPTERS.filter((ch) => (ch.subject ?? 'math') === scope);
}

export function getQuestionsBySubject(scope: SubjectScope, track?: ExamTrack): MathQuestion[] {
  if (scope === 'all') {
    return track ? getQuestionsByTrack(track) : ALL_QUESTIONS;
  }
  return ALL_QUESTIONS.filter((q) => (q.subject ?? 'math') === scope);
}

export function getSubjectLabel(
  scope: SubjectScope | 'combined',
  lang: AppLanguage = 'en',
  track: ExamTrack = 'rrb'
): string {
  if (scope === 'all') {
    if (track === 'rajasthan') {
      return lang === 'hi'
        ? 'सभी राजस्थान विषय (REET L2 + 2nd ग्रेड + CET)'
        : 'All Rajasthan Subjects (REET L2 + 2nd Grade + CET)';
    }
    return lang === 'hi'
      ? 'सभी 3 RRB विषय (गणित + तर्कशक्ति + GS)'
      : 'All 3 RRB Subjects (Math + Reasoning + GS)';
  }
  if (scope === 'combined') {
    if (track === 'rajasthan') {
      return lang === 'hi'
        ? 'संयुक्त राजस्थान महा-मॉक'
        : 'Combined Rajasthan Grand Mock';
    }
    return lang === 'hi'
      ? 'संयुक्त 3-विषय RRB CBT'
      : 'Combined 3-Subject RRB CBT';
  }
  const meta = SUBJECT_MAP[scope];
  return lang === 'hi' ? meta.hiName : meta.name;
}

export {
  NORM_REASONING_CHAPTERS as REASONING_CHAPTERS,
  NORM_GS_CHAPTERS as GS_CHAPTERS,
  RAJASTHAN_CHAPTERS,
  NORM_RAJASTHAN_QUESTIONS as RAJASTHAN_QUESTIONS,
  RRB_EXAMS,
  RAJASTHAN_EXAMS,
  ALL_EXAMS,
  EXAM_SCHEDULES_2025_2026,
};
