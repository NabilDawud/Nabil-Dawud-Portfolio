"use client";

import { personalBrand } from "@/data";
import { useLanguage } from "@/i18n";
import { Container } from "../ui/Container";
import { TextLink } from "../ui/TextLink";

export function Footer() {
  const { t, l } = useLanguage();

  return (
    <footer className="mt-auto border-t border-border-subtle pb-8 pt-6">
      <Container className="flex flex-wrap items-center gap-x-8 gap-y-2 text-[15px] text-sand">
        <p className="me-auto max-md:basis-full">
          &copy; {new Date().getFullYear()} {l(personalBrand.name)}. {t.footer.rights}
        </p>
        <TextLink href={personalBrand.socials.github} className="text-sand">
          GitHub
        </TextLink>
        <TextLink href={personalBrand.socials.linkedin} className="text-sand">
          LinkedIn
        </TextLink>
      </Container>
    </footer>
  );
}
