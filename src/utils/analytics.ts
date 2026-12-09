import {
  ALL_CHAPTERS,
  getChaptersBySubject,
  getChaptersByTrack,
  getExamsByTrack,
} from '../data';
import {
  ChapterMeta,
  ExamName,
  ExamTrack,
  MathCategory,
  MathQuestion,
  PriorityTier,
  SubjectId,
  SubjectScope,
} from '../types/exam';

export interface ChapterWeightageItem {
  chapterId: string;
  subject: SubjectId;
  order: number;
  name: string;
  shortName: string;
  category: MathCategory;
  priorityTier: PriorityTier;
  avgPerShift: string;
  count: number;
  percentage: number;
  count2023_2024: number;
  count2025: number;
  count2026: number;
}

export interface SubTopicHotspot {
  subTopic: string;
  chapterId: string;
  subject: SubjectId;
  chapterShortName: string;
  count: number;
  percentage: number;
  exams: ExamName[];
}

export interface ExamBreakdownItem {
  exam: ExamName;
  shortExam: string;
  total: number;
  year2023_2024: number;
  year2025: number;
  year2026: number;
  mathCount: number;
  reasoningCount: number;
  gsCount: number;
  numberSystemCore: number;
  commercialArithmetic: number;
  timeMotion: number;
  advancedMath: number;
  statisticsDi: number;
}

export interface CategorySummaryItem {
  category: MathCategory;
  shortLabel: string;
  count: number;
  percentage: number;
}

export interface AnalyticsBundle {
  subjectScope: SubjectScope;
  totalQuestions: number;
  total2023_2024: number;
  total2025: number;
  total2026: number;
  uniqueShiftCount: number;
  chaptersByRank: ChapterWeightageItem[];
  chaptersByOrder: ChapterWeightageItem[];
  topSubTopics: SubTopicHotspot[];
  examBreakdown: ExamBreakdownItem[];
  categorySummary: CategorySummaryItem[];
}

const CATEGORY_SHORT_LABELS: Record<MathCategory, string> = {
  'Number System & Arithmetic Core': 'Number System & Core',
  'Commercial Arithmetic': 'Commercial Arithmetic',
  'Time & Motion': 'Time & Motion',
  'Advanced Mathematics': 'Advanced Math',
  'Statistics & DI': 'Statistics & DI',
  'Verbal & Pattern Logic': 'Verbal & Pattern Logic',
  'Analytical & Deductive Logic': 'Analytical & Deductive',
  'Arrangement & Spatial Logic': 'Arrangement & Spatial',
  'Mathematical & Data Logic': 'Math & Data Logic',
  'General Science (NCERT)': 'General Science (NCERT)',
  'Indian Polity, History & Geography': 'Polity, History & Geo',
  'Economy, Static & Railway GK': 'Economy, Static & Rail GK',
  'Current Affairs & Tech (2025–2026)': 'Current Affairs & Tech',
  'Rajasthan History, Culture & Geography': 'Raj. History, Culture & Geo',
  'Rajasthan Polity, Schemes & Economy': 'Raj. Polity & Schemes',
  'Child Development, Psychology & RTE': 'CDP, Psychology & RTE',
  'REET & 2nd Grade Mathematics': 'REET / 2nd Gr. Math',
  'REET & 2nd Grade Science': 'REET / 2nd Gr. Science',
  'CET Reasoning, ICT & Bilingual Skills': 'CET Reasoning, ICT & Lang',
};

const EXAM_SHORT_LABELS: Record<ExamName, string> = {
  'RRB NTPC': 'NTPC',
  'RRB ALP': 'ALP',
  'RRB Technician': 'Technician',
  'RRB JE': 'JE',
  'RRB Group D': 'Group D',
  'REET Level 2': 'REET L2',
  'RPSC 2nd Grade': '2nd Grade',
  'RSMSSB CET Grad': 'CET Grad',
};

export function computeAnalytics(
  questions: MathQuestion[],
  scope: SubjectScope = 'all',
  track?: ExamTrack
): AnalyticsBundle {
  const inferredTrack: ExamTrack =
    track ??
    (scope === 'raj-gk' || scope === 'raj-cdp' || scope === 'raj-math-sci' || scope === 'raj-cet-lang'
      ? 'rajasthan'
      : 'rrb');

  const scopedChapters: ChapterMeta[] =
    scope === 'all'
      ? track
        ? getChaptersByTrack(track)
        : ALL_CHAPTERS
      : getChaptersBySubject(scope, inferredTrack);

  const chapterMetaById = new Map<string, ChapterMeta>();
  const chapterMap = new Map<
    string,
    { total: number; y2324: number; y2025: number; y2026: number }
  >();

  scopedChapters.forEach((ch) => {
    chapterMetaById.set(ch.id, ch);
    chapterMap.set(ch.id, { total: 0, y2324: 0, y2025: 0, y2026: 0 });
  });

  const scopedQuestions =
    scope === 'all'
      ? track
        ? questions.filter((q) => (q.examTrack ?? 'rrb') === track)
        : questions
      : questions.filter(
          (q) => (q.subject ?? 'math') === scope || chapterMetaById.has(q.chapterId)
        );

  const totalQuestions = scopedQuestions.length;
  const total2023_2024 = scopedQuestions.filter((q) => q.year === 2023 || q.year === 2024).length;
  const total2025 = scopedQuestions.filter((q) => q.year === 2025).length;
  const total2026 = scopedQuestions.filter((q) => q.year === 2026).length;

  const shiftSet = new Set<string>();
  const subTopicMap = new Map<
    string,
    { subTopic: string; chapterId: string; subject: SubjectId; count: number; exams: Set<ExamName> }
  >();

  for (const q of scopedQuestions) {
    shiftSet.add(`${q.exam}|${q.stage}|${q.examDate}|${q.shift}`);

    const chStat = chapterMap.get(q.chapterId);
    if (chStat) {
      chStat.total += 1;
      if (q.year === 2023 || q.year === 2024) chStat.y2324 += 1;
      if (q.year === 2025) chStat.y2025 += 1;
      if (q.year === 2026) chStat.y2026 += 1;
    }

    const stKey = `${q.chapterId}::${q.subTopic}`;
    const existing = subTopicMap.get(stKey);
    if (existing) {
      existing.count += 1;
      existing.exams.add(q.exam);
    } else {
      subTopicMap.set(stKey, {
        subTopic: q.subTopic,
        chapterId: q.chapterId,
        subject: q.subject ?? 'math',
        count: 1,
        exams: new Set([q.exam]),
      });
    }
  }

  const chaptersByOrder: ChapterWeightageItem[] = scopedChapters.map((ch) => {
    const stat = chapterMap.get(ch.id) || { total: 0, y2324: 0, y2025: 0, y2026: 0 };
    return {
      chapterId: ch.id,
      subject: ch.subject ?? 'math',
      order: ch.order,
      name: ch.name,
      shortName: ch.shortName,
      category: ch.category,
      priorityTier: ch.priorityTier,
      avgPerShift: ch.avgPerShift,
      count: stat.total,
      percentage: totalQuestions > 0 ? Number(((stat.total / totalQuestions) * 100).toFixed(1)) : 0,
      count2023_2024: stat.y2324,
      count2025: stat.y2025,
      count2026: stat.y2026,
    };
  });

  const chaptersByRank = [...chaptersByOrder].sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return a.order - b.order;
  });

  const topSubTopics: SubTopicHotspot[] = Array.from(subTopicMap.values())
    .map((entry) => {
      const ch = chapterMetaById.get(entry.chapterId);
      return {
        subTopic: entry.subTopic,
        chapterId: entry.chapterId,
        subject: entry.subject,
        chapterShortName: ch ? ch.shortName : entry.chapterId,
        count: entry.count,
        percentage: totalQuestions > 0 ? Number(((entry.count / totalQuestions) * 100).toFixed(1)) : 0,
        exams: Array.from(entry.exams),
      };
    })
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.subTopic.localeCompare(b.subTopic);
    });

  const examsForBreakdown = getExamsByTrack(inferredTrack);

  const examBreakdown: ExamBreakdownItem[] = examsForBreakdown.map((exam) => {
    const examQs = scopedQuestions.filter((q) => q.exam === exam);
    let mathCount = 0;
    let reasoningCount = 0;
    let gsCount = 0;
    let numberSystemCore = 0;
    let commercialArithmetic = 0;
    let timeMotion = 0;
    let advancedMath = 0;
    let statisticsDi = 0;

    for (const q of examQs) {
      const subj = q.subject ?? 'math';
      if (subj === 'math' || subj === 'raj-math-sci') mathCount++;
      else if (subj === 'reasoning' || subj === 'raj-cdp') reasoningCount++;
      else gsCount++;

      const ch = chapterMetaById.get(q.chapterId);
      if (!ch) continue;
      if (ch.category === 'Number System & Arithmetic Core') numberSystemCore += 1;
      else if (ch.category === 'Commercial Arithmetic') commercialArithmetic += 1;
      else if (ch.category === 'Time & Motion') timeMotion += 1;
      else if (ch.category === 'Advanced Mathematics') advancedMath += 1;
      else if (ch.category === 'Statistics & DI') statisticsDi += 1;
    }

    return {
      exam,
      shortExam: EXAM_SHORT_LABELS[exam] || exam,
      total: examQs.length,
      year2023_2024: examQs.filter((q) => q.year === 2023 || q.year === 2024).length,
      year2025: examQs.filter((q) => q.year === 2025).length,
      year2026: examQs.filter((q) => q.year === 2026).length,
      mathCount,
      reasoningCount,
      gsCount,
      numberSystemCore,
      commercialArithmetic,
      timeMotion,
      advancedMath,
      statisticsDi,
    };
  });

  const distinctCategories: MathCategory[] = [];
  for (const ch of scopedChapters) {
    if (!distinctCategories.includes(ch.category)) {
      distinctCategories.push(ch.category);
    }
  }

  const categorySummary: CategorySummaryItem[] = distinctCategories
    .map((cat) => {
      const count = scopedQuestions.filter(
        (q) => chapterMetaById.get(q.chapterId)?.category === cat
      ).length;
      return {
        category: cat,
        shortLabel: CATEGORY_SHORT_LABELS[cat] || cat,
        count,
        percentage: totalQuestions > 0 ? Number(((count / totalQuestions) * 100).toFixed(1)) : 0,
      };
    })
    .sort((a, b) => b.count - a.count);

  return {
    subjectScope: scope,
    totalQuestions,
    total2023_2024,
    total2025,
    total2026,
    uniqueShiftCount: shiftSet.size,
    chaptersByRank,
    chaptersByOrder,
    topSubTopics,
    examBreakdown,
    categorySummary,
  };
}
