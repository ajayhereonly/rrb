import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const GEMINI_MODEL = 'gemini-4-hydrogen';

function createAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const QUESTION_ITEM_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    subTopic: { type: Type.STRING },
    questionText: { type: Type.STRING },
    options: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    correctIndex: { type: Type.INTEGER },
    stepByStep: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    shortcutTrick: { type: Type.STRING },
    formula: { type: Type.STRING },
    hiQuestionText: { type: Type.STRING },
    hiOptions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    hiStepByStep: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    hiShortcutTrick: { type: Type.STRING },
  },
  required: [
    'subTopic',
    'questionText',
    'options',
    'correctIndex',
    'stepByStep',
    'shortcutTrick',
    'formula',
    'hiQuestionText',
    'hiOptions',
    'hiStepByStep',
    'hiShortcutTrick',
  ],
};

function sanitizeGeneratedQuestion(raw: Record<string, unknown>, fallback: {
  id: string;
  examTrack: 'rrb' | 'rajasthan';
  subject: string;
  chapterId: string;
  exam: string;
  year: number;
  difficulty: 'Easy' | 'Moderate' | 'Challenging';
  subTopic: string;
}) {
  const opts = Array.isArray(raw.options) && raw.options.length === 4
    ? raw.options.map((o) => String(o).slice(0, 280)) as [string, string, string, string]
    : ['Option A', 'Option B', 'Option C', 'Option D'] as [string, string, string, string];

  const hiOpts = Array.isArray(raw.hiOptions) && raw.hiOptions.length === 4
    ? raw.hiOptions.map((o) => String(o).slice(0, 280)) as [string, string, string, string]
    : undefined;

  const rawIdx = Number(raw.correctIndex);
  const correctIndex = (rawIdx >= 0 && rawIdx <= 3 ? Math.floor(rawIdx) : 0) as 0 | 1 | 2 | 3;

  const steps = Array.isArray(raw.stepByStep) && raw.stepByStep.length > 0
    ? raw.stepByStep.slice(0, 10).map((s) => String(s).slice(0, 400))
    : ['Apply the core concept step by step to arrive at the verified option.'];

  const hiSteps = Array.isArray(raw.hiStepByStep) && raw.hiStepByStep.length > 0
    ? raw.hiStepByStep.slice(0, 10).map((s) => String(s).slice(0, 400))
    : undefined;

  return {
    id: fallback.id,
    examTrack: fallback.examTrack,
    subject: fallback.subject,
    chapterId: fallback.chapterId,
    subTopic: String(raw.subTopic || fallback.subTopic).slice(0, 110),
    exam: fallback.exam,
    stage: 'CBT' as const,
    examDate: 'AI Practice 2026',
    year: fallback.year,
    shift: 'Shift 1' as const,
    difficulty: fallback.difficulty,
    sourceType: 'ai-generated' as const,
    questionText: String(raw.questionText || '').slice(0, 1100),
    options: opts,
    correctIndex,
    stepByStep: steps,
    shortcutTrick: String(raw.shortcutTrick || 'Eliminate distractors and verify units.').slice(0, 550),
    formula: String(raw.formula || 'Core exam principle').slice(0, 380),
    hiQuestionText: raw.hiQuestionText ? String(raw.hiQuestionText).slice(0, 1400) : undefined,
    hiOptions: hiOpts,
    hiStepByStep: hiSteps,
    hiShortcutTrick: raw.hiShortcutTrick ? String(raw.hiShortcutTrick).slice(0, 750) : undefined,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // 1. Adaptive Concept-Mastery: Generate a brand-new similar question for a missed question
  app.post('/api/ai/similar-question', async (req: Request, res: Response) => {
    try {
      const { sourceQuestion, examTrack = 'rrb' } = req.body as {
        sourceQuestion?: {
          subject?: string;
          chapterId?: string;
          subTopic?: string;
          exam?: string;
          year?: number;
          difficulty?: 'Easy' | 'Moderate' | 'Challenging';
          questionText?: string;
          formula?: string;
        };
        examTrack?: 'rrb' | 'rajasthan';
      };

      if (!sourceQuestion?.questionText || !sourceQuestion?.chapterId) {
        return res.status(400).json({ error: 'sourceQuestion with questionText and chapterId is required.' });
      }

      const ai = createAiClient();
      const prompt = [
        `Create ONE brand-new competitive exam multiple-choice question that tests the EXACT SAME concept and sub-topic as the reference question below, with completely fresh numbers/values or a fresh parallel example so the student can verify they understood the solution.`,
        `Exam Track: ${examTrack === 'rajasthan' ? 'Rajasthan State Exams (REET Level 2 / RPSC 2nd Grade / RSMSSB CET Graduation)' : 'Indian Railways RRB (NTPC / ALP / Technician / JE / Group D)'}`,
        `Subject: ${sourceQuestion.subject || 'math'}`,
        `Sub-Topic: ${sourceQuestion.subTopic || 'Core Concept'}`,
        `Difficulty: ${sourceQuestion.difficulty || 'Moderate'}`,
        `Reference Formula/Rule: ${sourceQuestion.formula || 'Same concept'}`,
        `Reference Question: ${sourceQuestion.questionText}`,
        `CRITICAL RULES:`,
        `1. Verify every arithmetic step or factual claim carefully so the correct option at correctIndex (0, 1, 2, or 3) is 100% mathematically/factually accurate and matches the stepByStep solution.`,
        `2. Provide 4 distinct, realistic options.`,
        `3. Provide BOTH clean English fields AND accurate natural Devanagari Hindi translations (hiQuestionText, hiOptions, hiStepByStep, hiShortcutTrick).`,
      ].join('\n');

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            'You are an expert Indian competitive exam paper setter for RRB, REET Level 2, RPSC 2nd Grade, and RSMSSB CET. Always double-check calculations and facts before selecting correctIndex.',
          responseMimeType: 'application/json',
          responseSchema: QUESTION_ITEM_SCHEMA,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const parsed = JSON.parse((response.text || '{}').trim()) as Record<string, unknown>;
      const question = sanitizeGeneratedQuestion(parsed, {
        id: `ai_sim_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        examTrack: examTrack === 'rajasthan' ? 'rajasthan' : 'rrb',
        subject: String(sourceQuestion.subject || 'math'),
        chapterId: String(sourceQuestion.chapterId),
        exam: String(sourceQuestion.exam || (examTrack === 'rajasthan' ? 'REET Level 2' : 'RRB NTPC')),
        year: Number(sourceQuestion.year || 2026),
        difficulty: sourceQuestion.difficulty || 'Moderate',
        subTopic: String(sourceQuestion.subTopic || 'Concept Reinforcement'),
      });

      return res.json({ question });
    } catch (error) {
      console.error('Error in /api/ai/similar-question:', error);
      const msg = error instanceof Error ? error.message : 'Failed to generate similar question.';
      return res.status(500).json({ error: msg });
    }
  });

  // 2. On-Demand AI Practice Question Batch Generator
  app.post('/api/ai/generate-questions', async (req: Request, res: Response) => {
    try {
      const {
        examTrack = 'rrb',
        subject = 'math',
        chapterId = 'number-system',
        chapterName = 'Number System',
        examName = 'RRB NTPC',
        difficulty = 'Moderate',
        count = 5,
        topicHint = '',
      } = req.body as {
        examTrack?: 'rrb' | 'rajasthan';
        subject?: string;
        chapterId?: string;
        chapterName?: string;
        examName?: string;
        difficulty?: 'Easy' | 'Moderate' | 'Challenging';
        count?: number;
        topicHint?: string;
      };

      const safeCount = Math.min(8, Math.max(1, Number(count) || 5));
      const ai = createAiClient();

      const prompt = [
        `Generate ${safeCount} authentic, exam-grade multiple-choice practice questions modeled on recent PYQs.`,
        `Exam Track: ${examTrack === 'rajasthan' ? 'Rajasthan State Exams (REET Level 2 / RPSC 2nd Grade / RSMSSB CET Graduation)' : 'Indian Railways RRB CBT (2023–2026 pattern)'}`,
        `Target Exam: ${examName}`,
        `Subject: ${subject}`,
        `Chapter: ${chapterName}`,
        `Difficulty Level: ${difficulty}`,
        topicHint ? `Specific Focus / Month / Sub-Topic: ${topicHint}` : '',
        `CRITICAL RULES:`,
        `1. Every question must be distinct and factually/mathematically verified so options[correctIndex] matches the final answer in stepByStep.`,
        `2. Provide exactly 4 options per question, concise step-by-step solution, a practical exam-hall shortcut/memory trick, and key formula/fact.`,
        `3. Provide BOTH clean English fields AND natural Devanagari Hindi translations (hiQuestionText, hiOptions, hiStepByStep, hiShortcutTrick) for every question.`,
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            'You are a senior Indian competitive exam faculty author for RRB, REET Level 2, RPSC 2nd Grade, and RSMSSB CET Graduation. Output strictly verified MCQs in JSON.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: QUESTION_ITEM_SCHEMA,
          },
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const parsed = JSON.parse((response.text || '[]').trim()) as Array<Record<string, unknown>>;
      const ts = Date.now();
      const questions = (Array.isArray(parsed) ? parsed : []).slice(0, safeCount).map((raw, idx) =>
        sanitizeGeneratedQuestion(raw, {
          id: `ai_gen_${ts}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
          examTrack: examTrack === 'rajasthan' ? 'rajasthan' : 'rrb',
          subject,
          chapterId,
          exam: examName,
          year: 2026,
          difficulty,
          subTopic: topicHint || chapterName,
        })
      );

      return res.json({ questions });
    } catch (error) {
      console.error('Error in /api/ai/generate-questions:', error);
      const msg = error instanceof Error ? error.message : 'Failed to generate AI questions.';
      return res.status(500).json({ error: msg });
    }
  });

  // 3. Instant Hindi Translation Endpoint (with batching & strict JSON output)
  app.post('/api/ai/translate-hindi', async (req: Request, res: Response) => {
    try {
      const { items } = req.body as {
        items?: Array<{
          id: string;
          questionText: string;
          options: string[];
          stepByStep: string[];
          shortcutTrick: string;
        }>;
      };

      if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: 'items array is required.' });
      }

      const batch = items.slice(0, 6);
      const ai = createAiClient();

      const prompt = `Translate the following Indian competitive exam questions into natural, accurate exam-standard Devanagari Hindi (keeping numbers, math expressions, SI units, and chemical formulas intact). Return an array matching the exact IDs:\n${JSON.stringify(batch)}`;

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            'You are a bilingual English-to-Hindi translator for Indian Railways (RRB) and Rajasthan (REET/RPSC/CET) competitive exam papers. Keep numerical expressions and standard symbols accurate.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                hiQuestionText: { type: Type.STRING },
                hiOptions: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                hiStepByStep: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                hiShortcutTrick: { type: Type.STRING },
              },
              required: ['id', 'hiQuestionText', 'hiOptions', 'hiStepByStep', 'hiShortcutTrick'],
            },
          },
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const translations = JSON.parse((response.text || '[]').trim());
      return res.json({ translations: Array.isArray(translations) ? translations : [] });
    } catch (error) {
      console.error('Error in /api/ai/translate-hindi:', error);
      const msg = error instanceof Error ? error.message : 'Failed to translate questions.';
      return res.status(500).json({ error: msg });
    }
  });

  // Mount Vite middleware in dev (`tsx server.ts`) or serve built dist/ in production (`node server.ts`)
  const distPath = path.resolve(__dirname, 'dist');
  const hasBuiltDist = fs.existsSync(path.join(distPath, 'index.html'));
  const runningViaTsx =
    process.env.npm_lifecycle_event === 'dev' ||
    process.execArgv.some((arg) => arg.includes('tsx'));
  const useProductionStatic =
    process.env.NODE_ENV === 'production' ||
    (hasBuiltDist && !runningViaTsx);

  if (!useProductionStatic) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
