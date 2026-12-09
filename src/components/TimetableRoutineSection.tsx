import React from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Circle,
  Flame,
  Mail,
  Target,
  TrendingUp,
} from 'lucide-react';
import { useStudyStore, formatLocalDateKey } from '../context/StudyStoreContext';
import {
  computeDaysUntil,
  getDefaultRoutineBlocks,
  TARGET_EXAM_PRESETS,
} from '../utils/gmailClient';
import { t } from '../utils/i18n';

interface TimetableRoutineSectionProps {
  onOpenEmailModal: () => void;
}

export const TimetableRoutineSection: React.FC<TimetableRoutineSectionProps> = ({
  onOpenEmailModal,
}) => {
  const {
    preferences,
    updatePreferences,
    dailyLogs,
    todayLog,
    yesterdayLog,
    toggleRoutineBlock,
    lastEmailSentDate,
  } = useStudyStore();

  const lang = preferences.language;
  const daysLeft = computeDaysUntil(preferences.targetExamDate);
  const routineBlocks = getDefaultRoutineBlocks(lang, preferences.targetExamId);
  const completedIds = todayLog?.completedRoutineIds || [];
  const todayKey = formatLocalDateKey();
  const alreadySentToday = lastEmailSentDate === todayKey || Boolean(todayLog?.emailSent);

  const qPct = Math.min(
    100,
    Math.round(((todayLog?.questionsSolved || 0) / Math.max(1, preferences.dailyGoalQuestions)) * 100)
  );
  const minPct = Math.min(
    100,
    Math.round(((todayLog?.studyMinutes || 0) / Math.max(1, preferences.dailyGoalMinutes)) * 100)
  );

  // Build 7-day rolling consistency chart
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = formatLocalDateKey(d);
    const log = dailyLogs.find((l) => l.dateKey === key);
    return {
      key,
      label: d.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { weekday: 'short' }),
      minutes: log?.studyMinutes || 0,
      questions: log?.questionsSolved || 0,
      blocks: log?.completedRoutineIds.length || 0,
    };
  });

  const yesterdayAcc =
    yesterdayLog && yesterdayLog.questionsSolved > 0
      ? Math.round((yesterdayLog.correctAnswers / yesterdayLog.questionsSolved) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Nearest Exam Countdown Hero */}
      <div className="bg-surface border border-hairline rounded-2xl p-5 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand">
              <Target className="w-4 h-4" />
              <span>
                {lang === 'hi'
                  ? 'आगामी परीक्षा लक्ष्य एवं दैनिक टाइमटेबल'
                  : 'Nearest Exam Goal & Daily Routine Tracker'}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-ink">
              <span className="font-mono text-brand tabular-nums">{daysLeft}</span>{' '}
              {lang === 'hi' ? 'दिन शेष' : 'Days Left'} ·{' '}
              {TARGET_EXAM_PRESETS.find((p) => p.id === preferences.targetExamId)?.[
                lang === 'hi' ? 'hiName' : 'name'
              ] || 'RRB NTPC UG CBT-1'}
            </h1>
            <p className="text-xs sm:text-sm text-secondary max-w-2xl">
              {lang === 'hi'
                ? 'आपका दैनिक टाइमटेबल और लक्ष्य सीधे आगामी RRB / राजस्थान परीक्षा तिथि के अनुसार सेट है। रोज़ाना ब्लॉक पूरे करें और Gmail पर अपना दैनिक टारगेट भेजें।'
                : 'Your daily study routine and targets automatically align with your nearest upcoming RRB or Rajasthan exam date. Complete blocks daily and email your target to Gmail.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <select
              value={preferences.targetExamId}
              onChange={(e) => {
                const preset = TARGET_EXAM_PRESETS.find((p) => p.id === e.target.value);
                void updatePreferences({
                  targetExamId: e.target.value,
                  targetExamDate: preset ? preset.date : preferences.targetExamDate,
                });
              }}
              className="px-3 py-2.5 rounded-xl border border-hairline bg-surface text-xs font-semibold text-ink"
            >
              {TARGET_EXAM_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {lang === 'hi' ? p.hiName : p.name} ({p.date})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={onOpenEmailModal}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer ${
                alreadySentToday
                  ? 'bg-accent-soft text-accent border border-accent/30'
                  : 'bg-brand text-white hover:opacity-95'
              }`}
            >
              <Mail className="w-4 h-4" />
              {alreadySentToday ? t(lang, 'emailSentToday') : t(lang, 'emailToGmail')}
            </button>
          </div>
        </div>

        {/* Today's Live Goal Progress Bars */}
        <div className="mt-6 pt-5 border-t border-hairline grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-3.5 rounded-xl bg-surface-muted/50 border border-hairline">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-semibold text-secondary">
                {lang === 'hi' ? 'आज हल किए प्रश्न' : 'Questions Solved Today'}
              </span>
              <span className="font-mono font-bold text-ink tabular-nums">
                {todayLog?.questionsSolved || 0}/{preferences.dailyGoalQuestions}
              </span>
            </div>
            <div className="h-2 rounded-full bg-surface overflow-hidden border border-hairline">
              <div
                className="h-full bg-brand transition-all"
                style={{ width: `${qPct}%` }}
              />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-surface-muted/50 border border-hairline">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-semibold text-secondary">
                {lang === 'hi' ? 'अध्ययन समय' : 'Study Minutes Logged'}
              </span>
              <span className="font-mono font-bold text-ink tabular-nums">
                {todayLog?.studyMinutes || 0}/{preferences.dailyGoalMinutes}m
              </span>
            </div>
            <div className="h-2 rounded-full bg-surface overflow-hidden border border-hairline">
              <div
                className="h-full bg-accent transition-all"
                style={{ width: `${minPct}%` }}
              />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-surface-muted/50 border border-hairline">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-semibold text-secondary">
                {lang === 'hi' ? 'आज पक्के हुए कॉन्सेप्ट' : 'Concepts Mastered Today'}
              </span>
              <span className="font-mono font-bold text-accent tabular-nums">
                {todayLog?.conceptsMastered.length || 0}
              </span>
            </div>
            <p className="text-[11px] text-muted truncate">
              {todayLog && todayLog.conceptsMastered.length > 0
                ? todayLog.conceptsMastered.join(', ')
                : lang === 'hi'
                  ? 'प्रैक्टिस लूप से कॉन्सेप्ट पक्का करें'
                  : 'Solve Concept-Mastery follow-ups to log here'}
            </p>
          </div>
        </div>
      </div>

      {/* Two-Column Routine Timetable + Yesterday Recap & 7-Day Consistency */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Today's Interactive Timetable Blocks */}
        <div className="lg:col-span-7 bg-surface border border-hairline rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-brand" />
              <h2 className="text-base font-bold text-ink">
                {lang === 'hi' ? 'आज का रूटीन टाइमटेबल' : 'Today’s Study Routine Timetable'}
              </h2>
            </div>
            <span className="font-mono text-xs font-semibold text-accent tabular-nums">
              {completedIds.length}/{routineBlocks.length}{' '}
              {lang === 'hi' ? 'पूर्ण' : 'done'}
            </span>
          </div>

          <div className="space-y-2.5">
            {routineBlocks.map((block) => {
              const checked = completedIds.includes(block.id);
              return (
                <button
                  key={block.id}
                  type="button"
                  onClick={() => void toggleRoutineBlock(block.id, block.durationMin)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                    checked
                      ? 'bg-accent-soft/70 border-accent/40'
                      : 'bg-surface hover:bg-surface-muted/40 border-hairline'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    {checked ? (
                      <CheckCircle2 className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-5 h-5 text-muted shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <div className="font-mono text-[11px] font-semibold text-brand">
                        {block.time} · {block.durationMin} min
                      </div>
                      <div
                        className={`text-sm font-semibold mt-0.5 ${
                          checked ? 'line-through text-muted' : 'text-ink'
                        }`}
                      >
                        {block.title}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Yesterday's Learning Recap + 7-Day Streak */}
        <div className="lg:col-span-5 space-y-5">
          {/* Yesterday Recap */}
          <div className="bg-surface border border-hairline rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-ink">
              <TrendingUp className="w-4 h-4 text-brand" />
              <h2>{t(lang, 'yesterdayRecap')}</h2>
            </div>

            {yesterdayLog &&
            (yesterdayLog.questionsSolved > 0 || yesterdayLog.studyMinutes > 0) ? (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2.5 text-center">
                  <div className="p-2.5 rounded-xl bg-surface-muted/60">
                    <div className="font-mono text-lg font-bold text-ink tabular-nums">
                      {yesterdayLog.questionsSolved}
                    </div>
                    <div className="text-[11px] text-muted">
                      {lang === 'hi' ? 'प्रश्न' : 'Solved'}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-surface-muted/60">
                    <div className="font-mono text-lg font-bold text-accent tabular-nums">
                      {yesterdayAcc}%
                    </div>
                    <div className="text-[11px] text-muted">
                      {lang === 'hi' ? 'सटीकता' : 'Accuracy'}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-surface-muted/60">
                    <div className="font-mono text-lg font-bold text-brand tabular-nums">
                      {yesterdayLog.studyMinutes}m
                    </div>
                    <div className="text-[11px] text-muted">
                      {lang === 'hi' ? 'अध्ययन' : 'Time'}
                    </div>
                  </div>
                </div>

                {yesterdayLog.conceptsMastered.length > 0 && (
                  <div className="p-3 rounded-xl bg-accent-soft border border-accent/25 text-xs">
                    <div className="font-bold text-accent mb-1">
                      {lang === 'hi' ? 'कल पक्के किए गए कॉन्सेप्ट:' : 'Concepts Mastered Yesterday:'}
                    </div>
                    <div className="text-ink leading-relaxed">
                      {yesterdayLog.conceptsMastered.join(' · ')}
                    </div>
                  </div>
                )}

                {yesterdayLog.chaptersStudied.length > 0 && (
                  <div className="text-xs text-secondary">
                    <span className="font-semibold text-ink">
                      {lang === 'hi' ? 'पढ़े गए अध्याय: ' : 'Chapters Covered: '}
                    </span>
                    {yesterdayLog.chaptersStudied.join(', ')}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-secondary leading-relaxed">
                {lang === 'hi'
                  ? 'कल का कोई अध्ययन लॉग नहीं मिला। आज के रूटीन ब्लॉक और प्रैक्टिस सेशन पूरे करें — कल सुबह लॉगिन करने पर यहाँ आपका पूरा रिकैप स्वतः दिखाई देगा।'
                  : 'No activity logged yesterday yet. Complete today’s routine blocks and practice tests — tomorrow morning your complete learning recap will automatically greet you here.'}
              </p>
            )}
          </div>

          {/* 7-Day Consistency Bar */}
          <div className="bg-surface border border-hairline rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-ink">
                <Flame className="w-4 h-4 text-amber-500" />
                <h2>{lang === 'hi' ? '7-दिवसीय नियमितता' : '7-Day Study Consistency'}</h2>
              </div>
              <span className="text-[11px] text-muted">
                {lang === 'hi' ? 'मिनट / दिन' : 'min / day'}
              </span>
            </div>

            <div className="grid grid-cols-7 gap-2 items-end h-28 pt-2">
              {last7Days.map((day) => {
                const heightPct = Math.max(
                  8,
                  Math.min(100, Math.round((day.minutes / Math.max(60, preferences.dailyGoalMinutes)) * 100))
                );
                const isToday = day.key === todayKey;
                return (
                  <div key={day.key} className="flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="font-mono text-[10px] text-muted tabular-nums">
                      {day.minutes > 0 ? `${day.minutes}m` : '–'}
                    </span>
                    <div className="w-full bg-surface-muted rounded-md flex items-end h-16 overflow-hidden">
                      <div
                        className={`w-full rounded-md transition-all ${
                          isToday ? 'bg-brand' : day.minutes > 0 ? 'bg-accent' : 'bg-transparent'
                        }`}
                        style={{ height: `${day.minutes > 0 ? heightPct : 0}%` }}
                      />
                    </div>
                    <span
                      className={`text-[10px] font-semibold ${
                        isToday ? 'text-brand' : 'text-muted'
                      }`}
                    >
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
