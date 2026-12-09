import { getChaptersBySubject, SUBJECT_MAP } from '../data';
import {
  ChapterDiagnostic,
  ChapterMeta,
  DifficultyLevel,
  DifficultyTierStat,
  MasteryStatus,
  MathQuestion,
  StudyDayPlan,
  SubjectId,
  TestAttemptRecord,
  TestDifficultyTier,
  WeaknessDiagnosticReport,
} from '../types/exam';
import { estimateExamTimeSec } from './testBuilder';

function getMasteryStatus(
  seen: number,
  accuracyPct: number,
  avgTimeSec: number,
  weaknessScore: number,
  slowThresholdSec: number
): MasteryStatus {
  if (seen === 0) return 'Unattempted';
  if (accuracyPct < 55 || weaknessScore >= 60) return 'Critical Weakness';
  if (accuracyPct < 75 || avgTimeSec > slowThresholdSec) return 'Needs Speed & Accuracy';
  if (accuracyPct < 88) return 'Developing';
  return 'Strong';
}

export function computeWeaknessReport(
  attempts: TestAttemptRecord[],
  allQuestions: MathQuestion[],
  subject: SubjectId = 'math'
): WeaknessDiagnosticReport {
  const subjectChapters = getChaptersBySubject(subject);
  const subjectMeta = SUBJECT_MAP[subject];
  const chapterMap = new Map(subjectChapters.map((c) => [c.id, c]));

  const isFastGk = subject === 'gs' || subject === 'raj-gk' || subject === 'raj-cdp';
  const isMidLogic = subject === 'reasoning' || subject === 'raj-cet-lang';
  const idealTimeSec = isFastGk ? 34 : isMidLogic ? 45 : 52;
  const slowThresholdSec = isFastGk ? 50 : isMidLogic ? 62 : 70;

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

  for (const ch of subjectChapters) {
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

  let totalTestsForSubject = 0;
  let totalQuestionsSolved = 0;
  let totalCorrect = 0;
  let totalTimeSec = 0;
  let totalNegativeMarksLost = 0;
  const allMissedSet = new Set<string>();

  const relevantAttemptsChronological: {
    attempt: TestAttemptRecord;
    subjectAccuracyPct: number;
    subjectNetScorePct: number;
  }[] = [];

  const chronological = [...attempts].sort((a, b) => a.createdAtMs - b.createdAtMs);

  for (const attempt of chronological) {
    const penaltyPerWrong = attempt.mode === 'exam' ? 1 / 3 : 0;
    const subjectResponses = attempt.responses.filter(
      (r) => (r.subject ? r.subject === subject : chapterMap.has(r.chapterId))
    );

    if (subjectResponses.length === 0) continue;
    totalTestsForSubject++;

    let attCorrect = 0;
    let attWrong = 0;

    for (const r of subjectResponses) {
      totalQuestionsSolved++;
      const isSkipped = r.selectedIndex < 0;
      const isCorrect = !isSkipped && r.selectedIndex === r.correctIndex;
      const isWrong = !isSkipped && !isCorrect;
      const timeSec = Math.max(0, r.timeSpentSec || 0);

      totalTimeSec += timeSec;
      if (isCorrect) {
        totalCorrect++;
        attCorrect++;
      }
      if (isWrong) {
        attWrong++;
        totalNegativeMarksLost += penaltyPerWrong;
      }
      if (!isCorrect) {
        allMissedSet.add(r.questionId);
      }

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

      const dBucket = diffAgg[r.difficulty] || diffAgg.Moderate;
      dBucket.seen++;
      dBucket.totalTimeSec += timeSec;
      if (!isSkipped) dBucket.attempted++;
      if (isCorrect) dBucket.correct++;
      if (isWrong) dBucket.wrong++;
      if (isSkipped) dBucket.skipped++;
    }

    const subjNet = attCorrect - attWrong * penaltyPerWrong;
    relevantAttemptsChronological.push({
      attempt,
      subjectAccuracyPct: Number(((attCorrect / subjectResponses.length) * 100).toFixed(1)),
      subjectNetScorePct: Number(
        (Math.max(0, subjNet / subjectResponses.length) * 100).toFixed(1)
      ),
    });
  }

  const chapterDiagnostics: ChapterDiagnostic[] = subjectChapters.map((ch) => {
    const b = chAgg.get(ch.id)!;
    const accuracyPct =
      b.seen > 0 ? Number(((b.correct / b.seen) * 100).toFixed(1)) : 0;
    const avgTimeSec =
      b.seen > 0 ? Number((b.totalTimeSec / b.seen).toFixed(1)) : 0;

    let weaknessScore = 0;
    if (b.seen > 0) {
      const errorRate = (b.wrong + b.skipped * 0.75) / b.seen;
      const speedPenalty = Math.max(
        0,
        Math.min(25, ((avgTimeSec - idealTimeSec) / idealTimeSec) * 25)
      );
      const priorityBoost = ch.priorityTier === 'Very High' ? 8 : ch.priorityTier === 'High' ? 4 : 0;
      weaknessScore = Math.round(
        Math.max(0, Math.min(100, errorRate * 75 + speedPenalty + priorityBoost))
      );
    }

    const status = getMasteryStatus(
      b.seen,
      accuracyPct,
      avgTimeSec,
      weaknessScore,
      slowThresholdSec
    );

    const weakSubTopics = Array.from(b.subTopics.entries())
      .map(([subTopic, s]) => ({
        subTopic,
        seen: s.seen,
        wrong: s.wrong,
        skipped: s.skipped,
        accuracyPct: s.seen > 0 ? Number(((s.correct / s.seen) * 100).toFixed(1)) : 0,
      }))
      .filter((s) => s.wrong + s.skipped > 0)
      .sort(
        (a, b2) => b2.wrong + b2.skipped - (a.wrong + a.skipped) || a.accuracyPct - b2.accuracyPct
      );

    return {
      chapterId: ch.id,
      subject,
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

  const topWeakSubTopics: WeaknessDiagnosticReport['topWeakSubTopics'] = [];
  for (const ch of subjectChapters) {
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

  const scoreProgression = relevantAttemptsChronological.slice(-12).map((entry, idx) => {
    const d = new Date(entry.attempt.createdAtMs);
    const dateLabel = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
    return {
      index: idx + 1,
      label: `T${idx + 1}`,
      dateLabel,
      accuracyPct: entry.subjectAccuracyPct,
      netScorePct: entry.subjectNetScorePct,
      difficultyTier: entry.attempt.difficultyTier,
    };
  });

  const overallAccuracyPct =
    totalQuestionsSolved > 0
      ? Number(((totalCorrect / totalQuestionsSolved) * 100).toFixed(1))
      : 0;
  const overallAvgTimeSec =
    totalQuestionsSolved > 0 ? Number((totalTimeSec / totalQuestionsSolved).toFixed(1)) : 0;

  let readinessScore = 0;
  if (totalQuestionsSolved > 0) {
    const accComponent = overallAccuracyPct * 0.65;
    const speedFactor = Math.max(
      0,
      Math.min(1, 1 - Math.max(0, overallAvgTimeSec - idealTimeSec) / (idealTimeSec * 1.8))
    );
    const speedComponent = speedFactor * 20;
    const coverageComponent = Math.min(
      15,
      (attemptedChapters.length / Math.max(1, subjectChapters.length)) * 15
    );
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

  const sevenDayPlan = buildSevenDayPlan({
    subject,
    subjectName: subjectMeta.name,
    formulaLabel: subjectMeta.formulaLabel.toLowerCase(),
    trickLabel: subjectMeta.trickLabel.toLowerCase(),
    totalChapters: subjectChapters.length,
    topWeakChapters,
    chapterDiagnostics,
    difficultyBreakdown,
    allMissedQuestionIds: Array.from(allMissedSet),
    chapterMap,
    allQuestions,
  });

  return {
    subject,
    totalTestsTaken: totalTestsForSubject,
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
  subject: SubjectId;
  subjectName: string;
  formulaLabel: string;
  trickLabel: string;
  totalChapters: number;
  topWeakChapters: ChapterDiagnostic[];
  chapterDiagnostics: ChapterDiagnostic[];
  difficultyBreakdown: DifficultyTierStat[];
  allMissedQuestionIds: string[];
  chapterMap: Map<string, ChapterMeta>;
  allQuestions: MathQuestion[];
}): StudyDayPlan[] {
  const {
    subject,
    subjectName,
    formulaLabel,
    trickLabel,
    totalChapters,
    topWeakChapters,
    chapterDiagnostics,
    difficultyBreakdown,
    allMissedQuestionIds,
    chapterMap,
  } = params;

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
    return meta ? meta.coreFormulas.slice(0, 2).map((f) => f.label) : ['Core Concepts'];
  };

  const prefix = `plan-${subject}`;

  const days: StudyDayPlan[] = [
    {
      dayNumber: 1,
      dayLabel: 'Day 1',
      title: `Emergency Fix: ${c1.shortName}`,
      objective:
        c1.seen > 0
          ? `Eliminate conceptual gaps in ${c1.chapterName} (currently ${c1.accuracyPct}% accuracy, ${c1.avgTimeSec}s/Q).`
          : `Master high-weightage ${c1.chapterName} fundamentals before your timed ${subjectName} mocks.`,
      focusChapterIds: [c1.chapterId],
      focusChapterNames: [c1.chapterName],
      focusSubTopics: getFocusSubs(c1),
      targetDifficulty: c1.accuracyPct < 50 && c1.seen > 0 ? 'Easy' : 'Medium',
      recommendedMode: 'practice',
      tasks: [
        {
          id: `${prefix}-d1-t1`,
          label: `Revise ${c1.shortName} ${formulaLabel}`,
          detail: `Write down key rules and patterns for ${getFocusSubs(c1).join(', ')}.`,
          durationMin: 15,
          type: 'formula',
        },
        {
          id: `${prefix}-d1-t2`,
          label: `Complete 10-question Untimed Practice Drill`,
          detail: `Use Check Answer after every question to study the ${trickLabel}.`,
          durationMin: 18,
          type: 'drill',
        },
        {
          id: `${prefix}-d1-t3`,
          label: `Re-solve missed ${c1.shortName} questions without hints`,
          detail: `Target zero repeat slips on your re-attempts.`,
          durationMin: 10,
          type: 'review',
        },
      ],
      drillConfig: {
        id: `${prefix}-drill-day1-${c1.chapterId}`,
        subjectScope: subject,
        title: `Day 1 ${subjectName} Recovery — ${c1.shortName}`,
        subtitle: `Targeted untimed practice to fix ${c1.chapterName} fundamentals and ${trickLabel}s.`,
        difficultyTier: c1.accuracyPct < 50 && c1.seen > 0 ? 'Easy' : 'Medium',
        mode: 'practice',
        chapterScope: c1.chapterName,
        chapterIds: [c1.chapterId],
        questionIds: c1.missedQuestionIds.length > 0 ? c1.missedQuestionIds : undefined,
        questionCount: 10,
        timeLimitSec: estimateExamTimeSec(10, 'Medium', subject),
      },
    },
    {
      dayNumber: 2,
      dayLabel: 'Day 2',
      title: `Accuracy Rebuild: ${c2.shortName}`,
      objective:
        c2.seen > 0
          ? `Lift ${c2.chapterName} accuracy above 80% and stop -1/3 negative marking losses.`
          : `Build speed and precision on high-frequency ${c2.chapterName} 2025–2026 shift patterns.`,
      focusChapterIds: [c2.chapterId],
      focusChapterNames: [c2.chapterName],
      focusSubTopics: getFocusSubs(c2),
      targetDifficulty: 'Medium',
      recommendedMode: 'practice',
      tasks: [
        {
          id: `${prefix}-d2-t1`,
          label: `Memorize ${c2.shortName} ${formulaLabel}`,
          detail: `Focus on ${getFocusSubs(c2).join(', ')}.`,
          durationMin: 15,
          type: 'formula',
        },
        {
          id: `${prefix}-d2-t2`,
          label: `Run 10-question targeted ${c2.shortName} practice`,
          detail: `Compare your approach against the verified exam ${trickLabel}.`,
          durationMin: 18,
          type: 'drill',
        },
        {
          id: `${prefix}-d2-t3`,
          label: `Bookmark tricky patterns for Day 6 revision`,
          detail: `Save any question where you hesitated between two close options.`,
          durationMin: 10,
          type: 'review',
        },
      ],
      drillConfig: {
        id: `${prefix}-drill-day2-${c2.chapterId}`,
        subjectScope: subject,
        title: `Day 2 ${subjectName} Recovery — ${c2.shortName}`,
        subtitle: `Focused practice on ${c2.chapterName} to turn errors into assured marks.`,
        difficultyTier: 'Medium',
        mode: 'practice',
        chapterScope: c2.chapterName,
        chapterIds: [c2.chapterId],
        questionIds: c2.missedQuestionIds.length > 0 ? c2.missedQuestionIds : undefined,
        questionCount: 10,
        timeLimitSec: estimateExamTimeSec(10, 'Medium', subject),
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
          id: `${prefix}-d3-t1`,
          label: `Quick 10-min recap of ${c3.shortName} ${formulaLabel}`,
          detail: `Review key patterns before starting the countdown clock.`,
          durationMin: 10,
          type: 'formula',
        },
        {
          id: `${prefix}-d3-t2`,
          label: `Take 14-question Timed Exam Sprint (-1/3 penalty)`,
          detail: `Skip uncertain traps immediately rather than guessing blindly.`,
          durationMin: 14,
          type: 'timed-test',
        },
        {
          id: `${prefix}-d3-t3`,
          label: `Audit all wrong & slow responses`,
          detail: `Inspect post-test Scorecard and note where time or accuracy leaked.`,
          durationMin: 12,
          type: 'review',
        },
      ],
      drillConfig: {
        id: `${prefix}-drill-day3-${c1.chapterId}-${c3.chapterId}`,
        subjectScope: subject,
        title: `Day 3 Timed Sprint — ${c1.shortName} & ${c3.shortName}`,
        subtitle: `14-question timed ${subjectName} test with -1/3 negative marking to lock in speed.`,
        difficultyTier: 'Medium',
        mode: 'exam',
        chapterScope: `${c1.shortName}, ${c3.shortName}`,
        chapterIds: [c1.chapterId, c3.chapterId],
        questionCount: 14,
        timeLimitSec: estimateExamTimeSec(14, 'Medium', subject),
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
          id: `${prefix}-d4-t1`,
          label: `Study ${c4.shortName} & ${c5.shortName} ${formulaLabel}`,
          detail: `Eliminate confusion across close sub-topics and edge cases.`,
          durationMin: 15,
          type: 'formula',
        },
        {
          id: `${prefix}-d4-t2`,
          label: `Solve 14 mixed-difficulty questions`,
          detail: `Combine Easy speed builders with Medium 2025–2026 shift questions.`,
          durationMin: 20,
          type: 'drill',
        },
        {
          id: `${prefix}-d4-t3`,
          label: `Download ${subjectName} Weak-Area Recovery PDF`,
          detail: `Keep your personalized offline revision guide handy for daily recaps.`,
          durationMin: 5,
          type: 'review',
        },
      ],
      drillConfig: {
        id: `${prefix}-drill-day4-${c4.chapterId}-${c5.chapterId}`,
        subjectScope: subject,
        title: `Day 4 Mixed Drill — ${c4.shortName} & ${c5.shortName}`,
        subtitle: `14-question combined ${subjectName} drill across secondary focus chapters.`,
        difficultyTier: 'Mixed',
        mode: 'practice',
        chapterScope: `${c4.shortName}, ${c5.shortName}`,
        chapterIds: [c4.chapterId, c5.chapterId],
        questionCount: 14,
        timeLimitSec: estimateExamTimeSec(14, 'Mixed', subject),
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
          id: `${prefix}-d5-t1`,
          label: `Review Hard / CBT-2 ${trickLabel}s`,
          detail: `Prepare for multi-step trap options frequently set in CBT-2 & JE shifts.`,
          durationMin: 15,
          type: 'formula',
        },
        {
          id: `${prefix}-d5-t2`,
          label: `Attempt 15-question High-Difficulty Timed Test`,
          detail: `Use two-pass CBT pacing: solve direct Qs first, flag lengthy ones for pass 2.`,
          durationMin: 16,
          type: 'timed-test',
        },
        {
          id: `${prefix}-d5-t3`,
          label: `Analyze time spent per question`,
          detail: `Spot any topic draining >75s without yielding a guaranteed mark.`,
          durationMin: 10,
          type: 'review',
        },
      ],
      drillConfig: {
        id: `${prefix}-drill-day5-escalation`,
        subjectScope: subject,
        title: `Day 5 ${subjectName} Escalation — ${weakestTier === 'Easy' ? 'Medium' : 'Hard'} Set`,
        subtitle: `15-question timed escalation drill to build CBT-2 & JE composure.`,
        difficultyTier: weakestTier === 'Easy' ? 'Medium' : 'Hard',
        mode: 'exam',
        chapterScope: `All ${totalChapters} ${subjectName} Chapters`,
        chapterIds: [],
        questionCount: 15,
        timeLimitSec: estimateExamTimeSec(15, weakestTier === 'Easy' ? 'Medium' : 'Hard', subject),
      },
    },
    {
      dayNumber: 6,
      dayLabel: 'Day 6',
      title: 'Error Log Revenge Drill (Missed Questions)',
      objective:
        allMissedQuestionIds.length > 0
          ? `Re-attempt your ${Math.min(18, allMissedQuestionIds.length)} previously wrong/skipped ${subjectName} questions until accuracy hits 95%+.`
          : `Consolidate top 4 high-weightage ${subjectName} chapters across Easy, Medium, and Hard levels.`,
      focusChapterIds: [c1.chapterId, c2.chapterId, c3.chapterId, c4.chapterId],
      focusChapterNames: [c1.shortName, c2.shortName, c3.shortName, c4.shortName],
      focusSubTopics: ['Previously Missed Questions', 'Negative-Mark Elimination'],
      targetDifficulty: 'Mixed',
      recommendedMode: 'practice',
      tasks: [
        {
          id: `${prefix}-d6-t1`,
          label: `Clear your ${subjectName} Error Log (${Math.max(12, Math.min(18, allMissedQuestionIds.length || 15))} Qs)`,
          detail: `Re-solve every previously missed or skipped question cleanly.`,
          durationMin: 22,
          type: 'drill',
        },
        {
          id: `${prefix}-d6-t2`,
          label: `Flash-review all ${totalChapters} chapter ${formulaLabel}`,
          detail: `1 minute per chapter to ensure zero blank-outs on exam day.`,
          durationMin: totalChapters,
          type: 'formula',
        },
        {
          id: `${prefix}-d6-t3`,
          label: `Zero-guesswork check`,
          detail: `Confirm you recognize recurring distractor traps across weak chapters.`,
          durationMin: 10,
          type: 'review',
        },
      ],
      drillConfig: {
        id: `${prefix}-drill-day6-error-log`,
        subjectScope: subject,
        title: `Day 6 ${subjectName} Error Log Revenge Drill`,
        subtitle:
          allMissedQuestionIds.length > 0
            ? `Direct re-test of your previously wrong and skipped ${subjectName} questions.`
            : `Mixed high-weightage consolidation drill across core ${subjectName} chapters.`,
        difficultyTier: 'Mixed',
        mode: 'practice',
        chapterScope: 'Error Log & Priority Chapters',
        chapterIds: [c1.chapterId, c2.chapterId, c3.chapterId, c4.chapterId],
        questionIds: allMissedQuestionIds.length > 0 ? allMissedQuestionIds.slice(0, 18) : undefined,
        questionCount: Math.max(12, Math.min(18, allMissedQuestionIds.length || 15)),
        timeLimitSec: estimateExamTimeSec(15, 'Mixed', subject),
      },
    },
    {
      dayNumber: 7,
      dayLabel: 'Day 7',
      title: `Full-Length ${subjectName} Benchmark Re-Assessment`,
      objective: `Measure your 7-day ${subjectName} score jump with a 25-question timed Mixed CBT exam (-1/3 negative marking).`,
      focusChapterIds: [],
      focusChapterNames: [`All ${totalChapters} ${subjectName} Chapters`],
      focusSubTopics: ['Full Exam Pacing', 'Score Improvement Verification'],
      targetDifficulty: 'Mixed',
      recommendedMode: 'exam',
      tasks: [
        {
          id: `${prefix}-d7-t1`,
          label: `Take 25-question Full ${subjectName} Benchmark Test`,
          detail: `Strict countdown with +1 / -1/3 official Railway marking.`,
          durationMin: Math.round(estimateExamTimeSec(25, 'Mixed', subject) / 60),
          type: 'timed-test',
        },
        {
          id: `${prefix}-d7-t2`,
          label: `Compare ${subjectName} Readiness Score vs. Day 1`,
          detail: `Verify weak chapters moved into Developing or Strong status.`,
          durationMin: 10,
          type: 'review',
        },
        {
          id: `${prefix}-d7-t3`,
          label: `Generate fresh Week 2 Weak-Area PDF`,
          detail: `Your 7-day schedule auto-updates immediately after submitting Day 7.`,
          durationMin: 5,
          type: 'review',
        },
      ],
      drillConfig: {
        id: `${prefix}-drill-day7-benchmark`,
        subjectScope: subject,
        title: `Day 7 Full ${subjectName} CBT Benchmark Test`,
        subtitle: `25-question timed full-syllabus ${subjectName} re-assessment across Easy, Medium & Hard tiers.`,
        difficultyTier: 'Mixed',
        mode: 'exam',
        chapterScope: `All ${totalChapters} ${subjectName} Chapters`,
        chapterIds: [],
        questionCount: 25,
        timeLimitSec: estimateExamTimeSec(25, 'Mixed', subject),
      },
    },
  ];

  return days;
}
