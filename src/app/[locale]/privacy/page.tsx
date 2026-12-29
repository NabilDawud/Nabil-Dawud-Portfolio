import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { Container } from "@/components/ui/Container";
import { TextLink } from "@/components/ui/TextLink";
import { PRIVACY_DATE, privacySections } from "@/data/privacy";
import { localizePath } from "@/lib/navigation";
import { shareImages, SITE_URL } from "@/lib/seo";

interface Props {
  params: Promise<{ locale: string }>;
}

const localeOf = async (params: Props["params"]) => ((await params).locale === "ar" ? "ar" : "en");

const TITLE = { en: "Privacy", ar: "الخصوصية" };
const SUBTITLE = {
  en: "What this site and my video uploader do with your data, in plain words.",
  ar: "ماذا يفعل هذا الموقع وأداة رفع الفيديو ببياناتك، بكلام واضح.",
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await localeOf(params);
  const path = localizePath("/privacy", locale);

  return {
    title: TITLE[locale],
    description: SUBTITLE[locale],
    alternates: {
      canonical: path,
      languages: { en: "/privacy", ar: "/ar/privacy", "x-default": "/privacy" },
    },
    openGraph: {
      title: TITLE[locale],
      description: SUBTITLE[locale],
      url: `${SITE_URL}${path}`,
      images: shareImages(locale),
    },
  };
}

export default async function PrivacyPage({ params }: Props) {
  const locale = await localeOf(params);
  const date = new Intl.DateTimeFormat(locale === "ar" ? "ar-u-nu-latn" : "en-GB", { dateStyle: "long", timeZone: "UTC" });

  return (
    <main className="flex w-full flex-1 flex-col">
      <PageHeader title={TITLE[locale]} subtitle={SUBTITLE[locale]} short />
      <Container className="pb-24 pt-4 lg:pb-36">
        <div className="max-w-[720px] space-y-12">
          {privacySections.map(({ title, text, links }) => (
            <section key={title.en}>
              <h2 className="font-display text-[25px] font-semibold leading-[1.4] text-ivory">{title[locale]}</h2>
              {text[locale].map((paragraph) => (
                <p key={paragraph} className="mt-3 text-lg leading-[1.75] text-sand">
                  {paragraph}
                </p>
              ))}
              {links && (
                <div className="mt-2 flex flex-wrap gap-x-7">
                  {links.map(({ label, href }) => (
                    <TextLink key={href} href={href.startsWith("/") ? localizePath(href, locale) : href}>
                      {label[locale]}
                    </TextLink>
                  ))}
                </div>
              )}
            </section>
          ))}
          <p className="text-[15px] text-sand">
            {locale === "ar" ? "آخر تحديث: " : "Last updated: "}
            <time dateTime={PRIVACY_DATE}>{date.format(new Date(PRIVACY_DATE))}</time>
          </p>
        </div>
      </Container>
    </main>
  );
}
