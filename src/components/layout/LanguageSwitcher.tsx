"use client";

import { usePathname, useRouter } from "next/navigation";
import { useLanguage } from "@/i18n";
import { getEquivalentPath } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({ className }: { className?: string }) {
  const { locale, toggleLocale, t } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const nextLocale = locale === "en" ? "ar" : "en";

  const handleToggle = () => {
    const targetUrl = getEquivalentPath(pathname || "/", nextLocale);
    try {
      localStorage.setItem("nabildawud_portfolio_locale", nextLocale);
      document.cookie = `NEXT_LOCALE=${nextLocale}; path=/; max-age=31536000; SameSite=Lax`;
    } catch {}
    toggleLocale();
    router.push(targetUrl);
  };

  return (
    <button
      onClick={handleToggle}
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
