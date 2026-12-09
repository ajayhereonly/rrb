import React from 'react';
import {
  Check,
  Globe,
  LogOut,
  Palette,
  Smartphone,
  Target,
  Type,
  X,
} from 'lucide-react';
import { useStudyStore } from '../context/StudyStoreContext';
import { FontPairingId, ThemePresetId } from '../types/exam';
import { t } from '../utils/i18n';
import { TARGET_EXAM_PRESETS } from '../utils/gmailClient';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

const THEME_PRESETS: {
  id: ThemePresetId;
  name: string;
  hiName: string;
  canvas: string;
  primary: string;
  accent: string;
}[] = [
  {
    id: 'royal-indigo',
    name: 'Royal Indigo & Emerald',
    hiName: 'रॉयल इंडिगो एवं एमराल्ड (डिफ़ॉल्ट)',
    canvas: '#F5F7FF',
    primary: '#4338CA',
    accent: '#059669',
  },
  {
    id: 'deep-slate-dark',
    name: 'Executive Deep Slate Dark',
    hiName: 'एग्जीक्यूटिव डीप स्लेट (डार्क)',
    canvas: '#0B1120',
    primary: '#6366F1',
    accent: '#10B981',
  },
  {
    id: 'navy-saffron',
    name: 'Navy & Saffron Heritage',
    hiName: 'नेवी एवं केसरिया हेरिटेज',
    canvas: '#FDFBF7',
    primary: '#1E3A8A',
    accent: '#D97706',
  },
  {
    id: 'teal-editorial',
    name: 'Teal & Amber Editorial',
    hiName: 'टील एवं अंबर एडिटोरियल',
    canvas: '#F3FAF8',
    primary: '#0F766E',
    accent: '#B45309',
  },
  {
    id: 'custom',
    name: 'Custom Theme Colors',
    hiName: 'कस्टम थीम रंग चुनें',
    canvas: '#F6F8FC',
    primary: '#4338CA',
    accent: '#059669',
  },
];

const FONT_PAIRINGS: {
  id: FontPairingId;
  name: string;
  subtitle: string;
  displayFont: string;
  bodyFont: string;
}[] = [
  {
    id: 'outfit-jakarta',
    name: 'Outfit + Plus Jakarta Sans',
    subtitle: 'Modern Academic Pro (Recommended)',
    displayFont: '"Outfit", sans-serif',
    bodyFont: '"Plus Jakarta Sans", sans-serif',
  },
  {
    id: 'manrope-public',
    name: 'Manrope + Public Sans',
    subtitle: 'Crisp Government / Editorial UI',
    displayFont: '"Manrope", sans-serif',
    bodyFont: '"Public Sans", sans-serif',
  },
  {
    id: 'fraunces-serif',
    name: 'Fraunces + Source Serif 4',
    subtitle: 'Classic Publication Book Feel',
    displayFont: '"Fraunces", serif',
    bodyFont: '"Source Serif 4", serif',
  },
  {
    id: 'bricolage-manrope',
    name: 'Bricolage Grotesque + Manrope',
    subtitle: 'Bold Contemporary Coaching Studio',
    displayFont: '"Bricolage Grotesque", sans-serif',
    bodyFont: '"Manrope", sans-serif',
  },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({ open, onClose }) => {
  const { user, preferences, updatePreferences, logout } = useStudyStore();
  if (!open) return null;

  const lang = preferences.language;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={t(lang, 'settingsTitle')}
    >
      <div className="bg-surface text-ink border border-hairline rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-xl overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-hairline flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-lg font-bold text-ink">{t(lang, 'settingsTitle')}</h2>
            <p className="text-xs text-muted mt-0.5">
              {user?.email || 'Synced automatically to your cloud profile'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg border border-hairline flex items-center justify-center text-secondary hover:text-ink hover:bg-surface-muted transition-colors cursor-pointer"
            aria-label={t(lang, 'close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-6">
          {/* 1. Language & Compact Mobile Mode Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-hairline bg-surface-muted/40">
              <div className="flex items-center gap-2 text-xs font-semibold text-ink mb-3">
                <Globe className="w-4 h-4 text-brand" />
                <span>{t(lang, 'settingsLanguage')}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(['en', 'hi'] as const).map((code) => {
                  const active = preferences.language === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => void updatePreferences({ language: code })}
                      className={`min-h-[42px] px-3 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-brand text-white border-brand'
                          : 'bg-surface text-secondary border-hairline hover:text-ink'
                      }`}
                    >
                      {code === 'en' ? 'English' : 'हिन्दी (Hindi)'}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-4 rounded-xl border border-hairline bg-surface-muted/40">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                  <Smartphone className="w-4 h-4 text-accent" />
                  <span>{t(lang, 'settingsMobile')}</span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={preferences.mobileMode}
                  onClick={() =>
                    void updatePreferences({ mobileMode: !preferences.mobileMode })
                  }
                  className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                    preferences.mobileMode ? 'bg-accent' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform absolute top-0.5 ${
                      preferences.mobileMode ? 'translate-x-5.5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>
              <p className="text-[11px] text-muted leading-relaxed">
                {t(lang, 'settingsMobileDesc')}
              </p>
            </div>
          </div>

          {/* 2. Theme Presets + Custom Color Pickers */}
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-ink mb-3">
              <Palette className="w-4 h-4 text-brand" />
              <span>{t(lang, 'settingsTheme')}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {THEME_PRESETS.map((preset) => {
                const active = preferences.themeId === preset.id;
                const displayPrimary =
                  preset.id === 'custom' ? preferences.customPrimary : preset.primary;
                const displayAccent =
                  preset.id === 'custom' ? preferences.customAccent : preset.accent;

                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => void updatePreferences({ themeId: preset.id })}
                    className={`flex items-center justify-between p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'border-brand bg-brand-soft'
                        : 'border-hairline bg-surface hover:bg-surface-muted/50'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex -space-x-1 shrink-0">
                        <span
                          className="w-5 h-5 rounded-full border border-slate-300"
                          style={{ backgroundColor: preset.canvas }}
                        />
                        <span
                          className="w-5 h-5 rounded-full border border-white"
                          style={{ backgroundColor: displayPrimary }}
                        />
                        <span
                          className="w-5 h-5 rounded-full border border-white"
                          style={{ backgroundColor: displayAccent }}
                        />
                      </div>
                      <span className="text-xs font-semibold text-ink truncate">
                        {lang === 'hi' ? preset.hiName : preset.name}
                      </span>
                    </div>
                    {active && <Check className="w-4 h-4 text-brand shrink-0" />}
                  </button>
                );
              })}
            </div>

            {/* Custom Color Pickers */}
            <div className="mt-3 p-3.5 rounded-xl border border-hairline bg-surface-muted/40 flex flex-wrap items-center gap-5">
              <label className="flex items-center gap-2.5 text-xs font-medium text-secondary cursor-pointer">
                <span>{lang === 'hi' ? 'मुख्य रंग (Primary):' : 'Primary Color:'}</span>
                <input
                  type="color"
                  value={preferences.customPrimary}
                  onChange={(e) =>
                    void updatePreferences({
                      themeId: 'custom',
                      customPrimary: e.target.value,
                    })
                  }
                  className="w-8 h-8 rounded border border-hairline cursor-pointer bg-transparent"
                />
                <span className="font-mono text-[11px] text-muted uppercase">
                  {preferences.customPrimary}
                </span>
              </label>

              <label className="flex items-center gap-2.5 text-xs font-medium text-secondary cursor-pointer">
                <span>{lang === 'hi' ? 'सहायक रंग (Accent):' : 'Accent Color:'}</span>
                <input
                  type="color"
                  value={preferences.customAccent}
                  onChange={(e) =>
                    void updatePreferences({
                      themeId: 'custom',
                      customAccent: e.target.value,
                    })
                  }
                  className="w-8 h-8 rounded border border-hairline cursor-pointer bg-transparent"
                />
                <span className="font-mono text-[11px] text-muted uppercase">
                  {preferences.customAccent}
                </span>
              </label>
            </div>
          </div>

          {/* 3. Typography Pairing Selector */}
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-ink mb-3">
              <Type className="w-4 h-4 text-brand" />
              <span>{t(lang, 'settingsFont')}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {FONT_PAIRINGS.map((fp) => {
                const active = preferences.fontPairing === fp.id;
                return (
                  <button
                    key={fp.id}
                    type="button"
                    onClick={() => void updatePreferences({ fontPairing: fp.id })}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'border-brand bg-brand-soft'
                        : 'border-hairline bg-surface hover:bg-surface-muted/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-sm font-bold text-ink"
                        style={{ fontFamily: fp.displayFont }}
                      >
                        {fp.name}
                      </span>
                      {active && <Check className="w-4 h-4 text-brand shrink-0" />}
                    </div>
                    <p
                      className="text-[11px] text-muted mt-1"
                      style={{ fontFamily: fp.bodyFont }}
                    >
                      {fp.subtitle} · 123456
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Nearest Exam Goal & Daily Routine Targets */}
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-ink mb-3">
              <Target className="w-4 h-4 text-accent" />
              <span>{t(lang, 'settingsGoal')}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-muted mb-1">
                  {lang === 'hi' ? 'लक्ष्य परीक्षा चुनें' : 'Target Exam'}
                </label>
                <select
                  value={preferences.targetExamId}
                  onChange={(e) => {
                    const preset = TARGET_EXAM_PRESETS.find((p) => p.id === e.target.value);
                    void updatePreferences({
                      targetExamId: e.target.value,
                      targetExamDate: preset ? preset.date : preferences.targetExamDate,
                    });
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-hairline bg-surface text-xs text-ink"
                >
                  {TARGET_EXAM_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {lang === 'hi' ? p.hiName : p.name} ({p.date})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-muted mb-1">
                  {lang === 'hi' ? 'परीक्षा तिथि (कस्टम)' : 'Exam Date'}
                </label>
                <input
                  type="date"
                  value={preferences.targetExamDate}
                  onChange={(e) =>
                    void updatePreferences({ targetExamDate: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-hairline bg-surface text-xs text-ink"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-muted mb-1">
                  {lang === 'hi' ? 'दैनिक लक्ष्य (प्रश्न)' : 'Daily Questions Target'}
                </label>
                <input
                  type="number"
                  min={10}
                  max={300}
                  value={preferences.dailyGoalQuestions}
                  onChange={(e) =>
                    void updatePreferences({
                      dailyGoalQuestions: Math.max(10, Math.min(300, Number(e.target.value) || 60)),
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-hairline bg-surface text-xs text-ink tabular-nums"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-muted mb-1">
                  {lang === 'hi' ? 'दैनिक लक्ष्य (मिनट)' : 'Daily Study Minutes'}
                </label>
                <input
                  type="number"
                  min={30}
                  max={600}
                  value={preferences.dailyGoalMinutes}
                  onChange={(e) =>
                    void updatePreferences({
                      dailyGoalMinutes: Math.max(30, Math.min(600, Number(e.target.value) || 180)),
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-hairline bg-surface text-xs text-ink tabular-nums"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-hairline bg-surface-muted/40 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              onClose();
              void logout();
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            {t(lang, 'signOut')}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-brand text-white text-xs font-semibold hover:opacity-95 transition-opacity cursor-pointer"
          >
            {t(lang, 'close')}
          </button>
        </div>
      </div>
    </div>
  );
};
