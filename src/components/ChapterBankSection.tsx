import React, { useEffect, useMemo, useState } from 'react';
import {
  SUBJECT_MAP,
  getChaptersBySubject,
  getExamsByTrack,
  getQuestionsBySubject,
} from '../data';
import {
  ChapterMeta,
  DifficultyLevel,
  ExamName,
  ExamTrack,
  ExamYear,
  SubjectId,
} from '../types/exam';
import { useStudyStore } from '../context/StudyStoreContext';
import { getLocalizedQuestionText } from '../utils/i18n';
import { SubjectSwitcher } from './SubjectSwitcher';
import {
  BookOpen,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileDown,
  Globe,
  Lightbulb,
  Loader2,
  Search,
  Sparkles,
  XCircle,
} from 'lucide-react';

interface ChapterBankSectionProps {
  examTrack: ExamTrack;
  activeSubject: SubjectId;
  onChangeSubject: (subject: SubjectId) => void;
  selectedChapterId: string;
  onSelectChapterId: (chapterId: string) => void;
  bookmarkedIds: string[];
  onToggleBookmark: (questionId: string) => void;
  selectedAnswers: Record<string, number>;
  onSelectAnswer: (questionId: string, optionIdx: number) => void;
  onDownloadChapterPdf: (chapter: ChapterMeta) => void;
  onOpenAiGenerator: () => void;
  isGeneratingPdf: boolean;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const;

export const ChapterBankSection: React.FC<ChapterBankSectionProps> = ({
  examTrack,
  activeSubject,
  onChangeSubject,
  selectedChapterId,
  onSelectChapterId,
  bookmarkedIds,
  onToggleBookmark,
  selectedAnswers,
  onSelectAnswer,
  onDownloadChapterPdf,
  onOpenAiGenerator,
  isGeneratingPdf,
}) => {
  const { preferences, hindiCache, translateQuestionsToHindi, aiQuestions } = useStudyStore();
  const lang = preferences.language;
  const mobileMode = preferences.mobileMode;

  const [searchQuery, setSearchQuery] = useState('');
  const [examFilter, setExamFilter] = useState<'all' | ExamName>('all');
  const [yearFilter, setYearFilter] = useState<'all' | ExamYear>('all');
  const [diffFilter, setDiffFilter] = useState<'all' | DifficultyLevel>('all');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [expandedSolutions, setExpandedSolutions] = useState<Record<string, boolean>>({});
  const [showFormulas, setShowFormulas] = useState(!mobileMode);
  const [translating, setTranslating] = useState(false);

  const trackExams = useMemo(() => getExamsByTrack(examTrack), [examTrack]);
  const subjectMeta = SUBJECT_MAP[activeSubject];
  const subjectChapters = useMemo(
    () => getChaptersBySubject(activeSubject, examTrack),
    [activeSubject, examTrack]
  );

  // Merge bank questions with user's cloud-saved AI questions for this subject
  const subjectQuestions = useMemo(() => {
    const base = getQuestionsBySubject(activeSubject, examTrack);
    const seen = new Set(base.map((q) => q.id));
    const extras = aiQuestions.filter(
      (q) =>
        (q.examTrack ?? 'rrb') === examTrack &&
        (q.subject ?? 'math') === activeSubject &&
        !seen.has(q.id)
    );
    return [...base, ...extras];
  }, [activeSubject, examTrack, aiQuestions]);

  const bookmarkSet = useMemo(() => new Set(bookmarkedIds), [bookmarkedIds]);

  useEffect(() => {
    setExamFilter('all');
    setYearFilter('all');
  }, [examTrack]);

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
          (q.hiQuestionText && q.hiQuestionText.toLowerCase().includes(qLower)) ||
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

  // Identify visible questions that don't yet have native or cached Hindi text
  const untranslatedVisible = useMemo(() => {
    if (lang !== 'hi') return [];
    return filteredQuestions.filter((q) => !q.hiQuestionText && !hindiCache[q.id]);
  }, [filteredQuestions, lang, hindiCache]);

  const handleTranslateVisible = async () => {
    if (translating || untranslatedVisible.length === 0) return;
    setTranslating(true);
    try {
      const batch = untranslatedVisible.slice(0, 10);
      await translateQuestionsToHindi(batch);
    } catch (err) {
      console.error('Hindi translation error:', err);
    } finally {
      setTranslating(false);
    }
  };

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
          examTrack={examTrack}
          variant="three"
          value={activeSubject}
          onChange={(nextSubj) => {
            onChangeSubject(nextSubj);
            const firstCh = getChaptersBySubject(nextSubj, examTrack)[0];
            if (firstCh) onSelectChapterId(firstCh.id);
          }}
        />
        <div className="text-xs text-muted font-mono tabular-nums">
          {subjectChapters.length} {lang === 'hi' ? 'अध्याय' : 'chapters'} ·{' '}
          {subjectQuestions.length} {lang === 'hi' ? 'सत्यापित PYQ (2023–26)' : 'verified Qs (2023–26)'}
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Sidebar: Chapter Directory */}
        <aside className="lg:col-span-4 xl:col-span-3 bg-surface border border-hairline rounded-2xl overflow-hidden lg:sticky lg:top-20">
          <div className="px-4 py-3.5 border-b border-hairline bg-surface-muted/60">
            <h2 className="font-display text-sm font-bold text-ink">
              {lang === 'hi' && subjectMeta.hiName ? subjectMeta.hiName : subjectMeta.name} (
              {subjectChapters.length})
            </h2>
            <p className="text-[11px] text-muted">
              {lang === 'hi' ? 'अध्ययन या PDF के लिए अध्याय चुनें' : 'Select a chapter to study or export PDF'}
            </p>
          </div>
          <div className="divide-y divide-hairline max-h-[60vh] overflow-y-auto">
            {subjectChapters.map((ch) => {
              const isSelected = ch.id === activeChapter?.id;
              const qCount = chapterQuestionCounts.get(ch.id) || 0;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => onSelectChapterId(ch.id)}
                  className={`w-full text-left px-4 py-3 transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                    isSelected
                      ? 'bg-brand-soft text-brand'
                      : 'hover:bg-surface-muted/50 text-ink'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-semibold truncate">
                      <span className="font-mono text-[11px] opacity-65 tabular-nums">
                        {String(ch.order).padStart(2, '0')}
                      </span>
                      <span className="truncate">
                        {lang === 'hi' && ch.hiName ? ch.hiName : ch.shortName}
                      </span>
                    </div>
                    <div className="text-[10px] text-muted mt-0.5 truncate">
                      {ch.priorityTier} · {ch.avgPerShift}
                    </div>
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-secondary shrink-0 tabular-nums">
                    {qCount}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Main Content */}
        {activeChapter && (
          <div className="lg:col-span-8 xl:col-span-9 space-y-4">
            {/* Chapter Header Card */}
            <div className="bg-surface border border-hairline rounded-2xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-brand">
                    {lang === 'hi' && subjectMeta.hiName ? subjectMeta.hiName : subjectMeta.name} ·
                    Ch. {String(activeChapter.order).padStart(2, '0')} · {activeChapter.category}
                  </div>
                  <h1 className="font-display text-xl sm:text-2xl font-bold text-ink mt-1">
                    {lang === 'hi' && activeChapter.hiName ? activeChapter.hiName : activeChapter.name}
                  </h1>
                  <p className="text-xs text-secondary mt-1.5 leading-relaxed">
                    {activeChapter.summary}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={onOpenAiGenerator}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-brand/30 bg-brand-soft text-brand text-xs font-semibold hover:opacity-90 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {lang === 'hi' ? 'AI प्रश्न' : 'AI Practice'}
                  </button>
                  <button
                    type="button"
                    disabled={isGeneratingPdf}
                    onClick={() => onDownloadChapterPdf(activeChapter)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand text-white text-xs font-semibold hover:opacity-95 disabled:opacity-60 cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    Chapter PDF
                  </button>
                </div>
              </div>

              {/* Collapsible Formulas / Revision Facts */}
              {activeChapter.coreFormulas.length > 0 && (
                <div className="pt-3 border-t border-hairline">
                  <button
                    type="button"
                    onClick={() => setShowFormulas((v) => !v)}
                    className="w-full flex items-center justify-between text-xs font-semibold text-ink cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-brand" />
                      {subjectMeta.formulaLabel} ({activeChapter.coreFormulas.length})
                    </span>
                    {showFormulas ? (
                      <ChevronUp className="w-4 h-4 text-muted" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-muted" />
                    )}
                  </button>

                  {showFormulas && (
                    <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {activeChapter.coreFormulas.map((item, idx) => (
                        <div
                          key={idx}
                          className="bg-surface-muted/50 border border-hairline rounded-xl px-3.5 py-2.5"
                        >
                          <div className="text-[11px] font-bold text-ink">{item.label}</div>
                          <div className="font-mono text-[11px] text-secondary mt-1 leading-relaxed">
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
            <div className="bg-surface border border-hairline rounded-2xl p-3.5 flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    lang === 'hi'
                      ? 'प्रश्न, उप-विषय या ट्रिक खोजें...'
                      : 'Search question, sub-topic, trick...'
                  }
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-hairline bg-surface text-xs text-ink focus:outline-none focus:border-brand"
                />
              </div>

              <select
                value={examFilter}
                onChange={(e) => setExamFilter(e.target.value as 'all' | ExamName)}
                className="rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-xs text-ink"
              >
                <option value="all">{lang === 'hi' ? 'सभी परीक्षाएँ' : 'All Exams'}</option>
                {trackExams.map((ex) => (
                  <option key={ex} value={ex}>
                    {ex}
                  </option>
                ))}
              </select>

              <select
                value={String(yearFilter)}
                onChange={(e) =>
                  setYearFilter(
                    e.target.value === 'all' ? 'all' : (Number(e.target.value) as ExamYear)
                  )
                }
                className="rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-xs text-ink"
              >
                <option value="all">2023–2026</option>
                <option value="2023">2023</option>
                <option value="2024">2024</option>
                <option value="2025">2025</option>
                <option value="2026">2026</option>
              </select>

              <select
                value={diffFilter}
                onChange={(e) => setDiffFilter(e.target.value as 'all' | DifficultyLevel)}
                className="rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-xs text-ink"
              >
                <option value="all">All Levels</option>
                <option value="Easy">Easy</option>
                <option value="Moderate">Medium</option>
                <option value="Challenging">Hard</option>
              </select>

              <button
                type="button"
                onClick={() => setOnlyBookmarked((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                  onlyBookmarked
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300'
                    : 'bg-surface border-hairline text-secondary hover:text-ink'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                Saved
              </button>

              {lang === 'hi' && untranslatedVisible.length > 0 && (
                <button
                  type="button"
                  disabled={translating}
                  onClick={() => void handleTranslateVisible()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent text-white text-xs font-semibold hover:opacity-95 disabled:opacity-60 cursor-pointer"
                >
                  {translating ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Globe className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {translating
                      ? 'हिन्दी अनुवाद जारी...'
                      : `हिन्दी में अनुवाद करें (${Math.min(10, untranslatedVisible.length)})`}
                  </span>
                </button>
              )}

              <div className="flex items-center gap-2 ml-auto text-xs">
                <button
                  type="button"
                  onClick={expandAll}
                  className="text-brand font-medium hover:underline cursor-pointer"
                >
                  {lang === 'hi' ? 'सभी समाधान' : 'Show All Sol.'}
                </button>
                <span className="text-muted">|</span>
                <button
                  type="button"
                  onClick={collapseAll}
                  className="text-muted font-medium hover:text-ink cursor-pointer"
                >
                  {lang === 'hi' ? 'छुपाएँ' : 'Hide'}
                </button>
              </div>
            </div>

            {/* Question List */}
            {filteredQuestions.length === 0 ? (
              <div className="bg-surface border border-hairline rounded-2xl p-8 text-center text-xs text-muted">
                No questions match your current filters in this chapter.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredQuestions.map((q, idx) => {
                  const loc = getLocalizedQuestionText(q, lang, hindiCache);
                  const chosen = selectedAnswers[q.id];
                  const isAnswered = chosen !== undefined;
                  const isExpanded = Boolean(expandedSolutions[q.id]) || isAnswered;
                  const isBookmarked = bookmarkSet.has(q.id);

                  return (
                    <article
                      key={q.id}
                      className={`bg-surface border border-hairline rounded-2xl ${
                        mobileMode ? 'p-3.5 space-y-3' : 'p-5 space-y-4'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono font-bold text-ink">Q{idx + 1}.</span>
                          <span className="font-semibold text-brand">
                            {q.exam} {q.stage}
                          </span>
                          <span>·</span>
                          <span>
                            {q.examDate} ({q.shift})
                          </span>
                          <span>·</span>
                          <span className="text-ink font-medium">{q.subTopic}</span>
                          <span>·</span>
                          <span>
                            {q.difficulty === 'Moderate'
                              ? 'Medium'
                              : q.difficulty === 'Challenging'
                                ? 'Hard'
                                : 'Easy'}
                          </span>
                          {q.sourceType === 'ai-generated' && (
                            <>
                              <span>·</span>
                              <span className="text-accent font-semibold">AI Generated</span>
                            </>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => onToggleBookmark(q.id)}
                          aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark question'}
                          className={`p-1 rounded-md transition-colors cursor-pointer ${
                            isBookmarked
                              ? 'text-amber-600 bg-amber-500/15'
                              : 'text-muted hover:text-ink'
                          }`}
                        >
                          <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
                        </button>
                      </div>

                      <p
                        className={`${
                          mobileMode ? 'text-[13px]' : 'text-sm'
                        } font-medium text-ink leading-relaxed`}
                      >
                        {loc.questionText}
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {loc.options.map((opt, oi) => {
                          const isChosen = chosen === oi;
                          const isCorrect = oi === q.correctIndex;
                          let cls =
                            'bg-surface-muted/40 border-hairline text-ink hover:border-brand';
                          if (isAnswered) {
                            if (isCorrect) {
                              cls =
                                'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-900 dark:text-emerald-200 font-semibold';
                            } else if (isChosen) {
                              cls =
                                'bg-rose-50 dark:bg-rose-950/40 border-rose-500 text-rose-900 dark:text-rose-200 font-semibold';
                            }
                          }
                          return (
                            <button
                              key={oi}
                              type="button"
                              onClick={() => onSelectAnswer(q.id, oi)}
                              className={`text-left px-3.5 ${
                                mobileMode ? 'py-2' : 'py-2.5'
                              } rounded-xl border text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${cls}`}
                            >
                              <span>
                                <span className="font-mono font-bold mr-1.5">
                                  ({OPTION_LABELS[oi]})
                                </span>
                                {opt}
                              </span>
                              {isAnswered && isCorrect && (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              )}
                              {isAnswered && isChosen && !isCorrect && (
                                <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <button
                          type="button"
                          onClick={() => toggleSolution(q.id)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline cursor-pointer"
                        >
                          {isExpanded
                            ? lang === 'hi'
                              ? 'समाधान छुपाएँ'
                              : 'Hide Step-by-Step Solution'
                            : lang === 'hi'
                              ? 'समाधान और ट्रिक देखें'
                              : 'View Solution & Trick'}
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <span className="font-mono text-[11px] text-muted">{q.id}</span>
                      </div>

                      {isExpanded && (
                        <div className="bg-surface-muted/50 border border-hairline rounded-xl p-4 space-y-2.5 text-xs">
                          <div className="font-semibold text-accent">
                            {lang === 'hi' ? 'सही उत्तर: ' : 'Correct Answer: '}(
                            {OPTION_LABELS[q.correctIndex]}) {loc.options[q.correctIndex]}
                          </div>
                          <div>
                            <div className="font-semibold text-ink mb-1">
                              {lang === 'hi'
                                ? 'विस्तृत चरण-दर-चरण व्याख्या'
                                : 'Step-by-Step Explanation'}
                            </div>
                            <ol className="list-decimal list-inside space-y-1 text-secondary">
                              {loc.stepByStep.map((st, si) => (
                                <li key={si}>{st}</li>
                              ))}
                            </ol>
                          </div>
                          <div className="pt-2 border-t border-hairline space-y-1.5">
                            <div className="text-amber-700 dark:text-amber-300">
                              <span className="font-semibold inline-flex items-center gap-1 mr-1">
                                <Lightbulb className="w-3.5 h-3.5" />
                                {subjectMeta.trickLabel}:
                              </span>
                              {loc.shortcutTrick}
                            </div>
                            <div className="font-mono text-[11px] text-muted">{q.formula}</div>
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
