import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowRightCircle,
  CheckCircle2,
  Clock,
  Loader2,
  Lock,
  MessageCircle,
  Monitor,
  QrCode,
  RotateCcw,
  SkipForward,
  UserPlus,
  X,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useClinicQueue } from '../hooks/useClinicQueue';
import { getTranslations, useLanguage } from '../i18n/translations';
import {
  callNextPatient,
  issueToken,
  markUrgent,
  resetDemo,
  skipToken,
  toggleDoctorStatus,
} from '../services/queueService';
import type { DoctorStatus, QueueToken, TokenPriority } from '../types/queue';
import { formatElapsedMinutes } from '../lib/waitTime';
import { buildWalkInSlipMessage, buildWhatsAppUrl } from '../lib/whatsapp';
import { ConnectionBadge } from '../components/ConnectionBadge';
import { LanguageToggle } from '../components/LanguageToggle';
import { PinGate } from '../components/PinGate';
import { QueueList } from '../components/QueueList';
import { QrModal } from '../components/QrModal';

const CLINIC_ID = import.meta.env.VITE_CLINIC_ID || 'bihta-phc';
const PIN_STORAGE_KEY = 'waitless_rural_reception_unlocked_v1';
const RECEPTION_PIN = import.meta.env.VITE_RECEPTION_PIN || '1234';

export function ReceptionView() {
  const [lang, setLang] = useLanguage();
  const t = getTranslations(lang);
  const { snapshot, isLoading, error, retry } = useClinicQueue(CLINIC_ID);

  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.sessionStorage.getItem(PIN_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [noteInput, setNoteInput] = useState<string>('');
  const [noteDirty, setNoteDirty] = useState<boolean>(false);
  const [isCallingNext, setIsCallingNext] = useState<boolean>(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<boolean>(false);
  const [busyTokenId, setBusyTokenId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [walkInOpen, setWalkInOpen] = useState<boolean>(false);
  const [walkInLabel, setWalkInLabel] = useState<string>('');
  const [walkInPhone, setWalkInPhone] = useState<string>('');
  const [walkInPriority, setWalkInPriority] = useState<TokenPriority>('NORMAL');
  const [isIssuingWalkIn, setIsIssuingWalkIn] = useState<boolean>(false);
  const [issuedWalkIn, setIssuedWalkIn] = useState<QueueToken | null>(null);

  const [resetConfirmOpen, setResetConfirmOpen] = useState<boolean>(false);
  const [isResetting, setIsResetting] = useState<boolean>(false);
  const [qrOpen, setQrOpen] = useState<boolean>(false);

  useEffect(() => {
    if (snapshot && !noteDirty) {
      setNoteInput(snapshot.clinic.status_note);
    }
  }, [snapshot, noteDirty]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    if (!walkInOpen && !resetConfirmOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setWalkInOpen(false);
        setResetConfirmOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [walkInOpen, resetConfirmOpen]);

  const handleUnlock = () => {
    setIsUnlocked(true);
    try {
      window.sessionStorage.setItem(PIN_STORAGE_KEY, 'true');
    } catch {
      // Ignore storage errors.
    }
  };

  const handleLock = () => {
    setIsUnlocked(false);
    try {
      window.sessionStorage.removeItem(PIN_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
  };

  if (!isUnlocked) {
    return (
      <PinGate
        expectedPin={RECEPTION_PIN}
        lang={lang}
        onLanguageChange={setLang}
        onUnlock={handleUnlock}
      />
    );
  }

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
        <div className="w-full max-w-md rounded-3xl border border-red-400/50 bg-[#1b1109] p-6 text-center">
          <h1 className="text-xl font-black">{t.errorTitle}</h1>
          <p className="mt-1 text-base text-[#f3e8d8]/85">{error}</p>
          <button
            type="button"
            onClick={retry}
            className="mt-5 inline-flex min-h-[56px] w-full items-center justify-center rounded-full bg-[#f5b041] px-6 text-lg font-black text-[#120b06]"
          >
            {t.retryAction}
          </button>
        </div>
      </main>
    );
  }

  const nextWaiting = snapshot.waitingQueue[0] ?? null;

  const showError = (err: unknown) => {
    setActionError(err instanceof Error ? err.message : t.errorTitle);
  };

  const handleCallNext = async () => {
    if (isCallingNext) return;
    setActionError(null);
    setIsCallingNext(true);
    try {
      const called = await callNextPatient(CLINIC_ID);
      if (called) {
        setToast(`#${called.token_number} — ${called.patient_label}`);
      } else {
        setToast(t.queueEmpty);
      }
    } catch (err) {
      showError(err);
    } finally {
      setIsCallingNext(false);
    }
  };

  const handleStatusChange = async (nextStatus: DoctorStatus, overrideNote?: string) => {
    if (isUpdatingStatus) return;
    setActionError(null);
    setIsUpdatingStatus(true);
    try {
      const noteToSave =
        overrideNote !== undefined ? overrideNote : nextStatus === 'OPEN' ? '' : noteInput;
      await toggleDoctorStatus(CLINIC_ID, nextStatus, noteToSave);
      setNoteDirty(false);
      setNoteInput(noteToSave);
      setToast(`${t.statusTitle[nextStatus]}${noteToSave.trim() ? ` · ${noteToSave.trim()}` : ''}`);
    } catch (err) {
      showError(err);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleNoteSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActionError(null);
    setIsUpdatingStatus(true);
    try {
      await toggleDoctorStatus(CLINIC_ID, snapshot.clinic.status, noteInput);
      setNoteDirty(false);
      setToast(t.noteUpdatedToast);
    } catch (err) {
      showError(err);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleTogglePriority = async (tokenId: string, nextPriority: TokenPriority) => {
    setActionError(null);
    setBusyTokenId(tokenId);
    try {
      await markUrgent(tokenId, nextPriority);
    } catch (err) {
      showError(err);
    } finally {
      setBusyTokenId(null);
    }
  };

  const handleSkip = async (tokenId: string, tokenNumber: number) => {
    setActionError(null);
    setBusyTokenId(tokenId);
    try {
      await skipToken(tokenId);
      setToast(t.tokenSkippedToast(tokenNumber));
    } catch (err) {
      showError(err);
    } finally {
      setBusyTokenId(null);
    }
  };

  const openWalkInModal = () => {
    setWalkInLabel('');
    setWalkInPhone('');
    setWalkInPriority('NORMAL');
    setIssuedWalkIn(null);
    setWalkInOpen(true);
  };

  const handleIssueWalkIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isIssuingWalkIn) return;
    setActionError(null);
    setIsIssuingWalkIn(true);
    try {
      const trimmedPhone = walkInPhone.trim();
      const created = await issueToken({
        clinicId: CLINIC_ID,
        patientLabel: walkInLabel,
        ...(trimmedPhone ? { phone: trimmedPhone } : {}),
        priority: walkInPriority,
      });
      setIssuedWalkIn(created);
    } catch (err) {
      showError(err);
    } finally {
      setIsIssuingWalkIn(false);
    }
  };

  const handleConfirmReset = async () => {
    if (isResetting) return;
    setActionError(null);
    setIsResetting(true);
    try {
      await resetDemo(CLINIC_ID);
      setNoteDirty(false);
      setResetConfirmOpen(false);
      setToast(t.resetDoneToast);
    } catch (err) {
      showError(err);
    } finally {
      setIsResetting(false);
    }
  };

  const walkInWhatsAppUrl = issuedWalkIn
    ? buildWhatsAppUrl(
        buildWalkInSlipMessage({
          lang,
          clinicName: snapshot.clinic.name,
          tokenNumber: issuedWalkIn.token_number,
          patientLabel: issuedWalkIn.patient_label,
          isUrgent: issuedWalkIn.priority === 'URGENT',
          appUrl: `${window.location.origin}/`,
        }),
        issuedWalkIn.phone,
      )
    : null;

  return (
    <div className="min-h-screen bg-[#fbf3e8] text-[#17110b]">
      {/* Dark Espresso Glass Sticky Header */}
      <header className="sticky top-0 z-20 border-b border-white/15 bg-[#120b06]/95 text-[#fbf3e8] shadow-md backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="tabular-nums flex h-12 min-w-[54px] shrink-0 items-center justify-center rounded-xl bg-[#f5b041] px-2 text-xl font-black text-[#120b06]">
              {snapshot.servingToken ? `#${snapshot.servingToken.token_number}` : '—'}
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-lg font-black text-white">
                {snapshot.clinic.name}
              </h1>
              <p className="truncate text-xs font-semibold text-[#f3e8d8]/80">
                {t.receptionLink} · {snapshot.clinic.doctor_name}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <LanguageToggle lang={lang} onChange={setLang} dark />
            <button
              type="button"
              onClick={() => setQrOpen(true)}
              aria-label={t.showQr}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 text-sm font-extrabold text-[#fbf3e8] hover:border-[#f5b041] hover:text-[#f5b041] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
            >
              <QrCode className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">{t.showQr}</span>
            </button>
            <button
              type="button"
              onClick={handleLock}
              aria-label={t.lockDesk}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 text-sm font-extrabold text-[#fbf3e8] hover:border-[#f5b041] hover:text-[#f5b041] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">{t.lockDesk}</span>
            </button>
          </div>
        </div>
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 border-t border-white/10 px-4 py-2">
          <ConnectionBadge
            connection={snapshot.connection}
            lang={lang}
            lastSavedToken={snapshot.servingToken?.token_number ?? null}
            dark
          />
          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="inline-flex min-h-[40px] items-center rounded-full border border-white/25 px-3.5 text-sm font-bold text-[#fbf3e8] hover:border-[#f5b041] hover:text-[#f5b041] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
            >
              {t.patientLink}
            </Link>
            <Link
              to="/tv"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/25 px-3.5 text-sm font-bold text-[#fbf3e8] hover:border-[#f5b041] hover:text-[#f5b041] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
            >
              <Monitor className="h-4 w-4" aria-hidden="true" />
              <span>{t.tvLink}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-5 px-4 pt-5 pb-14">
        {/* Toast / Error Feedback */}
        {toast && (
          <div
            className="rounded-2xl border-2 border-emerald-800 bg-emerald-700 px-4 py-3 text-base font-extrabold text-white shadow-md"
            role="status"
            aria-live="polite"
          >
            {toast}
          </div>
        )}
        {actionError && (
          <div
            className="rounded-2xl border-2 border-red-800 bg-red-50 px-4 py-3 text-sm font-bold text-red-900"
            role="alert"
          >
            {actionError}
          </div>
        )}

        {/* Primary One-Handed Controls */}
        <section className="grid gap-3 sm:grid-cols-[1.5fr_1fr]">
          <button
            type="button"
            disabled={isCallingNext || nextWaiting === null}
            onClick={() => void handleCallNext()}
            className="flex min-h-[84px] flex-col items-center justify-center rounded-3xl border-2 border-emerald-950 bg-emerald-700 px-5 py-3 text-white shadow-lg transition-colors hover:bg-emerald-800 active:bg-emerald-900 disabled:cursor-not-allowed disabled:border-stone-400 disabled:bg-stone-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
          >
            <span className="inline-flex items-center gap-2.5 text-2xl font-black">
              {isCallingNext ? (
                <Loader2 className="h-7 w-7 motion-safe:animate-spin" aria-hidden="true" />
              ) : (
                <ArrowRightCircle className="h-7 w-7" strokeWidth={2.5} aria-hidden="true" />
              )}
              <span>{isCallingNext ? t.callingNext : t.nextPatient}</span>
            </span>
            <span className="mt-1 text-sm font-bold text-white/95">
              {nextWaiting
                ? `${t.nextUpPrefix} #${nextWaiting.token_number} · ${nextWaiting.patient_label}${
                    nextWaiting.priority === 'URGENT' ? ` (${t.urgentBadge})` : ''
                  }`
                : t.queueEmpty}
            </span>
          </button>

          <button
            type="button"
            onClick={openWalkInModal}
            className="flex min-h-[84px] items-center justify-center gap-2.5 rounded-3xl bg-[#f5b041] px-5 py-3 text-xl font-black text-[#120b06] shadow-lg transition-colors hover:bg-[#ffbe55] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#17110b]"
          >
            <UserPlus className="h-6 w-6" strokeWidth={2.5} aria-hidden="true" />
            <span>{t.addWalkIn}</span>
          </button>
        </section>

        {/* Currently Serving Card */}
        <section className="rounded-3xl border border-[#e7d9c3] bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-4">
              <div className="tabular-nums flex h-16 min-w-[78px] items-center justify-center rounded-2xl bg-[#17110b] px-3 text-3xl font-black text-[#f5b041]">
                {snapshot.servingToken ? `#${snapshot.servingToken.token_number}` : '—'}
              </div>
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#4c3d2e]">
                  {t.currentlyServingHeading}
                </p>
                <p className="text-xl font-black text-[#17110b]">
                  {snapshot.servingToken
                    ? snapshot.servingToken.patient_label
                    : t.noPatientServing}
                </p>
                {snapshot.servingToken && (
                  <p className="text-sm font-semibold text-[#4c3d2e]">
                    {formatElapsedMinutes(snapshot.servingToken.served_at, lang)}
                  </p>
                )}
              </div>
            </div>

            {snapshot.servingToken && (
              <button
                type="button"
                disabled={busyTokenId === snapshot.servingToken.id}
                onClick={() =>
                  snapshot.servingToken &&
                  void handleSkip(snapshot.servingToken.id, snapshot.servingToken.token_number)
                }
                className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-full border-2 border-amber-700 bg-amber-50 px-5 text-sm font-extrabold text-amber-950 hover:bg-amber-100 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
              >
                <SkipForward className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.skipCurrent}</span>
              </button>
            )}
          </div>
        </section>

        {/* 3-State Doctor Status Control + Quick Note Chips */}
        <section className="rounded-3xl border border-[#e7d9c3] bg-white p-5 shadow-sm">
          <h2 className="text-lg font-extrabold text-[#17110b]">{t.doctorStatusControl}</h2>
          <div className="mt-3 grid grid-cols-3 gap-2.5">
            {(['OPEN', 'BREAK', 'CLOSED'] as const).map((statusOption) => {
              const active = snapshot.clinic.status === statusOption;
              const Icon =
                statusOption === 'OPEN'
                  ? CheckCircle2
                  : statusOption === 'BREAK'
                    ? Clock
                    : XCircle;
              const styleClass =
                statusOption === 'OPEN'
                  ? active
                    ? 'border-emerald-900 bg-emerald-700 text-white'
                    : 'border-emerald-700/35 bg-emerald-50 text-emerald-950 hover:bg-emerald-100'
                  : statusOption === 'BREAK'
                    ? active
                      ? 'border-amber-900 bg-amber-700 text-white'
                      : 'border-amber-700/35 bg-amber-50 text-amber-950 hover:bg-amber-100'
                    : active
                      ? 'border-red-900 bg-red-700 text-white'
                      : 'border-red-700/35 bg-red-50 text-red-950 hover:bg-red-100';

              return (
                <button
                  key={statusOption}
                  type="button"
                  disabled={isUpdatingStatus}
                  aria-pressed={active}
                  onClick={() => void handleStatusChange(statusOption)}
                  className={`inline-flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-2xl border-2 px-2 py-2 text-sm font-black transition-colors disabled:opacity-60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041] ${styleClass}`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span className="text-center leading-tight">{t.statusShort[statusOption]}</span>
                </button>
              );
            })}
          </div>

          {/* Preset note chips for 1-tap compounder updates */}
          <div className="mt-3 flex flex-wrap gap-2">
            {t.notePresets.map((preset) => (
              <button
                key={preset}
                type="button"
                disabled={isUpdatingStatus}
                onClick={() => {
                  const targetStatus: DoctorStatus =
                    snapshot.clinic.status === 'OPEN' ? 'BREAK' : snapshot.clinic.status;
                  void handleStatusChange(targetStatus, preset);
                }}
                className="min-h-[44px] rounded-full border border-[#d8c7ac] bg-[#fbf3e8] px-3.5 text-xs font-bold text-[#17110b] transition-colors hover:bg-[#e7d9c3] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
              >
                {preset}
              </button>
            ))}
          </div>

          <form onSubmit={(e) => void handleNoteSubmit(e)} className="mt-3 flex gap-2">
            <label htmlFor="doctor-status-note" className="sr-only">
              {t.statusNotePlaceholder}
            </label>
            <input
              id="doctor-status-note"
              type="text"
              value={noteInput}
              onChange={(e) => {
                setNoteDirty(true);
                setNoteInput(e.target.value);
              }}
              placeholder={t.statusNotePlaceholder}
              className="min-h-[56px] flex-1 rounded-2xl border-2 border-[#17110b]/20 bg-[#fbf3e8] px-4 text-base font-semibold text-[#17110b] placeholder:text-[#4c3d2e]/65 focus:border-[#17110b] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#f5b041]"
            />
            <button
              type="submit"
              disabled={isUpdatingStatus}
              className="min-h-[56px] shrink-0 rounded-full bg-[#17110b] px-5 text-sm font-extrabold text-[#fbf3e8] transition-colors hover:bg-[#2b1a0d] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
            >
              {t.updateNote}
            </button>
          </form>
        </section>

        {/* Live Priority-Sorted Waiting Queue */}
        <QueueList
          waitingQueue={snapshot.waitingQueue}
          lang={lang}
          busyTokenId={busyTokenId}
          onTogglePriority={(id, priority) => void handleTogglePriority(id, priority)}
          onSkip={(id, num) => void handleSkip(id, num)}
        />

        {/* Compact Reset Demo Action (with Confirm Modal) */}
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-[#17110b]/25 bg-white px-5 text-sm font-bold text-[#4c3d2e] transition-colors hover:border-red-700 hover:bg-red-50 hover:text-red-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{t.resetDemo}</span>
          </button>
        </div>
      </main>

      {/* Walk-In Token Modal */}
      {walkInOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#120b06]/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="walkin-modal-title"
          onClick={() => setWalkInOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-[#e7d9c3] bg-[#fbf3e8] p-6 text-[#17110b] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <h2 id="walkin-modal-title" className="text-2xl font-black">
                {issuedWalkIn ? t.walkInIssuedTitle(issuedWalkIn.token_number) : t.walkInModalTitle}
              </h2>
              <button
                type="button"
                onClick={() => setWalkInOpen(false)}
                aria-label={t.closeAction}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#17110b]/20 bg-white text-[#17110b] hover:bg-[#e7d9c3] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {issuedWalkIn ? (
              <div className="mt-5 space-y-4 text-center">
                <div className="rounded-2xl border-2 border-emerald-700 bg-emerald-50 p-5">
                  <p className="tabular-nums text-[72px] leading-none font-black text-emerald-900">
                    #{issuedWalkIn.token_number}
                  </p>
                  <p className="mt-2 text-lg font-extrabold text-[#17110b]">
                    {issuedWalkIn.patient_label}
                  </p>
                  {issuedWalkIn.priority === 'URGENT' && (
                    <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-red-700 px-3 py-1 text-xs font-extrabold text-white">
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      {t.urgentBadge}
                    </span>
                  )}
                </div>

                {walkInWhatsAppUrl && (
                  <a
                    href={walkInWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full bg-emerald-700 px-5 text-base font-extrabold text-white hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
                  >
                    <MessageCircle className="h-5 w-5" aria-hidden="true" />
                    <span>{t.sendWhatsAppSlip}</span>
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => setWalkInOpen(false)}
                  className="inline-flex min-h-[56px] w-full items-center justify-center rounded-full bg-[#17110b] px-5 text-base font-extrabold text-[#fbf3e8] hover:bg-[#2b1a0d] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
                >
                  {t.doneAction}
                </button>
              </div>
            ) : (
              <form onSubmit={(e) => void handleIssueWalkIn(e)} className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="walkin-label"
                    className="mb-1 block text-sm font-extrabold text-[#17110b]"
                  >
                    {t.patientLabelField}
                  </label>
                  <input
                    id="walkin-label"
                    type="text"
                    value={walkInLabel}
                    onChange={(e) => setWalkInLabel(e.target.value)}
                    placeholder={t.patientLabelPlaceholder}
                    className="min-h-[56px] w-full rounded-2xl border-2 border-[#17110b]/20 bg-white px-4 text-base font-semibold text-[#17110b] focus:border-[#17110b] focus:outline-none focus:ring-4 focus:ring-[#f5b041]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="walkin-phone"
                    className="mb-1 block text-sm font-extrabold text-[#17110b]"
                  >
                    {t.phoneField}
                  </label>
                  <input
                    id="walkin-phone"
                    type="tel"
                    inputMode="tel"
                    value={walkInPhone}
                    onChange={(e) => setWalkInPhone(e.target.value)}
                    placeholder={t.phonePlaceholder}
                    className="min-h-[56px] w-full rounded-2xl border-2 border-[#17110b]/20 bg-white px-4 text-base font-semibold text-[#17110b] focus:border-[#17110b] focus:outline-none focus:ring-4 focus:ring-[#f5b041]"
                  />
                </div>

                <div>
                  <p className="mb-1.5 text-sm font-extrabold text-[#17110b]">{t.priorityField}</p>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(['NORMAL', 'URGENT'] as const).map((option) => {
                      const active = walkInPriority === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setWalkInPriority(option)}
                          className={`inline-flex min-h-[56px] items-center justify-center gap-1.5 rounded-full border-2 text-sm font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041] ${
                            option === 'URGENT'
                              ? active
                                ? 'border-red-900 bg-red-700 text-white'
                                : 'border-red-700/40 bg-red-50 text-red-900'
                              : active
                                ? 'border-[#17110b] bg-[#17110b] text-[#fbf3e8]'
                                : 'border-[#17110b]/25 bg-white text-[#17110b]'
                          }`}
                        >
                          {option === 'URGENT' && <AlertTriangle className="h-4 w-4" aria-hidden="true" />}
                          <span>{option === 'URGENT' ? t.urgentBadge : t.normalBadge}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex gap-2.5 pt-1">
                  <button
                    type="submit"
                    disabled={isIssuingWalkIn}
                    className="inline-flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-full bg-[#f5b041] px-5 text-base font-black text-[#120b06] hover:bg-[#ffbe55] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#17110b]"
                  >
                    {isIssuingWalkIn ? (
                      <Loader2 className="h-5 w-5 motion-safe:animate-spin" aria-hidden="true" />
                    ) : (
                      <UserPlus className="h-5 w-5" aria-hidden="true" />
                    )}
                    <span>{t.issueWalkInSubmit}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setWalkInOpen(false)}
                    className="min-h-[56px] rounded-full border-2 border-[#17110b]/25 bg-white px-5 text-base font-bold text-[#17110b] hover:bg-[#e7d9c3]"
                  >
                    {t.cancelAction}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Reset Demo Confirmation Modal */}
      {resetConfirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#120b06]/80 p-4 backdrop-blur-sm"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
          onClick={() => setResetConfirmOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl border-2 border-red-800 bg-[#fbf3e8] p-6 text-[#17110b] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="reset-dialog-title" className="text-2xl font-black">
              {t.resetConfirmTitle}
            </h2>
            <p className="mt-2 text-base font-medium text-[#4c3d2e]">{t.resetConfirmBody}</p>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                disabled={isResetting}
                onClick={() => void handleConfirmReset()}
                className="inline-flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-full bg-red-700 px-5 text-base font-extrabold text-white hover:bg-red-800 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
              >
                <RotateCcw className="h-5 w-5" aria-hidden="true" />
                <span>{t.resetConfirmAction}</span>
              </button>
              <button
                type="button"
                onClick={() => setResetConfirmOpen(false)}
                className="min-h-[56px] rounded-full border-2 border-[#17110b]/25 bg-white px-5 text-base font-bold text-[#17110b] hover:bg-[#e7d9c3] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
              >
                {t.cancelAction}
              </button>
            </div>
          </div>
        </div>
      )}

      <QrModal
        isOpen={qrOpen}
        url={`${window.location.origin}/`}
        clinicName={snapshot.clinic.name}
        lang={lang}
        onClose={() => setQrOpen(false)}
      />
    </div>
  );
}
