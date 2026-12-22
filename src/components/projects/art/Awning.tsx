import React from "react";
import { cn } from "@/lib/utils";

/** The striped shop awning (see .awning in light.css). */
export function Awning({ wide = false }: { wide?: boolean }) {
  return (
    <div aria-hidden="true" className={cn("awning", wide && "awning-wide")}>
      <div />
    </div>
  );
}
