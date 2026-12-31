import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import type { DoctorStatus, Language } from '../types/queue';
import { getTranslations } from '../i18n/translations';

interface StatusBannerProps {
  clinicName?: string;
  doctorName?: string;
  status: DoctorStatus;
  statusNote: string;
  lang: Language;
  size?: 'default' | 'tv';
}

const STATUS_STYLES: Record<DoctorStatus, { wrapper: string; badge: string }> = {
  OPEN: {
    wrapper: 'bg-emerald-700 text-white border-emerald-400/40',
    badge: 'bg-emerald-950/45 text-white border-emerald-200/50',
  },
  BREAK: {
    wrapper: 'bg-amber-700 text-white border-amber-300/50',
    badge: 'bg-amber-950/45 text-white border-amber-200/50',
  },
  CLOSED: {
    wrapper: 'bg-red-700 text-white border-red-300/50',
    badge: 'bg-red-950/45 text-white border-red-200/50',
  },
};

export function StatusBanner({
  clinicName,
  doctorName,
  status,
  statusNote,
  lang,
  size = 'default',
}: StatusBannerProps) {
  const t = getTranslations(lang);
  const styles = STATUS_STYLES[status];

  const Icon =
    status === 'OPEN' ? CheckCircle2 : status === 'BREAK' ? Clock : XCircle;

  const isTv = size === 'tv';

  return (
    <section
      className={`w-full rounded-3xl border-2 shadow-lg transition-colors duration-300 ${styles.wrapper} ${
        isTv ? 'px-6 py-4' : 'px-5 py-4'
      }`}
      aria-live="polite"
    >
      <div className="flex items-start gap-3.5">
        <div
          className={`flex shrink-0 items-center justify-center rounded-2xl border ${styles.badge} ${
            isTv ? 'h-14 w-14' : 'h-12 w-12'
          }`}
          aria-hidden="true"
        >
          <Icon className={isTv ? 'h-9 w-9' : 'h-7 w-7'} strokeWidth={2.5} />
        </div>
        <div className="min-w-0 flex-1">
          {(clinicName || doctorName) && (
            <p
              className={`mb-1 font-semibold text-white/90 ${
                isTv ? 'text-lg lg:text-xl' : 'text-xs sm:text-sm'
              }`}
            >
              {clinicName}
              {clinicName && doctorName ? ' · ' : ''}
              {doctorName}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <h2
              className={`font-extrabold tracking-tight ${
                isTv ? 'text-3xl lg:text-4xl' : 'text-xl sm:text-2xl'
              }`}
            >
              {t.statusTitle[status]}
            </h2>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-black uppercase tracking-wide ${styles.badge}`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t.statusShort[status]}</span>
            </span>
          </div>
          <p
            className={`mt-1 font-medium text-white/95 ${
              isTv ? 'text-xl lg:text-2xl' : 'text-base'
            }`}
          >
            {statusNote.trim() ? statusNote : t.statusSubtitle[status]}
          </p>
          {status === 'BREAK' && statusNote.trim() && (
            <p
              className={`mt-1 font-bold text-white ${
                isTv ? 'text-lg lg:text-xl' : 'text-sm'
              }`}
            >
              {t.etaPaused}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
