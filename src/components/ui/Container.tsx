import React from "react";
import { cn } from "@/lib/utils";

/** The page column: 1200px wide with the same edges as the header. */
export function Container({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mx-auto w-full max-w-[1280px] px-5 md:px-10", className)} {...props} />;
}
