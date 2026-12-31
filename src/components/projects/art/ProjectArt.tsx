import React from "react";
import { FilmLoop } from "@/components/films/FilmLoop";
import { Picture } from "@/components/ui/Picture";
import type { Project, ProjectPicture } from "@/data/types";
import { useLanguage } from "@/i18n";
import { hasFilm } from "@/lib/films";
import { nightUrl } from "@/lib/pictures/urls";
import { cn } from "@/lib/utils";
import { ApprovalRoute } from "./ApprovalRoute";

type Mode = "night" | "day";

interface SceneProps {
  project: Project;
  mode: Mode;
  /** `sizes` of the wide picture. */
  sizes: string;
  /** Load it at once: it is seen as soon as the page opens. */
  eager?: boolean;
}

/** The screen to show for a language; `own` when it was made for that language. */
export function screenFor(picture: ProjectPicture, locale: "en" | "ar") {
  const own = locale === "ar" && Boolean(picture.imageAr);
  return { src: own ? (picture.imageAr as string) : picture.image, own };
}

interface ScreenProps extends Omit<SceneProps, "project"> {
  picture: ProjectPicture;
  className?: string;
}

function Screen({ picture, mode, sizes, eager, className }: ScreenProps) {
  const { l, locale } = useLanguage();
  const { src } = screenFor(picture, locale);
  const night = mode === "night";
  return (
    <Picture
      src={night ? nightUrl(src) : src}
      alt={night ? "" : l(picture.alt)}
      fill
      sizes={sizes}
      loading={eager ? "eager" : "lazy"}
      draggable={false}
      className={cn("object-cover object-top", className)}
    />
  );
}

/** A phone picture standing on the lower edge. */
function Phone({ picture, mode, className }: { picture: ProjectPicture; mode: Mode; className: string }) {
  return (
    <div
      className={cn(
        "absolute aspect-[780/1688] overflow-hidden rounded-[18px] border-4 border-black bg-black shadow-[0_0_0_1px_var(--color-edge),0_20px_40px_rgb(0_0_0/0.6)] wide:rounded-[28px] wide:border-[6px]",
        className
      )}
    >
      <Screen picture={picture} mode={mode} sizes="(min-width: 640px) 180px, 25vw" />
    </div>
  );
}

function ApprovalScene({ mode }: SceneProps) {
  return (
    <div className={cn("absolute inset-0 overflow-hidden", mode === "day" && "bg-paper")}>
      <ApprovalRoute mode={mode} layout="compact" className="wide:hidden" />
      <ApprovalRoute mode={mode} layout="wide" className="narrow:hidden" />
    </div>
  );
}

function PictureScene({ project, mode, sizes, eager }: SceneProps) {
  if (project.cover) {
    // A cover is cut like the film that plays over it: the same on both sides.
    return (
      <Screen
        picture={project.cover}
        mode={mode}
        sizes={sizes}
        eager={eager}
        className={hasFilm(project) ? "object-center" : undefined}
      />
    );
  }
  if (!project.phone) return null;
  return (
    <div className={cn("absolute inset-0", mode === "night" ? "bg-graphite-card" : "bg-paper")}>
      <Phone picture={project.phone} mode={mode} className="left-1/2 top-[8%] w-[32%] -translate-x-1/2" />
    </div>
  );
}

/** The one drawing made in code; every other project shows its own pictures. */
const isDrawn = (project: Project) => project.diagram === "approvals";

/** Does this project have anything to show? */
export function hasArt(project: Project): boolean {
  return isDrawn(project) || Boolean(project.cover || project.phone);
}

interface ProjectArtProps extends Omit<SceneProps, "mode"> {
  /** Play the silent loop of the project's film in the light. */
  loop?: boolean;
  className?: string;
}

/**
 * The picture of a project in the dark, with a circle of light on it that
 * shows its real colours. What it draws comes from the content fields
 * `diagram`, `cover`, `phone` and `film`.
 */
export function ProjectArt({ project, sizes, eager, loop = false, className }: ProjectArtProps) {
  const { locale } = useLanguage();
  if (!hasArt(project)) return null;

  const drawn = isDrawn(project);
  const Scene = drawn ? ApprovalScene : PictureScene;
  const shape = drawn ? "at-approvals aspect-[350/300] wide:aspect-[679/344]" : "aspect-[1240/730]";
  const light = drawn ? undefined : project.cover?.light;
  // An Arabic screen is mirrored, so its light is mirrored too.
  const mirrored = project.cover ? screenFor(project.cover, locale).own : false;
  const style = light
    ? ({ "--at-x": `${mirrored ? 100 - light.x : light.x}cqw`, "--at-y": `${light.y}cqh` } as React.CSSProperties)
    : undefined;

  return (
    <div className={cn("tile-picture w-full rounded-[14px] lg:rounded-[18px]", shape, className)} style={style}>
      <Scene project={project} mode="night" sizes={sizes} eager={eager} />
      <div className="lamp">
        <Scene project={project} mode="day" sizes={sizes} eager={eager} />
        {loop && hasFilm(project) && <FilmLoop project={project} />}
      </div>
    </div>
  );
}
