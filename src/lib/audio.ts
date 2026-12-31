import type { DoctorStatus, Language } from '../types/queue';
import { buildPatientSpeechText, buildTvCalloutSpeechText } from '../i18n/translations';

export interface SpeechResult {
  spoken: boolean;
  reason?: 'unsupported' | 'no-voice' | 'error';
}

// Keep a module-level reference so Chrome does not garbage-collect active utterances mid-sentence.
let activeUtterance: SpeechSynthesisUtterance | null = null;
let sharedAudioContext: AudioContext | null = null;
let cachedVoices: SpeechSynthesisVoice[] = [];
let voicesListenerRegistered = false;

function refreshVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return [];
  }
  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) {
    cachedVoices = voices;
  }
  return cachedVoices;
}

export function primeVoices(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }
  refreshVoices();
  if (!voicesListenerRegistered) {
    voicesListenerRegistered = true;
    window.speechSynthesis.addEventListener('voiceschanged', () => {
      refreshVoices();
    });
  }
}

function pickVoice(lang: Language): SpeechSynthesisVoice | null {
  const voices = refreshVoices();
  if (voices.length === 0) return null;

  if (lang === 'hi') {
    return (
      voices.find((v) => v.lang === 'hi-IN' || v.lang === 'hi_IN') ??
      voices.find((v) => v.lang.toLowerCase().startsWith('hi')) ??
      null
    );
  }

  return (
    voices.find((v) => v.lang === 'en-IN' || v.lang === 'en_IN') ??
    voices.find((v) => v.lang.toLowerCase().startsWith('en')) ??
    null
  );
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (sharedAudioContext) return sharedAudioContext;
  const AudioCtx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  try {
    sharedAudioContext = new AudioCtx();
    return sharedAudioContext;
  } catch {
    return null;
  }
}

export function playChime(variant: 'soft' | 'bell' = 'bell'): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const now = ctx.currentTime;
    const notes =
      variant === 'soft'
        ? [
            { freq: 587.33, start: 0, duration: 0.16, gain: 0.1 },
            { freq: 783.99, start: 0.12, duration: 0.22, gain: 0.08 },
          ]
        : [
            { freq: 659.25, start: 0, duration: 0.32, gain: 0.2 },
            { freq: 523.25, start: 0.24, duration: 0.55, gain: 0.22 },
          ];

    for (const note of notes) {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note.freq, now + note.start);

      gainNode.gain.setValueAtTime(0.001, now + note.start);
      gainNode.gain.exponentialRampToValueAtTime(note.gain, now + note.start + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.0008, now + note.start + note.duration);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start(now + note.start);
      osc.stop(now + note.start + note.duration + 0.02);
    }
  } catch {
    // Audio playback failed silently — visual indicator always remains visible.
  }
}

export async function unlockAudio(playConfirmationBlip: boolean = true): Promise<boolean> {
  primeVoices();
  const ctx = getAudioContext();
  if (!ctx) return false;
  try {
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    if (ctx.state === 'running' && playConfirmationBlip) {
      playChime('soft');
    }
    return ctx.state === 'running';
  } catch {
    return false;
  }
}

export function stopSpeech(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore cancel errors.
  }
  activeUtterance = null;
}

export function speakAnnouncement(
  text: string,
  lang: Language,
  onDone?: () => void,
): SpeechResult {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onDone?.();
    return { spoken: false, reason: 'unsupported' };
  }

  primeVoices();
  const voice = pickVoice(lang);
  if (lang === 'hi' && cachedVoices.length > 0 && voice === null) {
    onDone?.();
    return { spoken: false, reason: 'no-voice' };
  }

  try {
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = voice ? voice.lang : lang === 'hi' ? 'hi-IN' : 'en-IN';
    if (voice) {
      utterance.voice = voice;
    }
    utterance.rate = lang === 'hi' ? 0.92 : 0.96;
    utterance.pitch = 1.0;

    const cleanup = () => {
      if (activeUtterance === utterance) {
        activeUtterance = null;
      }
      onDone?.();
    };

    utterance.onend = cleanup;
    utterance.onerror = cleanup;

    activeUtterance = utterance;
    window.speechSynthesis.speak(utterance);
    return { spoken: true };
  } catch {
    activeUtterance = null;
    onDone?.();
    return { spoken: false, reason: 'error' };
  }
}

export interface SpeakQueueStatusParams {
  lang: Language;
  status: DoctorStatus;
  statusNote: string;
  currentToken: number | null;
  myToken: number | null;
  etaMins: number;
  waitingCount: number;
  isServingNow: boolean;
  onDone?: () => void;
}

export function speakQueueStatus(params: SpeakQueueStatusParams): SpeechResult {
  const text = buildPatientSpeechText({
    lang: params.lang,
    status: params.status,
    statusNote: params.statusNote,
    servingTokenNumber: params.currentToken,
    trackedTokenNumber: params.myToken,
    estimatedWaitMins: params.etaMins,
    waitingCount: params.waitingCount,
    isTrackedServing: params.isServingNow,
  });
  return speakAnnouncement(text, params.lang, params.onDone);
}

export interface SpeakTvAnnouncementParams {
  lang: Language;
  tokenNumber: number;
  onDone?: () => void;
}

export function speakTvAnnouncement(params: SpeakTvAnnouncementParams): SpeechResult {
  const text = buildTvCalloutSpeechText(params.lang, params.tokenNumber);
  return speakAnnouncement(text, params.lang, params.onDone);
}
