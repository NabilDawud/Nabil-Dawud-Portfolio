import React from "react";
import { Picture } from "@/components/ui/Picture";
import type { Project, ProjectPicture } from "@/data/types";
import { useLanguage } from "@/i18n";
import { nightUrl } from "@/lib/pictures/urls";
import { cn } from "@/lib/utils";
import { ApprovalRoute } from "./ApprovalRoute";
import { Awning } from "./Awning";
import { TransitMap } from "./TransitMap";

type Mode = "night" | "day";

interface SceneProps {
  project: Project;
  mode: Mode;
  /** `sizes` of the wide picture. */
  sizes: string;
}

/** The screen to show for a language; `own` when it was made for that language. */
export function screenFor(picture: ProjectPicture, locale: "en" | "ar") {
  const own = locale === "ar" && Boolean(picture.imageAr);
  return { src: own ? (picture.imageAr as string) : picture.image, own };
}

function Screen({ picture, mode, sizes, className }: { picture: ProjectPicture; mode: Mode; sizes: string; className?: string }) {
  const { l, locale } = useLanguage();
  const { src } = screenFor(picture, locale);
  const night = mode === "night";
  return (
    <Picture
      src={night ? nightUrl(src) : src}
      alt={night ? "" : l(picture.alt)}
      fill
      sizes={sizes}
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

function StorefrontScene({ project, mode, sizes }: SceneProps) {
  const { cover, phone } = project;
  if (!cover || !phone) return null;
  return (
    <div
      className={cn(
        "absolute inset-0",
        mode === "night" ? "art-night bg-obsidian" : "bg-linear-to-b from-shop to-awning"
      )}
    >
      <div className="absolute start-[6%] top-[18px] h-full w-[62%] overflow-hidden rounded-b-xl wide:top-[30px]">
        <Screen picture={cover} mode={mode} sizes={sizes} />
      </div>
      <Phone picture={phone} mode={mode} className="end-[6%] top-[62px] w-[25%] wide:top-[104px]" />
      <Awning />
    </div>
  );
}

function MapScene({ mode }: SceneProps) {
  return (
    <div className={cn("absolute inset-0 overflow-hidden", mode === "day" && "bg-paper-map")}>
      <div className="absolute inset-x-1.5 bottom-0 top-[18px]">
        <TransitMap mode={mode} />
      </div>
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

function PictureScene({ project, mode, sizes }: SceneProps) {
  if (project.cover) return <Screen picture={project.cover} mode={mode} sizes={sizes} />;
  if (!project.phone) return null;
  return (
    <div className={cn("absolute inset-0", mode === "night" ? "bg-graphite-card" : "bg-paper")}>
      <Phone picture={project.phone} mode={mode} className="left-1/2 top-[8%] w-[32%] -translate-x-1/2" />
    </div>
  );
}

const SCENES = {
  storefront: { Scene: StorefrontScene, at: "at-storefront", shape: "aspect-[350/262] wide:aspect-[680/420]" },
  mishwar: { Scene: MapScene, at: "at-mishwar", shape: "aspect-[350/320] wide:aspect-[680/420]" },
  approvals: { Scene: ApprovalScene, at: "at-approvals", shape: "aspect-[350/300] wide:aspect-[679/344]" },
  picture: { Scene: PictureScene, at: "", shape: "aspect-[350/215] wide:aspect-[680/400]" },
} as const;

/** Does this project have anything to show? */
export function hasArt(project: Project): boolean {
  return Boolean(project.diagram || project.cover || project.phone);
}

interface ProjectArtProps {
  project: Project;
  sizes: string;
  className?: string;
}

/**
 * The picture of a project in the dark, with a circle of light on it that
 * shows its real colours. What it draws comes from the content fields
 * `diagram`, `cover` and `phone`.
 */
export function ProjectArt({ project, sizes, className }: ProjectArtProps) {
  const { locale } = useLanguage();
  if (!hasArt(project)) return null;

  const { Scene, at, shape } = SCENES[project.diagram ?? "picture"];
  const light = project.diagram ? undefined : project.cover?.light;
  // An Arabic screen is mirrored, so its light is mirrored too.
  const mirrored = project.cover ? screenFor(project.cover, locale).own : false;
  const style = light
    ? ({ "--at-x": `${mirrored ? 100 - light.x : light.x}cqw`, "--at-y": `${light.y}cqh` } as React.CSSProperties)
    : undefined;

  return (
    <div className={cn("tile-picture w-full rounded-[14px] lg:rounded-[18px]", shape, at, className)} style={style}>
      <Scene project={project} mode="night" sizes={sizes} />
      <div className="lamp">
        <Scene project={project} mode="day" sizes={sizes} />
      </div>
    </div>
  );
}
