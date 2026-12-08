import React from 'react';
import { SubjectId, SubjectScope, TestSubjectScope } from '../types/exam';
import {
  MATH_QUESTIONS,
  REASONING_QUESTIONS,
  GS_QUESTIONS,
  ALL_QUESTIONS,
} from '../data';
import { Calculator, Brain, Globe, Layers } from 'lucide-react';

interface ThreeVariantProps {
  variant: 'three';
  value: SubjectId;
  onChange: (value: SubjectId) => void;
  showCounts?: boolean;
  className?: string;
}

interface TestsVariantProps {
  variant: 'tests';
  value: TestSubjectScope;
  onChange: (value: TestSubjectScope) => void;
  showCounts?: boolean;
  className?: string;
}

interface AnalyticsVariantProps {
  variant: 'analytics';
  value: SubjectScope;
  onChange: (value: SubjectScope) => void;
  showCounts?: boolean;
  className?: string;
}

type SubjectSwitcherProps = ThreeVariantProps | TestsVariantProps | AnalyticsVariantProps;

interface TabOption {
  id: string;
  label: string;
  shortLabel: string;
  countText: string;
  icon: React.ReactNode;
  activeTextClass: string;
}

export const SubjectSwitcher: React.FC<SubjectSwitcherProps> = ({
  variant,
  value,
  onChange,
  showCounts = true,
  className = '',
}) => {
  const mathOpt: TabOption = {
    id: 'math',
    label: 'Mathematics',
    shortLabel: 'Math',
    countText: `${MATH_QUESTIONS.length} Qs`,
    icon: <Calculator className="w-3.5 h-3.5 shrink-0" />,
    activeTextClass: 'text-[#1D4ED8]',
  };

  const reasOpt: TabOption = {
    id: 'reasoning',
    label: 'Reasoning',
    shortLabel: 'Reasoning',
    countText: `${REASONING_QUESTIONS.length} Qs`,
    icon: <Brain className="w-3.5 h-3.5 shrink-0" />,
    activeTextClass: 'text-[#7C3AED]',
  };

  const gsOpt: TabOption = {
    id: 'gs',
    label: 'General Studies',
    shortLabel: 'GS',
    countText: `${GS_QUESTIONS.length} Qs`,
    icon: <Globe className="w-3.5 h-3.5 shrink-0" />,
    activeTextClass: 'text-[#0F766E]',
  };

  const combinedOpt: TabOption = {
    id: 'combined',
    label: 'Combined 3-Subject CBT',
    shortLabel: '3-Subject CBT',
    countText: 'Full Mock',
    icon: <Layers className="w-3.5 h-3.5 shrink-0" />,
    activeTextClass: 'text-[#0F172A]',
  };

  const allOpt: TabOption = {
    id: 'all',
    label: 'All 3 Subjects',
    shortLabel: 'All 3',
    countText: `${ALL_QUESTIONS.length} Qs`,
    icon: <Layers className="w-3.5 h-3.5 shrink-0" />,
    activeTextClass: 'text-[#0F172A]',
  };

  const options: TabOption[] =
    variant === 'three'
      ? [mathOpt, reasOpt, gsOpt]
      : variant === 'tests'
        ? [mathOpt, reasOpt, gsOpt, combinedOpt]
        : [allOpt, mathOpt, reasOpt, gsOpt];

  return (
    <div
      role="tablist"
      aria-label="Subject switcher"
      className={`inline-flex flex-wrap items-center gap-1 rounded-xl bg-[#F1F5F9] p-1 border border-[#E2E8F0] ${className}`}
    >
      {options.map((opt) => {
        const isActive = value === opt.id;
        return (
          <button
            key={opt.id}
            role="tab"
            aria-selected={isActive}
            type="button"
            onClick={() => (onChange as (val: string) => void)(opt.id)}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
              isActive
                ? `bg-white shadow-xs ${opt.activeTextClass}`
                : 'text-[#475569] hover:text-[#0F172A] hover:bg-white/50'
            }`}
          >
            {opt.icon}
            <span className="hidden sm:inline">{opt.label}</span>
            <span className="sm:hidden">{opt.shortLabel}</span>
            {showCounts && (
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  isActive ? 'opacity-80' : 'text-[#64748B]'
                }`}
              >
                {opt.countText}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
