import { useCallback, useEffect, useState } from 'react';
import type { DoctorStatus, Language } from '../types/queue';

const LANG_STORAGE_KEY = 'waitless_lang';
const languageListeners = new Set<(lang: Language) => void>();

function readStoredLanguage(): Language {
  if (typeof window === 'undefined') return 'en';
  try {
    const stored = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (stored === 'hi' || stored === 'en') {
      return stored;
    }
  } catch {
    // Ignore storage read errors.
  }
  return 'en';
}

function persistLanguage(nextLang: Language): void {
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, nextLang);
  } catch {
    // Ignore storage write errors.
  }
  document.documentElement.lang = nextLang;
  languageListeners.forEach((listener) => {
    listener(nextLang);
  });
}

export function useLanguage(): [Language, (lang: Language) => void, () => void] {
  const [lang, setLangState] = useState<Language>(readStoredLanguage);

  useEffect(() => {
    document.documentElement.lang = lang;
    const handleExternalUpdate = (nextLang: Language) => {
      setLangState(nextLang);
    };
    languageListeners.add(handleExternalUpdate);
    return () => {
      languageListeners.delete(handleExternalUpdate);
    };
  }, [lang]);

  const setLang = useCallback((nextLang: Language) => {
    setLangState(nextLang);
    persistLanguage(nextLang);
  }, []);

  const toggleLang = useCallback(() => {
    const next: Language = readStoredLanguage() === 'en' ? 'hi' : 'en';
    setLangState(next);
    persistLanguage(next);
  }, []);

  return [lang, setLang, toggleLang];
}

export interface Translations {
  brandName: string;
  brandTagline: string;
  statusTitle: Record<DoctorStatus, string>;
  statusSubtitle: Record<DoctorStatus, string>;
  statusShort: Record<DoctorStatus, string>;
  liveLabel: string;
  connectingLabel: string;
  offlineLabel: string;
  updatedPrefix: string;
  showingSavedToken: (token: number | null) => string;
  nowServing: string;
  noPatientServing: string;
  yourToken: string;
  peopleAhead: (count: number) => string;
  waitingInQueue: (count: number) => string;
  estimatedWait: string;
  minsShort: (mins: number) => string;
  etaPaused: string;
  etaClosed: string;
  getLiveToken: string;
  issuingToken: string;
  getNewToken: string;
  trackPaperToken: string;
  trackPaperHint: string;
  tokenInputPlaceholder: string;
  trackButton: string;
  invalidTokenError: string;
  tokenNotFoundError: (num: number) => string;
  listenButton: string;
  speakingLabel: string;
  voiceFallbackHint: string;
  enableSoundAlerts: string;
  soundAlertsOn: string;
  testSound: string;
  soundAutoplayHint: string;
  shareWhatsApp: string;
  sendWhatsAppSlip: string;
  alertReadyTitle: (ahead: number) => string;
  alertReadyBody: string;
  yourTurnTitle: string;
  yourTurnBody: string;
  tokenDoneTitle: string;
  tokenDoneBody: string;
  tokenSkippedTitle: string;
  tokenSkippedBody: string;
  clearTrackedToken: string;
  urgentBadge: string;
  normalBadge: string;
  upNext: string;
  queueProgressLabel: string;
  walkInTag: string;
  receptionLink: string;
  tvLink: string;
  patientLink: string;
  pinGateTitle: string;
  pinGateSubtitle: string;
  pinDemoNotice: string;
  pinPlaceholder: string;
  pinSubmit: string;
  pinWrongError: string;
  lockDesk: string;
  nextPatient: string;
  callingNext: string;
  queueEmpty: string;
  nextUpPrefix: string;
  addWalkIn: string;
  walkInModalTitle: string;
  patientLabelField: string;
  patientLabelPlaceholder: string;
  phoneField: string;
  phonePlaceholder: string;
  priorityField: string;
  issueWalkInSubmit: string;
  walkInIssuedTitle: (tokenNum: number) => string;
  doneAction: string;
  cancelAction: string;
  closeAction: string;
  doctorStatusControl: string;
  statusNotePlaceholder: string;
  updateNote: string;
  noteUpdatedToast: string;
  notePresets: string[];
  currentlyServingHeading: string;
  skipCurrent: string;
  waitingListHeading: (count: number) => string;
  markUrgent: string;
  removeUrgent: string;
  skipToken: string;
  tokenSkippedToast: (tokenNum: number) => string;
  resetDemo: string;
  resetConfirmTitle: string;
  resetConfirmBody: string;
  resetConfirmAction: string;
  resetDoneToast: string;
  showQr: string;
  qrModalTitle: string;
  qrModalSubtitle: string;
  copyLink: string;
  linkCopied: string;
  tvScanHeading: string;
  tvScanSubtitle: string;
  tvAvgWait: (mins: number) => string;
  tvTotalWaiting: (count: number) => string;
  tvEmptyQueue: string;
  loadingQueue: string;
  errorTitle: string;
  retryAction: string;
  notFoundTitle: string;
  notFoundBody: string;
  goHome: string;
  mockModeNote: string;
  toggleLangLabel: string;
  navLiveQueue: string;
  navHowItWorks: string;
  navClinic: string;
  navSignals: string;
  heroEyebrow: string;
  heroHeadlineLine1: string;
  heroHeadlineLine2: string;
  heroBody: string;
  narrativeLead: string;
  narrativeBullets: string[];
  clinicSectionHeadingLine1: string;
  clinicSectionHeadingLine2: string;
  clinicSectionBody: string;
  clinicCards: Array<{
    initials: string;
    name: string;
    role: string;
    detail: string;
  }>;
  signalsHeadline: string;
  signalsBody: string;
  signalsCurrentLabel: string;
  signalsWaitingLabel: string;
  signalsAvgLabel: string;
  viewsHeading: string;
  viewsCards: Array<{
    title: string;
    subtitle: string;
    caption: string;
    target: 'top' | '/reception' | '/tv';
  }>;
  backToTop: string;
  opdHoursNote: string;
}

const EN: Translations = {
  brandName: 'OPD Queue',
  brandTagline: 'Live OPD Queue Tracker',
  statusTitle: {
    OPEN: 'Doctor Available',
    BREAK: 'Doctor on Break',
    CLOSED: 'OPD Closed',
  },
  statusSubtitle: {
    OPEN: 'Consultations are active right now.',
    BREAK: 'Doctor on break — ETA paused',
    CLOSED: 'New consultations resume next OPD session.',
  },
  statusShort: {
    OPEN: 'OPEN',
    BREAK: 'BREAK',
    CLOSED: 'CLOSED',
  },
  liveLabel: 'Connected',
  connectingLabel: 'Connecting…',
  offlineLabel: 'Offline',
  updatedPrefix: 'Updated',
  showingSavedToken: (token) =>
    token !== null ? `Showing last saved token (#${token})` : 'Showing last saved queue',
  nowServing: 'Now Serving',
  noPatientServing: 'Ready for next',
  yourToken: 'Your Token',
  peopleAhead: (count) =>
    count === 0
      ? 'Next up — 0 ahead'
      : count === 1
        ? '1 person ahead'
        : `${count} people ahead`,
  waitingInQueue: (count) =>
    count === 0 ? 'No one waiting' : count === 1 ? '1 waiting' : `${count} waiting`,
  estimatedWait: 'Estimated Wait',
  minsShort: (mins) => `~${mins} min`,
  etaPaused: 'Doctor on break — ETA paused',
  etaClosed: 'OPD closed for now',
  getLiveToken: 'Get Live Token',
  issuingToken: 'Issuing Token…',
  getNewToken: 'Get Another Token',
  trackPaperToken: 'Track My Paper Token #',
  trackPaperHint: 'Already have a counter slip? Enter the 2-digit number.',
  tokenInputPlaceholder: 'e.g. 15',
  trackButton: 'Track',
  invalidTokenError: 'Please enter a valid token number (1–999).',
  tokenNotFoundError: (num) => `Token #${num} is not in today's active queue yet.`,
  listenButton: 'Listen',
  speakingLabel: 'Speaking…',
  voiceFallbackHint: 'Audio voice is unavailable on this device — details are shown above.',
  enableSoundAlerts: 'Enable Sound Alerts',
  soundAlertsOn: 'Sound Alerts On',
  testSound: 'Test Chime',
  soundAutoplayHint: 'Tap once to unlock bell chime & voice callouts.',
  shareWhatsApp: 'Share on WhatsApp',
  sendWhatsAppSlip: 'Send Slip via WhatsApp',
  alertReadyTitle: (ahead) =>
    ahead === 0
      ? 'You are NEXT — Please reach the door!'
      : ahead === 1
        ? 'Get Ready — 1 person ahead!'
        : `Get Ready — ${ahead} people ahead!`,
  alertReadyBody: 'Please stay near the OPD room so you do not miss your turn.',
  yourTurnTitle: "It's Your Turn! Go Inside",
  yourTurnBody: 'Your token is currently being called by the doctor.',
  tokenDoneTitle: 'Consultation Completed',
  tokenDoneBody: 'This token has already been seen. Wishing you good health.',
  tokenSkippedTitle: 'Token Marked Skipped',
  tokenSkippedBody: 'Missed your call? Please check with the reception desk.',
  clearTrackedToken: 'Switch Token',
  urgentBadge: 'URGENT',
  normalBadge: 'NORMAL',
  upNext: 'Up Next',
  queueProgressLabel: 'Queue progress',
  walkInTag: 'Walk-in',
  receptionLink: 'Reception Desk',
  tvLink: 'TV Display',
  patientLink: 'Patient View',
  pinGateTitle: 'Reception Desk Gate',
  pinGateSubtitle: 'Enter the 4-digit compounder PIN to manage the live queue.',
  pinDemoNotice: 'Hackathon Demo Gate (PIN: 1234)',
  pinPlaceholder: 'Enter 4-digit PIN',
  pinSubmit: 'Unlock Desk',
  pinWrongError: 'Incorrect PIN. Demo PIN is 1234.',
  lockDesk: 'Lock',
  nextPatient: 'Next Patient',
  callingNext: 'Calling…',
  queueEmpty: 'No patients waiting',
  nextUpPrefix: 'Next:',
  addWalkIn: '+ Walk-In Token',
  walkInModalTitle: 'Issue Walk-In / Paper Token',
  patientLabelField: 'Patient Name (optional)',
  patientLabelPlaceholder: 'Leave blank for Walk-in #',
  phoneField: 'Mobile # for WhatsApp slip (optional)',
  phonePlaceholder: '10-digit mobile number',
  priorityField: 'Priority',
  issueWalkInSubmit: 'Issue Token Now',
  walkInIssuedTitle: (num) => `Token #${num} Issued`,
  doneAction: 'Done',
  cancelAction: 'Cancel',
  closeAction: 'Close',
  doctorStatusControl: 'Doctor Status',
  statusNotePlaceholder: 'Optional note, e.g. Back at 1:30 PM',
  updateNote: 'Save Note',
  noteUpdatedToast: 'Status note updated.',
  notePresets: ['Back in 15 mins', 'Back at 1:30 PM', 'Ward round', 'Emergency case'],
  currentlyServingHeading: 'Currently Serving',
  skipCurrent: 'Skip / No-Show',
  waitingListHeading: (count) => `Waiting Queue (${count})`,
  markUrgent: 'Urgent',
  removeUrgent: 'Normal',
  skipToken: 'Skip',
  tokenSkippedToast: (num) => `Token #${num} marked as skipped.`,
  resetDemo: 'Reset Demo Queue',
  resetConfirmTitle: 'Reset Demo Queue?',
  resetConfirmBody:
    'This restores Bihta PHC to the demo state (#12 serving, #13–#18 waiting with #14 URGENT).',
  resetConfirmAction: 'Yes, Reset Queue',
  resetDoneToast: 'Demo queue reset to #12–#18.',
  showQr: 'Show QR',
  qrModalTitle: 'Scan for Live Queue',
  qrModalSubtitle: 'Open OPD Queue on any phone browser — no app or login.',
  copyLink: 'Copy Link',
  linkCopied: 'Copied!',
  tvScanHeading: 'Track on Your Phone',
  tvScanSubtitle: 'Scan to track on your phone · अपने फ़ोन पर टोकन देखें',
  tvAvgWait: (mins) => `~${mins} min / patient`,
  tvTotalWaiting: (count) => `${count} waiting`,
  tvEmptyQueue: 'Waiting queue is currently empty',
  loadingQueue: 'Loading live OPD queue…',
  errorTitle: 'Could not load queue',
  retryAction: 'Retry',
  notFoundTitle: 'Page not found',
  notFoundBody: 'Return to the live Bihta PHC queue tracker.',
  goHome: 'Open Patient View',
  mockModeNote: 'Local demo sync active (multi-tab real-time)',
  toggleLangLabel: 'Switch language to Hindi',
  navLiveQueue: 'Live Queue',
  navHowItWorks: 'How It Works',
  navClinic: 'Our Clinic',
  navSignals: 'Live Signals',
  heroEyebrow: 'Zero login · Voice-first · Low bandwidth',
  heroHeadlineLine1: 'Live OPD Queue',
  heroHeadlineLine2: '& Doctor Status',
  heroBody:
    'Check if the doctor is in before you leave home. Get a live token in one tap, track any paper slip, and hear updates aloud in Hindi or English.',
  narrativeLead:
    'OPD Queue removes the blind uncertainty of rural clinic visits — from checking doctor availability at home to hearing your turn called aloud in Hindi, without requiring an app download or ABHA login.',
  narrativeBullets: [
    'Real-time doctor status (Open, Break, or Closed) before you spend travel fare',
    'Instant digital token in one tap — zero accounts, passwords, or OTP delays',
    'Hybrid walk-in paper queue so patients without smartphones stay included',
    'Hindi & English voice readout plus automatic 3-spots-away alert chime',
    'Works on weak 3G with offline cached token status and WhatsApp sharing',
  ],
  clinicSectionHeadingLine1: 'The people behind',
  clinicSectionHeadingLine2: 'Bihta PHC',
  clinicSectionBody:
    'Built around how rural Primary Health Centres actually run — one doctor, a busy compounder desk, paper registers, and families waiting across the veranda.',
  clinicCards: [
    {
      initials: 'RV',
      name: 'Dr. R.K. Verma',
      role: 'General OPD Physician',
      detail: 'Leads daily general OPD consultations with live Open / Break / Closed status updates.',
    },
    {
      initials: 'RX',
      name: 'Reception Desk',
      role: 'One-Handed Compounder View',
      detail: 'Issue walk-in tokens for paper slips, mark urgent cases first, and call Next Patient in one tap.',
    },
    {
      initials: 'TV',
      name: 'Waiting Hall Display',
      role: 'High-Contrast TV Board',
      detail: 'Distance-legible numerals, bell chime + Hindi callout on every advance, and scannable QR code.',
    },
    {
      initials: 'HI',
      name: 'Voice & Offline',
      role: 'Accessible on Budget Android',
      detail: 'System speech readout, 56px+ sunlight-readable buttons, and saved token fallback when offline.',
    },
  ],
  signalsHeadline:
    'Clearer waiting through measurable live signals. Real queue position, rolling visit averages, and honest offline status.',
  signalsBody:
    'Every estimate is computed deterministically from priority-sorted tokens — urgent cases jump fairly ahead while wait times stay calm, accurate, and grounded.',
  signalsCurrentLabel: 'Now Serving',
  signalsWaitingLabel: 'Waiting Ahead',
  signalsAvgLabel: 'Avg / Patient',
  viewsHeading: 'Every view in sync',
  viewsCards: [
    {
      title: 'Patient Mobile',
      subtitle: 'Get & track your live token',
      caption: 'One-tap token, paper slip lookup, Hindi voice readout & WhatsApp alerts.',
      target: 'top',
    },
    {
      title: 'Reception Desk',
      subtitle: 'PIN-gated compounder deck',
      caption: 'Call Next Patient, issue walk-ins, mark Urgent priority & toggle doctor status.',
      target: '/reception',
    },
    {
      title: 'Waiting-Room TV',
      subtitle: 'Full-screen hall signboard',
      caption: 'Giant numerals, bell chime, Hindi voice callouts & live QR poster.',
      target: '/tv',
    },
  ],
  backToTop: 'Back to top',
  opdHoursNote: 'Primary Health Centre, Bihta · General OPD',
};

const HI: Translations = {
  brandName: 'ओपीडी कतार',
  brandTagline: 'लाइव ओपीडी कतार ट्रैकर',
  statusTitle: {
    OPEN: 'डॉक्टर उपलब्ध हैं',
    BREAK: 'डॉक्टर ब्रेक पर हैं',
    CLOSED: 'ओपीडी बंद है',
  },
  statusSubtitle: {
    OPEN: 'अभी मरीज़ देखे जा रहे हैं।',
    BREAK: 'डॉक्टर ब्रेक पर हैं — अनुमानित समय रुका है',
    CLOSED: 'अगले सत्र में ओपीडी फिर शुरू होगी।',
  },
  statusShort: {
    OPEN: 'खुला है',
    BREAK: 'ब्रेक',
    CLOSED: 'बंद',
  },
  liveLabel: 'जुड़ा है',
  connectingLabel: 'जुड़ रहा है…',
  offlineLabel: 'ऑफ़लाइन',
  updatedPrefix: 'अपडेट',
  showingSavedToken: (token) =>
    token !== null
      ? `पिछला सेव किया टोकन दिख रहा है (#${token})`
      : 'पिछली सेव की गई कतार दिख रही है',
  nowServing: 'अभी चल रहा है',
  noPatientServing: 'अगले मरीज़ के लिए तैयार',
  yourToken: 'आपका टोकन',
  peopleAhead: (count) =>
    count === 0
      ? 'अब आपका नंबर है (0 आगे)'
      : count === 1
        ? '1 व्यक्ति आगे है'
        : `${count} लोग आगे हैं`,
  waitingInQueue: (count) =>
    count === 0 ? 'कोई प्रतीक्षा में नहीं' : `${count} लोग कतार में`,
  estimatedWait: 'अनुमानित समय',
  minsShort: (mins) => `~${mins} मिनट`,
  etaPaused: 'डॉक्टर ब्रेक पर हैं — अनुमानित समय रुका है',
  etaClosed: 'अभी ओपीडी बंद है',
  getLiveToken: 'नया टोकन लें',
  issuingToken: 'टोकन बन रहा है…',
  getNewToken: 'दूसरा टोकन लें',
  trackPaperToken: 'कागज़ का टोकन ट्रैक करें',
  trackPaperHint: 'काउंटर की पर्ची है? अपना 2-अंक का नंबर लिखें।',
  tokenInputPlaceholder: 'जैसे 15',
  trackButton: 'देखें',
  invalidTokenError: 'कृपया सही टोकन नंबर लिखें (1–999)।',
  tokenNotFoundError: (num) => `टोकन #${num} अभी आज की कतार में नहीं मिला।`,
  listenButton: 'सुनें',
  speakingLabel: 'बोल रहे हैं…',
  voiceFallbackHint: 'इस फोन में आवाज़ पैक नहीं है — जानकारी ऊपर लिखी है।',
  enableSoundAlerts: 'आवाज़ चालू करें',
  soundAlertsOn: 'आवाज़ चालू है',
  testSound: 'घंटी जांचें',
  soundAutoplayHint: 'घंटी और हिंदी आवाज़ के लिए एक बार दबाएं।',
  shareWhatsApp: 'WhatsApp पर भेजें',
  sendWhatsAppSlip: 'पर्ची WhatsApp पर भेजें',
  alertReadyTitle: (ahead) =>
    ahead === 0
      ? 'अब आपका नंबर है — दरवाज़े के पास आएं!'
      : ahead === 1
        ? 'तैयार रहें — 1 व्यक्ति आगे है!'
        : `तैयार रहें — ${ahead} लोग आगे हैं!`,
  alertReadyBody: 'कृपया ओपीडी कमरे के पास रहें ताकि आपका नंबर न छूटे।',
  yourTurnTitle: 'आपकी बारी है! अंदर जाएं',
  yourTurnBody: 'डॉक्टर अभी आपका टोकन बुला रहे हैं।',
  tokenDoneTitle: 'जाँच पूरी हुई',
  tokenDoneBody: 'आपका नंबर पूरा हो चुका है। आपके अच्छे स्वास्थ्य की कामना है।',
  tokenSkippedTitle: 'टोकन छोड़ा गया (स्किप)',
  tokenSkippedBody: 'अगर आवाज़ छूट गई हो तो कृपया रिसेप्शन पर बताएं।',
  clearTrackedToken: 'दूसरा टोकन बदलें',
  urgentBadge: 'इमरजेंसी',
  normalBadge: 'सामान्य',
  upNext: 'आगे आने वाले',
  queueProgressLabel: 'कतार की स्थिति',
  walkInTag: 'वॉक-इन',
  receptionLink: 'रिसेप्शन डेस्क',
  tvLink: 'टीवी डिस्प्ले',
  patientLink: 'मरीज़ व्यू',
  pinGateTitle: 'रिसेप्शन डेस्क पिन',
  pinGateSubtitle: 'कतार चलाने के लिए 4-अंक का पिन डालें।',
  pinDemoNotice: 'हैकाथॉन डेमो गेट (पिन: 1234)',
  pinPlaceholder: '4-अंक का पिन',
  pinSubmit: 'डेस्क खोलें',
  pinWrongError: 'गलत पिन। डेमो पिन 1234 है।',
  lockDesk: 'लॉक',
  nextPatient: 'अगला मरीज़',
  callingNext: 'बुला रहे हैं…',
  queueEmpty: 'कतार में कोई मरीज़ नहीं',
  nextUpPrefix: 'अगला:',
  addWalkIn: '+ वॉक-इन टोकन',
  walkInModalTitle: 'ऑफ़लाइन / पर्ची टोकन दें',
  patientLabelField: 'मरीज़ का नाम (ज़रूरी नहीं)',
  patientLabelPlaceholder: 'खाली छोड़ने पर Walk-in # बनेगा',
  phoneField: 'मोबाइल नंबर — WhatsApp पर्ची हेतु (वैकल्पिक)',
  phonePlaceholder: '10-अंक का मोबाइल नंबर',
  priorityField: 'प्राथमिकता',
  issueWalkInSubmit: 'टोकन जारी करें',
  walkInIssuedTitle: (num) => `टोकन #${num} जारी हुआ`,
  doneAction: 'हो गया',
  cancelAction: 'रद्द करें',
  closeAction: 'बंद करें',
  doctorStatusControl: 'डॉक्टर की स्थिति',
  statusNotePlaceholder: 'छोटा संदेश, जैसे 1:30 बजे वापस',
  updateNote: 'संदेश सेव करें',
  noteUpdatedToast: 'स्थिति संदेश अपडेट हो गया।',
  notePresets: ['15 मिनट में वापस', '1:30 बजे वापस', 'वार्ड राउंड पर', 'इमरजेंसी केस'],
  currentlyServingHeading: 'अभी कमरे में',
  skipCurrent: 'छोड़ें / अनुपस्थित',
  waitingListHeading: (count) => `प्रतीक्षा सूची (${count})`,
  markUrgent: 'इमरजेंसी',
  removeUrgent: 'सामान्य',
  skipToken: 'छोड़ें',
  tokenSkippedToast: (num) => `टोकन #${num} को छोड़ दिया गया।`,
  resetDemo: 'डेमो कतार रीसेट करें',
  resetConfirmTitle: 'डेमो कतार रीसेट करें?',
  resetConfirmBody:
    'इससे बिहटा पीएचसी की कतार फिर से #12 चालू और #13–#18 प्रतीक्षा (#14 इमरजेंसी) हो जाएगी।',
  resetConfirmAction: 'हाँ, रीसेट करें',
  resetDoneToast: 'डेमो कतार #12–#18 पर रीसेट हो गई।',
  showQr: 'QR दिखाएं',
  qrModalTitle: 'लाइव कतार के लिए स्कैन करें',
  qrModalSubtitle: 'बिना ऐप और बिना लॉगिन किसी भी फोन ब्राउज़र पर खोलें।',
  copyLink: 'लिंक कॉपी करें',
  linkCopied: 'कॉपी हो गया!',
  tvScanHeading: 'अपने फोन पर देखें',
  tvScanSubtitle: 'अपने फ़ोन पर टोकन देखें · Scan to track on your phone',
  tvAvgWait: (mins) => `~${mins} मिनट / मरीज़`,
  tvTotalWaiting: (count) => `${count} प्रतीक्षा में`,
  tvEmptyQueue: 'अभी कतार खाली है',
  loadingQueue: 'लाइव कतार खुल रही है…',
  errorTitle: 'कतार लोड नहीं हो सकी',
  retryAction: 'दोबारा कोशिश करें',
  notFoundTitle: 'पेज नहीं मिला',
  notFoundBody: 'बिहटा पीएचसी की लाइव कतार पर वापस जाएं।',
  goHome: 'मरीज़ व्यू खोलें',
  mockModeNote: 'लोकल डेमो सिंक चालू (मल्टी-टैब लाइव)',
  toggleLangLabel: 'Switch language to English',
  navLiveQueue: 'लाइव कतार',
  navHowItWorks: 'कैसे काम करे',
  navClinic: 'हमारा केंद्र',
  navSignals: 'लाइव संकेत',
  heroEyebrow: 'बिना लॉगिन · हिंदी आवाज़ · कम नेटवर्क',
  heroHeadlineLine1: 'लाइव ओपीडी कतार',
  heroHeadlineLine2: 'और डॉक्टर की स्थिति',
  heroBody:
    'घर से निकलने से पहले जानें कि डॉक्टर उपलब्ध हैं या नहीं। एक टैप में टोकन लें, कागज़ की पर्ची ट्रैक करें और हिंदी में सुनें।',
  narrativeLead:
    'ओपीडी कतार ग्रामीण स्वास्थ्य केंद्र पर आने से पहले की अनिश्चितता दूर करती है — बिना ऐप डाउनलोड या लॉगिन के, हर मरीज़ और परिवार के लिए सरल और भरोसेमंद।',
  narrativeBullets: [
    'सफर और समय खर्च करने से पहले डॉक्टर की स्थिति (खुला / ब्रेक / बंद) जानें',
    'एक टैप में लाइव टोकन — कोई अकाउंट, पासवर्ड या ओटीपी झंझट नहीं',
    'बिना स्मार्टफोन वाले मरीज़ों के लिए वॉक-इन कागज़ पर्ची एक ही कतार में',
    'हिंदी और अंग्रेजी आवाज़ में जानकारी व 3 नंबर पहले ऑटो घंटी अलर्ट',
    'कम नेटवर्क पर ऑफ़लाइन सेव टोकन और WhatsApp शेयर सुविधा',
  ],
  clinicSectionHeadingLine1: 'बिहटा पीएचसी की',
  clinicSectionHeadingLine2: 'देखभाल टीम',
  clinicSectionBody:
    'ग्रामीण प्राथमिक स्वास्थ्य केंद्रों के असली कामकाज को ध्यान में रखकर बनाया गया — एक डॉक्टर, व्यस्त रिसेप्शन डेस्क और कागज़ की पर्चियाँ।',
  clinicCards: [
    {
      initials: 'RV',
      name: 'डॉ. आर.के. वर्मा',
      role: 'जनरल ओपीडी चिकित्सक',
      detail: 'रोज़ाना सामान्य ओपीडी जाँच और लाइव खुला / ब्रेक / बंद स्थिति अपडेट।',
    },
    {
      initials: 'RX',
      name: 'रिसेप्शन डेस्क',
      role: 'कंपाउंडर कंट्रोल पैनल',
      detail: 'वॉक-इन पर्ची टोकन जारी करें, इमरजेंसी प्राथमिकता दें और एक टैप में अगला मरीज़ बुलाएं।',
    },
    {
      initials: 'TV',
      name: 'टीवी डिस्प्ले बोर्ड',
      role: 'प्रतीक्षा कक्ष स्क्रीन',
      detail: 'दूर से दिखने वाले बड़े अंक, घंटी + हिंदी आवाज़ और स्कैन करने योग्य QR कोड।',
    },
    {
      initials: 'HI',
      name: 'आवाज़ व ऑफ़लाइन',
      role: 'बजट Android के लिए सरल',
      detail: 'बोलकर जानकारी, 56px+ बड़े बटन और नेटवर्क जाने पर सेव टोकन स्थिति।',
    },
  ],
  signalsHeadline:
    'सही लाइव संकेतों से शांत प्रतीक्षा। असली कतार क्रम, औसत जाँच समय और ईमानदार ऑफ़लाइन स्थिति।',
  signalsBody:
    'हर अनुमान प्राथमिकता के आधार पर छंटी हुई कतार से सीधे गणित से बनता है — इमरजेंसी केस निष्पक्ष रूप से आगे आते हैं और समय सही रहता है।',
  signalsCurrentLabel: 'अभी चल रहा है',
  signalsWaitingLabel: 'कतार में आगे',
  signalsAvgLabel: 'औसत / मरीज़',
  viewsHeading: 'सभी स्क्रीन एक साथ',
  viewsCards: [
    {
      title: 'मरीज़ मोबाइल',
      subtitle: 'लाइव टोकन लें व ट्रैक करें',
      caption: 'एक टैप में टोकन, कागज़ की पर्ची ट्रैकिंग, हिंदी आवाज़ और WhatsApp अलर्ट।',
      target: 'top',
    },
    {
      title: 'रिसेप्शन डेस्क',
      subtitle: 'पिन-सुरक्षित कंपाउंडर पैनल',
      caption: 'अगला मरीज़ बुलाएं, वॉक-इन टोकन दें, इमरजेंसी सेट करें और स्थिति बदलें।',
      target: '/reception',
    },
    {
      title: 'टीवी डिस्प्ले',
      subtitle: 'प्रतीक्षा कक्ष बोर्ड',
      caption: 'बड़े अंक, घंटी अलर्ट, हिंदी उद्घोषणा और लाइव QR पोस्टर।',
      target: '/tv',
    },
  ],
  backToTop: 'ऊपर जाएं',
  opdHoursNote: 'प्राथमिक स्वास्थ्य केंद्र, बिहटा · जनरल ओपीडी',
};

export function getTranslations(lang: Language): Translations {
  return lang === 'hi' ? HI : EN;
}

export function buildPatientSpeechText(params: {
  lang: Language;
  status: DoctorStatus;
  statusNote: string;
  servingTokenNumber: number | null;
  trackedTokenNumber: number | null;
  estimatedWaitMins: number;
  waitingCount: number;
  isTrackedServing: boolean;
}): string {
  const {
    lang,
    status,
    statusNote,
    servingTokenNumber,
    trackedTokenNumber,
    estimatedWaitMins,
    waitingCount,
    isTrackedServing,
  } = params;

  if (lang === 'hi') {
    if (status === 'CLOSED') {
      return statusNote
        ? `ओपीडी अभी बंद है। ${statusNote}`
        : 'ओपीडी अभी बंद है। कृपया अगले सत्र में पधारें।';
    }
    if (status === 'BREAK') {
      const noteText = statusNote ? ` ${statusNote}।` : '';
      const tokenText =
        trackedTokenNumber !== null ? ` आपका टोकन नंबर ${trackedTokenNumber} है।` : '';
      return `डॉक्टर अभी ब्रेक पर हैं।${noteText}${tokenText}`;
    }
    if (isTrackedServing && trackedTokenNumber !== null) {
      return `आपका टोकन नंबर ${trackedTokenNumber} अभी चल रहा है। कृपया तुरंत डॉक्टर के कमरे में जाएं।`;
    }
    if (trackedTokenNumber !== null && servingTokenNumber !== null) {
      return `अभी टोकन नंबर ${servingTokenNumber} चल रहा है। आपका टोकन ${trackedTokenNumber} है। लगभग ${estimatedWaitMins} मिनट लगेंगे।`;
    }
    if (trackedTokenNumber !== null) {
      return `आपका टोकन नंबर ${trackedTokenNumber} है। लगभग ${estimatedWaitMins} मिनट लगेंगे।`;
    }
    if (servingTokenNumber !== null) {
      return `अभी टोकन नंबर ${servingTokenNumber} चल रहा है। कतार में ${waitingCount} लोग इंतज़ार कर रहे हैं।`;
    }
    return 'डॉक्टर उपलब्ध हैं। अभी कतार खाली है।';
  }

  if (status === 'CLOSED') {
    return statusNote
      ? `OPD is currently closed. ${statusNote}`
      : 'OPD is currently closed. Please visit during the next session.';
  }
  if (status === 'BREAK') {
    const noteText = statusNote ? ` ${statusNote}.` : '';
    const tokenText = trackedTokenNumber !== null ? ` Your token number is ${trackedTokenNumber}.` : '';
    return `Doctor is currently on break.${noteText}${tokenText}`;
  }
  if (isTrackedServing && trackedTokenNumber !== null) {
    return `Token number ${trackedTokenNumber} is now being served. Please proceed to the doctor's room.`;
  }
  if (trackedTokenNumber !== null && servingTokenNumber !== null) {
    return `Currently serving token ${servingTokenNumber}. Your token is ${trackedTokenNumber}. Estimated wait is about ${estimatedWaitMins} minutes.`;
  }
  if (trackedTokenNumber !== null) {
    return `Your token is ${trackedTokenNumber}. Estimated wait is about ${estimatedWaitMins} minutes.`;
  }
  if (servingTokenNumber !== null) {
    return `Currently serving token ${servingTokenNumber}. ${waitingCount} people are waiting.`;
  }
  return 'Doctor is available. The waiting queue is currently empty.';
}

export function buildTvCalloutSpeechText(lang: Language, tokenNumber: number): string {
  if (lang === 'hi') {
    return `टोकन नंबर ${tokenNumber}, कृपया डॉक्टर के कक्ष में जाएं।`;
  }
  return `Token number ${tokenNumber}, please proceed to the doctor's room.`;
}
