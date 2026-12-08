import React, { useMemo, useState } from 'react';
import {
  ALL_CHAPTERS,
  ALL_EXAMS,
  ALL_QUESTIONS,
  GS_CHAPTERS,
  GS_QUESTIONS,
  MATH_CHAPTERS,
  MATH_QUESTIONS,
  REASONING_CHAPTERS,
  REASONING_QUESTIONS,
  SUBJECTS,
  SUBJECT_MAP,
  getChaptersBySubject,
} from '../data';
import {
  ChapterMeta,
  ExamName,
  ExamYear,
  PdfExportConfig,
  PdfOutputMode,
  SubjectId,
  SubjectScope,
} from '../types/exam';
import { estimatePdfPageCount } from '../utils/pdfGenerator';
import { SubjectSwitcher } from './SubjectSwitcher';
import {
  FileDown,
  BookOpen,
  SlidersHorizontal,
  Layers,
  CheckSquare,
  Square,
} from 'lucide-react';

interface PdfStudioSectionProps {
  onDownloadAllInOnePdf: () => void;
  onDownloadSubjectMasterPdf: (subject: SubjectId) => void;
  onDownloadChapterPdf: (chapter: ChapterMeta) => void;
  onDownloadCustomPdf: (config: PdfExportConfig) => void;
  isGeneratingPdf: boolean;
}

export const PdfStudioSection: React.FC<PdfStudioSectionProps> = ({
  onDownloadAllInOnePdf,
  onDownloadSubjectMasterPdf,
  onDownloadChapterPdf,
  onDownloadCustomPdf,
  isGeneratingPdf,
}) => {
  // Custom PDF builder state
  const [builderScope, setBuilderScope] = useState<SubjectScope>('all');
  const [selectedExams, setSelectedExams] = useState<ExamName[]>(ALL_EXAMS);
  const [selectedYears, setSelectedYears] = useState<ExamYear[]>([2025, 2026]);
  const [selectedChapterIds, setSelectedChapterIds] = useState<string[]>(
    ALL_CHAPTERS.map((c) => c.id)
  );
  const [outputMode, setOutputMode] = useState<PdfOutputMode>('full-solved');
  const [includeGraphs, setIncludeGraphs] = useState(true);
  const [includeFormulas, setIncludeFormulas] = useState(true);

  // Chapter-wise individual PDF browser subject tab
  const [chapterBrowseSubject, setChapterBrowseSubject] = useState<SubjectId>('math');

  const builderChapters = useMemo(() => getChaptersBySubject(builderScope), [builderScope]);

  const handleBuilderScopeChange = (nextScope: SubjectScope) => {
    setBuilderScope(nextScope);
    setSelectedChapterIds(getChaptersBySubject(nextScope).map((c) => c.id));
  };

  const toggleExam = (exam: ExamName) => {
    setSelectedExams((prev) =>
      prev.includes(exam) ? (prev.length > 1 ? prev.filter((e) => e !== exam) : prev) : [...prev, exam]
    );
  };

  const toggleYear = (yr: ExamYear) => {
    setSelectedYears((prev) =>
      prev.includes(yr) ? (prev.length > 1 ? prev.filter((y) => y !== yr) : prev) : [...prev, yr]
    );
  };

  const toggleChapter = (id: string) => {
    setSelectedChapterIds((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  const selectAllVisibleChapters = () => {
    setSelectedChapterIds(builderChapters.map((c) => c.id));
  };

  const clearVisibleChapters = () => {
    setSelectedChapterIds([]);
  };

  const customFilteredQuestions = useMemo(() => {
    return ALL_QUESTIONS.filter(
      (q) =>
        selectedExams.includes(q.exam) &&
        selectedYears.includes(q.year) &&
        selectedChapterIds.includes(q.chapterId)
    );
  }, [selectedExams, selectedYears, selectedChapterIds]);

  const customConfig: PdfExportConfig = useMemo(() => {
    const scopeName =
      builderScope === 'all' ? 'All_3_Subjects' : SUBJECT_MAP[builderScope].shortName.replace(/\s+/g, '_');
    return {
      title:
        builderScope === 'all'
          ? 'RRB 2025-2026 Custom Multi-Subject Compendium'
          : `RRB ${SUBJECT_MAP[builderScope].name} 2025-2026 Custom Compendium`,
      subtitle: `${selectedChapterIds.length} Selected Chapters across ${selectedExams.join(', ')} (${selectedYears.join(' & ')}) — English Edition`,
      filename: `RRB_${scopeName}_2025_2026_Custom_${outputMode === 'full-solved' ? 'Solved' : 'Workbook'}.pdf`,
      subjectScope: builderScope,
      selectedExams,
      selectedYears,
      selectedChapterIds,
      includeCover: true,
      includeAnalyticsGraphs: includeGraphs,
      includeFormulaSheets: includeFormulas,
      outputMode,
    };
  }, [
    builderScope,
    selectedExams,
    selectedYears,
    selectedChapterIds,
    includeGraphs,
    includeFormulas,
    outputMode,
  ]);

  const estimatedPages = useMemo(
    () => estimatePdfPageCount(customFilteredQuestions, customConfig),
    [customFilteredQuestions, customConfig]
  );

  const chapterBrowseList = useMemo(
    () => getChaptersBySubject(chapterBrowseSubject),
    [chapterBrowseSubject]
  );

  const questionCountByChapter = useMemo(() => {
    const map = new Map<string, number>();
    for (const q of ALL_QUESTIONS) {
      map.set(q.chapterId, (map.get(q.chapterId) || 0) + 1);
    }
    return map;
  }, []);

  const subjectCards = [
    {
      id: 'math' as SubjectId,
      chapters: MATH_CHAPTERS.length,
      questions: MATH_QUESTIONS.length,
      subtitle: 'All 16 Math chapters · Formulas, Shortcut Tricks & Weightage Graphs',
    },
    {
      id: 'reasoning' as SubjectId,
      chapters: REASONING_CHAPTERS.length,
      questions: REASONING_QUESTIONS.length,
      subtitle: 'All 14 Reasoning chapters · Logic Rules, Quick Tricks & Shift Trends',
    },
    {
      id: 'gs' as SubjectId,
      chapters: GS_CHAPTERS.length,
      questions: GS_QUESTIONS.length,
      subtitle: 'All 12 GS chapters · NCERT Science, Polity, History, Railways & 2025–26 CA',
    },
  ];

  return (
    <div className="space-y-8">
      {/* 1. ALL-IN-ONE MASTER COMPENDIUM + 3 SUBJECT MASTER PDFS */}
      <section className="space-y-4">
        {/* Primary All-in-One Banner */}
        <div className="bg-[#0F172A] text-white rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#93C5FD]">
              <Layers className="w-3.5 h-3.5" />
              English Edition · Strictly 2025 & 2026 RRB Shifts
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              All-in-One 3-Subject Master Compendium PDF
            </h1>
            <p className="text-sm text-[#CBD5E1] leading-relaxed">
              Every verified question from Mathematics ({MATH_QUESTIONS.length}), Reasoning (
              {REASONING_QUESTIONS.length}), and General Studies ({GS_QUESTIONS.length}) compiled
              chapter-wise across all 42 chapters ({ALL_QUESTIONS.length} questions total) with
              high-resolution topic weightage graphs, step-by-step solutions, shortcuts, and revision
              sheets.
            </p>
          </div>

          <button
            type="button"
            disabled={isGeneratingPdf}
            onClick={onDownloadAllInOnePdf}
            className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-white text-[#0F172A] text-sm font-bold hover:bg-[#F1F5F9] disabled:opacity-60 transition-colors"
          >
            <FileDown className="w-4 h-4" />
            {isGeneratingPdf ? 'Generating PDF...' : 'Download All-in-One PDF'}
          </button>
        </div>

        {/* 3 Subject-Wise Master PDF Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {subjectCards.map((card) => {
            const meta = SUBJECT_MAP[card.id];
            return (
              <div
                key={card.id}
                className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className={`font-bold uppercase tracking-wider ${meta.accentTextClass}`}>
                      {meta.name}
                    </span>
                    <span className="font-mono text-[#64748B] tabular-nums">
                      {card.chapters} Ch · {card.questions} Qs
                    </span>
                  </div>
                  <h2 className="font-display text-base font-bold text-[#0F172A]">
                    {meta.name} Master Compendium PDF
                  </h2>
                  <p className="text-xs text-[#475569] mt-1 leading-relaxed">{card.subtitle}</p>
                </div>

                <button
                  type="button"
                  disabled={isGeneratingPdf}
                  onClick={() => onDownloadSubjectMasterPdf(card.id)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B] disabled:opacity-60 transition-colors"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  Download {meta.shortName} Master PDF
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. CUSTOM ENGLISH PDF BUILDER */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] mb-1">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Custom Publication Composer
            </div>
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              Build a Custom Filtered English PDF
            </h2>
            <p className="text-xs text-[#64748B]">
              Pick any combination of subjects, exams, years, and specific chapters — Solved or
              Practice Workbook format
            </p>
          </div>
          <SubjectSwitcher
            variant="analytics"
            value={builderScope}
            onChange={handleBuilderScopeChange}
            showCounts={false}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Settings */}
          <div className="lg:col-span-5 space-y-5">
            <div>
              <div className="text-xs font-semibold text-[#0F172A] mb-2">RRB Exams</div>
              <div className="flex flex-wrap gap-1.5">
                {ALL_EXAMS.map((exam) => {
                  const active = selectedExams.includes(exam);
                  return (
                    <button
                      key={exam}
                      type="button"
                      onClick={() => toggleExam(exam)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-[#0F172A] text-white border-[#0F172A]'
                          : 'bg-white text-[#475569] border-[#CBD5E1]'
                      }`}
                    >
                      {exam.replace('RRB ', '')}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-xs font-semibold text-[#0F172A] mb-2">Exam Years</div>
                <div className="flex items-center gap-1.5">
                  {([2025, 2026] as ExamYear[]).map((yr) => {
                    const active = selectedYears.includes(yr);
                    return (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => toggleYear(yr)}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-mono font-semibold border transition-colors ${
                          active
                            ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                            : 'bg-white text-[#475569] border-[#CBD5E1]'
                        }`}
                      >
                        {yr}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-[#0F172A] mb-2">Output Mode</div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setOutputMode('full-solved')}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      outputMode === 'full-solved'
                        ? 'bg-[#0F172A] text-white border-[#0F172A]'
                        : 'bg-white text-[#475569] border-[#CBD5E1]'
                    }`}
                  >
                    Solved
                  </button>
                  <button
                    type="button"
                    onClick={() => setOutputMode('practice-workbook')}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      outputMode === 'practice-workbook'
                        ? 'bg-[#0F172A] text-white border-[#0F172A]'
                        : 'bg-white text-[#475569] border-[#CBD5E1]'
                    }`}
                  >
                    Workbook
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#F1F5F9]">
              <label className="flex items-center gap-2 text-xs text-[#334155] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeGraphs}
                  onChange={(e) => setIncludeGraphs(e.target.checked)}
                  className="rounded border-[#94A3B8]"
                />
                Include Topic Weightage & Shift Trend Graphs
              </label>
              <label className="flex items-center gap-2 text-xs text-[#334155] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeFormulas}
                  onChange={(e) => setIncludeFormulas(e.target.checked)}
                  className="rounded border-[#94A3B8]"
                />
                Include Chapter Formulas / Logic Rules / Key Revision Facts
              </label>
            </div>

            {/* Build Summary + CTA */}
            <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#475569]">Matched Questions</span>
                <span className="font-mono font-bold text-[#0F172A] tabular-nums">
                  {customFilteredQuestions.length} Qs
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#475569]">Estimated PDF Length</span>
                <span className="font-mono font-bold text-[#1D4ED8] tabular-nums">
                  ~{estimatedPages} A4 Pages
                </span>
              </div>
              <button
                type="button"
                disabled={isGeneratingPdf || customFilteredQuestions.length === 0}
                onClick={() => onDownloadCustomPdf(customConfig)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-[#1E40AF] disabled:opacity-50 transition-colors"
              >
                <FileDown className="w-4 h-4" />
                {isGeneratingPdf ? 'Generating Custom PDF...' : 'Generate Custom English PDF'}
              </button>
            </div>
          </div>

          {/* Right Chapter Multi-Select */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#0F172A]">
                Select Chapters ({selectedChapterIds.length} / {builderChapters.length})
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={selectAllVisibleChapters}
                  className="text-[#1D4ED8] font-semibold hover:underline"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={clearVisibleChapters}
                  className="text-[#64748B] font-medium hover:text-[#0F172A]"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
              {builderChapters.map((ch) => {
                const checked = selectedChapterIds.includes(ch.id);
                const subj = ch.subject ?? 'math';
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => toggleChapter(ch.id)}
                    className={`text-left px-3 py-2 rounded-lg border text-xs flex items-center justify-between gap-2 transition-colors ${
                      checked
                        ? 'bg-[#EFF6FF] border-[#BFDBFE] text-[#0F172A]'
                        : 'bg-white border-[#E2E8F0] text-[#64748B] hover:border-[#CBD5E1]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      {checked ? (
                        <CheckSquare className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                      ) : (
                        <Square className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                      )}
                      <span className="truncate font-medium">
                        {builderScope === 'all' && (
                          <span className={`font-semibold mr-1 ${SUBJECT_MAP[subj].accentTextClass}`}>
                            [{SUBJECT_MAP[subj].shortName === 'General Studies' ? 'GS' : SUBJECT_MAP[subj].shortName}]
                          </span>
                        )}
                        {ch.shortName}
                      </span>
                    </span>
                    <span className="font-mono text-[11px] text-[#64748B] shrink-0 tabular-nums">
                      {questionCountByChapter.get(ch.id) || 0}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 3. INDIVIDUAL CHAPTER-WISE STANDALONE PDF DOWNLOADS (ALL 42 CHAPTERS) */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-2 border-b border-[#E2E8F0]">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
              <BookOpen className="w-3.5 h-3.5" />
              All 42 Individual Chapter PDFs
            </div>
            <h2 className="font-display text-lg font-bold text-[#0F172A] mt-0.5">
              Standalone Chapter-Wise PDF Downloads
            </h2>
            <p className="text-xs text-[#64748B]">
              Each chapter PDF includes a cover sheet, sub-topic frequency chart, revision sheet,
              and complete English solutions.
            </p>
          </div>
          <SubjectSwitcher
            variant="three"
            value={chapterBrowseSubject}
            onChange={setChapterBrowseSubject}
            showCounts={false}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {chapterBrowseList.map((ch) => {
            const subj = ch.subject ?? 'math';
            const meta = SUBJECT_MAP[subj];
            const count = questionCountByChapter.get(ch.id) || 0;
            return (
              <div
                key={ch.id}
                className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-col justify-between space-y-3 hover:border-[#CBD5E1] transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-[#64748B] tabular-nums">
                    <span className={`font-semibold ${meta.accentTextClass}`}>
                      Ch. {String(ch.order).padStart(2, '0')} · {meta.shortName}
                    </span>
                    <span>{count} Qs</span>
                  </div>
                  <h3 className="font-display text-sm font-bold text-[#0F172A] mt-1">{ch.name}</h3>
                  <p className="text-[11px] text-[#64748B] mt-1">
                    {ch.priorityTier} Priority · {ch.avgPerShift}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isGeneratingPdf}
                  onClick={() => onDownloadChapterPdf(ch)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A] text-xs font-semibold hover:bg-[#0F172A] hover:text-white hover:border-[#0F172A] disabled:opacity-50 transition-colors"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  Download Chapter PDF
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Summary Footer Note for All 3 Subjects */}
      <div className="text-xs text-[#64748B] text-center">
        Supported Master Compendiums:{' '}
        {SUBJECTS.map((s) => s.name).join(' · ')} · All PDFs generated directly in-browser in
        clean A4 English layout.
      </div>
    </div>
  );
};
