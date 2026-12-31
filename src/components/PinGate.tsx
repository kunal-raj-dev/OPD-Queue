import { useState, type FormEvent } from 'react';
import { Delete, LockKeyhole, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Language } from '../types/queue';
import { getTranslations } from '../i18n/translations';
import { LanguageToggle } from './LanguageToggle';

interface PinGateProps {
  expectedPin: string;
  lang: Language;
  onLanguageChange: (lang: Language) => void;
  onUnlock: () => void;
}

const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;

export function PinGate({ expectedPin, lang, onLanguageChange, onUnlock }: PinGateProps) {
  const t = getTranslations(lang);
  const [pin, setPin] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const attemptUnlock = (candidate: string) => {
    if (candidate === expectedPin) {
      setError(null);
      onUnlock();
      return;
    }
    setError(t.pinWrongError);
    setPin('');
  };

  const handleDigit = (digit: string) => {
    if (pin.length >= 4) return;
    setError(null);
    const next = `${pin}${digit}`;
    setPin(next);
    if (next.length === 4) {
      window.setTimeout(() => attemptUnlock(next), 120);
    }
  };

  const handleBackspace = () => {
    setError(null);
    setPin((prev) => prev.slice(0, -1));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    attemptUnlock(pin);
  };

  return (
    <div className="bg-editorial-hero flex min-h-screen flex-col text-[#fbf3e8]">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#120b06]/80 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-sm items-center justify-between">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center rounded-full px-3 text-sm font-bold text-[#fbf3e8] hover:bg-white/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
          >
            ← {t.patientLink}
          </Link>
          <LanguageToggle lang={lang} onChange={onLanguageChange} dark />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8">
        <section className="w-full max-w-sm rounded-3xl border border-[#e7d9c3] bg-[#fbf3e8] p-6 text-[#17110b] shadow-2xl">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#17110b] text-[#f5b041]">
              <LockKeyhole className="h-7 w-7" aria-hidden="true" />
            </div>
            <h1 className="mt-4 text-2xl font-black tracking-tight">{t.pinGateTitle}</h1>
            <p className="mt-1 text-base text-[#4c3d2e]">{t.pinGateSubtitle}</p>
          </div>

          <form onSubmit={handleSubmit} className="mt-5">
            <label htmlFor="reception-pin" className="sr-only">
              {t.pinPlaceholder}
            </label>
            <input
              id="reception-pin"
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={4}
              autoComplete="off"
              value={pin}
              onChange={(e) => {
                const cleaned = e.target.value.replace(/\D/g, '').slice(0, 4);
                setError(null);
                setPin(cleaned);
              }}
              placeholder="••••"
              className="tabular-nums min-h-[60px] w-full rounded-2xl border-2 border-[#17110b]/30 bg-white text-center text-3xl font-black tracking-[0.5em] text-[#17110b] placeholder:text-[#4c3d2e]/50 focus:border-[#17110b] focus:outline-none focus:ring-4 focus:ring-[#f5b041]"
            />

            {error && (
              <p className="mt-2.5 text-center text-sm font-bold text-red-700" role="alert">
                {error}
              </p>
            )}

            <div className="mt-4 grid grid-cols-3 gap-2.5" aria-label="Numeric PIN keypad">
              {KEYPAD_KEYS.map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => handleDigit(digit)}
                  className="tabular-nums min-h-[56px] rounded-2xl border border-[#e7d9c3] bg-white text-2xl font-extrabold text-[#17110b] transition-colors hover:bg-[#e7d9c3] active:bg-[#d8c7ac] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setPin('');
                  setError(null);
                }}
                className="min-h-[56px] rounded-2xl border border-[#e7d9c3] bg-white text-sm font-extrabold text-[#4c3d2e] transition-colors hover:bg-[#e7d9c3] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
              >
                CLR
              </button>
              <button
                type="button"
                onClick={() => handleDigit('0')}
                className="tabular-nums min-h-[56px] rounded-2xl border border-[#e7d9c3] bg-white text-2xl font-extrabold text-[#17110b] transition-colors hover:bg-[#e7d9c3] active:bg-[#d8c7ac] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
              >
                0
              </button>
              <button
                type="button"
                onClick={handleBackspace}
                aria-label="Backspace"
                className="inline-flex min-h-[56px] items-center justify-center rounded-2xl border border-[#e7d9c3] bg-white text-[#17110b] transition-colors hover:bg-[#e7d9c3] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
              >
                <Delete className="h-6 w-6" aria-hidden="true" />
              </button>
            </div>

            <button
              type="submit"
              disabled={pin.length !== 4}
              className="mt-4 inline-flex min-h-[56px] w-full items-center justify-center rounded-full bg-[#f5b041] px-5 text-lg font-black text-[#120b06] transition-colors hover:bg-[#ffbe55] disabled:cursor-not-allowed disabled:bg-[#d9ccb8] disabled:text-[#4c3d2e] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#17110b]"
            >
              {t.pinSubmit}
            </button>
          </form>

          <div className="mt-4 flex items-center justify-center gap-2 rounded-2xl border border-amber-700/30 bg-amber-50 px-3 py-2.5 text-xs font-bold text-amber-950">
            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
            <span>{t.pinDemoNotice}</span>
          </div>
        </section>
      </main>
    </div>
  );
}
