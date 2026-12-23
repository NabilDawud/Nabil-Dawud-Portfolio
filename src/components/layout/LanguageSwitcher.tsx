"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLanguage } from "@/i18n";
import { hasFonts, loadFonts, loadFontsLater } from "@/lib/fonts";
import { getEquivalentPath } from "@/lib/navigation";
import { cn } from "@/lib/utils";

/** Long enough for the other language's fonts, short enough not to feel stuck. */
const FONT_WAIT = 500;

/** A real link, so it also works while the page's scripts are still on their way. */
export function LanguageSwitcher({ className }: { className?: string }) {
  const { locale, setLocale, t } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const nextLocale = locale === "en" ? "ar" : "en";
  const targetUrl = getEquivalentPath(pathname || "/", nextLocale);

  // The other language's fonts come after the page has loaded. Pointing at the link
  // gets them too, for a quick click or a visitor who saves data.
  useEffect(() => loadFontsLater(nextLocale), [nextLocale]);
  const warmUp = () => void loadFonts(nextLocale);

  const switchLanguage = async () => {
    // Switch once the fonts are here, so the text doesn't change shape afterwards.
    if (!hasFonts(nextLocale)) await Promise.race([loadFonts(nextLocale), new Promise((done) => setTimeout(done, FONT_WAIT))]);
    try {
      localStorage.setItem("nabildawud_portfolio_locale", nextLocale);
      document.cookie = `NEXT_LOCALE=${nextLocale}; path=/; max-age=31536000; SameSite=Lax`;
    } catch {}
    setLocale(nextLocale);
    router.push(targetUrl);
  };

  return (
    <Link
      href={targetUrl}
      // The whole page in the other language is only fetched when somebody asks for it.
      prefetch={false}
      // A plain click only: opening a new tab is left to the browser.
      onNavigate={(event) => {
        event.preventDefault();
        void switchLanguage();
      }}
      onPointerEnter={warmUp}
      onFocus={warmUp}
      lang={nextLocale}
      hrefLang={nextLocale}
      className={cn(
        "inline-flex min-h-11 items-center rounded-xl px-3 text-[15px] text-ivory transition-colors hover:text-champagne-bright",
        className
      )}
      aria-label={t.nav.switchLanguage}
    >
      {t.nav.switchLanguage}
    </Link>
  );
}
