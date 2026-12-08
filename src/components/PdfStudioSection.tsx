import { useMemo, useState } from 'react';
import { Check, Download, FileText } from 'lucide-react';
import { ALL_EXAMS, CHAPTERS } from '../data';
import {
  ChapterMeta,
  ExamName,
  ExamYear,
  MathQuestion,
  PdfExportConfig,
  PdfOutputMode,
} from '../types/exam';
import { estimatePdfPageCount } from '../utils/pdfGenerator';

interface PdfStudioSectionProps {
  allQuestions: MathQuestion[];
  isGeneratingPdf: boolean;
  onDownloadMasterPdf: () => void;
  onDownloadChapterPdf: (chapter: ChapterMeta) => void;
  onDownloadCustomPdf: (config: PdfExportConfig) => void;
}

export function PdfStudioSection({
  allQuestions,
  isGeneratingPdf,
  onDownloadMasterPdf,
  onDownloadChapterPdf,
  onDownloadCustomPdf,
}: PdfStudioSectionProps) {
  const [selectedExams, setSelectedExams] = useState<ExamName[]>([...ALL_EXAMS]);
  const [selectedYears, setSelectedYears] = useState<ExamYear[]>([2025, 2026]);
  const [selectedChapterIds, setSelectedChapterIds] = useState<string[]>(
    CHAPTERS.map((c) => c.id)
  );
  const [outputMode, setOutputMode] = useState<PdfOutputMode>('full-solved');
  const [includeCover, setIncludeCover] = useState(true);
  const [includeAnalyticsGraphs, setIncludeAnalyticsGraphs] = useState(true);
  const [includeFormulaSheets, setIncludeFormulaSheets] = useState(true);

  const toggleExam = (exam: ExamName) => {
    setSelectedExams((prev) => {
      if (prev.includes(exam)) {
        return prev.length > 1 ? prev.filter((e) => e !== exam) : prev;
      }
      return [...prev, exam];
    });
  };

  const toggleYear = (yr: ExamYear) => {
    setSelectedYears((prev) => {
      if (prev.includes(yr)) {
        return prev.length > 1 ? prev.filter((y) => y !== yr) : prev;
      }
      return [...prev, yr].sort();
    });
  };

  const toggleChapter = (id: string) => {
    setSelectedChapterIds((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  const matchingQuestions = useMemo(() => {
    return allQuestions.filter(
      (q) =>
        selectedExams.includes(q.exam) &&
        selectedYears.includes(q.year) &&
        selectedChapterIds.includes(q.chapterId)
    );
  }, [allQuestions, selectedExams, selectedYears, selectedChapterIds]);

  const customConfig: PdfExportConfig = useMemo(() => {
    const yearTag = selectedYears.join('_');
    const modeTag = outputMode === 'full-solved' ? 'Solved' : 'Practice_Workbook';
    return {
      title: `RRB Mathematics ${selectedYears.join('–')} Custom Compendium`,
      subtitle: `${selectedExams.join(', ')} · ${selectedChapterIds.length} Chapters · English Edition`,
      filename: `RRB_Math_${yearTag}_Custom_${selectedChapterIds.length}Ch_${modeTag}.pdf`,
      selectedExams,
      selectedYears,
      selectedChapterIds,
      includeCover,
      includeAnalyticsGraphs,
      includeFormulaSheets,
      outputMode,
    };
  }, [
    selectedExams,
    selectedYears,
    selectedChapterIds,
    includeCover,
    includeAnalyticsGraphs,
    includeFormulaSheets,
    outputMode,
  ]);

  const estimatedPages = useMemo(
    () => estimatePdfPageCount(matchingQuestions, customConfig),
    [matchingQuestions, customConfig]
  );

  const masterPages = useMemo(
    () =>
      estimatePdfPageCount(allQuestions, {
        title: '',
        subtitle: '',
        filename: '',
        selectedExams: ALL_EXAMS,
        selectedYears: [2025, 2026],
        selectedChapterIds: CHAPTERS.map((c) => c.id),
        includeCover: true,
        includeAnalyticsGraphs: true,
        includeFormulaSheets: true,
        outputMode: 'full-solved',
      }),
    [allQuestions]
  );

  return (
    <div className="space-y-10">
      {/* Master Full Compendium Banner */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-[#64748B]">
            Ready-to-Print Publication · English Only · 2025 &amp; 2026 All Shifts
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
            Master Full Compendium PDF (~{masterPages} Pages)
          </h1>
          <p className="text-sm text-[#475569] leading-relaxed">
            Compiles the complete English book in one click: Cover Page, Dynamic Table of
            Contents with exact page numbers, 2025–2026 Exam Schedule, 3 High-Resolution
            Topic &amp; Chapter Weightage Graphs, Core Formula Sheets, and all{' '}
            {allQuestions.length} verified questions across all 16 chapters with step-by-step
            solutions and shortcut tricks.
          </p>
        </div>

        <button
          type="button"
          disabled={isGeneratingPdf}
          onClick={onDownloadMasterPdf}
          className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>{isGeneratingPdf ? 'Compiling PDF...' : 'Download Master Full PDF'}</span>
        </button>
      </section>

      {/* Custom Filtered PDF Builder */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              Custom English PDF Builder
            </h2>
            <p className="text-sm text-[#475569] mt-0.5">
              Tailor your PDF by specific RRB exam, year (2025 / 2026), chapter subset, or
              practice-sheet format.
            </p>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="text-right font-mono tabular-nums">
              <p className="text-xs text-[#64748B]">Estimated Output</p>
              <p className="text-sm font-bold text-[#0F172A]">
                {matchingQuestions.length} Qs · ~{estimatedPages} pages
              </p>
            </div>
            <button
              type="button"
              disabled={isGeneratingPdf || matchingQuestions.length === 0}
              onClick={() => onDownloadCustomPdf(customConfig)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span>Generate Custom PDF</span>
            </button>
          </div>
        </div>

        <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Settings Column */}
          <div className="lg:col-span-5 space-y-6">
            {/* Years */}
            <div>
              <p className="text-xs font-bold text-[#0F172A] mb-2.5">
                01. Exam Years (Strictly 2025–2026)
              </p>
              <div className="flex items-center gap-2">
                {([2025, 2026] as const).map((yr) => {
                  const active = selectedYears.includes(yr);
                  return (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => toggleYear(yr)}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                        active
                          ? 'bg-[#EFF6FF] border-[#1D4ED8] text-[#1D4ED8]'
                          : 'bg-white border-[#E2E8F0] text-[#475569] hover:text-[#0F172A]'
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5" />}
                      <span>{yr} Shifts</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Exams */}
            <div>
              <p className="text-xs font-bold text-[#0F172A] mb-2.5">
                02. RRB Examinations Included
              </p>
              <div className="flex flex-wrap gap-2">
                {ALL_EXAMS.map((exam) => {
                  const active = selectedExams.includes(exam);
                  return (
                    <button
                      key={exam}
                      type="button"
                      onClick={() => toggleExam(exam)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#EFF6FF] border-[#1D4ED8] text-[#1D4ED8]'
                          : 'bg-white border-[#E2E8F0] text-[#475569] hover:text-[#0F172A]'
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5" />}
                      <span>{exam}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Output Format */}
            <div>
              <p className="text-xs font-bold text-[#0F172A] mb-2.5">
                03. Solution &amp; Layout Mode
              </p>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setOutputMode('full-solved')}
                  className={`w-full text-left p-3.5 rounded-lg border transition-colors ${
                    outputMode === 'full-solved'
                      ? 'bg-[#EFF6FF] border-[#1D4ED8]'
                      : 'bg-white border-[#E2E8F0] hover:bg-[#F8FAFC]'
                  }`}
                >
                  <p className="text-xs font-bold text-[#0F172A]">
                    Complete Solved Book (Steps + Shortcut Tricks + Formulas)
                  </p>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Every question followed immediately by detailed derivation, shortcut trick box,
                    and key formula.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setOutputMode('practice-workbook')}
                  className={`w-full text-left p-3.5 rounded-lg border transition-colors ${
                    outputMode === 'practice-workbook'
                      ? 'bg-[#EFF6FF] border-[#1D4ED8]'
                      : 'bg-white border-[#E2E8F0] hover:bg-[#F8FAFC]'
                  }`}
                >
                  <p className="text-xs font-bold text-[#0F172A]">
                    Practice Workbook (Questions + Chapter-End Answer Keys)
                  </p>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Compact self-testing paper layout with verified answer keys grouped at the end
                    of each chapter.
                  </p>
                </button>
              </div>
            </div>

            {/* Section Toggles */}
            <div>
              <p className="text-xs font-bold text-[#0F172A] mb-2.5">
                04. Embedded Publication Sections
              </p>
              <div className="space-y-2 text-xs text-[#334155]">
                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={includeCover}
                    onChange={(e) => setIncludeCover(e.target.checked)}
                    className="w-4 h-4 accent-[#1D4ED8] rounded"
                  />
                  <span>Include Cover Page &amp; Dynamic Table of Contents</span>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={includeAnalyticsGraphs}
                    onChange={(e) => setIncludeAnalyticsGraphs(e.target.checked)}
                    className="w-4 h-4 accent-[#1D4ED8] rounded"
                  />
                  <span>
                    Embed High-DPI Weightage Graphs (Top Chapters, Sub-Topics &amp; Exam Split)
                  </span>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={includeFormulaSheets}
                    onChange={(e) => setIncludeFormulaSheets(e.target.checked)}
                    className="w-4 h-4 accent-[#1D4ED8] rounded"
                  />
                  <span>Include Chapter-Opening Core Formula Reference Boxes</span>
                </label>
              </div>
            </div>
          </div>

          {/* Right Chapter Selector Column */}
          <div className="lg:col-span-7">
            <div className="flex items-center justify-between gap-3 mb-3">
              <p className="text-xs font-bold text-[#0F172A]">
                05. Select Chapters ({selectedChapterIds.length} of {CHAPTERS.length} selected)
              </p>
              <div className="flex items-center gap-3 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setSelectedChapterIds(CHAPTERS.map((c) => c.id))}
                  className="text-[#1D4ED8] hover:underline"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedChapterIds(
                      CHAPTERS.filter((c) => c.priorityTier === 'Very High').map((c) => c.id)
                    )
                  }
                  className="text-[#047857] hover:underline"
                >
                  Very High Yield Only
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedChapterIds([])}
                  className="text-[#64748B] hover:text-[#0F172A]"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {CHAPTERS.map((ch) => {
                const active = selectedChapterIds.includes(ch.id);
                const qCount = allQuestions.filter(
                  (q) =>
                    q.chapterId === ch.id &&
                    selectedExams.includes(q.exam) &&
                    selectedYears.includes(q.year)
                ).length;

                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => toggleChapter(ch.id)}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border text-left transition-colors ${
                      active
                        ? 'bg-[#EFF6FF] border-[#1D4ED8]'
                        : 'bg-white border-[#E2E8F0] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0F172A] truncate">
                        <span className="font-mono text-[#64748B] mr-1.5 tabular-nums">
                          {String(ch.order).padStart(2, '0')}.
                        </span>
                        {ch.shortName}
                      </p>
                      <p className="text-[11px] text-[#64748B] font-mono tabular-nums">
                        {ch.priorityTier} · {qCount} Qs
                      </p>
                    </div>
                    <span
                      className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                        active
                          ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                          : 'border-[#CBD5E1] bg-white'
                      }`}
                    >
                      {active && <Check className="w-3 h-3" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Direct Individual Chapter-Wise PDF Downloads */}
      <section>
        <div className="mb-4">
          <h2 className="font-display text-xl font-bold text-[#0F172A]">
            Individual Chapter-Wise PDF Downloads (All 16 Chapters)
          </h2>
          <p className="text-sm text-[#475569] mt-0.5">
            Each standalone chapter PDF includes a cover sheet, sub-topic frequency graph,
            formula box, and full step-by-step solved 2025–2026 shift questions.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {CHAPTERS.map((ch) => {
            const count = allQuestions.filter((q) => q.chapterId === ch.id).length;
            return (
              <div
                key={ch.id}
                className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-col justify-between gap-4"
              >
                <div>
                  <p className="font-mono text-xs text-[#64748B] tabular-nums mb-1">
                    Chapter {String(ch.order).padStart(2, '0')} · {count} Qs · {ch.priorityTier}
                  </p>
                  <h3 className="font-display text-sm font-bold text-[#0F172A]">
                    {ch.name}
                  </h3>
                </div>

                <button
                  type="button"
                  disabled={isGeneratingPdf}
                  onClick={() => onDownloadChapterPdf(ch)}
                  className="inline-flex items-center justify-center gap-1.5 w-full px-3 py-2 text-xs font-semibold text-[#1D4ED8] bg-[#F8FAFC] hover:bg-[#EFF6FF] border border-[#E2E8F0] hover:border-[#1D4ED8] disabled:opacity-50 rounded-lg transition-colors"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>Download Chapter PDF</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
