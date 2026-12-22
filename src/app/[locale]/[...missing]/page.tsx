import { notFound } from "next/navigation";

// Rendered on request: a saved page for every wrong address would never end.
export const dynamic = "force-dynamic";

export { generateMetadata } from "../not-found";

/**
 * Every address that matches no other page; ../not-found.tsx draws it.
 * Do not set the 404 status in src/proxy.ts instead: Vercel then answers with
 * its own plain page.
 */
export default function MissingPage() {
  notFound();
}
