import React from "react";
import { Picture } from "@/components/ui/Picture";
import { profile } from "@/data/profile";
import { useLanguage } from "@/i18n";
import { portraitUrl } from "@/lib/pictures/urls";
import { dust } from "./motes";
import { Dust } from "./Dust";

const MOTES = dust(44, 11);

interface PortraitStageProps {
  stageRef: React.Ref<HTMLDivElement>;
  portraitRef: React.Ref<HTMLImageElement>;
}

/**
 * The portrait on a dark stage. In the dark it is drawn with the names of the
 * projects and tools; inside the circle of light it is the photo.
 */
export function PortraitStage({ stageRef, portraitRef }: PortraitStageProps) {
  const { l, locale } = useLanguage();

  return (
    <div ref={stageRef} className="stage">
      <div aria-hidden="true">
        <div className="layer spill" />
        <div className="layer ray" />
        <div className="layer dust">
          <Dust motes={MOTES} />
        </div>
        <div className="layer pool">
          <picture>
            <img src={portraitUrl("shadow")} alt="" draggable={false} className="portrait" />
          </picture>
        </div>
        <div className="layer grain" />
        <div className="layer words">
          <picture>
            <source media="(max-width: 1023px)" srcSet={portraitUrl(`${locale}-phone`)} />
            <img ref={portraitRef} src={portraitUrl(locale)} alt="" draggable={false} className="portrait" />
          </picture>
        </div>
      </div>
      <div className="layer lit">
        <Picture
          src={profile.portrait.image}
          alt={l(profile.portrait.alt)}
          width={1147}
          height={1050}
          sizes="(min-width: 1440px) 848px, (min-width: 1024px) 59vw, (min-width: 625px) 700px, 112vw"
          preload
          draggable={false}
          className="portrait"
        />
      </div>
    </div>
  );
}
