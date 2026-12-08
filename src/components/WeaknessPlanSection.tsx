import React from 'react';
import {
  ChapterDiagnostic,
  MasteryStatus,
  SubjectId,
  TestLaunchConfig,
  WeaknessDiagnosticReport,
} from '../types/exam';
import { SUBJECTS, SUBJECT_MAP } from '../data';
import { estimateExamTimeSec } from '../utils/testBuilder';
import { SubjectSwitcher } from './SubjectSwitcher';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  AlertTriangle,
  CheckCircle2,
  Play,
  FileDown,
  Calendar,
  BookOpen,
  Clock,
  Target,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';

interface WeaknessPlanSectionProps {
  activeSubject: SubjectId;
  onChangeSubject: (subject: SubjectId) => void;
  allSubjectReports: Record<SubjectId, WeaknessDiagnosticReport>;
  completedTaskIds: string[];
  onToggleTask: (taskId: string) => void;
  onStartTest: (config: TestLaunchConfig, offsetSeed?: number) => void;
  onDownloadWeakPdf: (subject: SubjectId) => void;
  onOpenChapterBank: (chapterId: string) => void;
  pdfBusy: boolean;
}

function getStatusColor(status: MasteryStatus): string {
  switch (status) {
    case 'Critical Weakness':
      return 'text-[#DC2626]';
    case 'Needs Speed & Accuracy':
      return 'text-[#C2410C]';
    case 'Developing':
      return 'text-[#B45309]';
    case 'Strong':
      return 'text-[#15803D]';
    default:
      return 'text-[#64748B]';
  }
}

export const WeaknessPlanSection: React.FC<WeaknessPlanSectionProps> = ({
  activeSubject,
  onChangeSubject,
  allSubjectReports,
  completedTaskIds,
  onToggleTask,
  onStartTest,
  onDownloadWeakPdf,
  onOpenChapterBank,
  pdfBusy,
}) => {
  const report = allSubjectReports[activeSubject];
  const subjectMeta = SUBJECT_MAP[activeSubject];
  const completedSet = new Set(completedTaskIds);
  const totalPlanTasks = report.sevenDayPlan.reduce((s, d) => s + d.tasks.length, 0);
  const donePlanTasks = report.sevenDayPlan.reduce(
    (s, d) => s + d.tasks.filter((t) => completedSet.has(t.id)).length,
    0
  );

  const handleLaunchChapterDrill = (ch: ChapterDiagnostic) => {
    const config: TestLaunchConfig = {
      id: `chapter-fix-${ch.chapterId}-${Date.now()}`,
      subjectScope: activeSubject,
      title: `Weak-Chapter Drill — ${ch.chapterName}`,
      subtitle: `Targeted 12-question ${subjectMeta.shortName} practice drill prioritizing your missed questions in ${ch.shortName}.`,
      difficultyTier: 'Mixed',
      mode: 'practice',
      chapterScope: `Ch. ${ch.chapterOrder}: ${ch.shortName}`,
      chapterIds: [ch.chapterId],
      questionIds: ch.missedQuestionIds.slice(0, 12),
      questionCount: 12,
      timeLimitSec: estimateExamTimeSec(12, 'Medium', activeSubject),
    };
    onStartTest(config, 0);
  };

  return (
    <div className="space-y-8">
      {/* Subject Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SubjectSwitcher
          variant="three"
          value={activeSubject}
          onChange={onChangeSubject}
        />
        <span className="text-xs text-[#64748B]">
          Includes responses from both single-subject & combined 3-subject CBT mocks
        </span>
      </div>

      {/* 3-Subject Readiness Overview Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {SUBJECTS.map((subj) => {
          const rep = allSubjectReports[subj.id];
          const isSelected = subj.id === activeSubject;
          return (
            <button
              key={subj.id}
              type="button"
              onClick={() => onChangeSubject(subj.id)}
              className={`text-left rounded-xl p-4 border transition-all ${
                isSelected
                  ? 'bg-white border-[#0F172A] shadow-xs'
                  : 'bg-white border-[#E2E8F0] hover:border-[#CBD5E1]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-xs font-bold uppercase tracking-wider ${subj.accentTextClass}`}>
                  {subj.name}
                </span>
                <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                  {rep.totalTestsTaken} {rep.totalTestsTaken === 1 ? 'test' : 'tests'}
                </span>
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="font-mono text-2xl font-bold text-[#0F172A] tabular-nums">
                  {rep.totalQuestionsSolved > 0 ? `${rep.readinessScore}/100` : '—'}
                </span>
                <span className="font-mono text-xs font-semibold text-[#475569] tabular-nums">
                  {rep.totalQuestionsSolved > 0
                    ? `${rep.overallAccuracyPct}% acc · ${rep.totalQuestionsSolved} Qs`
                    : 'Not attempted yet'}
                </span>
              </div>
              <div className="mt-1 text-[11px] text-[#64748B]">
                {rep.topWeakChapters.length > 0
                  ? `Top focus: ${rep.topWeakChapters[0].shortName}`
                  : rep.readinessLabel}
              </div>
            </button>
          );
        })}
      </div>

      {/* Diagnostic Header */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          <div>
            <div className={`text-xs font-semibold uppercase tracking-wider mb-1.5 ${subjectMeta.accentTextClass}`}>
              {subjectMeta.name} · Personalized Performance Diagnostics
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
              {subjectMeta.name} Weaknesses & 7-Day Recovery Plan
            </h1>
            <p className="text-sm text-[#475569] mt-2 max-w-2xl leading-relaxed">
              Automatically computed from your {subjectMeta.name} responses across subject mocks and
              combined 3-subject CBT tests — pinpointing weak chapters, sub-topics, negative marks
              lost, and difficulty bottlenecks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={pdfBusy}
              onClick={() => onDownloadWeakPdf(activeSubject)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B] disabled:opacity-60 transition-colors"
            >
              <FileDown className="w-4 h-4" />
              {pdfBusy ? 'Generating PDF...' : `Download ${subjectMeta.shortName} Weak-Area PDF`}
            </button>
          </div>
        </div>

        {/* Readiness KPI Row */}
        <div className="mt-6 pt-6 border-t border-[#E2E8F0] grid grid-cols-2 sm:grid-cols-4 gap-5">
          <div>
            <div className="text-[11px] font-medium text-[#64748B]">
              {subjectMeta.shortName} Readiness Score
            </div>
            <div className="font-mono text-2xl font-bold text-[#0F172A] mt-0.5 tabular-nums">
              {report.totalQuestionsSolved > 0 ? `${report.readinessScore}/100` : '—'}
            </div>
            <div className="text-[11px] text-[#475569] mt-0.5">{report.readinessLabel}</div>
          </div>

          <div>
            <div className="text-[11px] font-medium text-[#64748B]">Overall Accuracy</div>
            <div className="font-mono text-2xl font-bold text-[#0F172A] mt-0.5 tabular-nums">
              {report.totalQuestionsSolved > 0 ? `${report.overallAccuracyPct}%` : '—'}
            </div>
            <div className="text-[11px] text-[#64748B] mt-0.5 font-mono tabular-nums">
              {report.totalQuestionsSolved} Qs across {report.totalTestsTaken} tests
            </div>
          </div>

          <div>
            <div className="text-[11px] font-medium text-[#64748B]">Avg Speed & Penalty</div>
            <div className="font-mono text-2xl font-bold text-[#0F172A] mt-0.5 tabular-nums">
              {report.totalQuestionsSolved > 0 ? `${report.overallAvgTimeSec}s` : '—'}
            </div>
            <div className="text-[11px] text-[#DC2626] mt-0.5 font-mono tabular-nums">
              -{report.totalNegativeMarksLost.toFixed(2)} marks lost to wrong guesses
            </div>
          </div>

          <div>
            <div className="text-[11px] font-medium text-[#64748B]">7-Day Plan Progress</div>
            <div className="font-mono text-2xl font-bold text-[#1D4ED8] mt-0.5 tabular-nums">
              {donePlanTasks}/{totalPlanTasks}
            </div>
            <div className="text-[11px] text-[#64748B] mt-0.5">Checklist tasks completed</div>
          </div>
        </div>
      </div>

      {/* Top Weaknesses + Difficulty Tier Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Priority Weak Chapters & Sub-Topics */}
        <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#DC2626]" />
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                Priority Weak Chapters ({subjectMeta.shortName})
              </h2>
            </div>
            <span className="text-xs text-[#64748B]">Ranked by error rate & exam weight</span>
          </div>

          {report.topWeakChapters.length === 0 ? (
            <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-5 text-xs text-[#475569]">
              Complete at least one {subjectMeta.name} mock test (or a Combined 3-Subject CBT mock)
              to diagnose your personal weak chapters. Until then, the 7-day plan below targets the
              highest-weightage 2025–2026 {subjectMeta.name} chapters.
            </div>
          ) : (
            <div className="divide-y divide-[#F1F5F9]">
              {report.topWeakChapters.map((ch) => (
                <div
                  key={ch.chapterId}
                  className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-[#0F172A]">
                        Ch. {ch.chapterOrder}: {ch.chapterName}
                      </span>
                      <span className={`text-[11px] font-semibold ${getStatusColor(ch.status)}`}>
                        · {ch.status}
                      </span>
                    </div>
                    <div className="text-xs text-[#64748B] mt-1 font-mono tabular-nums">
                      Accuracy: {ch.accuracyPct}% · Wrong: {ch.wrong} · Skipped: {ch.skipped} · Avg{' '}
                      {ch.avgTimeSec}s/Q
                    </div>
                    {ch.weakSubTopics.length > 0 && (
                      <div className="text-[11px] text-[#475569] mt-1">
                        Weak sub-topics:{' '}
                        <span className="font-medium text-[#0F172A]">
                          {ch.weakSubTopics
                            .slice(0, 3)
                            .map((s) => s.subTopic)
                            .join(', ')}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenChapterBank(ch.chapterId)}
                      className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC]"
                    >
                      {subjectMeta.formulaLabel}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLaunchChapterDrill(ch)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-[#1E40AF]"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      Fix Drill
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Weak Sub-Topics List */}
          {report.topWeakSubTopics.length > 0 && (
            <div className="pt-4 border-t border-[#E2E8F0]">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-2.5">
                Recurring Sub-Topic Errors
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {report.topWeakSubTopics.slice(0, 6).map((st) => (
                  <div
                    key={`${st.chapterId}-${st.subTopic}`}
                    className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[#0F172A] truncate">{st.subTopic}</div>
                      <div className="text-[11px] text-[#64748B] truncate">{st.chapterName}</div>
                    </div>
                    <div className="text-right font-mono shrink-0 tabular-nums">
                      <div className="font-bold text-[#DC2626]">{st.accuracyPct}%</div>
                      <div className="text-[10px] text-[#64748B]">
                        {st.wrongOrSkipped} missed
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Difficulty Tier Breakdown + Score Trend */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-[#1D4ED8]" />
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                Easy vs Medium vs Hard Accuracy
              </h2>
            </div>

            <div className="space-y-3.5">
              {report.difficultyBreakdown.map((d) => {
                const barColor =
                  d.tier === 'Easy'
                    ? 'bg-[#16A34A]'
                    : d.tier === 'Medium'
                      ? 'bg-[#2563EB]'
                      : 'bg-[#DC2626]';
                return (
                  <div key={d.tier}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold text-[#0F172A]">{d.tier} Level</span>
                      <span className="font-mono text-[#475569] tabular-nums">
                        {d.seen > 0
                          ? `${d.accuracyPct}% (${d.correct}/${d.attempted} · ${d.avgTimeSec}s/Q)`
                          : 'Not attempted'}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#F1F5F9] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${barColor}`}
                        style={{ width: `${d.seen > 0 ? Math.max(4, d.accuracyPct) : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-xl p-6">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#15803D]" />
                <h2 className="font-display text-base font-bold text-[#0F172A]">
                  {subjectMeta.shortName} Score Progression
                </h2>
              </div>
              <span className="text-[11px] text-[#64748B]">Accuracy %</span>
            </div>

            {report.scoreProgression.length < 2 ? (
              <p className="text-xs text-[#64748B] py-6 text-center">
                Complete 2 or more {subjectMeta.shortName} tests to see your accuracy trend line.
              </p>
            ) : (
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={report.scoreProgression}
                    margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip
                      contentStyle={{
                        fontSize: 12,
                        borderRadius: 8,
                        borderColor: '#CBD5E1',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="accuracyPct"
                      name="Accuracy %"
                      stroke={subjectMeta.accentHex}
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: subjectMeta.accentHex }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* DAILY 7-DAY RECOVERY STUDY PLAN */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-2 border-b border-[#E2E8F0]">
          <div>
            <div className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider ${subjectMeta.accentTextClass}`}>
              <Calendar className="w-3.5 h-3.5" />
              Structured 7-Day Schedule · {subjectMeta.name}
            </div>
            <h2 className="font-display text-xl font-bold text-[#0F172A] mt-0.5">
              Your Personalized {subjectMeta.shortName} 7-Day Recovery Plan
            </h2>
            <p className="text-xs text-[#475569] mt-0.5">
              Check off daily tasks as you complete them and launch each day&apos;s targeted drill
              directly from the card.
            </p>
          </div>
          <span className="text-xs font-mono text-[#475569] tabular-nums">
            {donePlanTasks} / {totalPlanTasks} tasks done
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {report.sevenDayPlan.map((day) => {
            const dayDoneCount = day.tasks.filter((t) => completedSet.has(t.id)).length;
            const isDayComplete = dayDoneCount === day.tasks.length && day.tasks.length > 0;

            return (
              <div
                key={`${activeSubject}-day-${day.dayNumber}`}
                className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 text-xs">
                        <span className={`font-mono font-bold uppercase ${subjectMeta.accentTextClass}`}>
                          {day.dayLabel}
                        </span>
                        <span className="text-[#94A3B8]">·</span>
                        <span className="text-[#475569] font-medium">
                          {day.targetDifficulty} · {day.recommendedMode === 'exam' ? 'Timed CBT' : 'Practice'}
                        </span>
                      </div>
                      <h3 className="font-display text-base font-bold text-[#0F172A] mt-0.5">
                        {day.title}
                      </h3>
                    </div>
                    {isDayComplete && (
                      <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0" />
                    )}
                  </div>

                  <p className="text-xs text-[#475569] leading-relaxed">{day.objective}</p>

                  {/* Checklist Tasks */}
                  <div className="space-y-2 pt-1">
                    {day.tasks.map((task) => {
                      const checked = completedSet.has(task.id);
                      return (
                        <label
                          key={task.id}
                          className={`flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                            checked
                              ? 'bg-[#F0FDF4] border-[#BBF7D0]'
                              : 'bg-[#F8FAFC] border-[#E2E8F0] hover:border-[#CBD5E1]'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => onToggleTask(task.id)}
                            className="mt-0.5 rounded border-[#94A3B8] text-[#1D4ED8] focus:ring-[#1D4ED8]"
                          />
                          <div className="min-w-0 flex-1 text-xs">
                            <div
                              className={`font-semibold ${
                                checked ? 'line-through text-[#15803D]' : 'text-[#0F172A]'
                              }`}
                            >
                              {task.label}
                            </div>
                            <div className="text-[11px] text-[#64748B] mt-0.5">{task.detail}</div>
                          </div>
                          <span className="inline-flex items-center gap-0.5 font-mono text-[10px] text-[#64748B] shrink-0 tabular-nums">
                            <Clock className="w-3 h-3" />
                            {task.durationMin}m
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#F1F5F9] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenChapterBank(day.focusChapterIds[0])}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#475569] hover:text-[#0F172A]"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Revise {subjectMeta.formulaLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartTest(day.drillConfig, day.dayNumber)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B] transition-colors"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Start Day {day.dayNumber} Drill
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Complete Chapter Mastery Matrix */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              All {report.chapterDiagnostics.length} {subjectMeta.name} Chapters — Mastery & Weakness Matrix
            </h2>
            <p className="text-xs text-[#64748B]">
              Click Drill on any chapter to immediately practice targeted questions
            </p>
          </div>
          <AlertTriangle className="w-4 h-4 text-[#64748B]" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                <th className="py-2.5 px-4">Chapter</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Seen</th>
                <th className="py-2.5 px-3 text-right">Accuracy</th>
                <th className="py-2.5 px-3 text-right">Avg Time</th>
                <th className="py-2.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {report.chapterDiagnostics.map((ch) => (
                <tr key={ch.chapterId} className="hover:bg-[#F8FAFC]">
                  <td className="py-2.5 px-4">
                    <span className="font-mono text-[#64748B] mr-1.5">
                      {String(ch.chapterOrder).padStart(2, '0')}
                    </span>
                    <span className="font-semibold text-[#0F172A]">{ch.chapterName}</span>
                  </td>
                  <td className={`py-2.5 px-3 font-semibold ${getStatusColor(ch.status)}`}>
                    {ch.status}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-[#475569] tabular-nums">
                    {ch.seen}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold text-[#0F172A] tabular-nums">
                    {ch.seen > 0 ? `${ch.accuracyPct}%` : '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-[#64748B] tabular-nums">
                    {ch.seen > 0 ? `${ch.avgTimeSec}s` : '—'}
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleLaunchChapterDrill(ch)}
                      className="text-xs font-semibold text-[#1D4ED8] hover:underline"
                    >
                      Drill 12 Qs
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
