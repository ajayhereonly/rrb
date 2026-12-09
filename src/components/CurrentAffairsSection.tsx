import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Newspaper,
  Play,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  CURRENT_AFFAIRS_CATEGORIES,
  CURRENT_AFFAIRS_MONTHS,
  MONTHLY_CURRENT_AFFAIRS,
} from '../data/monthlyCurrentAffairs';
import { MonthlyCurrentAffairItem, TestLaunchConfig } from '../types/exam';
import { useStudyStore } from '../context/StudyStoreContext';
import { getLocalizedQuestionText } from '../utils/i18n';

interface CurrentAffairsSectionProps {
  onStartTest: (config: TestLaunchConfig) => void;
  onOpenAiGenerator: () => void;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const;

export const CurrentAffairsSection: React.FC<CurrentAffairsSectionProps> = ({
  onStartTest,
  onOpenAiGenerator,
}) => {
  const { preferences, hindiCache, selectPracticeAnswer, selectedAnswers } = useStudyStore();
  const lang = preferences.language;

  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<
    'All' | MonthlyCurrentAffairItem['category']
  >('All');

  const filteredItems = useMemo(() => {
    return MONTHLY_CURRENT_AFFAIRS.filter((item) => {
      const monthOk = selectedMonth === 'all' || item.monthKey === selectedMonth;
      const catOk = selectedCategory === 'All' || item.category === selectedCategory;
      return monthOk && catOk;
    });
  }, [selectedMonth, selectedCategory]);

  const handleLaunchMonthlyMiniMock = () => {
    const qs = filteredItems.map((i) => i.mcq);
    if (qs.length === 0) return;
    const monthTitle =
      selectedMonth === 'all'
        ? 'Jan–Dec 2026 Full Year'
        : CURRENT_AFFAIRS_MONTHS.find((m) => m.key === selectedMonth)?.label || selectedMonth;
    onStartTest({
      id: `ca-mock-${selectedMonth}-${Date.now()}`,
      examTrack: selectedCategory === 'Rajasthan' ? 'rajasthan' : 'rrb',
      subjectScope: selectedCategory === 'Rajasthan' ? 'raj-gk' : 'gs',
      title: `Current Affairs Mini-Mock — ${monthTitle}`,
      subtitle: `${qs.length} bilingual verified 2026 Current Affairs MCQs for RRB, REET, 2nd Grade & CET.`,
      difficultyTier: 'Mixed',
      mode: 'practice',
      chapterScope: `Current Affairs (${monthTitle})`,
      chapterIds: [],
      customQuestions: qs,
      questionCount: qs.length,
      timeLimitSec: qs.length * 45,
      adaptiveMasteryLoop: true,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <div className="bg-surface border border-hairline rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand mb-1">
              <Newspaper className="w-4 h-4" />
              <span>
                {lang === 'hi'
                  ? 'मासिक करंट अफेयर्स हब (जनवरी – दिसंबर 2026)'
                  : 'Monthly Current Affairs Hub (Jan – Dec 2026)'}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-ink">
              {lang === 'hi'
                ? 'RRB रेलवे + राजस्थान (REET / 2nd ग्रेड / CET) मासिक करंट अफेयर्स'
                : 'RRB Railways + Rajasthan Monthly Current Affairs & MCQs'}
            </h1>
            <p className="text-xs sm:text-sm text-secondary mt-1">
              {lang === 'hi'
                ? 'प्रत्येक माह के महत्वपूर्ण तथ्य, राजस्थान योजनाएँ, रेलवे अपडेट, विज्ञान-रक्षा और तुरंत हल करने योग्य द्विभाषी प्रश्न।'
                : 'Month-wise high-yield capsules covering Rajasthan schemes, Indian Railways, Budget 2026, ISRO, Awards, and interactive MCQs.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={filteredItems.length === 0}
              onClick={handleLaunchMonthlyMiniMock}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand text-white text-xs font-semibold hover:opacity-95 disabled:opacity-50 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              {lang === 'hi'
                ? `मासिक मिनी-मॉक (${filteredItems.length} प्रश्न)`
                : `Take Mini-Mock (${filteredItems.length} Qs)`}
            </button>
            <button
              type="button"
              onClick={onOpenAiGenerator}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-brand/30 bg-brand-soft text-brand text-xs font-semibold hover:opacity-90 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {lang === 'hi' ? 'AI से नए CA प्रश्न बनाएँ' : 'Generate AI CA MCQs'}
            </button>
          </div>
        </div>

        {/* Month Selector Strip */}
        <div className="mt-5 pt-4 border-t border-hairline space-y-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <Calendar className="w-4 h-4 text-muted shrink-0" />
            <button
              type="button"
              onClick={() => setSelectedMonth('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 border transition-colors cursor-pointer ${
                selectedMonth === 'all'
                  ? 'bg-brand text-white border-brand'
                  : 'bg-surface-muted/40 text-secondary border-hairline hover:text-ink'
              }`}
            >
              {lang === 'hi' ? 'सभी माह (2026)' : 'All 2026'}
            </button>
            {CURRENT_AFFAIRS_MONTHS.map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => setSelectedMonth(m.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 border transition-colors cursor-pointer ${
                  selectedMonth === m.key
                    ? 'bg-brand text-white border-brand'
                    : 'bg-surface-muted/40 text-secondary border-hairline hover:text-ink'
                }`}
              >
                {lang === 'hi' ? m.hiLabel.split(' ')[0] : m.shortLabel}
              </button>
            ))}
          </div>

          {/* Category Filter Row */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(['All', ...CURRENT_AFFAIRS_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-accent text-white border-accent'
                    : 'bg-surface text-secondary border-hairline hover:text-ink'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Current Affairs Capsule + Interactive MCQ Cards */}
      <div className="grid grid-cols-1 gap-4">
        {filteredItems.map((item) => {
          const q = item.mcq;
          const loc = getLocalizedQuestionText(q, lang, hindiCache);
          const picked = selectedAnswers[q.id];
          const answered = picked !== undefined;

          return (
            <article
              key={item.id}
              className="bg-surface border border-hairline rounded-2xl p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2 text-muted font-medium">
                  <span className="font-semibold text-brand">
                    {lang === 'hi' ? item.hiMonthLabel : item.monthLabel}
                  </span>
                  <span>·</span>
                  <span className="font-semibold text-accent">{item.category}</span>
                  <span>·</span>
                  <span>{item.examRelevance.join(' / ')}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <h2 className="text-base font-bold text-ink">
                  {lang === 'hi' ? item.hiHeadline : item.headline}
                </h2>
                <p className="text-xs sm:text-sm text-secondary leading-relaxed">
                  {lang === 'hi' ? item.hiKeyFact : item.keyFact}
                </p>
              </div>

              {/* Embedded Exam-Style MCQ */}
              <div className="pt-3 border-t border-hairline space-y-2.5">
                <div className="text-xs font-semibold text-ink">
                  <span className="text-brand mr-1.5">MCQ:</span>
                  {loc.questionText}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {loc.options.map((opt, optIdx) => {
                    const isRight = optIdx === q.correctIndex;
                    const isSelected = picked === optIdx;
                    let cls =
                      'border-hairline bg-surface-muted/30 hover:border-brand text-ink';
                    if (answered) {
                      if (isRight) {
                        cls =
                          'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-semibold';
                      } else if (isSelected && !isRight) {
                        cls =
                          'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 font-semibold';
                      } else {
                        cls = 'border-hairline bg-surface-muted/20 text-muted';
                      }
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => selectPracticeAnswer(q.id, optIdx)}
                        className={`text-left px-3 py-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${cls}`}
                      >
                        <span>
                          <strong className="font-mono mr-1.5">({OPTION_LABELS[optIdx]})</strong>
                          {opt}
                        </span>
                        {answered && isRight && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        )}
                        {answered && isSelected && !isRight && (
                          <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {answered && (
                  <div className="p-3 rounded-xl bg-surface-muted/60 border border-hairline text-xs text-secondary space-y-1">
                    <div>
                      <strong className="text-ink">
                        {lang === 'hi' ? 'व्याख्या: ' : 'Explanation: '}
                      </strong>
                      {loc.stepByStep.join(' ')}
                    </div>
                    <div className="text-brand font-medium">{loc.shortcutTrick}</div>
                  </div>
                )}
              </div>
            </article>
          );
        })}

        {filteredItems.length === 0 && (
          <div className="bg-surface border border-hairline rounded-2xl p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-ink">
              {lang === 'hi'
                ? 'इस फ़िल्टर के लिए कोई करंट अफेयर्स कार्ड नहीं मिला।'
                : 'No current affairs items match this month & category filter.'}
            </p>
            <button
              type="button"
              onClick={onOpenAiGenerator}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand text-white text-xs font-semibold cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {lang === 'hi' ? 'AI से इस माह के प्रश्न बनाएँ' : 'Generate AI Questions for This Month'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
