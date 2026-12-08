import { useMemo, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  RotateCcw,
  Search,
  XCircle,
} from 'lucide-react';
import { ALL_EXAMS, CHAPTERS } from '../data';
import { ChapterMeta, ExamName, ExamShift, ExamYear, MathQuestion } from '../types/exam';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

interface ChapterBankSectionProps {
  allQuestions: MathQuestion[];
  selectedChapterId: string;
  onSelectChapterId: (id: string) => void;
  onDownloadChapterPdf: (chapter: ChapterMeta) => void;
  isGeneratingPdf: boolean;
  bookmarkedIds: string[];
  onToggleBookmark: (id: string) => void;
  selectedAnswers: Record<string, number>;
  onSelectAnswer: (questionId: string, optionIdx: number) => void;
}

export function ChapterBankSection({
  allQuestions,
  selectedChapterId,
  onSelectChapterId,
  onDownloadChapterPdf,
  isGeneratingPdf,
  bookmarkedIds,
  onToggleBookmark,
  selectedAnswers,
  onSelectAnswer,
}: ChapterBankSectionProps) {
  const [examFilter, setExamFilter] = useState<'all' | ExamName>('all');
  const [yearFilter, setYearFilter] = useState<'all' | ExamYear>('all');
  const [shiftFilter, setShiftFilter] = useState<'all' | ExamShift>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [expandAllSolutions, setExpandAllSolutions] = useState(true);
  const [expandedSolutions, setExpandedSolutions] = useState<Record<string, boolean>>({});
  const [showFormulaSheet, setShowFormulaSheet] = useState(true);

  const activeChapter = useMemo(
    () => CHAPTERS.find((c) => c.id === selectedChapterId) || CHAPTERS[0],
    [selectedChapterId]
  );

  const chapterCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const ch of CHAPTERS) map[ch.id] = 0;
    for (const q of allQuestions) {
      map[q.chapterId] = (map[q.chapterId] || 0) + 1;
    }
    return map;
  }, [allQuestions]);

  const chapterQuestions = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return allQuestions.filter((q) => {
      if (q.chapterId !== activeChapter.id) return false;
      if (examFilter !== 'all' && q.exam !== examFilter) return false;
      if (yearFilter !== 'all' && q.year !== yearFilter) return false;
      if (shiftFilter !== 'all' && q.shift !== shiftFilter) return false;
      if (onlyBookmarked && !bookmarkedIds.includes(q.id)) return false;
      if (qLower) {
        const hay = `${q.questionText} ${q.subTopic} ${q.exam} ${q.examDate} ${q.formula}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });
  }, [
    allQuestions,
    activeChapter.id,
    examFilter,
    yearFilter,
    shiftFilter,
    onlyBookmarked,
    bookmarkedIds,
    searchQuery,
  ]);

  const hasActiveFilters =
    examFilter !== 'all' ||
    yearFilter !== 'all' ||
    shiftFilter !== 'all' ||
    onlyBookmarked ||
    searchQuery.trim().length > 0;

  const resetFilters = () => {
    setExamFilter('all');
    setYearFilter('all');
    setShiftFilter('all');
    setOnlyBookmarked(false);
    setSearchQuery('');
  };

  const isSolutionOpen = (qId: string) => {
    if (qId in expandedSolutions) return expandedSolutions[qId];
    return expandAllSolutions;
  };

  const toggleSingleSolution = (qId: string) => {
    setExpandedSolutions((prev) => ({
      ...prev,
      [qId]: !(qId in prev ? prev[qId] : expandAllSolutions),
    }));
  };

  const handleToggleExpandAll = () => {
    const next = !expandAllSolutions;
    setExpandAllSolutions(next);
    setExpandedSolutions({});
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
      {/* Left Zone: Persistent 16-Chapter Directory Sidebar */}
      <aside
        aria-label="Chapter directory"
        className="lg:col-span-4 xl:col-span-3 bg-white border border-[#E2E8F0] rounded-xl overflow-hidden lg:sticky lg:top-24"
      >
        <div className="px-4 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC]">
          <h2 className="font-display text-sm font-bold text-[#0F172A]">
            All 16 Syllabus Chapters
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Select a chapter or download its standalone PDF
          </p>
        </div>

        <div className="divide-y divide-[#F1F5F9] max-h-[68vh] overflow-y-auto">
          {CHAPTERS.map((ch) => {
            const isSelected = ch.id === activeChapter.id;
            const count = chapterCounts[ch.id] || 0;
            return (
              <div
                key={ch.id}
                className={`flex items-center justify-between gap-2 px-3.5 py-2.5 transition-colors ${
                  isSelected ? 'bg-[#EFF6FF]' : 'hover:bg-[#F8FAFC]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectChapterId(ch.id)}
                  className="flex-1 text-left min-w-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1D4ED8] rounded"
                >
                  <div className="flex items-baseline gap-2">
                    <span
                      className={`font-mono text-xs tabular-nums shrink-0 ${
                        isSelected ? 'text-[#1D4ED8] font-bold' : 'text-[#64748B]'
                      }`}
                    >
                      {String(ch.order).padStart(2, '0')}.
                    </span>
                    <span
                      className={`text-sm truncate ${
                        isSelected
                          ? 'font-semibold text-[#1D4ED8]'
                          : 'font-medium text-[#0F172A]'
                      }`}
                    >
                      {ch.shortName}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#64748B] pl-6 font-mono tabular-nums">
                    {count} Qs · {ch.priorityTier}
                  </p>
                </button>

                <button
                  type="button"
                  disabled={isGeneratingPdf}
                  onClick={() => onDownloadChapterPdf(ch)}
                  title={`Download Chapter ${ch.order} PDF`}
                  aria-label={`Download Chapter ${ch.order} ${ch.name} PDF`}
                  className="p-2 text-[#475569] hover:text-[#1D4ED8] hover:bg-white rounded-md border border-transparent hover:border-[#E2E8F0] transition-colors shrink-0 disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </aside>

      {/* Right Zone: Active Chapter Question Bank */}
      <div className="lg:col-span-8 xl:col-span-9 space-y-6">
        {/* Chapter Header */}
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#64748B] mb-1">
                Chapter {String(activeChapter.order).padStart(2, '0')} · {activeChapter.category} ·{' '}
                {activeChapter.priorityTier} Priority · {activeChapter.avgPerShift}
              </p>
              <h1 className="font-display text-2xl font-bold text-[#0F172A]">
                {activeChapter.name}
              </h1>
              <p className="text-sm text-[#475569] mt-1.5 max-w-[68ch] leading-relaxed">
                {activeChapter.summary}
              </p>
            </div>

            <button
              type="button"
              disabled={isGeneratingPdf}
              onClick={() => onDownloadChapterPdf(activeChapter)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Download Chapter {String(activeChapter.order).padStart(2, '0')} PDF</span>
            </button>
          </div>

          {/* Collapsible Core Formula Quick-Reference */}
          <div className="mt-5 pt-4 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => setShowFormulaSheet((s) => !s)}
              className="flex items-center justify-between w-full text-left text-xs font-semibold text-[#0F172A] hover:text-[#1D4ED8] transition-colors"
            >
              <span>Chapter Core Formula Sheet ({activeChapter.coreFormulas.length} Essential Identities)</span>
              {showFormulaSheet ? (
                <ChevronUp className="w-4 h-4 text-[#64748B]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#64748B]" />
              )}
            </button>

            {showFormulaSheet && (
              <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
                {activeChapter.coreFormulas.map((f) => (
                  <div
                    key={f.label}
                    className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3.5 py-2.5"
                  >
                    <p className="text-xs font-semibold text-[#0F172A]">{f.label}</p>
                    <p className="font-mono text-xs text-[#1D4ED8] mt-1 break-words">
                      {f.expression}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
            <div className="relative flex-1 min-w-[180px] max-w-[260px]">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search question or topic..."
                aria-label="Search questions in chapter"
                className="w-full pl-9 pr-3 py-2 text-xs text-[#0F172A] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg focus:outline-none focus:bg-white focus:border-[#1D4ED8]"
              />
            </div>

            <select
              aria-label="Filter by RRB Exam"
              value={examFilter}
              onChange={(e) => setExamFilter(e.target.value as 'all' | ExamName)}
              className="px-3 py-2 text-xs font-medium text-[#0F172A] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
            >
              <option value="all">All Exams</option>
              {ALL_EXAMS.map((ex) => (
                <option key={ex} value={ex}>
                  {ex}
                </option>
              ))}
            </select>

            <div
              role="group"
              aria-label="Filter by year"
              className="inline-flex items-center p-0.5 bg-[#F1F5F9] rounded-lg border border-[#E2E8F0]"
            >
              {(['all', 2025, 2026] as const).map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setYearFilter(yr)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    yearFilter === yr
                      ? 'bg-white text-[#1D4ED8] font-semibold'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {yr === 'all' ? 'All' : yr}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter by shift"
              value={shiftFilter}
              onChange={(e) => setShiftFilter(e.target.value as 'all' | ExamShift)}
              className="px-3 py-2 text-xs font-medium text-[#0F172A] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
            >
              <option value="all">All Shifts</option>
              <option value="Shift 1">Shift 1</option>
              <option value="Shift 2">Shift 2</option>
              <option value="Shift 3">Shift 3</option>
            </select>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setOnlyBookmarked((b) => !b)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                onlyBookmarked
                  ? 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
                  : 'bg-white text-[#475569] border-[#E2E8F0] hover:text-[#0F172A]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>Saved</span>
            </button>

            <button
              type="button"
              onClick={handleToggleExpandAll}
              className="px-3 py-2 text-xs font-medium text-[#475569] hover:text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {expandAllSolutions ? 'Hide All Solutions' : 'Show All Solutions'}
            </button>
          </div>
        </div>

        {/* Active Result Count */}
        <div className="flex items-center justify-between text-xs text-[#64748B] px-1">
          <span className="font-mono tabular-nums">
            Showing {chapterQuestions.length} of {chapterCounts[activeChapter.id] || 0} shift
            questions in {activeChapter.shortName}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-[#1D4ED8] font-semibold hover:underline"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>

        {/* Empty State */}
        {chapterQuestions.length === 0 ? (
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-10 text-center">
            <p className="font-display text-base font-semibold text-[#0F172A]">
              No matching shift questions in this chapter
            </p>
            <p className="text-sm text-[#64748B] mt-1">
              Try clearing your exam, shift, or keyword filters to view all{' '}
              {chapterCounts[activeChapter.id]} questions in {activeChapter.name}.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filters</span>
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {chapterQuestions.map((q, idx) => {
              const chosenOption = selectedAnswers[q.id];
              const hasAttempted = chosenOption !== undefined;
              const isCorrect = hasAttempted && chosenOption === q.correctIndex;
              const solutionVisible = isSolutionOpen(q.id);
              const isBookmarked = bookmarkedIds.includes(q.id);

              return (
                <article
                  key={q.id}
                  className="bg-white border border-[#E2E8F0] rounded-xl p-6"
                >
                  {/* Unboxed Shift Metadata Header */}
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div className="text-xs text-[#64748B] flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-mono font-semibold text-[#1D4ED8] tabular-nums">
                        Q{idx + 1}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#0F172A]">
                        {q.exam} {q.stage}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{q.examDate}</span>
                      <span aria-hidden="true">·</span>
                      <span>{q.shift}</span>
                      <span aria-hidden="true">·</span>
                      <span>{q.subTopic}</span>
                      <span aria-hidden="true">·</span>
                      <span>{q.difficulty}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleBookmark(q.id)}
                      aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark question'}
                      className={`p-1.5 rounded-md transition-colors shrink-0 ${
                        isBookmarked
                          ? 'text-[#B45309] bg-[#FFFBEB]'
                          : 'text-[#94A3B8] hover:text-[#475569]'
                      }`}
                    >
                      <Bookmark
                        className="w-4 h-4"
                        fill={isBookmarked ? 'currentColor' : 'none'}
                      />
                    </button>
                  </div>

                  {/* Question Statement */}
                  <p className="text-[15px] sm:text-base font-medium text-[#0F172A] leading-relaxed mb-4">
                    {q.questionText}
                  </p>

                  {/* Interactive Practice Options */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
                    {q.options.map((opt, optIdx) => {
                      const isSelected = chosenOption === optIdx;
                      const isRightOption = optIdx === q.correctIndex;

                      let btnStyle =
                        'bg-[#F8FAFC] border-[#E2E8F0] text-[#0F172A] hover:border-[#1D4ED8] hover:bg-white';
                      if (hasAttempted) {
                        if (isRightOption) {
                          btnStyle = 'bg-[#ECFDF5] border-[#047857] text-[#047857] font-semibold';
                        } else if (isSelected && !isRightOption) {
                          btnStyle = 'bg-[#FEF2F2] border-[#DC2626] text-[#B91C1C]';
                        } else {
                          btnStyle = 'bg-[#F8FAFC] border-[#E2E8F0] text-[#64748B]';
                        }
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() => onSelectAnswer(q.id, optIdx)}
                          className={`flex items-center justify-between gap-2 text-left px-3.5 py-2.5 text-sm rounded-lg border transition-colors ${btnStyle}`}
                        >
                          <span>
                            <span className="font-mono text-xs font-semibold mr-2">
                              ({OPTION_LETTERS[optIdx]})
                            </span>
                            {opt}
                          </span>
                          {hasAttempted && isRightOption && (
                            <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0" />
                          )}
                          {hasAttempted && isSelected && !isRightOption && (
                            <XCircle className="w-4 h-4 text-[#DC2626] shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Attempt Feedback Banner (Dual-coded text + icon) */}
                  {hasAttempted && (
                    <div
                      className={`mb-4 px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-2 ${
                        isCorrect
                          ? 'bg-[#ECFDF5] text-[#047857]'
                          : 'bg-[#FEF2F2] text-[#B91C1C]'
                      }`}
                    >
                      {isCorrect ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>
                            Correct — ({OPTION_LETTERS[q.correctIndex]}){' '}
                            {q.options[q.correctIndex]}
                          </span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4 shrink-0" />
                          <span>
                            Incorrect — Verified Answer is ({OPTION_LETTERS[q.correctIndex]}){' '}
                            {q.options[q.correctIndex]}
                          </span>
                        </>
                      )}
                    </div>
                  )}

                  {/* Solution Toggle Bar */}
                  <div className="pt-3 border-t border-[#F1F5F9] flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => toggleSingleSolution(q.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:underline"
                    >
                      {solutionVisible ? (
                        <>
                          <ChevronUp className="w-3.5 h-3.5" />
                          <span>Hide Step-by-Step Solution &amp; Shortcut</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-3.5 h-3.5" />
                          <span>Show Step-by-Step Solution &amp; Shortcut</span>
                        </>
                      )}
                    </button>

                    <span className="font-mono text-xs font-semibold text-[#047857]">
                      Answer: ({OPTION_LETTERS[q.correctIndex]}) {q.options[q.correctIndex]}
                    </span>
                  </div>

                  {/* Step-by-Step Derivation, Shortcut Trick & Core Formula */}
                  {solutionVisible && (
                    <div className="mt-4 pt-4 border-t border-[#E2E8F0] space-y-4">
                      <div>
                        <p className="text-xs font-bold text-[#0F172A] mb-2">
                          Step-by-Step Solution
                        </p>
                        <ol className="space-y-1.5 text-sm text-[#334155] leading-relaxed list-decimal list-inside">
                          {q.stepByStep.map((step, sIdx) => (
                            <li key={sIdx}>{step}</li>
                          ))}
                        </ol>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-4 py-3">
                          <p className="text-xs font-bold text-[#B45309] mb-1">
                            Exam Shortcut Trick
                          </p>
                          <p className="text-xs text-[#78350F] leading-relaxed">
                            {q.shortcutTrick}
                          </p>
                        </div>

                        <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-4 py-3">
                          <p className="text-xs font-bold text-[#0F172A] mb-1">
                            Key Formula
                          </p>
                          <p className="font-mono text-xs text-[#1D4ED8] leading-relaxed break-words">
                            {q.formula}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
