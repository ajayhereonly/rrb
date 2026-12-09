import React, { useState } from 'react';
import { CalendarClock, CheckCircle2, Mail, Sparkles, X } from 'lucide-react';
import { useStudyStore, formatLocalDateKey } from '../context/StudyStoreContext';
import {
  computeDaysUntil,
  TARGET_EXAM_PRESETS,
} from '../utils/gmailClient';
import { t } from '../utils/i18n';

interface DailyBriefingBannerProps {
  onOpenEmailModal: () => void;
  onOpenTimetable: () => void;
}

export const DailyBriefingBanner: React.FC<DailyBriefingBannerProps> = ({
  onOpenEmailModal,
  onOpenTimetable,
}) => {
  const { user, preferences, yesterdayLog, todayLog, lastEmailSentDate } = useStudyStore();
  const [dismissed, setDismissed] = useState(false);

  if (dismissed || !user) return null;

  const lang = preferences.language;
  const todayKey = formatLocalDateKey();
  const alreadySentToday = lastEmailSentDate === todayKey || Boolean(todayLog?.emailSent);
  const daysLeft = computeDaysUntil(preferences.targetExamDate);
  const preset = TARGET_EXAM_PRESETS.find((p) => p.id === preferences.targetExamId);
  const examLabel = preset
    ? lang === 'hi'
      ? preset.hiName
      : preset.name
    : 'RRB NTPC UG CBT-1';

  const yesterdayAccuracy =
    yesterdayLog && yesterdayLog.questionsSolved > 0
      ? Math.round((yesterdayLog.correctAnswers / yesterdayLog.questionsSolved) * 100)
      : 0;

  return (
    <div className="bg-surface border border-hairline rounded-2xl p-4 sm:p-5 shadow-xs">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2 flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 font-bold text-brand">
              <Sparkles className="w-3.5 h-3.5" />
              {lang === 'hi'
                ? `नमस्ते ${user.displayName?.split(' ')[0] || 'अभ्यर्थी'}`
                : `Welcome back, ${user.displayName?.split(' ')[0] || 'Aspirant'}`}
            </span>
            <span className="text-muted">·</span>
            <span className="font-semibold text-ink">
              {examLabel}: <span className="font-mono text-accent">{daysLeft}</span>{' '}
              {lang === 'hi' ? 'दिन शेष' : 'days left'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {/* Yesterday's Learning Recap */}
            <div className="p-3 rounded-xl bg-surface-muted/50 border border-hairline">
              <div className="text-[11px] font-bold uppercase tracking-wider text-muted mb-1">
                {t(lang, 'yesterdayRecap')}
              </div>
              {yesterdayLog &&
              (yesterdayLog.questionsSolved > 0 || yesterdayLog.studyMinutes > 0) ? (
                <div className="space-y-1 text-xs text-ink">
                  <p className="font-semibold tabular-nums">
                    {yesterdayLog.questionsSolved}{' '}
                    {lang === 'hi' ? 'प्रश्न' : 'Qs'} · {yesterdayAccuracy}%{' '}
                    {lang === 'hi' ? 'सटीकता' : 'accuracy'} · {yesterdayLog.studyMinutes}m
                  </p>
                  {yesterdayLog.conceptsMastered.length > 0 && (
                    <p className="text-[11px] text-accent truncate">
                      {lang === 'hi' ? 'पक्के कॉन्सेप्ट: ' : 'Mastered: '}
                      {yesterdayLog.conceptsMastered.slice(0, 3).join(', ')}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-secondary">
                  {lang === 'hi'
                    ? 'आज अभ्यास शुरू करें — कल लॉगिन पर यहाँ आपका पूरा लर्निंग रिकैप दिखेगा।'
                    : 'Complete a practice drill today — tomorrow’s login will summarize everything you learned.'}
                </p>
              )}
            </div>

            {/* Today's Target Plan */}
            <div className="p-3 rounded-xl bg-brand-soft/60 border border-brand/20">
              <div className="text-[11px] font-bold uppercase tracking-wider text-brand mb-1">
                {t(lang, 'todayTarget')}
              </div>
              <p className="text-xs font-semibold text-ink tabular-nums">
                {todayLog?.questionsSolved || 0}/{preferences.dailyGoalQuestions}{' '}
                {lang === 'hi' ? 'प्रश्न' : 'Qs'} · {todayLog?.studyMinutes || 0}/
                {preferences.dailyGoalMinutes}m ·{' '}
                {todayLog?.completedRoutineIds.length || 0}/5{' '}
                {lang === 'hi' ? 'रूटीन ब्लॉक' : 'routine blocks'}
              </p>
            </div>
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenTimetable}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl border border-hairline bg-surface text-xs font-semibold text-ink hover:bg-surface-muted cursor-pointer"
          >
            <CalendarClock className="w-3.5 h-3.5 text-brand" />
            {t(lang, 'navTimetable')}
          </button>

          <button
            type="button"
            onClick={onOpenEmailModal}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold transition-opacity cursor-pointer ${
              alreadySentToday
                ? 'bg-accent-soft text-accent border border-accent/30'
                : 'bg-brand text-white hover:opacity-95'
            }`}
          >
            {alreadySentToday ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{t(lang, 'emailSentToday')}</span>
              </>
            ) : (
              <>
                <Mail className="w-3.5 h-3.5" />
                <span>{t(lang, 'emailToGmail')}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:text-ink cursor-pointer"
            aria-label="Dismiss briefing"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
