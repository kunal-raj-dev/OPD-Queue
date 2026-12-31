import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  Clock,
  Loader2,
  Stethoscope,
  UserCog,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Link } from 'react-router-dom';
import { useClinicQueue } from '../hooks/useClinicQueue';
import { getTranslations, useLanguage } from '../i18n/translations';
import {
  playChime,
  primeVoices,
  speakTvAnnouncement,
  stopSpeech,
  unlockAudio,
} from '../lib/audio';
import { ConnectionBadge } from '../components/ConnectionBadge';
import { LanguageToggle } from '../components/LanguageToggle';
import { StatusBanner } from '../components/StatusBanner';
import { QrModal } from '../components/QrModal';

const CLINIC_ID = import.meta.env.VITE_CLINIC_ID || 'bihta-phc';

function formatLiveClock(date: Date): string {
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function TvDisplayView() {
  const [lang, setLang] = useLanguage();
  const t = getTranslations(lang);
  const { snapshot, isLoading, error, retry } = useClinicQueue(CLINIC_ID);

  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [clockText, setClockText] = useState<string>(() => formatLiveClock(new Date()));
  const [qrOpen, setQrOpen] = useState<boolean>(false);
  const [flashActive, setFlashActive] = useState<boolean>(false);

  const prevTokenRef = useRef<number | null>(null);
  const chimeTimeoutRef = useRef<number | null>(null);
  const flashTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    primeVoices();
    const clockId = window.setInterval(() => {
      setClockText(formatLiveClock(new Date()));
    }, 15_000);
    return () => {
      window.clearInterval(clockId);
      if (chimeTimeoutRef.current !== null) {
        window.clearTimeout(chimeTimeoutRef.current);
      }
      if (flashTimeoutRef.current !== null) {
        window.clearTimeout(flashTimeoutRef.current);
      }
      stopSpeech();
    };
  }, []);

  // Announce whenever clinic.current_token changes after initial snapshot load.
  useEffect(() => {
    if (!snapshot) return;
    const current = snapshot.clinic.current_token || snapshot.servingToken?.token_number || 0;

    if (prevTokenRef.current === null) {
      prevTokenRef.current = current;
      return;
    }

    if (current > 0 && current !== prevTokenRef.current) {
      prevTokenRef.current = current;
      setFlashActive(true);
      if (flashTimeoutRef.current !== null) {
        window.clearTimeout(flashTimeoutRef.current);
      }
      flashTimeoutRef.current = window.setTimeout(() => setFlashActive(false), 1800);

      if (soundEnabled) {
        playChime('bell');
        if (chimeTimeoutRef.current !== null) {
          window.clearTimeout(chimeTimeoutRef.current);
        }
        chimeTimeoutRef.current = window.setTimeout(() => {
          speakTvAnnouncement({ lang, tokenNumber: current });
        }, 650);
      }
    }
  }, [snapshot, soundEnabled, lang]);

  const handleEnableSound = async () => {
    if (soundEnabled) {
      setSoundEnabled(false);
      stopSpeech();
      return;
    }
    await unlockAudio(false);
    playChime('bell');
    setSoundEnabled(true);
  };

  const handleTestChime = async () => {
    await unlockAudio(false);
    playChime('bell');
    const tokenNum = snapshot?.servingToken?.token_number ?? 12;
    if (chimeTimeoutRef.current !== null) {
      window.clearTimeout(chimeTimeoutRef.current);
    }
    chimeTimeoutRef.current = window.setTimeout(() => {
      speakTvAnnouncement({ lang, tokenNumber: tokenNum });
    }, 650);
  };

  if (isLoading) {
    return (
      <main className="bg-editorial-hero flex min-h-screen items-center justify-center text-[#fbf3e8]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-12 w-12 text-[#f5b041] motion-safe:animate-spin" aria-hidden="true" />
          <p className="text-2xl font-bold">{t.loadingQueue}</p>
        </div>
      </main>
    );
  }

  if (error || !snapshot) {
    return (
      <main className="bg-editorial-hero flex min-h-screen items-center justify-center p-6 text-[#fbf3e8]">
        <div className="w-full max-w-md rounded-3xl border-2 border-red-400 bg-[#1b1109] p-8 text-center">
          <h1 className="text-2xl font-black">{t.errorTitle}</h1>
          <p className="mt-2 text-lg text-[#f3e8d8]/80">{error}</p>
          <button
            type="button"
            onClick={retry}
            className="mt-6 min-h-[56px] w-full rounded-full bg-[#f5b041] px-6 text-lg font-black text-[#120b06]"
          >
            {t.retryAction}
          </button>
        </div>
      </main>
    );
  }

  const appUrl = `${window.location.origin}/`;

  return (
    <div className="bg-editorial-hero flex min-h-screen flex-col text-[#fbf3e8]">
      {/* Top Board Header */}
      <header className="sticky top-0 z-20 border-b border-white/15 bg-[#120b06]/90 px-5 py-4 backdrop-blur-md lg:px-8">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#f5b041] text-[#120b06] lg:h-14 lg:w-14">
              <Stethoscope className="h-7 w-7 lg:h-8 lg:w-8" strokeWidth={2.5} aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight text-white lg:text-3xl">
                {snapshot.clinic.name}
              </h1>
              <p className="text-sm font-bold text-[#f3e8d8]/80 lg:text-lg">
                {snapshot.clinic.doctor_name}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void handleEnableSound()}
              aria-pressed={soundEnabled}
              className={`inline-flex min-h-[56px] items-center gap-2 rounded-full border-2 px-5 text-base font-black transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white ${
                soundEnabled
                  ? 'border-emerald-400 bg-emerald-700 text-white hover:bg-emerald-600'
                  : 'border-[#f5b041] bg-[#f5b041] text-[#120b06] hover:bg-[#ffbe55]'
              }`}
            >
              {soundEnabled ? (
                <>
                  <Volume2 className="h-5 w-5" aria-hidden="true" />
                  <span>{t.soundAlertsOn}</span>
                </>
              ) : (
                <>
                  <VolumeX className="h-5 w-5" aria-hidden="true" />
                  <span>{t.enableSoundAlerts}</span>
                </>
              )}
            </button>

            {soundEnabled && (
              <button
                type="button"
                onClick={() => void handleTestChime()}
                className="inline-flex min-h-[56px] items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 text-sm font-bold text-white hover:bg-white/20 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
              >
                <BellRing className="h-4 w-4" aria-hidden="true" />
                <span>{t.testSound}</span>
              </button>
            )}

            <LanguageToggle lang={lang} onChange={setLang} dark />
          </div>
        </div>
      </header>

      {/* Main Waiting-Room Board */}
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-5 px-5 py-5 lg:px-8 lg:py-6">
        <StatusBanner
          clinicName={snapshot.clinic.name}
          doctorName={snapshot.clinic.doctor_name}
          status={snapshot.clinic.status}
          statusNote={snapshot.clinic.status_note}
          lang={lang}
          size="tv"
        />

        <div className="grid flex-1 gap-5 lg:grid-cols-12">
          {/* Left: Giant Now Serving Panel */}
          <section
            className={`relative flex flex-col items-center justify-center overflow-hidden rounded-3xl border-2 p-8 text-center shadow-2xl transition-colors duration-300 lg:col-span-7 ${
              flashActive
                ? 'border-emerald-400 bg-emerald-950/90'
                : 'border-white/15 bg-[#1a1008]/90 backdrop-blur-sm'
            }`}
            aria-label={t.nowServing}
          >
            <p className="text-xl font-extrabold uppercase tracking-[0.22em] text-[#f5b041] lg:text-3xl">
              {t.nowServing}
            </p>

            <div className="my-4 flex flex-col items-center justify-center">
              {snapshot.servingToken !== null ? (
                <span className="tabular-nums text-[clamp(6.5rem,18vw,14rem)] leading-none font-black tracking-tight text-white">
                  {snapshot.servingToken.token_number}
                </span>
              ) : (
                <span className="text-6xl font-black text-[#f3e8d8]/50">—</span>
              )}

              {snapshot.servingToken?.priority === 'URGENT' && (
                <span className="mt-3 inline-flex items-center gap-2 rounded-full border-2 border-red-300 bg-red-700 px-5 py-1.5 text-xl font-black text-white">
                  <AlertTriangle className="h-6 w-6" aria-hidden="true" />
                  {t.urgentBadge}
                </span>
              )}
            </div>

            <p className="text-2xl font-bold text-[#fbf3e8] lg:text-4xl">
              {snapshot.servingToken
                ? snapshot.servingToken.patient_label
                : t.noPatientServing}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-lg font-bold text-[#fbf3e8] lg:text-2xl">
              <span className="rounded-full border border-white/15 bg-black/35 px-5 py-2 tabular-nums">
                {t.tvTotalWaiting(snapshot.waitingQueue.length)}
              </span>
              {snapshot.clinic.status === 'OPEN' && (
                <span className="rounded-full border border-white/15 bg-black/35 px-5 py-2 tabular-nums">
                  {t.tvAvgWait(snapshot.clinic.avg_mins_per_patient)}
                </span>
              )}
              {snapshot.clinic.status === 'BREAK' && (
                <span className="rounded-full border border-amber-300/60 bg-amber-950/75 px-5 py-2 text-amber-100">
                  {t.etaPaused}
                </span>
              )}
            </div>
          </section>

          {/* Right: Up Next + Scannable Cream QR Card */}
          <div className="flex flex-col gap-5 lg:col-span-5">
            <section className="flex-1 rounded-3xl border border-white/15 bg-[#1a1008]/90 p-6 backdrop-blur-sm">
              <h2 className="text-xl font-extrabold uppercase tracking-wider text-[#f5b041] lg:text-2xl">
                {t.upNext}
              </h2>

              {snapshot.waitingQueue.length === 0 ? (
                <p className="mt-6 text-xl font-semibold text-[#f3e8d8]/65">{t.tvEmptyQueue}</p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {snapshot.waitingQueue.slice(0, 4).map((token, idx) => {
                    const isUrgent = token.priority === 'URGENT';
                    return (
                      <li
                        key={token.id}
                        className={`flex items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 ${
                          isUrgent
                            ? 'border-red-400 bg-red-950/85 text-white'
                            : idx === 0
                              ? 'border-[#f5b041] bg-[#2f1d0f] text-white'
                              : 'border-white/15 bg-black/25 text-[#fbf3e8]'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <span className="tabular-nums text-3xl font-black lg:text-4xl">
                            #{token.token_number}
                          </span>
                          <span className="truncate text-lg font-bold lg:text-2xl">
                            {token.patient_label}
                          </span>
                        </div>
                        {isUrgent && (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-red-600 px-3 py-1 text-xs font-black uppercase text-white lg:text-sm">
                            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                            {t.urgentBadge}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* Scannable Warm Cream QR Card */}
            <button
              type="button"
              onClick={() => setQrOpen(true)}
              className="flex items-center gap-5 rounded-3xl border-2 border-[#e7d9c3] bg-[#fbf3e8] p-5 text-left text-[#17110b] shadow-2xl transition-transform duration-200 hover:scale-[1.01] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
            >
              <div className="shrink-0 rounded-2xl border border-[#e7d9c3] bg-white p-2">
                <QRCodeSVG value={appUrl} size={112} level="M" title={t.tvScanHeading} />
              </div>
              <div className="min-w-0">
                <h2 className="text-xl font-black lg:text-2xl">{t.tvScanHeading}</h2>
                <p className="mt-1 text-base font-bold text-[#4c3d2e] lg:text-lg">
                  {t.tvScanSubtitle}
                </p>
                <p className="mt-1 truncate text-xs font-bold text-emerald-800">{appUrl}</p>
              </div>
            </button>
          </div>
        </div>
      </main>

      {/* Bottom Footer */}
      <footer className="border-t border-white/15 bg-[#120b06]/90 px-5 py-3 lg:px-8">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
          <ConnectionBadge
            connection={snapshot.connection}
            lang={lang}
            lastSavedToken={snapshot.servingToken?.token_number ?? null}
            dark
          />
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-lg font-extrabold text-[#fbf3e8] tabular-nums">
              <Clock className="h-5 w-5 text-[#f5b041]" aria-hidden="true" />
              {clockText}
            </span>
            <Link
              to="/"
              className="text-sm font-bold text-[#f3e8d8]/85 underline underline-offset-4 hover:text-[#f5b041]"
            >
              {t.patientLink}
            </Link>
            <Link
              to="/reception"
              className="inline-flex items-center gap-1 text-sm font-bold text-[#f3e8d8]/85 underline underline-offset-4 hover:text-[#f5b041]"
            >
              <UserCog className="h-4 w-4" aria-hidden="true" />
              {t.receptionLink}
            </Link>
          </div>
        </div>
      </footer>

      <QrModal
        isOpen={qrOpen}
        url={appUrl}
        clinicName={snapshot.clinic.name}
        lang={lang}
        onClose={() => setQrOpen(false)}
      />
    </div>
  );
}
