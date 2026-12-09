import {
  DifficultyLevel,
  ExamName,
  ExamTrack,
  MathQuestion,
  SubjectId,
} from '../types/exam';
import { HindiTranslationPayload } from './i18n';

const LS_HINDI_CACHE_KEY = 'parikshaprep_hi_cache_v1';

export function loadHindiCache(): Record<string, HindiTranslationPayload> {
  try {
    const raw = window.localStorage.getItem(LS_HINDI_CACHE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, HindiTranslationPayload>;
  } catch {
    return {};
  }
}

export function saveHindiCache(cache: Record<string, HindiTranslationPayload>): void {
  try {
    // Keep cache bounded to 300 most recent entries
    const entries = Object.entries(cache).slice(-300);
    window.localStorage.setItem(LS_HINDI_CACHE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Ignore storage quota errors
  }
}

export async function generateSimilarAiQuestion(
  sourceQuestion: MathQuestion,
  chapterName?: string
): Promise<MathQuestion> {
  const response = await fetch('/api/ai/similar-question', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sourceQuestion: {
        ...sourceQuestion,
        chapterName: chapterName || sourceQuestion.chapterId,
      },
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: 'AI generation failed' }));
    throw new Error(err.error || 'Could not generate a similar practice question.');
  }

  const data = await response.json();
  return data.question as MathQuestion;
}

export async function generateAiQuestionBatch(params: {
  examTrack: ExamTrack;
  examName: ExamName;
  subject: SubjectId;
  chapterId: string;
  chapterName: string;
  difficulty: DifficultyLevel;
  count: number;
  topicHint?: string;
}): Promise<MathQuestion[]> {
  const response = await fetch('/api/ai/generate-questions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: 'AI batch generation failed' }));
    throw new Error(err.error || 'Could not generate AI questions.');
  }

  const data = await response.json();
  return (data.questions || []) as MathQuestion[];
}

export async function translateQuestionsBatchToHindi(
  questions: MathQuestion[]
): Promise<Record<string, HindiTranslationPayload>> {
  const toTranslate = questions.filter((q) => !q.hiQuestionText).slice(0, 8);
  if (toTranslate.length === 0) return {};

  const response = await fetch('/api/ai/translate-hindi', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      questions: toTranslate.map((q) => ({
        id: q.id,
        questionText: q.questionText,
        options: q.options,
        stepByStep: q.stepByStep,
        shortcutTrick: q.shortcutTrick,
      })),
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: 'Translation failed' }));
    throw new Error(err.error || 'Could not translate questions to Hindi.');
  }

  const data = await response.json();
  const out: Record<string, HindiTranslationPayload> = {};
  for (const item of data.translations || []) {
    if (item?.id && item?.hiQuestionText && Array.isArray(item.hiOptions) && item.hiOptions.length === 4) {
      out[item.id] = {
        hiQuestionText: item.hiQuestionText,
        hiOptions: item.hiOptions as [string, string, string, string],
        hiStepByStep: Array.isArray(item.hiStepByStep) ? item.hiStepByStep : [],
        hiShortcutTrick: item.hiShortcutTrick || '',
      };
    }
  }
  return out;
}
