import { ALL_CHAPTERS, getChaptersBySubject } from '../data';
import {
  DifficultyLevel,
  ExamTrack,
  MathQuestion,
  SubjectId,
  TestDifficultyTier,
  TestLaunchConfig,
  TestMode,
  TestSubjectScope,
} from '../types/exam';

export interface CuratedTestTemplate {
  id: string;
  examTrack?: ExamTrack;
  subjectScope: TestSubjectScope;
  tier: 'Easy' | 'Medium' | 'Hard';
  title: string;
  subtitle: string;
  badgeTag: string;
  chapterScope: string;
  chapterIds: string[];
  questionCount: number;
  examTimeSec: number;
  offsetSeed: number;
  sectionCounts?: Partial<Record<SubjectId, number>>;
}

export function tierToSourceDifficulty(tier: 'Easy' | 'Medium' | 'Hard'): DifficultyLevel {
  if (tier === 'Easy') return 'Easy';
  if (tier === 'Medium') return 'Moderate';
  return 'Challenging';
}

export function sourceDifficultyToTier(d: DifficultyLevel): 'Easy' | 'Medium' | 'Hard' {
  if (d === 'Easy') return 'Easy';
  if (d === 'Moderate') return 'Medium';
  return 'Hard';
}

export const CURATED_TESTS: CuratedTestTemplate[] = [
  // =========================================================================
  // MATHEMATICS CURATED MOCKS (9 Tests: 3 Easy, 3 Medium, 3 Hard)
  // =========================================================================
  {
    id: 'math-easy-full-1',
    subjectScope: 'math',
    tier: 'Easy',
    title: 'Math Easy Mock 01 — Full Syllabus Foundation',
    subtitle: '20 core CBT-1 questions across all 16 Math chapters to lock in 90%+ accuracy and speed.',
    badgeTag: '20 Qs · 16 Min',
    chapterScope: 'All 16 Math Chapters',
    chapterIds: [],
    questionCount: 20,
    examTimeSec: 16 * 60,
    offsetSeed: 0,
  },
  {
    id: 'math-easy-arith-2',
    subjectScope: 'math',
    tier: 'Easy',
    title: 'Math Easy Mock 02 — Arithmetic Core Sprint',
    subtitle: 'High-frequency Number System, Simplification, Percentage, Profit-Loss, and Ratio fundamentals.',
    badgeTag: '20 Qs · 16 Min',
    chapterScope: 'Arithmetic Core (7 Chapters)',
    chapterIds: [
      'number-system',
      'simplification',
      'lcm-hcf',
      'percentage',
      'profit-loss',
      'si-ci',
      'ratio-proportion',
    ],
    questionCount: 20,
    examTimeSec: 16 * 60,
    offsetSeed: 1,
  },
  {
    id: 'math-easy-adv-3',
    subjectScope: 'math',
    tier: 'Easy',
    title: 'Math Easy Mock 03 — Time, Motion & Advance Basics',
    subtitle: 'Direct formula questions from Time & Work, Speed-Distance, Algebra, Geometry, Mensuration & Trig.',
    badgeTag: '20 Qs · 16 Min',
    chapterScope: 'Motion & Advanced (7 Chapters)',
    chapterIds: [
      'time-work',
      'time-speed-distance',
      'algebra',
      'geometry',
      'mensuration',
      'trigonometry',
      'statistics-di',
    ],
    questionCount: 20,
    examTimeSec: 16 * 60,
    offsetSeed: 2,
  },
  {
    id: 'math-med-full-1',
    subjectScope: 'math',
    tier: 'Medium',
    title: 'Math Medium Mock 01 — RRB NTPC & ALP CBT-1 Standard',
    subtitle: 'Balanced 20-question exam simulation matching exact 2025–2026 shift calculation load.',
    badgeTag: '20 Qs · 20 Min',
    chapterScope: 'All 16 Math Chapters',
    chapterIds: [],
    questionCount: 20,
    examTimeSec: 20 * 60,
    offsetSeed: 0,
  },
  {
    id: 'math-med-commercial-2',
    subjectScope: 'math',
    tier: 'Medium',
    title: 'Math Medium Mock 02 — Commercial Math & Work/Speed',
    subtitle: 'Multi-step Percentage, CI/SI, Discount, Mixture, Time & Work, and Train/Boat questions.',
    badgeTag: '20 Qs · 20 Min',
    chapterScope: 'Commercial & Motion (8 Chapters)',
    chapterIds: [
      'percentage',
      'profit-loss',
      'si-ci',
      'ratio-proportion',
      'mixture-alligation',
      'average-ages',
      'time-work',
      'time-speed-distance',
    ],
    questionCount: 20,
    examTimeSec: 20 * 60,
    offsetSeed: 1,
  },
  {
    id: 'math-med-advance-3',
    subjectScope: 'math',
    tier: 'Medium',
    title: 'Math Medium Mock 03 — Advance Math & Statistics Drill',
    subtitle: 'Focused CBT-1 & Technician drill on Algebra, Geometry, Mensuration, Trigonometry, and DI.',
    badgeTag: '18 Qs · 18 Min',
    chapterScope: 'Numbers & Advanced (8 Chapters)',
    chapterIds: [
      'number-system',
      'simplification',
      'lcm-hcf',
      'algebra',
      'geometry',
      'mensuration',
      'trigonometry',
      'statistics-di',
    ],
    questionCount: 18,
    examTimeSec: 18 * 60,
    offsetSeed: 2,
  },
  {
    id: 'math-hard-full-1',
    subjectScope: 'math',
    tier: 'Hard',
    title: 'Math Hard Mock 01 — CBT-2 & JE Rank-Decider Set A',
    subtitle: 'Challenging multi-concept problems across all 16 chapters designed to separate top-1% scorers.',
    badgeTag: '20 Qs · 24 Min',
    chapterScope: 'All 16 Math Chapters',
    chapterIds: [],
    questionCount: 20,
    examTimeSec: 24 * 60,
    offsetSeed: 0,
  },
  {
    id: 'math-hard-full-2',
    subjectScope: 'math',
    tier: 'Hard',
    title: 'Math Hard Mock 02 — CBT-2 & ALP High-Difficulty Set B',
    subtitle: 'Fresh set of 20 non-overlapping challenging questions including Installments, Frustum, and Sec-Tan.',
    badgeTag: '20 Qs · 24 Min',
    chapterScope: 'All 16 Math Chapters',
    chapterIds: [],
    questionCount: 20,
    examTimeSec: 24 * 60,
    offsetSeed: 1,
  },
  {
    id: 'math-hard-full-3',
    subjectScope: 'math',
    tier: 'Hard',
    title: 'Math Hard Mock 03 — Grandmaster Precision Challenge',
    subtitle: 'Remaining high-difficulty trap questions: False Weights, Alternate Pipes, Remainder & Tangents.',
    badgeTag: '20 Qs · 24 Min',
    chapterScope: 'All 16 Math Chapters',
    chapterIds: [],
    questionCount: 20,
    examTimeSec: 24 * 60,
    offsetSeed: 2,
  },

  // =========================================================================
  // REASONING CURATED MOCKS (9 Tests: 3 Easy, 3 Medium, 3 Hard)
  // =========================================================================
  {
    id: 'reas-easy-full-1',
    subjectScope: 'reasoning',
    tier: 'Easy',
    title: 'Reasoning Easy Mock 01 — Full Syllabus Speed Builder',
    subtitle: '20 foundational CBT-1 Reasoning questions across all 14 chapters to lock in 95%+ accuracy.',
    badgeTag: '20 Qs · 15 Min',
    chapterScope: 'All 14 Reasoning Chapters',
    chapterIds: [],
    questionCount: 20,
    examTimeSec: 15 * 60,
    offsetSeed: 0,
  },
  {
    id: 'reas-easy-verbal-2',
    subjectScope: 'reasoning',
    tier: 'Easy',
    title: 'Reasoning Easy Mock 02 — Series, Coding & Analogy Sprint',
    subtitle: 'Rapid pattern recognition across Number/Letter Series, Coding-Decoding, Analogy, and Alphabet tests.',
    badgeTag: '18 Qs · 14 Min',
    chapterScope: 'Verbal & Pattern Logic (5 Chapters)',
    chapterIds: [
      'reas-series',
      'reas-coding',
      'reas-analogy',
      'reas-syllogism',
      'reas-blood-relations',
    ],
    questionCount: 18,
    examTimeSec: 14 * 60,
    offsetSeed: 1,
  },
  {
    id: 'reas-easy-spatial-3',
    subjectScope: 'reasoning',
    tier: 'Easy',
    title: 'Reasoning Easy Mock 03 — Direction, Order, Dice & BODMAS',
    subtitle: 'Scoring visual & rule-based drills covering Direction Sense, Ranking, Math Operations, Clock & Dice.',
    badgeTag: '18 Qs · 14 Min',
    chapterScope: 'Spatial & Math Logic (7 Chapters)',
    chapterIds: [
      'reas-direction',
      'reas-seating',
      'reas-order-ranking',
      'reas-math-ops',
      'reas-clock-calendar',
      'reas-dice-nonverbal',
      'reas-missing-numbers',
    ],
    questionCount: 18,
    examTimeSec: 14 * 60,
    offsetSeed: 2,
  },
  {
    id: 'reas-med-full-1',
    subjectScope: 'reasoning',
    tier: 'Medium',
    title: 'Reasoning Medium Mock 01 — RRB NTPC & Group D CBT Standard',
    subtitle: 'Authentic 2025–2026 TCS Reasoning mix with Set-Triplet Analogies, Syllogism & Seating puzzles.',
    badgeTag: '20 Qs · 18 Min',
    chapterScope: 'All 14 Reasoning Chapters',
    chapterIds: [],
    questionCount: 20,
    examTimeSec: 18 * 60,
    offsetSeed: 0,
  },
  {
    id: 'reas-med-deductive-2',
    subjectScope: 'reasoning',
    tier: 'Medium',
    title: 'Reasoning Medium Mock 02 — Syllogism, Critical Logic & Relations',
    subtitle: 'Focused analytical drill on Syllogisms, Assumptions, Conclusions, Blood Relations & Data Sufficiency.',
    badgeTag: '18 Qs · 17 Min',
    chapterScope: 'Analytical & Deductive (5 Chapters)',
    chapterIds: [
      'reas-syllogism',
      'reas-blood-relations',
      'reas-critical-reasoning',
      'reas-data-sufficiency',
      'reas-coding',
    ],
    questionCount: 18,
    examTimeSec: 17 * 60,
    offsetSeed: 1,
  },
  {
    id: 'reas-med-puzzles-3',
    subjectScope: 'reasoning',
    tier: 'Medium',
    title: 'Reasoning Medium Mock 03 — Seating, Matrices & Calendar Drill',
    subtitle: 'Mid-tier time-management test on Circular/Linear Seating, Missing Grid Numbers, Clocks & Open Dice.',
    badgeTag: '18 Qs · 18 Min',
    chapterScope: 'Arrangement & Spatial (7 Chapters)',
    chapterIds: [
      'reas-seating',
      'reas-direction',
      'reas-order-ranking',
      'reas-math-ops',
      'reas-missing-numbers',
      'reas-clock-calendar',
      'reas-dice-nonverbal',
    ],
    questionCount: 18,
    examTimeSec: 18 * 60,
    offsetSeed: 2,
  },
  {
    id: 'reas-hard-full-1',
    subjectScope: 'reasoning',
    tier: 'Hard',
    title: 'Reasoning Hard Mock 01 — CBT-2 Rank-Decider Set A',
    subtitle: 'High-difficulty "Only a Few" Syllogisms, Coded Blood Relations, 8-Person Seating & Calendar Proofs.',
    badgeTag: '20 Qs · 22 Min',
    chapterScope: 'All 14 Reasoning Chapters',
    chapterIds: [],
    questionCount: 20,
    examTimeSec: 22 * 60,
    offsetSeed: 0,
  },
  {
    id: 'reas-hard-full-2',
    subjectScope: 'reasoning',
    tier: 'Hard',
    title: 'Reasoning Hard Mock 02 — TCS Shift-Trap Challenge Set B',
    subtitle: 'Non-overlapping hard set featuring 3x3 Number Matrices, Dual-End Input-Output & Painted Cubes.',
    badgeTag: '20 Qs · 22 Min',
    chapterScope: 'All 14 Reasoning Chapters',
    chapterIds: [],
    questionCount: 20,
    examTimeSec: 22 * 60,
    offsetSeed: 1,
  },
  {
    id: 'reas-hard-logic-3',
    subjectScope: 'reasoning',
    tier: 'Hard',
    title: 'Reasoning Hard Mock 03 — Analytical & Seating Grandmaster',
    subtitle: 'Intensive drill on the slowest CBT-2 Reasoning topics: Critical Logic, Seating, Data Sufficiency & Clocks.',
    badgeTag: '18 Qs · 20 Min',
    chapterScope: 'High-Trap Chapters (6 Chapters)',
    chapterIds: [
      'reas-syllogism',
      'reas-seating',
      'reas-critical-reasoning',
      'reas-data-sufficiency',
      'reas-clock-calendar',
      'reas-dice-nonverbal',
    ],
    questionCount: 18,
    examTimeSec: 20 * 60,
    offsetSeed: 2,
  },

  // =========================================================================
  // GENERAL STUDIES CURATED MOCKS (9 Tests: 3 Easy, 3 Medium, 3 Hard)
  // =========================================================================
  {
    id: 'gs-easy-full-1',
    subjectScope: 'gs',
    tier: 'Easy',
    title: 'GS Easy Mock 01 — Full Science & GA Foundation',
    subtitle: '20 high-repeat NCERT Science, Polity, History, Railways & 2025 Current Affairs fundamentals.',
    badgeTag: '20 Qs · 12 Min',
    chapterScope: 'All 12 GS Chapters',
    chapterIds: [],
    questionCount: 20,
    examTimeSec: 12 * 60,
    offsetSeed: 0,
  },
  {
    id: 'gs-easy-science-2',
    subjectScope: 'gs',
    tier: 'Easy',
    title: 'GS Easy Mock 02 — NCERT General Science Sprint',
    subtitle: 'Core Physics, Chemistry & Biology essentials modeled on RRB Group D, ALP & Technician CBT-1.',
    badgeTag: '15 Qs · 10 Min',
    chapterScope: 'General Science (3 Chapters)',
    chapterIds: ['gs-physics', 'gs-chemistry', 'gs-biology'],
    questionCount: 15,
    examTimeSec: 10 * 60,
    offsetSeed: 1,
  },
  {
    id: 'gs-easy-ga-3',
    subjectScope: 'gs',
    tier: 'Easy',
    title: 'GS Easy Mock 03 — Polity, History, Railways & 2025 CA',
    subtitle: 'Rapid-fire General Awareness revision covering Articles, Freedom Struggle, Zones & ISRO 2025.',
    badgeTag: '20 Qs · 12 Min',
    chapterScope: 'GA, Railways & CA (9 Chapters)',
    chapterIds: [
      'gs-polity',
      'gs-modern-history',
      'gs-ancient-medieval',
      'gs-geography',
      'gs-economy',
      'gs-static-culture',
      'gs-railways',
      'gs-env-computers',
      'gs-current-affairs',
    ],
    questionCount: 20,
    examTimeSec: 12 * 60,
    offsetSeed: 2,
  },
  {
    id: 'gs-med-full-1',
    subjectScope: 'gs',
    tier: 'Medium',
    title: 'GS Medium Mock 01 — RRB NTPC & JE CBT-1 Standard',
    subtitle: '20 shift-level questions mixing Physics numericals, Amendments, Economy, UNESCO & 2025–26 CA.',
    badgeTag: '20 Qs · 14 Min',
    chapterScope: 'All 12 GS Chapters',
    chapterIds: [],
    questionCount: 20,
    examTimeSec: 14 * 60,
    offsetSeed: 0,
  },
  {
    id: 'gs-med-science-2',
    subjectScope: 'gs',
    tier: 'Medium',
    title: 'GS Medium Mock 02 — Applied Physics Numericals & Science',
    subtitle: 'Targeted drill on Ohm law circuits, motion equations, Chlor-Alkali, hormones & enzymes.',
    badgeTag: '16 Qs · 13 Min',
    chapterScope: 'NCERT Science (3 Chapters)',
    chapterIds: ['gs-physics', 'gs-chemistry', 'gs-biology'],
    questionCount: 16,
    examTimeSec: 13 * 60,
    offsetSeed: 1,
  },
  {
    id: 'gs-med-ga-3',
    subjectScope: 'gs',
    tier: 'Medium',
    title: 'GS Medium Mock 03 — Polity, Economy, Geography & CA',
    subtitle: 'High-yield GA drill on Money Bills, Panch Prayag, RBI Repo/CRR, Budget 2025–26 & Railways.',
    badgeTag: '20 Qs · 14 Min',
    chapterScope: 'GA & Current Affairs (9 Chapters)',
    chapterIds: [
      'gs-polity',
      'gs-modern-history',
      'gs-ancient-medieval',
      'gs-geography',
      'gs-economy',
      'gs-static-culture',
      'gs-railways',
      'gs-env-computers',
      'gs-current-affairs',
    ],
    questionCount: 20,
    examTimeSec: 14 * 60,
    offsetSeed: 2,
  },
  {
    id: 'gs-hard-full-1',
    subjectScope: 'gs',
    tier: 'Hard',
    title: 'GS Hard Mock 01 — CBT-2 & JE Technical Rank-Decider A',
    subtitle: 'Challenging Optics/Resistivity numericals, 106th Amendment, Chronology, OSI Model & Budget 2025–26.',
    badgeTag: '20 Qs · 16 Min',
    chapterScope: 'All 12 GS Chapters',
    chapterIds: [],
    questionCount: 20,
    examTimeSec: 16 * 60,
    offsetSeed: 0,
  },
  {
    id: 'gs-hard-full-2',
    subjectScope: 'gs',
    tier: 'Hard',
    title: 'GS Hard Mock 02 — Deep NCERT & Static Trap Set B',
    subtitle: 'Fresh 20-question hard set testing Thermite redox, Mendelian ratios, Sixth Schedule, Chenab Bridge & SMRs.',
    badgeTag: '20 Qs · 16 Min',
    chapterScope: 'All 12 GS Chapters',
    chapterIds: [],
    questionCount: 20,
    examTimeSec: 16 * 60,
    offsetSeed: 1,
  },
  {
    id: 'gs-hard-science-3',
    subjectScope: 'gs',
    tier: 'Hard',
    title: 'GS Hard Mock 03 — Numericals, Computers & Current Affairs',
    subtitle: 'High-scoring CBT-2 technical mix: Mirror/Lens, kWh bills, Binary conversion, ISRO & Defence exercises.',
    badgeTag: '18 Qs · 15 Min',
    chapterScope: 'Science, Tech & CA (5 Chapters)',
    chapterIds: [
      'gs-physics',
      'gs-chemistry',
      'gs-biology',
      'gs-env-computers',
      'gs-current-affairs',
    ],
    questionCount: 18,
    examTimeSec: 15 * 60,
    offsetSeed: 2,
  },

  // =========================================================================
  // COMBINED 3-SUBJECT FULL RRB CBT MOCKS (Math + Reasoning + GS)
  // =========================================================================
  {
    id: 'combined-easy-cbt1',
    subjectScope: 'combined',
    tier: 'Easy',
    title: 'Combined CBT 01 — Full 3-Subject Foundation Mock',
    subtitle: '45-question full Railway CBT warm-up: 15 Math + 15 Reasoning + 15 General Studies at Easy level.',
    badgeTag: '45 Qs · 36 Min',
    chapterScope: '15 Math + 15 Reasoning + 15 GS',
    chapterIds: [],
    questionCount: 45,
    examTimeSec: 36 * 60,
    offsetSeed: 0,
    sectionCounts: { math: 15, reasoning: 15, gs: 15 },
  },
  {
    id: 'combined-med-ntpc',
    subjectScope: 'combined',
    tier: 'Medium',
    title: 'Combined CBT 02 — RRB NTPC CBT-1 Full 3-Subject Mock',
    subtitle: 'Exact RRB NTPC CBT-1 pattern simulation: 15 Math + 15 Reasoning + 20 General Studies & 2025–26 CA.',
    badgeTag: '50 Qs · 45 Min',
    chapterScope: '15 Math + 15 Reasoning + 20 GS',
    chapterIds: [],
    questionCount: 50,
    examTimeSec: 45 * 60,
    offsetSeed: 0,
    sectionCounts: { math: 15, reasoning: 15, gs: 20 },
  },
  {
    id: 'combined-med-alp-groupd',
    subjectScope: 'combined',
    tier: 'Medium',
    title: 'Combined CBT 03 — RRB ALP, JE & Group D 3-Subject Mock',
    subtitle: 'Technical & Level-1 CBT mix: 15 Math + 15 Reasoning + 15 Science-heavy GS with -1/3 marking.',
    badgeTag: '45 Qs · 40 Min',
    chapterScope: '15 Math + 15 Reasoning + 15 GS',
    chapterIds: [],
    questionCount: 45,
    examTimeSec: 40 * 60,
    offsetSeed: 1,
    sectionCounts: { math: 15, reasoning: 15, gs: 15 },
  },
  {
    id: 'combined-hard-cbt2',
    subjectScope: 'combined',
    tier: 'Hard',
    title: 'Combined CBT 04 — RRB CBT-2 Rank-Decider 3-Subject Mock',
    subtitle: 'Full high-difficulty 3-subject simulation (15 Hard Math + 15 Hard Reasoning + 15 Hard GS) for top-1% merit.',
    badgeTag: '45 Qs · 45 Min',
    chapterScope: '15 Hard Math + 15 Hard Reas + 15 Hard GS',
    chapterIds: [],
    questionCount: 45,
    examTimeSec: 45 * 60,
    offsetSeed: 0,
    sectionCounts: { math: 15, reasoning: 15, gs: 15 },
  },

  // =========================================================================
  // RAJASTHAN EXAMS CURATED MOCKS (REET L2 + RPSC 2nd Grade + CET Graduation)
  // =========================================================================
  {
    id: 'raj-gk-easy-1',
    examTrack: 'rajasthan',
    subjectScope: 'raj-gk',
    tier: 'Easy',
    title: 'Rajasthan GK Foundation Mock — History, Rivers & Forts',
    subtitle: 'High-repeat Rajasthan History, Integration, Rivers, Panchayati Raj & UNESCO Forts PYQs.',
    badgeTag: '12 Qs · 10 Min',
    chapterScope: 'All 4 Rajasthan GK Chapters',
    chapterIds: [],
    questionCount: 12,
    examTimeSec: 10 * 60,
    offsetSeed: 0,
  },
  {
    id: 'raj-gk-med-1',
    examTrack: 'rajasthan',
    subjectScope: 'raj-gk',
    tier: 'Medium',
    title: 'Rajasthan GK Paper-1 Standard — RPSC 2nd Grade & REET',
    subtitle: 'Koppen Climate, Bijolia Movement, RPSC Constitutional Articles, Bani Thani & Flagship Schemes.',
    badgeTag: '16 Qs · 14 Min',
    chapterScope: 'All 4 Rajasthan GK Chapters',
    chapterIds: [],
    questionCount: 16,
    examTimeSec: 14 * 60,
    offsetSeed: 1,
  },
  {
    id: 'raj-gk-hard-1',
    examTrack: 'rajasthan',
    subjectScope: 'raj-gk',
    tier: 'Hard',
    title: 'Rajasthan GK Rank-Decider — 1857 Revolt, Polity & Culture Traps',
    subtitle: 'Challenging statement-based & chronology questions from RPSC 2nd Grade & CET Graduation papers.',
    badgeTag: '14 Qs · 14 Min',
    chapterScope: 'All 4 Rajasthan GK Chapters',
    chapterIds: [],
    questionCount: 14,
    examTimeSec: 14 * 60,
    offsetSeed: 2,
  },
  {
    id: 'raj-cdp-easy-1',
    examTrack: 'rajasthan',
    subjectScope: 'raj-cdp',
    tier: 'Easy',
    title: 'REET Level 2 CDP & RTE 2009 Essentials Mock',
    subtitle: 'Piaget, Vygotsky ZPD, IQ Formula, RTE 2009 Working Hours & NEP 2020 core pedagogy questions.',
    badgeTag: '8 Qs · 8 Min',
    chapterScope: 'CDP, Psychology & RTE 2009',
    chapterIds: [],
    questionCount: 8,
    examTimeSec: 8 * 60,
    offsetSeed: 0,
  },
  {
    id: 'raj-cdp-med-1',
    examTrack: 'rajasthan',
    subjectScope: 'raj-cdp',
    tier: 'Medium',
    title: 'RPSC 2nd Grade Educational Psychology & Pedagogy Drill',
    subtitle: 'Thorndike Laws, RTE Sections 12/17/21/28, and Inductive-Deductive Math/Science teaching methods.',
    badgeTag: '8 Qs · 9 Min',
    chapterScope: 'CDP, Psychology & Pedagogy',
    chapterIds: [],
    questionCount: 8,
    examTimeSec: 9 * 60,
    offsetSeed: 1,
  },
  {
    id: 'raj-ms-easy-1',
    examTrack: 'rajasthan',
    subjectScope: 'raj-math-sci',
    tier: 'Easy',
    title: 'REET L2 Math & Science Foundation Sprint',
    subtitle: 'Indices, Lens Power, Plaster of Paris, Mitochondria, Insulin & Probability scoring questions.',
    badgeTag: '12 Qs · 12 Min',
    chapterScope: 'All 4 Math & Science Chapters',
    chapterIds: [],
    questionCount: 12,
    examTimeSec: 12 * 60,
    offsetSeed: 0,
  },
  {
    id: 'raj-ms-med-1',
    examTrack: 'rajasthan',
    subjectScope: 'raj-math-sci',
    tier: 'Medium',
    title: 'REET L2 & 2nd Grade Math-Science Paper-2 Standard',
    subtitle: 'Recurring decimals, Factor Theorem, Circle Tangents, Parallel Resistors & 10% Energy Law.',
    badgeTag: '16 Qs · 18 Min',
    chapterScope: 'All 4 Math & Science Chapters',
    chapterIds: [],
    questionCount: 16,
    examTimeSec: 18 * 60,
    offsetSeed: 1,
  },
  {
    id: 'raj-ms-hard-1',
    examTrack: 'rajasthan',
    subjectScope: 'raj-math-sci',
    tier: 'Hard',
    title: 'RPSC 2nd Grade Math & Science Merit Challenge',
    subtitle: 'Sphere-to-Cone melting, Equal SP Profit-Loss, Optics, Electricity & Ecological numericals.',
    badgeTag: '14 Qs · 18 Min',
    chapterScope: 'All 4 Math & Science Chapters',
    chapterIds: [],
    questionCount: 14,
    examTimeSec: 18 * 60,
    offsetSeed: 2,
  },
  {
    id: 'raj-cet-med-1',
    examTrack: 'rajasthan',
    subjectScope: 'raj-cet-lang',
    tier: 'Medium',
    title: 'RSMSSB CET Graduation — ICT, Reasoning, Hindi & English Mock',
    subtitle: 'MS Word shortcuts, Memory Hierarchy, Jan Aadhaar, Sandhi, Admin Glossary, Voice & Narration.',
    badgeTag: '8 Qs · 9 Min',
    chapterScope: 'CET ICT, Hindi & English',
    chapterIds: [],
    questionCount: 8,
    examTimeSec: 9 * 60,
    offsetSeed: 0,
  },
  {
    id: 'raj-combined-reet-l2',
    examTrack: 'rajasthan',
    subjectScope: 'combined',
    tier: 'Medium',
    title: 'REET Level 2 (Common + Math & Science) Full Combined Mock',
    subtitle: 'Complete REET L2 simulation: Rajasthan GK + CDP/RTE + Mathematics & NCERT Science (-1/3 marking).',
    badgeTag: '32 Qs · 32 Min',
    chapterScope: '10 Raj GK + 8 CDP/RTE + 14 Math & Science',
    chapterIds: [],
    questionCount: 32,
    examTimeSec: 32 * 60,
    offsetSeed: 0,
    sectionCounts: { 'raj-gk': 10, 'raj-cdp': 8, 'raj-math-sci': 14 },
  },
  {
    id: 'raj-combined-2nd-grade',
    examTrack: 'rajasthan',
    subjectScope: 'combined',
    tier: 'Hard',
    title: 'RPSC 2nd Grade Senior Teacher (Paper 1 + Math/Sci) Combined Mock',
    subtitle: 'Paper 1 Rajasthan GK & Educational Psychology combined with Paper 2 Math & Science.',
    badgeTag: '32 Qs · 35 Min',
    chapterScope: '12 Raj GK + 6 Psychology + 14 Math & Sci',
    chapterIds: [],
    questionCount: 32,
    examTimeSec: 35 * 60,
    offsetSeed: 1,
    sectionCounts: { 'raj-gk': 12, 'raj-cdp': 6, 'raj-math-sci': 14 },
  },
  {
    id: 'raj-combined-cet-grad',
    examTrack: 'rajasthan',
    subjectScope: 'combined',
    tier: 'Medium',
    title: 'RSMSSB CET (Graduation Level) Grand Combined Mock',
    subtitle: 'Full CET Graduation mix: Rajasthan GK, General Science/Math, Computer ICT, Hindi & English.',
    badgeTag: '32 Qs · 32 Min',
    chapterScope: '12 Raj GK + 12 Math/Sci + 8 ICT/Hindi/Eng',
    chapterIds: [],
    questionCount: 32,
    examTimeSec: 32 * 60,
    offsetSeed: 2,
    sectionCounts: { 'raj-gk': 12, 'raj-math-sci': 12, 'raj-cet-lang': 8 },
  },
];

function pickSubjectBucketQuestions(
  subjectQuestions: MathQuestion[],
  subject: SubjectId,
  chapterIds: string[],
  difficultyTier: TestDifficultyTier,
  count: number,
  offsetSeed: number
): MathQuestion[] {
  const orderedChapterIds = getChaptersBySubject(subject).map((c) => c.id);

  let pool = subjectQuestions.filter((q) => {
    const chapterOk = chapterIds.length === 0 || chapterIds.includes(q.chapterId);
    if (!chapterOk) return false;
    if (difficultyTier === 'Mixed') return true;
    return q.difficulty === tierToSourceDifficulty(difficultyTier);
  });

  // Fallback if narrow chapter + single difficulty has fewer than needed
  if (pool.length < count) {
    const existingIds = new Set(pool.map((q) => q.id));
    const fallback = subjectQuestions.filter(
      (q) =>
        !existingIds.has(q.id) &&
        (chapterIds.length === 0 || chapterIds.includes(q.chapterId))
    );
    pool = [...pool, ...fallback];
  }

  const buckets = new Map<string, MathQuestion[]>();
  for (const chId of orderedChapterIds) {
    const list = pool.filter((q) => q.chapterId === chId);
    if (list.length > 0) {
      const shift = (offsetSeed * 2) % list.length;
      buckets.set(chId, [...list.slice(shift), ...list.slice(0, shift)]);
    }
  }

  const selected: MathQuestion[] = [];
  const activeKeys = Array.from(buckets.keys());
  let round = 0;

  while (selected.length < count && activeKeys.length > 0) {
    let addedInRound = false;
    for (let i = 0; i < activeKeys.length; i++) {
      if (selected.length >= count) break;
      const key = activeKeys[(i + offsetSeed * 3) % activeKeys.length];
      const bucket = buckets.get(key);
      if (bucket && round < bucket.length) {
        selected.push(bucket[round]);
        addedInRound = true;
      }
    }
    if (!addedInRound) break;
    round++;
  }

  return selected;
}

/**
 * Selects a balanced, chapter-spread set of questions for any single-subject or combined 3-subject test config.
 */
export function selectQuestionsForTest(
  allQuestions: MathQuestion[],
  config: TestLaunchConfig,
  offsetSeed = 0
): MathQuestion[] {
  // Explicit custom questions (e.g. AI generated batch or Monthly Current Affairs Mini-Mock)
  if (config.customQuestions && config.customQuestions.length > 0) {
    return config.customQuestions.slice(0, config.questionCount);
  }

  const byId = new Map(allQuestions.map((q) => [q.id, q]));

  // Explicit question list (e.g., Missed-Questions Recovery Drill)
  if (config.questionIds && config.questionIds.length > 0) {
    const explicit: MathQuestion[] = [];
    for (const id of config.questionIds) {
      const q = byId.get(id);
      if (q) explicit.push(q);
    }
    if (explicit.length >= config.questionCount) {
      return explicit.slice(0, config.questionCount);
    }
    const explicitSet = new Set(explicit.map((q) => q.id));
    const extras = allQuestions.filter(
      (q) =>
        !explicitSet.has(q.id) &&
        (config.subjectScope === 'combined' || (q.subject ?? 'math') === config.subjectScope) &&
        (config.chapterIds.length === 0 || config.chapterIds.includes(q.chapterId))
    );
    return [...explicit, ...extras].slice(0, config.questionCount);
  }

  // Combined Multi-Subject CBT Mock (supports both RRB and Rajasthan tracks)
  if (config.subjectScope === 'combined') {
    const isRajasthan = config.examTrack === 'rajasthan';
    const defaultCounts: Partial<Record<SubjectId, number>> = isRajasthan
      ? {
          'raj-gk': Math.ceil(config.questionCount * 0.35),
          'raj-cdp': Math.floor(config.questionCount * 0.2),
          'raj-math-sci': Math.floor(config.questionCount * 0.3),
          'raj-cet-lang': Math.max(4, Math.floor(config.questionCount * 0.15)),
        }
      : {
          math: Math.ceil(config.questionCount / 3),
          reasoning: Math.floor(config.questionCount / 3),
          gs:
            config.questionCount -
            Math.ceil(config.questionCount / 3) -
            Math.floor(config.questionCount / 3),
        };

    const counts = config.sectionCounts ?? defaultCounts;
    const combinedList: MathQuestion[] = [];

    for (const [subjKey, targetCount] of Object.entries(counts) as [SubjectId, number | undefined][]) {
      if (!targetCount || targetCount <= 0) continue;
      const pool = allQuestions.filter((q) => (q.subject ?? 'math') === subjKey);
      const subjChIds = config.chapterIds.filter(
        (id) => ALL_CHAPTERS.find((c) => c.id === id)?.subject === subjKey
      );
      const picked = pickSubjectBucketQuestions(
        pool,
        subjKey,
        subjChIds,
        config.difficultyTier,
        targetCount,
        offsetSeed
      );
      combinedList.push(...picked);
    }

    return combinedList;
  }

  // Single-subject mock
  const subj = config.subjectScope;
  const subjectPool = allQuestions.filter((q) => (q.subject ?? 'math') === subj);
  return pickSubjectBucketQuestions(
    subjectPool,
    subj,
    config.chapterIds,
    config.difficultyTier,
    config.questionCount,
    offsetSeed
  );
}

export function buildLaunchConfigFromTemplate(
  template: CuratedTestTemplate,
  mode: TestMode
): TestLaunchConfig {
  return {
    id: `${template.id}-${mode}`,
    examTrack: template.examTrack ?? 'rrb',
    subjectScope: template.subjectScope,
    title: template.title,
    subtitle: template.subtitle,
    difficultyTier: template.tier,
    mode,
    chapterScope: template.chapterScope,
    chapterIds: template.chapterIds,
    questionCount: template.questionCount,
    timeLimitSec: template.examTimeSec,
    sectionCounts: template.sectionCounts,
    adaptiveMasteryLoop: mode === 'practice',
  };
}

export function estimateExamTimeSec(
  questionCount: number,
  tier: TestDifficultyTier,
  subjectScope: TestSubjectScope = 'math'
): number {
  if (subjectScope === 'gs' || subjectScope === 'raj-gk' || subjectScope === 'raj-cdp') {
    const secPerQ = tier === 'Easy' ? 38 : tier === 'Medium' ? 45 : tier === 'Hard' ? 50 : 45;
    return questionCount * secPerQ;
  }
  if (subjectScope === 'reasoning' || subjectScope === 'raj-cet-lang') {
    const secPerQ = tier === 'Easy' ? 45 : tier === 'Medium' ? 54 : tier === 'Hard' ? 66 : 54;
    return questionCount * secPerQ;
  }
  const secPerQ = tier === 'Easy' ? 48 : tier === 'Medium' ? 60 : tier === 'Hard' ? 72 : 55;
  return questionCount * secPerQ;
}
