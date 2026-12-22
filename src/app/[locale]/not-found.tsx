import type { Metadata } from "next";
import { NotFoundView } from "@/components/layout/NotFoundView";
import { arDictionary, enDictionary } from "@/i18n";

/** Next reads this for every answer with the 404 status, [...missing] included. */
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return {
    title: (locale === "ar" ? arDictionary : enDictionary).missing.tabTitle,
    robots: { index: false },
  };
}

/** For pages that call notFound(), such as a project that does not exist. */
export default function NotFound() {
  return <NotFoundView />;
}
