import React, { useEffect, useMemo, useState } from 'react';
import {
  ALL_EXAMS,
  SUBJECT_MAP,
  getChaptersBySubject,
  getQuestionsBySubject,
} from '../data';
import {
  ChapterMeta,
  DifficultyLevel,
  ExamName,
  ExamYear,
  SubjectId,
} from '../types/exam';
import { SubjectSwitcher } from './SubjectSwitcher';
import {
  Search,
  FileDown,
  Bookmark,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  BookOpen,
} from 'lucide-react';

interface ChapterBankSectionProps {
  activeSubject: SubjectId;
  onChangeSubject: (subject: SubjectId) => void;
  selectedChapterId: string;
  onSelectChapterId: (chapterId: string) => void;
  bookmarkedIds: string[];
  onToggleBookmark: (questionId: string) => void;
  selectedAnswers: Record<string, number>;
  onSelectAnswer: (questionId: string, optionIdx: number) => void;
  onDownloadChapterPdf: (chapter: ChapterMeta) => void;
  isGeneratingPdf: boolean;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const;

export const ChapterBankSection: React.FC<ChapterBankSectionProps> = ({
  activeSubject,
  onChangeSubject,
  selectedChapterId,
  onSelectChapterId,
  bookmarkedIds,
  onToggleBookmark,
  selectedAnswers,
  onSelectAnswer,
  onDownloadChapterPdf,
  isGeneratingPdf,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [examFilter, setExamFilter] = useState<'all' | ExamName>('all');
  const [yearFilter, setYearFilter] = useState<'all' | ExamYear>('all');
  const [diffFilter, setDiffFilter] = useState<'all' | DifficultyLevel>('all');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [expandedSolutions, setExpandedSolutions] = useState<Record<string, boolean>>({});
  const [showFormulas, setShowFormulas] = useState(true);

  const subjectMeta = SUBJECT_MAP[activeSubject];
  const subjectChapters = useMemo(() => getChaptersBySubject(activeSubject), [activeSubject]);
  const subjectQuestions = useMemo(() => getQuestionsBySubject(activeSubject), [activeSubject]);
  const bookmarkSet = useMemo(() => new Set(bookmarkedIds), [bookmarkedIds]);

  // Ensure selectedChapterId always belongs to activeSubject
  useEffect(() => {
    if (
      subjectChapters.length > 0 &&
      !subjectChapters.some((ch) => ch.id === selectedChapterId)
    ) {
      onSelectChapterId(subjectChapters[0].id);
    }
  }, [activeSubject, subjectChapters, selectedChapterId, onSelectChapterId]);

  const activeChapter = useMemo(
    () => subjectChapters.find((c) => c.id === selectedChapterId) ?? subjectChapters[0],
    [subjectChapters, selectedChapterId]
  );

  const chapterQuestionCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const q of subjectQuestions) {
      map.set(q.chapterId, (map.get(q.chapterId) || 0) + 1);
    }
    return map;
  }, [subjectQuestions]);

  const filteredQuestions = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return subjectQuestions.filter((q) => {
      if (q.chapterId !== activeChapter?.id) return false;
      if (examFilter !== 'all' && q.exam !== examFilter) return false;
      if (yearFilter !== 'all' && q.year !== yearFilter) return false;
      if (diffFilter !== 'all' && q.difficulty !== diffFilter) return false;
      if (onlyBookmarked && !bookmarkSet.has(q.id)) return false;
      if (qLower) {
        const match =
          q.questionText.toLowerCase().includes(qLower) ||
          q.subTopic.toLowerCase().includes(qLower) ||
          q.shortcutTrick.toLowerCase().includes(qLower) ||
          q.formula.toLowerCase().includes(qLower);
        if (!match) return false;
      }
      return true;
    });
  }, [
    subjectQuestions,
    activeChapter,
    examFilter,
    yearFilter,
    diffFilter,
    onlyBookmarked,
    bookmarkSet,
    searchQuery,
  ]);

  const toggleSolution = (id: string) => {
    setExpandedSolutions((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAll = () => {
    const next: Record<string, boolean> = {};
    filteredQuestions.forEach((q) => {
      next[q.id] = true;
    });
    setExpandedSolutions(next);
  };

  const collapseAll = () => setExpandedSolutions({});

  return (
    <div className="space-y-6">
      {/* Subject Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SubjectSwitcher
          variant="three"
          value={activeSubject}
          onChange={(nextSubj) => {
            onChangeSubject(nextSubj);
            const firstCh = getChaptersBySubject(nextSubj)[0];
            if (firstCh) onSelectChapterId(firstCh.id);
          }}
        />
        <div className="text-xs text-[#64748B] font-mono tabular-nums">
          {subjectChapters.length} chapters · {subjectQuestions.length} verified 2025–2026 English Qs
        </div>
      </div>

      {/* Main Layout: Chapter Sidebar + Question Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Sidebar: Chapter Directory */}
        <aside className="lg:col-span-4 xl:col-span-3 bg-white border border-[#E2E8F0] rounded-xl overflow-hidden lg:sticky lg:top-20">
          <div className="px-4 py-3.5 border-b border-[#E2E8F0] bg-[#F8FAFC]">
            <h2 className="font-display text-sm font-bold text-[#0F172A]">
              {subjectMeta.name} Chapters ({subjectChapters.length})
            </h2>
            <p className="text-[11px] text-[#64748B]">Select a chapter to study or export PDF</p>
          </div>
          <div className="divide-y divide-[#F1F5F9] max-h-[65vh] overflow-y-auto">
            {subjectChapters.map((ch) => {
              const isSelected = ch.id === activeChapter?.id;
              const qCount = chapterQuestionCounts.get(ch.id) || 0;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => onSelectChapterId(ch.id)}
                  className={`w-full text-left px-4 py-3 transition-colors flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                      : 'hover:bg-[#F8FAFC] text-[#0F172A]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-semibold truncate">
                      <span className="font-mono text-[11px] opacity-65 tabular-nums">
                        {String(ch.order).padStart(2, '0')}
                      </span>
                      <span className="truncate">{ch.shortName}</span>
                    </div>
                    <div className="text-[10px] text-[#64748B] mt-0.5 truncate">
                      {ch.priorityTier} · {ch.avgPerShift}
                    </div>
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-[#475569] shrink-0 tabular-nums">
                    {qCount}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Main Content: Active Chapter Header, Revision Sheet, Filters & Questions */}
        {activeChapter && (
          <div className="lg:col-span-8 xl:col-span-9 space-y-5">
            {/* Chapter Header Card */}
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <div className={`text-xs font-semibold uppercase tracking-wider ${subjectMeta.accentTextClass}`}>
                    {subjectMeta.name} · Chapter {String(activeChapter.order).padStart(2, '0')} ·{' '}
                    {activeChapter.category}
                  </div>
                  <h1 className="font-display text-2xl font-bold text-[#0F172A] mt-1">
                    {activeChapter.name}
                  </h1>
                  <p className="text-xs text-[#475569] mt-1.5 leading-relaxed">
                    {activeChapter.summary}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isGeneratingPdf}
                  onClick={() => onDownloadChapterPdf(activeChapter)}
                  className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B] disabled:opacity-60 transition-colors"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  Chapter PDF
                </button>
              </div>

              {/* Collapsible Formulas / Logic Rules / Key Revision Facts */}
              {activeChapter.coreFormulas.length > 0 && (
                <div className="pt-3 border-t border-[#E2E8F0]">
                  <button
                    type="button"
                    onClick={() => setShowFormulas((v) => !v)}
                    className="w-full flex items-center justify-between text-xs font-semibold text-[#0F172A]"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-[#1D4ED8]" />
                      {subjectMeta.formulaLabel} ({activeChapter.coreFormulas.length})
                    </span>
                    {showFormulas ? (
                      <ChevronUp className="w-4 h-4 text-[#64748B]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#64748B]" />
                    )}
                  </button>

                  {showFormulas && (
                    <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {activeChapter.coreFormulas.map((item, idx) => (
                        <div
                          key={idx}
                          className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3.5 py-2.5"
                        >
                          <div className="text-[11px] font-bold text-[#0F172A]">{item.label}</div>
                          <div className="font-mono text-[11px] text-[#334155] mt-1 leading-relaxed">
                            {item.expression}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Filter Toolbar */}
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search question, sub-topic, trick..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <select
                value={examFilter}
                onChange={(e) => setExamFilter(e.target.value as 'all' | ExamName)}
                className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#0F172A]"
              >
                <option value="all">All Exams</option>
                {ALL_EXAMS.map((ex) => (
                  <option key={ex} value={ex}>
                    {ex}
                  </option>
                ))}
              </select>

              <select
                value={String(yearFilter)}
                onChange={(e) =>
                  setYearFilter(e.target.value === 'all' ? 'all' : (Number(e.target.value) as ExamYear))
                }
                className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#0F172A]"
              >
                <option value="all">2025 & 2026</option>
                <option value="2025">2025</option>
                <option value="2026">2026</option>
              </select>

              <select
                value={diffFilter}
                onChange={(e) => setDiffFilter(e.target.value as 'all' | DifficultyLevel)}
                className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#0F172A]"
              >
                <option value="all">All Levels</option>
                <option value="Easy">Easy</option>
                <option value="Moderate">Medium</option>
                <option value="Challenging">Hard</option>
              </select>

              <button
                type="button"
                onClick={() => setOnlyBookmarked((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                  onlyBookmarked
                    ? 'bg-[#FEF3C7] border-[#F59E0B] text-[#92400E]'
                    : 'bg-white border-[#CBD5E1] text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                Saved
              </button>

              <div className="flex items-center gap-2 ml-auto text-xs">
                <button
                  type="button"
                  onClick={expandAll}
                  className="text-[#1D4ED8] font-medium hover:underline"
                >
                  Show All Sol.
                </button>
                <span className="text-[#CBD5E1]">|</span>
                <button
                  type="button"
                  onClick={collapseAll}
                  className="text-[#64748B] font-medium hover:text-[#0F172A]"
                >
                  Hide
                </button>
              </div>
            </div>

            {/* Question List */}
            {filteredQuestions.length === 0 ? (
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-8 text-center text-xs text-[#64748B]">
                No questions match your current filters in this chapter.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredQuestions.map((q, idx) => {
                  const chosen = selectedAnswers[q.id];
                  const isAnswered = chosen !== undefined;
                  const isExpanded = Boolean(expandedSolutions[q.id]) || isAnswered;
                  const isBookmarked = bookmarkSet.has(q.id);

                  return (
                    <article
                      key={q.id}
                      className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono font-bold text-[#0F172A]">Q{idx + 1}.</span>
                          <span className={`font-semibold ${subjectMeta.accentTextClass}`}>
                            {q.exam} {q.stage}
                          </span>
                          <span>·</span>
                          <span>
                            {q.examDate} ({q.shift})
                          </span>
                          <span>·</span>
                          <span className="text-[#334155] font-medium">{q.subTopic}</span>
                          <span>·</span>
                          <span>{q.difficulty === 'Moderate' ? 'Medium' : q.difficulty === 'Challenging' ? 'Hard' : 'Easy'}</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => onToggleBookmark(q.id)}
                          aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark question'}
                          className={`p-1 rounded-md transition-colors ${
                            isBookmarked
                              ? 'text-[#D97706] bg-[#FEF3C7]'
                              : 'text-[#94A3B8] hover:text-[#0F172A]'
                          }`}
                        >
                          <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
                        </button>
                      </div>

                      <p className="text-sm font-medium text-[#0F172A] leading-relaxed">
                        {q.questionText}
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt, oi) => {
                          const isChosen = chosen === oi;
                          const isCorrect = oi === q.correctIndex;
                          let cls =
                            'bg-[#F8FAFC] border-[#E2E8F0] text-[#334155] hover:border-[#94A3B8]';
                          if (isAnswered) {
                            if (isCorrect) {
                              cls = 'bg-[#F0FDF4] border-[#86EFAC] text-[#14532D] font-semibold';
                            } else if (isChosen) {
                              cls = 'bg-[#FEF2F2] border-[#FCA5A5] text-[#991B1B] font-semibold';
                            }
                          }
                          return (
                            <button
                              key={oi}
                              type="button"
                              onClick={() => onSelectAnswer(q.id, oi)}
                              className={`text-left px-3.5 py-2.5 rounded-lg border text-xs flex items-center justify-between gap-2 transition-colors ${cls}`}
                            >
                              <span>
                                <span className="font-mono font-bold mr-1.5">
                                  ({OPTION_LABELS[oi]})
                                </span>
                                {opt}
                              </span>
                              {isAnswered && isCorrect && (
                                <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                              )}
                              {isAnswered && isChosen && !isCorrect && (
                                <XCircle className="w-4 h-4 text-[#DC2626] shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <button
                          type="button"
                          onClick={() => toggleSolution(q.id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline"
                        >
                          {isExpanded ? 'Hide Step-by-Step Solution' : 'View Solution & Trick'}
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <span className="font-mono text-[11px] text-[#94A3B8]">{q.id}</span>
                      </div>

                      {isExpanded && (
                        <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 space-y-2.5 text-xs">
                          <div className="font-semibold text-[#15803D]">
                            Correct Answer: ({OPTION_LABELS[q.correctIndex]}){' '}
                            {q.options[q.correctIndex]}
                          </div>
                          <div>
                            <div className="font-semibold text-[#0F172A] mb-1">
                              {activeSubject === 'gs'
                                ? 'Detailed Explanation'
                                : 'Step-by-Step Solution'}
                            </div>
                            <ol className="list-decimal list-inside space-y-1 text-[#334155]">
                              {q.stepByStep.map((st, si) => (
                                <li key={si}>{st}</li>
                              ))}
                            </ol>
                          </div>
                          <div className="pt-2 border-t border-[#E2E8F0] space-y-1.5">
                            <div className="text-[#92400E]">
                              <span className="font-semibold inline-flex items-center gap-1 mr-1">
                                <Lightbulb className="w-3.5 h-3.5" />
                                {subjectMeta.trickLabel}:
                              </span>
                              {q.shortcutTrick}
                            </div>
                            <div className="font-mono text-[11px] text-[#475569]">
                              {q.formula}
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
        )}
      </div>
    </div>
  );
};
