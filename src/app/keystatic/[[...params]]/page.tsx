import { notFound } from "next/navigation";
import { isDashboardEnabled } from "@/lib/content/dashboard";

// The Keystatic UI is rendered by the layout; this page only claims the routes.
export default function KeystaticPage() {
  if (!isDashboardEnabled()) notFound();
  return null;
}
