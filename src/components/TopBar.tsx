import React from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarClock,
  ClipboardCheck,
  FileText,
  GraduationCap,
  Newspaper,
  Settings,
  Target,
} from 'lucide-react';
import { useStudyStore } from '../context/StudyStoreContext';
import { t } from '../utils/i18n';

export type ActiveTab =
  | 'tests'
  | 'timetable'
  | 'current-affairs'
  | 'weakness'
  | 'analytics'
  | 'chapters'
  | 'pdf';

interface TopBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenSettings: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  onOpenSettings,
}) => {
  const { preferences } = useStudyStore();
  const lang = preferences.language;
  const mobileMode = preferences.mobileMode;

  const navItems: { id: ActiveTab; label: string; shortLabel: string; icon: React.ReactNode }[] = [
    {
      id: 'tests',
      label: t(lang, 'navTests'),
      shortLabel: lang === 'hi' ? 'टेस्ट' : 'Tests',
      icon: <ClipboardCheck className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'timetable',
      label: t(lang, 'navTimetable'),
      shortLabel: lang === 'hi' ? 'रूटीन' : 'Routine',
      icon: <CalendarClock className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'current-affairs',
      label: t(lang, 'navCurrentAffairs'),
      shortLabel: lang === 'hi' ? 'करंट' : 'CA 2026',
      icon: <Newspaper className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'weakness',
      label: t(lang, 'navWeakness'),
      shortLabel: lang === 'hi' ? 'योजना' : 'Plan',
      icon: <Target className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'chapters',
      label: t(lang, 'navBank'),
      shortLabel: lang === 'hi' ? 'बैंक' : 'Bank',
      icon: <BookOpen className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'analytics',
      label: lang === 'hi' ? 'वेटेज ग्राफ़' : 'Weightage Graphs',
      shortLabel: lang === 'hi' ? 'ग्राफ़' : 'Graphs',
      icon: <BarChart3 className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'pdf',
      label: t(lang, 'navPdf'),
      shortLabel: 'PDF',
      icon: <FileText className="w-4 h-4 shrink-0" />,
    },
  ];

  const mobileBottomItems: { id: ActiveTab | 'settings'; label: string; icon: React.ReactNode }[] = [
    {
      id: 'tests',
      label: lang === 'hi' ? 'टेस्ट' : 'Tests',
      icon: <ClipboardCheck className="w-4 h-4" />,
    },
    {
      id: 'timetable',
      label: lang === 'hi' ? 'रूटीन' : 'Routine',
      icon: <CalendarClock className="w-4 h-4" />,
    },
    {
      id: 'current-affairs',
      label: lang === 'hi' ? 'करंट' : 'CA 2026',
      icon: <Newspaper className="w-4 h-4" />,
    },
    {
      id: 'chapters',
      label: lang === 'hi' ? 'अध्याय' : 'Bank',
      icon: <BookOpen className="w-4 h-4" />,
    },
    {
      id: 'settings',
      label: lang === 'hi' ? 'सेटिंग्स' : 'Settings',
      icon: <Settings className="w-4 h-4" />,
    },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur border-b border-hairline">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('tests')}
            className="flex items-center gap-2.5 text-left shrink-0 cursor-pointer"
          >
            <span className="w-9 h-9 rounded-xl bg-brand text-white flex items-center justify-center shadow-xs">
              <GraduationCap className="w-5 h-5" />
            </span>
            <span className="font-display font-bold text-sm sm:text-base text-ink tracking-tight">
              {t(lang, 'brandName')}
            </span>
          </button>

          {/* Zone 2: Primary Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden xl:flex items-center gap-0.5"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-brand-soft text-brand'
                      : 'text-secondary hover:text-ink hover:bg-surface-muted/70'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Header Action — Settings Studio */}
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[38px] rounded-xl bg-brand text-white text-xs font-semibold hover:opacity-95 transition-opacity shrink-0 cursor-pointer"
          >
            <Settings className="w-4 h-4" />
            <span>{t(lang, 'navSettings')}</span>
          </button>
        </div>

        {/* Tablet / Mobile Horizontal Scroll Strip */}
        <div className="xl:hidden border-t border-hairline overflow-x-auto bg-surface/90">
          <div className="max-w-7xl mx-auto px-3 py-1.5 flex items-center gap-1">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-brand-soft text-brand'
                      : 'text-secondary hover:text-ink hover:bg-surface-muted/70'
                  }`}
                >
                  {item.icon}
                  <span>{mobileMode ? item.shortLabel : item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Thumb-Zone Mobile Bottom Nav Bar when Compact Mobile Mode is enabled */}
      {mobileMode && (
        <nav
          aria-label="Mobile thumb navigation"
          className="fixed bottom-0 inset-x-0 z-40 h-16 bg-surface/95 backdrop-blur border-t border-hairline grid grid-cols-5 items-center px-1 shadow-lg"
        >
          {mobileBottomItems.map((item) => {
            const active = item.id !== 'settings' && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'settings') {
                    onOpenSettings();
                  } else {
                    onSelectTab(item.id);
                  }
                }}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-lg transition-colors cursor-pointer ${
                  active ? 'text-brand font-bold' : 'text-secondary hover:text-ink'
                }`}
              >
                {item.icon}
                <span className="text-[10px] leading-none">{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}
    </>
  );
};
