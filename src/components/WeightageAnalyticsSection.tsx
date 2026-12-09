import React, { useEffect, useMemo, useState } from 'react';
import {
  EXAM_SCHEDULES_2025_2026,
  SUBJECT_MAP,
  getExamsByTrack,
  getQuestionsByTrack,
  getSubjectLabel,
  getSubjectsByTrack,
} from '../data';
import {
  ExamName,
  ExamTrack,
  ExamYear,
  SubjectId,
  SubjectScope,
} from '../types/exam';
import { computeAnalytics } from '../utils/analytics';
import { useStudyStore } from '../context/StudyStoreContext';
import { SubjectSwitcher } from './SubjectSwitcher';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpRight, FileDown, Filter, RotateCcw } from 'lucide-react';

interface WeightageAnalyticsSectionProps {
  examTrack: ExamTrack;
  analyticsScope: SubjectScope;
  onChangeAnalyticsScope: (scope: SubjectScope) => void;
  onSelectChapter: (chapterId: string) => void;
  onExportScopePdf: (scope: SubjectScope) => void;
  isGeneratingPdf: boolean;
}

export const WeightageAnalyticsSection: React.FC<WeightageAnalyticsSectionProps> = ({
  examTrack,
  analyticsScope,
  onChangeAnalyticsScope,
  onSelectChapter,
  onExportScopePdf,
  isGeneratingPdf,
}) => {
  const { preferences } = useStudyStore();
  const lang = preferences.language;

  const trackExams = useMemo(() => getExamsByTrack(examTrack), [examTrack]);
  const trackQuestions = useMemo(() => getQuestionsByTrack(examTrack), [examTrack]);
  const trackSubjects = useMemo(() => getSubjectsByTrack(examTrack), [examTrack]);

  const [selectedExams, setSelectedExams] = useState<ExamName[]>(trackExams);
  const [selectedYear, setSelectedYear] = useState<'all' | ExamYear>('all');

  useEffect(() => {
    setSelectedExams(trackExams);
    setSelectedYear('all');
  }, [trackExams]);

  const toggleExam = (exam: ExamName) => {
    setSelectedExams((prev) => {
      if (prev.includes(exam)) {
        return prev.length > 1 ? prev.filter((e) => e !== exam) : prev;
      }
      return [...prev, exam];
    });
  };

  const resetFilters = () => {
    setSelectedExams(trackExams);
    setSelectedYear('all');
  };

  const filteredQuestions = useMemo(() => {
    return trackQuestions.filter((q) => {
      if (!selectedExams.includes(q.exam)) return false;
      if (selectedYear !== 'all' && q.year !== selectedYear) return false;
      if (analyticsScope !== 'all' && (q.subject ?? 'math') !== analyticsScope) return false;
      return true;
    });
  }, [trackQuestions, selectedExams, selectedYear, analyticsScope]);

  const analytics = useMemo(
    () => computeAnalytics(filteredQuestions, analyticsScope, examTrack),
    [filteredQuestions, analyticsScope, examTrack]
  );

  const chartChapters = useMemo(() => {
    const list =
      analyticsScope === 'all'
        ? analytics.chaptersByRank.slice(0, 16)
        : analytics.chaptersByRank;
    return list.map((ch) => ({
      ...ch,
      displayName:
        analyticsScope === 'all'
          ? `${ch.shortName} (${SUBJECT_MAP[ch.subject].shortName})`
          : ch.shortName,
    }));
  }, [analytics.chaptersByRank, analyticsScope]);

  const topSubTopicsChart = useMemo(
    () =>
      analytics.topSubTopics.slice(0, 12).map((st) => ({
        ...st,
        label: st.subTopic.length > 26 ? `${st.subTopic.slice(0, 25)}…` : st.subTopic,
      })),
    [analytics.topSubTopics]
  );

  const topChapter = analytics.chaptersByRank[0];
  const top5Share = useMemo(() => {
    const sum = analytics.chaptersByRank.slice(0, 5).reduce((s, c) => s + c.count, 0);
    return analytics.totalQuestions > 0 ? ((sum / analytics.totalQuestions) * 100).toFixed(1) : '0';
  }, [analytics]);

  const getBarColor = (subject: SubjectId, priorityTier: string) => {
    if (analyticsScope === 'all') return SUBJECT_MAP[subject].accentHex;
    if (priorityTier === 'Very High') return SUBJECT_MAP[subject].accentHex;
    if (priorityTier === 'High') return '#3B82F6';
    return '#64748B';
  };

  const trackSchedules = useMemo(
    () => EXAM_SCHEDULES_2025_2026.filter((s) => (s.examTrack ?? 'rrb') === examTrack),
    [examTrack]
  );

  return (
    <div className="space-y-7">
      {/* Subject Scope Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <SubjectSwitcher
          examTrack={examTrack}
          variant="analytics"
          value={analyticsScope}
          onChange={onChangeAnalyticsScope}
        />
        <button
          type="button"
          disabled={isGeneratingPdf}
          onClick={() => onExportScopePdf(analyticsScope)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand text-white text-xs font-semibold hover:opacity-95 disabled:opacity-60 cursor-pointer"
        >
          <FileDown className="w-4 h-4" />
          {isGeneratingPdf
            ? 'Generating PDF...'
            : analyticsScope === 'all'
              ? lang === 'hi'
                ? 'मास्टर PDF डाउनलोड करें'
                : 'Download Track Master PDF'
              : `Download ${SUBJECT_MAP[analyticsScope].shortName} Master PDF`}
        </button>
      </div>

      {/* Header + Filter Controls */}
      <div className="bg-surface border border-hairline rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-brand mb-1">
              {examTrack === 'rajasthan'
                ? 'Rajasthan REET L2 · RPSC 2nd Grade · RSMSSB CET Weightage Intelligence'
                : '2023–2026 RRB Shift Weightage Intelligence'}
            </div>
            <h1 className="font-display text-2xl font-bold text-ink tracking-tight">
              {getSubjectLabel(analyticsScope)} — Topic Weightage & Exam Trends
            </h1>
            <p className="text-xs text-secondary mt-1 max-w-2xl">
              Identify which chapters and exact sub-topics carry maximum weightage across 2023,
              2024, 2025, and 2026 examination shifts.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 shrink-0 text-right">
            <div>
              <div className="text-[11px] text-muted">Questions</div>
              <div className="font-mono text-xl font-bold text-ink tabular-nums">
                {analytics.totalQuestions}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-muted">23–24 / 25–26</div>
              <div className="font-mono text-xl font-bold text-ink tabular-nums">
                {analytics.total2023_2024}/{analytics.total2025 + analytics.total2026}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-muted">Top 5 Share</div>
              <div className="font-mono text-xl font-bold text-brand tabular-nums">
                {top5Share}%
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Filters */}
        <div className="pt-4 border-t border-hairline flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-secondary mr-1">
              <Filter className="w-3.5 h-3.5" /> Exams:
            </span>
            {trackExams.map((exam) => {
              const active = selectedExams.includes(exam);
              return (
                <button
                  key={exam}
                  type="button"
                  onClick={() => toggleExam(exam)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    active
                      ? 'bg-brand text-white border-brand'
                      : 'bg-surface text-secondary border-hairline hover:text-ink'
                  }`}
                >
                  {exam.replace('RRB ', '')}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center bg-surface-muted rounded-lg p-0.5 text-xs font-semibold">
              {(['all', 2023, 2024, 2025, 2026] as const).map((yr) => (
                <button
                  key={String(yr)}
                  type="button"
                  onClick={() => setSelectedYear(yr)}
                  className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                    selectedYear === yr
                      ? 'bg-surface text-brand shadow-xs'
                      : 'text-secondary hover:text-ink'
                  }`}
                >
                  {yr === 'all' ? 'All Years' : yr}
                </button>
              ))}
            </div>

            {(selectedExams.length < trackExams.length || selectedYear !== 'all') && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-ink cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* GRAPH 1: Chapter-Wise Weightage Ranking */}
      <section className="bg-surface border border-hairline rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              Graph 1:{' '}
              {analyticsScope === 'all'
                ? 'Top Highest-Yield Chapters'
                : `Chapter-Wise Weightage (${SUBJECT_MAP[analyticsScope].name})`}
            </h2>
            <p className="text-xs text-muted">
              {topChapter
                ? `#1 Most Asked: ${topChapter.name} (${topChapter.count} Qs · ${topChapter.percentage}% share · ${topChapter.avgPerShift})`
                : 'No questions match current filters'}
            </p>
          </div>
          {analyticsScope === 'all' && (
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-secondary">
              {trackSubjects.map((s) => (
                <span key={s.id} className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-xs"
                    style={{ backgroundColor: s.accentHex }}
                  />
                  {s.shortName}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="h-[440px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartChapters}
              layout="vertical"
              margin={{ top: 4, right: 28, left: 10, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--color-border)"
                horizontal={false}
              />
              <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--color-muted)' }} />
              <YAxis
                type="category"
                dataKey="displayName"
                width={175}
                tick={{ fontSize: 11, fill: 'var(--color-ink)', fontWeight: 500 }}
              />
              <Tooltip
                contentStyle={{
                  fontSize: 12,
                  borderRadius: 10,
                  backgroundColor: 'var(--color-surface)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-ink)',
                }}
                formatter={(
                  value: unknown,
                  _name: unknown,
                  props: { payload?: { percentage?: number } }
                ) => [`${value} Qs (${props?.payload?.percentage ?? 0}%)`, 'Weightage']}
              />
              <Bar dataKey="count" radius={[0, 4, 4, 0]} maxBarSize={20}>
                {chartChapters.map((entry) => (
                  <Cell
                    key={entry.chapterId}
                    fill={getBarColor(entry.subject, entry.priorityTier)}
                    className="cursor-pointer"
                    onClick={() => onSelectChapter(entry.chapterId)}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* GRAPHS 2 & 3 SIDE-BY-SIDE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-surface border border-hairline rounded-2xl p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              Graph 2: Top 12 Most Repeated Specific Sub-Topics
            </h2>
            <p className="text-xs text-muted">
              Exact question archetypes appearing repeatedly across exam shifts
            </p>
          </div>
          <div className="h-[340px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topSubTopicsChart}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 6, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--color-border)"
                  horizontal={false}
                />
                <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--color-muted)' }} />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={165}
                  tick={{ fontSize: 11, fill: 'var(--color-ink)' }}
                />
                <Tooltip
                  contentStyle={{
                    fontSize: 12,
                    borderRadius: 10,
                    backgroundColor: 'var(--color-surface)',
                    borderColor: 'var(--color-border)',
                    color: 'var(--color-ink)',
                  }}
                  formatter={(value: unknown) => [`${value} Questions`, 'Frequency']}
                />
                <Bar
                  dataKey="count"
                  fill={
                    analyticsScope === 'all'
                      ? 'var(--color-primary)'
                      : SUBJECT_MAP[analyticsScope].accentHex
                  }
                  radius={[0, 4, 4, 0]}
                  maxBarSize={18}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="lg:col-span-5 bg-surface border border-hairline rounded-2xl p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              Graph 3: Exam-Wise Distribution
            </h2>
            <p className="text-xs text-muted">Compare question split across selected papers</p>
          </div>
          <div className="h-[340px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.examBreakdown}
                margin={{ top: 10, right: 12, left: -12, bottom: 10 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="shortExam" tick={{ fontSize: 10, fill: 'var(--color-ink)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--color-muted)' }} />
                <Tooltip
                  contentStyle={{
                    fontSize: 12,
                    borderRadius: 10,
                    backgroundColor: 'var(--color-surface)',
                    borderColor: 'var(--color-border)',
                    color: 'var(--color-ink)',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {examTrack === 'rrb' && analyticsScope === 'all' ? (
                  <>
                    <Bar dataKey="mathCount" stackId="a" name="Mathematics" fill="#4338CA" />
                    <Bar dataKey="reasoningCount" stackId="a" name="Reasoning" fill="#7C3AED" />
                    <Bar dataKey="gsCount" stackId="a" name="General Studies" fill="#059669" />
                  </>
                ) : (
                  <>
                    <Bar dataKey="year2025" stackId="a" name="2025 / Prior" fill="#4338CA" />
                    <Bar dataKey="year2026" stackId="a" name="2026 Shifts" fill="#059669" />
                  </>
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Chapter Weightage Table */}
      <section className="bg-surface border border-hairline rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-hairline">
          <h2 className="font-display text-base font-bold text-ink">
            Chapter Weightage Table ({analytics.chaptersByRank.length} Chapters)
          </h2>
          <p className="text-xs text-muted">
            Click any chapter row to open its solved question bank & formula/revision sheet
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-hairline bg-surface-muted/50 text-[11px] font-semibold text-muted uppercase tracking-wider">
                <th className="py-2.5 px-4">Rank</th>
                <th className="py-2.5 px-3">Chapter</th>
                {analyticsScope === 'all' && <th className="py-2.5 px-3">Subject</th>}
                <th className="py-2.5 px-3">Priority · Avg/Shift</th>
                <th className="py-2.5 px-3 text-right">Total</th>
                <th className="py-2.5 px-4 text-right">Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {analytics.chaptersByRank.map((ch, idx) => (
                <tr
                  key={ch.chapterId}
                  onClick={() => onSelectChapter(ch.chapterId)}
                  className="hover:bg-surface-muted/40 cursor-pointer group"
                >
                  <td className="py-2.5 px-4 font-mono text-muted tabular-nums">
                    #{String(idx + 1).padStart(2, '0')}
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-ink group-hover:text-brand">
                    <span className="inline-flex items-center gap-1">
                      {ch.name}
                      <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </span>
                  </td>
                  {analyticsScope === 'all' && (
                    <td className="py-2.5 px-3 font-semibold text-brand">
                      {SUBJECT_MAP[ch.subject].shortName}
                    </td>
                  )}
                  <td className="py-2.5 px-3 text-secondary">
                    <span className="font-medium text-ink">{ch.priorityTier}</span> ·{' '}
                    {ch.avgPerShift}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-ink tabular-nums">
                    {ch.count}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono font-semibold text-brand tabular-nums">
                    {ch.percentage}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Official Exam Paper Pattern Schedule */}
      <section className="bg-surface border border-hairline rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-hairline">
          <h2 className="font-display text-base font-bold text-ink">
            {examTrack === 'rajasthan'
              ? 'Rajasthan REET L2, RPSC 2nd Grade & RSMSSB CET Exam Blueprint'
              : '2023–2026 RRB Examination Cycles & Paper Question Weightage'}
          </h2>
          <p className="text-xs text-muted">
            Official section question distribution and examination focus across shifts
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-hairline bg-surface-muted/50 text-[11px] font-semibold text-muted uppercase tracking-wider">
                <th className="py-2.5 px-4">Exam · Stage</th>
                <th className="py-2.5 px-3">Cycle</th>
                <th className="py-2.5 px-3">Window</th>
                <th className="py-2.5 px-4">Primary Focus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {trackSchedules.map((row) => (
                <tr key={row.id} className="hover:bg-surface-muted/40">
                  <td className="py-2.5 px-4 font-semibold text-ink whitespace-nowrap">
                    {row.exam} <span className="text-muted font-normal">· {row.stage}</span>
                  </td>
                  <td className="py-2.5 px-3 text-secondary whitespace-nowrap">{row.cycle}</td>
                  <td className="py-2.5 px-3 text-secondary whitespace-nowrap">{row.dateRange}</td>
                  <td className="py-2.5 px-4 text-secondary">{row.primaryFocus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
