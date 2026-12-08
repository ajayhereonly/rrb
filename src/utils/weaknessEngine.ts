import { CHAPTERS } from '../data';
import {
  ChapterDiagnostic,
  DifficultyLevel,
  DifficultyTierStat,
  MasteryStatus,
  MathQuestion,
  StudyDayPlan,
  TestAttemptRecord,
  TestDifficultyTier,
  WeaknessDiagnosticReport,
} from '../types/exam';
import { estimateExamTimeSec } from './testBuilder';

function getMasteryStatus(
  seen: number,
  accuracyPct: number,
  avgTimeSec: number,
  weaknessScore: number
): MasteryStatus {
  if (seen === 0) return 'Unattempted';
  if (accuracyPct < 55 || weaknessScore >= 60) return 'Critical Weakness';
  if (accuracyPct < 75 || avgTimeSec > 68) return 'Needs Speed & Accuracy';
  if (accuracyPct < 88) return 'Developing';
  return 'Strong';
}

export function computeWeaknessReport(
  attempts: TestAttemptRecord[],
  allQuestions: MathQuestion[]
): WeaknessDiagnosticReport {
  const chapterMap = new Map(CHAPTERS.map((c) => [c.id, c]));

  // Aggregate per-chapter and per-subtopic stats
  const chAgg = new Map<
    string,
    {
      seen: number;
      attempted: number;
      correct: number;
      wrong: number;
      skipped: number;
      totalTimeSec: number;
      negativeMarksLost: number;
      missedIds: Set<string>;
      subTopics: Map<
        string,
        { seen: number; correct: number; wrong: number; skipped: number; totalTimeSec: number }
      >;
    }
  >();

  for (const ch of CHAPTERS) {
    chAgg.set(ch.id, {
      seen: 0,
      attempted: 0,
      correct: 0,
      wrong: 0,
      skipped: 0,
      totalTimeSec: 0,
      negativeMarksLost: 0,
      missedIds: new Set<string>(),
      subTopics: new Map(),
    });
  }

  const diffAgg: Record<
    DifficultyLevel,
    {
      seen: number;
      attempted: number;
      correct: number;
      wrong: number;
      skipped: number;
      totalTimeSec: number;
    }
  > = {
    Easy: { seen: 0, attempted: 0, correct: 0, wrong: 0, skipped: 0, totalTimeSec: 0 },
    Moderate: { seen: 0, attempted: 0, correct: 0, wrong: 0, skipped: 0, totalTimeSec: 0 },
    Challenging: { seen: 0, attempted: 0, correct: 0, wrong: 0, skipped: 0, totalTimeSec: 0 },
  };

  let totalQuestionsSolved = 0;
  let totalAttempted = 0;
  let totalCorrect = 0;
  let totalWrong = 0;
  let totalTimeSec = 0;
  let totalNegativeMarksLost = 0;
  const allMissedSet = new Set<string>();

  for (const attempt of attempts) {
    const penaltyPerWrong = attempt.mode === 'exam' ? 1 / 3 : 0;

    for (const r of attempt.responses) {
      totalQuestionsSolved++;
      const isSkipped = r.selectedIndex < 0;
      const isCorrect = !isSkipped && r.selectedIndex === r.correctIndex;
      const isWrong = !isSkipped && !isCorrect;
      const timeSec = Math.max(0, r.timeSpentSec || 0);

      totalTimeSec += timeSec;
      if (!isSkipped) totalAttempted++;
      if (isCorrect) totalCorrect++;
      if (isWrong) {
        totalWrong++;
        totalNegativeMarksLost += penaltyPerWrong;
      }
      if (!isCorrect) {
        allMissedSet.add(r.questionId);
      }

      // Chapter bucket
      const bucket = chAgg.get(r.chapterId);
      if (bucket) {
        bucket.seen++;
        bucket.totalTimeSec += timeSec;
        if (!isSkipped) bucket.attempted++;
        if (isCorrect) bucket.correct++;
        if (isWrong) {
          bucket.wrong++;
          bucket.negativeMarksLost += penaltyPerWrong;
          bucket.missedIds.add(r.questionId);
        }
        if (isSkipped) {
          bucket.skipped++;
          bucket.missedIds.add(r.questionId);
        }

        const sub = bucket.subTopics.get(r.subTopic) || {
          seen: 0,
          correct: 0,
          wrong: 0,
          skipped: 0,
          totalTimeSec: 0,
        };
        sub.seen++;
        sub.totalTimeSec += timeSec;
        if (isCorrect) sub.correct++;
        else if (isWrong) sub.wrong++;
        else sub.skipped++;
        bucket.subTopics.set(r.subTopic, sub);
      }

      // Difficulty bucket
      const dBucket = diffAgg[r.difficulty] || diffAgg.Moderate;
      dBucket.seen++;
      dBucket.totalTimeSec += timeSec;
      if (!isSkipped) dBucket.attempted++;
      if (isCorrect) dBucket.correct++;
      if (isWrong) dBucket.wrong++;
      if (isSkipped) dBucket.skipped++;
    }
  }

  const chapterDiagnostics: ChapterDiagnostic[] = CHAPTERS.map((ch) => {
    const b = chAgg.get(ch.id)!;
    const accuracyPct =
      b.seen > 0 ? Number(((b.correct / b.seen) * 100).toFixed(1)) : 0;
    const avgTimeSec =
      b.seen > 0 ? Number((b.totalTimeSec / b.seen).toFixed(1)) : 0;

    // Weakness score: 0 (mastered) to 100 (critical weakness)
    let weaknessScore = 0;
    if (b.seen > 0) {
      const errorRate = (b.wrong + b.skipped * 0.75) / b.seen; // 0..1
      const speedPenalty = Math.max(0, Math.min(25, ((avgTimeSec - 50) / 50) * 25));
      const priorityBoost = ch.priorityTier === 'Very High' ? 8 : ch.priorityTier === 'High' ? 4 : 0;
      weaknessScore = Math.round(
        Math.max(0, Math.min(100, errorRate * 75 + speedPenalty + priorityBoost))
      );
    }

    const status = getMasteryStatus(b.seen, accuracyPct, avgTimeSec, weaknessScore);

    const weakSubTopics = Array.from(b.subTopics.entries())
      .map(([subTopic, s]) => ({
        subTopic,
        seen: s.seen,
        wrong: s.wrong,
        skipped: s.skipped,
        accuracyPct: s.seen > 0 ? Number(((s.correct / s.seen) * 100).toFixed(1)) : 0,
      }))
      .filter((s) => s.wrong + s.skipped > 0)
      .sort((a, b2) => b2.wrong + b2.skipped - (a.wrong + a.skipped) || a.accuracyPct - b2.accuracyPct);

    return {
      chapterId: ch.id,
      chapterOrder: ch.order,
      chapterName: ch.name,
      shortName: ch.shortName,
      category: ch.category,
      priorityTier: ch.priorityTier,
      seen: b.seen,
      attempted: b.attempted,
      correct: b.correct,
      wrong: b.wrong,
      skipped: b.skipped,
      accuracyPct,
      avgTimeSec,
      negativeMarksLost: Number(b.negativeMarksLost.toFixed(2)),
      weaknessScore,
      status,
      weakSubTopics,
      missedQuestionIds: Array.from(b.missedIds),
    };
  });

  const attemptedChapters = chapterDiagnostics.filter((c) => c.seen > 0);
  const topWeakChapters = [...attemptedChapters]
    .sort((a, b) => b.weaknessScore - a.weaknessScore || a.accuracyPct - b.accuracyPct)
    .slice(0, 6);

  const topStrongChapters = [...attemptedChapters]
    .filter((c) => c.accuracyPct >= 75)
    .sort((a, b) => b.accuracyPct - a.accuracyPct || a.avgTimeSec - b.avgTimeSec)
    .slice(0, 4);

  // Global weak sub-topics list
  const topWeakSubTopics: WeaknessDiagnosticReport['topWeakSubTopics'] = [];
  for (const ch of CHAPTERS) {
    const b = chAgg.get(ch.id)!;
    for (const [subTopic, s] of b.subTopics.entries()) {
      const missed = s.wrong + s.skipped;
      if (missed > 0) {
        topWeakSubTopics.push({
          subTopic,
          chapterId: ch.id,
          chapterName: ch.shortName,
          seen: s.seen,
          wrongOrSkipped: missed,
          accuracyPct: Number(((s.correct / s.seen) * 100).toFixed(1)),
          avgTimeSec: Number((s.totalTimeSec / s.seen).toFixed(1)),
        });
      }
    }
  }
  topWeakSubTopics.sort(
    (a, b) => b.wrongOrSkipped - a.wrongOrSkipped || a.accuracyPct - b.accuracyPct
  );

  // Easy / Medium / Hard tier stats
  const difficultyBreakdown: DifficultyTierStat[] = (
    [
      { tier: 'Easy', sourceDifficulty: 'Easy' },
      { tier: 'Medium', sourceDifficulty: 'Moderate' },
      { tier: 'Hard', sourceDifficulty: 'Challenging' },
    ] as const
  ).map(({ tier, sourceDifficulty }) => {
    const d = diffAgg[sourceDifficulty];
    return {
      tier,
      sourceDifficulty,
      seen: d.seen,
      attempted: d.attempted,
      correct: d.correct,
      wrong: d.wrong,
      skipped: d.skipped,
      accuracyPct: d.seen > 0 ? Number(((d.correct / d.seen) * 100).toFixed(1)) : 0,
      avgTimeSec: d.seen > 0 ? Number((d.totalTimeSec / d.seen).toFixed(1)) : 0,
    };
  });

  // Score progression chronologically (oldest -> newest)
  const chronological = [...attempts].sort((a, b) => a.createdAtMs - b.createdAtMs);
  const scoreProgression = chronological.slice(-12).map((a, idx) => {
    const d = new Date(a.createdAtMs);
    const dateLabel = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
    const netScorePct =
      a.maxScore > 0 ? Number((Math.max(0, a.netScore / a.maxScore) * 100).toFixed(1)) : 0;
    return {
      index: idx + 1,
      label: `T${idx + 1}`,
      dateLabel,
      accuracyPct: a.accuracyPct,
      netScorePct,
      difficultyTier: a.difficultyTier,
    };
  });

  const overallAccuracyPct =
    totalQuestionsSolved > 0
      ? Number(((totalCorrect / totalQuestionsSolved) * 100).toFixed(1))
      : 0;
  const overallAvgTimeSec =
    totalQuestionsSolved > 0 ? Number((totalTimeSec / totalQuestionsSolved).toFixed(1)) : 0;

  // Overall readiness score (0..100)
  let readinessScore = 0;
  if (totalQuestionsSolved > 0) {
    const accComponent = overallAccuracyPct * 0.65;
    const speedFactor = Math.max(0, Math.min(1, 1 - Math.max(0, overallAvgTimeSec - 45) / 90));
    const speedComponent = speedFactor * 20;
    const coverageComponent = Math.min(15, (attemptedChapters.length / 16) * 15);
    readinessScore = Math.round(
      Math.max(0, Math.min(100, accComponent + speedComponent + coverageComponent))
    );
  }

  const readinessLabel =
    totalQuestionsSolved === 0
      ? 'Baseline Pending'
      : readinessScore >= 82
        ? 'CBT-2 Merit Ready'
        : readinessScore >= 65
          ? 'Strong CBT-1 Contender'
          : readinessScore >= 48
            ? 'Needs Targeted Recovery'
            : 'Foundation Rebuild Required';

  // Generate Dynamic Daily 7-Day Recovery Plan
  const sevenDayPlan = buildSevenDayPlan({
    topWeakChapters,
    chapterDiagnostics,
    difficultyBreakdown,
    allMissedQuestionIds: Array.from(allMissedSet),
    chapterMap,
    allQuestions,
  });

  return {
    totalTestsTaken: attempts.length,
    totalQuestionsSolved,
    overallAccuracyPct,
    overallAvgTimeSec,
    totalNegativeMarksLost: Number(totalNegativeMarksLost.toFixed(2)),
    readinessScore,
    readinessLabel,
    chapterDiagnostics,
    topWeakChapters,
    topStrongChapters,
    topWeakSubTopics: topWeakSubTopics.slice(0, 10),
    difficultyBreakdown,
    scoreProgression,
    allMissedQuestionIds: Array.from(allMissedSet),
    sevenDayPlan,
  };
}

function buildSevenDayPlan(params: {
  topWeakChapters: ChapterDiagnostic[];
  chapterDiagnostics: ChapterDiagnostic[];
  difficultyBreakdown: DifficultyTierStat[];
  allMissedQuestionIds: string[];
  chapterMap: Map<string, (typeof CHAPTERS)[number]>;
  allQuestions: MathQuestion[];
}): StudyDayPlan[] {
  const {
    topWeakChapters,
    chapterDiagnostics,
    difficultyBreakdown,
    allMissedQuestionIds,
    chapterMap,
  } = params;

  // Pick prioritized focus chapters: weakest tested chapters first, then highest-weightage untested chapters
  const highPriorityFallback = chapterDiagnostics
    .filter((c) => c.seen === 0)
    .sort((a, b) => {
      const rank = (p: string) => (p === 'Very High' ? 0 : p === 'High' ? 1 : 2);
      return rank(a.priorityTier) - rank(b.priorityTier) || a.chapterOrder - b.chapterOrder;
    });

  const rankedFocus: ChapterDiagnostic[] = [...topWeakChapters, ...highPriorityFallback];
  const pickCh = (idx: number) => rankedFocus[idx % rankedFocus.length];

  const c1 = pickCh(0);
  const c2 = pickCh(1);
  const c3 = pickCh(2);
  const c4 = pickCh(3);
  const c5 = pickCh(4);
  const c6 = pickCh(5);

  // Determine weakest difficulty tier for Day 5 speed/difficulty escalation
  const testedDiffs = difficultyBreakdown.filter((d) => d.seen > 0);
  const weakestTier: TestDifficultyTier =
    testedDiffs.length > 0
      ? [...testedDiffs].sort((a, b) => a.accuracyPct - b.accuracyPct)[0].tier
      : 'Medium';

  const getFocusSubs = (ch: ChapterDiagnostic): string[] => {
    if (ch.weakSubTopics.length > 0) {
      return ch.weakSubTopics.slice(0, 3).map((s) => s.subTopic);
    }
    const meta = chapterMap.get(ch.chapterId);
    return meta ? meta.coreFormulas.slice(0, 2).map((f) => f.label) : ['Core Formulas'];
  };

  const days: StudyDayPlan[] = [
    {
      dayNumber: 1,
      dayLabel: 'Day 1',
      title: `Emergency Fix: ${c1.shortName}`,
      objective:
        c1.seen > 0
          ? `Eliminate conceptual gaps in ${c1.chapterName} (currently ${c1.accuracyPct}% accuracy, ${c1.avgTimeSec}s/Q).`
          : `Master high-weightage ${c1.chapterName} fundamentals before your timed mocks.`,
      focusChapterIds: [c1.chapterId],
      focusChapterNames: [c1.chapterName],
      focusSubTopics: getFocusSubs(c1),
      targetDifficulty: c1.accuracyPct < 50 && c1.seen > 0 ? 'Easy' : 'Medium',
      recommendedMode: 'practice',
      tasks: [
        {
          id: 'plan-d1-t1',
          label: `Revise ${c1.shortName} core formula sheet`,
          detail: `Write down key identities and shortcuts for ${getFocusSubs(c1).join(', ')}.`,
          durationMin: 15,
          type: 'formula',
        },
        {
          id: 'plan-d1-t2',
          label: `Complete 12-question Untimed Practice Drill`,
          detail: `Use Check Answer after every question to study the shortcut trick.`,
          durationMin: 20,
          type: 'drill',
        },
        {
          id: 'plan-d1-t3',
          label: `Re-solve missed ${c1.shortName} questions without hints`,
          detail: `Target zero calculation slips on re-attempts.`,
          durationMin: 10,
          type: 'review',
        },
      ],
      drillConfig: {
        id: `plan-drill-day1-${c1.chapterId}`,
        title: `Day 1 Recovery Drill — ${c1.shortName}`,
        subtitle: `Targeted untimed practice to fix ${c1.chapterName} fundamentals and shortcuts.`,
        difficultyTier: c1.accuracyPct < 50 && c1.seen > 0 ? 'Easy' : 'Medium',
        mode: 'practice',
        chapterScope: c1.chapterName,
        chapterIds: [c1.chapterId],
        questionIds: c1.missedQuestionIds.length > 0 ? c1.missedQuestionIds : undefined,
        questionCount: 12,
        timeLimitSec: estimateExamTimeSec(12, 'Medium'),
      },
    },
    {
      dayNumber: 2,
      dayLabel: 'Day 2',
      title: `Accuracy Rebuild: ${c2.shortName}`,
      objective:
        c2.seen > 0
          ? `Lift ${c2.chapterName} accuracy above 80% and cut negative marking losses.`
          : `Build speed and accuracy on high-frequency ${c2.chapterName} shift patterns.`,
      focusChapterIds: [c2.chapterId],
      focusChapterNames: [c2.chapterName],
      focusSubTopics: getFocusSubs(c2),
      targetDifficulty: 'Medium',
      recommendedMode: 'practice',
      tasks: [
        {
          id: 'plan-d2-t1',
          label: `Memorize ${c2.shortName} shortcut ratios`,
          detail: `Focus on ${getFocusSubs(c2).join(', ')}.`,
          durationMin: 15,
          type: 'formula',
        },
        {
          id: 'plan-d2-t2',
          label: `Run 12-question targeted ${c2.shortName} practice`,
          detail: `Verify each method and compare your steps against the exam shortcut.`,
          durationMin: 20,
          type: 'drill',
        },
        {
          id: 'plan-d2-t3',
          label: `Bookmark tricky patterns for Day 6 revision`,
          detail: `Save any question taking over 70 seconds.`,
          durationMin: 10,
          type: 'review',
        },
      ],
      drillConfig: {
        id: `plan-drill-day2-${c2.chapterId}`,
        title: `Day 2 Recovery Drill — ${c2.shortName}`,
        subtitle: `Focused practice on ${c2.chapterName} to turn errors into assured marks.`,
        difficultyTier: 'Medium',
        mode: 'practice',
        chapterScope: c2.chapterName,
        chapterIds: [c2.chapterId],
        questionIds: c2.missedQuestionIds.length > 0 ? c2.missedQuestionIds : undefined,
        questionCount: 12,
        timeLimitSec: estimateExamTimeSec(12, 'Medium'),
      },
    },
    {
      dayNumber: 3,
      dayLabel: 'Day 3',
      title: `Dual-Chapter Timed Sprint: ${c1.shortName} + ${c3.shortName}`,
      objective: `Test retention of Day 1 work alongside ${c3.chapterName} under real -1/3 negative marking pressure.`,
      focusChapterIds: [c1.chapterId, c3.chapterId],
      focusChapterNames: [c1.chapterName, c3.chapterName],
      focusSubTopics: [...getFocusSubs(c1).slice(0, 1), ...getFocusSubs(c3).slice(0, 2)],
      targetDifficulty: 'Medium',
      recommendedMode: 'exam',
      tasks: [
        {
          id: 'plan-d3-t1',
          label: `Quick 10-min recap of ${c3.shortName} formulas`,
          detail: `Review key patterns before starting the countdown clock.`,
          durationMin: 10,
          type: 'formula',
        },
        {
          id: 'plan-d3-t2',
          label: `Take 15-question Timed Exam Sprint (-1/3 penalty)`,
          detail: `Skip traps immediately rather than guessing blindly.`,
          durationMin: 15,
          type: 'timed-test',
        },
        {
          id: 'plan-d3-t3',
          label: `Audit all wrong & slow (>65s) responses`,
          detail: `Inspect post-test Scorecard and note where time leaked.`,
          durationMin: 15,
          type: 'review',
        },
      ],
      drillConfig: {
        id: `plan-drill-day3-${c1.chapterId}-${c3.chapterId}`,
        title: `Day 3 Timed Sprint — ${c1.shortName} & ${c3.shortName}`,
        subtitle: `15-question timed exam test with -1/3 negative marking to lock in speed.`,
        difficultyTier: 'Medium',
        mode: 'exam',
        chapterScope: `${c1.shortName}, ${c3.shortName}`,
        chapterIds: [c1.chapterId, c3.chapterId],
        questionCount: 15,
        timeLimitSec: 15 * 60,
      },
    },
    {
      dayNumber: 4,
      dayLabel: 'Day 4',
      title: `Mid-Week Reinforcement: ${c4.shortName} & ${c5.shortName}`,
      objective: `Close secondary score leaks in ${c4.chapterName} and ${c5.chapterName}.`,
      focusChapterIds: [c4.chapterId, c5.chapterId],
      focusChapterNames: [c4.chapterName, c5.chapterName],
      focusSubTopics: [...getFocusSubs(c4).slice(0, 2), ...getFocusSubs(c5).slice(0, 1)],
      targetDifficulty: 'Mixed',
      recommendedMode: 'practice',
      tasks: [
        {
          id: 'plan-d4-t1',
          label: `Study ${c4.shortName} & ${c5.shortName} formula tables`,
          detail: `Focus on eliminating unit conversion and sign errors.`,
          durationMin: 15,
          type: 'formula',
        },
        {
          id: 'plan-d4-t2',
          label: `Solve 16 mixed-difficulty questions`,
          detail: `Combine Easy speed builders with Medium shift questions.`,
          durationMin: 25,
          type: 'drill',
        },
        {
          id: 'plan-d4-t3',
          label: `Download Weak-Area Recovery PDF for offline review`,
          detail: `Keep printed/mobile formula sheets handy for quick revision.`,
          durationMin: 5,
          type: 'review',
        },
      ],
      drillConfig: {
        id: `plan-drill-day4-${c4.chapterId}-${c5.chapterId}`,
        title: `Day 4 Mixed Drill — ${c4.shortName} & ${c5.shortName}`,
        subtitle: `16-question combined drill across secondary focus chapters.`,
        difficultyTier: 'Mixed',
        mode: 'practice',
        chapterScope: `${c4.shortName}, ${c5.shortName}`,
        chapterIds: [c4.chapterId, c5.chapterId],
        questionCount: 16,
        timeLimitSec: 16 * 60,
      },
    },
    {
      dayNumber: 5,
      dayLabel: 'Day 5',
      title: `Difficulty Escalation: ${weakestTier} Tier Mastery`,
      objective: `Directly confront your toughest tier (${weakestTier}) alongside ${c6.chapterName} under exam timing.`,
      focusChapterIds: [c1.chapterId, c2.chapterId, c6.chapterId],
      focusChapterNames: [c1.chapterName, c2.chapterName, c6.chapterName],
      focusSubTopics: [`${weakestTier} Difficulty Problems`, ...getFocusSubs(c6).slice(0, 2)],
      targetDifficulty: weakestTier === 'Easy' ? 'Medium' : 'Hard',
      recommendedMode: 'exam',
      tasks: [
        {
          id: 'plan-d5-t1',
          label: `Review Hard / CBT-2 shortcut tricks`,
          detail: `Study telescoping series, alligation, and sec-tan identities.`,
          durationMin: 15,
          type: 'formula',
        },
        {
          id: 'plan-d5-t2',
          label: `Attempt 15-question High-Difficulty Timed Test`,
          detail: `Practice two-pass CBT strategy: solve direct Qs first, mark lengthy Qs for pass 2.`,
          durationMin: 18,
          type: 'timed-test',
        },
        {
          id: 'plan-d5-t3',
          label: `Analyze time spent per question`,
          detail: `Identify questions where you spent >90s without getting an answer.`,
          durationMin: 12,
          type: 'review',
        },
      ],
      drillConfig: {
        id: `plan-drill-day5-escalation`,
        title: `Day 5 Difficulty Escalation — ${weakestTier === 'Easy' ? 'Medium' : 'Hard'} Set`,
        subtitle: `15-question timed escalation drill to build CBT-2 & JE composure.`,
        difficultyTier: weakestTier === 'Easy' ? 'Medium' : 'Hard',
        mode: 'exam',
        chapterScope: 'All 16 Chapters (Priority Weighted)',
        chapterIds: [],
        questionCount: 15,
        timeLimitSec: 18 * 60,
      },
    },
    {
      dayNumber: 6,
      dayLabel: 'Day 6',
      title: 'Error Log Revenge Drill (Missed Questions)',
      objective:
        allMissedQuestionIds.length > 0
          ? `Re-attempt your ${Math.min(20, allMissedQuestionIds.length)} previously wrong/skipped questions until accuracy hits 95%+.`
          : `Consolidate top 4 high-weightage chapters across Easy, Medium, and Hard levels.`,
      focusChapterIds: [c1.chapterId, c2.chapterId, c3.chapterId, c4.chapterId],
      focusChapterNames: [c1.shortName, c2.shortName, c3.shortName, c4.shortName],
      focusSubTopics: ['Previously Missed Questions', 'Negative-Mark Elimination'],
      targetDifficulty: 'Mixed',
      recommendedMode: 'practice',
      tasks: [
        {
          id: 'plan-d6-t1',
          label: `Clear your Error Log drill (${Math.max(12, Math.min(20, allMissedQuestionIds.length || 15))} Qs)`,
          detail: `Re-solve every previously missed or skipped question cleanly.`,
          durationMin: 25,
          type: 'drill',
        },
        {
          id: 'plan-d6-t2',
          label: `Flash-review all 16 chapter core formulas`,
          detail: `1 minute per chapter to ensure zero blank-outs on exam day.`,
          durationMin: 16,
          type: 'formula',
        },
        {
          id: 'plan-d6-t3',
          label: `Zero-guesswork check`,
          detail: `Confirm you recognize trap options in Profit-Loss, Mensuration, and Algebra.`,
          durationMin: 10,
          type: 'review',
        },
      ],
      drillConfig: {
        id: `plan-drill-day6-error-log`,
        title: 'Day 6 Error Log Revenge Drill',
        subtitle:
          allMissedQuestionIds.length > 0
            ? 'Direct re-test of your previously wrong and skipped questions.'
            : 'Mixed high-weightage consolidation drill across core RRB chapters.',
        difficultyTier: 'Mixed',
        mode: 'practice',
        chapterScope: 'Error Log & Priority Chapters',
        chapterIds: [c1.chapterId, c2.chapterId, c3.chapterId, c4.chapterId],
        questionIds: allMissedQuestionIds.length > 0 ? allMissedQuestionIds.slice(0, 20) : undefined,
        questionCount: Math.max(12, Math.min(20, allMissedQuestionIds.length || 15)),
        timeLimitSec: 18 * 60,
      },
    },
    {
      dayNumber: 7,
      dayLabel: 'Day 7',
      title: 'Full-Length RRB CBT Benchmark Re-Assessment',
      objective: `Measure your 7-day score jump with a full 25-question timed Mixed CBT exam (-1/3 negative marking).`,
      focusChapterIds: [],
      focusChapterNames: ['All 16 Chapters'],
      focusSubTopics: ['Full Exam Pacing', 'Score Improvement Verification'],
      targetDifficulty: 'Mixed',
      recommendedMode: 'exam',
      tasks: [
        {
          id: 'plan-d7-t1',
          label: `Take 25-question Full RRB CBT Benchmark Test`,
          detail: `Strict 25-minute countdown with +1 / -1/3 official Railway marking.`,
          durationMin: 25,
          type: 'timed-test',
        },
        {
          id: 'plan-d7-t2',
          label: `Compare Readiness Score vs. Day 1 baseline`,
          detail: `Verify weak chapters moved into Developing or Strong status.`,
          durationMin: 10,
          type: 'review',
        },
        {
          id: 'plan-d7-t3',
          label: `Generate fresh Week 2 Weak-Area PDF`,
          detail: `Your 7-day schedule auto-updates immediately after submitting Day 7.`,
          durationMin: 5,
          type: 'review',
        },
      ],
      drillConfig: {
        id: 'plan-drill-day7-benchmark',
        title: 'Day 7 Full RRB CBT Benchmark Test',
        subtitle: '25-question timed full-syllabus re-assessment across Easy, Medium & Hard tiers.',
        difficultyTier: 'Mixed',
        mode: 'exam',
        chapterScope: 'All 16 Chapters',
        chapterIds: [],
        questionCount: 25,
        timeLimitSec: 25 * 60,
      },
    },
  ];

  return days;
}
