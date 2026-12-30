import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface TextLinkProps {
  href: string;
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
}

const isExternal = (href: string) => /^https?:/.test(href);

/** An underlined link that is easy to hit with a finger. Pass a localized path. */
export function TextLink({ href, children, onClick, className }: TextLinkProps) {
  const classes = cn(
    "inline-flex min-h-11 items-center font-semibold text-ivory underline decoration-champagne decoration-1 underline-offset-[6px] transition-colors hover:text-champagne-bright",
    className
  );
  return isExternal(href) ? (
    <a href={href} target="_blank" rel="noopener noreferrer" onClick={onClick} className={classes}>
      {children}
    </a>
  ) : (
    <Link href={href} onClick={onClick} className={classes}>
      {children}
    </Link>
  );
}
