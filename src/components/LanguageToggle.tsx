import type { Language } from '../types/queue';

interface LanguageToggleProps {
  lang: Language;
  onChange: (lang: Language) => void;
  dark?: boolean;
}

export function LanguageToggle({ lang, onChange, dark = false }: LanguageToggleProps) {
  const containerClass = dark
    ? 'inline-flex rounded-full border border-white/25 bg-white/8 p-1 backdrop-blur-md'
    : 'inline-flex rounded-full border-2 border-[#17110b]/20 bg-[#fbf3e8] p-1 shadow-xs';

  const getButtonClass = (active: boolean) => {
    const base =
      'min-h-[44px] min-w-[48px] rounded-full px-3.5 text-sm font-extrabold transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]';
    if (dark) {
      return active
        ? `${base} bg-[#f5b041] text-[#120b06] shadow-xs`
        : `${base} text-[#fbf3e8] hover:bg-white/10`;
    }
    return active
      ? `${base} bg-[#17110b] text-[#fbf3e8]`
      : `${base} text-[#17110b] hover:bg-[#e7d9c3]`;
  };

  return (
    <div
      className={containerClass}
      role="group"
      aria-label="Language selection"
    >
      <button
        type="button"
        onClick={() => onChange('en')}
        aria-pressed={lang === 'en'}
        className={getButtonClass(lang === 'en')}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => onChange('hi')}
        aria-pressed={lang === 'hi'}
        className={getButtonClass(lang === 'hi')}
      >
        हिं
      </button>
    </div>
  );
}
