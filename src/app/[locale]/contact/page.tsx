import { Container } from "@/components/ui/Container";
import React from "react";
import type { Metadata } from "next";
import { shareImages, SITE_URL } from "@/lib/seo";
import { ContactHero, ContactForm, ContactSidebar } from "@/components/contact";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const isAr = locale === "ar";

  return {
    title: isAr
      ? "تواصل معي — وظائف ومشاريع"
      : "Contact — Roles & Projects",
    description: isAr
      ? "راسل نبيل داود بخصوص وظيفة في الأنظمة الخلفية أو Full Stack، أو مشروع تريد بناءه. تصل رسالتك إلى بريده الخاص مباشرة."
      : "Write to Nabil Dawud about a backend or full-stack role, work with a team, or a project you want built. Your message goes straight to a private inbox.",
    alternates: {
      canonical: isAr ? "/ar/contact" : "/contact",
      languages: {
        en: "/contact",
        ar: "/ar/contact",
        "x-default": "/contact",
      },
    },
    openGraph: {
      title: isAr
        ? "تواصل مع نبيل داود"
        : "Contact Nabil Dawud | Software Engineer",
      description: isAr
        ? "لديك فكرة أو فرصة عمل؟ أرسل رسالة."
        : "Have a role or a project in mind? Send a message.",
      url: isAr
        ? `${SITE_URL}/ar/contact`
        : `${SITE_URL}/contact`,
      images: shareImages(isAr ? "ar" : "en"),
    },
  };
}

export default function ContactPage() {
  return (
    <main className="flex-1 flex flex-col w-full">
      {/* 1. Contact Hero */}
      <ContactHero />

      {/* 2. Form & Verified Context Grid */}
      <section
        aria-label="Contact Details and Submission Form"
        className="w-full pb-20 pt-4 lg:pb-32"
      >
        <Container>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Contact Form: 7 columns on desktop */}
            <div className="lg:col-span-7">
              <ContactForm />
            </div>

            {/* Sidebar with verified channels and context: 5 columns on desktop */}
            <div className="lg:col-span-5">
              <ContactSidebar />
            </div>
          </div>
        </Container>
      </section>
    </main>
  );
}
