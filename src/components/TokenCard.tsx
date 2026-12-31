import {
  AlertTriangle,
  ArrowLeftRight,
  BellRing,
  CheckCircle2,
  Clock,
  MessageCircle,
  PauseCircle,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { DoctorStatus, Language, QueueToken } from '../types/queue';
import { getTranslations } from '../i18n/translations';
import type { TokenAheadInfo } from '../lib/waitTime';

interface TokenCardProps {
  lang: Language;
  doctorStatus: DoctorStatus;
  servingToken: QueueToken | null;
  waitingCount: number;
  trackedTokenNumber: number | null;
  aheadInfo: TokenAheadInfo | null;
  isSpeaking: boolean;
  voiceFallbackMessage: string | null;
  whatsAppUrl: string | null;
  onListen: () => void;
  onClearTracked: () => void;
}

export function TokenCard({
  lang,
  doctorStatus,
  servingToken,
  waitingCount,
  trackedTokenNumber,
  aheadInfo,
  isSpeaking,
  voiceFallbackMessage,
  whatsAppUrl,
  onListen,
  onClearTracked,
}: TokenCardProps) {
  const t = getTranslations(lang);
  const trackedToken = aheadInfo?.token ?? null;
  const isTrackedWaiting = trackedToken?.status === 'WAITING';
  const isTrackedServing = trackedToken?.status === 'SERVING';
  const isTrackedDone = trackedToken?.status === 'DONE';
  const isTrackedSkipped = trackedToken?.status === 'SKIPPED';
  const isAlmostTurn =
    isTrackedWaiting &&
    doctorStatus === 'OPEN' &&
    aheadInfo !== null &&
    aheadInfo.positionsAhead >= 0 &&
    aheadInfo.positionsAhead <= 3;

  return (
    <div className="space-y-4">
      {/* Now Serving Hero Card — Warm Cream Editorial Surface */}
      <section
        className="rounded-3xl border border-[#e7d9c3] bg-[#fbf3e8] p-5 text-[#17110b] shadow-2xl sm:p-6"
        aria-label={t.nowServing}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#4c3d2e]">
              {t.nowServing}
            </p>
            <div className="mt-1.5 flex items-baseline gap-2.5">
              {servingToken !== null ? (
                <span className="tabular-nums text-7xl leading-none font-black tracking-tight text-[#17110b] sm:text-8xl">
                  {servingToken.token_number}
                </span>
              ) : (
                <span className="text-4xl font-black text-[#4c3d2e]">—</span>
              )}
              {servingToken?.priority === 'URGENT' && (
                <span className="inline-flex items-center gap-1 rounded-full border-2 border-red-700 bg-red-100 px-2.5 py-1 text-xs font-extrabold text-red-900">
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.urgentBadge}
                </span>
              )}
            </div>
            <p className="mt-2.5 text-base font-bold text-[#4c3d2e]">
              {servingToken !== null ? t.waitingInQueue(waitingCount) : t.noPatientServing}
            </p>
          </div>

          <button
            type="button"
            onClick={onListen}
            className={`inline-flex min-h-[64px] shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border-2 px-4 py-2 text-sm font-extrabold transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041] ${
              isSpeaking
                ? 'border-[#b45309] bg-[#f5b041] text-[#120b06]'
                : 'border-[#17110b] bg-[#17110b] text-[#fbf3e8] hover:bg-[#2b1a0d]'
            }`}
            aria-label={isSpeaking ? t.speakingLabel : t.listenButton}
          >
            <Volume2 className="h-6 w-6" strokeWidth={2.5} aria-hidden="true" />
            <span>{isSpeaking ? t.speakingLabel : t.listenButton}</span>
          </button>
        </div>

        {voiceFallbackMessage && (
          <div
            className="mt-3 flex items-start gap-2 rounded-2xl border border-amber-700/30 bg-amber-50 px-3.5 py-2.5 text-sm font-medium text-amber-950"
            role="status"
          >
            <VolumeX className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
            <span>{voiceFallbackMessage}</span>
          </div>
        )}
      </section>

      {/* High-contrast Your Turn / 3-Spots-Away Alert */}
      {isTrackedServing && (
        <section
          className="animate-ready-glow rounded-3xl border-2 border-emerald-300 bg-emerald-700 p-5 text-white shadow-xl"
          role="alert"
          aria-live="assertive"
        >
          <div className="flex items-start gap-3">
            <BellRing className="mt-0.5 h-8 w-8 shrink-0" strokeWidth={2.5} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <h3 className="text-2xl font-black tracking-tight">{t.yourTurnTitle}</h3>
              <p className="mt-1 text-base font-medium text-white/95">{t.yourTurnBody}</p>
              {whatsAppUrl && (
                <a
                  href={whatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full border-2 border-white/75 bg-emerald-900 px-5 text-base font-extrabold text-white transition-colors hover:bg-emerald-950 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
                >
                  <MessageCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>{t.shareWhatsApp}</span>
                </a>
              )}
            </div>
          </div>
        </section>
      )}

      {isAlmostTurn && aheadInfo !== null && (
        <section
          className="animate-ready-glow rounded-3xl border-4 border-emerald-700 bg-emerald-50 p-5 text-emerald-950 shadow-xl"
          role="alert"
          aria-live="assertive"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-700 text-white">
              <BellRing className="h-7 w-7" strokeWidth={2.5} aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-xl font-black tracking-tight">
                {t.alertReadyTitle(aheadInfo.positionsAhead)}
              </h3>
              <p className="mt-1 text-base font-semibold text-emerald-900">
                {t.alertReadyBody}
              </p>
              {whatsAppUrl && (
                <a
                  href={whatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full bg-emerald-700 px-5 text-base font-extrabold text-white transition-colors hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
                >
                  <MessageCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>{t.shareWhatsApp}</span>
                </a>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Tracked Patient Token Card */}
      {trackedTokenNumber !== null && (
        <section
          className="rounded-3xl border border-[#e7d9c3] bg-white p-5 text-[#17110b] shadow-xl sm:p-6"
          aria-label={t.yourToken}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#4c3d2e]">
              {t.yourToken}
            </p>
            <button
              type="button"
              onClick={onClearTracked}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#17110b]/20 bg-[#fbf3e8] px-3.5 text-sm font-bold text-[#17110b] transition-colors hover:bg-[#e7d9c3] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
            >
              <ArrowLeftRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t.clearTrackedToken}</span>
            </button>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-baseline gap-2.5">
              <span className="tabular-nums text-7xl leading-none font-black tracking-tight text-[#17110b] sm:text-8xl">
                #{trackedTokenNumber}
              </span>
              {trackedToken?.priority === 'URGENT' && (
                <span className="inline-flex items-center gap-1 rounded-full border-2 border-red-700 bg-red-100 px-2.5 py-1 text-xs font-extrabold text-red-900">
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.urgentBadge}
                </span>
              )}
            </div>

            {isTrackedWaiting && aheadInfo !== null && doctorStatus !== 'CLOSED' && (
              <div className="rounded-2xl border border-[#e7d9c3] bg-[#fbf3e8] px-4 py-3 text-left sm:text-right">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#4c3d2e]">
                  {t.estimatedWait}
                </p>
                {doctorStatus === 'OPEN' ? (
                  <>
                    <p className="tabular-nums text-2xl font-black text-[#17110b]">
                      {t.minsShort(aheadInfo.estimatedWaitMins)}
                    </p>
                    <p className="text-sm font-bold text-emerald-800">
                      {t.peopleAhead(aheadInfo.positionsAhead)}
                    </p>
                  </>
                ) : (
                  <p className="mt-0.5 flex items-center gap-1.5 text-base font-extrabold text-amber-900">
                    <PauseCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>{t.etaPaused}</span>
                  </p>
                )}
              </div>
            )}
          </div>

          {isTrackedWaiting && aheadInfo !== null && (
            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between text-sm font-bold text-[#4c3d2e]">
                <span>{t.queueProgressLabel}</span>
                <span className="tabular-nums">{aheadInfo.progressPercent}%</span>
              </div>
              <div
                className="h-3.5 w-full overflow-hidden rounded-full bg-[#e7d9c3]"
                role="progressbar"
                aria-label={t.queueProgressLabel}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={aheadInfo.progressPercent}
              >
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    isAlmostTurn ? 'bg-emerald-700' : 'bg-[#b45309]'
                  }`}
                  style={{ width: `${aheadInfo.progressPercent}%` }}
                />
              </div>
            </div>
          )}

          {isTrackedDone && (
            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-emerald-700/30 bg-emerald-50 p-3.5 text-emerald-950">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
              <div>
                <p className="font-extrabold">{t.tokenDoneTitle}</p>
                <p className="text-sm font-medium text-emerald-900">{t.tokenDoneBody}</p>
              </div>
            </div>
          )}

          {isTrackedSkipped && (
            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border-2 border-amber-700 bg-amber-50 p-3.5 text-amber-950">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" aria-hidden="true" />
              <div>
                <p className="font-extrabold">{t.tokenSkippedTitle}</p>
                <p className="text-sm font-medium text-amber-900">{t.tokenSkippedBody}</p>
              </div>
            </div>
          )}

          {trackedToken === null && (
            <div className="mt-4 rounded-2xl border border-amber-700/30 bg-amber-50 p-3.5 text-sm font-semibold text-amber-950">
              {t.tokenNotFoundError(trackedTokenNumber)}
            </div>
          )}

          {whatsAppUrl && !isAlmostTurn && isTrackedWaiting && (
            <a
              href={whatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full border-2 border-emerald-700 bg-emerald-50 px-5 text-base font-extrabold text-emerald-900 transition-colors hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
            >
              <MessageCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{t.shareWhatsApp}</span>
            </a>
          )}
        </section>
      )}
    </div>
  );
}
