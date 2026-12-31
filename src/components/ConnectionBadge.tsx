import { useEffect, useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import type { ConnectionState, Language } from '../types/queue';
import { getTranslations } from '../i18n/translations';
import { formatRelativeSeconds } from '../lib/waitTime';

interface ConnectionBadgeProps {
  connection: ConnectionState;
  lang: Language;
  lastSavedToken?: number | null;
  dark?: boolean;
}

export function ConnectionBadge({
  connection,
  lang,
  lastSavedToken = null,
  dark = false,
}: ConnectionBadgeProps) {
  const t = getTranslations(lang);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1_000);
    return () => window.clearInterval(id);
  }, []);

  if (connection.status === 'connecting') {
    return (
      <div
        className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-semibold backdrop-blur-sm ${
          dark
            ? 'border-[#f5b041]/50 bg-[#2b1a0d]/80 text-[#fde6b8]'
            : 'border-amber-700/40 bg-amber-50 text-amber-950'
        }`}
        role="status"
      >
        <RefreshCw className="h-4 w-4 shrink-0 motion-safe:animate-spin" aria-hidden="true" />
        <span>{t.connectingLabel}</span>
      </div>
    );
  }

  if (connection.status === 'offline') {
    return (
      <div
        className={`inline-flex flex-wrap items-center gap-2 rounded-2xl border-2 px-3.5 py-1.5 text-sm font-bold ${
          dark
            ? 'border-red-400 bg-red-950/90 text-red-100'
            : 'border-red-700 bg-red-50 text-red-900'
        }`}
        role="status"
        aria-live="polite"
      >
        <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>
          {t.offlineLabel} · {t.showingSavedToken(lastSavedToken)}
        </span>
      </div>
    );
  }

  const relative = formatRelativeSeconds(connection.lastUpdatedAt, lang, nowMs);

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-semibold backdrop-blur-sm ${
        dark
          ? 'border-emerald-400/40 bg-emerald-950/60 text-emerald-100'
          : 'border-emerald-700/35 bg-emerald-50 text-emerald-950'
      }`}
      role="status"
      aria-live="polite"
    >
      <span
        className={`h-2.5 w-2.5 shrink-0 rounded-full motion-safe:animate-pulse ${
          dark ? 'bg-emerald-400' : 'bg-emerald-600'
        }`}
        aria-hidden="true"
      />
      <span className="tabular-nums">
        {t.liveLabel} · {t.updatedPrefix} {relative}
      </span>
    </div>
  );
}
