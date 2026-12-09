import React, { useState } from 'react';
import { CheckCircle2, Loader2, Mail, Send, X } from 'lucide-react';
import {
  DailyEmailDraft,
  sendConfirmedDailyEmailViaGmail,
} from '../utils/gmailClient';
import { AppLanguage } from '../types/exam';

interface GmailConfirmModalProps {
  open: boolean;
  draft: DailyEmailDraft | null;
  lang: AppLanguage;
  onClose: () => void;
  onSentSuccess: () => Promise<void>;
}

export const GmailConfirmModal: React.FC<GmailConfirmModalProps> = ({
  open,
  draft,
  lang,
  onClose,
  onSentSuccess,
}) => {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  if (!open || !draft) return null;

  const handleConfirmSend = async () => {
    setSending(true);
    setError(null);
    try {
      await sendConfirmedDailyEmailViaGmail(draft);
      await onSentSuccess();
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send Gmail message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-surface text-ink border border-hairline rounded-2xl w-full max-w-xl max-h-[90vh] flex flex-col shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-hairline flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-brand-soft text-brand flex items-center justify-center">
              <Mail className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-ink">
                {lang === 'hi'
                  ? 'Gmail भेजने की पुष्टि करें (प्रीव्यू)'
                  : 'Confirm & Send Daily Target to Gmail'}
              </h2>
              <p className="text-[11px] text-muted">
                {lang === 'hi'
                  ? 'नीचे दिया गया दैनिक लक्ष्य व कल का रिकैप आपके Gmail पर भेजा जाएगा'
                  : 'Review your recipient, subject, and study target before sending'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setSent(false);
              setError(null);
              onClose();
            }}
            className="w-8 h-8 rounded-lg border border-hairline flex items-center justify-center text-secondary cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3 text-xs">
          <div className="p-3 rounded-xl bg-surface-muted/60 border border-hairline space-y-1.5">
            <div>
              <span className="font-semibold text-muted">To: </span>
              <span className="font-mono text-ink">{draft.to}</span>
            </div>
            <div>
              <span className="font-semibold text-muted">Subject: </span>
              <span className="font-semibold text-ink">{draft.subject}</span>
            </div>
          </div>

          <div className="rounded-xl border border-hairline overflow-hidden bg-white">
            <div className="px-3 py-1.5 bg-slate-100 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
              {lang === 'hi' ? 'ईमेल प्रीव्यू' : 'Email Preview'}
            </div>
            <div className="p-4 text-slate-800 space-y-3">
              <div className="font-bold text-indigo-900">
                {draft.targetExamLabel} · {draft.daysLeft}{' '}
                {lang === 'hi' ? 'दिन शेष' : 'days remaining'}
              </div>
              <p className="text-xs text-slate-600">{draft.plainPreview}</p>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                {draft.todayBlocks.map((b, i) => (
                  <div key={i} className="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-[11px] text-indigo-700 shrink-0">
                      {b.time}
                    </span>
                    <span className="text-slate-800 flex-1">{b.title}</span>
                    <span className="text-[11px] text-slate-500 shrink-0">{b.durationMin}m</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs">
              {error}
            </div>
          )}

          {sent && (
            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'hi'
                  ? `सफलतापूर्वक ${draft.to} पर भेज दिया गया!`
                  : `Daily study target sent to ${draft.to}!`}
              </span>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-hairline bg-surface-muted/40 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              setSent(false);
              setError(null);
              onClose();
            }}
            className="px-4 py-2 rounded-lg border border-hairline text-xs font-semibold text-secondary hover:text-ink cursor-pointer"
          >
            {lang === 'hi' ? 'बंद करें' : 'Close'}
          </button>

          {!sent && (
            <button
              type="button"
              disabled={sending}
              onClick={() => void handleConfirmSend()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand text-white text-xs font-semibold hover:opacity-95 disabled:opacity-60 cursor-pointer"
            >
              {sending ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{lang === 'hi' ? 'भेजा जा रहा है...' : 'Sending via Gmail...'}</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'hi' ? 'पुष्टि करें और Gmail भेजें' : 'Confirm & Send Email'}
                  </span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
