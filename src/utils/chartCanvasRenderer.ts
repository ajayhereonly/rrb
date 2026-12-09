import { getSubjectLabel } from '../data';
import { ChapterMeta, MathQuestion, SubjectId } from '../types/exam';
import { AnalyticsBundle } from './analytics';

const SUBJECT_TAG: Record<SubjectId, string> = {
  math: 'MATH',
  reasoning: 'REAS',
  gs: 'GS',
  'raj-gk': 'RAJ GK',
  'raj-cdp': 'CDP',
  'raj-math-sci': 'M&S',
  'raj-cet-lang': 'CET',
};

const SUBJECT_COLOR: Record<SubjectId, string> = {
  math: '#1D4ED8',
  reasoning: '#7C3AED',
  gs: '#0F766E',
  'raj-gk': '#D97706',
  'raj-cdp': '#9333EA',
  'raj-math-sci': '#059669',
  'raj-cet-lang': '#0284C7',
};

function createHiDpiCanvas(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  return { canvas, ctx };
}

function drawRoundedBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fill();
}

/**
 * Graph 1: Chapter-Wise Question Weightage Ranked Bar Chart (High-DPI PNG for PDF)
 */
export function renderChapterWeightageChartPng(analytics: AnalyticsBundle): string {
  const width = 920;
  const height = 560;
  const { canvas, ctx } = createHiDpiCanvas(width, height);
  const scopeLabel =
    analytics.subjectScope === 'all'
      ? 'Top 16 Chapters Across All 3 Subjects'
      : `${getSubjectLabel(analytics.subjectScope)} Chapter Weightage`;

  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, width - 1, height - 1);

  ctx.fillStyle = '#0F172A';
  ctx.font = '700 17px "Plus Jakarta Sans", Helvetica, Arial, sans-serif';
  ctx.fillText(`Figure 1. ${scopeLabel} (RRB 2025-2026)`, 24, 34);

  ctx.fillStyle = '#475569';
  ctx.font = '400 12px "DM Sans", Helvetica, Arial, sans-serif';
  ctx.fillText(
    `Ranked from highest to lowest contribution across ${analytics.totalQuestions} verified questions (${analytics.uniqueShiftCount} shifts covered)`,
    24,
    54
  );

  const isAllScope = analytics.subjectScope === 'all';
  const legendItems = isAllScope
    ? [
        { label: 'Mathematics', color: '#1D4ED8' },
        { label: 'Reasoning', color: '#7C3AED' },
        { label: 'General Studies', color: '#0F766E' },
      ]
    : [
        { label: 'Very High Yield', color: '#1D4ED8' },
        { label: 'High Yield', color: '#3B82F6' },
        { label: 'Medium Yield', color: '#64748B' },
      ];

  let lx = width - 350;
  for (const item of legendItems) {
    ctx.fillStyle = item.color;
    ctx.fillRect(lx, 24, 12, 12);
    ctx.fillStyle = '#334155';
    ctx.font = '500 11px "DM Sans", Helvetica, Arial, sans-serif';
    ctx.fillText(item.label, lx + 17, 34);
    lx += 114;
  }

  const items = analytics.chaptersByRank.filter((c) => c.count > 0).slice(0, 16);
  const maxVal = Math.max(...items.map((c) => c.count), 1);

  const labelAreaX = 24;
  const barStartX = 244;
  const barMaxWidth = 555;
  const startY = 76;
  const rowHeight = Math.min(28, (height - startY - 26) / Math.max(items.length, 1));
  const barHeight = Math.max(14, rowHeight - 9);

  const gridSteps = 5;
  ctx.font = '500 10px "IBM Plex Mono", monospace';
  for (let i = 0; i <= gridSteps; i++) {
    const gx = barStartX + (barMaxWidth * i) / gridSteps;
    ctx.strokeStyle = i === 0 ? '#CBD5E1' : '#F1F5F9';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(gx, startY - 6);
    ctx.lineTo(gx, startY + items.length * rowHeight);
    ctx.stroke();

    const tickVal = Math.round((maxVal * i) / gridSteps);
    ctx.fillStyle = '#64748B';
    ctx.textAlign = 'center';
    ctx.fillText(`${tickVal}`, gx, startY + items.length * rowHeight + 14);
  }
  ctx.textAlign = 'left';

  items.forEach((ch, idx) => {
    const y = startY + idx * rowHeight;
    const barW = Math.max(6, (ch.count / maxVal) * barMaxWidth);
    const barColor = isAllScope
      ? SUBJECT_COLOR[ch.subject]
      : ch.priorityTier === 'Very High'
        ? '#1D4ED8'
        : ch.priorityTier === 'High'
          ? '#3B82F6'
          : '#64748B';

    ctx.fillStyle = '#64748B';
    ctx.font = '600 10px "IBM Plex Mono", monospace';
    ctx.fillText(`${String(idx + 1).padStart(2, '0')}.`, labelAreaX, y + barHeight - 2);

    ctx.fillStyle = '#0F172A';
    ctx.font = '500 11.5px "DM Sans", Helvetica, Arial, sans-serif';
    const rawName = isAllScope ? `[${SUBJECT_TAG[ch.subject]}] ${ch.shortName}` : ch.shortName;
    const labelText = rawName.length > 24 ? `${rawName.slice(0, 23)}...` : rawName;
    ctx.fillText(labelText, labelAreaX + 26, y + barHeight - 2);

    drawRoundedBar(ctx, barStartX, y, barW, barHeight, 3, barColor);

    ctx.fillStyle = '#0F172A';
    ctx.font = '600 11px "IBM Plex Mono", monospace';
    ctx.fillText(`${ch.count} Qs (${ch.percentage}%)`, barStartX + barW + 10, y + barHeight - 2);
  });

  return canvas.toDataURL('image/png');
}

/**
 * Graph 2: Most Frequently Asked Specific Sub-Topics (High-DPI PNG for PDF)
 */
export function renderSubTopicHotspotsChartPng(analytics: AnalyticsBundle): string {
  const width = 920;
  const height = 430;
  const { canvas, ctx } = createHiDpiCanvas(width, height);
  const subjectTitle =
    analytics.subjectScope === 'all'
      ? 'All 3 Subjects'
      : getSubjectLabel(analytics.subjectScope);

  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, width - 1, height - 1);

  ctx.fillStyle = '#0F172A';
  ctx.font = '700 17px "Plus Jakarta Sans", Helvetica, Arial, sans-serif';
  ctx.fillText(`Figure 2. Top 12 Most Repeated Sub-Topics — ${subjectTitle} (2025-2026)`, 24, 34);

  ctx.fillStyle = '#475569';
  ctx.font = '400 12px "DM Sans", Helvetica, Arial, sans-serif';
  ctx.fillText(
    'Specific recurring question archetypes appearing across RRB ALP, NTPC, JE, Technician & Group D shifts',
    24,
    54
  );

  const items = analytics.topSubTopics.slice(0, 12);
  const maxVal = Math.max(...items.map((i) => i.count), 1);

  const barStartX = 385;
  const barMaxWidth = 415;
  const startY = 76;
  const rowHeight = 28;
  const barHeight = 16;

  items.forEach((st, idx) => {
    const y = startY + idx * rowHeight;
    const barW = Math.max(16, (st.count / maxVal) * barMaxWidth);
    const barColor = idx < 4 ? '#047857' : idx < 8 ? '#0F766E' : '#475569';

    ctx.fillStyle = '#0F172A';
    ctx.font = '600 11px "DM Sans", Helvetica, Arial, sans-serif';
    const topicTrim =
      st.subTopic.length > 32 ? `${st.subTopic.slice(0, 31)}...` : st.subTopic;
    ctx.fillText(`${String(idx + 1).padStart(2, '0')}. ${topicTrim}`, 24, y + 12);

    ctx.fillStyle = '#64748B';
    ctx.font = '400 10.5px "DM Sans", Helvetica, Arial, sans-serif';
    const chTag = `[${st.chapterShortName.slice(0, 17)}]`;
    ctx.fillText(chTag, 258, y + 12);

    drawRoundedBar(ctx, barStartX, y, barW, barHeight, 3, barColor);

    ctx.fillStyle = '#0F172A';
    ctx.font = '600 11px "IBM Plex Mono", monospace';
    ctx.fillText(`${st.count} Qs (${st.percentage}%)`, barStartX + barW + 10, y + 12);
  });

  return canvas.toDataURL('image/png');
}

/**
 * Graph 3: Exam-Wise Breakdown (Adapts cleanly to Math branches, All-3-Subjects, or 2025 vs 2026 split)
 */
export function renderExamCategoryMatrixPng(analytics: AnalyticsBundle): string {
  const width = 920;
  const height = 390;
  const { canvas, ctx } = createHiDpiCanvas(width, height);

  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, width - 1, height - 1);

  const isMath = analytics.subjectScope === 'math';
  const isAll = analytics.subjectScope === 'all';

  ctx.fillStyle = '#0F172A';
  ctx.font = '700 17px "Plus Jakarta Sans", Helvetica, Arial, sans-serif';
  ctx.fillText(
    isMath
      ? 'Figure 3. Exam-Wise Mathematics Domain Breakdown (2025 vs. 2026)'
      : isAll
        ? 'Figure 3. Exam-Wise 3-Subject Question Distribution (Math + Reasoning + GS)'
        : `Figure 3. Exam-Wise ${getSubjectLabel(analytics.subjectScope)} Distribution (2025 vs. 2026)`,
    24,
    34
  );

  ctx.fillStyle = '#475569';
  ctx.font = '400 12px "DM Sans", Helvetica, Arial, sans-serif';
  ctx.fillText(
    isMath
      ? 'Distribution of Commercial Arithmetic, Number System, Time & Motion, Advanced Math, and Statistics across each RRB Exam'
      : isAll
        ? 'Comparative coverage of Mathematics, Reasoning, and General Studies across all 5 major 2025-2026 RRB CBT examinations'
        : 'Year-wise 2025 vs. 2026 shift volume breakdown across RRB NTPC, ALP, Technician, JE, and Group D',
    24,
    54
  );

  type ExamSeriesKey =
    | 'commercialArithmetic'
    | 'numberSystemCore'
    | 'advancedMath'
    | 'timeMotion'
    | 'statisticsDi'
    | 'mathCount'
    | 'reasoningCount'
    | 'gsCount'
    | 'year2025'
    | 'year2026';

  const series: { key: ExamSeriesKey; label: string; color: string }[] = isMath
    ? [
        { key: 'commercialArithmetic', label: 'Commercial Arithmetic', color: '#1D4ED8' },
        { key: 'numberSystemCore', label: 'Number System & Core', color: '#0284C7' },
        { key: 'advancedMath', label: 'Advanced Math', color: '#047857' },
        { key: 'timeMotion', label: 'Time & Motion', color: '#B45309' },
        { key: 'statisticsDi', label: 'Statistics & DI', color: '#64748B' },
      ]
    : isAll
      ? [
          { key: 'mathCount', label: 'Mathematics', color: '#1D4ED8' },
          { key: 'reasoningCount', label: 'Reasoning', color: '#7C3AED' },
          { key: 'gsCount', label: 'General Studies', color: '#0F766E' },
        ]
      : [
          {
            key: 'year2025',
            label: '2025 RRB CBT Shifts',
            color: analytics.subjectScope === 'reasoning' ? '#7C3AED' : '#0F766E',
          },
          { key: 'year2026', label: '2026 RRB CBT Shifts', color: '#0284C7' },
        ];

  let lx = 24;
  for (const s of series) {
    ctx.fillStyle = s.color;
    ctx.fillRect(lx, 70, 11, 11);
    ctx.fillStyle = '#334155';
    ctx.font = '500 11px "DM Sans", Helvetica, Arial, sans-serif';
    ctx.fillText(s.label, lx + 16, 80);
    lx += ctx.measureText(s.label).width + 38;
  }

  const exams = analytics.examBreakdown.filter((e) => e.total > 0);
  const maxTotal = Math.max(...exams.map((e) => e.total), 1);

  const barStartX = 155;
  const barMaxWidth = 570;
  const startY = 108;
  const rowHeight = 52;
  const barHeight = 26;

  exams.forEach((ex, idx) => {
    const y = startY + idx * rowHeight;

    ctx.fillStyle = '#0F172A';
    ctx.font = '700 13px "Plus Jakarta Sans", Helvetica, Arial, sans-serif';
    ctx.fillText(ex.exam, 24, y + 13);

    ctx.fillStyle = '#64748B';
    ctx.font = '500 10.5px "IBM Plex Mono", monospace';
    ctx.fillText(`2025: ${ex.year2025} | 2026: ${ex.year2026}`, 24, y + 29);

    let cursorX = barStartX;
    for (const s of series) {
      const val = ex[s.key];
      if (val <= 0) continue;
      const segW = (val / maxTotal) * barMaxWidth;
      ctx.fillStyle = s.color;
      ctx.fillRect(cursorX, y + 2, segW, barHeight);

      if (segW >= 24) {
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '600 10.5px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${val}`, cursorX + segW / 2, y + 19);
        ctx.textAlign = 'left';
      }
      cursorX += segW;
    }

    ctx.fillStyle = '#0F172A';
    ctx.font = '700 12px "IBM Plex Mono", monospace';
    ctx.fillText(`${ex.total} Qs`, cursorX + 12, y + 19);
  });

  return canvas.toDataURL('image/png');
}

/**
 * Mini Chapter Sub-Topic Breakdown Chart (For Single-Chapter PDF Exports)
 */
export function renderChapterMiniChartPng(
  chapter: ChapterMeta,
  chapterQuestions: MathQuestion[]
): string {
  const width = 900;
  const height = 270;
  const { canvas, ctx } = createHiDpiCanvas(width, height);
  const subj = chapter.subject ?? 'math';
  const primaryBar = SUBJECT_COLOR[subj];
  const secondaryBar = subj === 'reasoning' ? '#A78BFA' : subj === 'gs' ? '#14B8A6' : '#3B82F6';

  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, width - 1, height - 1);

  ctx.fillStyle = '#0F172A';
  ctx.font = '700 15px "Plus Jakarta Sans", Helvetica, Arial, sans-serif';
  ctx.fillText(
    `Chapter ${String(chapter.order).padStart(2, '0')} Sub-Topic Frequency — ${chapter.name}`,
    20,
    30
  );

  const counts = new Map<string, number>();
  for (const q of chapterQuestions) {
    counts.set(q.subTopic, (counts.get(q.subTopic) || 0) + 1);
  }
  const entries = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 7);

  const maxVal = Math.max(...entries.map((e) => e[1]), 1);
  const barStartX = 330;
  const barMaxWidth = 450;
  const startY = 52;
  const rowHeight = 29;

  entries.forEach(([topic, count], idx) => {
    const y = startY + idx * rowHeight;
    const barW = Math.max(24, (count / maxVal) * barMaxWidth);

    ctx.fillStyle = '#0F172A';
    ctx.font = '500 11.5px "DM Sans", Helvetica, Arial, sans-serif';
    const label = topic.length > 38 ? `${topic.slice(0, 37)}...` : topic;
    ctx.fillText(label, 20, y + 13);

    drawRoundedBar(ctx, barStartX, y, barW, 17, 3, idx < 2 ? primaryBar : secondaryBar);

    const pct =
      chapterQuestions.length > 0 ? Math.round((count / chapterQuestions.length) * 100) : 0;
    ctx.fillStyle = '#0F172A';
    ctx.font = '600 11px "IBM Plex Mono", monospace';
    ctx.fillText(`${count} Qs (${pct}%)`, barStartX + barW + 10, y + 13);
  });

  return canvas.toDataURL('image/png');
}
