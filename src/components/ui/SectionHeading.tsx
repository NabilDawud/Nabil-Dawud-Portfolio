import React from "react";
import { cn } from "@/lib/utils";

/** The large heading that opens a section. */
export function SectionHeading({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2
      className={cn(
        "font-display text-[34px] font-bold leading-[1.2] tracking-[-0.02em] text-balance text-ivory md:text-[52px] rtl:leading-[1.4] rtl:tracking-normal",
        className
      )}
      {...props}
    />
  );
}
