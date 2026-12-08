import { jsPDF } from 'jspdf';
import { CHAPTERS, EXAM_SCHEDULES_2025_2026 } from '../data';
import {
  ChapterMeta,
  MathQuestion,
  PdfExportConfig,
  PdfProgressState,
  WeaknessDiagnosticReport,
} from '../types/exam';
import { computeAnalytics } from './analytics';
import {
  renderChapterMiniChartPng,
  renderChapterWeightageChartPng,
  renderExamCategoryMatrixPng,
  renderSubTopicHotspotsChartPng,
} from './chartCanvasRenderer';

const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN_X = 16;
const MARGIN_TOP = 20;
const MARGIN_BOTTOM = 18;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const;

const COLORS = {
  ink: [15, 23, 42] as [number, number, number],
  secondary: [71, 85, 105] as [number, number, number],
  muted: [100, 116, 139] as [number, number, number],
  border: [226, 232, 240] as [number, number, number],
  surfaceMuted: [241, 245, 249] as [number, number, number],
  cobalt: [29, 78, 216] as [number, number, number],
  cobaltDark: [30, 58, 138] as [number, number, number],
  emerald: [4, 120, 87] as [number, number, number],
  emeraldBg: [236, 253, 245] as [number, number, number],
  amber: [180, 83, 9] as [number, number, number],
  amberBg: [255, 251, 235] as [number, number, number],
  white: [255, 255, 255] as [number, number, number],
};

function sanitize(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u20B9/g, 'Rs. ')
    .replace(/\u00D7/g, 'x')
    .replace(/\u00F7/g, '/')
    .replace(/\u221A/g, 'sqrt')
    .replace(/\u03C0/g, 'pi')
    .replace(/\u03B8/g, 'theta')
    .replace(/\u03B1/g, 'alpha')
    .replace(/\u03B2/g, 'beta')
    .replace(/\u00B0/g, ' deg')
    .replace(/\u2264/g, '<=')
    .replace(/\u2265/g, '>=')
    .replace(/\u2260/g, '!=')
    .replace(/\u2192/g, '->')
    .replace(/\u21D2/g, '=>')
    .replace(/[^\x20-\x7E]/g, ' ');
}

function yieldTick(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 12));
}

interface TocEntry {
  label: string;
  sublabel: string;
  page: number;
  isSection?: boolean;
}

export function estimatePdfPageCount(
  questions: MathQuestion[],
  config: PdfExportConfig
): number {
  let pages = 0;
  if (config.includeCover) pages += 2; // Cover + TOC
  if (config.includeAnalyticsGraphs) pages += 3; // Schedule + 2 Graph Pages
  const chaptersWithQs = CHAPTERS.filter(
    (ch) =>
      config.selectedChapterIds.includes(ch.id) &&
      questions.some((q) => q.chapterId === ch.id)
  );
  const perQuestionRatio = config.outputMode === 'full-solved' ? 0.36 : 0.16;
  for (const ch of chaptersWithQs) {
    const count = questions.filter((q) => q.chapterId === ch.id).length;
    pages += Math.max(1, Math.ceil(0.5 + count * perQuestionRatio));
  }
  return Math.max(1, pages);
}

export async function generateCompendiumPdf(
  allQuestions: MathQuestion[],
  config: PdfExportConfig,
  onProgress?: (state: PdfProgressState) => void
): Promise<{ pageCount: number; questionCount: number; filename: string }> {
  const report = (stage: string, percent: number, detail: string) => {
    onProgress?.({ active: true, stage, percent, detail });
  };

  report('Preparing Dataset', 5, 'Filtering verified 2025-2026 RRB Mathematics shifts...');
  await yieldTick();

  const filteredQuestions = allQuestions.filter(
    (q) =>
      config.selectedExams.includes(q.exam) &&
      config.selectedYears.includes(q.year) &&
      config.selectedChapterIds.includes(q.chapterId)
  );

  const selectedChapters = CHAPTERS.filter(
    (ch) =>
      config.selectedChapterIds.includes(ch.id) &&
      filteredQuestions.some((q) => q.chapterId === ch.id)
  );

  const analytics = computeAnalytics(filteredQuestions);
  const isSingleChapter = selectedChapters.length === 1;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const tocEntries: TocEntry[] = [];
  const pageHeaderContext = new Map<number, string>();
  let tocPageNumber: number | null = null;

  const registerPage = (headerLabel: string) => {
    const p = doc.getNumberOfPages();
    pageHeaderContext.set(p, sanitize(headerLabel));
  };

  // =========================================================================
  // 1. COVER PAGE
  // =========================================================================
  if (config.includeCover) {
    report('Composing Cover Page', 10, 'Laying out publication masthead and 2025-2026 coverage summary...');
    await yieldTick();

    // Top Cobalt Band
    doc.setFillColor(...COLORS.cobaltDark);
    doc.rect(0, 0, PAGE_W, 86, 'F');

    doc.setFillColor(...COLORS.cobalt);
    doc.rect(0, 82, PAGE_W, 4, 'F');

    // Masthead Kicker
    doc.setTextColor(191, 219, 254);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('RAILWAY RECRUITMENT BOARD  |  2025 - 2026 EDITION  |  ENGLISH MEDIUM', MARGIN_X, 26);

    // Main Title
    doc.setTextColor(...COLORS.white);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(26);
    const titleLines = doc.splitTextToSize(sanitize(config.title), CONTENT_W);
    doc.text(titleLines, MARGIN_X, 44);

    // Subtitle
    doc.setTextColor(226, 232, 240);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(12);
    const subLines = doc.splitTextToSize(sanitize(config.subtitle), CONTENT_W);
    doc.text(subLines, MARGIN_X, 44 + titleLines.length * 10 + 4);

    // Scope Overview Panel
    let y = 104;
    doc.setTextColor(...COLORS.ink);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Publication Scope & Verified Coverage', MARGIN_X, y);
    y += 7;

    doc.setDrawColor(...COLORS.border);
    doc.setFillColor(...COLORS.surfaceMuted);
    doc.roundedRect(MARGIN_X, y, CONTENT_W, 38, 2, 2, 'FD');

    const statCols = [
      { label: 'EXAM YEARS', value: config.selectedYears.join(' & ') },
      { label: 'CHAPTERS INCLUDED', value: `${selectedChapters.length} of 16` },
      { label: 'VERIFIED QUESTIONS', value: `${filteredQuestions.length} Qs` },
      { label: 'DISTINCT SHIFTS', value: `${analytics.uniqueShiftCount} Shifts` },
    ];
    const colW = CONTENT_W / 4;
    statCols.forEach((st, idx) => {
      const cx = MARGIN_X + idx * colW + 6;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...COLORS.muted);
      doc.text(st.label, cx, y + 13);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(15);
      doc.setTextColor(...COLORS.cobalt);
      doc.text(sanitize(st.value), cx, y + 26);
    });

    y += 50;

    // Examinations Covered
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...COLORS.ink);
    doc.text('RRB Examinations Included in This Compendium', MARGIN_X, y);
    y += 7;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(...COLORS.secondary);
    doc.text(sanitize(config.selectedExams.join('   |   ')), MARGIN_X, y);
    y += 12;

    // Solution & Pedagogy Features
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...COLORS.ink);
    doc.text('Key Features of This English Edition', MARGIN_X, y);
    y += 8;

    const features = [
      'Strictly restricted to 2025 and 2026 Railway Recruitment Board CBT papers across Shifts 1, 2, and 3.',
      'Organized sequentially chapter-by-chapter across all official Mathematics syllabus topics.',
      config.outputMode === 'full-solved'
        ? 'Every question includes full step-by-step derivation, exam-hall shortcut trick, and core formula.'
        : 'Clean Practice Workbook layout with consolidated chapter-end Answer Keys and core formulas.',
      config.includeAnalyticsGraphs
        ? 'Includes high-resolution Chapter Weightage, Sub-Topic Hotspot, and Exam-Wise Trend Graphs.'
        : 'Includes chapter-level sub-topic frequency breakdown and rapid formula revision sheet.',
    ];

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(...COLORS.secondary);
    for (const feat of features) {
      const lines = doc.splitTextToSize(`-  ${sanitize(feat)}`, CONTENT_W - 4);
      doc.text(lines, MARGIN_X + 2, y);
      y += lines.length * 5.2 + 2.5;
    }

    // Cover Footer
    doc.setDrawColor(...COLORS.border);
    doc.line(MARGIN_X, PAGE_H - 28, PAGE_W - MARGIN_X, PAGE_H - 28);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...COLORS.muted);
    doc.text('RRB Mathematics 2025-2026 Compendium  |  English Medium Publication', MARGIN_X, PAGE_H - 20);
    doc.text(
      `Edition Mode: ${config.outputMode === 'full-solved' ? 'Complete Solved Edition' : 'Practice Workbook Edition'}`,
      PAGE_W - MARGIN_X,
      PAGE_H - 20,
      { align: 'right' }
    );

    // Reserve Page 2 for Dynamic Table of Contents (if multi-chapter)
    if (!isSingleChapter) {
      doc.addPage();
      tocPageNumber = doc.getNumberOfPages();
      registerPage('Table of Contents');
    }
  }

  // =========================================================================
  // 2. ANALYTICS GRAPHS & EXAM SHIFT INDEX (IF ENABLED)
  // =========================================================================
  if (config.includeAnalyticsGraphs && !isSingleChapter) {
    report('Rendering Weightage Graphs', 18, 'Generating high-resolution Chapter Weightage & Sub-Topic charts...');
    await yieldTick();

    // --- Exam Schedule & Shift Coverage Page ---
    doc.addPage();
    const schedPage = doc.getNumberOfPages();
    registerPage('2025-2026 RRB Exam Coverage & Shift Index');
    tocEntries.push({
      label: 'Exam Schedule & 2025-2026 Shift Coverage',
      sublabel: 'ALP, Technician, NTPC, JE & Group D Cycles',
      page: schedPage,
      isSection: true,
    });

    let y = MARGIN_TOP + 6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(...COLORS.ink);
    doc.text('2025-2026 RRB Examination & Shift Coverage', MARGIN_X, y);
    y += 6;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLORS.secondary);
    doc.text(
      'Summary of all major Railway Recruitment Board Computer-Based Tests conducted across 2025 and 2026 included in this compendium.',
      MARGIN_X,
      y
    );
    y += 10;

    // Schedule Table Header
    const colWidths = [28, 36, 16, 36, 18, 44];
    const headers = ['Exam', 'CEN Cycle', 'Stage', 'Exam Window', 'Math Qs', 'Primary Focus'];
    doc.setFillColor(...COLORS.cobaltDark);
    doc.rect(MARGIN_X, y, CONTENT_W, 8, 'F');
    doc.setTextColor(...COLORS.white);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    let tx = MARGIN_X + 2;
    headers.forEach((h, i) => {
      doc.text(h, tx, y + 5.5);
      tx += colWidths[i];
    });
    y += 8;

    const activeSchedules = EXAM_SCHEDULES_2025_2026.filter((s) =>
      config.selectedExams.includes(s.exam)
    );

    activeSchedules.forEach((row, idx) => {
      const focusLines = doc.splitTextToSize(sanitize(row.primaryFocus), colWidths[5] - 3);
      const dateLines = doc.splitTextToSize(sanitize(row.dateRange), colWidths[3] - 3);
      const rowH = Math.max(focusLines.length, dateLines.length) * 4.5 + 4;

      if (idx % 2 === 0) {
        doc.setFillColor(...COLORS.surfaceMuted);
        doc.rect(MARGIN_X, y, CONTENT_W, rowH, 'F');
      }
      doc.setDrawColor(...COLORS.border);
      doc.line(MARGIN_X, y + rowH, MARGIN_X + CONTENT_W, y + rowH);

      doc.setTextColor(...COLORS.ink);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.2);
      let rx = MARGIN_X + 2;
      doc.text(sanitize(row.exam), rx, y + 5);
      rx += colWidths[0];

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...COLORS.secondary);
      doc.text(sanitize(row.cycle), rx, y + 5);
      rx += colWidths[1];

      doc.text(sanitize(row.stage), rx, y + 5);
      rx += colWidths[2];

      doc.text(dateLines, rx, y + 5);
      rx += colWidths[3];

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...COLORS.cobalt);
      doc.text(`${row.mathQuestionsPerPaper} Qs`, rx, y + 5);
      rx += colWidths[4];

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...COLORS.secondary);
      doc.text(focusLines, rx, y + 5);

      y += rowH;
    });

    y += 12;

    // Domain Branch Breakdown Summary Table
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(...COLORS.ink);
    doc.text('Mathematics Branch-Wise Share (2025-2026 Combined)', MARGIN_X, y);
    y += 7;

    analytics.categorySummary.forEach((cat) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...COLORS.ink);
      doc.text(sanitize(cat.category), MARGIN_X, y);

      doc.setFont('courier', 'bold');
      doc.setTextColor(...COLORS.cobalt);
      doc.text(`${cat.count} Qs (${cat.percentage}%)`, PAGE_W - MARGIN_X, y, { align: 'right' });

      y += 2.5;
      doc.setFillColor(...COLORS.surfaceMuted);
      doc.rect(MARGIN_X, y, CONTENT_W, 3.2, 'F');
      doc.setFillColor(...COLORS.cobalt);
      doc.rect(MARGIN_X, y, Math.max(2, (cat.percentage / 100) * CONTENT_W), 3.2, 'F');
      y += 8.5;
    });

    // --- Graph Page 1: Chapter-Wise Weightage Ranking ---
    doc.addPage();
    const graph1Page = doc.getNumberOfPages();
    registerPage('Weightage Analytics — Chapter-Wise Ranking');
    tocEntries.push({
      label: 'Weightage Graph 1: Chapter-Wise Question Distribution',
      sublabel: 'Most to Least Asked Chapters (2025-2026)',
      page: graph1Page,
      isSection: true,
    });

    y = MARGIN_TOP + 6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(...COLORS.ink);
    doc.text('Topic Weightage & Exam Trend Analysis (2025-2026)', MARGIN_X, y);
    y += 6;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLORS.secondary);
    doc.text(
      'Visual breakdown identifying which Mathematics chapters and specific topics contributed the maximum questions across 2025-2026 RRB shifts.',
      MARGIN_X,
      y
    );
    y += 7;

    const fig1Png = renderChapterWeightageChartPng(analytics);
    const fig1W = CONTENT_W;
    const fig1H = (560 / 920) * fig1W;
    doc.addImage(fig1Png, 'PNG', MARGIN_X, y, fig1W, fig1H);
    y += fig1H + 10;

    // High-Yield Takeaways Box
    const topFive = analytics.chaptersByRank.slice(0, 5);
    const topFiveTotal = topFive.reduce((acc, c) => acc + c.count, 0);
    const topFivePct =
      analytics.totalQuestions > 0
        ? ((topFiveTotal / analytics.totalQuestions) * 100).toFixed(1)
        : '0';

    doc.setFillColor(...COLORS.surfaceMuted);
    doc.setDrawColor(...COLORS.border);
    doc.roundedRect(MARGIN_X, y, CONTENT_W, 56, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...COLORS.cobaltDark);
    doc.text('Key Exam-Yield Insights (Top 5 Chapters)', MARGIN_X + 6, y + 8);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.2);
    doc.setTextColor(...COLORS.ink);
    const insightLead = doc.splitTextToSize(
      sanitize(
        `The top 5 chapters alone account for ${topFiveTotal} of ${analytics.totalQuestions} questions (${topFivePct}% of total paper weightage):`
      ),
      CONTENT_W - 12
    );
    doc.text(insightLead, MARGIN_X + 6, y + 15);

    let iy = y + 25;
    topFive.forEach((ch, idx) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...COLORS.ink);
      doc.text(`${idx + 1}. ${sanitize(ch.name)}`, MARGIN_X + 8, iy);

      doc.setFont('courier', 'bold');
      doc.setTextColor(...COLORS.cobalt);
      doc.text(
        `${ch.count} Qs (${ch.percentage}%)  |  ${sanitize(ch.avgPerShift)}`,
        PAGE_W - MARGIN_X - 6,
        iy,
        { align: 'right' }
      );
      iy += 5.8;
    });

    // --- Graph Page 2: Top Sub-Topics & Exam-Wise Breakdown ---
    doc.addPage();
    const graph2Page = doc.getNumberOfPages();
    registerPage('Weightage Analytics — Sub-Topics & Exam Breakdown');
    tocEntries.push({
      label: 'Weightage Graphs 2 & 3: Top Sub-Topics & Exam Matrix',
      sublabel: 'Most Repeated Archetypes & 2025 vs. 2026 Split',
      page: graph2Page,
      isSection: true,
    });

    y = MARGIN_TOP + 6;
    const fig2Png = renderSubTopicHotspotsChartPng(analytics);
    const fig2W = CONTENT_W;
    const fig2H = (430 / 920) * fig2W;
    doc.addImage(fig2Png, 'PNG', MARGIN_X, y, fig2W, fig2H);
    y += fig2H + 10;

    const fig3Png = renderExamCategoryMatrixPng(analytics);
    const fig3W = CONTENT_W;
    const fig3H = (390 / 920) * fig3W;
    doc.addImage(fig3Png, 'PNG', MARGIN_X, y, fig3W, fig3H);
  }

  // =========================================================================
  // 3. CHAPTER-WISE QUESTION SECTIONS
  // =========================================================================
  for (let chIdx = 0; chIdx < selectedChapters.length; chIdx++) {
    const chapter = selectedChapters[chIdx];
    const chapterQuestions = filteredQuestions.filter((q) => q.chapterId === chapter.id);
    if (chapterQuestions.length === 0) continue;

    const pctProgress = 25 + Math.round(((chIdx + 1) / selectedChapters.length) * 65);
    report(
      `Compiling Chapter ${String(chapter.order).padStart(2, '0')} of ${selectedChapters.length}`,
      pctProgress,
      `${chapter.name} (${chapterQuestions.length} verified questions)`
    );
    await yieldTick();

    // Start each chapter cleanly on a new page (unless this is page 1 with cover disabled)
    if (!(chIdx === 0 && !config.includeCover && !config.includeAnalyticsGraphs)) {
      doc.addPage();
    }

    const chStartPage = doc.getNumberOfPages();
    const chHeaderLabel = `Chapter ${String(chapter.order).padStart(2, '0')} — ${chapter.shortName}`;
    registerPage(chHeaderLabel);

    tocEntries.push({
      label: `Chapter ${String(chapter.order).padStart(2, '0')}. ${chapter.name}`,
      sublabel: `${chapterQuestions.length} Qs  |  ${chapter.priorityTier} Priority`,
      page: chStartPage,
    });

    let y = MARGIN_TOP + 4;

    // Chapter Masthead Banner
    doc.setFillColor(...COLORS.cobaltDark);
    doc.roundedRect(MARGIN_X, y, CONTENT_W, 22, 2, 2, 'F');

    doc.setTextColor(191, 219, 254);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(
      sanitize(
        `CHAPTER ${String(chapter.order).padStart(2, '0')}   |   ${chapter.category.toUpperCase()}   |   ${chapter.priorityTier.toUpperCase()} PRIORITY`
      ),
      MARGIN_X + 5,
      y + 7
    );

    doc.setTextColor(...COLORS.white);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text(sanitize(chapter.name), MARGIN_X + 5, y + 16);

    doc.setFont('courier', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(226, 232, 240);
    doc.text(
      `${chapterQuestions.length} Questions`,
      MARGIN_X + CONTENT_W - 5,
      y + 15.5,
      { align: 'right' }
    );

    y += 27;

    // Chapter Summary Line
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...COLORS.secondary);
    const summaryLines = doc.splitTextToSize(sanitize(chapter.summary), CONTENT_W);
    doc.text(summaryLines, MARGIN_X, y);
    y += summaryLines.length * 4.5 + 4;

    // Single-chapter mini graph if exporting an individual chapter PDF
    if (isSingleChapter && config.includeAnalyticsGraphs) {
      const miniPng = renderChapterMiniChartPng(chapter, chapterQuestions);
      const miniH = (270 / 900) * CONTENT_W;
      doc.addImage(miniPng, 'PNG', MARGIN_X, y, CONTENT_W, miniH);
      y += miniH + 6;
    }

    // Core Formula Quick-Reference Box
    if (config.includeFormulaSheets && chapter.coreFormulas.length > 0) {
      const boxH = 8 + chapter.coreFormulas.length * 5.6 + 3;
      if (y + boxH > PAGE_H - MARGIN_BOTTOM) {
        doc.addPage();
        registerPage(chHeaderLabel);
        y = MARGIN_TOP + 4;
      }

      doc.setFillColor(...COLORS.surfaceMuted);
      doc.setDrawColor(...COLORS.border);
      doc.roundedRect(MARGIN_X, y, CONTENT_W, boxH, 1.5, 1.5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(...COLORS.cobaltDark);
      doc.text('CHAPTER CORE FORMULA REFERENCE', MARGIN_X + 4, y + 6);

      let fy = y + 12;
      chapter.coreFormulas.forEach((f) => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.2);
        doc.setTextColor(...COLORS.ink);
        doc.text(`${sanitize(f.label)}:`, MARGIN_X + 4, fy);

        doc.setFont('courier', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(...COLORS.secondary);
        doc.text(sanitize(f.expression), MARGIN_X + 54, fy);
        fy += 5.4;
      });

      y += boxH + 7;
    }

    // Render Each Question
    for (let qIdx = 0; qIdx < chapterQuestions.length; qIdx++) {
      const q = chapterQuestions[qIdx];
      const qNumLabel = `Q${qIdx + 1}.`;

      // Pre-measure question block so question & options never split awkwardly
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      const qTextLines = doc.splitTextToSize(`${qNumLabel} ${sanitize(q.questionText)}`, CONTENT_W - 2);

      const maxOptLen = Math.max(...q.options.map((o) => sanitize(o).length));
      const useTwoColOptions = maxOptLen <= 28;
      const optionsHeight = useTwoColOptions ? 11.5 : q.options.length * 5.2 + 2;

      // Measure solution height if full-solved
      let solutionHeight = 0;
      const stepLinesList: string[][] = [];
      let trickLines: string[] = [];
      let formulaLines: string[] = [];

      if (config.outputMode === 'full-solved') {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.8);
        for (let s = 0; s < q.stepByStep.length; s++) {
          const sl = doc.splitTextToSize(
            `${s + 1}. ${sanitize(q.stepByStep[s])}`,
            CONTENT_W - 8
          );
          stepLinesList.push(sl);
          solutionHeight += sl.length * 4.2 + 1;
        }
        trickLines = doc.splitTextToSize(`Shortcut Trick: ${sanitize(q.shortcutTrick)}`, CONTENT_W - 10);
        formulaLines = doc.splitTextToSize(`Key Formula: ${sanitize(q.formula)}`, CONTENT_W - 10);
        solutionHeight +=
          7 + // Answer header
          5 + // Step heading
          trickLines.length * 4.2 +
          6 + // Trick box pad
          formulaLines.length * 4.1 +
          6;
      }

      const headerAndPromptH = 5.5 + qTextLines.length * 4.8 + optionsHeight + 4;
      const totalBlockH = headerAndPromptH + solutionHeight + 5;

      // If whole block fits on fresh page and doesn't fit on current page, push cleanly to next page
      if (y + totalBlockH > PAGE_H - MARGIN_BOTTOM && y > MARGIN_TOP + 26) {
        doc.addPage();
        registerPage(chHeaderLabel);
        y = MARGIN_TOP + 5;
      }

      // Unboxed Metadata Kicker Line
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.8);
      doc.setTextColor(...COLORS.cobalt);
      const metaText = sanitize(
        `${q.exam} ${q.stage}  |  ${q.examDate}  |  ${q.shift}  |  ${q.subTopic}  |  ${q.difficulty}`
      );
      doc.text(metaText, MARGIN_X, y);
      y += 4.8;

      // Question Statement
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.8);
      doc.setTextColor(...COLORS.ink);
      doc.text(qTextLines, MARGIN_X, y);
      y += qTextLines.length * 4.7 + 1.5;

      // Options
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.2);
      if (useTwoColOptions) {
        const halfW = CONTENT_W / 2;
        q.options.forEach((opt, oi) => {
          const col = oi % 2;
          const row = Math.floor(oi / 2);
          const ox = MARGIN_X + col * halfW + 2;
          const oy = y + row * 5.2;
          const isAns = config.outputMode === 'full-solved' && oi === q.correctIndex;
          doc.setFont('helvetica', isAns ? 'bold' : 'normal');
          doc.setTextColor(...(isAns ? COLORS.emerald : COLORS.secondary));
          doc.text(`(${OPTION_LABELS[oi]}) ${sanitize(opt)}`, ox, oy);
        });
        y += 11.5;
      } else {
        q.options.forEach((opt, oi) => {
          const isAns = config.outputMode === 'full-solved' && oi === q.correctIndex;
          doc.setFont('helvetica', isAns ? 'bold' : 'normal');
          doc.setTextColor(...(isAns ? COLORS.emerald : COLORS.secondary));
          doc.text(`(${OPTION_LABELS[oi]}) ${sanitize(opt)}`, MARGIN_X + 2, y);
          y += 4.9;
        });
        y += 1.5;
      }

      // Full Solved Details
      if (config.outputMode === 'full-solved') {
        // Check page room before drawing solution
        if (y + solutionHeight > PAGE_H - MARGIN_BOTTOM) {
          doc.addPage();
          registerPage(chHeaderLabel);
          y = MARGIN_TOP + 5;
        }

        // Answer key line
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(...COLORS.emerald);
        doc.text(
          `Correct Answer: (${OPTION_LABELS[q.correctIndex]}) ${sanitize(q.options[q.correctIndex])}`,
          MARGIN_X + 2,
          y
        );
        y += 5;

        // Step-by-step derivation
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(...COLORS.ink);
        doc.text('Step-by-Step Solution:', MARGIN_X + 2, y);
        y += 4.3;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.7);
        doc.setTextColor(...COLORS.secondary);
        for (const sl of stepLinesList) {
          if (y + sl.length * 4.2 > PAGE_H - MARGIN_BOTTOM) {
            doc.addPage();
            registerPage(chHeaderLabel);
            y = MARGIN_TOP + 5;
          }
          doc.text(sl, MARGIN_X + 4, y);
          y += sl.length * 4.1 + 0.9;
        }
        y += 1.5;

        // Shortcut Trick Box
        const trickBoxH = trickLines.length * 4.1 + 4.5;
        if (y + trickBoxH + 10 > PAGE_H - MARGIN_BOTTOM) {
          doc.addPage();
          registerPage(chHeaderLabel);
          y = MARGIN_TOP + 5;
        }
        doc.setFillColor(...COLORS.amberBg);
        doc.setDrawColor(253, 230, 138);
        doc.roundedRect(MARGIN_X + 2, y, CONTENT_W - 4, trickBoxH, 1.2, 1.2, 'FD');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.4);
        doc.setTextColor(...COLORS.amber);
        doc.text(trickLines, MARGIN_X + 5, y + 4.3);
        y += trickBoxH + 2.2;

        // Formula Line
        doc.setFont('courier', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(...COLORS.muted);
        doc.text(formulaLines, MARGIN_X + 4, y + 2.5);
        y += formulaLines.length * 4 + 3;
      }

      // Hairline Divider between questions
      doc.setDrawColor(...COLORS.border);
      doc.line(MARGIN_X, y, PAGE_W - MARGIN_X, y);
      y += 5;
    }

    // Practice Workbook Mode: Consolidated Chapter Answer Key
    if (config.outputMode === 'practice-workbook') {
      const keyRows = Math.ceil(chapterQuestions.length / 5);
      const keyBoxH = 12 + keyRows * 5.8;
      if (y + keyBoxH > PAGE_H - MARGIN_BOTTOM) {
        doc.addPage();
        registerPage(chHeaderLabel);
        y = MARGIN_TOP + 5;
      }

      doc.setFillColor(...COLORS.emeraldBg);
      doc.setDrawColor(167, 243, 208);
      doc.roundedRect(MARGIN_X, y, CONTENT_W, keyBoxH, 1.5, 1.5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...COLORS.emerald);
      doc.text(
        `Chapter ${String(chapter.order).padStart(2, '0')} Verified Answer Key`,
        MARGIN_X + 4,
        y + 6.5
      );

      doc.setFont('courier', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(...COLORS.ink);
      const cellW = (CONTENT_W - 8) / 5;
      chapterQuestions.forEach((q, idx) => {
        const col = idx % 5;
        const row = Math.floor(idx / 5);
        doc.text(
          `Q${idx + 1}: (${OPTION_LABELS[q.correctIndex]})`,
          MARGIN_X + 4 + col * cellW,
          y + 13 + row * 5.5
        );
      });
    }
  }

  // =========================================================================
  // 4. POPULATE DYNAMIC TABLE OF CONTENTS ON PAGE 2
  // =========================================================================
  if (tocPageNumber !== null) {
    report('Finalizing Table of Contents', 93, 'Indexing exact chapter page numbers...');
    await yieldTick();

    doc.setPage(tocPageNumber);
    let y = MARGIN_TOP + 6;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17);
    doc.setTextColor(...COLORS.ink);
    doc.text('Table of Contents', MARGIN_X, y);
    y += 6;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLORS.secondary);
    doc.text(
      `Complete 2025-2026 RRB Mathematics index across ${selectedChapters.length} chapters and ${filteredQuestions.length} verified questions.`,
      MARGIN_X,
      y
    );
    y += 10;

    doc.setDrawColor(...COLORS.cobalt);
    doc.setLineWidth(0.5);
    doc.line(MARGIN_X, y, PAGE_W - MARGIN_X, y);
    doc.setLineWidth(0.2);
    y += 7;

    for (const entry of tocEntries) {
      if (y > PAGE_H - 22) break;

      doc.setFont('helvetica', entry.isSection ? 'bold' : 'normal');
      doc.setFontSize(entry.isSection ? 9.8 : 9.3);
      doc.setTextColor(...(entry.isSection ? COLORS.cobaltDark : COLORS.ink));
      doc.text(sanitize(entry.label), MARGIN_X, y);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...COLORS.muted);
      doc.text(sanitize(entry.sublabel), MARGIN_X + 106, y);

      doc.setFont('courier', 'bold');
      doc.setFontSize(9.3);
      doc.setTextColor(...COLORS.ink);
      doc.text(`p. ${entry.page}`, PAGE_W - MARGIN_X, y, { align: 'right' });

      y += 2.2;
      doc.setDrawColor(241, 245, 249);
      doc.line(MARGIN_X, y, PAGE_W - MARGIN_X, y);
      y += 6.2;
    }
  }

  // =========================================================================
  // 5. RUNNING HEADERS & FOOTERS ON ALL CONTENT PAGES
  // =========================================================================
  report('Stamping Page Numbers', 97, 'Adding running headers and page numbering...');
  await yieldTick();

  const totalPages = doc.getNumberOfPages();
  const startHeaderPage = config.includeCover ? 2 : 1;

  for (let p = startHeaderPage; p <= totalPages; p++) {
    doc.setPage(p);

    // Header
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.25);
    doc.line(MARGIN_X, 13, PAGE_W - MARGIN_X, 13);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(...COLORS.muted);
    doc.text('RRB MATHEMATICS 2025-2026 COMPENDIUM (ENGLISH)', MARGIN_X, 10.5);

    const ctxLabel = pageHeaderContext.get(p) || '';
    doc.setFont('helvetica', 'normal');
    doc.text(ctxLabel, PAGE_W - MARGIN_X, 10.5, { align: 'right' });

    // Footer
    doc.line(MARGIN_X, PAGE_H - 13, PAGE_W - MARGIN_X, PAGE_H - 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.muted);
    doc.text(
      sanitize(`Covered Exams: ${config.selectedExams.join(', ')}  |  2025 & 2026 Only`),
      MARGIN_X,
      PAGE_H - 8.5
    );
    doc.setFont('courier', 'bold');
    doc.setTextColor(...COLORS.ink);
    doc.text(`Page ${p} of ${totalPages}`, PAGE_W - MARGIN_X, PAGE_H - 8.5, {
      align: 'right',
    });
  }

  report('Saving PDF File', 100, `Downloading ${config.filename} (${totalPages} pages)...`);
  await yieldTick();

  doc.save(config.filename);

  return {
    pageCount: totalPages,
    questionCount: filteredQuestions.length,
    filename: config.filename,
  };
}

export function buildMasterPdfConfig(): PdfExportConfig {
  return {
    title: 'RRB Mathematics 2025-2026 Complete Chapter-Wise Compendium',
    subtitle:
      'All Major CBT Shifts (ALP, Technician, NTPC, JE & Group D) with Topic Weightage Graphs, Step-by-Step Solutions, Shortcut Tricks & Formulas — English Edition',
    filename: 'RRB_Mathematics_2025_2026_Complete_Compendium.pdf',
    selectedExams: ['RRB NTPC', 'RRB ALP', 'RRB Technician', 'RRB JE', 'RRB Group D'],
    selectedYears: [2025, 2026],
    selectedChapterIds: CHAPTERS.map((c) => c.id),
    includeCover: true,
    includeAnalyticsGraphs: true,
    includeFormulaSheets: true,
    outputMode: 'full-solved',
  };
}

export function buildSingleChapterPdfConfig(chapter: ChapterMeta): PdfExportConfig {
  const safeSlug = chapter.shortName.replace(/[^a-zA-Z0-9]+/g, '_');
  return {
    title: `Chapter ${String(chapter.order).padStart(2, '0')}: ${chapter.name}`,
    subtitle:
      'RRB Mathematics 2025-2026 Shift-Wise Verified Questions with Sub-Topic Weightage Graph, Step-by-Step Solutions, Shortcut Tricks & Formula Sheet (English)',
    filename: `RRB_Math_2025_2026_Ch${String(chapter.order).padStart(2, '0')}_${safeSlug}.pdf`,
    selectedExams: ['RRB NTPC', 'RRB ALP', 'RRB Technician', 'RRB JE', 'RRB Group D'],
    selectedYears: [2025, 2026],
    selectedChapterIds: [chapter.id],
    includeCover: true,
    includeAnalyticsGraphs: true,
    includeFormulaSheets: true,
    outputMode: 'full-solved',
  };
}

export async function generateWeakAreaRecoveryPdf(
  reportData: WeaknessDiagnosticReport,
  allQuestions: MathQuestion[],
  learnerName: string,
  onProgress?: (state: PdfProgressState) => void
): Promise<{ pageCount: number; questionCount: number; filename: string }> {
  const report = (stage: string, percent: number, detail: string) => {
    onProgress?.({ active: true, stage, percent, detail });
  };

  report('Compiling Weakness Profile', 12, 'Analyzing chapter accuracy, timing, and error patterns...');
  await yieldTick();

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageHeaderContext = new Map<number, string>();
  const registerPage = (headerLabel: string) => {
    pageHeaderContext.set(doc.getNumberOfPages(), sanitize(headerLabel));
  };

  const todayStr = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  // PAGE 1: PERSONALIZED DIAGNOSTIC SUMMARY & DIFFICULTY BREAKDOWN
  registerPage('Weakness Diagnostic Summary');

  doc.setFillColor(...COLORS.cobaltDark);
  doc.rect(0, 0, PAGE_W, 52, 'F');
  doc.setFillColor(...COLORS.cobalt);
  doc.rect(0, 49, PAGE_W, 3, 'F');

  doc.setTextColor(191, 219, 254);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(
    sanitize(`RRB MATHEMATICS 2025-2026  |  PERSONALIZED RECOVERY EDITION  |  ${todayStr}`),
    MARGIN_X,
    16
  );

  doc.setTextColor(...COLORS.white);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('Weak-Area Recovery & 7-Day Study Plan', MARGIN_X, 29);

  doc.setTextColor(226, 232, 240);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(
    sanitize(
      `Prepared for: ${learnerName || 'RRB Aspirant'}   |   Status: ${reportData.readinessLabel} (${reportData.readinessScore}/100)`
    ),
    MARGIN_X,
    40
  );

  let y = 62;

  doc.setDrawColor(...COLORS.border);
  doc.setFillColor(...COLORS.surfaceMuted);
  doc.roundedRect(MARGIN_X, y, CONTENT_W, 28, 2, 2, 'FD');

  const kpis = [
    { label: 'TESTS COMPLETED', value: `${reportData.totalTestsTaken}` },
    { label: 'OVERALL ACCURACY', value: `${reportData.overallAccuracyPct}%` },
    { label: 'AVG TIME / Q', value: `${reportData.overallAvgTimeSec}s` },
    { label: 'NEG MARKS LOST', value: `-${reportData.totalNegativeMarksLost}` },
  ];
  const colW = CONTENT_W / 4;
  kpis.forEach((k, idx) => {
    const cx = MARGIN_X + idx * colW + 5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLORS.muted);
    doc.text(k.label, cx, y + 9);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...COLORS.cobalt);
    doc.text(sanitize(k.value), cx, y + 20);
  });
  y += 38;

  // Difficulty Tier Readiness
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(...COLORS.ink);
  doc.text('Difficulty Tier Readiness (Easy vs. Medium vs. Hard)', MARGIN_X, y);
  y += 6;

  doc.setFillColor(...COLORS.cobaltDark);
  doc.rect(MARGIN_X, y, CONTENT_W, 7.5, 'F');
  doc.setTextColor(...COLORS.white);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  const dCols = [34, 24, 24, 24, 24, 24, 24];
  const dHeaders = ['Tier', 'Seen', 'Correct', 'Wrong', 'Skipped', 'Accuracy', 'Avg Time'];
  let dx = MARGIN_X + 3;
  dHeaders.forEach((h, i) => {
    doc.text(h, dx, y + 5.2);
    dx += dCols[i];
  });
  y += 7.5;

  reportData.difficultyBreakdown.forEach((row, idx) => {
    if (idx % 2 === 0) {
      doc.setFillColor(...COLORS.surfaceMuted);
      doc.rect(MARGIN_X, y, CONTENT_W, 7.2, 'F');
    }
    doc.setDrawColor(...COLORS.border);
    doc.line(MARGIN_X, y + 7.2, MARGIN_X + CONTENT_W, y + 7.2);

    let rx = MARGIN_X + 3;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLORS.ink);
    doc.text(row.tier, rx, y + 5);
    rx += dCols[0];

    doc.setFont('courier', 'normal');
    doc.setTextColor(...COLORS.secondary);
    const vals = [
      String(row.seen),
      String(row.correct),
      String(row.wrong),
      String(row.skipped),
      row.seen > 0 ? `${row.accuracyPct}%` : '-',
      row.seen > 0 ? `${row.avgTimeSec}s` : '-',
    ];
    vals.forEach((v, vi) => {
      doc.text(v, rx, y + 5);
      rx += dCols[vi + 1];
    });
    y += 7.2;
  });

  y += 10;

  // Priority Weak Chapters Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(...COLORS.ink);
  doc.text('Priority Chapters Diagnosed for Immediate Recovery', MARGIN_X, y);
  y += 6;

  const focusList =
    reportData.topWeakChapters.length > 0
      ? reportData.topWeakChapters
      : reportData.chapterDiagnostics.slice(0, 6);

  doc.setFillColor(...COLORS.cobaltDark);
  doc.rect(MARGIN_X, y, CONTENT_W, 7.5, 'F');
  doc.setTextColor(...COLORS.white);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  const cCols = [56, 18, 22, 22, 22, 38];
  const cHeaders = ['Chapter', 'Seen', 'Accuracy', 'Avg Time', 'Neg Lost', 'Status'];
  let cx2 = MARGIN_X + 3;
  cHeaders.forEach((h, i) => {
    doc.text(h, cx2, y + 5.2);
    cx2 += cCols[i];
  });
  y += 7.5;

  focusList.forEach((ch, idx) => {
    if (idx % 2 === 0) {
      doc.setFillColor(...COLORS.surfaceMuted);
      doc.rect(MARGIN_X, y, CONTENT_W, 7.5, 'F');
    }
    doc.setDrawColor(...COLORS.border);
    doc.line(MARGIN_X, y + 7.5, MARGIN_X + CONTENT_W, y + 7.5);

    let rx = MARGIN_X + 3;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.3);
    doc.setTextColor(...COLORS.ink);
    doc.text(sanitize(ch.shortName), rx, y + 5.2);
    rx += cCols[0];

    doc.setFont('courier', 'normal');
    doc.setTextColor(...COLORS.secondary);
    doc.text(String(ch.seen), rx, y + 5.2);
    rx += cCols[1];
    doc.text(ch.seen > 0 ? `${ch.accuracyPct}%` : '-', rx, y + 5.2);
    rx += cCols[2];
    doc.text(ch.seen > 0 ? `${ch.avgTimeSec}s` : '-', rx, y + 5.2);
    rx += cCols[3];
    doc.text(ch.seen > 0 ? `-${ch.negativeMarksLost}` : '-', rx, y + 5.2);
    rx += cCols[4];

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(
      ...(ch.status === 'Critical Weakness'
        ? ([190, 18, 60] as [number, number, number])
        : ch.status === 'Strong'
          ? COLORS.emerald
          : COLORS.amber)
    );
    doc.text(sanitize(ch.status), rx, y + 5.2);
    y += 7.5;
  });

  if (reportData.topWeakSubTopics.length > 0 && y < PAGE_H - 55) {
    y += 10;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...COLORS.ink);
    doc.text('Exact Weak Sub-Topics to Fix First', MARGIN_X, y);
    y += 6;

    reportData.topWeakSubTopics.slice(0, 6).forEach((sub, idx) => {
      if (y > PAGE_H - 22) return;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.6);
      doc.setTextColor(...COLORS.ink);
      doc.text(`${idx + 1}. ${sanitize(sub.subTopic)}`, MARGIN_X + 2, y);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      doc.setTextColor(...COLORS.muted);
      doc.text(
        sanitize(
          `${sub.chapterName}  |  Missed: ${sub.wrongOrSkipped}/${sub.seen}  |  Accuracy: ${sub.accuracyPct}%`
        ),
        PAGE_W - MARGIN_X,
        y,
        { align: 'right' }
      );
      y += 5.8;
    });
  }

  // PAGE 2: DAILY 7-DAY RECOVERY SCHEDULE
  report('Building 7-Day Schedule', 38, 'Formatting daily tasks, focus topics, and timed targets...');
  await yieldTick();

  doc.addPage();
  registerPage('Daily 7-Day Recovery Schedule');
  y = MARGIN_TOP + 4;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(...COLORS.ink);
  doc.text('Daily 7-Day Personalized Recovery Schedule', MARGIN_X, y);
  y += 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.secondary);
  doc.text(
    'Follow these 7 daily sessions sequentially to eliminate negative marks and raise speed across weak RRB chapters.',
    MARGIN_X,
    y
  );
  y += 9;

  for (const day of reportData.sevenDayPlan) {
    const objLines = doc.splitTextToSize(sanitize(day.objective), CONTENT_W - 10);
    const cardH = 14 + objLines.length * 4.2 + day.tasks.length * 5.2 + 5;
    if (y + cardH > PAGE_H - MARGIN_BOTTOM) {
      doc.addPage();
      registerPage('Daily 7-Day Recovery Schedule');
      y = MARGIN_TOP + 5;
    }

    doc.setFillColor(...COLORS.surfaceMuted);
    doc.setDrawColor(...COLORS.border);
    doc.roundedRect(MARGIN_X, y, CONTENT_W, cardH, 1.8, 1.8, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.6);
    doc.setTextColor(...COLORS.cobaltDark);
    doc.text(sanitize(`${day.dayLabel}: ${day.title}`), MARGIN_X + 4, y + 6.5);

    doc.setFont('courier', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.muted);
    doc.text(
      sanitize(`${day.targetDifficulty} | ${day.recommendedMode === 'exam' ? 'Timed Exam' : 'Practice'}`),
      MARGIN_X + CONTENT_W - 4,
      y + 6.5,
      { align: 'right' }
    );

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.4);
    doc.setTextColor(...COLORS.secondary);
    doc.text(objLines, MARGIN_X + 4, y + 12);

    let ty = y + 12 + objLines.length * 4.2 + 1.5;
    day.tasks.forEach((t) => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.3);
      doc.setTextColor(...COLORS.ink);
      doc.text(sanitize(`[ ] ${t.label} (${t.durationMin} min)`), MARGIN_X + 6, ty);
      ty += 5.0;
    });

    y += cardH + 4;
  }

  // PAGE 3+: CORE FORMULAS & TARGETED WEAK-AREA SOLVED DRILL
  report('Compiling Weak-Area Drill', 65, 'Adding formula sheets and targeted solved questions...');
  await yieldTick();

  const weakChapterIds = focusList.slice(0, 4).map((c) => c.chapterId);
  const weakChapterMetas = CHAPTERS.filter((c) => weakChapterIds.includes(c.id));

  doc.addPage();
  registerPage('Weak Chapter Formula Sheets');
  y = MARGIN_TOP + 4;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(...COLORS.ink);
  doc.text('Rapid Formula Revision — Your Top Focus Chapters', MARGIN_X, y);
  y += 8;

  for (const ch of weakChapterMetas) {
    const boxH = 9 + ch.coreFormulas.length * 5.6 + 3;
    if (y + boxH > PAGE_H - MARGIN_BOTTOM) {
      doc.addPage();
      registerPage('Weak Chapter Formula Sheets');
      y = MARGIN_TOP + 5;
    }

    doc.setFillColor(...COLORS.surfaceMuted);
    doc.setDrawColor(...COLORS.border);
    doc.roundedRect(MARGIN_X, y, CONTENT_W, boxH, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.2);
    doc.setTextColor(...COLORS.cobaltDark);
    doc.text(sanitize(`Ch ${String(ch.order).padStart(2, '0')} — ${ch.name}`), MARGIN_X + 4, y + 6.5);

    let fy = y + 12.5;
    ch.coreFormulas.forEach((f) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.2);
      doc.setTextColor(...COLORS.ink);
      doc.text(`${sanitize(f.label)}:`, MARGIN_X + 4, fy);

      doc.setFont('courier', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...COLORS.secondary);
      doc.text(sanitize(f.expression), MARGIN_X + 56, fy);
      fy += 5.4;
    });

    y += boxH + 5;
  }

  const qById = new Map(allQuestions.map((q) => [q.id, q]));
  const drillQuestions: MathQuestion[] = [];
  const seenQ = new Set<string>();

  for (const id of reportData.allMissedQuestionIds) {
    const q = qById.get(id);
    if (q && !seenQ.has(q.id)) {
      drillQuestions.push(q);
      seenQ.add(q.id);
    }
  }
  for (const chId of weakChapterIds) {
    const chQs = allQuestions.filter((q) => q.chapterId === chId && !seenQ.has(q.id));
    for (const q of chQs.slice(0, 6)) {
      if (drillQuestions.length >= 28) break;
      drillQuestions.push(q);
      seenQ.add(q.id);
    }
  }

  doc.addPage();
  registerPage('Targeted Weak-Area Solved Practice Set');
  y = MARGIN_TOP + 4;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(...COLORS.ink);
  doc.text(`Targeted Recovery Practice Set (${drillQuestions.length} Solved Questions)`, MARGIN_X, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(...COLORS.secondary);
  doc.text(
    'Prioritizes your previously missed questions alongside similar 2025-2026 pattern problems from your weakest chapters.',
    MARGIN_X,
    y
  );
  y += 8;

  for (let idx = 0; idx < drillQuestions.length; idx++) {
    const q = drillQuestions[idx];
    const isMissed = reportData.allMissedQuestionIds.includes(q.id);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.6);
    const qLines = doc.splitTextToSize(`Q${idx + 1}. ${sanitize(q.questionText)}`, CONTENT_W - 2);
    const trickLines = doc.splitTextToSize(`Shortcut Trick: ${sanitize(q.shortcutTrick)}`, CONTENT_W - 10);
    const estH = 38 + qLines.length * 4.8 + q.stepByStep.length * 4.8 + trickLines.length * 4.2;

    if (y + estH > PAGE_H - MARGIN_BOTTOM && y > MARGIN_TOP + 22) {
      doc.addPage();
      registerPage('Targeted Weak-Area Solved Practice Set');
      y = MARGIN_TOP + 5;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(...(isMissed ? ([190, 18, 60] as [number, number, number]) : COLORS.cobalt));
    doc.text(
      sanitize(
        `${isMissed ? 'PREVIOUSLY MISSED  |  ' : ''}${q.subTopic}  |  ${q.difficulty}  |  ${q.exam} ${q.stage}`
      ),
      MARGIN_X,
      y
    );
    y += 4.6;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLORS.ink);
    doc.text(qLines, MARGIN_X, y);
    y += qLines.length * 4.6 + 1.5;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(...COLORS.emerald);
    doc.text(
      `Answer: (${OPTION_LABELS[q.correctIndex]}) ${sanitize(q.options[q.correctIndex])}`,
      MARGIN_X + 2,
      y
    );
    y += 4.8;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLORS.secondary);
    for (let s = 0; s < q.stepByStep.length; s++) {
      const sl = doc.splitTextToSize(`${s + 1}. ${sanitize(q.stepByStep[s])}`, CONTENT_W - 8);
      if (y + sl.length * 4.2 > PAGE_H - MARGIN_BOTTOM) {
        doc.addPage();
        registerPage('Targeted Weak-Area Solved Practice Set');
        y = MARGIN_TOP + 5;
      }
      doc.text(sl, MARGIN_X + 4, y);
      y += sl.length * 4.1 + 0.8;
    }
    y += 1.2;

    const trickBoxH = trickLines.length * 4.1 + 4;
    if (y + trickBoxH > PAGE_H - MARGIN_BOTTOM) {
      doc.addPage();
      registerPage('Targeted Weak-Area Solved Practice Set');
      y = MARGIN_TOP + 5;
    }
    doc.setFillColor(...COLORS.amberBg);
    doc.setDrawColor(253, 230, 138);
    doc.roundedRect(MARGIN_X + 2, y, CONTENT_W - 4, trickBoxH, 1.2, 1.2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(...COLORS.amber);
    doc.text(trickLines, MARGIN_X + 5, y + 4.1);
    y += trickBoxH + 3.5;

    doc.setDrawColor(...COLORS.border);
    doc.line(MARGIN_X, y, PAGE_W - MARGIN_X, y);
    y += 5;
  }

  report('Finalizing Recovery PDF', 96, 'Stamping page numbers and headers...');
  await yieldTick();

  const totalPages = doc.getNumberOfPages();
  for (let p = 2; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.25);
    doc.line(MARGIN_X, 13, PAGE_W - MARGIN_X, 13);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(...COLORS.muted);
    doc.text('RRB MATH 2025-2026  |  WEAK-AREA RECOVERY PLAN', MARGIN_X, 10.5);

    doc.setFont('helvetica', 'normal');
    doc.text(pageHeaderContext.get(p) || '', PAGE_W - MARGIN_X, 10.5, { align: 'right' });

    doc.line(MARGIN_X, PAGE_H - 13, PAGE_W - MARGIN_X, PAGE_H - 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.muted);
    doc.text(
      sanitize(`Prepared for ${learnerName || 'RRB Aspirant'} | ${todayStr}`),
      MARGIN_X,
      PAGE_H - 8.5
    );
    doc.setFont('courier', 'bold');
    doc.setTextColor(...COLORS.ink);
    doc.text(`Page ${p} of ${totalPages}`, PAGE_W - MARGIN_X, PAGE_H - 8.5, { align: 'right' });
  }

  const filename = 'RRB_Math_2025_2026_Weak_Area_Recovery_7Day_Plan.pdf';
  report('Saving PDF File', 100, `Downloading ${filename} (${totalPages} pages)...`);
  await yieldTick();
  doc.save(filename);

  return {
    pageCount: totalPages,
    questionCount: drillQuestions.length,
    filename,
  };
}
