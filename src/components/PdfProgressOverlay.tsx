import { CheckCircle2, FileText, X } from 'lucide-react';
import { PdfProgressState } from '../types/exam';

export interface PdfToastMessage {
  filename: string;
  pageCount: number;
  questionCount: number;
}

interface PdfProgressOverlayProps {
  progress: PdfProgressState;
  toast: PdfToastMessage | null;
  errorMessage: string | null;
  onDismissToast: () => void;
  onDismissError: () => void;
}

export function PdfProgressOverlay({
  progress,
  toast,
  errorMessage,
  onDismissToast,
  onDismissError,
}: PdfProgressOverlayProps) {
  if (!progress.active && !toast && !errorMessage) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 w-full max-w-sm px-4 sm:px-0">
      {progress.active && (
        <div
          role="status"
          aria-live="polite"
          className="bg-white border border-[#CBD5E1] rounded-xl shadow-lg p-4"
        >
          <div className="flex items-center justify-between gap-3 mb-2">
            <div className="flex items-center gap-2 min-w-0">
              <FileText className="w-4 h-4 text-[#1D4ED8] shrink-0" />
              <span className="font-display text-sm font-bold text-[#0F172A] truncate">
                {progress.stage}
              </span>
            </div>
            <span className="font-mono text-xs font-semibold text-[#1D4ED8] tabular-nums shrink-0">
              {progress.percent}%
            </span>
          </div>
          <p className="text-xs text-[#475569] mb-3 truncate">{progress.detail}</p>
          <div className="h-1.5 w-full bg-[#F1F5F9] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#1D4ED8] transition-all duration-150"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
        </div>
      )}

      {!progress.active && toast && (
        <div
          role="status"
          aria-live="polite"
          className="bg-white border border-[#A7F3D0] rounded-xl shadow-lg p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="font-display text-sm font-bold text-[#0F172A]">
                  PDF Downloaded Successfully
                </p>
                <p className="font-mono text-xs text-[#047857] mt-0.5 tabular-nums">
                  {toast.pageCount} pages · {toast.questionCount} verified questions
                </p>
                <p className="text-xs text-[#64748B] mt-1 truncate" title={toast.filename}>
                  {toast.filename}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onDismissToast}
              aria-label="Dismiss notification"
              className="p-1 text-[#64748B] hover:text-[#0F172A] rounded"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {!progress.active && errorMessage && (
        <div
          role="alert"
          className="bg-white border border-[#FECACA] rounded-xl shadow-lg p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-display text-sm font-bold text-[#B91C1C]">
                PDF Generation Failed
              </p>
              <p className="text-xs text-[#475569] mt-1">{errorMessage}</p>
            </div>
            <button
              type="button"
              onClick={onDismissError}
              aria-label="Dismiss error"
              className="p-1 text-[#64748B] hover:text-[#0F172A] rounded"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
