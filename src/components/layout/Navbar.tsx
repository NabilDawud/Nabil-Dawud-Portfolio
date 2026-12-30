"use client";

import { useState, useEffect, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { useLanguage } from "@/i18n";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { MobileNav } from "./MobileNav";
import { CVRequestModal } from "../cv/CVRequestModal";
import { Button } from "../ui/Button";
import { Container } from "../ui/Container";
import { cn } from "@/lib/utils";
import { isCurrentPath, localizePath } from "@/lib/navigation";

function onScroll(notify: () => void) {
  window.addEventListener("scroll", notify, { passive: true });
  return () => window.removeEventListener("scroll", notify);
}

export function Navbar() {
  const { t, locale } = useLanguage();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cvModalOpen, setCvModalOpen] = useState(false);
  // Read from the page itself: after a reload it opens in the middle, without a scroll.
  const scrolled = useSyncExternalStore(onScroll, () => window.scrollY > 20, () => false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleOpenCV = () => setCvModalOpen(true);
    window.addEventListener("open-cv-request", handleOpenCV);
    return () => window.removeEventListener("open-cv-request", handleOpenCV);
  }, []);

  const navItems = [
    { href: "/projects", label: t.nav.projects, isAnchor: false },
    { href: "/#focus", label: t.nav.focus, isAnchor: true },
    { href: "/#journey", label: t.nav.journey, isAnchor: true },
    { href: "/about", label: t.nav.about, isAnchor: false },
    { href: "/contact", label: t.nav.contact, isAnchor: false },
  ];

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-40 h-(--header-h) w-full border-b transition-colors duration-300",
          scrolled ? "border-border-subtle bg-obsidian" : "border-transparent"
        )}
      >
        <Container className="flex h-full items-center gap-5">
          <Link
            href={localizePath("/", locale)}
            className="inline-flex min-h-11 items-center font-display text-xl font-bold text-ivory hover:text-champagne-bright"
          >
            {t.nav.brandName}
          </Link>

          <nav className="hidden items-center gap-7 ps-5 lg:flex" aria-label={t.nav.main}>
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={localizePath(item.href, locale)}
                aria-current={isCurrentPath(pathname, item.href, locale) ? "page" : undefined}
                className="inline-flex min-h-11 items-center text-[15px] text-ivory/80 transition-colors hover:text-ivory aria-[current=page]:text-champagne-bright"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="ms-auto flex items-center gap-2.5">
            <LanguageSwitcher />

            {/* Centralized CV Action */}
            <Button
              onClick={() => setCvModalOpen(true)}
              variant="outline"
              className="hidden min-h-11 rounded-xl bg-obsidian/80 px-5 text-[15px] lg:inline-flex"
            >
              {t.nav.requestCv}
            </Button>

            {/* Mobile menu; the ref restores focus when it closes */}
            <button
              ref={triggerRef}
              onClick={() => setMobileMenuOpen(true)}
              type="button"
              className="-me-2.5 inline-flex size-11 cursor-pointer items-center justify-center text-ivory lg:hidden"
              aria-label={t.nav.openMenu}
              aria-expanded={mobileMenuOpen}
            >
              <Menu className="size-6" strokeWidth={1.75} />
            </button>
          </div>
        </Container>
      </header>

      {/* Responsive Mobile Drawer with Focus Trap & Restoration */}
      <MobileNav
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        onRequestCV={() => {
          setMobileMenuOpen(false);
          setCvModalOpen(true);
        }}
        navItems={navItems}
        triggerRef={triggerRef}
      />

      {/* Single Accessible CV Request Modal Instance */}
      <CVRequestModal
        isOpen={cvModalOpen}
        onClose={() => setCvModalOpen(false)}
      />
    </>
  );
}
