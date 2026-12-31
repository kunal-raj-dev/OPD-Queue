import { useEffect, useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import type { Language } from '../types/queue';
import { getTranslations } from '../i18n/translations';

interface QrModalProps {
  isOpen: boolean;
  url: string;
  clinicName: string;
  lang: Language;
  onClose: () => void;
}

export function QrModal({ isOpen, url, clinicName, lang, onClose }: QrModalProps) {
  const t = getTranslations(lang);
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#120b06]/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl border border-[#e7d9c3] bg-[#fbf3e8] p-6 text-[#17110b] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="qr-modal-title" className="text-2xl font-black tracking-tight">
              {t.qrModalTitle}
            </h2>
            <p className="mt-1 text-sm font-semibold text-[#4c3d2e]">{clinicName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeAction}
            className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#17110b]/20 bg-white text-[#17110b] hover:bg-[#e7d9c3] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
          >
            <X className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>

        <div className="my-5 flex flex-col items-center rounded-2xl border border-[#e7d9c3] bg-white p-5">
          <QRCodeSVG
            value={url}
            size={224}
            level="M"
            includeMargin={true}
            title={t.qrModalTitle}
          />
          <p className="mt-3 text-center text-sm font-semibold text-[#4c3d2e]">
            {t.qrModalSubtitle}
          </p>
        </div>

        <div className="break-all rounded-2xl border border-[#e7d9c3] bg-white px-3.5 py-2.5 text-center text-sm font-bold text-[#17110b]">
          {url}
        </div>

        <div className="mt-4 flex gap-3">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-full bg-[#f5b041] px-5 text-base font-black text-[#120b06] transition-colors hover:bg-[#ffbe55] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#17110b]"
          >
            {copied ? (
              <>
                <Check className="h-5 w-5" aria-hidden="true" />
                <span>{t.linkCopied}</span>
              </>
            ) : (
              <>
                <Copy className="h-5 w-5" aria-hidden="true" />
                <span>{t.copyLink}</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[56px] items-center justify-center rounded-full border-2 border-[#17110b]/25 bg-white px-5 text-base font-extrabold text-[#17110b] transition-colors hover:bg-[#e7d9c3] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
          >
            {t.closeAction}
          </button>
        </div>
      </div>
    </div>
  );
}
