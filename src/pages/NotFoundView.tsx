import { Home, Monitor, UserCog } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getTranslations, useLanguage } from '../i18n/translations';
import { LanguageToggle } from '../components/LanguageToggle';

export function NotFoundView() {
  const [lang, setLang] = useLanguage();
  const t = getTranslations(lang);

  return (
    <div className="bg-editorial-hero flex min-h-screen flex-col text-[#fbf3e8]">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#120b06]/80 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-md justify-end">
          <LanguageToggle lang={lang} onChange={setLang} dark />
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 pb-8">
        <section className="w-full max-w-md rounded-3xl border border-[#e7d9c3] bg-[#fbf3e8] p-8 text-center text-[#17110b] shadow-2xl">
          <p className="tabular-nums text-6xl font-black text-[#b45309]">404</p>
          <h1 className="mt-2 text-2xl font-black">{t.notFoundTitle}</h1>
          <p className="mt-2 text-base text-[#4c3d2e]">{t.notFoundBody}</p>
          <div className="mt-6 space-y-3">
            <Link
              to="/"
              className="inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full bg-[#f5b041] px-6 text-lg font-black text-[#120b06] hover:bg-[#ffbe55] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#17110b]"
            >
              <Home className="h-5 w-5" aria-hidden="true" />
              <span>{t.patientLink}</span>
            </Link>
            <div className="grid grid-cols-2 gap-3">
              <Link
                to="/reception"
                className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-full border-2 border-[#17110b]/25 bg-white px-4 text-base font-extrabold text-[#17110b] hover:bg-[#e7d9c3] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
              >
                <UserCog className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{t.receptionLink}</span>
              </Link>
              <Link
                to="/tv"
                className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-full border-2 border-[#17110b]/25 bg-white px-4 text-base font-extrabold text-[#17110b] hover:bg-[#e7d9c3] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#f5b041]"
              >
                <Monitor className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{t.tvLink}</span>
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
