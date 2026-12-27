import { AlertTriangle, SkipForward, Users } from 'lucide-react';
import type { Language, QueueToken, TokenPriority } from '../types/queue';
import { getTranslations } from '../i18n/translations';

interface QueueListProps {
  waitingQueue: QueueToken[];
  lang: Language;
  busyTokenId: string | null;
  onTogglePriority: (tokenId: string, nextPriority: TokenPriority) => void;
  onSkip: (tokenId: string, tokenNumber: number) => void;
}

export function QueueList({
  waitingQueue,
  lang,
  busyTokenId,
  onTogglePriority,
  onSkip,
}: QueueListProps) {
  const t = getTranslations(lang);

  return (
    <section
      className="rounded-3xl border border-[#e7d9c3] bg-white p-4 text-[#17110b] shadow-sm sm:p-6"
      aria-label={t.waitingListHeading(waitingQueue.length)}
    >
      <div className="mb-4 flex items-center gap-2.5">
        <Users className="h-5 w-5 text-[#4c3d2e]" aria-hidden="true" />
        <h2 className="text-lg font-extrabold text-[#17110b]">
          {t.waitingListHeading(waitingQueue.length)}
        </h2>
      </div>

      {waitingQueue.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#d8c7ac] bg-[#fbf3e8] px-4 py-8 text-center text-base font-semibold text-[#4c3d2e]">
          {t.queueEmpty}
        </div>
      ) : (
        <ul className="space-y-3">
          {waitingQueue.map((token, index) => {
            const isUrgent = token.priority === 'URGENT';
            const isBusy = busyTokenId === token.id;
            const nextPriority: TokenPriority = isUrgent ? 'NORMAL' : 'URGENT';

            return (
              <li
                key={token.id}
                className={`rounded-2xl border-2 p-3.5 transition-colors ${
                  isUrgent
                    ? 'border-red-700 bg-red-50'
                    : index === 0
                      ? 'border-[#b45309] bg-[#fbf3e8]'
                      : 'border-[#e7d9c3] bg-[#fbf3e8]/60'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`tabular-nums flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-xl font-black ${
                        isUrgent
                          ? 'bg-red-700 text-white'
                          : index === 0
                            ? 'bg-[#f5b041] text-[#120b06]'
                            : 'bg-[#17110b] text-[#fbf3e8]'
                      }`}
                    >
                      #{token.token_number}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-base font-extrabold text-[#17110b]">
                          {token.patient_label}
                        </span>
                        {isUrgent && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-700 px-2.5 py-0.5 text-xs font-extrabold text-white">
                            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                            {t.urgentBadge}
                          </span>
                        )}
                        {index === 0 && (
                          <span className="rounded-full bg-[#17110b] px-2.5 py-0.5 text-xs font-bold text-[#fbf3e8]">
                            {t.nextUpPrefix} #1
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-[#4c3d2e]">
                        Pos #{index + 1}
                        {token.phone ? ` · ${token.phone}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex w-full items-center gap-2 sm:w-auto">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onTogglePriority(token.id, nextPriority)}
                      className={`inline-flex min-h-[56px] flex-1 items-center justify-center gap-1.5 rounded-full border-2 px-4 text-sm font-extrabold whitespace-nowrap transition-colors disabled:opacity-60 sm:flex-initial focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041] ${
                        isUrgent
                          ? 'border-[#17110b] bg-white text-[#17110b] hover:bg-[#e7d9c3]'
                          : 'border-red-700 bg-white text-red-800 hover:bg-red-100'
                      }`}
                    >
                      <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{isUrgent ? t.removeUrgent : t.markUrgent}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onSkip(token.id, token.token_number)}
                      className="inline-flex min-h-[56px] flex-1 items-center justify-center gap-1.5 rounded-full border-2 border-[#17110b]/25 bg-white px-4 text-sm font-extrabold whitespace-nowrap text-[#17110b] transition-colors hover:bg-[#e7d9c3] disabled:opacity-60 sm:flex-initial focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
                    >
                      <SkipForward className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{t.skipToken}</span>
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
