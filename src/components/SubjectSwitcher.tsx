import React from 'react';
import {
  ExamTrack,
  SubjectId,
  SubjectScope,
  TestSubjectScope,
} from '../types/exam';
import {
  getQuestionsBySubject,
  getQuestionsByTrack,
  getSubjectsByTrack,
} from '../data';
import { useStudyStore } from '../context/StudyStoreContext';
import {
  BookOpen,
  Brain,
  Calculator,
  Compass,
  FlaskConical,
  Globe,
  Languages,
  Layers,
} from 'lucide-react';

interface BaseProps {
  examTrack?: ExamTrack;
  showCounts?: boolean;
  className?: string;
}

interface ThreeVariantProps extends BaseProps {
  variant: 'three';
  value: SubjectId;
  onChange: (value: SubjectId) => void;
}

interface TestsVariantProps extends BaseProps {
  variant: 'tests';
  value: TestSubjectScope;
  onChange: (value: TestSubjectScope) => void;
}

interface AnalyticsVariantProps extends BaseProps {
  variant: 'analytics';
  value: SubjectScope;
  onChange: (value: SubjectScope) => void;
}

type SubjectSwitcherProps = ThreeVariantProps | TestsVariantProps | AnalyticsVariantProps;

interface TabOption {
  id: string;
  label: string;
  shortLabel: string;
  countText: string;
  icon: React.ReactNode;
}

function getSubjectIcon(id: SubjectId): React.ReactNode {
  switch (id) {
    case 'math':
      return <Calculator className="w-3.5 h-3.5 shrink-0" />;
    case 'reasoning':
      return <Brain className="w-3.5 h-3.5 shrink-0" />;
    case 'gs':
      return <Globe className="w-3.5 h-3.5 shrink-0" />;
    case 'raj-gk':
      return <Compass className="w-3.5 h-3.5 shrink-0" />;
    case 'raj-cdp':
      return <BookOpen className="w-3.5 h-3.5 shrink-0" />;
    case 'raj-math-sci':
      return <FlaskConical className="w-3.5 h-3.5 shrink-0" />;
    case 'raj-cet-lang':
      return <Languages className="w-3.5 h-3.5 shrink-0" />;
    default:
      return <Layers className="w-3.5 h-3.5 shrink-0" />;
  }
}

export const SubjectSwitcher: React.FC<SubjectSwitcherProps> = ({
  variant,
  value,
  onChange,
  examTrack = 'rrb',
  showCounts = true,
  className = '',
}) => {
  const { preferences } = useStudyStore();
  const lang = preferences.language;
  const subjects = getSubjectsByTrack(examTrack);
  const trackQuestions = getQuestionsByTrack(examTrack);

  const subjectOptions: TabOption[] = subjects.map((subj) => {
    const qCount = getQuestionsBySubject(subj.id, examTrack).length;
    return {
      id: subj.id,
      label: lang === 'hi' && subj.hiName ? subj.hiName : subj.name,
      shortLabel: lang === 'hi' && subj.hiName ? subj.hiName.split(' ')[0] : subj.shortName,
      countText: `${qCount} Qs`,
      icon: getSubjectIcon(subj.id),
    };
  });

  const combinedOpt: TabOption = {
    id: 'combined',
    label:
      examTrack === 'rajasthan'
        ? lang === 'hi'
          ? 'संयुक्त REET / 2nd ग्रेड / CET मॉक'
          : 'Combined Full Rajasthan Mock'
        : lang === 'hi'
          ? 'संयुक्त 3-विषय RRB CBT'
          : 'Combined 3-Subject CBT',
    shortLabel: examTrack === 'rajasthan' ? 'Full Raj.' : '3-Subj CBT',
    countText: lang === 'hi' ? 'फुल मॉक' : 'Full Mock',
    icon: <Layers className="w-3.5 h-3.5 shrink-0" />,
  };

  const allOpt: TabOption = {
    id: 'all',
    label:
      examTrack === 'rajasthan'
        ? lang === 'hi'
          ? 'सभी 4 राजस्थान विषय'
          : 'All 4 Rajasthan Subjects'
        : lang === 'hi'
          ? 'सभी 3 RRB विषय'
          : 'All 3 Subjects',
    shortLabel: lang === 'hi' ? 'सभी' : 'All',
    countText: `${trackQuestions.length} Qs`,
    icon: <Layers className="w-3.5 h-3.5 shrink-0" />,
  };

  const options: TabOption[] =
    variant === 'three'
      ? subjectOptions
      : variant === 'tests'
        ? [...subjectOptions, combinedOpt]
        : [allOpt, ...subjectOptions];

  return (
    <div
      role="tablist"
      aria-label="Subject switcher"
      className={`inline-flex flex-wrap items-center gap-1 rounded-xl bg-surface-muted/80 p-1 border border-hairline ${className}`}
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
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${
              isActive
                ? 'bg-surface text-brand shadow-xs'
                : 'text-secondary hover:text-ink hover:bg-surface/60'
            }`}
          >
            {opt.icon}
            <span className="hidden sm:inline">{opt.label}</span>
            <span className="sm:hidden">{opt.shortLabel}</span>
            {showCounts && (
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  isActive ? 'text-brand opacity-85' : 'text-muted'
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
