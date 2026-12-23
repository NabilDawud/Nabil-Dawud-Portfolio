import React from "react";
import type { Metadata } from "next";
import { shareImages, SITE_URL } from "@/lib/seo";
import {
  AboutHeroSection,
  SkillsSection,
  JourneySection,
  AcademicCredentialsSection,
  CertificationsGallery,
  AiWorkflowSection,
  BeyondCodeSection,
} from "@/components/about";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const isAr = locale === "ar";

  return {
    title: isAr
      ? "نبذة عني — مهاراتي وشهاداتي"
      : "About — Skills, Degree & Certificates",
    description: isAr
      ? "نبيل داود، مهندس أنظمة حاسوب من جامعة الأزهر بتقدير ممتاز (91.44%). تعرّف على مهاراته وشهاداته وطريقته في العمل."
      : "Nabil Dawud, Computer Systems Engineer from Al-Azhar University (Excellent, 91.44%). Skills, certificates you can open, and a way of working with AI.",
    alternates: {
      canonical: isAr ? "/ar/about" : "/about",
      languages: {
        en: "/about",
        ar: "/ar/about",
        "x-default": "/about",
      },
    },
    openGraph: {
      title: isAr
        ? "عن نبيل داود | مهندس أنظمة حاسوب"
        : "About Nabil Dawud | Computer Systems Engineer",
      description: isAr
        ? "مهاراته وشهاداته وطريقته في العمل."
        : "Skills, degree, certificates, and way of working.",
      url: isAr
        ? `${SITE_URL}/ar/about`
        : `${SITE_URL}/about`,
      images: shareImages(isAr ? "ar" : "en"),
    },
  };
}

export default function AboutPage() {
  return (
    <main className="flex-1 flex flex-col w-full">
      {/* 1. Hero & Engineering Philosophy */}
      <AboutHeroSection />

      {/* 2. Skills, backend first */}
      <SkillsSection />

      {/* 3. Team work, training and studies */}
      <JourneySection />

      {/* 4. University Degree & Tawjihi Academic Highlight */}
      <AcademicCredentialsSection />

      {/* 5. Verified Certifications Gallery with Lightbox Modal */}
      <CertificationsGallery />

      {/* 6. Disciplined AI-Assisted Engineering Practice */}
      <AiWorkflowSection />

      {/* 7. Beyond the Code: Operational Resilience Context */}
      <BeyondCodeSection />
    </main>
  );
}
