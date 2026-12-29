"use client";

import React from "react";
import { Beam } from "../light";
import { Container } from "../ui/Container";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  id?: string;
  title: string;
  subtitle: string;
  /** Short titles are set larger. */
  short?: boolean;
  children?: React.ReactNode;
}

/** The lit title that opens an inner page. */
export function PageHeader({ id, title, subtitle, short = false, children }: PageHeaderProps) {
  return (
    <header className="page-head relative overflow-clip pb-12 lg:pb-16">
      <Beam fade />
      <Container className="relative">
        <h1
          id={id}
          className={cn(
            "max-w-[1000px] font-display font-bold tracking-[-0.035em] text-balance text-champagne-bright rtl:tracking-normal",
            short ? "text-[52px] lg:text-[108px] rtl:lg:text-[88px]" : "text-[40px] md:text-[56px] lg:text-[76px] rtl:text-[36px] rtl:lg:text-[62px]",
            // After the sizes: tailwind-merge drops a line height that comes before one.
            "leading-[1.08] rtl:leading-[1.4]"
          )}
        >
          {title}
        </h1>
        <p className="mt-4 max-w-[720px] text-lg leading-[1.55] text-ivory lg:mt-5 lg:text-[21px]">{subtitle}</p>
        {children}
      </Container>
    </header>
  );
}
