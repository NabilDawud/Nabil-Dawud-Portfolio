import type { Metadata } from "next";
import KeystaticApp from "./keystatic";
import { isDashboardEnabled } from "@/lib/content/dashboard";

export const metadata: Metadata = {
  title: "Content dashboard",
  robots: { index: false, follow: false },
};

// Separate root layout: the dashboard does not use the site's fonts, styles or cursor.
export default function KeystaticLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{isDashboardEnabled() ? <KeystaticApp /> : children}</body>
    </html>
  );
}
