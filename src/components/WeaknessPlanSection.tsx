import React from 'react';
import {
  ChapterDiagnostic,
  ExamTrack,
  MasteryStatus,
  SubjectId,
  TestLaunchConfig,
  WeaknessDiagnosticReport,
} from '../types/exam';
import { SUBJECT_MAP, getSubjectsByTrack } from '../data';
import { estimateExamTimeSec } from '../utils/testBuilder';
import { useStudyStore } from '../context/StudyStoreContext';
import { SubjectSwitcher } from './SubjectSwitcher';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  FileDown,
  Play,
  ShieldAlert,
  Target,
  TrendingUp,
} from 'lucide-react';

interface WeaknessPlanSectionProps {
  examTrack: ExamTrack;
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
      return 'text-rose-600 dark:text-rose-400';
    case 'Needs Speed & Accuracy':
      return 'text-orange-600 dark:text-orange-400';
    case 'Developing':
      return 'text-amber-600 dark:text-amber-400';
    case 'Strong':
      return 'text-accent';
    default:
      return 'text-muted';
  }
}

export const WeaknessPlanSection: React.FC<WeaknessPlanSectionProps> = ({
  examTrack,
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
  const { preferences } = useStudyStore();
  const lang = preferences.language;
  const trackSubjects = getSubjectsByTrack(examTrack);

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
      examTrack,
      subjectScope: activeSubject,
      title: `Weak-Chapter Drill — ${ch.chapterName}`,
      subtitle: `Targeted 12-question ${subjectMeta.shortName} Concept-Mastery drill prioritizing your missed questions in ${ch.shortName}.`,
      difficultyTier: 'Mixed',
      mode: 'practice',
      chapterScope: `Ch. ${ch.chapterOrder}: ${ch.shortName}`,
      chapterIds: [ch.chapterId],
      questionIds: ch.missedQuestionIds.slice(0, 12),
      questionCount: 12,
      timeLimitSec: estimateExamTimeSec(12, 'Medium', activeSubject),
      adaptiveMasteryLoop: true,
    };
    onStartTest(config, 0);
  };

  return (
    <div className="space-y-7">
      {/* Subject Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SubjectSwitcher
          examTrack={examTrack}
          variant="three"
          value={activeSubject}
          onChange={onChangeSubject}
        />
        <span className="text-xs text-muted">
          {lang === 'hi'
            ? 'एकल-विषय और संयुक्त दोनों मॉक टेस्ट के परिणाम शामिल हैं'
            : 'Includes responses from both single-subject & combined CBT mocks'}
        </span>
      </div>

      {/* Track Subject Readiness Overview Strip */}
      <div
        className={`grid grid-cols-1 ${
          trackSubjects.length === 4 ? 'md:grid-cols-2 lg:grid-cols-4' : 'md:grid-cols-3'
        } gap-4`}
      >
        {trackSubjects.map((subj) => {
          const rep = allSubjectReports[subj.id];
          const isSelected = subj.id === activeSubject;
          return (
            <button
              key={subj.id}
              type="button"
              onClick={() => onChangeSubject(subj.id)}
              className={`text-left rounded-2xl p-4 border transition-all cursor-pointer ${
                isSelected
                  ? 'bg-brand-soft/60 border-brand shadow-xs'
                  : 'bg-surface border-hairline hover:border-brand/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-brand truncate">
                  {lang === 'hi' && subj.hiName ? subj.hiName : subj.name}
                </span>
                <span className="font-mono text-[11px] text-muted tabular-nums shrink-0">
                  {rep.totalTestsTaken} {rep.totalTestsTaken === 1 ? 'test' : 'tests'}
                </span>
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="font-mono text-2xl font-bold text-ink tabular-nums">
                  {rep.totalQuestionsSolved > 0 ? `${rep.readinessScore}/100` : '—'}
                </span>
                <span className="font-mono text-xs font-semibold text-secondary tabular-nums">
                  {rep.totalQuestionsSolved > 0
                    ? `${rep.overallAccuracyPct}% · ${rep.totalQuestionsSolved} Qs`
                    : 'Not attempted'}
                </span>
              </div>
              <div className="mt-1 text-[11px] text-muted truncate">
                {rep.topWeakChapters.length > 0
                  ? `Top focus: ${rep.topWeakChapters[0].shortName}`
                  : rep.readinessLabel}
              </div>
            </button>
          );
        })}
      </div>

      {/* Diagnostic Header */}
      <div className="bg-surface border border-hairline rounded-2xl p-5 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider mb-1 text-brand">
              {lang === 'hi' && subjectMeta.hiName ? subjectMeta.hiName : subjectMeta.name} ·{' '}
              {lang === 'hi' ? 'व्यक्तिगत प्रदर्शन निदान' : 'Personalized Performance Diagnostics'}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              {lang === 'hi'
                ? `${subjectMeta.hiName || subjectMeta.name} — कमज़ोर अध्याय एवं 7-दिवसीय योजना`
                : `${subjectMeta.name} Weaknesses & 7-Day Recovery Plan`}
            </h1>
            <p className="text-xs sm:text-sm text-secondary mt-2 max-w-2xl leading-relaxed">
              Automatically computed from your {subjectMeta.name} responses — pinpointing weak
              chapters, recurring sub-topic mistakes, negative marks lost, and difficulty
              bottlenecks.
            </p>
          </div>

          <button
            type="button"
            disabled={pdfBusy}
            onClick={() => onDownloadWeakPdf(activeSubject)}
            className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand text-white text-xs font-semibold hover:opacity-95 disabled:opacity-60 cursor-pointer"
          >
            <FileDown className="w-4 h-4" />
            {pdfBusy ? 'Generating PDF...' : `Download ${subjectMeta.shortName} Recovery PDF`}
          </button>
        </div>

        {/* Readiness KPI Row */}
        <div className="mt-6 pt-5 border-t border-hairline grid grid-cols-2 sm:grid-cols-4 gap-5">
          <div>
            <div className="text-[11px] font-medium text-muted">
              {subjectMeta.shortName} Readiness Score
            </div>
            <div className="font-mono text-2xl font-bold text-ink mt-0.5 tabular-nums">
              {report.totalQuestionsSolved > 0 ? `${report.readinessScore}/100` : '—'}
            </div>
            <div className="text-[11px] text-secondary mt-0.5">{report.readinessLabel}</div>
          </div>

          <div>
            <div className="text-[11px] font-medium text-muted">Overall Accuracy</div>
            <div className="font-mono text-2xl font-bold text-accent mt-0.5 tabular-nums">
              {report.totalQuestionsSolved > 0 ? `${report.overallAccuracyPct}%` : '—'}
            </div>
            <div className="text-[11px] text-muted mt-0.5 font-mono tabular-nums">
              {report.totalQuestionsSolved} Qs across {report.totalTestsTaken} tests
            </div>
          </div>

          <div>
            <div className="text-[11px] font-medium text-muted">Avg Speed & Penalty</div>
            <div className="font-mono text-2xl font-bold text-ink mt-0.5 tabular-nums">
              {report.totalQuestionsSolved > 0 ? `${report.overallAvgTimeSec}s` : '—'}
            </div>
            <div className="text-[11px] text-rose-600 dark:text-rose-400 mt-0.5 font-mono tabular-nums">
              -{report.totalNegativeMarksLost.toFixed(2)} marks lost
            </div>
          </div>

          <div>
            <div className="text-[11px] font-medium text-muted">7-Day Plan Progress</div>
            <div className="font-mono text-2xl font-bold text-brand mt-0.5 tabular-nums">
              {donePlanTasks}/{totalPlanTasks}
            </div>
            <div className="text-[11px] text-muted mt-0.5">Checklist tasks completed</div>
          </div>
        </div>
      </div>

      {/* Top Weaknesses + Difficulty Tier Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-surface border border-hairline rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              <h2 className="font-display text-base font-bold text-ink">
                Priority Weak Chapters ({subjectMeta.shortName})
              </h2>
            </div>
            <span className="text-xs text-muted">Ranked by error rate & exam weight</span>
          </div>

          {report.topWeakChapters.length === 0 ? (
            <div className="bg-surface-muted/50 border border-hairline rounded-xl p-5 text-xs text-secondary">
              Complete at least one {subjectMeta.name} mock test to diagnose your personal weak
              chapters. Until then, the 7-day plan below targets the highest-weightage{' '}
              {subjectMeta.name} chapters.
            </div>
          ) : (
            <div className="divide-y divide-hairline">
              {report.topWeakChapters.map((ch) => (
                <div
                  key={ch.chapterId}
                  className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-ink">
                        Ch. {ch.chapterOrder}: {ch.chapterName}
                      </span>
                      <span className={`text-[11px] font-semibold ${getStatusColor(ch.status)}`}>
                        · {ch.status}
                      </span>
                    </div>
                    <div className="text-xs text-muted mt-1 font-mono tabular-nums">
                      Accuracy: {ch.accuracyPct}% · Wrong: {ch.wrong} · Skipped: {ch.skipped} · Avg{' '}
                      {ch.avgTimeSec}s/Q
                    </div>
                    {ch.weakSubTopics.length > 0 && (
                      <div className="text-[11px] text-secondary mt-1">
                        Weak sub-topics:{' '}
                        <span className="font-medium text-ink">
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
                      className="px-2.5 py-1.5 rounded-lg border border-hairline text-xs font-medium text-secondary hover:text-ink hover:bg-surface-muted cursor-pointer"
                    >
                      {subjectMeta.formulaLabel}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLaunchChapterDrill(ch)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand text-white text-xs font-semibold hover:opacity-95 cursor-pointer"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      Fix Drill
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {report.topWeakSubTopics.length > 0 && (
            <div className="pt-4 border-t border-hairline">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2.5">
                Recurring Sub-Topic Errors
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {report.topWeakSubTopics.slice(0, 6).map((st) => (
                  <div
                    key={`${st.chapterId}-${st.subTopic}`}
                    className="bg-surface-muted/50 border border-hairline rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-ink truncate">{st.subTopic}</div>
                      <div className="text-[11px] text-muted truncate">{st.chapterName}</div>
                    </div>
                    <div className="text-right font-mono shrink-0 tabular-nums">
                      <div className="font-bold text-rose-600 dark:text-rose-400">
                        {st.accuracyPct}%
                      </div>
                      <div className="text-[10px] text-muted">{st.wrongOrSkipped} missed</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Difficulty Breakdown + Score Progression */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-surface border border-hairline rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-brand" />
              <h2 className="font-display text-base font-bold text-ink">
                Easy vs Medium vs Hard Accuracy
              </h2>
            </div>

            <div className="space-y-3.5">
              {report.difficultyBreakdown.map((d) => {
                const barColor =
                  d.tier === 'Easy'
                    ? 'bg-emerald-500'
                    : d.tier === 'Medium'
                      ? 'bg-brand'
                      : 'bg-rose-500';
                return (
                  <div key={d.tier}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold text-ink">{d.tier} Level</span>
                      <span className="font-mono text-secondary tabular-nums">
                        {d.seen > 0
                          ? `${d.accuracyPct}% (${d.correct}/${d.attempted} · ${d.avgTimeSec}s/Q)`
                          : 'Not attempted'}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-surface-muted overflow-hidden">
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

          <div className="bg-surface border border-hairline rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-accent" />
                <h2 className="font-display text-base font-bold text-ink">
                  {subjectMeta.shortName} Score Progression
                </h2>
              </div>
              <span className="text-[11px] text-muted">Accuracy %</span>
            </div>

            {report.scoreProgression.length < 2 ? (
              <p className="text-xs text-muted py-6 text-center">
                Complete 2 or more {subjectMeta.shortName} tests to see your accuracy trend line.
              </p>
            ) : (
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={report.scoreProgression}
                    margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--color-muted)' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--color-muted)' }} />
                    <Tooltip
                      contentStyle={{
                        fontSize: 12,
                        borderRadius: 10,
                        backgroundColor: 'var(--color-surface)',
                        borderColor: 'var(--color-border)',
                        color: 'var(--color-ink)',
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
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-2 border-b border-hairline">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand">
              <Calendar className="w-3.5 h-3.5" />
              Structured 7-Day Schedule · {subjectMeta.name}
            </div>
            <h2 className="font-display text-xl font-bold text-ink mt-0.5">
              Your Personalized {subjectMeta.shortName} 7-Day Recovery Plan
            </h2>
            <p className="text-xs text-secondary mt-0.5">
              Check off daily tasks as you complete them and launch each day&apos;s targeted drill
              directly from the card.
            </p>
          </div>
          <span className="text-xs font-mono text-secondary tabular-nums">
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
                className="bg-surface border border-hairline rounded-2xl p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-mono font-bold uppercase text-brand">
                          {day.dayLabel}
                        </span>
                        <span className="text-muted">·</span>
                        <span className="text-secondary font-medium">
                          {day.targetDifficulty} ·{' '}
                          {day.recommendedMode === 'exam' ? 'Timed CBT' : 'Practice'}
                        </span>
                      </div>
                      <h3 className="font-display text-base font-bold text-ink mt-0.5">
                        {day.title}
                      </h3>
                    </div>
                    {isDayComplete && <CheckCircle2 className="w-5 h-5 text-accent shrink-0" />}
                  </div>

                  <p className="text-xs text-secondary leading-relaxed">{day.objective}</p>

                  <div className="space-y-2 pt-1">
                    {day.tasks.map((task) => {
                      const checked = completedSet.has(task.id);
                      return (
                        <label
                          key={task.id}
                          className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-colors ${
                            checked
                              ? 'bg-accent-soft border-accent/35'
                              : 'bg-surface-muted/40 border-hairline hover:border-brand/40'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => onToggleTask(task.id)}
                            className="mt-0.5 rounded border-hairline accent-[var(--color-primary)]"
                          />
                          <div className="min-w-0 flex-1 text-xs">
                            <div
                              className={`font-semibold ${
                                checked ? 'line-through text-accent' : 'text-ink'
                              }`}
                            >
                              {task.label}
                            </div>
                            <div className="text-[11px] text-muted mt-0.5">{task.detail}</div>
                          </div>
                          <span className="inline-flex items-center gap-0.5 font-mono text-[10px] text-muted shrink-0 tabular-nums">
                            <Clock className="w-3 h-3" />
                            {task.durationMin}m
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-3 border-t border-hairline flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenChapterBank(day.focusChapterIds[0])}
                    className="inline-flex items-center gap-1 text-xs font-medium text-secondary hover:text-ink cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Revise {subjectMeta.formulaLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartTest(day.drillConfig, day.dayNumber)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-semibold hover:opacity-95 cursor-pointer"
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
      <section className="bg-surface border border-hairline rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-hairline flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              All {report.chapterDiagnostics.length} {subjectMeta.name} Chapters — Mastery &
              Weakness Matrix
            </h2>
            <p className="text-xs text-muted">
              Click Drill on any chapter to launch an adaptive Concept-Mastery practice set
            </p>
          </div>
          <AlertTriangle className="w-4 h-4 text-muted" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-hairline bg-surface-muted/50 text-[11px] font-semibold text-muted uppercase tracking-wider">
                <th className="py-2.5 px-4">Chapter</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Seen</th>
                <th className="py-2.5 px-3 text-right">Accuracy</th>
                <th className="py-2.5 px-3 text-right">Avg Time</th>
                <th className="py-2.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {report.chapterDiagnostics.map((ch) => (
                <tr key={ch.chapterId} className="hover:bg-surface-muted/40">
                  <td className="py-2.5 px-4">
                    <span className="font-mono text-muted mr-1.5">
                      {String(ch.chapterOrder).padStart(2, '0')}
                    </span>
                    <span className="font-semibold text-ink">{ch.chapterName}</span>
                  </td>
                  <td className={`py-2.5 px-3 font-semibold ${getStatusColor(ch.status)}`}>
                    {ch.status}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-secondary tabular-nums">
                    {ch.seen}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold text-ink tabular-nums">
                    {ch.seen > 0 ? `${ch.accuracyPct}%` : '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-muted tabular-nums">
                    {ch.seen > 0 ? `${ch.avgTimeSec}s` : '—'}
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleLaunchChapterDrill(ch)}
                      className="text-xs font-semibold text-brand hover:underline cursor-pointer"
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
