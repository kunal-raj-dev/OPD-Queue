import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowUp,
  ArrowUpRight,
  Bell,
  BellOff,
  Loader2,
  Minus,
  Monitor,
  Play,
  Plus,
  RotateCcw,
  Search,
  Stethoscope,
  Ticket,
  Tv,
  UserCog,
  Volume2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useClinicQueue } from '../hooks/useClinicQueue';
import { getTranslations, useLanguage } from '../i18n/translations';
import { issueToken } from '../services/queueService';
import { getTokenAheadInfo } from '../lib/waitTime';
import {
  playChime,
  primeVoices,
  speakQueueStatus,
  stopSpeech,
  unlockAudio,
} from '../lib/audio';
import { buildWhatsAppAlertUrl } from '../lib/whatsapp';
import { ConnectionBadge } from '../components/ConnectionBadge';
import { LanguageToggle } from '../components/LanguageToggle';
import { StatusBanner } from '../components/StatusBanner';
import { TokenCard } from '../components/TokenCard';
import { RevealSection } from '../components/RevealSection';

const CLINIC_ID = import.meta.env.VITE_CLINIC_ID || 'bihta-phc';
const TRACKED_TOKEN_STORAGE_KEY = `waitless_rural_tracked_token_v1:${CLINIC_ID}`;

function readStoredTrackedToken(): number | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(TRACKED_TOKEN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = Number.parseInt(raw, 10);
    return Number.isInteger(parsed) && parsed > 0 && parsed < 1000 ? parsed : null;
  } catch {
    return null;
  }
}

export function PatientView() {
  const [lang, setLang] = useLanguage();
  const t = getTranslations(lang);
  const { snapshot, isLoading, error, retry } = useClinicQueue(CLINIC_ID);

  const [trackedTokenNumber, setTrackedTokenNumber] = useState<number | null>(readStoredTrackedToken);
  const [paperInput, setPaperInput] = useState<string>('');
  const [paperError, setPaperError] = useState<string | null>(null);
  const [isIssuing, setIsIssuing] = useState<boolean>(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [voiceFallbackMessage, setVoiceFallbackMessage] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [expandedCardIndex, setExpandedCardIndex] = useState<number | null>(0);
  const [isScrolled, setIsScrolled] = useState<boolean>(false);

  const lastAlertedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    primeVoices();
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      stopSpeech();
    };
  }, []);

  const persistTrackedToken = (tokenNumber: number | null) => {
    setTrackedTokenNumber(tokenNumber);
    try {
      if (tokenNumber === null) {
        window.localStorage.removeItem(TRACKED_TOKEN_STORAGE_KEY);
      } else {
        window.localStorage.setItem(TRACKED_TOKEN_STORAGE_KEY, String(tokenNumber));
      }
    } catch {
      // Ignore storage errors.
    }
  };

  const aheadInfo = useMemo(() => {
    if (!snapshot || trackedTokenNumber === null) return null;
    return getTokenAheadInfo(
      snapshot.tokens,
      snapshot.waitingQueue,
      snapshot.servingToken,
      trackedTokenNumber,
      snapshot.clinic.avg_mins_per_patient,
    );
  }, [snapshot, trackedTokenNumber]);

  // Audible chime once per threshold crossing (NEAR 0..3 or SERVING).
  useEffect(() => {
    if (!snapshot || !aheadInfo || !aheadInfo.token || !soundEnabled) return;
    if (snapshot.clinic.status !== 'OPEN') return;

    let alertKey: string | null = null;
    if (aheadInfo.token.status === 'SERVING') {
      alertKey = `${aheadInfo.token.token_number}:SERVING`;
    } else if (
      aheadInfo.token.status === 'WAITING' &&
      aheadInfo.positionsAhead >= 0 &&
      aheadInfo.positionsAhead <= 3
    ) {
      alertKey = `${aheadInfo.token.token_number}:NEAR`;
    }

    if (alertKey && lastAlertedKeyRef.current !== alertKey) {
      lastAlertedKeyRef.current = alertKey;
      playChime('bell');
    }
  }, [snapshot, aheadInfo, soundEnabled]);

  const whatsAppUrl = useMemo(() => {
    if (!snapshot || trackedTokenNumber === null || !aheadInfo?.token) return null;
    return buildWhatsAppAlertUrl({
      ...(aheadInfo.token.phone ? { phone: aheadInfo.token.phone } : {}),
      clinicName: snapshot.clinic.name,
      tokenNumber: trackedTokenNumber,
      currentToken: snapshot.servingToken?.token_number ?? null,
      positionsAhead: aheadInfo.positionsAhead,
      etaMins: aheadInfo.estimatedWaitMins,
      lang,
      appUrl: `${window.location.origin}/`,
    });
  }, [snapshot, trackedTokenNumber, aheadInfo, lang]);

  const handleToggleSound = async () => {
    if (soundEnabled) {
      setSoundEnabled(false);
      return;
    }
    await unlockAudio(true);
    setSoundEnabled(true);
  };

  const handleGetToken = async () => {
    if (isIssuing) return;
    setActionError(null);
    setPaperError(null);
    setIsIssuing(true);
    try {
      await unlockAudio(true);
      const created = await issueToken({ clinicId: CLINIC_ID });
      persistTrackedToken(created.token_number);
      setSoundEnabled(true);
      lastAlertedKeyRef.current = null;
    } catch (err) {
      setActionError(err instanceof Error ? err.message : t.errorTitle);
    } finally {
      setIsIssuing(false);
    }
  };

  const handleTrackSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPaperError(null);
    setActionError(null);

    const trimmed = paperInput.trim();
    const parsed = Number.parseInt(trimmed, 10);
    if (!/^\d{1,3}$/.test(trimmed) || Number.isNaN(parsed) || parsed < 1 || parsed > 999) {
      setPaperError(t.invalidTokenError);
      return;
    }

    if (snapshot && !snapshot.tokens.some((tok) => tok.token_number === parsed)) {
      setPaperError(t.tokenNotFoundError(parsed));
      return;
    }

    persistTrackedToken(parsed);
    setPaperInput('');
    lastAlertedKeyRef.current = null;
  };

  const handleListen = () => {
    if (!snapshot) return;
    setVoiceFallbackMessage(null);

    if (isSpeaking) {
      stopSpeech();
      setIsSpeaking(false);
      return;
    }

    setIsSpeaking(true);
    const result = speakQueueStatus({
      lang,
      status: snapshot.clinic.status,
      statusNote: snapshot.clinic.status_note,
      currentToken: snapshot.servingToken?.token_number ?? null,
      myToken: trackedTokenNumber,
      etaMins: aheadInfo?.estimatedWaitMins ?? 0,
      waitingCount: snapshot.waitingQueue.length,
      isServingNow: aheadInfo?.token?.status === 'SERVING',
      onDone: () => {
        setIsSpeaking(false);
      },
    });

    if (!result.spoken) {
      setIsSpeaking(false);
      setVoiceFallbackMessage(t.voiceFallbackHint);
    }
  };

  if (isLoading) {
    return (
      <main className="bg-editorial-hero flex min-h-screen items-center justify-center px-4 text-[#fbf3e8]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-10 w-10 text-[#f5b041] motion-safe:animate-spin" aria-hidden="true" />
          <p className="text-lg font-bold">{t.loadingQueue}</p>
        </div>
      </main>
    );
  }

  if (error || !snapshot) {
    return (
      <main className="bg-editorial-hero flex min-h-screen items-center justify-center px-4 text-[#fbf3e8]">
        <div className="w-full max-w-md rounded-3xl border border-red-400/50 bg-[#1b1109] p-6 text-center shadow-2xl">
          <AlertCircle className="mx-auto h-10 w-10 text-red-400" aria-hidden="true" />
          <h1 className="mt-3 text-xl font-black">{t.errorTitle}</h1>
          <p className="mt-1 text-base text-[#f3e8d8]/85">{error}</p>
          <button
            type="button"
            onClick={retry}
            className="mt-5 inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full bg-[#f5b041] px-6 text-lg font-black text-[#120b06] hover:bg-[#ffbe55]"
          >
            <RotateCcw className="h-5 w-5" aria-hidden="true" />
            {t.retryAction}
          </button>
        </div>
      </main>
    );
  }

  const cardIcons = [Stethoscope, UserCog, Tv, Volume2] as const;

  return (
    <div id="top" className="min-h-screen bg-[#120b06] text-[#fbf3e8]">
      {/* Sticky Minimal Glass Top Navigation */}
      <header
        className={`sticky top-0 z-30 border-b transition-all duration-300 ${
          isScrolled
            ? 'border-white/15 bg-[#120b06]/90 shadow-lg backdrop-blur-md'
            : 'border-white/10 bg-[#120b06]/55 backdrop-blur-sm'
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <a
            href="#top"
            className="inline-flex min-w-0 items-center gap-2.5 rounded-full focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f5b041] text-[#120b06]">
              <Stethoscope className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
            </span>
            <span className="truncate text-lg font-black tracking-tight text-white">
              {t.brandName}
            </span>
          </a>

          <nav
            className="hidden items-center gap-6 text-sm font-semibold text-[#fbf3e8]/85 md:flex"
            aria-label="Page sections"
          >
            <a href="#queue" className="transition-colors hover:text-[#f5b041]">
              {t.navLiveQueue}
            </a>
            <a href="#how-it-works" className="transition-colors hover:text-[#f5b041]">
              {t.navHowItWorks}
            </a>
            <a href="#clinic" className="transition-colors hover:text-[#f5b041]">
              {t.navClinic}
            </a>
            <a href="#signals" className="transition-colors hover:text-[#f5b041]">
              {t.navSignals}
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <Link
              to="/reception"
              className="hidden min-h-[44px] items-center rounded-full border border-white/30 px-4 text-sm font-bold text-[#fbf3e8] transition-colors hover:border-[#f5b041] hover:text-[#f5b041] lg:inline-flex"
            >
              {t.receptionLink}
            </Link>
            <LanguageToggle lang={lang} onChange={setLang} dark />
            <button
              type="button"
              disabled={isIssuing || snapshot.clinic.status === 'CLOSED'}
              onClick={() => void handleGetToken()}
              className="hidden min-h-[44px] items-center gap-1 rounded-full bg-[#f5b041] px-4 text-sm font-black text-[#120b06] transition-colors hover:bg-[#ffbe55] disabled:opacity-50 sm:inline-flex focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white"
            >
              <span>{t.getLiveToken}</span>
              <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* SECTION 1: Dark Obsidian + Warm Amber Glow Hero + Live Queue Tracker */}
        <section
          id="queue"
          className="bg-editorial-hero relative overflow-hidden border-b border-white/10"
        >
          {/* Pure-CSS floating warm amber ambient orbs (zero raster images) */}
          <div
            className="editorial-orb animate-orb-float pointer-events-none absolute -right-24 top-12 h-72 w-72 rounded-full opacity-55 lg:h-[460px] lg:w-[460px]"
            aria-hidden="true"
          />
          <div
            className="editorial-orb animate-orb-float-slow pointer-events-none absolute -left-24 bottom-8 h-56 w-56 rounded-full opacity-40 lg:h-80 lg:w-80"
            aria-hidden="true"
          />

          <div className="relative mx-auto max-w-7xl px-4 pt-6 pb-14 sm:px-6 lg:px-8 lg:pt-12 lg:pb-20">
            <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-12">
              {/* Left Column: Editorial Headline + Status Banner + Quick Picks */}
              <div className="space-y-5 lg:col-span-6 lg:pt-6">
                <div className="flex flex-wrap items-center gap-3">
                  <ConnectionBadge
                    connection={snapshot.connection}
                    lang={lang}
                    lastSavedToken={trackedTokenNumber ?? snapshot.servingToken?.token_number ?? null}
                    dark
                  />
                  <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#f5b041]">
                    {t.heroEyebrow}
                  </span>
                </div>

                <div>
                  <h1 className="text-4xl leading-[1.06] font-medium tracking-[-0.03em] text-white sm:text-5xl lg:text-[64px]">
                    {t.heroHeadlineLine1}
                    <br />
                    <span className="text-[#f5b041]">{t.heroHeadlineLine2}</span>
                  </h1>
                  <p className="mt-4 max-w-xl text-base leading-relaxed text-[#f3e8d8]/90 sm:text-lg">
                    {t.heroBody}
                  </p>
                </div>

                {/* Traffic-Light Doctor Status Banner */}
                <StatusBanner
                  clinicName={snapshot.clinic.name}
                  doctorName={snapshot.clinic.doctor_name}
                  status={snapshot.clinic.status}
                  statusNote={snapshot.clinic.status_note}
                  lang={lang}
                />

                {/* Up Next Quick-Track Chips */}
                {snapshot.waitingQueue.length > 0 && (
                  <div className="rounded-3xl border border-white/15 bg-white/5 p-4 backdrop-blur-sm">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#f5b041]">
                        {t.upNext}
                      </h2>
                      {snapshot.clinic.status === 'OPEN' && (
                        <span className="text-xs font-bold text-[#f3e8d8]/85">
                          {t.tvAvgWait(snapshot.clinic.avg_mins_per_patient)}
                        </span>
                      )}
                      {snapshot.clinic.status === 'BREAK' && (
                        <span className="text-xs font-bold text-amber-200">{t.etaPaused}</span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {snapshot.waitingQueue.slice(0, 5).map((token) => (
                        <button
                          key={token.id}
                          type="button"
                          onClick={() => {
                            persistTrackedToken(token.token_number);
                            lastAlertedKeyRef.current = null;
                          }}
                          className={`tabular-nums inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 text-sm font-black transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041] ${
                            trackedTokenNumber === token.token_number
                              ? 'border-[#f5b041] bg-[#f5b041] text-[#120b06]'
                              : token.priority === 'URGENT'
                                ? 'border-red-400 bg-red-900/75 text-white hover:bg-red-800'
                                : 'border-white/25 bg-white/10 text-[#fbf3e8] hover:bg-white/20'
                          }`}
                        >
                          <span>#{token.token_number}</span>
                          {token.priority === 'URGENT' && (
                            <span className="text-[11px] font-extrabold uppercase">
                              {t.urgentBadge}
                            </span>
                          )}
                        </button>
                      ))}
                      {snapshot.waitingQueue.length > 5 && (
                        <span className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-dashed border-white/25 px-3 text-xs font-bold text-[#f3e8d8]/80">
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          {snapshot.waitingQueue.length - 5}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column: Live Interactive Token Tracker (max-w-md mobile ergonomic) */}
              <div className="mx-auto w-full max-w-md space-y-4 lg:col-span-6 lg:ml-auto lg:mr-0">
                <TokenCard
                  lang={lang}
                  doctorStatus={snapshot.clinic.status}
                  servingToken={snapshot.servingToken}
                  waitingCount={snapshot.waitingQueue.length}
                  trackedTokenNumber={trackedTokenNumber}
                  aheadInfo={aheadInfo}
                  isSpeaking={isSpeaking}
                  voiceFallbackMessage={voiceFallbackMessage}
                  whatsAppUrl={whatsAppUrl}
                  onListen={handleListen}
                  onClearTracked={() => {
                    persistTrackedToken(null);
                    setPaperError(null);
                  }}
                />

                {actionError && (
                  <div
                    className="rounded-2xl border-2 border-red-400 bg-red-950/90 px-4 py-3 text-sm font-bold text-red-100"
                    role="alert"
                  >
                    {actionError}
                  </div>
                )}

                {/* Signature Paired Amber Pill CTA: Get Live Token */}
                <div className="flex items-stretch gap-2">
                  <button
                    type="button"
                    disabled={isIssuing || snapshot.clinic.status === 'CLOSED'}
                    onClick={() => void handleGetToken()}
                    className="inline-flex min-h-[64px] flex-1 items-center justify-center gap-2.5 rounded-full bg-[#f5b041] px-6 text-lg font-black text-[#120b06] shadow-xl transition-colors hover:bg-[#ffbe55] active:bg-[#e59f30] disabled:cursor-not-allowed disabled:bg-stone-500 disabled:text-stone-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white"
                  >
                    {isIssuing ? (
                      <>
                        <Loader2 className="h-6 w-6 motion-safe:animate-spin" aria-hidden="true" />
                        <span>{t.issuingToken}</span>
                      </>
                    ) : (
                      <>
                        <Ticket className="h-6 w-6 shrink-0" strokeWidth={2.5} aria-hidden="true" />
                        <span>{trackedTokenNumber === null ? t.getLiveToken : t.getNewToken}</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={isIssuing || snapshot.clinic.status === 'CLOSED'}
                    onClick={() => void handleGetToken()}
                    aria-label={trackedTokenNumber === null ? t.getLiveToken : t.getNewToken}
                    className="inline-flex min-h-[64px] w-[64px] shrink-0 items-center justify-center rounded-full bg-[#f5b041] text-[#120b06] shadow-xl transition-transform duration-200 hover:rotate-12 hover:bg-[#ffbe55] disabled:cursor-not-allowed disabled:bg-stone-500 disabled:text-stone-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white"
                  >
                    <ArrowUpRight className="h-6 w-6" strokeWidth={2.5} aria-hidden="true" />
                  </button>
                </div>

                {/* Opt-In Sound Alert Pill */}
                <button
                  type="button"
                  onClick={() => void handleToggleSound()}
                  aria-pressed={soundEnabled}
                  className={`inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full border-2 px-5 text-base font-extrabold transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041] ${
                    soundEnabled
                      ? 'border-emerald-400 bg-emerald-950/75 text-emerald-100 hover:bg-emerald-900/80'
                      : 'border-white/30 bg-white/8 text-[#fbf3e8] hover:border-[#f5b041] hover:bg-white/15'
                  }`}
                >
                  {soundEnabled ? (
                    <>
                      <Bell className="h-5 w-5 shrink-0" aria-hidden="true" />
                      <span>{t.soundAlertsOn}</span>
                    </>
                  ) : (
                    <>
                      <BellOff className="h-5 w-5 shrink-0" aria-hidden="true" />
                      <span>{t.enableSoundAlerts}</span>
                    </>
                  )}
                </button>

                {/* Track My Paper Token # Card */}
                <section className="rounded-3xl border border-[#e7d9c3] bg-[#fbf3e8] p-4 text-[#17110b] shadow-xl sm:p-5">
                  <form onSubmit={handleTrackSubmit} className="space-y-3" noValidate>
                    <div>
                      <label
                        htmlFor="paper-token-input"
                        className="block text-base font-extrabold text-[#17110b]"
                      >
                        {t.trackPaperToken}
                      </label>
                      <p className="mt-0.5 text-sm font-medium text-[#4c3d2e]">
                        {t.trackPaperHint}
                      </p>
                    </div>
                    <div className="flex gap-2.5">
                      <input
                        id="paper-token-input"
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={3}
                        value={paperInput}
                        onChange={(e) => {
                          setPaperError(null);
                          setPaperInput(e.target.value.replace(/\D/g, '').slice(0, 3));
                        }}
                        placeholder={t.tokenInputPlaceholder}
                        className="tabular-nums min-h-[56px] w-full flex-1 rounded-2xl border-2 border-[#17110b]/25 bg-white px-4 text-xl font-black text-[#17110b] placeholder:font-semibold placeholder:text-[#4c3d2e]/60 focus:border-[#17110b] focus:outline-none focus:ring-4 focus:ring-[#f5b041]"
                      />
                      <button
                        type="submit"
                        className="inline-flex min-h-[56px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#17110b] px-5 text-base font-extrabold text-[#fbf3e8] transition-colors hover:bg-[#2b1a0d] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
                      >
                        <Search className="h-5 w-5" aria-hidden="true" />
                        <span>{t.trackButton}</span>
                      </button>
                    </div>
                    {paperError && (
                      <p className="text-sm font-bold text-red-700" role="alert">
                        {paperError}
                      </p>
                    )}
                  </form>
                </section>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: Deep Amber Narrative + Hairline Checklist (Screenshot 2 vibe) */}
        <section
          id="how-it-works"
          className="bg-editorial-narrative relative overflow-hidden py-20 lg:py-28"
        >
          <div
            className="editorial-orb animate-orb-float-slow pointer-events-none absolute left-10 top-1/2 hidden h-64 w-64 -translate-y-1/2 rounded-full opacity-55 lg:block"
            aria-hidden="true"
          />
          <div
            className="editorial-orb animate-orb-float pointer-events-none absolute left-48 top-24 hidden h-36 w-36 rounded-full opacity-40 lg:block"
            aria-hidden="true"
          />

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-12">
              <div className="hidden lg:col-span-4 lg:block" aria-hidden="true" />
              <RevealSection className="lg:col-span-8">
                <p className="text-2xl leading-[1.32] font-medium tracking-[-0.02em] text-[#fbf3e8] sm:text-3xl lg:text-[40px]">
                  {t.narrativeLead}
                </p>

                <ul className="mt-10 divide-y divide-white/15 border-y border-white/15">
                  {t.narrativeBullets.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-3.5 py-4 text-base font-medium text-[#f3e8d8]/92 sm:text-lg"
                    >
                      <span
                        className="mt-2.5 h-2 w-2 shrink-0 rounded-full bg-[#f5b041]"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </RevealSection>
            </div>
          </div>
        </section>

        {/* SECTION 3: Warm Cream Editorial Band — People & Roles (Screenshot 3 vibe) */}
        <section id="clinic" className="bg-[#fbf3e8] py-20 text-[#17110b] lg:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-5 lg:sticky lg:top-28 lg:self-start">
                <RevealSection>
                  <h2 className="text-4xl leading-[1.06] font-medium tracking-[-0.03em] text-[#17110b] sm:text-5xl">
                    {t.clinicSectionHeadingLine1}
                    <br />
                    <span className="text-[#6a5642]">{t.clinicSectionHeadingLine2}</span>
                  </h2>
                  <p className="mt-4 max-w-md text-base leading-relaxed text-[#4c3d2e] sm:text-lg">
                    {t.clinicSectionBody}
                  </p>
                </RevealSection>
              </div>

              <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
                {t.clinicCards.map((card, index) => {
                  const Icon = cardIcons[index] ?? Stethoscope;
                  const isExpanded = expandedCardIndex === index;

                  return (
                    <RevealSection key={card.name} delayMs={index * 70}>
                      <article className="flex h-full flex-col rounded-2xl border border-[#e7d9c3] bg-[#efe5d5] p-3 transition-transform duration-300 hover:-translate-y-1">
                        <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#2b1a0d] via-[#1c120a] to-[#3f2410] text-[#fbf3e8]">
                          <div
                            className="editorial-orb pointer-events-none absolute -right-10 -bottom-10 h-36 w-36 rounded-full opacity-60"
                            aria-hidden="true"
                          />
                          <div className="relative flex flex-col items-center gap-2">
                            <Icon className="h-10 w-10 text-[#f5b041]" strokeWidth={1.75} aria-hidden="true" />
                            <span className="text-3xl font-black tracking-tight text-white/95 tabular-nums">
                              {card.initials}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setExpandedCardIndex(isExpanded ? null : index)}
                            aria-expanded={isExpanded}
                            aria-label={`${isExpanded ? 'Hide' : 'Show'} details for ${card.name}`}
                            className="absolute top-3 right-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#fbf3e8] text-[#17110b] shadow-sm transition-colors hover:bg-[#f5b041] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
                          >
                            {isExpanded ? (
                              <Minus className="h-5 w-5" aria-hidden="true" />
                            ) : (
                              <Plus className="h-5 w-5" aria-hidden="true" />
                            )}
                          </button>
                        </div>

                        <div className="px-2 pt-4 pb-2">
                          <h3 className="text-lg font-extrabold text-[#17110b]">{card.name}</h3>
                          <p className="text-sm font-medium text-[#4c3d2e]">{card.role}</p>
                          {isExpanded && (
                            <p className="mt-3 border-t border-[#17110b]/15 pt-3 text-sm leading-relaxed font-medium text-[#17110b]">
                              {card.detail}
                            </p>
                          )}
                        </div>
                      </article>
                    </RevealSection>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4: Golden Atmospheric Signals Band (Screenshot 4 vibe) */}
        <section
          id="signals"
          className="bg-editorial-signals relative overflow-hidden py-24 text-[#fbf3e8] lg:py-32"
        >
          {/* Layered CSS geometric arcs mirroring the warm golden lens curves */}
          <div
            className="editorial-arc pointer-events-none absolute -bottom-56 left-1/2 h-[540px] w-[540px] -translate-x-1/2 rounded-full border lg:h-[780px] lg:w-[780px]"
            aria-hidden="true"
          />
          <div
            className="editorial-arc pointer-events-none absolute -bottom-40 left-1/3 h-[420px] w-[420px] -translate-x-1/2 rounded-full border lg:h-[620px] lg:w-[620px]"
            aria-hidden="true"
          />

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-12">
              <div className="hidden lg:col-span-4 lg:flex lg:items-end">
                <Activity className="h-12 w-12 text-[#f5b041]/80" strokeWidth={1.5} aria-hidden="true" />
              </div>
              <RevealSection className="space-y-10 lg:col-span-8">
                <h2 className="text-3xl leading-[1.18] font-medium tracking-[-0.025em] text-white sm:text-4xl lg:text-[46px]">
                  {t.signalsHeadline}
                </h2>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl border border-white/15 bg-black/25 p-5 backdrop-blur-sm">
                    <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#f5b041]">
                      {t.signalsCurrentLabel}
                    </p>
                    <p className="tabular-nums mt-2 text-5xl font-black text-white">
                      {snapshot.servingToken ? `#${snapshot.servingToken.token_number}` : '—'}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/15 bg-black/25 p-5 backdrop-blur-sm">
                    <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#f5b041]">
                      {t.signalsWaitingLabel}
                    </p>
                    <p className="tabular-nums mt-2 text-5xl font-black text-white">
                      {snapshot.waitingQueue.length}
                    </p>
                  </div>
                  {snapshot.clinic.status === 'OPEN' ? (
                    <div className="rounded-2xl border border-white/15 bg-black/25 p-5 backdrop-blur-sm">
                      <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#f5b041]">
                        {t.signalsAvgLabel}
                      </p>
                      <p className="tabular-nums mt-2 text-4xl font-black text-white">
                        {t.minsShort(snapshot.clinic.avg_mins_per_patient)}
                      </p>
                    </div>
                  ) : snapshot.clinic.status === 'BREAK' ? (
                    <div className="rounded-2xl border border-amber-300/40 bg-amber-950/60 p-5 backdrop-blur-sm">
                      <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-amber-200">
                        {t.statusShort.BREAK}
                      </p>
                      <p className="mt-2 text-lg font-extrabold text-white">{t.etaPaused}</p>
                    </div>
                  ) : null}
                </div>

                <p className="max-w-xl text-base leading-relaxed text-[#f3e8d8]/85 sm:text-lg">
                  {t.signalsBody}
                </p>
              </RevealSection>
            </div>
          </div>
        </section>

        {/* SECTION 5: Warm Cream View Switcher Strip (Screenshot 6 vibe) */}
        <section className="bg-[#fbf3e8] py-20 text-[#17110b] lg:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <RevealSection>
              <h2 className="text-3xl font-medium tracking-[-0.03em] text-[#17110b] sm:text-5xl">
                {t.viewsHeading}
              </h2>
            </RevealSection>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {t.viewsCards.map((item, idx) => {
                const Icon = idx === 0 ? Stethoscope : idx === 1 ? UserCog : Monitor;
                const inner = (
                  <>
                    <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-[#1f130a] via-[#120b06] to-[#3a210f] text-[#fbf3e8]">
                      <div
                        className="editorial-orb pointer-events-none absolute -top-10 -left-10 h-32 w-32 rounded-full opacity-55"
                        aria-hidden="true"
                      />
                      <span className="absolute top-3.5 left-3.5 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#fbf3e8] text-[#17110b] transition-transform duration-300 group-hover:scale-105 group-hover:bg-[#f5b041]">
                        {idx === 2 ? (
                          <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                        ) : (
                          <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
                        )}
                      </span>
                      <Icon
                        className="relative h-14 w-14 text-[#f5b041] transition-transform duration-300 group-hover:scale-110"
                        strokeWidth={1.6}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="pt-4">
                      <h3 className="text-xl font-extrabold text-[#17110b]">{item.title}</h3>
                      <p className="text-sm font-semibold text-[#4c3d2e]">{item.subtitle}</p>
                      <p className="mt-2 text-sm leading-relaxed text-[#4c3d2e]">
                        {item.caption}
                      </p>
                    </div>
                  </>
                );

                return (
                  <RevealSection key={item.title} delayMs={idx * 80}>
                    {item.target === 'top' ? (
                      <a
                        href="#queue"
                        className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
                      >
                        {inner}
                      </a>
                    ) : (
                      <Link
                        to={item.target}
                        className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
                      >
                        {inner}
                      </Link>
                    )}
                  </RevealSection>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Dark Espresso Footer */}
      <footer className="border-t border-white/10 bg-[#120b06] py-10 text-[#fbf3e8]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <p className="text-lg font-black tracking-tight text-white">{t.brandName}</p>
            <p className="mt-1 text-sm font-medium text-[#f3e8d8]/75">{t.opdHoursNote}</p>
            <p className="mt-1 text-xs font-semibold text-[#f3e8d8]/65">{t.mockModeNote}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/reception"
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-white/25 px-4 text-sm font-bold text-[#fbf3e8] hover:border-[#f5b041] hover:text-[#f5b041] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
            >
              <UserCog className="h-4 w-4" aria-hidden="true" />
              <span>{t.receptionLink}</span>
            </Link>
            <Link
              to="/tv"
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-white/25 px-4 text-sm font-bold text-[#fbf3e8] hover:border-[#f5b041] hover:text-[#f5b041] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
            >
              <Monitor className="h-4 w-4" aria-hidden="true" />
              <span>{t.tvLink}</span>
            </Link>
            <a
              href="#top"
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full bg-[#f5b041] px-4 text-sm font-black text-[#120b06] hover:bg-[#ffbe55] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white"
            >
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
              <span>{t.backToTop}</span>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
