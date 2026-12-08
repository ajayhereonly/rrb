import { Download } from 'lucide-react';

export type ActiveTab =
  | 'mock-tests'
  | 'weakness-plan'
  | 'analytics'
  | 'chapters'
  | 'pdf-studio';

interface TopBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onDownloadMasterPdf: () => void;
  isGeneratingPdf: boolean;
}

const NAV_ITEMS: { id: ActiveTab; label: string }[] = [
  { id: 'mock-tests', label: 'Mock Tests' },
  { id: 'weakness-plan', label: 'Weakness Plan' },
  { id: 'analytics', label: 'Weightage' },
  { id: 'chapters', label: 'Chapters' },
  { id: 'pdf-studio', label: 'PDF Studio' },
];

export function TopBar({
  activeTab,
  onSelectTab,
  onDownloadMasterPdf,
  isGeneratingPdf,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#E2E8F0]">
      <div className="max-w-[1360px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('mock-tests')}
          className="font-display text-lg font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] rounded cursor-pointer"
        >
          RRB Math Archive
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] cursor-pointer ${
                  isActive
                    ? 'text-[#1D4ED8] font-semibold'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#1D4ED8]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary CTA action */}
        <div className="shrink-0">
          <button
            type="button"
            disabled={isGeneratingPdf}
            onClick={onDownloadMasterPdf}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>{isGeneratingPdf ? 'Compiling PDF...' : 'Download Master PDF'}</span>
          </button>
        </div>
      </div>

      {/* Compact mobile navigation row */}
      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center gap-1 px-4 py-2 border-t border-[#E2E8F0] overflow-x-auto bg-[#F8FAFC]"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                isActive
                  ? 'bg-white text-[#1D4ED8] font-semibold border border-[#E2E8F0]'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
