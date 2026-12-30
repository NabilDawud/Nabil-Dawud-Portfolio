"use client";

import { personalBrand } from "@/data";
import { useLanguage } from "@/i18n";
import { localizePath } from "@/lib/navigation";
import { Container } from "../ui/Container";
import { TextLink } from "../ui/TextLink";

export function Footer() {
  const { t, l, locale } = useLanguage();

  return (
    <footer className="mt-auto border-t border-border-subtle pb-8 pt-6">
      <Container className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[15px] min-[360px]:gap-x-8 text-sand">
        <p className="me-auto max-md:basis-full">
          &copy; {new Date().getFullYear()} {l(personalBrand.name)}. {t.footer.rights}
        </p>
        <TextLink href={localizePath("/privacy", locale)} className="text-sand">
          {t.footer.privacy}
        </TextLink>
        <TextLink href={personalBrand.socials.github} className="text-sand">
          GitHub
        </TextLink>
        <TextLink href={personalBrand.socials.linkedin} className="text-sand">
          LinkedIn
        </TextLink>
        <TextLink href={personalBrand.socials.youtube} className="text-sand">
          YouTube
        </TextLink>
      </Container>
    </footer>
  );
}
