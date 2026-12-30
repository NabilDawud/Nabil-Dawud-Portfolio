"use client";

import React, { useRef } from "react";
import type { FilmProject, Project, ProjectDiagram } from "@/data/types";
import { useLanguage } from "@/i18n";
import { hasFilm } from "@/lib/films";
import type { ProjectSignals } from "@/lib/github/signals";
import { cn } from "@/lib/utils";
import { FilmPlayer, type FilmPlayerHandle } from "../films";
import { Container } from "../ui/Container";
import { CaseStudyHeader } from "./CaseStudyHeader";
import { CaseStudyNav } from "./CaseStudyNav";
import { LanguageBar } from "./ProjectSignals";
import { Screens } from "./Screens";
import { PhoneFrame } from "./art/PhoneFrame";
import { ProjectArt, hasArt, screenFor } from "./art/ProjectArt";
import { BookingDemo } from "./demos/BookingDemo";
import { StorefrontDemo } from "./demos/StorefrontDemo";

/** Demos picked by the content field `diagram`. */
const DEMOS: Partial<Record<ProjectDiagram, React.ComponentType<{ project: Project }>>> = {
  storefront: StorefrontDemo,
  mishwar: BookingDemo,
};

interface CaseStudyViewProps {
  project: Project;
  adjacent: {
    prev: Project | null;
    next: Project | null;
  };
  /** Directory filter the visitor came from (see CaseStudyFromUrl); null when server-rendering. */
  fromParam: string | null;
  signals?: ProjectSignals | null;
}

const HEADING = "font-display text-[25px] font-bold leading-[1.3] text-balance text-ivory lg:text-[32px]";
const BIG_HEADING =
  "font-display text-[30px] font-bold leading-[1.2] tracking-[-0.02em] text-balance text-ivory lg:text-[46px] rtl:leading-[1.4] rtl:tracking-normal";

/** The film, large, with its cover under the light until it starts. */
function Film({ project, player }: { project: FilmProject; player: React.Ref<FilmPlayerHandle> }) {
  const { t } = useLanguage();
  return (
    <section
      id="film"
      aria-label={t.projects.film.watch}
      className="tile lamp-scroll mx-auto w-full max-w-[1280px] sm:px-5 md:px-10"
    >
      <FilmPlayer
        ref={player}
        project={project}
        // All of it fits on a low screen, under the header of the site.
        frameClassName="max-h-[calc(100svh-var(--header-h)-1.5rem)] scroll-mt-[calc(var(--header-h)+0.75rem)] scroll-mb-3"
      >
        <ProjectArt
          project={project}
          sizes="(min-width: 1280px) 1200px, 100vw"
          eager
          className="aspect-auto h-full rounded-none lg:rounded-none"
        />
      </FilmPlayer>
    </section>
  );
}

function Showcase({ project }: { project: Project }) {
  if (!hasArt(project)) return null;
  if (!project.diagram && project.cover && project.phone) {
    return (
      <Container>
        <Screens project={project} />
      </Container>
    );
  }
  return (
    <Container className="tile lamp-scroll">
      <ProjectArt project={project} sizes="(min-width: 1280px) 1200px, 100vw" className="lg:rounded-3xl" />
    </Container>
  );
}

/** A plain list with a line between the items. */
function Lines({ items, className }: { items: string[]; className?: string }) {
  return (
    <ul className={className}>
      {items.map((item) => (
        <li key={item} className="border-t border-border-subtle py-3 leading-[1.65] text-ivory lg:py-4 lg:text-[17px]">
          {item}
        </li>
      ))}
    </ul>
  );
}

/** Heading on one side, content on the other. */
function Aside({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid grid-cols-1 gap-x-10 gap-y-5 lg:grid-cols-[4fr_8fr]">
      <h2 id={id} className={HEADING}>
        {title}
      </h2>
      <div>{children}</div>
    </section>
  );
}

export function CaseStudyView({ project, adjacent, fromParam, signals }: CaseStudyViewProps) {
  const { t, l, locale } = useLanguage();
  const text = t.projects.caseStudy;
  const player = useRef<FilmPlayerHandle>(null);
  const Demo = project.diagram ? DEMOS[project.diagram] : undefined;
  // Without a film the phone is among the pictures, and a demo shows it itself.
  const phone = hasFilm(project) && !Demo ? project.phone : undefined;
  const challenges = l(project.challenges);
  const lessons = l(project.lessonsLearned);
  const notes = project.disclaimers ? l(project.disclaimers) : [];
  // The storefront demo opens with the problem, so it is not repeated below.
  const problemShown = project.diagram === "storefront";

  return (
    <article>
      <CaseStudyHeader
        project={project}
        fromParam={fromParam}
        signals={signals}
        onWatch={() => player.current?.start()}
      />
      {hasFilm(project) ? <Film project={project} player={player} /> : <Showcase project={project} />}

      <Container
        className={cn(
          "py-[68px] lg:py-36",
          phone && "grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-20"
        )}
      >
        <section aria-label={text.overviewTitle}>
          <p className="max-w-[980px] text-xl leading-[1.7] text-ivory lg:text-[26px] lg:leading-[1.55] rtl:lg:leading-[1.7]">
            {l(project.overview)}
          </p>
        </section>
        {phone && (
          <PhoneFrame
            src={screenFor(phone, locale).src}
            alt={l(phone.alt)}
            sizes="280px"
            className="mx-auto aspect-[238/486] w-[240px] lg:w-[280px]"
          />
        )}
      </Container>

      {Demo && <Demo project={project} />}

      <Container className={cn("space-y-[68px] lg:space-y-36", Demo && "pt-[68px] lg:pt-36")}>
        <div className={cn("grid grid-cols-1 gap-12", !problemShown && "lg:grid-cols-2 lg:gap-20")}>
          {!problemShown && (
            <section aria-labelledby="problem-heading">
              <h2 id="problem-heading" className={HEADING}>
                {text.problemTitle}
              </h2>
              <p className="mt-4 leading-[1.7] text-sand lg:text-[17px]">{l(project.problem)}</p>
            </section>
          )}
          <section aria-labelledby="solution-heading">
            <h2 id="solution-heading" className={HEADING}>
              {text.solutionTitle}
            </h2>
            <p className="mt-4 max-w-[860px] leading-[1.7] text-sand lg:text-[17px]">{l(project.solution)}</p>
          </section>
        </div>

        <Aside id="role-heading" title={text.myRoleTitle}>
          <Lines items={l(project.verifiedHighlights)} />
        </Aside>

        <section aria-labelledby="architecture-heading">
          <h2 id="architecture-heading" className={cn(BIG_HEADING, "mb-7 lg:mb-11")}>
            {text.architectureTitle}
          </h2>
          <ul className="grid grid-cols-1 gap-9 md:grid-cols-3 lg:gap-14">
            {l(project.architectureHighlights).map((item) => {
              const [name, ...rest] = item.split(":");
              const detail = rest.join(":").trim();
              return (
                <li key={item}>
                  {detail && (
                    <h3 className="mb-2.5 font-display text-[21px] font-semibold leading-[1.4] text-champagne-bright">{name}</h3>
                  )}
                  <p className="leading-[1.7] text-sand">{detail || item}</p>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="features-heading">
          <h2 id="features-heading" className={cn(BIG_HEADING, "mb-6 lg:mb-9")}>
            {text.verifiedFeaturesTitle}
          </h2>
          <Lines items={l(project.keyFeatures)} className="grid grid-cols-1 items-start gap-x-[72px] md:grid-cols-2" />
        </section>

        {challenges.length > 0 && lessons.length > 0 ? (
          <div className="grid grid-cols-1 gap-14 lg:grid-cols-2 lg:gap-20">
            {[
              { id: "challenges-heading", title: text.challengesTitle, items: challenges },
              { id: "lessons-heading", title: text.lessonsTitle, items: lessons },
            ].map(({ id, title, items }) => (
              <section key={id} aria-labelledby={id}>
                <h2 id={id} className={cn(HEADING, "mb-5")}>
                  {title}
                </h2>
                <Lines items={items} />
              </section>
            ))}
          </div>
        ) : (
          (challenges.length > 0 || lessons.length > 0) && (
            <Aside
              id="challenges-heading"
              title={challenges.length > 0 ? text.challengesTitle : text.lessonsTitle}
            >
              <Lines items={challenges.length > 0 ? challenges : lessons} />
            </Aside>
          )
        )}

        <Aside id="tech-heading" title={text.techStackTitle}>
          <p className="text-lg leading-[1.7] text-ivory lg:text-xl">
            {project.techStack.map((tech, i) => (
              <React.Fragment key={tech}>
                {i > 0 && (locale === "ar" ? "، " : ", ")}
                <bdi className="sm:whitespace-nowrap">{tech}</bdi>
              </React.Fragment>
            ))}
          </p>
          <LanguageBar languages={signals?.repo?.languages} />
        </Aside>

        {notes.length > 0 && (
          <Aside id="notes-heading" title={text.disclaimerNotice}>
            <Lines items={notes} />
          </Aside>
        )}

        <CaseStudyNav prevProject={adjacent.prev} nextProject={adjacent.next} fromParam={fromParam} />
      </Container>
      <div className="h-20" />
    </article>
  );
}
