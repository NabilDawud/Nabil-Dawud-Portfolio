"use client";

import React from "react";
import { useSearchParams } from "next/navigation";
import { CaseStudyView } from "./CaseStudyView";

type Props = Omit<React.ComponentProps<typeof CaseStudyView>, "fromParam">;

/**
 * Reads ?from= (the directory filter the visitor came from, used by the back
 * and prev/next links) and renders the pure view. Must sit inside <Suspense>;
 * the page passes <CaseStudyView fromParam={null} /> as the fallback so the
 * server HTML contains the full case study.
 */
export function CaseStudyFromUrl(props: Props) {
  const searchParams = useSearchParams();
  return <CaseStudyView {...props} fromParam={searchParams ? searchParams.get("from") : null} />;
}
