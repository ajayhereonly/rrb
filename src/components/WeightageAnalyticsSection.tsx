import React, { useMemo, useState } from 'react';
import {
  ALL_EXAMS,
  ALL_QUESTIONS,
  EXAM_SCHEDULES_2025_2026,
  SUBJECT_MAP,
  getSubjectLabel,
} from '../data';
import { ExamName, ExamYear, SubjectId, SubjectScope } from '../types/exam';
import { computeAnalytics } from '../utils/analytics';
import { SubjectSwitcher } from './SubjectSwitcher';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
  Legend,
} from 'recharts';
import { FileDown, ArrowUpRight, Filter, RotateCcw } from 'lucide-react';

interface WeightageAnalyticsSectionProps {
  analyticsScope: SubjectScope;
  onChangeAnalyticsScope: (scope: SubjectScope) => void;
  onSelectChapter: (chapterId: string) => void;
  onExportScopePdf: (scope: SubjectScope) => void;
  isGeneratingPdf: boolean;
}

export const WeightageAnalyticsSection: React.FC<WeightageAnalyticsSectionProps> = ({
  analyticsScope,
  onChangeAnalyticsScope,
  onSelectChapter,
  onExportScopePdf,
  isGeneratingPdf,
}) => {
  const [selectedExams, setSelectedExams] = useState<ExamName[]>(ALL_EXAMS);
  const [selectedYear, setSelectedYear] = useState<'all' | ExamYear>('all');

  const toggleExam = (exam: ExamName) => {
    setSelectedExams((prev) => {
      if (prev.includes(exam)) {
        return prev.length > 1 ? prev.filter((e) => e !== exam) : prev;
      }
      return [...prev, exam];
    });
  };

  const resetFilters = () => {
    setSelectedExams(ALL_EXAMS);
    setSelectedYear('all');
  };

  const filteredQuestions = useMemo(() => {
    return ALL_QUESTIONS.filter((q) => {
      if (!selectedExams.includes(q.exam)) return false;
      if (selectedYear !== 'all' && q.year !== selectedYear) return false;
      if (analyticsScope !== 'all' && (q.subject ?? 'math') !== analyticsScope) return false;
      return true;
    });
  }, [selectedExams, selectedYear, analyticsScope]);

  const analytics = useMemo(
    () => computeAnalytics(filteredQuestions, analyticsScope),
    [filteredQuestions, analyticsScope]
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
          ? `${ch.shortName} (${SUBJECT_MAP[ch.subject].shortName === 'General Studies' ? 'GS' : SUBJECT_MAP[ch.subject].shortName})`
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
    if (analyticsScope === 'all') {
      return SUBJECT_MAP[subject].accentHex;
    }
    if (priorityTier === 'Very High') return SUBJECT_MAP[subject].accentHex;
    if (priorityTier === 'High') return '#3B82F6';
    return '#64748B';
  };

  return (
    <div className="space-y-8">
      {/* Subject Scope Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <SubjectSwitcher
          variant="analytics"
          value={analyticsScope}
          onChange={onChangeAnalyticsScope}
        />
        <button
          type="button"
          disabled={isGeneratingPdf}
          onClick={() => onExportScopePdf(analyticsScope)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B] disabled:opacity-60 transition-colors"
        >
          <FileDown className="w-4 h-4" />
          {isGeneratingPdf
            ? 'Generating PDF...'
            : analyticsScope === 'all'
              ? 'Download All-in-One 3-Subject PDF'
              : `Download ${SUBJECT_MAP[analyticsScope].name} Master PDF`}
        </button>
      </div>

      {/* Header + Filter Controls */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] mb-1">
              2025–2026 RRB Shift Weightage Intelligence
            </div>
            <h1 className="font-display text-2xl font-bold text-[#0F172A] tracking-tight">
              {getSubjectLabel(analyticsScope)} — Topic Weightage & Exam Trends
            </h1>
            <p className="text-xs text-[#475569] mt-1 max-w-2xl">
              Identify exactly which chapters and specific sub-topics produced the most questions
              across 2025 and 2026 RRB NTPC, ALP, Technician, JE, and Group D shifts.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 shrink-0 text-right">
            <div>
              <div className="text-[11px] text-[#64748B]">Questions</div>
              <div className="font-mono text-xl font-bold text-[#0F172A] tabular-nums">
                {analytics.totalQuestions}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#64748B]">2025 / 2026</div>
              <div className="font-mono text-xl font-bold text-[#0F172A] tabular-nums">
                {analytics.total2025}/{analytics.total2026}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#64748B]">Top 5 Share</div>
              <div className="font-mono text-xl font-bold text-[#1D4ED8] tabular-nums">
                {top5Share}%
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Filters */}
        <div className="pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#475569] mr-1">
              <Filter className="w-3.5 h-3.5" /> Exams:
            </span>
            {ALL_EXAMS.map((exam) => {
              const active = selectedExams.includes(exam);
              return (
                <button
                  key={exam}
                  type="button"
                  onClick={() => toggleExam(exam)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                    active
                      ? 'bg-[#0F172A] text-white border-[#0F172A]'
                      : 'bg-white text-[#475569] border-[#CBD5E1] hover:border-[#94A3B8]'
                  }`}
                >
                  {exam.replace('RRB ', '')}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center bg-[#F1F5F9] rounded-lg p-0.5 text-xs font-semibold">
              {(['all', 2025, 2026] as const).map((yr) => (
                <button
                  key={String(yr)}
                  type="button"
                  onClick={() => setSelectedYear(yr)}
                  className={`px-2.5 py-1 rounded-md transition-colors ${
                    selectedYear === yr
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  {yr === 'all' ? '2025 & 2026' : yr}
                </button>
              ))}
            </div>

            {(selectedExams.length < ALL_EXAMS.length || selectedYear !== 'all') && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] hover:text-[#0F172A]"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* GRAPH 1: Chapter-Wise Weightage Ranking */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              Graph 1: {analyticsScope === 'all' ? 'Top 16 Highest-Yield Chapters (All 3 Subjects)' : `Chapter-Wise Weightage (${SUBJECT_MAP[analyticsScope].name})`}
            </h2>
            <p className="text-xs text-[#64748B]">
              {topChapter
                ? `#1 Most Asked: ${topChapter.name} (${topChapter.count} Qs · ${topChapter.percentage}% share · ${topChapter.avgPerShift})`
                : 'No questions match current filters'}
            </p>
          </div>
          {analyticsScope === 'all' && (
            <div className="flex items-center gap-3 text-[11px] font-medium text-[#475569]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#1D4ED8]" /> Math
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#7C3AED]" /> Reasoning
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#0F766E]" /> GS
              </span>
            </div>
          )}
        </div>

        <div className="h-[460px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartChapters}
              layout="vertical"
              margin={{ top: 4, right: 28, left: 10, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: '#64748B' }} />
              <YAxis
                type="category"
                dataKey="displayName"
                width={175}
                tick={{ fontSize: 11, fill: '#0F172A', fontWeight: 500 }}
              />
              <Tooltip
                cursor={{ fill: '#F8FAFC' }}
                contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: '#CBD5E1' }}
                formatter={(value: unknown, _name: unknown, props: { payload?: { percentage?: number } }) => [
                  `${value} Qs (${props?.payload?.percentage ?? 0}%)`,
                  '2025–2026 Weight',
                ]}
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
        {/* Graph 2: Sub-Topic Hotspots */}
        <section className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
          <div>
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              Graph 2: Top 12 Most Repeated Specific Sub-Topics
            </h2>
            <p className="text-xs text-[#64748B]">
              Exact question archetypes appearing repeatedly across 2025–2026 CBT shifts
            </p>
          </div>
          <div className="h-[360px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topSubTopicsChart}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 6, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={165}
                  tick={{ fontSize: 11, fill: '#0F172A' }}
                />
                <Tooltip
                  contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: '#CBD5E1' }}
                  formatter={(value: unknown) => [`${value} Questions`, 'Frequency']}
                />
                <Bar
                  dataKey="count"
                  fill={analyticsScope === 'all' ? '#0F172A' : SUBJECT_MAP[analyticsScope].accentHex}
                  radius={[0, 4, 4, 0]}
                  maxBarSize={18}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Graph 3: Exam-Wise Stacked Matrix */}
        <section className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
          <div>
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              {analyticsScope === 'all'
                ? 'Graph 3: Subject Mix by RRB Exam'
                : analyticsScope === 'math'
                  ? 'Graph 3: Math Branch Mix by RRB Exam'
                  : 'Graph 3: 2025 vs 2026 Split by RRB Exam'}
            </h2>
            <p className="text-xs text-[#64748B]">
              Compare distribution across NTPC, ALP, Technician, JE & Group D
            </p>
          </div>
          <div className="h-[360px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.examBreakdown}
                margin={{ top: 10, right: 12, left: -12, bottom: 10 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="shortExam" tick={{ fontSize: 11, fill: '#0F172A' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  contentStyle={{ fontSize: 12, borderRadius: 8, borderColor: '#CBD5E1' }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {analyticsScope === 'all' ? (
                  <>
                    <Bar dataKey="mathCount" stackId="a" name="Mathematics" fill="#1D4ED8" />
                    <Bar dataKey="reasoningCount" stackId="a" name="Reasoning" fill="#7C3AED" />
                    <Bar dataKey="gsCount" stackId="a" name="General Studies" fill="#0F766E" />
                  </>
                ) : analyticsScope === 'math' ? (
                  <>
                    <Bar dataKey="numberSystemCore" stackId="a" name="Number & Core" fill="#1D4ED8" />
                    <Bar dataKey="commercialArithmetic" stackId="a" name="Commercial" fill="#0284C7" />
                    <Bar dataKey="timeMotion" stackId="a" name="Time & Motion" fill="#0F766E" />
                    <Bar dataKey="advancedMath" stackId="a" name="Advance Math" fill="#7C3AED" />
                    <Bar dataKey="statisticsDi" stackId="a" name="Stats & DI" fill="#D97706" />
                  </>
                ) : (
                  <>
                    <Bar dataKey="year2025" stackId="a" name="2025 Shifts" fill={SUBJECT_MAP[analyticsScope].accentHex} />
                    <Bar dataKey="year2026" stackId="a" name="2026 Shifts" fill="#64748B" />
                  </>
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Complete Chapter Weightage Matrix */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              Chapter Weightage Table ({analytics.chaptersByRank.length} Chapters)
            </h2>
            <p className="text-xs text-[#64748B]">
              Click any chapter row to open its full solved question bank & formula/revision sheet
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                <th className="py-2.5 px-4">Rank</th>
                <th className="py-2.5 px-3">Chapter</th>
                {analyticsScope === 'all' && <th className="py-2.5 px-3">Subject</th>}
                <th className="py-2.5 px-3">Priority · Avg/Shift</th>
                <th className="py-2.5 px-3 text-right">2025</th>
                <th className="py-2.5 px-3 text-right">2026</th>
                <th className="py-2.5 px-3 text-right">Total</th>
                <th className="py-2.5 px-4 text-right">Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {analytics.chaptersByRank.map((ch, idx) => (
                <tr
                  key={ch.chapterId}
                  onClick={() => onSelectChapter(ch.chapterId)}
                  className="hover:bg-[#F8FAFC] cursor-pointer group"
                >
                  <td className="py-2.5 px-4 font-mono text-[#64748B] tabular-nums">
                    #{String(idx + 1).padStart(2, '0')}
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-[#0F172A] group-hover:text-[#1D4ED8]">
                    <span className="inline-flex items-center gap-1">
                      {ch.name}
                      <ArrowUpRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </span>
                  </td>
                  {analyticsScope === 'all' && (
                    <td className={`py-2.5 px-3 font-semibold ${SUBJECT_MAP[ch.subject].accentTextClass}`}>
                      {SUBJECT_MAP[ch.subject].shortName}
                    </td>
                  )}
                  <td className="py-2.5 px-3 text-[#475569]">
                    <span className="font-medium text-[#0F172A]">{ch.priorityTier}</span> ·{' '}
                    {ch.avgPerShift}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-[#475569] tabular-nums">
                    {ch.count2025}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-[#475569] tabular-nums">
                    {ch.count2026}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-[#0F172A] tabular-nums">
                    {ch.count}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono font-semibold text-[#1D4ED8] tabular-nums">
                    {ch.percentage}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Official 2025-2026 RRB Exam Paper Pattern Schedule */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F0]">
          <h2 className="font-display text-base font-bold text-[#0F172A]">
            2025–2026 RRB Examination Cycles & Paper Question Weightage
          </h2>
          <p className="text-xs text-[#64748B]">
            Official CBT section counts for Mathematics, Reasoning & General Studies across all 5 exams
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                <th className="py-2.5 px-4">Exam · Stage</th>
                <th className="py-2.5 px-3">CEN Cycle</th>
                <th className="py-2.5 px-3">2025–2026 Window</th>
                <th className="py-2.5 px-3 text-right">Math</th>
                <th className="py-2.5 px-3 text-right">Reas.</th>
                <th className="py-2.5 px-3 text-right">GS / GA</th>
                <th className="py-2.5 px-4">Primary Focus</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {EXAM_SCHEDULES_2025_2026.map((row) => (
                <tr key={row.id} className="hover:bg-[#F8FAFC]">
                  <td className="py-2.5 px-4 font-semibold text-[#0F172A] whitespace-nowrap">
                    {row.exam} <span className="text-[#64748B] font-normal">· {row.stage}</span>
                  </td>
                  <td className="py-2.5 px-3 text-[#475569] whitespace-nowrap">{row.cycle}</td>
                  <td className="py-2.5 px-3 text-[#475569] whitespace-nowrap">{row.dateRange}</td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold text-[#1D4ED8] tabular-nums">
                    {row.mathQuestionsPerPaper}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold text-[#7C3AED] tabular-nums">
                    {row.reasoningQuestionsPerPaper ?? 25}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold text-[#0F766E] tabular-nums">
                    {row.gsQuestionsPerPaper ?? 40}
                  </td>
                  <td className="py-2.5 px-4 text-[#475569]">{row.primaryFocus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
