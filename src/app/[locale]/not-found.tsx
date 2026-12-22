import type { Metadata } from "next";
import { NotFoundView } from "@/components/layout/NotFoundView";
import { arDictionary, enDictionary } from "@/i18n";

/** The title of the 404 answer. The [...missing] page uses it too. */
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return {
    title: (locale === "ar" ? arDictionary : enDictionary).missing.tabTitle,
    robots: { index: false },
  };
}

/** For wrong addresses and for projects that do not exist. */
export default function NotFound() {
  return <NotFoundView />;
}
