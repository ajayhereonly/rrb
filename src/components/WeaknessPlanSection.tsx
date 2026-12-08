import React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Play,
  Target,
  TrendingUp,
  CheckSquare,
  Square,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import {
  MasteryStatus,
  TestLaunchConfig,
  WeaknessDiagnosticReport,
} from '../types/exam';
import { estimateExamTimeSec } from '../utils/testBuilder';
import { AccountSyncBar } from './AccountSyncBar';

interface WeaknessPlanSectionProps {
  report: WeaknessDiagnosticReport;
  completedPlanTasks: string[];
  onTogglePlanTask: (taskId: string) => void;
  onStartDrill: (config: TestLaunchConfig) => void;
  onDownloadRecoveryPdf: () => void;
  onOpenMockTests: () => void;
}

function statusDisplay(status: MasteryStatus): {
  textClass: string;
  label: string;
} {
  switch (status) {
    case 'Critical Weakness':
      return { textClass: 'text-rose-700 font-bold', label: 'Critical Weakness' };
    case 'Needs Speed & Accuracy':
      return { textClass: 'text-[#B45309] font-semibold', label: 'Needs Speed & Accuracy' };
    case 'Developing':
      return { textClass: 'text-[#1D4ED8] font-semibold', label: 'Developing' };
    case 'Strong':
      return { textClass: 'text-[#047857] font-bold', label: 'Strong' };
    default:
      return { textClass: 'text-slate-400 font-medium', label: 'Not Tested Yet' };
  }
}

export const WeaknessPlanSection: React.FC<WeaknessPlanSectionProps> = ({
  report,
  completedPlanTasks,
  onTogglePlanTask,
  onStartDrill,
  onDownloadRecoveryPdf,
  onOpenMockTests,
}) => {
  const totalPlanTasks = report.sevenDayPlan.reduce((sum, d) => sum + d.tasks.length, 0);
  const donePlanTasks = report.sevenDayPlan.reduce(
    (sum, d) => sum + d.tasks.filter((t) => completedPlanTasks.includes(t.id)).length,
    0
  );
  const planProgressPct =
    totalPlanTasks > 0 ? Math.round((donePlanTasks / totalPlanTasks) * 100) : 0;

  const handleLaunchChapterDrill = (chapterId: string, chapterName: string, missedIds: string[]) => {
    const config: TestLaunchConfig = {
      id: `weak-ch-${chapterId}-${Date.now()}`,
      title: `Targeted Chapter Drill — ${chapterName}`,
      subtitle: 'Focused untimed recovery drill prioritizing your missed & weak concepts.',
      difficultyTier: 'Mixed',
      mode: 'practice',
      chapterScope: chapterName,
      chapterIds: [chapterId],
      questionIds: missedIds.length > 0 ? missedIds : undefined,
      questionCount: 12,
      timeLimitSec: estimateExamTimeSec(12, 'Medium'),
    };
    onStartDrill(config);
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <AccountSyncBar />

      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#1D4ED8] mb-1.5">
            Automated Weakness Diagnostics & Score Recovery
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Your Weaknesses & Daily 7-Day Study Plan
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            {report.totalTestsTaken > 0
              ? `Diagnosed across ${report.totalTestsTaken} completed ${report.totalTestsTaken === 1 ? 'test' : 'tests'} (${report.totalQuestionsSolved} questions). Every new mock test automatically recalculates your weak chapters and daily schedule.`
              : 'Take your first Easy, Medium, or Hard mock test to populate live chapter diagnostics. Below is your baseline high-weightage 7-day starter roadmap.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onDownloadRecoveryPdf}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-blue-800 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download Weak-Area PDF
          </button>
          <button
            type="button"
            onClick={() => onStartDrill(report.sevenDayPlan[0].drillConfig)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            Start Day 1 Drill
          </button>
        </div>
      </div>

      {/* Empty State Prompt if 0 Tests Taken */}
      {report.totalTestsTaken === 0 && (
        <div className="mt-6 bg-white border border-blue-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-[#1D4ED8] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Take One Diagnostic Test to Personalize Your Weakness Report
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Start with an Easy, Medium, or Hard mock test to measure your exact chapter accuracy, negative mark loss, and solving speed per question.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenMockTests}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-blue-800 shrink-0 cursor-pointer"
          >
            Go to Mock Tests
          </button>
        </div>
      )}

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Exam Readiness
          </p>
          <p className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-1">
            {report.totalTestsTaken > 0 ? `${report.readinessScore}/100` : '--'}
          </p>
          <p className="text-xs text-slate-600 mt-1">{report.readinessLabel}</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Overall Accuracy
          </p>
          <p className="text-2xl font-bold font-mono text-[#047857] tabular-nums mt-1">
            {report.totalTestsTaken > 0 ? `${report.overallAccuracyPct}%` : '--'}
          </p>
          <p className="text-xs text-slate-600 mt-1">
            {report.totalQuestionsSolved} questions solved
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Avg Solving Pace
          </p>
          <p className="text-2xl font-bold font-mono text-slate-900 tabular-nums mt-1">
            {report.totalTestsTaken > 0 ? `${report.overallAvgTimeSec}s` : '--'}
          </p>
          <p className="text-xs text-slate-600 mt-1">RRB CBT target: &lt; 55s / Q</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Negative Marks Lost
          </p>
          <p className="text-2xl font-bold font-mono text-rose-700 tabular-nums mt-1">
            {report.totalTestsTaken > 0 ? `-${report.totalNegativeMarksLost}` : '0.00'}
          </p>
          <p className="text-xs text-slate-600 mt-1">
            From -1/3 timed exam errors
          </p>
        </div>
      </div>

      {/* Difficulty Readiness + Score Progression Row */}
      {report.totalTestsTaken > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mt-6">
          {/* Difficulty Tier Breakdown */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="text-sm font-bold text-slate-900">
              Difficulty Tier Readiness (Easy / Medium / Hard)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 mb-4">
              Identify whether errors happen on foundational Easy questions or high-difficulty CBT-2 problems.
            </p>

            <div className="space-y-4">
              {report.difficultyBreakdown.map((d) => {
                const barColor =
                  d.tier === 'Easy'
                    ? 'bg-emerald-600'
                    : d.tier === 'Medium'
                      ? 'bg-amber-500'
                      : 'bg-rose-600';
                return (
                  <div key={d.tier}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-bold text-slate-900">{d.tier} Questions</span>
                      <span className="font-mono text-slate-600 tabular-nums">
                        {d.seen > 0
                          ? `${d.accuracyPct}% acc · ${d.avgTimeSec}s/Q · ${d.correct}/${d.seen}`
                          : 'Not attempted yet'}
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor}`}
                        style={{ width: `${d.seen > 0 ? Math.max(4, d.accuracyPct) : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Score Progression Chart */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Accuracy & Net Score Progression
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Chronological trend across your recent mock tests.
                </p>
              </div>
              <TrendingUp className="w-4 h-4 text-[#1D4ED8]" />
            </div>

            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={report.scoreProgression}
                  margin={{ top: 8, right: 16, left: -12, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip
                    formatter={(value, name) => {
                      const num = Number(value ?? 0);
                      return [
                        `${num}%`,
                        name === 'accuracyPct' ? 'Accuracy %' : 'Net Score %',
                      ];
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="accuracyPct"
                    stroke="#047857"
                    strokeWidth={2.5}
                    dot={{ r: 3.5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="netScorePct"
                    stroke="#1D4ED8"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Exact Weak Sub-Topics Panel */}
      {report.topWeakSubTopics.length > 0 && (
        <div className="mt-6 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-700">
            <AlertTriangle className="w-4 h-4" />
            Exact Weak Sub-Topics Diagnosed
          </div>
          <h2 className="text-base font-bold text-slate-900 mt-1">
            Specific Question Types Costing You Marks
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mt-4">
            {report.topWeakSubTopics.slice(0, 6).map((sub) => (
              <div
                key={`${sub.chapterId}-${sub.subTopic}`}
                className="border border-slate-200 rounded-lg p-3.5 flex flex-col justify-between"
              >
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    {sub.chapterName}
                  </p>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">{sub.subTopic}</p>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs font-mono">
                  <span className="text-rose-700 font-semibold">
                    {sub.wrongOrSkipped}/{sub.seen} missed
                  </span>
                  <span className="text-slate-500">{sub.avgTimeSec}s avg</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* DAILY 7-DAY RECOVERY STUDY PLAN */}
      <div className="mt-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
              <Target className="w-4 h-4" />
              Daily Action Schedule · Synced Checklist
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-0.5">
              Your Personalized 7-Day Recovery Plan
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Check off tasks as you finish each day and launch the built-in targeted drill directly from every day card.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 min-w-[210px]">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1.5">
              <span>7-Day Plan Progress</span>
              <span className="font-mono text-[#1D4ED8]">
                {donePlanTasks}/{totalPlanTasks} ({planProgressPct}%)
              </span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#1D4ED8] rounded-full transition-all"
                style={{ width: `${planProgressPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {report.sevenDayPlan.map((day) => {
            const dayDoneCount = day.tasks.filter((t) =>
              completedPlanTasks.includes(t.id)
            ).length;
            const isDayComplete = dayDoneCount === day.tasks.length;

            return (
              <div
                key={day.dayNumber}
                className={`bg-white border rounded-xl p-5 flex flex-col justify-between ${
                  isDayComplete ? 'border-emerald-300 bg-emerald-50/20' : 'border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-bold uppercase tracking-wider text-[#1D4ED8]">
                      {day.dayLabel} · {day.targetDifficulty} ·{' '}
                      {day.recommendedMode === 'exam' ? 'Timed Exam' : 'Untimed Practice'}
                    </span>
                    <span className="font-mono text-slate-500">
                      {dayDoneCount}/{day.tasks.length} done
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 mt-1.5">{day.title}</h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {day.objective}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-2">
                    Focus: <span className="font-semibold text-slate-700">{day.focusSubTopics.join(' · ')}</span>
                  </p>

                  <div className="mt-4 space-y-2">
                    {day.tasks.map((task) => {
                      const checked = completedPlanTasks.includes(task.id);
                      return (
                        <button
                          key={task.id}
                          type="button"
                          onClick={() => onTogglePlanTask(task.id)}
                          className={`w-full text-left p-2.5 rounded-lg border transition-colors flex items-start gap-2.5 cursor-pointer ${
                            checked
                              ? 'border-emerald-200 bg-emerald-50/60'
                              : 'border-slate-100 bg-slate-50/60 hover:border-slate-300'
                          }`}
                        >
                          {checked ? (
                            <CheckSquare className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`text-xs font-semibold ${
                                  checked ? 'line-through text-slate-500' : 'text-slate-900'
                                }`}
                              >
                                {task.label}
                              </span>
                              <span className="text-[11px] font-mono text-slate-400 shrink-0">
                                {task.durationMin}m
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 mt-0.5">{task.detail}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {day.drillConfig.questionCount} targeted Qs
                  </span>
                  <button
                    type="button"
                    onClick={() => onStartDrill(day.drillConfig)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Start {day.dayLabel} Drill
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* FULL 16-CHAPTER MASTERY DIAGNOSTIC TABLE */}
      <div className="mt-10 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              All 16 Chapters — Mastery & Weakness Matrix
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Click Drill on any weak or untested chapter to launch a targeted 12-question practice session.
            </p>
          </div>
          <BookOpen className="w-4 h-4 text-slate-400" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider">
                <th className="px-5 py-3 font-semibold">Chapter</th>
                <th className="px-4 py-3 font-semibold">Seen</th>
                <th className="px-4 py-3 font-semibold">Accuracy</th>
                <th className="px-4 py-3 font-semibold">Avg Time</th>
                <th className="px-4 py-3 font-semibold">Neg Lost</th>
                <th className="px-4 py-3 font-semibold">Diagnostic Status</th>
                <th className="px-5 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {report.chapterDiagnostics.map((ch) => {
                const st = statusDisplay(ch.status);
                return (
                  <tr key={ch.chapterId} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-900">
                        Ch {String(ch.chapterOrder).padStart(2, '0')} · {ch.shortName}
                      </p>
                      <p className="text-[11px] text-slate-500">{ch.priorityTier} RRB Weightage</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-700 tabular-nums">
                      {ch.seen}
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold tabular-nums">
                      {ch.seen > 0 ? `${ch.accuracyPct}%` : '-'}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-600 tabular-nums">
                      {ch.seen > 0 ? `${ch.avgTimeSec}s` : '-'}
                    </td>
                    <td className="px-4 py-3 font-mono text-rose-700 tabular-nums">
                      {ch.negativeMarksLost > 0 ? `-${ch.negativeMarksLost}` : '-'}
                    </td>
                    <td className={`px-4 py-3 ${st.textClass}`}>
                      <span className="inline-flex items-center gap-1.5">
                        {ch.status === 'Strong' && <CheckCircle2 className="w-3.5 h-3.5" />}
                        {ch.status === 'Critical Weakness' && (
                          <AlertTriangle className="w-3.5 h-3.5" />
                        )}
                        {st.label}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          handleLaunchChapterDrill(
                            ch.chapterId,
                            ch.chapterName,
                            ch.missedQuestionIds
                          )
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        <Play className="w-3 h-3" />
                        Drill
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
