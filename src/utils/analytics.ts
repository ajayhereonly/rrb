import { ALL_EXAMS, CHAPTERS } from '../data';
import { ChapterMeta, ExamName, MathCategory, MathQuestion, PriorityTier } from '../types/exam';

export interface ChapterWeightageItem {
  chapterId: string;
  order: number;
  name: string;
  shortName: string;
  category: MathCategory;
  priorityTier: PriorityTier;
  avgPerShift: string;
  count: number;
  percentage: number;
  count2025: number;
  count2026: number;
}

export interface SubTopicHotspot {
  subTopic: string;
  chapterId: string;
  chapterShortName: string;
  count: number;
  percentage: number;
  exams: ExamName[];
}

export interface ExamBreakdownItem {
  exam: ExamName;
  shortExam: string;
  total: number;
  year2025: number;
  year2026: number;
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
  totalQuestions: number;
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
};

const EXAM_SHORT_LABELS: Record<ExamName, string> = {
  'RRB NTPC': 'NTPC',
  'RRB ALP': 'ALP',
  'RRB Technician': 'Technician',
  'RRB JE': 'JE',
  'RRB Group D': 'Group D',
};

export function computeAnalytics(questions: MathQuestion[]): AnalyticsBundle {
  const totalQuestions = questions.length;
  const total2025 = questions.filter((q) => q.year === 2025).length;
  const total2026 = questions.filter((q) => q.year === 2026).length;

  const shiftSet = new Set<string>();
  const chapterMap = new Map<string, { total: number; y2025: number; y2026: number }>();
  const subTopicMap = new Map<
    string,
    { subTopic: string; chapterId: string; count: number; exams: Set<ExamName> }
  >();

  const chapterMetaById = new Map<string, ChapterMeta>();
  CHAPTERS.forEach((ch) => {
    chapterMetaById.set(ch.id, ch);
    chapterMap.set(ch.id, { total: 0, y2025: 0, y2026: 0 });
  });

  for (const q of questions) {
    shiftSet.add(`${q.exam}|${q.stage}|${q.examDate}|${q.shift}`);

    const chStat = chapterMap.get(q.chapterId);
    if (chStat) {
      chStat.total += 1;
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
        count: 1,
        exams: new Set([q.exam]),
      });
    }
  }

  const chaptersByOrder: ChapterWeightageItem[] = CHAPTERS.map((ch) => {
    const stat = chapterMap.get(ch.id) || { total: 0, y2025: 0, y2026: 0 };
    return {
      chapterId: ch.id,
      order: ch.order,
      name: ch.name,
      shortName: ch.shortName,
      category: ch.category,
      priorityTier: ch.priorityTier,
      avgPerShift: ch.avgPerShift,
      count: stat.total,
      percentage: totalQuestions > 0 ? Number(((stat.total / totalQuestions) * 100).toFixed(1)) : 0,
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

  const examBreakdown: ExamBreakdownItem[] = ALL_EXAMS.map((exam) => {
    const examQs = questions.filter((q) => q.exam === exam);
    let numberSystemCore = 0;
    let commercialArithmetic = 0;
    let timeMotion = 0;
    let advancedMath = 0;
    let statisticsDi = 0;

    for (const q of examQs) {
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
      shortExam: EXAM_SHORT_LABELS[exam],
      total: examQs.length,
      year2025: examQs.filter((q) => q.year === 2025).length,
      year2026: examQs.filter((q) => q.year === 2026).length,
      numberSystemCore,
      commercialArithmetic,
      timeMotion,
      advancedMath,
      statisticsDi,
    };
  });

  const categories: MathCategory[] = [
    'Commercial Arithmetic',
    'Advanced Mathematics',
    'Number System & Arithmetic Core',
    'Time & Motion',
    'Statistics & DI',
  ];

  const categorySummary: CategorySummaryItem[] = categories.map((cat) => {
    const count = questions.filter((q) => chapterMetaById.get(q.chapterId)?.category === cat).length;
    return {
      category: cat,
      shortLabel: CATEGORY_SHORT_LABELS[cat],
      count,
      percentage: totalQuestions > 0 ? Number(((count / totalQuestions) * 100).toFixed(1)) : 0,
    };
  });

  return {
    totalQuestions,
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
