import { notFound } from "next/navigation";
import { NotFoundView } from "@/components/layout/NotFoundView";

// Rendered on request: a saved page for every wrong address would never end.
export const dynamic = "force-dynamic";

/**
 * Every address that matches no other page. It does not call notFound() for
 * them: Next answers that with an empty shell that only fills in once scripts
 * run. The 404 status comes from src/proxy.ts, and the title from not-found.tsx.
 */
export default async function MissingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  // Addresses the proxy leaves alone, such as /api/nothing or a missing picture.
  if (locale !== "en" && locale !== "ar") notFound();
  return <NotFoundView />;
}
