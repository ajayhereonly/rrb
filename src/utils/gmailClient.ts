import { AppLanguage, DailyStudyLog, UserPreferences } from '../types/exam';
import { getCachedGmailToken, signInWithGooglePopup } from '../firebase';

export interface DailyEmailDraft {
  to: string;
  subject: string;
  htmlBody: string;
  plainPreview: string;
  targetExamLabel: string;
  daysLeft: number;
  todayBlocks: { time: string; title: string; durationMin: number }[];
}

export const TARGET_EXAM_PRESETS = [
  {
    id: 'rrb-ntpc-ug-2027',
    name: 'RRB NTPC UG CBT-1 (CEN 07/2026)',
    hiName: 'RRB NTPC स्नातक-पूर्व CBT-1 (CEN 07/2026)',
    date: '2027-01-02',
    track: 'rrb' as const,
  },
  {
    id: 'rrb-alp-2027',
    name: 'RRB ALP CBT-1 / CBT-2 (Next Cycle)',
    hiName: 'RRB ALP CBT-1 / CBT-2 (आगामी चक्र)',
    date: '2027-02-15',
    track: 'rrb' as const,
  },
  {
    id: 'rrb-group-d-2027',
    name: 'RRB Group D Level-1 CBT',
    hiName: 'RRB ग्रुप-D लेवल-1 CBT',
    date: '2027-03-10',
    track: 'rrb' as const,
  },
  {
    id: 'reet-l2-2027',
    name: 'REET Level 2 (Math & Science)',
    hiName: 'REET लेवल-2 (गणित एवं विज्ञान)',
    date: '2027-02-22',
    track: 'rajasthan' as const,
  },
  {
    id: 'rpsc-2nd-grade-2027',
    name: 'RPSC 2nd Grade Senior Teacher',
    hiName: 'RPSC 2nd ग्रेड वरिष्ठ अध्यापक',
    date: '2027-04-12',
    track: 'rajasthan' as const,
  },
  {
    id: 'rsmssb-cet-grad-2027',
    name: 'RSMSSB CET (Graduation Level)',
    hiName: 'RSMSSB CET (स्नातक स्तर)',
    date: '2027-01-24',
    track: 'rajasthan' as const,
  },
];

export function computeDaysUntil(dateStr: string): number {
  const target = new Date(`${dateStr}T09:00:00`);
  const now = new Date();
  const diffMs = target.getTime() - now.getTime();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

export function getDefaultRoutineBlocks(lang: AppLanguage, targetExamId: string) {
  const isRajasthan =
    targetExamId.includes('reet') ||
    targetExamId.includes('rpsc') ||
    targetExamId.includes('cet');

  if (isRajasthan) {
    return [
      {
        id: 'block-1',
        time: '06:30 – 07:30',
        title: lang === 'hi' ? 'राजस्थान GK व मासिक करंट अफेयर्स रिवीजन' : 'Rajasthan GK & Monthly Current Affairs Capsule',
        durationMin: 60,
        subjectHint: 'raj-gk',
      },
      {
        id: 'block-2',
        time: '09:00 – 10:30',
        title: lang === 'hi' ? 'गणित एवं विज्ञान (REET L2 / 2nd ग्रेड) कॉन्सेप्ट अभ्यास' : 'Math & Science (REET L2 / 2nd Grade) Concept-Mastery Drill',
        durationMin: 90,
        subjectHint: 'raj-math-sci',
      },
      {
        id: 'block-3',
        time: '14:00 – 15:00',
        title: lang === 'hi' ? 'बाल विकास (CDP), मनोविज्ञान एवं RTE 2009' : 'CDP, Educational Psychology & RTE Act 2009',
        durationMin: 60,
        subjectHint: 'raj-cdp',
      },
      {
        id: 'block-4',
        time: '17:30 – 18:30',
        title: lang === 'hi' ? 'CET कंप्यूटर ICT, हिंदी व अंग्रेजी व्याकरण' : 'CET Reasoning, ICT, Hindi & English Practice',
        durationMin: 60,
        subjectHint: 'raj-cet-lang',
      },
      {
        id: 'block-5',
        time: '20:30 – 21:30',
        title: lang === 'hi' ? 'समयबद्ध मॉक टेस्ट + गलत प्रश्नों का विश्लेषण' : 'Timed Mock Test + Mistake & Formula Review',
        durationMin: 60,
        subjectHint: 'combined',
      },
    ];
  }

  return [
    {
      id: 'block-1',
      time: '06:30 – 07:30',
      title: lang === 'hi' ? 'मासिक करंट अफेयर्स + NCERT विज्ञान रिवीजन' : 'Monthly Current Affairs + NCERT Science Revision',
      durationMin: 60,
      subjectHint: 'gs',
    },
    {
      id: 'block-2',
      time: '09:00 – 10:30',
      title: lang === 'hi' ? 'RRB गणित 2023–26 PYQ (कॉन्सेप्ट-मास्टरी लूप)' : 'RRB Math 2023–26 PYQ Drill (Concept-Mastery Loop)',
      durationMin: 90,
      subjectHint: 'math',
    },
    {
      id: 'block-3',
      time: '14:00 – 15:00',
      title: lang === 'hi' ? 'तर्कशक्ति (Reasoning) स्पीड प्रैक्टिस (25 प्रश्न)' : 'Reasoning Speed Drill (Series, Coding, Syllogism)',
      durationMin: 60,
      subjectHint: 'reasoning',
    },
    {
      id: 'block-4',
      time: '17:30 – 18:30',
      title: lang === 'hi' ? 'कमज़ोर अध्याय सुधार + शॉर्टकट सूत्र रिवीजन' : 'Weak Chapter Remediation + Formula Sheet Recall',
      durationMin: 60,
      subjectHint: 'math',
    },
    {
      id: 'block-5',
      time: '20:30 – 21:30',
      title: lang === 'hi' ? 'संयुक्त 3-विषय RRB CBT मॉक टेस्ट' : 'Combined 3-Subject RRB CBT Timed Mock',
      durationMin: 60,
      subjectHint: 'combined',
    },
  ];
}

export function buildDailyTargetEmailDraft(params: {
  userEmail: string;
  userName: string;
  preferences: UserPreferences;
  yesterdayLog: DailyStudyLog | null;
  weakChapterNames: string[];
}): DailyEmailDraft {
  const { userEmail, userName, preferences, yesterdayLog, weakChapterNames } = params;
  const lang = preferences.language;
  const preset = TARGET_EXAM_PRESETS.find((p) => p.id === preferences.targetExamId);
  const targetExamLabel = preset
    ? lang === 'hi'
      ? preset.hiName
      : preset.name
    : `RRB NTPC UG CBT-1 (${preferences.targetExamDate})`;

  const daysLeft = computeDaysUntil(preferences.targetExamDate);
  const blocks = getDefaultRoutineBlocks(lang, preferences.targetExamId);
  const todayFormatted = new Date().toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const yesterdayAcc =
    yesterdayLog && yesterdayLog.questionsSolved > 0
      ? Math.round((yesterdayLog.correctAnswers / yesterdayLog.questionsSolved) * 100)
      : 0;

  const subject =
    lang === 'hi'
      ? `दैनिक अध्ययन लक्ष्य (${todayFormatted}) — ${targetExamLabel} (${daysLeft} दिन शेष)`
      : `Daily Study Target (${todayFormatted}) — ${targetExamLabel} (${daysLeft} days left)`;

  const focusList =
    weakChapterNames.length > 0
      ? weakChapterNames.slice(0, 3).join(', ')
      : lang === 'hi'
        ? 'Number System, Syllogism & Current Affairs 2026'
        : 'Number System, Syllogism & Current Affairs 2026';

  const yesterdayHtml = yesterdayLog && (yesterdayLog.questionsSolved > 0 || yesterdayLog.studyMinutes > 0)
    ? `
      <div style="background:#EEF2FF;border-left:4px solid #4338CA;padding:14px 16px;border-radius:8px;margin-bottom:18px;">
        <h3 style="margin:0 0 8px 0;color:#1E1B4B;font-size:15px;">${lang === 'hi' ? 'कल आपने जो सीखा (रिकैप)' : 'What You Learned Yesterday'}</h3>
        <p style="margin:0;color:#334155;font-size:14px;line-height:1.6;">
          <strong>${yesterdayLog.questionsSolved}</strong> ${lang === 'hi' ? 'प्रश्न हल किए' : 'questions solved'} ·
          <strong>${yesterdayAcc}%</strong> ${lang === 'hi' ? 'सटीकता' : 'accuracy'} ·
          <strong>${yesterdayLog.studyMinutes} min</strong> ${lang === 'hi' ? 'अध्ययन' : 'studied'}
        </p>
        ${
          yesterdayLog.conceptsMastered.length > 0
            ? `<p style="margin:6px 0 0 0;color:#059669;font-size:13px;"><strong>${lang === 'hi' ? 'पक्के किए गए कॉन्सेप्ट:' : 'Concepts Mastered:'}</strong> ${yesterdayLog.conceptsMastered.slice(0, 6).join(', ')}</p>`
            : ''
        }
      </div>`
    : `
      <div style="background:#F8FAFC;border:1px solid #E2E8F0;padding:12px 16px;border-radius:8px;margin-bottom:18px;">
        <p style="margin:0;color:#475569;font-size:13px;">${
          lang === 'hi'
            ? 'नई शुरुआत! आज का पहला मॉक टेस्ट या कॉन्सेप्ट-मास्टरी अभ्यास पूरा करें ताकि कल आपका रिकैप तैयार हो सके।'
            : 'Fresh start! Complete your first practice session or mock test today so your daily learning recap begins tracking automatically.'
        }</p>
      </div>`;

  const blocksHtml = blocks
    .map(
      (b) => `
      <tr>
        <td style="padding:8px 10px;border-bottom:1px solid #E2E8F0;font-family:monospace;font-size:12px;color:#4338CA;white-space:nowrap;">${b.time}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #E2E8F0;font-size:13px;color:#0F172A;">${b.title}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #E2E8F0;font-size:12px;color:#64748B;text-align:right;">${b.durationMin}m</td>
      </tr>`
    )
    .join('');

  const htmlBody = `
  <div style="font-family:'Segoe UI',Arial,sans-serif;max-width:620px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:12px;overflow:hidden;">
    <div style="background:#1E1B4B;color:#FFFFFF;padding:20px 24px;">
      <div style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#A5B4FC;">ParikshaPrep Pro · Daily Study Dispatch</div>
      <h2 style="margin:6px 0 4px 0;font-size:20px;">${lang === 'hi' ? `नमस्ते ${userName}, आज का लक्ष्य तैयार है!` : `Good morning ${userName}, here is today’s target!`}</h2>
      <div style="font-size:13px;color:#E0E7FF;">${targetExamLabel} · <strong>${daysLeft} ${lang === 'hi' ? 'दिन शेष' : 'days left'}</strong> · ${lang === 'hi' ? 'दैनिक लक्ष्य:' : 'Daily Goal:'} ${preferences.dailyGoalQuestions} Qs / ${preferences.dailyGoalMinutes} min</div>
    </div>
    <div style="padding:20px 24px;">
      ${yesterdayHtml}
      <h3 style="margin:0 0 8px 0;color:#0F172A;font-size:15px;">${lang === 'hi' ? 'आज के प्रमुख फोकस अध्याय' : 'Priority Weak Chapters Today'}</h3>
      <p style="margin:0 0 16px 0;color:#4338CA;font-weight:600;font-size:14px;">${focusList}</p>
      <h3 style="margin:0 0 8px 0;color:#0F172A;font-size:15px;">${lang === 'hi' ? 'आज का टाइमटेबल' : 'Today’s Routine Timetable'}</h3>
      <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">${blocksHtml}</table>
      <p style="margin:12px 0 0 0;font-size:12px;color:#64748B;">Stay consistent — every concept mastered today builds your final merit rank.</p>
    </div>
  </div>`;

  const plainPreview = `${targetExamLabel} (${daysLeft} days left) · Goal: ${preferences.dailyGoalQuestions} Qs / ${preferences.dailyGoalMinutes} min · Focus: ${focusList}`;

  return {
    to: userEmail,
    subject,
    htmlBody,
    plainPreview,
    targetExamLabel,
    daysLeft,
    todayBlocks: blocks,
  };
}

function encodeBase64UrlUtf8(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Sends a confirmed daily target email via the user's own Gmail account (gmail.send scope).
 * MUST ONLY be called after the user clicks explicit confirmation in the preview modal.
 */
export async function sendConfirmedDailyEmailViaGmail(
  draft: DailyEmailDraft
): Promise<{ messageId: string }> {
  let token = getCachedGmailToken();
  if (!token) {
    const authRes = await signInWithGooglePopup(true);
    token = authRes.gmailAccessToken;
  }
  if (!token) {
    throw new Error(
      'Gmail permission token not granted. Please click "Authorize & Send" and allow Gmail sending.'
    );
  }

  const encodedSubject = `=?UTF-8?B?${btoa(
    Array.from(new TextEncoder().encode(draft.subject), (b) => String.fromCharCode(b)).join('')
  )}?=`;

  const rawMessage = [
    `To: ${draft.to}`,
    `Subject: ${encodedSubject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/html; charset="UTF-8"',
    '',
    draft.htmlBody,
  ].join('\r\n');

  const raw = encodeBase64UrlUtf8(rawMessage);

  const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw }),
  });

  if (response.status === 401 || response.status === 403) {
    // Re-prompt consent once if token expired
    const retryAuth = await signInWithGooglePopup(true);
    if (!retryAuth.gmailAccessToken) {
      throw new Error('Gmail authorization expired. Please approve Gmail sending access.');
    }
    const retryRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${retryAuth.gmailAccessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ raw }),
    });
    if (!retryRes.ok) {
      const errBody = await retryRes.text();
      throw new Error(`Gmail API error (${retryRes.status}): ${errBody.slice(0, 160)}`);
    }
    const retryJson = await retryRes.json();
    return { messageId: retryJson.id || 'sent' };
  }

  if (!response.ok) {
    const errBody = await response.text();
    throw new Error(`Gmail API error (${response.status}): ${errBody.slice(0, 160)}`);
  }

  const json = await response.json();
  return { messageId: json.id || 'sent' };
}
