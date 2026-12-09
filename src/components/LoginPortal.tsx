import React from 'react';
import {
  BookOpenCheck,
  Brain,
  CalendarClock,
  Globe,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useStudyStore } from '../context/StudyStoreContext';
import { t } from '../utils/i18n';

export const LoginPortal: React.FC = () => {
  const { preferences, updatePreferences, loginWithGoogle, isLoggingIn, loginError } =
    useStudyStore();
  const lang = preferences.language;

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      {/* Clean Minimal Portal Header */}
      <header className="w-full border-b border-hairline bg-surface/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-brand text-white flex items-center justify-center font-bold text-base shadow-sm">
              P
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-ink block leading-none">
                {t(lang, 'brandName')}
              </span>
              <span className="text-[11px] text-muted block mt-1">
                {t(lang, 'brandTagline')}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              void updatePreferences({ language: lang === 'en' ? 'hi' : 'en' })
            }
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-hairline bg-surface text-xs font-semibold text-secondary hover:text-ink hover:border-brand transition-colors cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-brand" />
            {lang === 'en' ? 'हिन्दी में देखें' : 'Switch to English'}
          </button>
        </div>
      </header>

      {/* Main Split Editorial Sign-In Stage */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-10">
        <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: Product Thesis & Exam Scope */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
                {lang === 'hi'
                  ? 'RRB 2023–2026 · REET लेवल-2 · RPSC 2nd ग्रेड · RSMSSB CET'
                  : 'RRB 2023–2026 · REET LEVEL 2 · RPSC 2ND GRADE · RSMSSB CET'}
              </p>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-ink leading-[1.15]">
                {t(lang, 'loginHeadline')}
              </h1>
              <p className="text-sm sm:text-base text-secondary leading-relaxed max-w-xl">
                {t(lang, 'loginSub')}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-surface border border-hairline">
                <BookOpenCheck className="w-5 h-5 text-brand mb-2.5" />
                <h2 className="text-sm font-semibold text-ink mb-1">
                  {t(lang, 'loginFeature1Title')}
                </h2>
                <p className="text-xs text-muted leading-relaxed">
                  {t(lang, 'loginFeature1Desc')}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-surface border border-hairline">
                <Brain className="w-5 h-5 text-accent mb-2.5" />
                <h2 className="text-sm font-semibold text-ink mb-1">
                  {t(lang, 'loginFeature2Title')}
                </h2>
                <p className="text-xs text-muted leading-relaxed">
                  {t(lang, 'loginFeature2Desc')}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-surface border border-hairline">
                <CalendarClock className="w-5 h-5 text-brand mb-2.5" />
                <h2 className="text-sm font-semibold text-ink mb-1">
                  {t(lang, 'loginFeature3Title')}
                </h2>
                <p className="text-xs text-muted leading-relaxed">
                  {t(lang, 'loginFeature3Desc')}
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Official Google Sign-In Gate Card */}
          <div className="lg:col-span-5">
            <div className="bg-surface border border-hairline rounded-2xl p-6 sm:p-8 shadow-sm">
              <div className="flex items-center gap-2 text-accent text-xs font-semibold mb-3">
                <Sparkles className="w-4 h-4" />
                <span>
                  {lang === 'hi'
                    ? 'क्लाउड-सिंक + दैनिक Gmail लक्ष्य'
                    : 'Cloud Sync + Daily Gmail Study Target'}
                </span>
              </div>

              <h2 className="text-xl font-bold text-ink mb-1.5">
                {lang === 'hi' ? 'अपना अध्ययन डैशबोर्ड खोलें' : 'Sign in to your workspace'}
              </h2>
              <p className="text-xs text-muted leading-relaxed mb-6">
                {lang === 'hi'
                  ? 'केवल Google लॉगिन के बाद ही आपका मॉक टेस्ट, टाइमटेबल, बुकमार्क और करंट अफेयर्स डैशबोर्ड खुलता है।'
                  : 'Your mock tests, weakness recovery plans, daily timetable, and saved AI questions unlock immediately after signing in.'}
              </p>

              {/* Official Google Sign-In Button Styling */}
              <button
                type="button"
                disabled={isLoggingIn}
                onClick={() => void loginWithGoogle(false)}
                className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-white text-[#1F1F1F] border border-[#747775]/40 hover:bg-slate-50 active:scale-[0.99] shadow-xs font-medium text-sm flex items-center justify-center gap-3 transition-all cursor-pointer disabled:opacity-60"
              >
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.55-.19-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3.01h3.87c2.26-2.08 3.56-5.15 3.56-8.66z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.1A12 12 0 0 0 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.29 14.28A7.22 7.22 0 0 1 4.91 12c0-.79.14-1.56.38-2.28v-3.1H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l4-3.1z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.77c1.76 0 3.34.61 4.59 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l4 3.1c.94-2.84 3.59-4.95 6.71-4.95z"
                  />
                </svg>
                <span>{isLoggingIn ? t(lang, 'signingIn') : t(lang, 'signInWithGoogle')}</span>
              </button>

              {loginError && (
                <div className="mt-4 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                  {loginError}
                </div>
              )}

              <div className="mt-6 pt-5 border-t border-hairline space-y-2.5 text-xs text-muted">
                <div className="flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                  <span>{t(lang, 'loginGateNote')}</span>
                </div>
                <p className="text-[11px] leading-relaxed text-muted">
                  {lang === 'hi'
                    ? 'Gmail अनुमति केवल आपके पुष्टि करने पर आज का अध्ययन लक्ष्य भेजने के लिए उपयोग होती है।'
                    : 'Gmail send permission is only used when you click to preview and confirm sending your daily target email.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
