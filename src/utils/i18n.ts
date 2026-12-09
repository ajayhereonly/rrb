import { AppLanguage } from '../types/exam';

const DICT = {
  en: {
    brandName: 'ParikshaPrep Pro',
    brandTagline: 'RRB 2023–2026 & Rajasthan Exam Mastery',
    navTests: 'Mock Tests',
    navTimetable: 'Timetable',
    navCurrentAffairs: 'Current Affairs',
    navBank: 'Chapter Bank',
    navWeakness: 'Weaknesses',
    navPdf: 'PDF Studio',
    navSettings: 'Settings',
    trackRrb: 'RRB Railways (2023–26)',
    trackRajasthan: 'Rajasthan (REET L2 / 2nd Gr / CET)',
    mobileModeOn: 'Mobile View',
    mobileModeOff: 'Desktop View',
    signInWithGoogle: 'Continue with Google',
    signingIn: 'Signing in...',
    signOut: 'Sign Out',
    loginHeadline: 'Master RRB 2023–26, REET Level 2, 2nd Grade & CET in One Focused Workspace',
    loginSub: 'Sign in with Google to unlock your cloud-synced mock tests, adaptive concept-mastery practice, daily exam timetable, monthly current affairs, and daily Gmail study reminders.',
    loginFeature1Title: 'Complete 2023–2026 PYQ Archives',
    loginFeature1Desc: 'RRB NTPC, ALP, JE, Group D, Technician + Rajasthan REET L2 (Common & Math/Science), RPSC 2nd Grade & CET Graduation.',
    loginFeature2Title: 'Adaptive Concept-Mastery Loop + AI',
    loginFeature2Desc: 'Missed a question? Review the step-by-step solution and immediately practice a matching reinforcement question or generate fresh AI MCQs.',
    loginFeature3Title: 'Daily Timetable & Gmail Target Sync',
    loginFeature3Desc: 'Track your routine against the nearest RRB exam (Jan 2, 2027), review what you learned yesterday, and email today’s study plan to Gmail.',
    loginGateNote: 'Protected personal study workspace · Cloud-synced securely to your Google account.',
    settingsTitle: 'Appearance, Language & Exam Settings',
    settingsTheme: 'Color Theme Preset',
    settingsCustomColors: 'Custom Brand Colors',
    settingsFont: 'Typography Pairing',
    settingsLanguage: 'Website & Question Language',
    settingsMobile: 'Compact Mobile Mode',
    settingsMobileDesc: 'Shrinks question headers & stacks options tightly so questions + 4 options fit with minimal scroll on phones, with a bottom navigation bar.',
    settingsGoal: 'Nearest Target Exam & Daily Goal',
    close: 'Close',
    saveSettings: 'Save Changes',
    aiGenerateBtn: 'Generate AI Questions',
    yesterdayRecap: 'Yesterday’s Learning Recap',
    todayTarget: 'Today’s Study Target',
    emailToGmail: 'Preview & Email to Gmail',
    emailSentToday: 'Daily Target Emailed Today',
    conceptLoopOn: 'Concept-Mastery Loop: ON',
    conceptLoopOff: 'Concept-Mastery Loop: OFF',
    understoodPracticeSimilar: 'I Understood — Practice Similar Question Next',
    generatingSimilar: 'Generating similar concept question...',
    conceptMasteredBanner: 'Concept Mastered! Added to today’s learning log.',
    translateToHindi: 'Translate to Hindi',
    translating: 'Translating...',
  },
  hi: {
    brandName: 'परीक्षाप्रेप प्रो',
    brandTagline: 'RRB 2023–2026 एवं राजस्थान परीक्षा तैयारी मंच',
    navTests: 'मॉक टेस्ट',
    navTimetable: 'टाइमटेबल',
    navCurrentAffairs: 'करंट अफेयर्स',
    navBank: 'चैप्टर बैंक',
    navWeakness: 'कमज़ोरी प्लान',
    navPdf: 'PDF स्टूडियो',
    navSettings: 'सेटिंग्स',
    trackRrb: 'RRB रेलवे (2023–26)',
    trackRajasthan: 'राजस्थान (REET L2 / 2nd ग्रेड / CET)',
    mobileModeOn: 'मोबाइल मोड',
    mobileModeOff: 'डेस्कटॉप मोड',
    signInWithGoogle: 'Google से लॉगिन करें',
    signingIn: 'लॉगिन हो रहा है...',
    signOut: 'लॉग आउट',
    loginHeadline: 'RRB 2023–26, REET लेवल-2, 2nd ग्रेड व CET की संपूर्ण तैयारी एक ही स्थान पर',
    loginSub: 'अपने क्लाउड-सिंक मॉक टेस्ट, कॉन्सेप्ट-मास्टरी अभ्यास, दैनिक टाइमटेबल, मासिक करंट अफेयर्स और दैनिक Gmail टारगेट अनलॉक करने के लिए Google से साइन इन करें।',
    loginFeature1Title: '2023–2026 संपूर्ण PYQ संग्रह',
    loginFeature1Desc: 'RRB NTPC, ALP, JE, Group D, Technician + राजस्थान REET लेवल-2, RPSC 2nd ग्रेड और CET स्नातक के प्रामाणिक प्रश्न।',
    loginFeature2Title: 'कॉन्सेप्ट-मास्टरी लूप + AI प्रश्न',
    loginFeature2Desc: 'कोई प्रश्न गलत हुआ? हल समझें और तुरंत उसी प्रकार का अगला अभ्यास प्रश्न हल करें या AI से नए प्रश्न बनाएँ।',
    loginFeature3Title: 'दैनिक टाइमटेबल व Gmail लक्ष्य',
    loginFeature3Desc: 'आगामी RRB परीक्षा (2 जनवरी 2027) के अनुसार रूटीन ट्रैक करें, कल क्या सीखा वह देखें और आज का प्लान Gmail पर पाएँ।',
    loginGateNote: 'सुरक्षित व्यक्तिगत अध्ययन कार्यक्षेत्र · आपके Google खाते से क्लाउड-सिंक।',
    settingsTitle: 'थीम, फ़ॉन्ट, भाषा और परीक्षा सेटिंग्स',
    settingsTheme: 'कलर थीम चुनें',
    settingsCustomColors: 'कस्टम रंग चुनें',
    settingsFont: 'फ़ॉन्ट स्टाइल चुनें',
    settingsLanguage: 'वेबसाइट एवं प्रश्नों की भाषा',
    settingsMobile: 'कॉम्पैक्ट मोबाइल मोड',
    settingsMobileDesc: 'मोबाइल पर कम से कम स्क्रॉल में पूरा प्रश्न व चारों विकल्प दिखें, साथ ही नीचे आसान नेविगेशन बार मिले।',
    settingsGoal: 'आगामी लक्ष्य परीक्षा एवं दैनिक लक्ष्य',
    close: 'बंद करें',
    saveSettings: 'बदलाव सेव करें',
    aiGenerateBtn: 'AI से नए प्रश्न बनाएँ',
    yesterdayRecap: 'कल आपने जो सीखा (रिकैप)',
    todayTarget: 'आज का अध्ययन लक्ष्य',
    emailToGmail: 'प्रीव्यू देखें व Gmail पर भेजें',
    emailSentToday: 'आज का लक्ष्य Gmail पर भेजा जा चुका है',
    conceptLoopOn: 'कॉन्सेप्ट-मास्टरी लूप: चालू',
    conceptLoopOff: 'कॉन्सेप्ट-मास्टरी लूप: बंद',
    understoodPracticeSimilar: 'मैं समझ गया — इसी प्रकार का अगला प्रश्न हल करें',
    generatingSimilar: 'समान कॉन्सेप्ट का नया प्रश्न बनाया जा रहा है...',
    conceptMasteredBanner: 'कॉन्सेप्ट पक्का हुआ! आज के लर्निंग लॉग में जुड़ गया।',
    translateToHindi: 'हिंदी में अनुवाद करें',
    translating: 'अनुवाद हो रहा है...',
  },
} as const;

export type TranslationKey = keyof typeof DICT.en;

export function t(lang: AppLanguage, key: TranslationKey): string {
  return DICT[lang][key] ?? DICT.en[key];
}

export interface HindiTranslationPayload {
  hiQuestionText: string;
  hiOptions: [string, string, string, string];
  hiStepByStep: string[];
  hiShortcutTrick: string;
}

export function getLocalizedQuestionText(
  q: {
    id: string;
    questionText: string;
    options: [string, string, string, string];
    stepByStep: string[];
    shortcutTrick: string;
    hiQuestionText?: string;
    hiOptions?: [string, string, string, string];
    hiStepByStep?: string[];
    hiShortcutTrick?: string;
  },
  lang: AppLanguage,
  hindiCache?: Record<string, HindiTranslationPayload>
) {
  if (lang !== 'hi') {
    return {
      questionText: q.questionText,
      options: q.options,
      stepByStep: q.stepByStep,
      shortcutTrick: q.shortcutTrick,
      hasHindi: Boolean(q.hiQuestionText || hindiCache?.[q.id]),
    };
  }
  const cached = hindiCache?.[q.id];
  const hiText = q.hiQuestionText || cached?.hiQuestionText;
  const hiOpts = q.hiOptions || cached?.hiOptions;
  const hiSteps = q.hiStepByStep || cached?.hiStepByStep;
  const hiTrick = q.hiShortcutTrick || cached?.hiShortcutTrick;
  return {
    questionText: hiText || q.questionText,
    options: hiOpts && hiOpts.length === 4 ? hiOpts : q.options,
    stepByStep: hiSteps && hiSteps.length > 0 ? hiSteps : q.stepByStep,
    shortcutTrick: hiTrick || q.shortcutTrick,
    hasHindi: Boolean(hiText),
  };
}
