import React from 'react';
import {
  FileDown,
  BarChart3,
  BookOpen,
  FileText,
  ClipboardCheck,
  Target,
} from 'lucide-react';

export type ActiveTab = 'tests' | 'weakness' | 'analytics' | 'chapters' | 'pdf';

interface TopBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onDownloadMasterPdf: () => void;
  isGeneratingPdf: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  onDownloadMasterPdf,
  isGeneratingPdf,
}) => {
  const navItems: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
    { id: 'tests', label: 'Mock Tests', icon: <ClipboardCheck className="w-4 h-4" /> },
    { id: 'weakness', label: 'Weaknesses & Plan', icon: <Target className="w-4 h-4" /> },
    { id: 'analytics', label: 'Weightage Graphs', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'chapters', label: 'Chapter Bank', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'pdf', label: 'PDF Studio', icon: <FileText className="w-4 h-4" /> },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#E2E8F0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('tests')}
          className="flex items-center gap-2.5 text-left group shrink-0"
        >
          <span className="w-8 h-8 rounded-lg bg-[#0F172A] text-white flex items-center justify-center font-display font-bold text-sm tracking-tight">
            R
          </span>
          <span className="font-display font-bold text-sm sm:text-base text-[#0F172A] tracking-tight">
            RRB 2025–26 Archive
          </span>
        </button>

        {/* Zone 2: Primary Navigation (5 items) */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-1"
        >
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                    : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC]'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <button
          type="button"
          disabled={isGeneratingPdf}
          onClick={onDownloadMasterPdf}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B] disabled:opacity-60 transition-colors shrink-0"
        >
          <FileDown className="w-4 h-4" />
          <span className="hidden sm:inline">
            {isGeneratingPdf ? 'Building PDF...' : 'Master PDF'}
          </span>
          <span className="sm:hidden">PDF</span>
        </button>
      </div>

      {/* Mobile Nav Strip */}
      <div className="lg:hidden border-t border-[#F1F5F9] overflow-x-auto">
        <div className="max-w-7xl mx-auto px-4 py-2 flex items-center gap-1.5">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                    : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC]'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
