import React from "react";
import { Container } from "../ui/Container";
import { SectionHeading } from "../ui/SectionHeading";

interface AboutSectionProps {
  id: string;
  title: string;
  lead: string;
  children: React.ReactNode;
}

/** Heading and lead shared by the sections of the about page. */
export function AboutSection({ id, title, lead, children }: AboutSectionProps) {
  return (
    <section aria-labelledby={id} className="pt-[72px] lg:pt-28">
      <Container>
        <SectionHeading id={id} className="max-w-[860px] md:text-[44px]">
          {title}
        </SectionHeading>
        <p className="mt-4 max-w-[640px] text-lg leading-[1.65] text-sand">{lead}</p>
        <div className="mt-8 lg:mt-12">{children}</div>
      </Container>
    </section>
  );
}
