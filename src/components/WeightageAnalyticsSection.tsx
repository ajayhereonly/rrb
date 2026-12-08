import { useMemo, useState } from 'react';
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
import { ArrowUpRight, Download } from 'lucide-react';
import { ALL_EXAMS } from '../data';
import { ExamName, ExamYear, MathQuestion } from '../types/exam';
import { computeAnalytics } from '../utils/analytics';

interface WeightageAnalyticsSectionProps {
  allQuestions: MathQuestion[];
  onSelectChapter: (chapterId: string) => void;
  onDownloadMasterPdf: () => void;
  isGeneratingPdf: boolean;
}

export function WeightageAnalyticsSection({
  allQuestions,
  onSelectChapter,
  onDownloadMasterPdf,
  isGeneratingPdf,
}: WeightageAnalyticsSectionProps) {
  const [yearFilter, setYearFilter] = useState<'all' | ExamYear>('all');
  const [examFilter, setExamFilter] = useState<'all' | ExamName>('all');

  const filteredQuestions = useMemo(() => {
    return allQuestions.filter((q) => {
      if (yearFilter !== 'all' && q.year !== yearFilter) return false;
      if (examFilter !== 'all' && q.exam !== examFilter) return false;
      return true;
    });
  }, [allQuestions, yearFilter, examFilter]);

  const analytics = useMemo(() => computeAnalytics(filteredQuestions), [filteredQuestions]);

  const topChapters = analytics.chaptersByRank.filter((c) => c.count > 0);
  const topSubTopics = analytics.topSubTopics.slice(0, 14);
  const top3 = topChapters.slice(0, 3);

  return (
    <div className="space-y-8">
      {/* Header & Interactive Filter Controls */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div>
          <p className="text-xs font-medium text-[#64748B] mb-1">
            2025–2026 RRB Mathematics Trend Analytics · Embedded Automatically in PDF Exports
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
            Chapter &amp; Sub-Topic Weightage Graphs
          </h1>
          <p className="text-sm text-[#475569] mt-1 max-w-[68ch]">
            Inspect which chapters and specific question archetypes contributed the highest share of
            questions across 2025 and 2026 shifts. Click any chapter bar to open its solved questions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {/* Year Segmented Control */}
          <div
            role="group"
            aria-label="Filter analytics by year"
            className="inline-flex items-center p-1 bg-[#F1F5F9] rounded-lg border border-[#E2E8F0]"
          >
            {(['all', 2025, 2026] as const).map((yr) => {
              const active = yearFilter === yr;
              return (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setYearFilter(yr)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-[#1D4ED8] shadow-xs'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {yr === 'all' ? '2025 & 2026' : yr}
                </button>
              );
            })}
          </div>

          {/* Exam Selector */}
          <select
            aria-label="Filter analytics by RRB exam"
            value={examFilter}
            onChange={(e) => setExamFilter(e.target.value as 'all' | ExamName)}
            className="px-3 py-2 text-xs font-semibold text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
          >
            <option value="all">All 5 RRB Exams</option>
            {ALL_EXAMS.map((ex) => (
              <option key={ex} value={ex}>
                {ex}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={isGeneratingPdf}
            onClick={onDownloadMasterPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>Export PDF with Graphs</span>
          </button>
        </div>
      </div>

      {/* Top 3 Highest-Weightage Summary Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {top3.map((ch, idx) => (
          <button
            key={ch.chapterId}
            type="button"
            onClick={() => onSelectChapter(ch.chapterId)}
            className="text-left bg-white border border-[#E2E8F0] hover:border-[#1D4ED8] rounded-xl p-5 transition-colors group"
          >
            <div className="flex items-center justify-between text-xs text-[#64748B] mb-2">
              <span className="font-mono font-semibold text-[#1D4ED8]">
                Rank #{idx + 1} Highest Weightage
              </span>
              <ArrowUpRight className="w-4 h-4 text-[#64748B] group-hover:text-[#1D4ED8] transition-colors" />
            </div>
            <h2 className="font-display text-base font-bold text-[#0F172A] mb-1">
              {ch.name}
            </h2>
            <p className="font-mono text-sm font-semibold text-[#0F172A] tabular-nums">
              {ch.count} Questions ({ch.percentage}% of total)
            </p>
            <p className="text-xs text-[#64748B] mt-1 font-mono tabular-nums">
              2025: {ch.count2025} Qs · 2026: {ch.count2026} Qs · {ch.avgPerShift}
            </p>
          </button>
        ))}
      </div>

      {/* Graph 1: Chapter-Wise Weightage Horizontal Bar Chart */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-5">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              01. Chapter-Wise Question Weightage (Ranked Most to Least Asked)
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Active scope: {analytics.totalQuestions} questions across {analytics.uniqueShiftCount} shifts ·
              Cobalt = Very High Yield, Blue = High Yield, Slate = Medium Yield
            </p>
          </div>
          <span className="font-mono text-xs text-[#475569] tabular-nums">
            Click any bar to study chapter
          </span>
        </div>

        <div className="w-full h-[500px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={topChapters}
              layout="vertical"
              margin={{ top: 4, right: 44, left: 10, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
              <XAxis
                type="number"
                tick={{ fill: '#64748B', fontSize: 12, fontFamily: 'IBM Plex Mono' }}
                axisLine={{ stroke: '#CBD5E1' }}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="shortName"
                width={155}
                tick={{ fill: '#0F172A', fontSize: 12, fontFamily: 'DM Sans', fontWeight: 500 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: '#F1F5F9' }}
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#E2E8F0',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontFamily: 'DM Sans',
                }}
                formatter={(value) => {
                  const num = Number(value ?? 0);
                  const pct =
                    analytics.totalQuestions > 0
                      ? ((num / analytics.totalQuestions) * 100).toFixed(1)
                      : '0';
                  return [`${num} Questions (${pct}%)`, 'Weightage'];
                }}
              />
              <Bar
                dataKey="count"
                radius={[0, 4, 4, 0]}
                barSize={20}
                onClick={(entry) => {
                  const payload = (
                    entry as unknown as {
                      chapterId?: string;
                      payload?: { chapterId?: string };
                    }
                  );
                  const cid = payload?.payload?.chapterId ?? payload?.chapterId;
                  if (cid) {
                    onSelectChapter(cid);
                  }
                }}
                className="cursor-pointer"
              >
                {topChapters.map((entry) => {
                  const fill =
                    entry.priorityTier === 'Very High'
                      ? '#1D4ED8'
                      : entry.priorityTier === 'High'
                        ? '#3B82F6'
                        : '#64748B';
                  return <Cell key={entry.chapterId} fill={fill} />;
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Graph 2 & Graph 3 Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Graph 2: Most Repeated Specific Sub-Topics */}
        <section className="xl:col-span-7 bg-white border border-[#E2E8F0] rounded-xl p-6">
          <div className="mb-5">
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              02. Top Recurring Specific Sub-Topics (Most Frequently Asked)
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Exact question templates repeated most frequently inside RRB 2025–2026 shifts.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs font-semibold text-[#64748B]">
                  <th className="py-2.5 pr-3">#</th>
                  <th className="py-2.5 pr-3">Specific Topic</th>
                  <th className="py-2.5 pr-3">Chapter</th>
                  <th className="py-2.5 pr-3 text-right">Count</th>
                  <th className="py-2.5 text-right">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-sm">
                {topSubTopics.map((st, idx) => (
                  <tr
                    key={`${st.chapterId}-${st.subTopic}`}
                    onClick={() => onSelectChapter(st.chapterId)}
                    className="hover:bg-[#F8FAFC] cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 pr-3 font-mono text-xs text-[#64748B] tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </td>
                    <td className="py-2.5 pr-3 font-medium text-[#0F172A]">{st.subTopic}</td>
                    <td className="py-2.5 pr-3 text-xs text-[#475569] whitespace-nowrap">
                      {st.chapterShortName}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono text-xs font-semibold text-[#047857] tabular-nums">
                      {st.count}
                    </td>
                    <td className="py-2.5 text-right font-mono text-xs text-[#475569] tabular-nums">
                      {st.percentage}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Graph 3: Exam-Wise Domain Breakdown Stacked Bar */}
        <section className="xl:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              03. Exam-Wise Domain Split
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5 mb-5">
              Comparing Arithmetic, Number System, Time &amp; Motion, Advanced Math, and Statistics across each RRB exam.
            </p>

            <div className="w-full h-[320px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analytics.examBreakdown}
                  margin={{ top: 8, right: 12, left: -16, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="shortExam"
                    tick={{ fill: '#0F172A', fontSize: 11, fontFamily: 'DM Sans', fontWeight: 600 }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E2E8F0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Bar
                    dataKey="commercialArithmetic"
                    name="Commercial Arithmetic"
                    stackId="a"
                    fill="#1D4ED8"
                  />
                  <Bar
                    dataKey="numberSystemCore"
                    name="Number System & Core"
                    stackId="a"
                    fill="#0284C7"
                  />
                  <Bar
                    dataKey="advancedMath"
                    name="Advanced Math"
                    stackId="a"
                    fill="#047857"
                  />
                  <Bar
                    dataKey="timeMotion"
                    name="Time & Motion"
                    stackId="a"
                    fill="#B45309"
                  />
                  <Bar
                    dataKey="statisticsDi"
                    name="Statistics & DI"
                    stackId="a"
                    fill="#64748B"
                    radius={[3, 3, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Domain Share Summary */}
          <div className="mt-6 pt-5 border-t border-[#E2E8F0] space-y-2.5">
            <p className="text-xs font-semibold text-[#0F172A]">
              Overall Mathematics Branch Share
            </p>
            {analytics.categorySummary.map((cat) => (
              <div key={cat.category} className="flex items-center justify-between text-xs">
                <span className="text-[#475569]">{cat.shortLabel}</span>
                <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                  {cat.count} Qs ({cat.percentage}%)
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
