import React, { useMemo, useState } from 'react';
import { Loader2, Play, Save, Sparkles, X } from 'lucide-react';
import {
  getChaptersBySubject,
  getDefaultSubjectForTrack,
  getExamsByTrack,
  getSubjectsByTrack,
} from '../data';
import {
  DifficultyLevel,
  ExamName,
  ExamTrack,
  MathQuestion,
  SubjectId,
  TestLaunchConfig,
} from '../types/exam';
import { useStudyStore } from '../context/StudyStoreContext';
import { generateAiQuestionBatch } from '../utils/aiClient';
import { estimateExamTimeSec } from '../utils/testBuilder';

interface AiGeneratorModalProps {
  open: boolean;
  initialTrack: ExamTrack;
  initialSubject: SubjectId;
  onClose: () => void;
  onLaunchPractice: (config: TestLaunchConfig) => void;
}

export const AiGeneratorModal: React.FC<AiGeneratorModalProps> = ({
  open,
  initialTrack,
  initialSubject,
  onClose,
  onLaunchPractice,
}) => {
  const { preferences, saveAiQuestions } = useStudyStore();
  const lang = preferences.language;

  const [track, setTrack] = useState<ExamTrack>(initialTrack);
  const [subject, setSubject] = useState<SubjectId>(initialSubject);
  const subjects = useMemo(() => getSubjectsByTrack(track), [track]);
  const chapters = useMemo(() => getChaptersBySubject(subject, track), [subject, track]);
  const exams = useMemo(() => getExamsByTrack(track), [track]);

  const [examName, setExamName] = useState<ExamName>(exams[0]);
  const [chapterId, setChapterId] = useState<string>(chapters[0]?.id || 'number-system');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('Moderate');
  const [count, setCount] = useState<number>(5);
  const [topicHint, setTopicHint] = useState<string>('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generated, setGenerated] = useState<MathQuestion[]>([]);
  const [savedNotice, setSavedNotice] = useState(false);

  if (!open) return null;

  const handleTrackSwitch = (nextTrack: ExamTrack) => {
    setTrack(nextTrack);
    const defSubj = getDefaultSubjectForTrack(nextTrack);
    setSubject(defSubj);
    const nextExams = getExamsByTrack(nextTrack);
    setExamName(nextExams[0]);
    const nextChs = getChaptersBySubject(defSubj, nextTrack);
    setChapterId(nextChs[0]?.id || '');
  };

  const handleSubjectSwitch = (nextSubj: SubjectId) => {
    setSubject(nextSubj);
    const nextChs = getChaptersBySubject(nextSubj, track);
    setChapterId(nextChs[0]?.id || '');
  };

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    setSavedNotice(false);
    const chObj = chapters.find((c) => c.id === chapterId) || chapters[0];
    try {
      const batch = await generateAiQuestionBatch({
        examTrack: track,
        examName,
        subject,
        chapterId: chObj?.id || chapterId,
        chapterName: chObj?.name || 'General Practice',
        difficulty,
        count,
        topicHint: topicHint.trim() || undefined,
      });
      setGenerated(batch);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate AI questions.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveToCloud = async () => {
    if (generated.length === 0) return;
    await saveAiQuestions(generated);
    setSavedNotice(true);
  };

  const handleStartPractice = () => {
    if (generated.length === 0) return;
    const chObj = chapters.find((c) => c.id === chapterId);
    const config: TestLaunchConfig = {
      id: `ai-custom-${Date.now()}`,
      examTrack: track,
      subjectScope: subject,
      title: `AI Custom Practice — ${chObj?.shortName || examName}`,
      subtitle: `${generated.length} fresh bilingual AI-generated ${difficulty} MCQs with Concept-Mastery Loop enabled.`,
      difficultyTier: difficulty === 'Easy' ? 'Easy' : difficulty === 'Challenging' ? 'Hard' : 'Medium',
      mode: 'practice',
      chapterScope: chObj?.name || examName,
      chapterIds: chObj ? [chObj.id] : [],
      customQuestions: generated,
      questionCount: generated.length,
      timeLimitSec: estimateExamTimeSec(generated.length, 'Medium', subject),
      adaptiveMasteryLoop: true,
    };
    onClose();
    onLaunchPractice(config);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-surface text-ink border border-hairline rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-hairline flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-brand-soft text-brand flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-ink">
                {lang === 'hi' ? 'AI द्वारा नए अभ्यास प्रश्न बनाएँ' : 'Generate Fresh AI Practice Questions'}
              </h2>
              <p className="text-xs text-muted">
                {lang === 'hi'
                  ? 'द्विभाषी (English + हिन्दी) व्याख्या एवं शॉर्टकट ट्रिक सहित'
                  : 'Bilingual EN + HI MCQs with step-by-step solutions & exam shortcuts'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-hairline flex items-center justify-center text-secondary hover:text-ink cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Exam Track Switch */}
          <div className="grid grid-cols-2 gap-2">
            {(['rrb', 'rajasthan'] as const).map((tr) => (
              <button
                key={tr}
                type="button"
                onClick={() => handleTrackSwitch(tr)}
                className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  track === tr
                    ? 'bg-brand text-white border-brand'
                    : 'bg-surface-muted/50 text-secondary border-hairline hover:text-ink'
                }`}
              >
                {tr === 'rrb'
                  ? lang === 'hi'
                    ? 'RRB रेलवे (2023–26)'
                    : 'RRB Railways (2023–26)'
                  : lang === 'hi'
                    ? 'राजस्थान (REET / 2nd ग्रेड / CET)'
                    : 'Rajasthan (REET / 2nd Gr / CET)'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-muted mb-1">
                {lang === 'hi' ? 'परीक्षा' : 'Target Exam'}
              </label>
              <select
                value={examName}
                onChange={(e) => setExamName(e.target.value as ExamName)}
                className="w-full px-3 py-2 rounded-lg border border-hairline bg-surface text-xs text-ink"
              >
                {exams.map((ex) => (
                  <option key={ex} value={ex}>
                    {ex}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-muted mb-1">
                {lang === 'hi' ? 'विषय' : 'Subject'}
              </label>
              <select
                value={subject}
                onChange={(e) => handleSubjectSwitch(e.target.value as SubjectId)}
                className="w-full px-3 py-2 rounded-lg border border-hairline bg-surface text-xs text-ink"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {lang === 'hi' ? s.hiName : s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-muted mb-1">
                {lang === 'hi' ? 'अध्याय' : 'Chapter'}
              </label>
              <select
                value={chapterId}
                onChange={(e) => setChapterId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-hairline bg-surface text-xs text-ink"
              >
                {chapters.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {lang === 'hi' && ch.hiName ? ch.hiName : ch.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-muted mb-1">
                  {lang === 'hi' ? 'स्तर' : 'Difficulty'}
                </label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                  className="w-full px-2.5 py-2 rounded-lg border border-hairline bg-surface text-xs text-ink"
                >
                  <option value="Easy">Easy</option>
                  <option value="Moderate">Moderate</option>
                  <option value="Challenging">Hard</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-muted mb-1">
                  {lang === 'hi' ? 'प्रश्नों की संख्या' : 'Count'}
                </label>
                <select
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-lg border border-hairline bg-surface text-xs text-ink"
                >
                  <option value={3}>3 Qs</option>
                  <option value={5}>5 Qs</option>
                  <option value={8}>8 Qs</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-muted mb-1">
              {lang === 'hi'
                ? 'विशिष्ट टॉपिक या माह (वैकल्पिक — जैसे "Train crossing platform" या "Nov 2026 Rajasthan CA")'
                : 'Specific Sub-Topic or Current Affairs Month (optional)'}
            </label>
            <input
              type="text"
              value={topicHint}
              onChange={(e) => setTopicHint(e.target.value)}
              placeholder={
                lang === 'hi'
                  ? 'उदा. चक्रवृद्धि ब्याज किस्तें, RTE धाराएँ, या दिसंबर 2026 करंट अफेयर्स'
                  : 'e.g. CI Installments, RTE Act Sections, or Dec 2026 Current Affairs'
              }
              className="w-full px-3 py-2 rounded-lg border border-hairline bg-surface text-xs text-ink"
            />
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => void handleGenerate()}
            className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-brand text-white text-xs font-semibold flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>
                  {lang === 'hi'
                    ? `${count} नए द्विभाषी AI प्रश्न बन रहे हैं...`
                    : `Generating ${count} verified bilingual AI questions...`}
                </span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>
                  {lang === 'hi' ? `${count} AI प्रश्न जनरेट करें` : `Generate ${count} AI Questions`}
                </span>
              </>
            )}
          </button>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {generated.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-hairline">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-accent">
                  {lang === 'hi'
                    ? `${generated.length} नए प्रश्न तैयार हैं!`
                    : `${generated.length} fresh AI questions ready!`}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleSaveToCloud()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-hairline bg-surface text-xs font-semibold text-secondary hover:text-ink cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5 text-brand" />
                    {savedNotice
                      ? lang === 'hi'
                        ? 'क्लाउड में सेव हो गया'
                        : 'Saved to Cloud Bank'
                      : lang === 'hi'
                        ? 'क्लाउड बैंक में सेव करें'
                        : 'Save to Cloud Bank'}
                  </button>
                  <button
                    type="button"
                    onClick={handleStartPractice}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-accent text-white text-xs font-semibold hover:opacity-95 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    {lang === 'hi' ? 'अभी अभ्यास शुरू करें' : 'Practice Now'}
                  </button>
                </div>
              </div>

              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {generated.map((q, idx) => (
                  <div
                    key={q.id}
                    className="p-3 rounded-xl border border-hairline bg-surface-muted/40 text-xs"
                  >
                    <div className="text-[11px] font-semibold text-muted mb-1">
                      Q{idx + 1} · {q.subTopic} · {q.difficulty}
                    </div>
                    <p className="text-ink font-medium leading-relaxed">
                      {lang === 'hi' && q.hiQuestionText ? q.hiQuestionText : q.questionText}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
