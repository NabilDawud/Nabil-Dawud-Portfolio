"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { useLanguage } from "@/i18n";
import { personalBrand } from "@/data";
import { Button } from "../ui/Button";
import { TextLink } from "../ui/TextLink";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { localizePath } from "@/lib/navigation";

interface MobileNavProps {
  isOpen: boolean;
  onClose: () => void;
  navItems: Array<{ href: string; label: string; isAnchor?: boolean }>;
  triggerRef?: React.RefObject<HTMLButtonElement | null>;
  onRequestCV?: () => void;
}

export function MobileNav({
  isOpen,
  onClose,
  navItems,
  triggerRef,
  onRequestCV,
}: MobileNavProps) {
  const { t, l, locale } = useLanguage();
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);

  // Body scroll lock and focus. Only opening and closing may run this again, or
  // the focus jumps back to the close button.
  useEffect(() => {
    if (!isOpen) {
      if (wasOpenRef.current) {
        // Restore focus to trigger when drawer closes
        triggerRef?.current?.focus();
        wasOpenRef.current = false;
      }
      return;
    }

    wasOpenRef.current = true;
    document.body.style.overflow = "hidden";

    // Focus the close button on open
    const focusTimer = setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 50);

    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = "";
    };
  }, [isOpen, triggerRef]);

  // Escape closes the drawer
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Keyboard focus trap inside drawer (Tab and Shift+Tab)
  const handleDrawerKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab" || !drawerRef.current) return;

    const focusableElements = drawerRef.current.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );

    if (focusableElements.length === 0) return;

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    if (e.shiftKey) {
      if (document.activeElement === firstElement) {
        e.preventDefault();
        lastElement.focus();
      }
    } else {
      if (document.activeElement === lastElement) {
        e.preventDefault();
        firstElement.focus();
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={t.nav.openMenu}
    >
      <div className="fixed inset-0 bg-obsidian/85" onClick={onClose} aria-hidden="true" />

      {/* Drawer with focus trap */}
      <div
        ref={drawerRef}
        onKeyDown={handleDrawerKeyDown}
        className="fixed inset-y-0 end-0 flex w-full max-w-sm flex-col justify-between overflow-y-auto border-s border-border-subtle bg-graphite-card px-5 pb-8 focus:outline-none"
        tabIndex={-1}
      >
        <div>
          <div className="flex h-(--header-h) items-center justify-between">
            <span className="font-display text-xl font-bold text-ivory">{l(personalBrand.name)}</span>
            <button
              ref={closeButtonRef}
              onClick={onClose}
              type="button"
              className="-me-2.5 inline-flex size-11 cursor-pointer items-center justify-center text-ivory"
              aria-label={t.nav.closeMenu}
            >
              <X className="size-6" strokeWidth={1.75} />
            </button>
          </div>

          <nav className="mt-4 flex flex-col" aria-label={t.nav.main}>
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={localizePath(item.href, locale)}
                onClick={onClose}
                className="border-t border-border-subtle py-4 font-display text-2xl font-semibold text-ivory hover:text-champagne-bright"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="space-y-4 pt-8">
          {/* Centralized CV Action */}
          <Button
            onClick={() => {
              onClose();
              if (onRequestCV) {
                onRequestCV();
              } else {
                window.dispatchEvent(new CustomEvent("open-cv-request"));
              }
            }}
            variant="primary"
            size="lg"
            className="w-full"
          >
            {t.nav.requestCv}
          </Button>
          <div className="flex flex-wrap items-center gap-x-3 min-[360px]:gap-x-5">
            <TextLink href={personalBrand.socials.github}>GitHub</TextLink>
            <TextLink href={personalBrand.socials.linkedin}>LinkedIn</TextLink>
            <TextLink href={personalBrand.socials.youtube}>YouTube</TextLink>
            <LanguageSwitcher className="-me-3 ms-auto" />
          </div>
        </div>
      </div>
    </div>
  );
}
