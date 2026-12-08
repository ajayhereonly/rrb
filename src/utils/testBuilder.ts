import { CHAPTERS } from '../data';
import {
  DifficultyLevel,
  MathQuestion,
  TestDifficultyTier,
  TestLaunchConfig,
  TestMode,
} from '../types/exam';

export interface CuratedTestTemplate {
  id: string;
  tier: 'Easy' | 'Medium' | 'Hard';
  title: string;
  subtitle: string;
  badgeTag: string;
  chapterScope: string;
  chapterIds: string[];
  questionCount: number;
  examTimeSec: number;
  offsetSeed: number;
}

export function tierToSourceDifficulty(tier: 'Easy' | 'Medium' | 'Hard'): DifficultyLevel {
  if (tier === 'Easy') return 'Easy';
  if (tier === 'Medium') return 'Moderate';
  return 'Challenging';
}

export function sourceDifficultyToTier(d: DifficultyLevel): 'Easy' | 'Medium' | 'Hard' {
  if (d === 'Easy') return 'Easy';
  if (d === 'Moderate') return 'Medium';
  return 'Hard';
}

export const CURATED_TESTS: CuratedTestTemplate[] = [
  // EASY SECTION (Foundation & Speed)
  {
    id: 'easy-full-1',
    tier: 'Easy',
    title: 'Easy Mock 01 — Full Syllabus Foundation',
    subtitle: '20 core CBT-1 questions across all 16 chapters to lock in 90%+ accuracy and speed.',
    badgeTag: '20 Qs · 16 Min',
    chapterScope: 'All 16 Chapters',
    chapterIds: [],
    questionCount: 20,
    examTimeSec: 16 * 60,
    offsetSeed: 0,
  },
  {
    id: 'easy-arith-2',
    tier: 'Easy',
    title: 'Easy Mock 02 — Arithmetic Core Sprint',
    subtitle: 'High-frequency Number System, Simplification, Percentage, Profit-Loss, and Ratio fundamentals.',
    badgeTag: '20 Qs · 16 Min',
    chapterScope: 'Arithmetic Core (7 Chapters)',
    chapterIds: [
      'number-system',
      'simplification',
      'lcm-hcf',
      'percentage',
      'profit-loss',
      'si-ci',
      'ratio-proportion',
    ],
    questionCount: 20,
    examTimeSec: 16 * 60,
    offsetSeed: 1,
  },
  {
    id: 'easy-adv-3',
    tier: 'Easy',
    title: 'Easy Mock 03 — Time, Motion & Advance Basics',
    subtitle: 'Direct formula questions from Time & Work, Speed-Distance, Algebra, Geometry, Mensuration & Trig.',
    badgeTag: '20 Qs · 16 Min',
    chapterScope: 'Motion & Advanced (7 Chapters)',
    chapterIds: [
      'time-work',
      'time-speed-distance',
      'algebra',
      'geometry',
      'mensuration',
      'trigonometry',
      'statistics-di',
    ],
    questionCount: 20,
    examTimeSec: 16 * 60,
    offsetSeed: 2,
  },

  // MEDIUM SECTION (RRB CBT-1 Standard)
  {
    id: 'med-full-1',
    tier: 'Medium',
    title: 'Medium Mock 01 — RRB NTPC & ALP CBT-1 Standard',
    subtitle: 'Balanced 20-question exam simulation matching exact 2025–2026 shift calculation load.',
    badgeTag: '20 Qs · 20 Min',
    chapterScope: 'All 16 Chapters',
    chapterIds: [],
    questionCount: 20,
    examTimeSec: 20 * 60,
    offsetSeed: 0,
  },
  {
    id: 'med-commercial-2',
    tier: 'Medium',
    title: 'Medium Mock 02 — Commercial Math & Work/Speed',
    subtitle: 'Multi-step Percentage, CI/SI, Discount, Mixture, Time & Work, and Train/Boat questions.',
    badgeTag: '20 Qs · 20 Min',
    chapterScope: 'Commercial & Motion (8 Chapters)',
    chapterIds: [
      'percentage',
      'profit-loss',
      'si-ci',
      'ratio-proportion',
      'mixture-alligation',
      'average-ages',
      'time-work',
      'time-speed-distance',
    ],
    questionCount: 20,
    examTimeSec: 20 * 60,
    offsetSeed: 1,
  },
  {
    id: 'med-advance-3',
    tier: 'Medium',
    title: 'Medium Mock 03 — Advance Math & Statistics Drill',
    subtitle: 'Focused CBT-1 & Technician drill on Algebra, Geometry, Mensuration, Trigonometry, and DI.',
    badgeTag: '18 Qs · 18 Min',
    chapterScope: 'Numbers & Advanced (7 Chapters)',
    chapterIds: [
      'number-system',
      'simplification',
      'lcm-hcf',
      'algebra',
      'geometry',
      'mensuration',
      'trigonometry',
      'statistics-di',
    ],
    questionCount: 18,
    examTimeSec: 18 * 60,
    offsetSeed: 2,
  },

  // HARD SECTION (CBT-2 / JE / Rank-Decider)
  {
    id: 'hard-full-1',
    tier: 'Hard',
    title: 'Hard Mock 01 — CBT-2 & JE Rank-Decider Set A',
    subtitle: 'Challenging multi-concept problems across all 16 chapters designed to separate top-1% scorers.',
    badgeTag: '20 Qs · 24 Min',
    chapterScope: 'All 16 Chapters',
    chapterIds: [],
    questionCount: 20,
    examTimeSec: 24 * 60,
    offsetSeed: 0,
  },
  {
    id: 'hard-full-2',
    tier: 'Hard',
    title: 'Hard Mock 02 — CBT-2 & ALP High-Difficulty Set B',
    subtitle: 'Fresh set of 20 non-overlapping challenging questions including Installments, Frustum, and Sec-Tan.',
    badgeTag: '20 Qs · 24 Min',
    chapterScope: 'All 16 Chapters',
    chapterIds: [],
    questionCount: 20,
    examTimeSec: 24 * 60,
    offsetSeed: 1,
  },
  {
    id: 'hard-full-3',
    tier: 'Hard',
    title: 'Hard Mock 03 — Grandmaster Precision Challenge',
    subtitle: 'Remaining high-difficulty trap questions: False Weights, Alternate Pipes, Remainder & Tangents.',
    badgeTag: '20 Qs · 24 Min',
    chapterScope: 'All 16 Chapters',
    chapterIds: [],
    questionCount: 20,
    examTimeSec: 24 * 60,
    offsetSeed: 2,
  },
];

/**
 * Selects a balanced, chapter-spread set of questions for any test launch configuration.
 */
export function selectQuestionsForTest(
  allQuestions: MathQuestion[],
  config: TestLaunchConfig,
  offsetSeed = 0
): MathQuestion[] {
  const byId = new Map(allQuestions.map((q) => [q.id, q]));

  // Explicit question list (e.g., Missed-Questions Recovery Drill)
  if (config.questionIds && config.questionIds.length > 0) {
    const explicit: MathQuestion[] = [];
    for (const id of config.questionIds) {
      const q = byId.get(id);
      if (q) explicit.push(q);
    }
    if (explicit.length >= config.questionCount) {
      return explicit.slice(0, config.questionCount);
    }
    // Top up from target chapters if explicit missed pool is smaller than desired count
    const explicitSet = new Set(explicit.map((q) => q.id));
    const extras = allQuestions.filter(
      (q) =>
        !explicitSet.has(q.id) &&
        (config.chapterIds.length === 0 || config.chapterIds.includes(q.chapterId))
    );
    return [...explicit, ...extras].slice(0, config.questionCount);
  }

  let pool = allQuestions.filter((q) => {
    const chapterOk =
      config.chapterIds.length === 0 || config.chapterIds.includes(q.chapterId);
    if (!chapterOk) return false;
    if (config.difficultyTier === 'Mixed') return true;
    return q.difficulty === tierToSourceDifficulty(config.difficultyTier);
  });

  // Fallback if a narrow single-chapter + single-difficulty filter has fewer than requested count
  if (pool.length < config.questionCount && config.chapterIds.length > 0) {
    const existingIds = new Set(pool.map((q) => q.id));
    const sameChapterFallback = allQuestions.filter(
      (q) => !existingIds.has(q.id) && config.chapterIds.includes(q.chapterId)
    );
    pool = [...pool, ...sameChapterFallback];
  }

  // Group by chapter so questions are evenly distributed across chapters
  const buckets = new Map<string, MathQuestion[]>();
  const orderedChapterIds = CHAPTERS.map((c) => c.id);
  for (const chId of orderedChapterIds) {
    const list = pool.filter((q) => q.chapterId === chId);
    if (list.length > 0) {
      // Deterministic rotation based on offsetSeed so Set A / Set B / Set C stay distinct
      const shift = (offsetSeed * 2) % list.length;
      const rotated = [...list.slice(shift), ...list.slice(0, shift)];
      buckets.set(chId, rotated);
    }
  }

  const selected: MathQuestion[] = [];
  const activeKeys = Array.from(buckets.keys());
  let round = 0;

  while (selected.length < config.questionCount && activeKeys.length > 0) {
    let addedInRound = false;
    for (let i = 0; i < activeKeys.length; i++) {
      if (selected.length >= config.questionCount) break;
      const key = activeKeys[(i + offsetSeed * 3) % activeKeys.length];
      const bucket = buckets.get(key);
      if (bucket && round < bucket.length) {
        selected.push(bucket[round]);
        addedInRound = true;
      }
    }
    if (!addedInRound) break;
    round++;
  }

  return selected;
}

export function buildLaunchConfigFromTemplate(
  template: CuratedTestTemplate,
  mode: TestMode
): TestLaunchConfig {
  return {
    id: `${template.id}-${mode}`,
    title: template.title,
    subtitle: template.subtitle,
    difficultyTier: template.tier,
    mode,
    chapterScope: template.chapterScope,
    chapterIds: template.chapterIds,
    questionCount: template.questionCount,
    timeLimitSec: template.examTimeSec,
  };
}

export function estimateExamTimeSec(
  questionCount: number,
  tier: TestDifficultyTier
): number {
  const secPerQ = tier === 'Easy' ? 48 : tier === 'Medium' ? 60 : tier === 'Hard' ? 72 : 60;
  return questionCount * secPerQ;
}
