"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useLanguage } from "@/i18n";
import { hasFonts, loadFonts, loadFontsLater } from "@/lib/fonts";
import { getEquivalentPath } from "@/lib/navigation";
import { cn } from "@/lib/utils";

/** Long enough for the other language's fonts, short enough not to feel stuck. */
const FONT_WAIT = 500;

export function LanguageSwitcher({ className }: { className?: string }) {
  const { locale, setLocale, t } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const nextLocale = locale === "en" ? "ar" : "en";

  // The other language's fonts come after the page has loaded. Pointing at the button
  // gets them too, for a quick click or a visitor who saves data.
  useEffect(() => loadFontsLater(nextLocale), [nextLocale]);
  const warmUp = () => void loadFonts(nextLocale);

  const handleToggle = async () => {
    // Switch once the fonts are here, so the text doesn't change shape afterwards.
    if (!hasFonts(nextLocale)) await Promise.race([loadFonts(nextLocale), new Promise((done) => setTimeout(done, FONT_WAIT))]);
    const targetUrl = getEquivalentPath(pathname || "/", nextLocale);
    try {
      localStorage.setItem("nabildawud_portfolio_locale", nextLocale);
      document.cookie = `NEXT_LOCALE=${nextLocale}; path=/; max-age=31536000; SameSite=Lax`;
    } catch {}
    setLocale(nextLocale);
    router.push(targetUrl);
  };

  return (
    <button
      onClick={handleToggle}
      onPointerEnter={warmUp}
      onFocus={warmUp}
      type="button"
      lang={nextLocale}
      className={cn(
        "inline-flex min-h-11 cursor-pointer items-center rounded-xl px-3 text-[15px] text-ivory transition-colors hover:text-champagne-bright",
        className
      )}
      aria-label={t.nav.switchLanguage}
    >
      {t.nav.switchLanguage}
    </button>
  );
}
