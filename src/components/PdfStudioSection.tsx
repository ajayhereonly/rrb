import React, { useEffect, useMemo, useState } from 'react';
import {
  SUBJECT_MAP,
  getChaptersBySubject,
  getChaptersByTrack,
  getDefaultSubjectForTrack,
  getExamsByTrack,
  getQuestionsBySubject,
  getQuestionsByTrack,
  getSubjectsByTrack,
} from '../data';
import {
  ChapterMeta,
  ExamName,
  ExamTrack,
  ExamYear,
  PdfExportConfig,
  PdfOutputMode,
  SubjectId,
  SubjectScope,
} from '../types/exam';
import { estimatePdfPageCount } from '../utils/pdfGenerator';
import { useStudyStore } from '../context/StudyStoreContext';
import { SubjectSwitcher } from './SubjectSwitcher';
import {
  BookOpen,
  CheckSquare,
  FileDown,
  Layers,
  SlidersHorizontal,
  Square,
} from 'lucide-react';

interface PdfStudioSectionProps {
  examTrack: ExamTrack;
  onDownloadAllInOnePdf: () => void;
  onDownloadSubjectMasterPdf: (subject: SubjectId) => void;
  onDownloadChapterPdf: (chapter: ChapterMeta) => void;
  onDownloadCustomPdf: (config: PdfExportConfig) => void;
  isGeneratingPdf: boolean;
}

export const PdfStudioSection: React.FC<PdfStudioSectionProps> = ({
  examTrack,
  onDownloadAllInOnePdf,
  onDownloadSubjectMasterPdf,
  onDownloadChapterPdf,
  onDownloadCustomPdf,
  isGeneratingPdf,
}) => {
  const { preferences } = useStudyStore();
  const lang = preferences.language;

  const trackSubjects = useMemo(() => getSubjectsByTrack(examTrack), [examTrack]);
  const trackExams = useMemo(() => getExamsByTrack(examTrack), [examTrack]);
  const trackChapters = useMemo(() => getChaptersByTrack(examTrack), [examTrack]);
  const trackQuestions = useMemo(() => getQuestionsByTrack(examTrack), [examTrack]);

  // Custom PDF builder state
  const [builderScope, setBuilderScope] = useState<SubjectScope>('all');
  const [selectedExams, setSelectedExams] = useState<ExamName[]>(trackExams);
  const [selectedYears, setSelectedYears] = useState<ExamYear[]>([2023, 2024, 2025, 2026]);
  const [selectedChapterIds, setSelectedChapterIds] = useState<string[]>(
    trackChapters.map((c) => c.id)
  );
  const [outputMode, setOutputMode] = useState<PdfOutputMode>('full-solved');
  const [includeGraphs, setIncludeGraphs] = useState(true);
  const [includeFormulas, setIncludeFormulas] = useState(true);

  const [chapterBrowseSubject, setChapterBrowseSubject] = useState<SubjectId>(
    getDefaultSubjectForTrack(examTrack)
  );

  useEffect(() => {
    setBuilderScope('all');
    setSelectedExams(trackExams);
    setSelectedYears([2023, 2024, 2025, 2026]);
    setSelectedChapterIds(trackChapters.map((c) => c.id));
    setChapterBrowseSubject(getDefaultSubjectForTrack(examTrack));
  }, [examTrack, trackExams, trackChapters]);

  const builderChapters = useMemo(
    () => getChaptersBySubject(builderScope, examTrack),
    [builderScope, examTrack]
  );

  const handleBuilderScopeChange = (nextScope: SubjectScope) => {
    setBuilderScope(nextScope);
    setSelectedChapterIds(getChaptersBySubject(nextScope, examTrack).map((c) => c.id));
  };

  const toggleExam = (exam: ExamName) => {
    setSelectedExams((prev) =>
      prev.includes(exam)
        ? prev.length > 1
          ? prev.filter((e) => e !== exam)
          : prev
        : [...prev, exam]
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

  const customFilteredQuestions = useMemo(() => {
    return trackQuestions.filter(
      (q) =>
        selectedExams.includes(q.exam) &&
        selectedYears.includes(q.year) &&
        selectedChapterIds.includes(q.chapterId)
    );
  }, [trackQuestions, selectedExams, selectedYears, selectedChapterIds]);

  const customConfig: PdfExportConfig = useMemo(() => {
    const trackPrefix = examTrack === 'rajasthan' ? 'Rajasthan' : 'RRB';
    const scopeName =
      builderScope === 'all'
        ? 'All_Subjects'
        : SUBJECT_MAP[builderScope].shortName.replace(/[^a-zA-Z0-9]+/g, '_');
    return {
      title:
        builderScope === 'all'
          ? `${trackPrefix} Custom Multi-Subject Compendium`
          : `${trackPrefix} ${SUBJECT_MAP[builderScope].name} Custom Compendium`,
      subtitle: `${selectedChapterIds.length} Selected Chapters across ${selectedExams.join(', ')} (${selectedYears.join(', ')})`,
      filename: `${trackPrefix}_${scopeName}_Custom_${outputMode === 'full-solved' ? 'Solved' : 'Workbook'}.pdf`,
      examTrack,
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
    examTrack,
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
    () => getChaptersBySubject(chapterBrowseSubject, examTrack),
    [chapterBrowseSubject, examTrack]
  );

  const questionCountByChapter = useMemo(() => {
    const map = new Map<string, number>();
    for (const q of trackQuestions) {
      map.set(q.chapterId, (map.get(q.chapterId) || 0) + 1);
    }
    return map;
  }, [trackQuestions]);

  return (
    <div className="space-y-8">
      {/* 1. ALL-IN-ONE MASTER COMPENDIUM + SUBJECT MASTER PDFS */}
      <section className="space-y-4">
        <div className="bg-brand text-white rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-white/80">
              <Layers className="w-3.5 h-3.5" />
              {examTrack === 'rajasthan'
                ? 'REET Level 2 · RPSC 2nd Grade · RSMSSB CET Master Compendium'
                : 'RRB Railways 2023–2026 Verified Shift Compendium'}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              {examTrack === 'rajasthan'
                ? lang === 'hi'
                  ? 'राजस्थान ऑल-इन-वन मास्टर PDF संग्रह'
                  : 'Rajasthan All-in-One 4-Subject Master PDF'
                : lang === 'hi'
                  ? 'RRB 2023–2026 ऑल-इन-वन 3-विषय मास्टर PDF'
                  : 'RRB 2023–2026 All-in-One 3-Subject Master PDF'}
            </h1>
            <p className="text-sm text-white/85 leading-relaxed">
              Every verified question across all {trackChapters.length} chapters (
              {trackQuestions.length} questions total) compiled with high-resolution topic
              weightage graphs, step-by-step solutions, shortcuts, and revision sheets.
            </p>
          </div>

          <button
            type="button"
            disabled={isGeneratingPdf}
            onClick={onDownloadAllInOnePdf}
            className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-white text-slate-900 text-sm font-bold hover:bg-slate-100 disabled:opacity-60 transition-colors cursor-pointer"
          >
            <FileDown className="w-4 h-4" />
            {isGeneratingPdf ? 'Generating PDF...' : 'Download All-in-One PDF'}
          </button>
        </div>

        {/* Subject-Wise Master PDF Cards */}
        <div
          className={`grid grid-cols-1 ${
            trackSubjects.length === 4 ? 'md:grid-cols-2 lg:grid-cols-4' : 'md:grid-cols-3'
          } gap-4`}
        >
          {trackSubjects.map((subj) => {
            const chCount = getChaptersBySubject(subj.id, examTrack).length;
            const qCount = getQuestionsBySubject(subj.id, examTrack).length;
            return (
              <div
                key={subj.id}
                className="bg-surface border border-hairline rounded-2xl p-5 flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-bold uppercase tracking-wider text-brand">
                      {lang === 'hi' && subj.hiName ? subj.hiName : subj.name}
                    </span>
                    <span className="font-mono text-muted tabular-nums shrink-0">
                      {chCount} Ch · {qCount} Qs
                    </span>
                  </div>
                  <h2 className="font-display text-base font-bold text-ink">
                    {subj.shortName} Master Compendium PDF
                  </h2>
                  <p className="text-xs text-secondary mt-1 leading-relaxed">{subj.description}</p>
                </div>

                <button
                  type="button"
                  disabled={isGeneratingPdf}
                  onClick={() => onDownloadSubjectMasterPdf(subj.id)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand text-white text-xs font-semibold hover:opacity-95 disabled:opacity-60 cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  Download {subj.shortName} PDF
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. CUSTOM PDF BUILDER */}
      <section className="bg-surface border border-hairline rounded-2xl p-5 sm:p-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-hairline">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand mb-1">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Custom Publication Composer
            </div>
            <h2 className="font-display text-lg font-bold text-ink">
              Build a Custom Filtered Study PDF
            </h2>
            <p className="text-xs text-muted">
              Pick any combination of subjects, exams, years (2023–2026), and chapters — Solved or
              Practice Workbook format
            </p>
          </div>
          <SubjectSwitcher
            examTrack={examTrack}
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
              <div className="text-xs font-semibold text-ink mb-2">Exams</div>
              <div className="flex flex-wrap gap-1.5">
                {trackExams.map((exam) => {
                  const active = selectedExams.includes(exam);
                  return (
                    <button
                      key={exam}
                      type="button"
                      onClick={() => toggleExam(exam)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-brand text-white border-brand'
                          : 'bg-surface text-secondary border-hairline'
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
                <div className="text-xs font-semibold text-ink mb-2">Exam Years</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {([2023, 2024, 2025, 2026] as ExamYear[]).map((yr) => {
                    const active = selectedYears.includes(yr);
                    return (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => toggleYear(yr)}
                        className={`py-1.5 rounded-lg text-xs font-mono font-semibold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-brand text-white border-brand'
                            : 'bg-surface text-secondary border-hairline'
                        }`}
                      >
                        {yr}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-ink mb-2">Output Mode</div>
                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => setOutputMode('full-solved')}
                    className={`py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      outputMode === 'full-solved'
                        ? 'bg-accent text-white border-accent'
                        : 'bg-surface text-secondary border-hairline'
                    }`}
                  >
                    Full Solved
                  </button>
                  <button
                    type="button"
                    onClick={() => setOutputMode('practice-workbook')}
                    className={`py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      outputMode === 'practice-workbook'
                        ? 'bg-accent text-white border-accent'
                        : 'bg-surface text-secondary border-hairline'
                    }`}
                  >
                    Workbook Only
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-hairline">
              <label className="flex items-center gap-2 text-xs text-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeGraphs}
                  onChange={(e) => setIncludeGraphs(e.target.checked)}
                  className="rounded border-hairline accent-[var(--color-primary)]"
                />
                Include Topic Weightage & Shift Trend Graphs
              </label>
              <label className="flex items-center gap-2 text-xs text-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeFormulas}
                  onChange={(e) => setIncludeFormulas(e.target.checked)}
                  className="rounded border-hairline accent-[var(--color-primary)]"
                />
                Include Chapter Formulas / Logic Rules / Key Revision Facts
              </label>
            </div>

            <div className="bg-surface-muted/60 border border-hairline rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-secondary">Matched Questions</span>
                <span className="font-mono font-bold text-ink tabular-nums">
                  {customFilteredQuestions.length} Qs
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-secondary">Estimated PDF Length</span>
                <span className="font-mono font-bold text-brand tabular-nums">
                  ~{estimatedPages} A4 Pages
                </span>
              </div>
              <button
                type="button"
                disabled={isGeneratingPdf || customFilteredQuestions.length === 0}
                onClick={() => onDownloadCustomPdf(customConfig)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand text-white text-xs font-semibold hover:opacity-95 disabled:opacity-50 cursor-pointer"
              >
                <FileDown className="w-4 h-4" />
                {isGeneratingPdf ? 'Generating Custom PDF...' : 'Generate Custom PDF'}
              </button>
            </div>
          </div>

          {/* Right Chapter Multi-Select */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-ink">
                Select Chapters ({selectedChapterIds.length} / {builderChapters.length})
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedChapterIds(builderChapters.map((c) => c.id))}
                  className="text-brand font-semibold hover:underline cursor-pointer"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedChapterIds([])}
                  className="text-muted font-medium hover:text-ink cursor-pointer"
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
                    className={`text-left px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      checked
                        ? 'bg-brand-soft border-brand/40 text-ink'
                        : 'bg-surface border-hairline text-muted hover:text-ink'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      {checked ? (
                        <CheckSquare className="w-3.5 h-3.5 text-brand shrink-0" />
                      ) : (
                        <Square className="w-3.5 h-3.5 text-muted shrink-0" />
                      )}
                      <span className="truncate font-medium">
                        {builderScope === 'all' && (
                          <span className="font-semibold mr-1 text-brand">
                            [{SUBJECT_MAP[subj].shortName}]
                          </span>
                        )}
                        {ch.shortName}
                      </span>
                    </span>
                    <span className="font-mono text-[11px] text-muted shrink-0 tabular-nums">
                      {questionCountByChapter.get(ch.id) || 0}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 3. INDIVIDUAL CHAPTER-WISE STANDALONE PDF DOWNLOADS */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-2 border-b border-hairline">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand">
              <BookOpen className="w-3.5 h-3.5" />
              All {trackChapters.length} Individual Chapter PDFs
            </div>
            <h2 className="font-display text-lg font-bold text-ink mt-0.5">
              Standalone Chapter-Wise PDF Downloads
            </h2>
            <p className="text-xs text-muted">
              Each chapter PDF includes a cover sheet, sub-topic frequency chart, revision sheet,
              and complete step-by-step solutions.
            </p>
          </div>
          <SubjectSwitcher
            examTrack={examTrack}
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
                className="bg-surface border border-hairline rounded-2xl p-4 flex flex-col justify-between space-y-3 hover:border-brand/40 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-muted tabular-nums">
                    <span className="font-semibold text-brand">
                      Ch. {String(ch.order).padStart(2, '0')} · {meta.shortName}
                    </span>
                    <span>{count} Qs</span>
                  </div>
                  <h3 className="font-display text-sm font-bold text-ink mt-1">
                    {lang === 'hi' && ch.hiName ? ch.hiName : ch.name}
                  </h3>
                  <p className="text-[11px] text-muted mt-1">
                    {ch.priorityTier} Priority · {ch.avgPerShift}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isGeneratingPdf}
                  onClick={() => onDownloadChapterPdf(ch)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-hairline bg-surface-muted/50 text-ink text-xs font-semibold hover:bg-brand hover:text-white hover:border-brand disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  Download Chapter PDF
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
