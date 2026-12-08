import React, { useMemo, useState } from 'react';
import {
  Play,
  Clock,
  BookOpenCheck,
  Target,
  SlidersHorizontal,
  ShieldCheck,
  Gauge,
  Flame,
  Eye,
  Trash2,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import { CHAPTERS } from '../data';
import {
  MathQuestion,
  TestAttemptRecord,
  TestDifficultyTier,
  TestLaunchConfig,
  TestMode,
  WeaknessDiagnosticReport,
} from '../types/exam';
import {
  CURATED_TESTS,
  buildLaunchConfigFromTemplate,
  estimateExamTimeSec,
} from '../utils/testBuilder';
import { AccountSyncBar } from './AccountSyncBar';

interface MockTestHubSectionProps {
  questions: MathQuestion[];
  attempts: TestAttemptRecord[];
  weaknessReport: WeaknessDiagnosticReport;
  onStartTest: (config: TestLaunchConfig, offsetSeed?: number) => void;
  onReviewAttempt: (attempt: TestAttemptRecord) => void;
  onDeleteAttempt: (attemptId: string) => void;
  onOpenWeaknessPlan: () => void;
}

export const MockTestHubSection: React.FC<MockTestHubSectionProps> = ({
  questions,
  attempts,
  weaknessReport,
  onStartTest,
  onReviewAttempt,
  onDeleteAttempt,
  onOpenWeaknessPlan,
}) => {
  const [selectedMode, setSelectedMode] = useState<TestMode>('exam');
  const [customTier, setCustomTier] = useState<TestDifficultyTier>('Mixed');
  const [customChapterId, setCustomChapterId] = useState<string>('all');
  const [customCount, setCustomCount] = useState<number>(20);

  const tierCounts = useMemo(() => {
    const easy = questions.filter((q) => q.difficulty === 'Easy').length;
    const medium = questions.filter((q) => q.difficulty === 'Moderate').length;
    const hard = questions.filter((q) => q.difficulty === 'Challenging').length;
    return { easy, medium, hard, total: questions.length };
  }, [questions]);

  const sections = useMemo(
    () => [
      {
        tier: 'Easy' as const,
        heading: 'Easy Tests — Foundation & Speed',
        description:
          'Direct formula questions and high-frequency CBT-1 warmups to build 90%+ accuracy and sub-45s solving rhythm.',
        countText: `${tierCounts.easy} Easy questions in bank`,
        accentText: 'text-[#047857]',
        borderHover: 'hover:border-emerald-300',
        Icon: ShieldCheck,
        tests: CURATED_TESTS.filter((t) => t.tier === 'Easy'),
      },
      {
        tier: 'Medium' as const,
        heading: 'Medium Tests — RRB CBT-1 Standard',
        description:
          'Exact 2025–2026 NTPC, ALP, Technician & Group D shift difficulty with multi-step arithmetic and advance math.',
        countText: `${tierCounts.medium} Medium questions in bank`,
        accentText: 'text-[#B45309]',
        borderHover: 'hover:border-amber-300',
        Icon: Gauge,
        tests: CURATED_TESTS.filter((t) => t.tier === 'Medium'),
      },
      {
        tier: 'Hard' as const,
        heading: 'Hard Tests — CBT-2 / JE Rank-Decider',
        description:
          'Challenging multi-concept problems (Installments, Alternate Pipes, Frustum, Remainder, Tangents) for top-1% scores.',
        countText: `${tierCounts.hard} Hard questions in bank`,
        accentText: 'text-rose-700',
        borderHover: 'hover:border-rose-300',
        Icon: Flame,
        tests: CURATED_TESTS.filter((t) => t.tier === 'Hard'),
      },
    ],
    [tierCounts]
  );

  const handleLaunchCustom = () => {
    const ch = CHAPTERS.find((c) => c.id === customChapterId);
    const chapterIds = ch ? [ch.id] : [];
    const chapterScope = ch ? ch.name : 'All 16 Chapters';
    const config: TestLaunchConfig = {
      id: `custom-${customTier.toLowerCase()}-${customChapterId}-${Date.now()}`,
      title: `Custom ${customTier} Test — ${ch ? ch.shortName : 'Full Syllabus'}`,
      subtitle: `${customCount}-question ${selectedMode === 'exam' ? 'Timed RRB Exam (-1/3 penalty)' : 'Untimed Practice'} session.`,
      difficultyTier: customTier,
      mode: selectedMode,
      chapterScope,
      chapterIds,
      questionCount: customCount,
      timeLimitSec: estimateExamTimeSec(customCount, customTier),
    };
    onStartTest(config, Math.floor(Math.random() * 5));
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <AccountSyncBar />

      {/* Page Header & Performance Strip */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#1D4ED8] mb-1.5">
            2025–2026 RRB CBT Test Center · {tierCounts.total} Verified Questions
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Practice Mock Tests by Difficulty
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            Take structured Easy, Medium, and Hard tests with authentic Railway CBT navigation. Every submitted test updates your weakness diagnosis and 7-day study plan automatically.
          </p>
        </div>

        {/* Readiness Summary Link */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-5 shrink-0">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Diagnostic Readiness
            </p>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                {weaknessReport.totalTestsTaken > 0 ? `${weaknessReport.readinessScore}/100` : '--'}
              </span>
              <span className="text-xs font-medium text-slate-600">
                {weaknessReport.readinessLabel}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenWeaknessPlan}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <TrendingUp className="w-3.5 h-3.5" />
            Weakness & Plan
          </button>
        </div>
      </div>

      {/* Mode Selector Bar */}
      <div className="mt-6 bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Select Test Taking Mode</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Applies to all Easy, Medium, Hard, and Custom tests launched below.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setSelectedMode('exam')}
            className={`text-left px-4 py-2.5 rounded-lg border transition-all cursor-pointer ${
              selectedMode === 'exam'
                ? 'border-[#1D4ED8] bg-blue-50/70'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
              <Clock className={`w-4 h-4 ${selectedMode === 'exam' ? 'text-[#1D4ED8]' : 'text-slate-400'}`} />
              Timed RRB Exam Mode
            </div>
            <p className="text-[11px] text-slate-600 mt-0.5">
              Live countdown · +1 correct · -1/3 negative marking
            </p>
          </button>

          <button
            type="button"
            onClick={() => setSelectedMode('practice')}
            className={`text-left px-4 py-2.5 rounded-lg border transition-all cursor-pointer ${
              selectedMode === 'practice'
                ? 'border-[#047857] bg-emerald-50/70'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
              <BookOpenCheck className={`w-4 h-4 ${selectedMode === 'practice' ? 'text-[#047857]' : 'text-slate-400'}`} />
              Untimed Practice Mode
            </div>
            <p className="text-[11px] text-slate-600 mt-0.5">
              No negative penalty · Optional instant Check Answer
            </p>
          </button>
        </div>
      </div>

      {/* Quick Targeted Weakness Drill Banner (when tests have been taken) */}
      {weaknessReport.totalTestsTaken > 0 && weaknessReport.topWeakChapters.length > 0 && (
        <div className="mt-6 bg-white border border-rose-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-700">
              <Target className="w-4 h-4" />
              Recommended Next Drill Based on Your Weaknesses
            </div>
            <p className="text-sm font-bold text-slate-900 mt-1">
              {weaknessReport.sevenDayPlan[0].title}
            </p>
            <p className="text-xs text-slate-600 mt-0.5">
              {weaknessReport.sevenDayPlan[0].objective}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onStartTest(weaknessReport.sevenDayPlan[0].drillConfig, 0)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-rose-700 text-white text-xs font-semibold hover:bg-rose-800 transition-colors shrink-0 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            Launch Weakness Drill
          </button>
        </div>
      )}

      {/* EASY / MEDIUM / HARD TEST SECTIONS */}
      <div className="mt-8 space-y-10">
        {sections.map((sec) => {
          const SectionIcon = sec.Icon;
          return (
            <div key={sec.tier}>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-4">
                <div>
                  <div className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider ${sec.accentText}`}>
                    <SectionIcon className="w-4 h-4" />
                    {sec.tier} Section · {sec.countText}
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 mt-0.5">{sec.heading}</h2>
                  <p className="text-xs text-slate-600 mt-0.5">{sec.description}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {sec.tests.map((tpl) => (
                  <div
                    key={tpl.id}
                    className={`bg-white border border-slate-200 ${sec.borderHover} rounded-xl p-5 flex flex-col justify-between transition-colors`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-500">
                        <span className={`font-semibold ${sec.accentText}`}>{tpl.tier.toUpperCase()}</span>
                        <span>
                          {tpl.questionCount} Qs ·{' '}
                          {selectedMode === 'exam'
                            ? `${Math.round(tpl.examTimeSec / 60)} Min`
                            : 'Untimed'}
                        </span>
                      </div>

                      <h3 className="text-sm font-bold text-slate-900 mt-2 leading-snug">
                        {tpl.title}
                      </h3>
                      <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                        {tpl.subtitle}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-3">
                        Scope: <span className="font-medium text-slate-700">{tpl.chapterScope}</span>
                      </p>
                    </div>

                    <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-slate-500">
                        {selectedMode === 'exam' ? '+1 / -0.33 Marking' : 'Instant Check On'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onStartTest(
                            buildLaunchConfigFromTemplate(tpl, selectedMode),
                            tpl.offsetSeed
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-blue-800 transition-colors cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Start Test
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* CUSTOM TEST BUILDER */}
      <div className="mt-10 bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
          <SlidersHorizontal className="w-4 h-4" />
          Custom Test Generator
        </div>
        <h2 className="text-lg font-bold text-slate-900 mt-1">
          Build Your Own Chapter or Mixed Mock Test
        </h2>
        <p className="text-xs text-slate-600 mt-0.5">
          Combine any difficulty tier with a single chapter or all 16 chapters to target specific 2025–2026 RRB shift topics.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Difficulty Tier
            </label>
            <select
              value={customTier}
              onChange={(e) => setCustomTier(e.target.value as TestDifficultyTier)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="Easy">Easy (Foundation)</option>
              <option value="Medium">Medium (CBT-1 Standard)</option>
              <option value="Hard">Hard (CBT-2 / JE)</option>
              <option value="Mixed">Mixed (All Levels)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Chapter Scope
            </label>
            <select
              value={customChapterId}
              onChange={(e) => setCustomChapterId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All 16 Chapters (Balanced)</option>
              {CHAPTERS.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  Ch {String(ch.order).padStart(2, '0')} — {ch.shortName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Question Count
            </label>
            <select
              value={customCount}
              onChange={(e) => setCustomCount(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value={10}>10 Questions</option>
              <option value={15}>15 Questions</option>
              <option value={20}>20 Questions</option>
              <option value={25}>25 Questions</option>
              <option value={30}>30 Questions</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={handleLaunchCustom}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Launch Custom Test
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* RECENT TEST ATTEMPTS TABLE */}
      <div className="mt-10 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Your Completed Tests</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {attempts.length === 0
                ? 'Complete any Easy, Medium, or Hard test above to unlock personalized weakness diagnostics.'
                : `Showing ${attempts.length} recorded ${attempts.length === 1 ? 'attempt' : 'attempts'}. Click Review to inspect solutions & timing.`}
            </p>
          </div>
          {attempts.length > 0 && (
            <button
              type="button"
              onClick={onOpenWeaknessPlan}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              Open Full Weakness Report
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {attempts.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3">Test Name</th>
                  <th className="px-4 py-3">Tier & Mode</th>
                  <th className="px-4 py-3">Net Score</th>
                  <th className="px-4 py-3">Accuracy</th>
                  <th className="px-4 py-3">Avg / Q</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {attempts.map((a) => {
                  const dateStr = new Date(a.createdAtMs).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  });
                  return (
                    <tr key={a.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900 text-sm">{a.title}</p>
                        <p className="text-xs text-slate-500">
                          {a.correct} Correct · {a.wrong} Wrong · {a.skipped} Skipped
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-700 whitespace-nowrap">
                        <span className="font-semibold">{a.difficultyTier}</span> ·{' '}
                        {a.mode === 'exam' ? 'Exam (-1/3)' : 'Practice'}
                      </td>
                      <td className="px-4 py-3.5 font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                        {a.netScore.toFixed(2)} / {a.maxScore}
                      </td>
                      <td className="px-4 py-3.5 font-mono font-semibold tabular-nums whitespace-nowrap">
                        <span
                          className={
                            a.accuracyPct >= 75
                              ? 'text-[#047857]'
                              : a.accuracyPct >= 55
                                ? 'text-[#B45309]'
                                : 'text-rose-700'
                          }
                        >
                          {a.accuracyPct}%
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {a.avgTimePerQSec}s
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                        {dateStr}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onReviewAttempt(a)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Review
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteAttempt(a.id)}
                            className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            aria-label="Delete attempt"
                            title="Delete attempt"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};
